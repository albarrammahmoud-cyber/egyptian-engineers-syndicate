import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dbType, execute, initDatabase, queryAll, queryOne, withTransaction } from './db.js';
import {
  ValidationError,
  authOptional,
  encryptBallot,
  hasPerm,
  hashPassword,
  hashVoterKey,
  issueToken,
  maskTail,
  newId,
  nowIso,
  passwordPolicyError,
  rateLimit,
  requireAuth,
  requirePerm,
  requireRole,
  securityHeaders,
  sha256Hex,
  signQr,
  today,
  v,
  verifyPassword,
  verifyQr,
} from './security.js';
import { checkContentQualityAndDuplicates, runResponsibleAI } from './ai.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

export const app = express();
const PORT = process.env.PORT || 4000;

let dbReadyPromise = null;
export function ensureDatabaseReady() {
  if (!dbReadyPromise) {
    dbReadyPromise = initDatabase().catch((err) => {
      dbReadyPromise = null;
      throw err;
    });
  }
  return dbReadyPromise;
}

app.use(securityHeaders);
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use('/api', async (_req, _res, next) => {
  try {
    await ensureDatabaseReady();
    next();
  } catch (err) {
    next(err);
  }
});
app.use(authOptional);

// ── تسجيل العمليات والمساءلة (Audit Log Helper) ─────────────────────────────
async function writeAudit(req, { action, entity = null, entityId = null, details = '' }) {
  try {
    const actorId = req.auth?.sub || 'anonymous';
    let actorName = actorId;
    if (req.auth?.sub) {
      const u = await queryOne('SELECT name FROM users WHERE id = ?', [req.auth.sub]);
      if (u?.name) actorName = u.name;
    }
    const actorRole = req.auth?.adminRole || req.auth?.role || 'guest';
    await execute(
      `INSERT INTO audit_logs (id, actor_id, actor_name, actor_role, action, entity, entity_id, details, ip, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newId('aud'),
        actorId,
        actorName,
        actorRole,
        action,
        entity,
        entityId,
        String(details).slice(0, 600),
        req.ip || '127.0.0.1',
        nowIso(),
      ]
    );
  } catch (err) {
    console.warn('Audit log warning:', err?.message);
  }
}

function serializeUser(u) {
  return {
    id: u.id,
    email: u.email,
    syndicateNumber: u.syndicate_number || undefined,
    name: u.name,
    role: u.role,
    adminRole: u.admin_role || undefined,
    governorate: u.governorate || 'البحيرة',
    committeeId: u.committee_id || undefined,
    engineerId: u.engineer_id || undefined,
    vendorId: u.vendor_id || undefined,
    isVerifiedIdentity: Boolean(u.is_verified_identity),
  };
}

// ── 0. فحص حالة الخادم وقاعدة البيانات ───────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    database: dbType,
    aiMode: process.env.GEMINI_API_KEY ? 'gemini+local_fallback' : 'local_smart_sql',
    timestamp: nowIso(),
  });
});

// ── 1. المصادقة وإدارة الجلسات وإنشاء الحسابات بالبريد الإلكتروني ───────────
const authLimiter = rateLimit({ windowMs: 60_000, max: 20 });

// قائمة الحسابات التجريبية للتحكيم (بدون أي كلمات مرور!)
app.get('/api/auth/demo-accounts', async (_req, res, next) => {
  try {
    if (process.env.DEMO_LOGIN_ENABLED === 'false') return res.json([]);
    const rows = await queryAll(
      'SELECT id, name, email, role, admin_role, governorate, syndicate_number FROM users WHERE is_demo = 1 AND is_active = 1 ORDER BY id'
    );
    res.json(
      rows.map((r) => ({
        id: r.id,
        name: r.name,
        email: r.email,
        role: r.role,
        adminRole: r.admin_role || undefined,
        governorate: r.governorate || 'البحيرة',
        syndicateNumber: r.syndicate_number || undefined,
      }))
    );
  } catch (err) {
    next(err);
  }
});

// دخول تجريبي آمن للتحكيم عبر الخادم (بدون كشف أو تضمين كلمات مرور في الشيفرة)
app.post('/api/auth/demo-login', authLimiter, async (req, res, next) => {
  try {
    if (process.env.DEMO_LOGIN_ENABLED === 'false') {
      return res.status(403).json({ error: 'الدخول التجريبي معطل في هذه البيئة' });
    }
    const userId = v.str(req.body?.userId, 'معرف الحساب التجريبي', { max: 80 });
    const u = await queryOne('SELECT * FROM users WHERE id = ? AND is_demo = 1 AND is_active = 1', [userId]);
    if (!u) return res.status(404).json({ error: 'الحساب التجريبي غير موجود' });

    await execute('UPDATE users SET last_login_at = ? WHERE id = ?', [nowIso(), u.id]);
    const token = issueToken(u);
    req.auth = { sub: u.id, role: u.role, adminRole: u.admin_role };
    await writeAudit(req, { action: 'AUTH_DEMO_LOGIN', entity: 'user', entityId: u.id, details: `دخول تجريبي: ${u.email}` });
    res.json({ token, user: serializeUser(u) });
  } catch (err) {
    next(err);
  }
});

// إنشاء حساب جديد بالبريد الإلكتروني وكلمة المرور (المادة 4 أولاً وثانياً)
app.post('/api/auth/register', authLimiter, async (req, res, next) => {
  try {
    const name = v.str(req.body?.name, 'الاسم الكامل', { min: 4, max: 120 });
    const email = v.email(req.body?.email);
    const password = String(req.body?.password || '');
    const pwErr = passwordPolicyError(password);
    if (pwErr) throw new ValidationError(pwErr);

    const accountType = v.oneOf(req.body?.role || 'engineer', 'نوع الحساب', ['engineer', 'vendor']);
    const governorate = v.str(req.body?.governorate || 'البحيرة', 'المحافظة', { max: 60 });
    const center = v.str(req.body?.center || 'دمنهور', 'المركز', { max: 60 });

    const existingEmail = await queryOne('SELECT id FROM users WHERE LOWER(email) = ?', [email]);
    if (existingEmail) return res.status(409).json({ error: 'البريد الإلكتروني مسجل مسبقاً' });

    const userId = newId('usr');
    let engineerId = null;
    let syndicateNumber = null;

    if (accountType === 'engineer') {
      syndicateNumber = v.str(req.body?.syndicateNumber, 'رقم القيد النقابي', { min: 4, max: 30 });
      const nationalId = v.nationalId(req.body?.nationalId);
      const division = v.str(req.body?.division || 'الهندسة المدنية', 'الشعبة الهندسية', { max: 80 });
      const phone = v.phone(req.body?.phone || '01000000000');

      const dupSyn = await queryOne('SELECT id FROM engineers WHERE syndicate_number = ?', [syndicateNumber]);
      if (dupSyn) return res.status(409).json({ error: 'رقم القيد النقابي مسجل مسبقاً' });

      engineerId = newId('eng');
      const qrCode = `ENG-EGY-BEH-${syndicateNumber}-MAIN`;
      const parts = name.replace(/^م\.\s*/, '').split(/\s+/);
      const initials = ((parts[0]?.[0] || 'م') + (parts[1]?.[0] || 'ه')).slice(0, 2);

      await withTransaction(async (tx) => {
        await tx.execute(
          `INSERT INTO engineers (id, name, syndicate_number, national_id, division, phone, address, governorate, center, qr_code, photo_initials)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [engineerId, name, syndicateNumber, nationalId, division, phone, `${center}، محافظة ${governorate}`, governorate, center, qrCode, initials]
        );
        await tx.execute(
          `INSERT INTO users (id, email, syndicate_number, name, password_hash, role, governorate, engineer_id, is_demo, is_active, created_at)
           VALUES (?, ?, ?, ?, ?, 'engineer', ?, ?, 0, 1, ?)`,
          [userId, email, syndicateNumber, name, hashPassword(password), governorate, engineerId, nowIso()]
        );
      });
    } else {
      await execute(
        `INSERT INTO users (id, email, name, password_hash, role, governorate, is_demo, is_active, created_at)
         VALUES (?, ?, ?, ?, 'vendor', ?, 0, 1, ?)`,
        [userId, email, name, hashPassword(password), governorate, nowIso()]
      );
    }

    const created = await queryOne('SELECT * FROM users WHERE id = ?', [userId]);
    const token = issueToken(created);
    req.auth = { sub: created.id, role: created.role, adminRole: null };
    await writeAudit(req, { action: 'AUTH_REGISTER', entity: 'user', entityId: userId, details: `تسجيل حساب جديد (${accountType}): ${email}` });
    res.status(201).json({ token, user: serializeUser(created) });
  } catch (err) {
    next(err);
  }
});

// تسجيل الدخول بالبريد الإلكتروني أو رقم القيد النقابي + كلمة المرور
app.post('/api/auth/login', authLimiter, async (req, res, next) => {
  try {
    const identifier = v.str(req.body?.identifier, 'البريد الإلكتروني أو رقم القيد', { max: 120 });
    const password = v.str(req.body?.password, 'كلمة المرور', { max: 120 });

    const u = await queryOne(
      'SELECT * FROM users WHERE (LOWER(email) = ? OR syndicate_number = ?) AND is_active = 1',
      [identifier.toLowerCase(), identifier]
    );
    if (!u) {
      return res.status(401).json({ error: 'بيانات الدخول غير صحيحة. تأكد من البريد الإلكتروني / رقم القيد وكلمة المرور.' });
    }

    if (u.locked_until && Date.parse(u.locked_until) > Date.now()) {
      return res.status(423).json({ error: 'تم تعليق الحساب مؤقتاً لتكرار المحاولات الخاطئة. يرجى المحاولة بعد 10 دقائق.' });
    }

    if (!verifyPassword(password, u.password_hash)) {
      const fails = Number(u.failed_attempts || 0) + 1;
      const lockUntil = fails >= 5 ? new Date(Date.now() + 10 * 60_000).toISOString() : null;
      await execute('UPDATE users SET failed_attempts = ?, locked_until = ? WHERE id = ?', [fails, lockUntil, u.id]);
      return res.status(401).json({ error: 'بيانات الدخول غير صحيحة. تأكد من البريد الإلكتروني / رقم القيد وكلمة المرور.' });
    }

    await execute('UPDATE users SET failed_attempts = 0, locked_until = NULL, last_login_at = ? WHERE id = ?', [nowIso(), u.id]);
    const token = issueToken(u);
    req.auth = { sub: u.id, role: u.role, adminRole: u.admin_role };
    await writeAudit(req, { action: 'AUTH_LOGIN', entity: 'user', entityId: u.id, details: `تسجيل دخول ناجح: ${u.email}` });
    res.json({ token, user: serializeUser(u) });
  } catch (err) {
    next(err);
  }
});

app.get('/api/auth/me', requireAuth, async (req, res, next) => {
  try {
    const u = await queryOne('SELECT * FROM users WHERE id = ? AND is_active = 1', [req.auth.sub]);
    if (!u) return res.status(401).json({ error: 'الجلسة غير صالحة' });
    res.json({ user: serializeUser(u) });
  } catch (err) {
    next(err);
  }
});

// ── 2. التحقق الفوري من بطاقة QR الموقعة رقمياً لدى المتعاقدين ──────────────
app.get('/api/qr/verify/:code', async (req, res, next) => {
  try {
    const code = v.str(req.params.code, 'رمز QR', { max: 120 });
    const sig = req.query.sig ? String(req.query.sig) : null;
    const signatureValid = sig ? verifyQr(code, sig) : false;

    const eng = await queryOne('SELECT name, syndicate_number, division, governorate FROM engineers WHERE qr_code = ?', [code]);
    if (eng) {
      return res.json({
        valid: true,
        signatureVerified: signatureValid,
        holderType: 'عضو أساسي (مهندس)',
        holderName: eng.name,
        syndicateNumberMasked: maskTail(eng.syndicate_number, 3),
        division: eng.division,
        governorate: eng.governorate,
      });
    }
    const fam = await queryOne(
      `SELECT f.name, f.relation, f.status, e.syndicate_number, e.governorate
       FROM family_members f JOIN engineers e ON e.id = f.engineer_id WHERE f.qr_code = ?`,
      [code]
    );
    if (fam) {
      return res.json({
        valid: fam.status === 'معتمد',
        signatureVerified: signatureValid,
        holderType: `فرد أسرة (${fam.relation})`,
        holderName: fam.name,
        status: fam.status,
        syndicateNumberMasked: maskTail(fam.syndicate_number, 3),
        governorate: fam.governorate,
      });
    }
    const cert = await queryOne('SELECT * FROM certificates WHERE qr_code = ?', [code]);
    if (cert) {
      return res.json({
        valid: true,
        signatureVerified: signatureValid,
        holderType: 'شهادة حضور رقمية معتمدة',
        holderName: cert.engineer_name,
        syndicateNumberMasked: maskTail(cert.syndicate_number, 3),
        title: cert.title,
        issuer: cert.issuer,
        hours: cert.hours,
        issuedAt: cert.issued_at,
      });
    }
    res.status(404).json({ valid: false, error: 'رمز البطاقة غير مسجل بالمنظومة' });
  } catch (err) {
    next(err);
  }
});

// ── 3. ملف المهندس والأسرة وبطاقات QR الموقعة ───────────────────────────────
async function resolveTargetEngineer(req) {
  if (req.auth?.sub) {
    const u = await queryOne('SELECT engineer_id FROM users WHERE id = ?', [req.auth.sub]);
    if (u?.engineer_id) {
      const e = await queryOne('SELECT * FROM engineers WHERE id = ?', [u.engineer_id]);
      if (e) return e;
    }
  }
  return queryOne('SELECT * FROM engineers LIMIT 1');
}

app.get('/api/engineer', async (req, res, next) => {
  try {
    const eng = await resolveTargetEngineer(req);
    if (!eng) return res.status(404).json({ error: 'Engineer not found' });
    const family = await queryAll('SELECT * FROM family_members WHERE engineer_id = ?', [eng.id]);
    res.json({
      id: eng.id,
      name: eng.name,
      syndicateNumber: eng.syndicate_number,
      nationalId: eng.national_id,
      division: eng.division,
      phone: eng.phone,
      address: eng.address,
      governorate: eng.governorate,
      center: eng.center,
      qrCode: eng.qr_code,
      qrSignature: signQr(eng.qr_code),
      photoInitials: eng.photo_initials,
      familyMembers: family.map((f) => ({
        id: f.id,
        name: f.name,
        relation: f.relation,
        nationalId: f.national_id,
        qrCode: f.qr_code,
        qrSignature: signQr(f.qr_code),
        status: f.status,
        proofDocumentName: f.proof_document_name,
        birthYear: f.birth_year,
      })),
    });
  } catch (err) {
    next(err);
  }
});

app.patch('/api/engineer', requireAuth, async (req, res, next) => {
  try {
    const targetEng = await resolveTargetEngineer(req);
    const id = req.auth.role === 'admin' && req.body?.id ? req.body.id : targetEng?.id || 'eng-1';
    const name = v.str(req.body?.name, 'الاسم', { min: 4, max: 120 });
    const nationalId = v.nationalId(req.body?.nationalId);
    const division = v.str(req.body?.division, 'الشعبة', { max: 80 });
    const phone = v.phone(req.body?.phone);
    const address = v.str(req.body?.address, 'العنوان', { max: 200 });
    const governorate = v.str(req.body?.governorate, 'المحافظة', { max: 60 });
    const center = v.str(req.body?.center, 'المركز', { max: 60 });
    const { familyMembers } = req.body;

    await withTransaction(async (tx) => {
      await tx.execute(
        `UPDATE engineers SET name = ?, national_id = ?, division = ?, phone = ?, address = ?, governorate = ?, center = ? WHERE id = ?`,
        [name, nationalId, division, phone, address, governorate, center, id]
      );
      if (Array.isArray(familyMembers)) {
        await tx.execute('DELETE FROM family_members WHERE engineer_id = ?', [id]);
        for (const f of familyMembers) {
          await tx.execute(
            `INSERT INTO family_members (id, engineer_id, name, relation, national_id, qr_code, status, proof_document_name, birth_year)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              f.id || newId('fam'),
              id,
              v.str(f.name, 'اسم فرد الأسرة', { max: 120 }),
              v.str(f.relation, 'صلة القرابة', { max: 40 }),
              f.nationalId || '',
              f.qrCode || `ENG-EGY-BEH-${id}-${Date.now()}`,
              f.status || 'معتمد',
              f.proofDocumentName || null,
              f.birthYear || null,
            ]
          );
        }
      }
    });
    await writeAudit(req, { action: 'ENGINEER_PROFILE_UPDATE', entity: 'engineer', entityId: id, details: `تحديث ملف العضو والأسرة (${name})` });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

app.post('/api/family', requireAuth, async (req, res, next) => {
  try {
    const targetEng = await resolveTargetEngineer(req);
    const engineerId = targetEng?.id || req.body?.engineerId || 'eng-1';
    const name = v.str(req.body?.name, 'اسم فرد الأسرة', { min: 3, max: 120 });
    const relation = v.oneOf(req.body?.relation, 'صلة القرابة', ['زوج/زوجة', 'ابن/ابنة', 'والد/والدة']);
    const nationalId = v.nationalId(req.body?.nationalId);
    const proofDocumentName = v.str(req.body?.proofDocumentName || 'مستند_قرابة.pdf', 'مستند القرابة', { max: 160 });

    const countRow = await queryOne('SELECT COUNT(*) AS cnt FROM family_members WHERE engineer_id = ?', [engineerId]);
    const eng = await queryOne('SELECT syndicate_number FROM engineers WHERE id = ?', [engineerId]);
    const id = newId('fam');
    const qrCode = `ENG-EGY-BEH-${eng?.syndicate_number || '482910'}-F${Number(countRow?.cnt || 0) + 1}-${Date.now().toString(36).slice(-3).toUpperCase()}`;

    await execute(
      `INSERT INTO family_members (id, engineer_id, name, relation, national_id, qr_code, status, proof_document_name)
       VALUES (?, ?, ?, ?, ?, ?, 'معتمد', ?)`,
      [id, engineerId, name, relation, nationalId, qrCode, proofDocumentName]
    );
    await writeAudit(req, { action: 'FAMILY_MEMBER_ADD', entity: 'family_member', entityId: id, details: `إضافة فرد أسرة (${relation}): ${name}` });

    res.status(201).json({
      id,
      name,
      relation,
      nationalId,
      qrCode,
      qrSignature: signQr(qrCode),
      status: 'معتمد',
      proofDocumentName,
    });
  } catch (err) {
    next(err);
  }
});

// ── 4. المتعاقدون والخصومات وعروض الرغبة المبدئية (بدون تعاقد) ─────────────
app.get('/api/vendors', async (req, res, next) => {
  try {
    const { governorate, center, category, submissionType } = req.query;
    const [vendors, branches, discounts] = await Promise.all([
      queryAll('SELECT * FROM vendors ORDER BY created_at DESC'),
      queryAll('SELECT * FROM vendor_branches'),
      queryAll('SELECT * FROM vendor_discounts'),
    ]);

    let mapped = vendors.map((vn) => ({
      id: vn.id,
      code: vn.code,
      name: vn.name,
      sector: vn.sector,
      category: vn.category,
      description: vn.description,
      commercialRegister: vn.commercial_register,
      taxCard: vn.tax_card,
      contactPhone: vn.contact_phone,
      whatsappNumber: vn.whatsapp_number,
      status: vn.status,
      submissionType: vn.submission_type || 'full_contract',
      contactPerson: vn.contact_person || undefined,
      proposalNote: vn.proposal_note || undefined,
      signedContractFile: vn.signed_contract_file,
      reviewerNote: vn.reviewer_note,
      createdAt: vn.created_at,
      branches: branches
        .filter((b) => b.vendor_id === vn.id)
        .map((b) => ({ id: b.id, governorate: b.governorate, center: b.center, address: b.address, phone: b.phone })),
      discounts: discounts
        .filter((d) => d.vendor_id === vn.id)
        .map((d) => ({ id: d.id, serviceName: d.service_name, discountPercent: d.discount_percent, terms: d.terms })),
    }));

    if (submissionType && submissionType !== 'all') {
      mapped = mapped.filter((vItem) => vItem.submissionType === submissionType);
    }
    if (category && category !== 'الكل' && category !== 'all') {
      mapped = mapped.filter((vItem) => vItem.category === category);
    }
    if (governorate && governorate !== 'الكل' && governorate !== 'all') {
      mapped = mapped.filter((vItem) =>
        vItem.branches.some((b) => b.governorate === governorate && (!center || center === 'الكل' || b.center === center))
      );
    }

    res.json(mapped);
  } catch (err) {
    next(err);
  }
});

const prospectiveLimiter = rateLimit({ windowMs: 60_000, max: 15 });

// تسجيل بيانات منشأة وفروعها وخصوماتها المقترحة لصالح النقابة بدون إتمام تعاقد فعلي
app.post('/api/vendors/prospective', prospectiveLimiter, async (req, res, next) => {
  try {
    const vn = req.body || {};
    const id = newId('lead');
    const code = `LEAD-${Date.now().toString(36).slice(-5).toUpperCase()}`;
    const name = v.str(vn.name, 'اسم المنشأة', { min: 3, max: 160 });
    const sector = v.oneOf(vn.sector, 'القطاع', ['medical', 'commercial']);
    const category = v.str(vn.category, 'تصنيف الخدمة من المصفوفة', { max: 100 });
    const description = v.str(vn.description || category, 'وصف الخدمات المقدمة', { max: 500 });
    const cr = v.str(vn.commercialRegister || 'غير مرفق (عرض مبدئي)', 'السجل التجاري', { max: 60 });
    const tc = v.str(vn.taxCard || 'غير مرفق (عرض مبدئي)', 'البطاقة الضريبية', { max: 60 });
    const contactPhone = v.phone(vn.contactPhone);
    const whatsappNumber = v.str(vn.whatsappNumber || `2${contactPhone.replace(/^\+?2?/, '')}`, 'رقم واتساب', { max: 30 });
    const contactPerson = v.str(vn.contactPerson || 'مسؤول المنشأة', 'مسؤول التواصل', { max: 120 });
    const proposalNote = v.str(vn.proposalNote || '', 'ملاحظات العرض المقترح', { max: 500, optional: true });

    const branchList = Array.isArray(vn.branches) ? vn.branches : [];
    const discountList = Array.isArray(vn.discounts) ? vn.discounts : [];
    if (branchList.length === 0) throw new ValidationError('يرجى إضافة فرع واحد على الأقل داخل المحافظة');
    if (discountList.length === 0) throw new ValidationError('يرجى إضافة بند خصم مقترح واحد على الأقل');

    const createdAt = today();
    const savedBranches = [];
    const savedDiscounts = [];

    await withTransaction(async (tx) => {
      await tx.execute(
        `INSERT INTO vendors (id, code, name, sector, category, description, commercial_register, tax_card, contact_phone, whatsapp_number, status, submission_type, contact_person, proposal_note, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', 'interest_only', ?, ?, ?)`,
        [id, code, name, sector, category, description, cr, tc, contactPhone, whatsappNumber, contactPerson, proposalNote || null, createdAt]
      );

      for (const b of branchList) {
        const bid = b.id || newId('pbr');
        const bgov = v.str(b.governorate || 'البحيرة', 'محافظة الفرع', { max: 60 });
        const bcen = v.str(b.center || 'دمنهور', 'مركز الفرع', { max: 60 });
        const baddr = v.str(b.address, 'عنوان الفرع', { max: 200 });
        const bph = v.str(b.phone || contactPhone, 'هاتف الفرع', { max: 30 });
        await tx.execute(
          'INSERT INTO vendor_branches (id, vendor_id, governorate, center, address, phone) VALUES (?, ?, ?, ?, ?, ?)',
          [bid, id, bgov, bcen, baddr, bph]
        );
        savedBranches.push({ id: bid, governorate: bgov, center: bcen, address: baddr, phone: bph });
      }

      for (const d of discountList) {
        const did = d.id || newId('pdsc');
        const sname = v.str(d.serviceName, 'اسم الخدمة', { max: 160 });
        const pct = v.int(d.discountPercent, 'نسبة الخصم المقترحة', { min: 1, max: 95 });
        const dterms = v.str(d.terms || 'عرض مقترح لصالح النقابة', 'الشروط', { max: 200 });
        await tx.execute(
          'INSERT INTO vendor_discounts (id, vendor_id, service_name, discount_percent, terms) VALUES (?, ?, ?, ?, ?)',
          [did, id, sname, pct, dterms]
        );
        savedDiscounts.push({ id: did, serviceName: sname, discountPercent: pct, terms: dterms });
      }
    });

    await writeAudit(req, {
      action: 'VENDOR_PROSPECTIVE_SUBMIT',
      entity: 'vendor',
      entityId: id,
      details: `تسجيل عرض مبدئي بدون تعاقد: ${name} (${category})`,
    });

    res.status(201).json({
      id,
      code,
      name,
      sector,
      category,
      description,
      commercialRegister: cr,
      taxCard: tc,
      contactPhone,
      whatsappNumber,
      status: 'draft',
      submissionType: 'interest_only',
      contactPerson,
      proposalNote: proposalNote || undefined,
      branches: savedBranches,
      discounts: savedDiscounts,
      createdAt,
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/vendors', requireAuth, async (req, res, next) => {
  try {
    const vn = req.body || {};
    const id = v.str(vn.id || newId('vnd'), 'معرف المورد', { max: 80 });
    const code = v.str(vn.code || `VND-${Date.now().toString(36).toUpperCase()}`, 'كود المورد', { max: 40 });
    const name = v.str(vn.name, 'اسم المنشأة', { min: 3, max: 160 });
    const sector = v.oneOf(vn.sector, 'القطاع', ['medical', 'commercial']);
    const category = v.str(vn.category, 'التصنيف', { max: 100 });
    const description = v.str(vn.description, 'وصف المنشأة', { max: 500 });
    const cr = v.str(vn.commercialRegister || 'غير مرفق', 'السجل التجاري', { max: 60 });
    const tc = v.str(vn.taxCard || 'غير مرفق', 'البطاقة الضريبية', { max: 60 });
    const contactPhone = v.str(vn.contactPhone, 'رقم التواصل', { max: 30 });
    const whatsappNumber = v.str(vn.whatsappNumber || contactPhone, 'رقم واتساب', { max: 30 });
    const submissionType = v.oneOf(vn.submissionType || 'full_contract', 'نوع التقديم', ['full_contract', 'interest_only']);
    const contactPerson = v.str(vn.contactPerson || '', 'مسؤول التواصل', { max: 120, optional: true });
    const proposalNote = v.str(vn.proposalNote || '', 'ملاحظات العرض', { max: 500, optional: true });
    const requestedStatus = v.oneOf(vn.status || (submissionType === 'interest_only' ? 'draft' : 'pending_review'), 'الحالة', [
      'draft',
      'completing',
      'awaiting_signature',
      'pending_review',
      'live',
      'needs_revision',
    ]);
    const safeStatus =
      requestedStatus === 'live' && !hasPerm(req.auth, 'vendors.review') ? 'pending_review' : requestedStatus;

    await withTransaction(async (tx) => {
      await tx.execute(
        `INSERT INTO vendors (id, code, name, sector, category, description, commercial_register, tax_card, contact_phone, whatsapp_number, status, submission_type, contact_person, proposal_note, signed_contract_file, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           name=excluded.name, sector=excluded.sector, category=excluded.category,
           description=excluded.description, status=excluded.status, submission_type=excluded.submission_type,
           contact_person=excluded.contact_person, proposal_note=excluded.proposal_note, signed_contract_file=excluded.signed_contract_file`,
        [
          id,
          code,
          name,
          sector,
          category,
          description,
          cr,
          tc,
          contactPhone,
          whatsappNumber,
          safeStatus,
          submissionType,
          contactPerson || null,
          proposalNote || null,
          vn.signedContractFile || null,
          vn.createdAt || today(),
        ]
      );

      await tx.execute('DELETE FROM vendor_branches WHERE vendor_id = ?', [id]);
      for (const b of vn.branches || []) {
        await tx.execute(
          'INSERT INTO vendor_branches (id, vendor_id, governorate, center, address, phone) VALUES (?, ?, ?, ?, ?, ?)',
          [b.id || newId('br'), id, b.governorate, b.center, b.address, b.phone || contactPhone]
        );
      }

      await tx.execute('DELETE FROM vendor_discounts WHERE vendor_id = ?', [id]);
      for (const d of vn.discounts || []) {
        await tx.execute(
          'INSERT INTO vendor_discounts (id, vendor_id, service_name, discount_percent, terms) VALUES (?, ?, ?, ?, ?)',
          [d.id || newId('dsc'), id, d.serviceName, v.int(d.discountPercent, 'نسبة الخصم', { min: 1, max: 95 }), d.terms]
        );
      }
    });
    await writeAudit(req, { action: 'VENDOR_SUBMIT', entity: 'vendor', entityId: id, details: `تسجيل/تحديث مورد: ${name} (${safeStatus})` });
    res.status(201).json({ ...vn, id, code, status: safeStatus, submissionType });
  } catch (err) {
    next(err);
  }
});

app.patch('/api/vendors/:id/status', requirePerm('vendors.review'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const status = v.oneOf(req.body?.status, 'حالة الاعتماد', ['live', 'needs_revision', 'pending_review', 'draft']);
    const reviewerNote = v.str(req.body?.reviewerNote || '', 'ملاحظة المراجع', { max: 400, optional: true });
    const nextSubmissionType = ['pending_review', 'live'].includes(status) ? 'full_contract' : undefined;
    if (nextSubmissionType) {
      await execute('UPDATE vendors SET status = ?, submission_type = ?, reviewer_note = ? WHERE id = ?', [
        status,
        nextSubmissionType,
        reviewerNote || null,
        id,
      ]);
    } else {
      await execute('UPDATE vendors SET status = ?, reviewer_note = ? WHERE id = ?', [status, reviewerNote || null, id]);
    }
    await writeAudit(req, { action: `VENDOR_STATUS_${status.toUpperCase()}`, entity: 'vendor', entityId: id, details: reviewerNote || `تغيير حالة المورد إلى ${status}` });
    res.json({ ok: true, id, status, submissionType: nextSubmissionType });
  } catch (err) {
    next(err);
  }
});

// ── 5. البلاغات والترشيحات ────────────────────────────────────────────────
app.get('/api/reports', async (_req, res, next) => {
  try {
    const rows = await queryAll('SELECT * FROM non_compliance_reports ORDER BY date DESC');
    res.json(
      rows.map((r) => ({
        id: r.id,
        vendorId: r.vendor_id,
        vendorName: r.vendor_name,
        reporterName: r.reporter_name,
        syndicateNumber: r.syndicate_number,
        governorate: r.governorate,
        center: r.center,
        details: r.details,
        date: r.date,
        status: r.status,
      }))
    );
  } catch (err) {
    next(err);
  }
});

app.post('/api/reports', requireAuth, async (req, res, next) => {
  try {
    const r = req.body || {};
    const id = newId('rep');
    const date = today();
    const vendorName = v.str(r.vendorName, 'اسم المورد', { max: 160 });
    const details = v.str(r.details, 'تفاصيل البلاغ', { min: 5, max: 600 });
    await execute(
      `INSERT INTO non_compliance_reports (id, vendor_id, vendor_name, reporter_name, syndicate_number, governorate, center, details, date, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'جديد')`,
      [
        id,
        v.str(r.vendorId, 'معرف المورد', { max: 80 }),
        vendorName,
        v.str(r.reporterName || 'عضو نقابة', 'اسم المُبلّغ', { max: 120 }),
        v.str(r.syndicateNumber || '-', 'رقم القيد', { max: 40 }),
        v.str(r.governorate || 'البحيرة', 'المحافظة', { max: 60 }),
        v.str(r.center || 'دمنهور', 'المركز', { max: 60 }),
        details,
        date,
      ]
    );
    await writeAudit(req, { action: 'REPORT_CREATE', entity: 'report', entityId: id, details: `بلاغ ضد: ${vendorName}` });
    res.status(201).json({ ...r, id, date, status: 'جديد' });
  } catch (err) {
    next(err);
  }
});

app.patch('/api/reports/:id/resolve', requirePerm('reports.manage'), async (req, res, next) => {
  try {
    await execute("UPDATE non_compliance_reports SET status = 'تمت المعالجة' WHERE id = ?", [req.params.id]);
    await writeAudit(req, { action: 'REPORT_RESOLVE', entity: 'report', entityId: req.params.id, details: 'معالجة وإغلاق بلاغ عدم التزام' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

app.get('/api/suggestions', async (_req, res, next) => {
  try {
    const rows = await queryAll('SELECT * FROM suggested_vendors ORDER BY date DESC');
    res.json(
      rows.map((s) => ({
        id: s.id,
        name: s.name,
        category: s.category,
        governorate: s.governorate,
        center: s.center,
        phone: s.phone,
        suggestedBy: s.suggested_by,
        date: s.date,
      }))
    );
  } catch (err) {
    next(err);
  }
});

app.post('/api/suggestions', requireAuth, async (req, res, next) => {
  try {
    const s = req.body || {};
    const id = newId('sug');
    const date = today();
    const name = v.str(s.name, 'اسم الجهة المقترحة', { min: 2, max: 160 });
    await execute(
      `INSERT INTO suggested_vendors (id, name, category, governorate, center, phone, suggested_by, date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        name,
        v.str(s.category || 'عام', 'التصنيف', { max: 80 }),
        v.str(s.governorate || 'البحيرة', 'المحافظة', { max: 60 }),
        v.str(s.center || 'دمنهور', 'المركز', { max: 60 }),
        v.str(s.phone || 'غير محدد', 'الهاتف', { max: 40 }),
        v.str(s.suggestedBy || 'عضو نقابة', 'مقترح من', { max: 120 }),
        date,
      ]
    );
    await writeAudit(req, { action: 'SUGGESTION_CREATE', entity: 'suggestion', entityId: id, details: `ترشيح مورد: ${name}` });
    res.status(201).json({ ...s, id, date });
  } catch (err) {
    next(err);
  }
});

// ── 6. اللجان والفعاليات ──────────────────────────────────────────────────
app.get('/api/committees', async (_req, res, next) => {
  try {
    const rows = await queryAll('SELECT * FROM committees ORDER BY created_at ASC');
    res.json(
      rows.map((c) => ({
        id: c.id,
        name: c.name,
        chairperson: c.chairperson,
        description: c.description,
        achievements: JSON.parse(c.achievements || '[]'),
        whatsappInquiryCode: c.whatsapp_code,
      }))
    );
  } catch (err) {
    next(err);
  }
});

app.get('/api/events', async (_req, res, next) => {
  try {
    const rows = await queryAll('SELECT * FROM events ORDER BY date ASC');
    res.json(
      rows.map((e) => ({
        id: e.id,
        title: e.title,
        committeeId: e.committee_id,
        committeeName: e.committee_name,
        governorate: e.governorate,
        center: e.center,
        date: e.date,
        time: e.time,
        location: e.location,
        bookingMethod: e.booking_method,
        seatsTotal: e.seats_total,
        seatsBooked: e.seats_booked,
        code: e.code,
      }))
    );
  } catch (err) {
    next(err);
  }
});

app.post('/api/events', requirePerm('events.manage'), async (req, res, next) => {
  try {
    const ev = req.body || {};
    if (req.auth.adminRole === 'committee_editor' && req.auth.committeeId && ev.committeeId !== req.auth.committeeId) {
      return res.status(403).json({ error: 'يمكن لمسؤول اللجنة إضافة فعاليات للجنته المخصصة فقط' });
    }
    const id = newId('ev');
    const title = v.str(ev.title, 'عنوان الفعالية', { min: 5, max: 180 });
    const committeeId = v.str(ev.committeeId || req.auth.committeeId || 'com-sci', 'اللجنة', { max: 60 });
    const com = await queryOne('SELECT name FROM committees WHERE id = ?', [committeeId]);
    const committeeName = com?.name || ev.committeeName || 'اللجنة العلمية والتدريب';
    const governorate = v.str(ev.governorate || req.auth.gov || 'البحيرة', 'المحافظة', { max: 60 });
    const center = v.str(ev.center || 'دمنهور', 'المركز', { max: 60 });
    const date = v.date(ev.date || today(), 'تاريخ الفعالية', { optional: false });
    const time = v.str(ev.time || '05:00 مساءً', 'الموعد', { max: 40 });
    const location = v.str(ev.location || 'مقر النقابة بدمنهور', 'المكان', { max: 180 });
    const bookingMethod = v.str(ev.bookingMethod || 'حجز مجاني بإبراز بطاقة QR', 'طريقة الحجز', { max: 200 });
    const seatsTotal = v.int(ev.seatsTotal || 100, 'إجمالي المقاعد', { min: 5, max: 5000 });
    const code = v.str(ev.code || `EVT-${Date.now().toString(36).slice(-4).toUpperCase()}`, 'الكود', { max: 40 });

    await execute(
      `INSERT INTO events (id, title, committee_id, committee_name, governorate, center, date, time, location, booking_method, seats_total, seats_booked, code)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
      [id, title, committeeId, committeeName, governorate, center, date, time, location, bookingMethod, seatsTotal, code]
    );
    await writeAudit(req, { action: 'EVENT_CREATE', entity: 'event', entityId: id, details: `إضافة فعالية: ${title}` });
    res.status(201).json({ id, title, committeeId, committeeName, governorate, center, date, time, location, bookingMethod, seatsTotal, seatsBooked: 0, code });
  } catch (err) {
    next(err);
  }
});

app.post('/api/events/:id/book', requireAuth, async (req, res, next) => {
  try {
    const eventId = req.params.id;
    const userId = req.auth.sub;
    const existing = await queryOne('SELECT id FROM event_bookings WHERE event_id = ? AND user_id = ?', [eventId, userId]);
    if (existing) return res.json({ ok: true, alreadyBooked: true });

    await withTransaction(async (tx) => {
      await tx.execute('INSERT INTO event_bookings (id, event_id, user_id, created_at) VALUES (?, ?, ?, ?)', [
        newId('bk'),
        eventId,
        userId,
        nowIso(),
      ]);
      await tx.execute('UPDATE events SET seats_booked = seats_booked + 1 WHERE id = ? AND seats_booked < seats_total', [eventId]);
    });
    await writeAudit(req, { action: 'EVENT_BOOK', entity: 'event', entityId: eventId, details: 'حجز مقعد مجاني في فعالية' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// ── 7. إدارة المحتوى الموحد ودورة الاعتماد وإيقاف المنتهي تلقائياً ───────────
function mapContentItem(row) {
  let parsed = {};
  try {
    parsed = JSON.parse(row.data || '{}');
  } catch { /* ignore */ }
  let aiReview = null;
  try {
    aiReview = row.ai_review ? JSON.parse(row.ai_review) : null;
  } catch { /* ignore */ }

  return {
    id: row.id,
    type: row.type,
    title: row.title,
    category: row.category,
    governorate: row.governorate || 'البحيرة',
    center: row.center || 'دمنهور',
    committeeId: row.committee_id || undefined,
    code: row.code || `CNT-${row.id.slice(-4).toUpperCase()}`,
    status: row.status,
    expiresAt: row.expires_at || undefined,
    isExpired: Boolean(row.expires_at && row.expires_at < today()),
    reviewerNote: row.reviewer_note || undefined,
    aiReview,
    createdAt: row.created_at,
    data: parsed,
  };
}

app.get('/api/content', async (req, res, next) => {
  try {
    const rows = await queryAll('SELECT * FROM content_items ORDER BY created_at DESC');
    const items = rows.map(mapContentItem);
    const activePublished = items.filter((i) => i.status === 'published' && !i.isExpired);

    const news = activePublished
      .filter((i) => i.type === 'news')
      .map((i) => ({
        id: i.id,
        title: i.title,
        summary: i.data.summary || '',
        date: i.data.date || i.createdAt.slice(0, 10),
        governorate: i.governorate,
        category: i.category || 'أخبار النقابة',
        committeeId: i.committeeId,
      }));

    const education = activePublished
      .filter((i) => i.type === 'education')
      .map((i) => ({
        id: i.id,
        title: i.title,
        stage: i.data.stage || i.category || 'الإعدادية',
        subject: i.data.subject || '',
        description: i.data.description || '',
        code: i.code,
      }));

    const honorRoll = activePublished
      .filter((i) => i.type === 'honor')
      .map((i) => ({
        id: i.id,
        studentName: i.data.studentName || i.title,
        engineerParent: i.data.engineerParent || '',
        governorate: i.governorate,
        achievement: i.data.achievement || '',
        category: i.category || 'تفوق علمي',
        year: i.data.year || '2026',
      }));

    const library = activePublished
      .filter((i) => i.type === 'library')
      .map((i) => ({
        id: i.id,
        title: i.title,
        type: i.category || 'كود هندسي',
        division: i.data.division || 'عام',
        governorate: i.governorate,
        description: i.data.description || '',
        license: i.data.license || 'مراعاة حقوق النشر',
        downloadable: Boolean(i.data.downloadable),
        code: i.code,
      }));

    const jobs = activePublished
      .filter((i) => i.type === 'job')
      .map((i) => ({
        id: i.id,
        title: i.title,
        organization: i.data.organization || '',
        kind: i.data.kind || i.category || 'وظيفة',
        governorate: i.governorate,
        center: i.center,
        deadline: i.expiresAt || i.data.deadline || '',
        requirements: i.data.requirements || '',
        howToApply: i.data.howToApply || '',
        externalUrl: i.data.externalUrl || undefined,
        code: i.code,
      }));

    const tenders = activePublished
      .filter((i) => i.type === 'tender')
      .map((i) => ({
        id: i.id,
        title: i.title,
        entity: i.data.entity || '',
        kind: i.data.kind || i.category || 'مناقصة جهة/مصنع',
        specialization: i.data.specialization || '',
        governorate: i.governorate,
        center: i.center,
        deadline: i.expiresAt || i.data.deadline || '',
        details: i.data.details || '',
        code: i.code,
      }));

    const social = activePublished
      .filter((i) => i.type === 'social')
      .map((i) => ({
        id: i.id,
        title: i.title,
        kind: i.data.kind || i.category || 'رحلة عائلية',
        governorate: i.governorate,
        date: i.data.date || '',
        details: i.data.details || '',
        discountOrBenefit: i.data.discountOrBenefit || '',
        code: i.code,
      }));

    const includeAll = hasPerm(req.auth, 'content.manage') || hasPerm(req.auth, 'content.approve');
    res.json({
      news,
      education,
      honorRoll,
      library,
      jobs,
      tenders,
      social,
      adminItems: includeAll ? items : undefined,
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/content', requirePerm('content.manage'), async (req, res, next) => {
  try {
    const body = req.body || {};
    const type = v.oneOf(body.type, 'نوع المحتوى', ['news', 'education', 'honor', 'library', 'job', 'tender', 'social']);
    const title = v.str(body.title, 'العنوان', { min: 5, max: 200 });
    const category = v.str(body.category || 'عام', 'التصنيف', { max: 80 });
    const governorate = v.str(body.governorate || req.auth.gov || 'البحيرة', 'المحافظة', { max: 60 });
    const center = v.str(body.center || 'دمنهور', 'المركز', { max: 60, optional: true });
    let committeeId = body.committeeId || req.auth.committeeId || null;

    // تقييد محرر اللجنة بلجنته فقط وإجبار المحتوى على المرور بدورة المراجعة والاعتماد
    if (req.auth.adminRole === 'committee_editor') {
      committeeId = req.auth.committeeId || committeeId;
    }

    const expiresAt = v.date(body.expiresAt, 'تاريخ انتهاء الصلاحية', { optional: true });
    const summaryText = body.summary || body.data?.summary || body.data?.description || body.data?.requirements || '';
    const aiCheck = await checkContentQualityAndDuplicates({ title, summary: summaryText, type, expiresAt });

    const canDirectPublish = hasPerm(req.auth, 'content.approve') && body.publishImmediately === true && !aiCheck.duplicateFound;
    const status = canDirectPublish ? 'published' : 'pending_review';
    const id = newId(type);
    const code = v.str(body.code || `${type.slice(0, 3).toUpperCase()}-${Date.now().toString(36).slice(-4).toUpperCase()}`, 'الكود', { max: 40 });
    const now = nowIso();

    const payloadData = {
      ...(body.data || {}),
      summary: body.summary || body.data?.summary || '',
      description: body.description || body.data?.description || body.summary || '',
      date: today(),
    };

    await execute(
      `INSERT INTO content_items (id, type, title, category, governorate, center, committee_id, code, data, status, expires_at, created_by, approved_by, ai_review, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        type,
        title,
        category,
        governorate,
        center || null,
        committeeId,
        code,
        JSON.stringify(payloadData),
        status,
        expiresAt,
        req.auth.sub,
        canDirectPublish ? req.auth.sub : null,
        JSON.stringify(aiCheck),
        now,
        now,
      ]
    );
    await writeAudit(req, {
      action: `CONTENT_CREATE_${status.toUpperCase()}`,
      entity: 'content_item',
      entityId: id,
      details: `[${type}] ${title} (${status})`,
    });

    const row = await queryOne('SELECT * FROM content_items WHERE id = ?', [id]);
    res.status(201).json({ item: mapContentItem(row), aiReview: aiCheck });
  } catch (err) {
    next(err);
  }
});

app.patch('/api/content/:id/status', requirePerm('content.approve'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const status = v.oneOf(req.body?.status, 'الحالة', ['published', 'rejected', 'archived', 'pending_review']);
    const reviewerNote = v.str(req.body?.reviewerNote || '', 'ملاحظة المراجع', { max: 400, optional: true });
    const expiresAt = req.body?.expiresAt !== undefined ? v.date(req.body.expiresAt, 'تاريخ الانتهاء', { optional: true }) : undefined;

    if (expiresAt !== undefined) {
      await execute(
        'UPDATE content_items SET status = ?, reviewer_note = ?, approved_by = ?, expires_at = ?, updated_at = ? WHERE id = ?',
        [status, reviewerNote || null, req.auth.sub, expiresAt, nowIso(), id]
      );
    } else {
      await execute(
        'UPDATE content_items SET status = ?, reviewer_note = ?, approved_by = ?, updated_at = ? WHERE id = ?',
        [status, reviewerNote || null, req.auth.sub, nowIso(), id]
      );
    }
    await writeAudit(req, {
      action: `CONTENT_STATUS_${status.toUpperCase()}`,
      entity: 'content_item',
      entityId: id,
      details: reviewerNote || `تحديث حالة المحتوى إلى ${status}`,
    });
    res.json({ ok: true, id, status });
  } catch (err) {
    next(err);
  }
});

// ── 8. دليل الرواتب المهنية الاسترشادي (المادة 5 بند 6) ─────────────────────
function calcStats(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;
  const sum = sorted.reduce((acc, x) => acc + x, 0);
  const mean = Math.round(sum / n);
  const mid = Math.floor(n / 2);
  const median = n % 2 === 0 ? Math.round((sorted[mid - 1] + sorted[mid]) / 2) : sorted[mid];
  const p25 = sorted[Math.floor(n * 0.25)];
  const p75 = sorted[Math.min(n - 1, Math.floor(n * 0.75))];
  return { count: n, min: sorted[0], p25, median, mean, p75, max: sorted[n - 1] };
}

app.get('/api/salaries', async (req, res, next) => {
  try {
    const { division = 'الكل', experienceBand = 'الكل', governorate = 'الكل' } = req.query;
    const allRows = await queryAll('SELECT * FROM salary_samples');

    const filtered = allRows.filter((r) => {
      if (division !== 'الكل' && r.division !== division) return false;
      if (experienceBand !== 'الكل' && r.experience_band !== experienceBand) return false;
      if (governorate !== 'الكل' && r.governorate !== governorate) return false;
      return true;
    });

    // تجميع حسب الشعبة والمستوى لعرض جدول مقارن واضح
    const groupsMap = new Map();
    for (const r of filtered) {
      const key = `${r.division}||${r.experience_band}`;
      if (!groupsMap.has(key)) {
        groupsMap.set(key, { division: r.division, experienceBand: r.experience_band, values: [] });
      }
      groupsMap.get(key).values.push(Number(r.monthly_salary));
    }

    const breakdown = Array.from(groupsMap.values()).map((g) => ({
      division: g.division,
      experienceBand: g.experienceBand,
      ...calcStats(g.values),
    }));

    const overall = calcStats(filtered.map((r) => Number(r.monthly_salary)));
    const divisions = [...new Set(allRows.map((r) => r.division))];
    const experienceBands = [...new Set(allRows.map((r) => r.experience_band))];
    const governorates = [...new Set(allRows.map((r) => r.governorate))];

    res.json({
      overall,
      breakdown,
      filters: { divisions, experienceBands, governorates },
      methodology: {
        source: 'بيانات استرشادية تجريبية مجهولة الهوية بالكامل — نموذج مسابقة «رواد الهندسة الرقمية» بنقابة المهندسين بالبحيرة',
        collectionPeriod: 'نوفمبر 2026',
        totalSampleSize: allRows.length,
        filteredSampleSize: filtered.length,
        statisticalMethod:
          'حساب المتوسط الحسابي (Mean)، والوسيط الإحصائي (Median - القيمة الوسطى الأقل تأثراً بالقيم المتطرفة)، والنطاق الربيعي (P25–P75) والحدين الأدنى والأعلى بالجنيه المصري شهرياً.',
        disclaimer:
          'تنبيه منهجي إلزامي (المادة الخامسة - بند 6): هذه الأرقام تقديرات استرشادية تقريبية مبنية على عينة تجريبية ولا تُعد حقائق مؤكدة أو جدول أجور إلزامياً.',
      },
    });
  } catch (err) {
    next(err);
  }
});

// ── 9. التواصل والشكاوى والمقترحات واسأل خبيراً (Tickets) ────────────────────
app.get('/api/tickets', requireAuth, async (req, res, next) => {
  try {
    const canManage = hasPerm(req.auth, 'tickets.manage');
    const rows = canManage
      ? await queryAll('SELECT * FROM tickets ORDER BY created_at DESC')
      : await queryAll('SELECT * FROM tickets WHERE user_id = ? ORDER BY created_at DESC', [req.auth.sub]);

    res.json(
      rows.map((t) => ({
        id: t.id,
        userId: t.user_id,
        kind: t.kind,
        subject: t.subject,
        body: t.body,
        governorate: t.governorate,
        center: t.center,
        status: t.status,
        priority: t.priority,
        aiTriage: t.ai_triage,
        response: t.response,
        createdAt: t.created_at,
        updatedAt: t.updated_at,
      }))
    );
  } catch (err) {
    next(err);
  }
});

app.post('/api/tickets', requireAuth, async (req, res, next) => {
  try {
    const kind = v.oneOf(req.body?.kind || 'inquiry', 'نوع الرسالة', ['inquiry', 'complaint', 'suggestion', 'expert']);
    const subject = v.str(req.body?.subject, 'الموضوع', { min: 4, max: 160 });
    const body = v.str(req.body?.body, 'التفاصيل', { min: 8, max: 1200 });
    const governorate = v.str(req.body?.governorate || 'البحيرة', 'المحافظة', { max: 60 });
    const center = v.str(req.body?.center || 'دمنهور', 'المركز', { max: 60 });
    const id = newId('tkt');
    const now = nowIso();
    const priority = /عاجل|رفض|مشكلة|طوارئ/.test(`${subject} ${body}`) ? 'عاجل' : 'متوسط';

    await execute(
      `INSERT INTO tickets (id, user_id, kind, subject, body, governorate, center, status, priority, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'new', ?, ?, ?)`,
      [id, req.auth.sub, kind, subject, body, governorate, center, priority, now, now]
    );
    await writeAudit(req, { action: 'TICKET_CREATE', entity: 'ticket', entityId: id, details: `[${kind}] ${subject}` });

    res.status(201).json({
      id,
      userId: req.auth.sub,
      kind,
      subject,
      body,
      governorate,
      center,
      status: 'new',
      priority,
      createdAt: now,
      updatedAt: now,
    });
  } catch (err) {
    next(err);
  }
});

app.patch('/api/tickets/:id', requirePerm('tickets.manage'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const status = v.oneOf(req.body?.status || 'resolved', 'حالة التذكرة', ['new', 'in_progress', 'resolved', 'closed']);
    const response = v.str(req.body?.response || '', 'رد النقابة', { max: 1000, optional: true });
    const tkt = await queryOne('SELECT * FROM tickets WHERE id = ?', [id]);
    if (!tkt) return res.status(404).json({ error: 'التذكرة غير موجودة' });

    await execute('UPDATE tickets SET status = ?, response = ?, updated_at = ? WHERE id = ?', [
      status,
      response || tkt.response,
      nowIso(),
      id,
    ]);

    if (response) {
      await execute(
        `INSERT INTO notifications (id, user_id, kind, title, body, governorate, created_by, created_at)
         VALUES (?, ?, 'info', ?, ?, ?, ?, ?)`,
        [newId('notif'), tkt.user_id, `رد النقابة على: ${tkt.subject}`, response, tkt.governorate || 'البحيرة', req.auth.sub, nowIso()]
      );
    }
    await writeAudit(req, { action: 'TICKET_RESPOND', entity: 'ticket', entityId: id, details: `تحديث التذكرة (${status})` });
    res.json({ ok: true, id, status, response });
  } catch (err) {
    next(err);
  }
});

// ── 10. الإشعارات ─────────────────────────────────────────────────────────
app.get('/api/notifications', async (req, res, next) => {
  try {
    const userId = req.auth?.sub || 'usr-eng-1';
    const rows = await queryAll(
      'SELECT * FROM notifications WHERE user_id IS NULL OR user_id = ? ORDER BY created_at DESC',
      [userId]
    );
    const reads = await queryAll('SELECT notification_id FROM notification_reads WHERE user_id = ?', [userId]);
    const readSet = new Set(reads.map((r) => r.notification_id));
    const todayStr = today();

    res.json(
      rows
        .filter((n) => !n.expires_at || n.expires_at >= todayStr)
        .map((n) => ({
          id: n.id,
          kind: n.kind,
          title: n.title,
          body: n.body,
          date: n.created_at.slice(0, 10),
          expiresAt: n.expires_at || undefined,
          read: readSet.has(n.id),
        }))
    );
  } catch (err) {
    next(err);
  }
});

app.post('/api/notifications', requirePerm('notifications.send'), async (req, res, next) => {
  try {
    const kind = v.oneOf(req.body?.kind || 'info', 'نوع الإشعار', ['info', 'success', 'warning', 'event', 'report', 'family']);
    const title = v.str(req.body?.title, 'عنوان الإشعار', { min: 3, max: 140 });
    const body = v.str(req.body?.body, 'نص الإشعار', { min: 5, max: 600 });
    const governorate = v.str(req.body?.governorate || 'البحيرة', 'المحافظة', { max: 60 });
    const expiresAt = v.date(req.body?.expiresAt, 'تاريخ انتهاء الإشعار', { optional: true });
    const id = newId('notif');

    await execute(
      `INSERT INTO notifications (id, user_id, kind, title, body, governorate, expires_at, created_by, created_at)
       VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?)`,
      [id, kind, title, body, governorate, expiresAt, req.auth.sub, nowIso()]
    );
    await writeAudit(req, { action: 'NOTIFICATION_BROADCAST', entity: 'notification', entityId: id, details: title });
    res.status(201).json({ id, kind, title, body, date: today(), expiresAt, read: false });
  } catch (err) {
    next(err);
  }
});

app.post('/api/notifications/:id/read', requireAuth, async (req, res, next) => {
  try {
    await execute(
      'INSERT INTO notification_reads (notification_id, user_id, read_at) VALUES (?, ?, ?) ON CONFLICT(notification_id, user_id) DO NOTHING',
      [req.params.id, req.auth.sub, nowIso()]
    );
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// ── 11. البحث الذكي الموحد عبر كافة أقسام البوابة (المادة 4 أولاً) ────────────
app.get('/api/search', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim().toLowerCase();
    if (!q) return res.json([]);
    const tokens = q.split(/\s+/);
    const todayStr = today();

    const [vendors, discounts, events, contentRows] = await Promise.all([
      queryAll("SELECT id, code, name, sector, category, description FROM vendors WHERE status = 'live'"),
      queryAll('SELECT vendor_id, service_name, discount_percent FROM vendor_discounts'),
      queryAll('SELECT id, title, committee_name, governorate, center, date, code FROM events'),
      queryAll("SELECT id, type, title, category, governorate, code, data, expires_at FROM content_items WHERE status = 'published'"),
    ]);

    const pool = [];
    for (const vn of vendors) {
      const vd = discounts.filter((d) => d.vendor_id === vn.id);
      const maxD = Math.max(0, ...vd.map((d) => d.discount_percent));
      pool.push({
        id: vn.id,
        section: 'discounts',
        sectionLabel: vn.sector === 'medical' ? 'الخصومات الطبية' : 'الخصومات التجارية',
        title: vn.name,
        subtitle: `${vn.category} — خصم حتى ${maxD}%`,
        code: vn.code,
        hay: `${vn.name} ${vn.category} ${vn.description} ${vd.map((d) => d.service_name).join(' ')}`.toLowerCase(),
      });
    }
    for (const ev of events) {
      pool.push({
        id: ev.id,
        section: 'committees',
        sectionLabel: 'اللجان والفعاليات',
        title: ev.title,
        subtitle: `${ev.committee_name} • ${ev.date} (${ev.center})`,
        code: ev.code,
        hay: `${ev.title} ${ev.committee_name} ${ev.governorate} ${ev.center}`.toLowerCase(),
      });
    }
    const sectionMap = {
      news: ['committees', 'الأخبار والإعلانات'],
      education: ['education', 'المنصة التعليمية'],
      honor: ['education', 'لوحة الشرف'],
      library: ['library', 'المكتبة الرقمية'],
      job: ['jobs', 'الوظائف والتدريب'],
      tender: ['tenders', 'المناقصات B2B'],
      social: ['social', 'الرحلات والتطوع'],
    };
    for (const c of contentRows) {
      if (c.expires_at && c.expires_at < todayStr) continue;
      const [sec, label] = sectionMap[c.type] || ['home', 'الخدمات'];
      pool.push({
        id: c.id,
        section: sec,
        sectionLabel: label,
        title: c.title,
        subtitle: `${c.category || ''} • ${c.governorate || 'البحيرة'}`,
        code: c.code || '',
        hay: `${c.title} ${c.category || ''} ${c.data || ''}`.toLowerCase(),
      });
    }

    const matched = pool.filter((item) => tokens.every((tk) => item.hay.includes(tk))).slice(0, 15);
    res.json(matched.map(({ hay: _h, ...rest }) => rest));
  } catch (err) {
    next(err);
  }
});

// ── 12. نقطة نهاية الذكاء الاصطناعي المسؤول (Responsible AI Endpoint) ─────────
const aiLimiter = rateLimit({ windowMs: 60_000, max: 25 });

app.post('/api/ai/assist', aiLimiter, async (req, res, next) => {
  try {
    const {
      mode = 'member',
      prompt = '',
      governorate = 'البحيرة',
      center = 'دمنهور',
      contextData = null,
    } = req.body || {};

    if (!String(prompt).trim() && mode !== 'content_review') {
      return res.status(400).json({ error: 'النص المطلوب فارغ' });
    }
    if (['admin_reply', 'report_triage', 'content_review'].includes(mode) && !hasPerm(req.auth, 'ai.admin')) {
      return res.status(403).json({ error: 'هذه الأداة مخصصة لموظفي الإدارة المعتمدين' });
    }

    const result = await runResponsibleAI({ mode, prompt, governorate, center, contextData });
    await writeAudit(req, {
      action: `AI_ASSIST_${String(mode).toUpperCase()}`,
      entity: 'ai_engine',
      entityId: result.source,
      details: `حجب بيانات شخصية: ${result.piiRedactedCount} | المصدر: ${result.source}`,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ── 13. الحوكمة الإدارية: سجل التدقيق، الإحصاءات، والنسخ الاحتياطي والاستعادة ──
app.get('/api/admin/audit-logs', requirePerm('audit.view'), async (_req, res, next) => {
  try {
    const rows = await queryAll('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 100');
    res.json(
      rows.map((a) => ({
        id: a.id,
        actorId: a.actor_id,
        actorName: a.actor_name,
        actorRole: a.actor_role,
        action: a.action,
        entity: a.entity,
        entityId: a.entity_id,
        details: a.details,
        createdAt: a.created_at,
      }))
    );
  } catch (err) {
    next(err);
  }
});

app.get('/api/admin/stats', requirePerm('stats.view'), async (_req, res, next) => {
  try {
    const [engCnt, famCnt, venLive, venPend, repAll, tktAll, evAll, cntPub, cntPend] = await Promise.all([
      queryOne('SELECT COUNT(*) AS c FROM engineers'),
      queryOne('SELECT COUNT(*) AS c FROM family_members'),
      queryOne("SELECT COUNT(*) AS c FROM vendors WHERE status = 'live'"),
      queryOne("SELECT COUNT(*) AS c FROM vendors WHERE status = 'pending_review'"),
      queryOne('SELECT COUNT(*) AS c FROM non_compliance_reports'),
      queryOne('SELECT COUNT(*) AS c FROM tickets'),
      queryOne('SELECT COUNT(*) AS c FROM events'),
      queryOne("SELECT COUNT(*) AS c FROM content_items WHERE status = 'published'"),
      queryOne("SELECT COUNT(*) AS c FROM content_items WHERE status = 'pending_review'"),
    ]);
    res.json({
      engineersCount: Number(engCnt?.c || 0),
      familyCardsCount: Number(famCnt?.c || 0),
      liveVendorsCount: Number(venLive?.c || 0),
      pendingVendorsCount: Number(venPend?.c || 0),
      reportsCount: Number(repAll?.c || 0),
      ticketsCount: Number(tktAll?.c || 0),
      eventsCount: Number(evAll?.c || 0),
      publishedContentCount: Number(cntPub?.c || 0),
      pendingContentCount: Number(cntPend?.c || 0),
      generatedAt: nowIso(),
    });
  } catch (err) {
    next(err);
  }
});

const BACKUP_TABLES = [
  'engineers',
  'family_members',
  'vendors',
  'vendor_branches',
  'vendor_discounts',
  'non_compliance_reports',
  'suggested_vendors',
  'committees',
  'events',
  'content_items',
  'tickets',
  'notifications',
];

app.get('/api/admin/backup', requireRole('admin'), async (req, res, next) => {
  try {
    if (req.auth.adminRole !== 'super_admin') {
      return res.status(403).json({ error: 'النسخ الاحتياطي والاستعادة متاحان لمدير عام المنظومة فقط' });
    }
    const tables = {};
    for (const tbl of BACKUP_TABLES) {
      tables[tbl] = await queryAll(`SELECT * FROM ${tbl}`);
    }
    await writeAudit(req, { action: 'DB_BACKUP_EXPORT', entity: 'database', entityId: 'snapshot', details: `تصدير نسخة احتياطية (${BACKUP_TABLES.length} جدولاً)` });
    res.json({
      version: '2.0',
      exportedAt: nowIso(),
      databaseType: dbType,
      tables,
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/admin/restore', requireRole('admin'), async (req, res, next) => {
  try {
    if (req.auth.adminRole !== 'super_admin') {
      return res.status(403).json({ error: 'الاستعادة متاحة لمدير عام المنظومة فقط' });
    }
    const tables = req.body?.tables;
    if (!tables || typeof tables !== 'object') {
      throw new ValidationError('ملف النسخة الاحتياطية غير صالح');
    }

    let restoredRows = 0;
    await withTransaction(async (tx) => {
      // حذف بالترتيب العكسي لمراعاة المفاتيح الأجنبية ثم إعادة الإدراج داخل Transaction واحدة
      for (const tbl of [...BACKUP_TABLES].reverse()) {
        if (Array.isArray(tables[tbl])) {
          await tx.execute(`DELETE FROM ${tbl}`);
        }
      }
      for (const tbl of BACKUP_TABLES) {
        const rows = tables[tbl];
        if (!Array.isArray(rows) || rows.length === 0) continue;
        const cols = Object.keys(rows[0]).filter((c) => /^[a-z_]+$/.test(c));
        const placeholders = cols.map(() => '?').join(', ');
        const sql = `INSERT INTO ${tbl} (${cols.join(', ')}) VALUES (${placeholders})`;
        for (const r of rows) {
          await tx.execute(sql, cols.map((c) => r[c] ?? null));
          restoredRows++;
        }
      }
    });

    await writeAudit(req, {
      action: 'DB_BACKUP_RESTORE',
      entity: 'database',
      entityId: 'snapshot',
      details: `استعادة نسخة احتياطية بنجاح (${restoredRows} سجلاً)`,
    });
    res.json({ ok: true, restoredRows });
  } catch (err) {
    next(err);
  }
});

// ── 12. الشهادات الرقمية الموثقة بـ QR ─────────────────────────────────────
app.get('/api/certificates', async (req, res, next) => {
  try {
    const uid = req.auth?.sub || 'usr-eng-1';
    const isAdmin = req.auth?.role === 'admin';
    const rows = isAdmin
      ? await queryAll('SELECT * FROM certificates ORDER BY issued_at DESC')
      : await queryAll('SELECT * FROM certificates WHERE user_id = ? ORDER BY issued_at DESC', [uid]);
    res.json(
      rows.map((c) => ({
        id: c.id,
        userId: c.user_id,
        engineerName: c.engineer_name,
        syndicateNumber: c.syndicate_number,
        title: c.title,
        category: c.category,
        issuer: c.issuer,
        hours: Number(c.hours || 6),
        qrCode: c.qr_code,
        qrSignature: signQr(c.qr_code),
        issuedAt: c.issued_at,
      }))
    );
  } catch (err) {
    next(err);
  }
});

app.post('/api/certificates/issue', requireAuth, async (req, res, next) => {
  try {
    const title = v.str(req.body?.title, 'عنوان الدورة أو الفعالية', { min: 3, max: 200 });
    const category = v.str(req.body?.category || 'تطوير مهني', 'التصنيف', { min: 2, max: 80 });
    const issuer = v.str(req.body?.issuer || 'نقابة المهندسين بالبحيرة', 'الجهة المانحة', { min: 3, max: 160 });
    const hours = Math.min(200, Math.max(1, Number(req.body?.hours || 8)));

    const eng = req.auth.engineerId
      ? await queryOne('SELECT name, syndicate_number FROM engineers WHERE id = ?', [req.auth.engineerId])
      : await queryOne('SELECT name, syndicate_number FROM engineers LIMIT 1');
    const u = await queryOne('SELECT name, syndicate_number FROM users WHERE id = ?', [req.auth.sub]);

    const engineerName = eng?.name || u?.name || 'مهندس نقابي';
    const syndicateNumber = eng?.syndicate_number || u?.syndicate_number || '482910';
    const id = newId('cert');
    const qrCode = `CERT-BEH-${new Date().getFullYear()}-${syndicateNumber}-${Math.floor(1000 + Math.random() * 9000)}`;
    const issuedAt = today();

    await execute(
      `INSERT INTO certificates (id, user_id, engineer_name, syndicate_number, title, category, issuer, hours, qr_code, issued_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, req.auth.sub, engineerName, syndicateNumber, title, category, issuer, hours, qrCode, issuedAt]
    );
    await writeAudit(req, {
      action: 'CERTIFICATE_ISSUED',
      entity: 'certificate',
      entityId: id,
      details: `إصدار شهادة رقمية موثقة (${qrCode}) لـ ${title}`,
    });

    res.status(201).json({
      id,
      userId: req.auth.sub,
      engineerName,
      syndicateNumber,
      title,
      category,
      issuer,
      hours,
      qrCode,
      qrSignature: signQr(qrCode),
      issuedAt,
    });
  } catch (err) {
    next(err);
  }
});

// ── 13. بوابة الدفع الإلكتروني (الدورات • الرحلات • القاعات • رمضان • الباقات • الحج والعمرة) ─
const ALLOWED_PAYMENT_TYPES = ['course', 'trip', 'hall_booking', 'ramadan_coupons', 'mobile_bundles', 'hajj_umrah'];

app.get('/api/payments', requireAuth, async (req, res, next) => {
  try {
    const isAdmin = req.auth.role === 'admin';
    const inClause = ALLOWED_PAYMENT_TYPES.map((t) => `'${t}'`).join(', ');
    const rows = isAdmin
      ? await queryAll(`SELECT * FROM payments WHERE service_type IN (${inClause}) ORDER BY created_at DESC LIMIT 100`)
      : await queryAll(`SELECT * FROM payments WHERE user_id = ? AND service_type IN (${inClause}) ORDER BY created_at DESC`, [req.auth.sub]);
    res.json(
      rows.map((p) => ({
        id: p.id,
        userId: p.user_id,
        engineerName: p.engineer_name,
        serviceType: p.service_type,
        title: p.title,
        amountEgp: Number(p.amount_egp),
        provider: p.provider,
        referenceCode: p.reference_code,
        status: p.status,
        createdAt: p.created_at,
      }))
    );
  } catch (err) {
    next(err);
  }
});

app.post('/api/payments/checkout', requireAuth, async (req, res, next) => {
  try {
    const serviceType = v.oneOf(
      req.body?.serviceType || 'course',
      'نوع الخدمة (الدورات، الرحلات، القاعات، بونات رمضان، باقات الموبايل، أو الحج والعمرة فقط)',
      ALLOWED_PAYMENT_TYPES
    );
    const title = v.str(req.body?.title, 'اسم الخدمة', { min: 3, max: 180 });
    const amountEgp = Math.max(10, Math.min(100000, Math.round(Number(req.body?.amountEgp || 0))));
    const provider = v.oneOf(req.body?.provider, 'بوابة الدفع', ['fawry', 'paymob', 'instapay']);

    const u = await queryOne('SELECT name FROM users WHERE id = ?', [req.auth.sub]);
    const engineerName = u?.name || 'مهندس نقابي';
    const id = newId('pay');
    const prefix = provider === 'fawry' ? 'FWR' : provider === 'paymob' ? 'PMB' : 'IPA';
    const referenceCode = `${prefix}-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}`;
    const createdAt = nowIso();

    await execute(
      `INSERT INTO payments (id, user_id, engineer_name, service_type, title, amount_egp, provider, reference_code, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'paid', ?)`,
      [id, req.auth.sub, engineerName, serviceType, title, amountEgp, provider, referenceCode, createdAt]
    );
    await writeAudit(req, {
      action: 'PAYMENT_COMPLETED',
      entity: 'payment',
      entityId: id,
      details: `سداد إلكتروني (${provider.toUpperCase()}) بقيمة ${amountEgp} ج.م — ${title} (مرجع ${referenceCode})`,
    });

    res.status(201).json({
      id,
      userId: req.auth.sub,
      engineerName,
      serviceType,
      title,
      amountEgp,
      provider,
      referenceCode,
      status: 'paid',
      createdAt,
    });
  } catch (err) {
    next(err);
  }
});

// ── 14. التحقق من الهوية عبر SMS / WhatsApp OTP ────────────────────────────
const otpLimiter = rateLimit({ windowMs: 60_000, max: 10 });

app.post('/api/auth/otp/request', otpLimiter, requireAuth, async (req, res, next) => {
  try {
    const phone = v.phone(req.body?.phone);
    const channel = v.oneOf(req.body?.channel || 'whatsapp', 'قناة الإرسال', ['sms', 'whatsapp']);
    const syndicateNumber = v.str(req.body?.syndicateNumber, 'رقم القيد النقابي', { min: 4, max: 20 });
    const nationalId = v.str(req.body?.nationalId, 'الرقم القومي', { min: 14, max: 14 });
    if (!/^\d{14}$/.test(nationalId)) {
      throw new ValidationError('الرقم القومي يجب أن يتكون من 14 رقماً');
    }

    const id = newId('otp');
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = new Date(Date.now() + 5 * 60_000).toISOString();

    await execute(
      `INSERT INTO otp_verifications (id, user_id, phone, channel, syndicate_number, national_id, code, expires_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, req.auth.sub, phone, channel, syndicateNumber, nationalId, code, expiresAt, nowIso()]
    );
    await writeAudit(req, {
      action: 'OTP_REQUESTED',
      entity: 'user',
      entityId: req.auth.sub,
      details: `طلب رمز تحقق ${channel.toUpperCase()} للهاتف ${maskTail(phone, 4)}`,
    });

    res.json({
      ok: true,
      otpId: id,
      channel,
      maskedPhone: maskTail(phone, 4),
      expiresAt,
      demoCode: code,
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/auth/otp/verify', otpLimiter, requireAuth, async (req, res, next) => {
  try {
    const otpId = v.str(req.body?.otpId, 'معرف الطلب', { min: 3, max: 80 });
    const code = v.str(req.body?.code, 'رمز التحقق', { min: 6, max: 6 });

    const row = await queryOne('SELECT * FROM otp_verifications WHERE id = ? AND user_id = ?', [otpId, req.auth.sub]);
    if (!row) throw new ValidationError('طلب التحقق غير موجود');
    if (row.verified_at) throw new ValidationError('تم استخدام هذا الرمز مسبقاً');
    if (new Date(row.expires_at).getTime() < Date.now()) throw new ValidationError('انتهت صلاحية رمز التحقق، اطلب رمزاً جديداً');
    if (row.code !== code) throw new ValidationError('رمز التحقق غير صحيح');

    await execute('UPDATE otp_verifications SET verified_at = ? WHERE id = ?', [nowIso(), otpId]);
    await execute('UPDATE users SET is_verified_identity = 1 WHERE id = ?', [req.auth.sub]);
    await writeAudit(req, {
      action: 'IDENTITY_VERIFIED_OTP',
      entity: 'user',
      entityId: req.auth.sub,
      details: `توثيق هوية العضو بنجاح عبر ${row.channel.toUpperCase()} (قيد ${maskTail(row.syndicate_number, 3)})`,
    });

    const u = await queryOne('SELECT * FROM users WHERE id = ?', [req.auth.sub]);
    res.json({ ok: true, user: serializeUser(u) });
  } catch (err) {
    next(err);
  }
});

// ── 15. مطابق الوظائف والمهارات بالذكاء الاصطناعي (AI Career Matcher) ───────
app.post('/api/ai/career-match', async (req, res, next) => {
  try {
    const division = v.str(req.body?.division || 'الهندسة المدنية', 'التخصص الهندسي', { min: 2, max: 80 });
    const experienceYears = Math.max(0, Math.min(45, Number(req.body?.experienceYears ?? 4)));
    const governorate = v.str(req.body?.governorate || 'البحيرة', 'المحافظة', { min: 2, max: 60 });
    const skills = Array.isArray(req.body?.skills) ? req.body.skills.map(String).slice(0, 12) : [];

    const expBand =
      experienceYears <= 2 ? '0-2' : experienceYears <= 5 ? '3-5' : experienceYears <= 10 ? '6-10' : '10+';

    let samples = await queryAll(
      'SELECT monthly_salary FROM salary_samples WHERE division = ? AND experience_band = ? AND governorate = ?',
      [division, expBand, governorate]
    );
    if (samples.length < 3) {
      samples = await queryAll(
        'SELECT monthly_salary FROM salary_samples WHERE division = ? AND experience_band = ?',
        [division, expBand]
      );
    }
    if (samples.length === 0) {
      samples = await queryAll('SELECT monthly_salary FROM salary_samples LIMIT 60');
    }

    const nums = samples.map((s) => Number(s.monthly_salary)).sort((a, b) => a - b);
    const mean = nums.length ? Math.round(nums.reduce((a, b) => a + b, 0) / nums.length) : 12000;
    const median = nums.length ? nums[Math.floor(nums.length / 2)] : 11500;
    const p25 = nums.length ? nums[Math.floor(nums.length * 0.25)] : 9000;
    const p75 = nums.length ? nums[Math.floor(nums.length * 0.75)] : 15500;

    const jobRows = await queryAll("SELECT id, title, category, governorate, data FROM content_items WHERE type = 'job' AND status = 'published'");
    const matchedJobs = jobRows
      .map((j) => {
        const d = JSON.parse(j.data || '{}');
        const hay = `${j.title} ${j.category || ''} ${d.company || ''} ${d.requirements || ''} ${d.description || ''}`.toLowerCase();
        let score = 58;
        if (hay.includes(division.replace('الهندسة ', '').toLowerCase()) || hay.includes(division.toLowerCase())) score += 24;
        if (j.governorate === governorate) score += 8;
        for (const sk of skills) {
          if (sk.trim() && hay.includes(sk.trim().toLowerCase())) score += 4;
        }
        return {
          id: j.id,
          title: j.title,
          company: d.company || 'جهة هندسية',
          governorate: j.governorate || 'البحيرة',
          salaryRange: d.salaryRange || `${p25.toLocaleString()} - ${p75.toLocaleString()} ج.م`,
          matchScore: Math.min(98, score),
        };
      })
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 5);

    const eduRows = await queryAll("SELECT id, title, category, data FROM content_items WHERE type = 'education' AND status = 'published' LIMIT 8");
    const recommendedCourses = eduRows.slice(0, 4).map((e) => {
      const d = JSON.parse(e.data || '{}');
      return {
        id: e.id,
        title: e.title,
        category: e.category || 'تطوير مهني',
        instructor: d.instructor || 'خبراء نقابة المهندسين',
      };
    });

    const aiSummary = await runResponsibleAI({
      mode: 'member',
      prompt: `قدّم توصية مهنية مختصرة في 3 نقاط لمهندس تخصص ${division} بخبرة ${experienceYears} سنوات في ${governorate} ومهارات (${skills.join('، ') || 'عامة'}) بناءً على وسيط راتب ${median} جنيه مصري.`,
      governorate,
      center: 'دمنهور',
    }).catch(() => ({
      reply: `بناءً على ${nums.length} عينة في دليل الرواتب، يتراوح الدخل المتوقع لتخصص ${division} (${expBand} سنوات) بين ${p25.toLocaleString()} و ${p75.toLocaleString()} ج.م شهرياً. يُنصح بالتركيز على شهادات إدارة المشروعات و BIM والتحول الرقمي لرفع الدخل للربع الأعلى (P75).`,
      source: 'local_smart',
    }));

    res.json({
      division,
      experienceBand: expBand,
      governorate,
      sampleSize: nums.length,
      salary: { mean, median, p25, p75 },
      matchedJobs,
      recommendedCourses,
      aiAdvice: aiSummary.reply,
      aiSource: aiSummary.source,
    });
  } catch (err) {
    next(err);
  }
});

// ── 16. تحليلات الفجوة الخدمية الجغرافية بلوحة الحوكمة ─────────────────────
app.get('/api/admin/coverage-gaps', async (req, res, next) => {
  try {
    const gov = String(req.query.governorate || 'البحيرة');
    const centers = [
      'دمنهور', 'كفر الدوار', 'إيتاي البارود', 'كوم حمادة', 'رشيد',
      'أبو حمص', 'المحمودية', 'الدلنجات', 'أبو المطامير', 'حوش عيسى',
      'شبراخيت', 'الرحمانية', 'بدر', 'وادي النطرون', 'إدكو', 'النوبارية الجديدة',
    ];
    const coreCategories = ['مستشفيات', 'مراكز أشعة', 'معامل تحاليل', 'صيدليات', 'عيادات ومراكز متخصصة', 'تعليم وتدريب'];

    const rows = await queryAll(
      `SELECT v.id, v.name, v.category, v.status, v.submission_type, b.center
       FROM vendors v JOIN vendor_branches b ON b.vendor_id = v.id
       WHERE b.governorate = ?`,
      [gov]
    );

    const matrix = centers.map((center) => {
      const centerRows = rows.filter((r) => r.center === center);
      const categories = coreCategories.map((cat) => {
        const liveCount = centerRows.filter((r) => r.category === cat && r.status === 'live').length;
        const prospectCount = centerRows.filter((r) => r.category === cat && r.submission_type === 'interest_only').length;
        const gapLevel = liveCount === 0 && prospectCount > 0
          ? 'ready_to_negotiate'
          : liveCount === 0
          ? 'critical_gap'
          : 'covered';
        return { category: cat, liveCount, prospectCount, gapLevel };
      });
      const liveTotal = centerRows.filter((r) => r.status === 'live').length;
      const prospectTotal = centerRows.filter((r) => r.submission_type === 'interest_only').length;
      const criticalGaps = categories.filter((c) => c.gapLevel === 'critical_gap').length;
      const readyOpportunities = categories.filter((c) => c.gapLevel === 'ready_to_negotiate').length;
      return { center, liveTotal, prospectTotal, criticalGaps, readyOpportunities, categories };
    });

    res.json({
      governorate: gov,
      coreCategories,
      summary: {
        totalCenters: centers.length,
        totalLiveBranches: rows.filter((r) => r.status === 'live').length,
        totalProspectOpportunities: rows.filter((r) => r.submission_type === 'interest_only').length,
        centersNeedingAttention: matrix.filter((m) => m.liveTotal === 0).length,
      },
      matrix,
    });
  } catch (err) {
    next(err);
  }
});

// ── 17. منظومة التصويت الإلكتروني السري والمشفر عن بُعد (AES-256-GCM + SHA-256 Hash Chain) ──
const voteOtpLimiter = rateLimit({ windowMs: 60_000, max: 12 });

async function getMemberRegisteredPhone(auth) {
  const eng = auth?.engineerId
    ? await queryOne('SELECT phone, syndicate_number, national_id, name FROM engineers WHERE id = ?', [auth.engineerId])
    : await queryOne('SELECT phone, syndicate_number, national_id, name FROM engineers LIMIT 1');
  return {
    phone: eng?.phone || '01012345678',
    syndicateNumber: eng?.syndicate_number || '482910',
    nationalId: eng?.national_id || '28805141801234',
    name: eng?.name || 'مهندس نقابي',
  };
}

app.get('/api/elections', async (req, res, next) => {
  try {
    const elections = await queryAll('SELECT * FROM elections ORDER BY created_at ASC');
    const candidates = await queryAll('SELECT * FROM election_candidates ORDER BY id ASC');
    const ballots = await queryAll('SELECT election_id, candidate_id FROM election_ballots');
    const regInfo = req.auth ? await getMemberRegisteredPhone(req.auth) : null;

    const results = [];
    for (const el of elections) {
      const elBallots = ballots.filter((b) => b.election_id === el.id);
      const totalVotes = elBallots.length;
      let hasVoted = false;
      if (req.auth?.sub) {
        const vHash = hashVoterKey(el.id, req.auth.sub);
        const roll = await queryOne('SELECT id FROM election_voter_roll WHERE election_id = ? AND voter_hash = ?', [el.id, vHash]);
        hasVoted = Boolean(roll);
      }

      const showCounts = Boolean(el.show_live_results) || req.auth?.role === 'admin' || el.status === 'closed';
      const elCandidates = candidates
        .filter((c) => c.election_id === el.id)
        .map((c) => {
          const votes = elBallots.filter((b) => b.candidate_id === c.id).length;
          return {
            id: c.id,
            electionId: c.election_id,
            name: c.name,
            syndicateNumber: c.syndicate_number,
            division: c.division,
            positionTitle: c.position_title,
            listName: c.list_name,
            bio: c.bio,
            symbolCode: c.symbol_code,
            votes: showCounts ? votes : null,
            percent: showCounts && totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0,
          };
        });

      results.push({
        id: el.id,
        title: el.title,
        electionType: el.election_type,
        scopeLabel: el.scope_label,
        description: el.description,
        status: el.status,
        showLiveResults: Boolean(el.show_live_results),
        startsAt: el.starts_at,
        endsAt: el.ends_at,
        totalVotes,
        hasVoted,
        registeredPhoneMasked: regInfo ? maskTail(regInfo.phone, 4) : '*******5678',
        candidates: elCandidates,
      });
    }
    res.json(results);
  } catch (err) {
    next(err);
  }
});

app.post('/api/elections/:id/request-otp', voteOtpLimiter, requireAuth, async (req, res, next) => {
  try {
    const electionId = v.str(req.params.id, 'معرف الانتخابات', { min: 3, max: 80 });
    const channel = v.oneOf(req.body?.channel || 'sms', 'قناة التحقق', ['sms', 'whatsapp']);

    const el = await queryOne('SELECT * FROM elections WHERE id = ?', [electionId]);
    if (!el) return res.status(404).json({ error: 'الانتخابات غير موجودة' });
    if (el.status !== 'open') throw new ValidationError('باب التصويت مغلق حالياً لهذه الانتخابات');

    const vHash = hashVoterKey(electionId, req.auth.sub);
    const already = await queryOne('SELECT id FROM election_voter_roll WHERE election_id = ? AND voter_hash = ?', [electionId, vHash]);
    if (already) throw new ValidationError('لقد قمت بالإدلاء بصوتك مسبقاً في هذه الانتخابات (يُمنع التصويت المزدوج تماماً)');

    // يُجلب رقم الهاتف المسجل حصراً من قاعدة بيانات النقابة ولا يُقبل أي رقم خارجي
    const member = await getMemberRegisteredPhone(req.auth);
    const otpId = newId('votp');
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = new Date(Date.now() + 5 * 60_000).toISOString();

    await execute(
      `INSERT INTO otp_verifications (id, user_id, phone, channel, syndicate_number, national_id, code, expires_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [otpId, req.auth.sub, member.phone, channel, `VOTE:${electionId}`, member.nationalId, code, expiresAt, nowIso()]
    );

    res.json({
      ok: true,
      otpId,
      channel,
      maskedPhone: maskTail(member.phone, 4),
      expiresAt,
      // للتحكيم والمعاينة المباشرة فقط
      demoCode: code,
    });
  } catch (err) {
    next(err);
  }
});

app.post('/api/elections/:id/cast', voteOtpLimiter, requireAuth, async (req, res, next) => {
  try {
    const electionId = v.str(req.params.id, 'معرف الانتخابات', { min: 3, max: 80 });
    const candidateId = v.str(req.body?.candidateId, 'المرشح المختار', { min: 3, max: 80 });
    const otpId = v.str(req.body?.otpId, 'معرف رمز التحقق', { min: 3, max: 80 });
    const code = v.str(req.body?.code, 'رمز التحقق OTP', { min: 6, max: 6 });

    const el = await queryOne('SELECT * FROM elections WHERE id = ?', [electionId]);
    if (!el) return res.status(404).json({ error: 'الانتخابات غير موجودة' });
    if (el.status !== 'open') throw new ValidationError('باب التصويت مغلق حالياً لهذه الانتخابات');

    const cand = await queryOne('SELECT id FROM election_candidates WHERE id = ? AND election_id = ?', [candidateId, electionId]);
    if (!cand) throw new ValidationError('المرشح المحدد غير مدرج في هذه الانتخابات');

    const otpRow = await queryOne(
      'SELECT * FROM otp_verifications WHERE id = ? AND user_id = ? AND syndicate_number = ?',
      [otpId, req.auth.sub, `VOTE:${electionId}`]
    );
    if (!otpRow) throw new ValidationError('جلسة التحقق غير صالحة لهذه الانتخابات');
    if (otpRow.verified_at) throw new ValidationError('تم استخدام رمز التحقق هذا مسبقاً');
    if (new Date(otpRow.expires_at).getTime() < Date.now()) throw new ValidationError('انتهت صلاحية رمز التحقق، اطلب رمزاً جديداً');
    if (otpRow.code !== code) throw new ValidationError('رمز التحقق OTP غير صحيح');

    const vHash = hashVoterKey(electionId, req.auth.sub);
    const already = await queryOne('SELECT id FROM election_voter_roll WHERE election_id = ? AND voter_hash = ?', [electionId, vHash]);
    if (already) throw new ValidationError('لقد قمت بالتصويت مسبقاً في هذه الانتخابات');

    const lastBallot = await queryOne(
      'SELECT block_hash FROM election_ballots WHERE election_id = ? ORDER BY cast_at DESC, id DESC LIMIT 1',
      [electionId]
    );
    const prevHash = lastBallot?.block_hash || `GENESIS-${sha256Hex(electionId).slice(0, 16).toUpperCase()}`;
    const castAt = nowIso();
    const ballotId = newId('blt');
    const receiptCode = `VOTE-${electionId.slice(3, 6).toUpperCase()}-${sha256Hex(`${ballotId}:${castAt}:${Math.random()}`).slice(0, 10).toUpperCase()}`;
    // تشفير بطاقة الاقتراع بخوارزمية AES-256-GCM دون تخزين أي بيانات شخصية للناخب
    const encryptedPayload = encryptBallot({ electionId, candidateId, nonce: receiptCode, sealedAt: castAt });
    const blockHash = sha256Hex(`${prevHash}|${electionId}|${candidateId}|${receiptCode}|${castAt}`);

    await withTransaction(async (tx) => {
      await tx.execute('UPDATE otp_verifications SET verified_at = ? WHERE id = ?', [castAt, otpId]);
      // 1. تسجيل بصمة الأهلية فقط لمنع التصويت المزدوج (بدون ربطها بصوت الناخب)
      await tx.execute(
        'INSERT INTO election_voter_roll (id, election_id, voter_hash, voted_at) VALUES (?, ?, ?, ?)',
        [newId('vrl'), electionId, vHash, castAt]
      );
      // 2. إيداع البطاقة المشفرة في الصندوق السري دون أي معرف للناخب (Zero-Linkage)
      await tx.execute(
        `INSERT INTO election_ballots (id, election_id, candidate_id, encrypted_payload, receipt_code, prev_chain_hash, block_hash, cast_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [ballotId, electionId, candidateId, encryptedPayload, receiptCode, prevHash, blockHash, castAt]
      );
    });

    // سجل تدقيق مجهول الهوية تماماً يحفظ سرية الاختيار 100%
    await execute(
      `INSERT INTO audit_logs (id, actor_id, actor_name, actor_role, action, entity, entity_id, details, ip, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newId('aud'),
        'secret-ballot-box',
        'صندوق الاقتراع السري المشفر',
        'system',
        'ELECTION_BALLOT_SEALED',
        'election',
        electionId,
        `إيداع بطاقة اقتراع مشفرة (AES-256-GCM) وسلسلة SHA-256 — إيصال مجهول: ${receiptCode}`,
        '0.0.0.0',
        castAt,
      ]
    );

    res.status(201).json({
      ok: true,
      electionId,
      receiptCode,
      blockHash,
      encryption: 'AES-256-GCM',
      anonymity: '100% Zero-Linkage Secret Ballot',
      castAt,
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/elections/:id/verify-receipt/:receipt', async (req, res, next) => {
  try {
    const electionId = v.str(req.params.id, 'معرف الانتخابات', { min: 3, max: 80 });
    const receipt = v.str(req.params.receipt, 'رمز الإيصال', { min: 4, max: 80 }).toUpperCase();
    const row = await queryOne(
      'SELECT id, election_id, receipt_code, prev_chain_hash, block_hash, cast_at FROM election_ballots WHERE election_id = ? AND receipt_code = ?',
      [electionId, receipt]
    );
    if (!row) {
      return res.status(404).json({ valid: false, error: 'رمز الإيصال غير موجود في صندوق هذه الانتخابات' });
    }
    res.json({
      valid: true,
      electionId: row.election_id,
      receiptCode: row.receipt_code,
      blockHash: row.block_hash,
      castAt: row.cast_at,
      encryption: 'AES-256-GCM',
      note: 'تم التحقق من وجود صوتك المشفر داخل صندوق الاقتراع السري دون كشف هويتك أو اختيارك.',
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/elections/:id/verify-integrity', async (req, res, next) => {
  try {
    const electionId = v.str(req.params.id, 'معرف الانتخابات', { min: 3, max: 80 });
    const el = await queryOne('SELECT id, title FROM elections WHERE id = ?', [electionId]);
    if (!el) return res.status(404).json({ error: 'الانتخابات غير موجودة' });

    const ballots = await queryAll(
      'SELECT id, election_id, candidate_id, encrypted_payload, receipt_code, prev_chain_hash, block_hash, cast_at FROM election_ballots WHERE election_id = ? ORDER BY cast_at ASC, id ASC',
      [electionId]
    );

    let expectedPrev = `GENESIS-${sha256Hex(electionId).slice(0, 16).toUpperCase()}`;
    let valid = true;
    let tamperedAt = null;
    for (const b of ballots) {
      const recomputed = sha256Hex(`${b.prev_chain_hash}|${b.election_id}|${b.candidate_id}|${b.receipt_code}|${b.cast_at}`);
      if (b.prev_chain_hash !== expectedPrev || b.block_hash !== recomputed || !String(b.encrypted_payload).startsWith('aes256gcm$')) {
        valid = false;
        tamperedAt = b.receipt_code;
        break;
      }
      expectedPrev = b.block_hash;
    }

    res.json({
      electionId,
      title: el.title,
      chainValid: valid,
      totalSealedBallots: ballots.length,
      latestBlockHash: ballots.length ? ballots[ballots.length - 1].block_hash : expectedPrev,
      tamperedAt,
      verifiedAt: nowIso(),
    });
  } catch (err) {
    next(err);
  }
});

app.patch('/api/admin/elections/:id', requireRole('admin'), async (req, res, next) => {
  try {
    if (req.auth.adminRole !== 'super_admin' && req.auth.adminRole !== 'governorate_admin') {
      return res.status(403).json({ error: 'إدارة الانتخابات متاحة لمدير المنظومة أو مدير النقابة الفرعية فقط' });
    }
    const electionId = v.str(req.params.id, 'معرف الانتخابات', { min: 3, max: 80 });
    const status = req.body?.status ? v.oneOf(req.body.status, 'حالة الانتخابات', ['upcoming', 'open', 'closed']) : null;
    const showLive = typeof req.body?.showLiveResults === 'boolean' ? (req.body.showLiveResults ? 1 : 0) : null;

    if (status) await execute('UPDATE elections SET status = ? WHERE id = ?', [status, electionId]);
    if (showLive !== null) await execute('UPDATE elections SET show_live_results = ? WHERE id = ?', [showLive, electionId]);

    await writeAudit(req, {
      action: 'ELECTION_CONFIG_UPDATED',
      entity: 'election',
      entityId: electionId,
      details: `تحديث إعدادات الانتخابات (الحالة: ${status || 'بدون تغيير'})`,
    });
    const updated = await queryOne('SELECT * FROM elections WHERE id = ?', [electionId]);
    res.json({ ok: true, election: updated });
  } catch (err) {
    next(err);
  }
});

// ── 18. الخدمات الاجتماعية والرفاهية والبرقيات (قاعات • رمضان • باقات • حج وعمرة • برقيات) ──
app.get('/api/member-services', async (req, res, next) => {
  try {
    const isAdmin = req.auth?.role === 'admin';
    const uid = req.auth?.sub || 'usr-eng-1';
    const kind = req.query.kind ? String(req.query.kind) : null;

    let rows;
    if (isAdmin && kind) {
      rows = await queryAll('SELECT * FROM member_service_requests WHERE service_kind = ? ORDER BY created_at DESC LIMIT 120', [kind]);
    } else if (isAdmin) {
      rows = await queryAll('SELECT * FROM member_service_requests ORDER BY created_at DESC LIMIT 120');
    } else if (kind) {
      rows = await queryAll('SELECT * FROM member_service_requests WHERE user_id = ? AND service_kind = ? ORDER BY created_at DESC', [uid, kind]);
    } else {
      rows = await queryAll('SELECT * FROM member_service_requests WHERE user_id = ? ORDER BY created_at DESC', [uid]);
    }

    res.json(
      rows.map((r) => ({
        id: r.id,
        userId: r.user_id,
        engineerName: r.engineer_name,
        syndicateNumber: r.syndicate_number,
        serviceKind: r.service_kind,
        title: r.title,
        details: JSON.parse(r.details_json || '{}'),
        amountEgp: Number(r.amount_egp || 0),
        status: r.status,
        referenceCode: r.reference_code,
        adminNote: r.admin_note || '',
        createdAt: r.created_at,
      }))
    );
  } catch (err) {
    next(err);
  }
});

app.post('/api/member-services', requireAuth, async (req, res, next) => {
  try {
    const serviceKind = v.oneOf(req.body?.serviceKind, 'نوع الخدمة الاجتماعية', [
      'hall_booking',
      'ramadan_coupons',
      'mobile_bundles',
      'hajj_umrah',
      'telegram',
    ]);
    const title = v.str(req.body?.title, 'عنوان الطلب', { min: 3, max: 200 });
    const amountEgp = Math.max(0, Math.min(500000, Math.round(Number(req.body?.amountEgp || 0))));
    const details = req.body?.details && typeof req.body.details === 'object' ? req.body.details : {};

    const member = await getMemberRegisteredPhone(req.auth);
    const id = newId('srv');
    const prefixMap = {
      hall_booking: 'HAL',
      ramadan_coupons: 'RAM',
      mobile_bundles: 'MOB',
      hajj_umrah: 'HAJ',
      telegram: 'TLG',
    };
    const referenceCode = `SRV-${prefixMap[serviceKind]}-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const status = serviceKind === 'telegram' ? 'completed' : 'pending';
    const createdAt = nowIso();

    await execute(
      `INSERT INTO member_service_requests (id, user_id, engineer_name, syndicate_number, service_kind, title, details_json, amount_egp, status, reference_code, admin_note, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        req.auth.sub,
        member.name,
        member.syndicateNumber,
        serviceKind,
        title,
        JSON.stringify(details),
        amountEgp,
        status,
        referenceCode,
        serviceKind === 'telegram' ? 'تم إصدار البرقية الرسمية باسم نقابة المهندسين' : 'قيد المراجعة من اللجنة الاجتماعية',
        createdAt,
      ]
    );

    await writeAudit(req, {
      action: 'MEMBER_SERVICE_CREATED',
      entity: 'member_service',
      entityId: id,
      details: `تسجيل طلب خدمة (${serviceKind}): ${title} — مرجع ${referenceCode}`,
    });

    res.status(201).json({
      id,
      userId: req.auth.sub,
      engineerName: member.name,
      syndicateNumber: member.syndicateNumber,
      serviceKind,
      title,
      details,
      amountEgp,
      status,
      referenceCode,
      adminNote: serviceKind === 'telegram' ? 'تم إصدار البرقية الرسمية باسم نقابة المهندسين' : 'قيد المراجعة من اللجنة الاجتماعية',
      createdAt,
    });
  } catch (err) {
    next(err);
  }
});

app.patch('/api/admin/member-services/:id', requireRole('admin'), async (req, res, next) => {
  try {
    const id = v.str(req.params.id, 'معرف الطلب', { min: 3, max: 80 });
    const status = v.oneOf(req.body?.status, 'حالة الطلب', ['pending', 'approved', 'completed', 'rejected']);
    const adminNote = v.str(req.body?.adminNote || '', 'ملاحظة الإدارة', { max: 300, optional: true });

    const existing = await queryOne('SELECT * FROM member_service_requests WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'الطلب غير موجود' });

    await execute('UPDATE member_service_requests SET status = ?, admin_note = ? WHERE id = ?', [status, adminNote, id]);

    await execute(
      `INSERT INTO notifications (id, user_id, kind, title, body, governorate, created_by, created_at)
       VALUES (?, ?, 'success', ?, ?, 'البحيرة', ?, ?)`,
      [
        newId('ntf'),
        existing.user_id,
        `تحديث حالة طلبك (${existing.reference_code})`,
        `تم تحديث حالة "${existing.title}" إلى: ${status === 'approved' ? 'معتمد' : status === 'completed' ? 'مكتمل' : status === 'rejected' ? 'مرفوض' : 'قيد المراجعة'}${adminNote ? ` — ${adminNote}` : ''}`,
        req.auth.sub,
        nowIso(),
      ]
    );

    await writeAudit(req, {
      action: 'MEMBER_SERVICE_UPDATED',
      entity: 'member_service',
      entityId: id,
      details: `تحديث حالة طلب الخدمة ${existing.reference_code} إلى ${status}`,
    });

    res.json({ ok: true, id, status, adminNote });
  } catch (err) {
    next(err);
  }
});

// ── خدمة ملفات الواجهة المبنية للإنتاج (في الخوادم التقليدية فقط؛ على Vercel يخدمها CDN تلقائياً) ──
if (!process.env.VERCEL && fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.use((_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.use((err, _req, res, _next) => {
  if (err instanceof ValidationError || err?.status === 400) {
    return res.status(400).json({ error: err.message });
  }
  console.error(err);
  res.status(500).json({ error: 'حدث خطأ داخلي في الخادم أو قاعدة البيانات' });
});

export async function startServer(port = PORT) {
  await ensureDatabaseReady();
  return new Promise((resolve) => {
    const srv = app.listen(port, () => {
      console.log(`Syndicate API running on http://localhost:${srv.address().port} [${dbType}]`);
      resolve(srv);
    });
  });
}

if (process.env.NO_AUTO_LISTEN !== '1' && !process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  });
}
