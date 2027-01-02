// ═══════════════════════════════════════════════════════════════════════
// طبقة الأمن: تشفير كلمات المرور، رموز الجلسات الموقعة، الصلاحيات (RBAC)،
// التحقق من المدخلات، تحديد معدل الطلبات، وتوقيع رموز QR للتحقق من العضوية.
// تعتمد بالكامل على وحدة node:crypto المدمجة (بدون مكتبات خارجية).
// ═══════════════════════════════════════════════════════════════════════
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const secretFile = path.resolve(__dirname, '..', 'database', '.session_secret');

/** المفتاح السري: من متغير البيئة SESSION_SECRET في الإنتاج، أو يُولّد ويُحفظ محلياً للتطوير. */
function loadSecret() {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) return process.env.SESSION_SECRET;
  if (process.env.VERCEL) {
    const seed = process.env.VERCEL_PROJECT_ID || process.env.VERCEL_GIT_REPO_SLUG || 'behira-syndicate-vercel-key';
    return crypto.createHash('sha512').update(`syndicate-hmac:${seed}`).digest('hex');
  }
  try {
    if (fs.existsSync(secretFile)) return fs.readFileSync(secretFile, 'utf-8').trim();
    const s = crypto.randomBytes(48).toString('hex');
    fs.mkdirSync(path.dirname(secretFile), { recursive: true });
    fs.writeFileSync(secretFile, s, { mode: 0o600 });
    return s;
  } catch {
    return crypto.randomBytes(48).toString('hex');
  }
}
const SECRET = loadSecret();
const TOKEN_TTL_MS = 8 * 60 * 60 * 1000; // 8 ساعات
const BALLOT_AES_KEY = crypto.createHash('sha256').update(`ballot-aes-256-gcm:${SECRET}`).digest();

/** تشفير بطاقة التصويت بخوارزمية AES-256-GCM (سرية 100% ومصادقة سلامة البيانات) */
export function encryptBallot(payloadObj) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', BALLOT_AES_KEY, iv);
  const plaintext = Buffer.from(JSON.stringify(payloadObj), 'utf-8');
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `aes256gcm$${iv.toString('hex')}$${authTag.toString('hex')}$${encrypted.toString('hex')}`;
}

export function sha256Hex(input) {
  return crypto.createHash('sha256').update(String(input)).digest('hex');
}

/** بصمة أحادية الاتجاه للناخب لمنع التكرار دون إمكانية ربطها بصوته أبداً */
export function hashVoterKey(electionId, userId) {
  return crypto.createHmac('sha256', SECRET).update(`voter-roll:${electionId}:${userId}`).digest('hex');
}

// ── كلمات المرور (scrypt + salt) ─────────────────────────────────────────
export function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(String(password), salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

export function verifyPassword(password, stored) {
  try {
    const [algo, saltHex, hashHex] = String(stored).split('$');
    if (algo !== 'scrypt') return false;
    const expected = Buffer.from(hashHex, 'hex');
    const actual = crypto.scryptSync(String(password), Buffer.from(saltHex, 'hex'), expected.length, { N: 16384, r: 8, p: 1 });
    return crypto.timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

export function passwordPolicyError(pw) {
  const p = String(pw || '');
  if (p.length < 8) return 'كلمة المرور يجب ألا تقل عن 8 أحرف';
  if (!/[A-Za-z\u0600-\u06FF]/.test(p) || !/\d/.test(p)) return 'كلمة المرور يجب أن تحتوي على حروف وأرقام';
  return null;
}

// ── رموز الجلسات الموقعة (HMAC-SHA256) ─────────────────────────────────────
const b64url = (buf) => Buffer.from(buf).toString('base64url');
const sign = (data) => crypto.createHmac('sha256', SECRET).update(data).digest('base64url');

export function issueToken(user) {
  const payload = {
    sub: user.id,
    role: user.role,
    adminRole: user.admin_role || null,
    gov: user.governorate || null,
    committeeId: user.committee_id || null,
    exp: Date.now() + TOKEN_TTL_MS,
    jti: crypto.randomBytes(8).toString('hex'),
  };
  const body = b64url(JSON.stringify(payload));
  return `${body}.${sign(body)}`;
}

export function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  const expected = sign(body);
  const a = Buffer.from(sig || '');
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf-8'));
    if (!payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

// ── توقيع رموز QR (منع التزوير والتحقق الفوري لدى المتعاقد) ──────────────────
export function signQr(code) {
  return crypto.createHmac('sha256', SECRET).update(`qr:${code}`).digest('base64url').slice(0, 16);
}
export function verifyQr(code, sig) {
  if (!code || !sig) return false;
  const exp = Buffer.from(signQr(code));
  const got = Buffer.from(String(sig));
  return exp.length === got.length && crypto.timingSafeEqual(exp, got);
}

// ── مصفوفة الصلاحيات (RBAC) — 6 مستويات حسب وثيقة المواصفات ─────────────────
export const PERMISSIONS = {
  super_admin: ['*'],
  governorate_admin: [
    'content.manage', 'content.approve', 'vendors.review', 'reports.manage', 'tickets.manage',
    'notifications.send', 'events.manage', 'audit.view', 'stats.view', 'lookup', 'ai.admin',
  ],
  contract_reviewer: ['vendors.review', 'reports.manage', 'stats.view', 'lookup', 'ai.admin'],
  committee_editor: ['content.manage', 'events.manage', 'lookup', 'ai.admin'],
  support_agent: ['lookup', 'tickets.manage', 'reports.manage', 'ai.admin'],
};

export function hasPerm(auth, perm) {
  if (!auth || auth.role !== 'admin' || !auth.adminRole) return false;
  const perms = PERMISSIONS[auth.adminRole] || [];
  return perms.includes('*') || perms.includes(perm);
}

/** يقرأ رمز الجلسة (إن وُجد) ويضعه في req.auth */
export function authOptional(req, _res, next) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  req.auth = verifyToken(token);
  next();
}

export function requireAuth(req, res, next) {
  if (!req.auth) return res.status(401).json({ error: 'يلزم تسجيل الدخول' });
  next();
}

export const requireRole = (...roles) => (req, res, next) => {
  if (!req.auth) return res.status(401).json({ error: 'يلزم تسجيل الدخول' });
  if (!roles.includes(req.auth.role)) return res.status(403).json({ error: 'غير مصرح لهذا الدور' });
  next();
};

export const requirePerm = (perm) => (req, res, next) => {
  if (!req.auth) return res.status(401).json({ error: 'يلزم تسجيل الدخول' });
  if (!hasPerm(req.auth, perm)) return res.status(403).json({ error: 'لا تملك الصلاحية المطلوبة لهذا الإجراء' });
  next();
};

// ── تحديد معدل الطلبات (ذاكرة داخلية — نافذة منزلقة) ────────────────────────
const buckets = new Map();
export function rateLimit({ windowMs, max, key }) {
  return (req, res, next) => {
    const k = `${req.path}|${key ? key(req) : req.ip}`;
    const now = Date.now();
    const arr = (buckets.get(k) || []).filter((t) => now - t < windowMs);
    if (arr.length >= max) {
      res.setHeader('Retry-After', Math.ceil(windowMs / 1000));
      return res.status(429).json({ error: 'عدد كبير من الطلبات، يرجى المحاولة لاحقاً' });
    }
    arr.push(now);
    buckets.set(k, arr);
    next();
  };
}
setInterval(() => {
  const now = Date.now();
  for (const [k, arr] of buckets) if (!arr.some((t) => now - t < 3600_000)) buckets.delete(k);
}, 600_000).unref();

// ── رؤوس الحماية ───────────────────────────────────────────────────────
export function securityHeaders(_req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  next();
}

// ── التحقق من صحة المدخلات ────────────────────────────────────────────────
export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.status = 400;
  }
}

export const v = {
  str(val, field, { min = 1, max = 500, optional = false } = {}) {
    const s = typeof val === 'string' ? val.trim() : val == null ? '' : String(val).trim();
    if (!s) {
      if (optional) return '';
      throw new ValidationError(`الحقل «${field}» مطلوب`);
    }
    if (s.length < min) throw new ValidationError(`الحقل «${field}» قصير جداً`);
    if (s.length > max) throw new ValidationError(`الحقل «${field}» يتجاوز الحد المسموح (${max} حرفاً)`);
    return s;
  },
  email(val) {
    const s = v.str(val, 'البريد الإلكتروني', { max: 120 }).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)) throw new ValidationError('صيغة البريد الإلكتروني غير صحيحة');
    return s;
  },
  nationalId(val, { optional = false } = {}) {
    const s = String(val || '').trim();
    if (!s && optional) return '';
    if (!/^[23]\d{13}$/.test(s)) throw new ValidationError('الرقم القومي يجب أن يتكون من 14 رقماً صحيحاً');
    return s;
  },
  phone(val, { optional = false } = {}) {
    const s = String(val || '').replace(/[\s-]/g, '');
    if (!s && optional) return '';
    if (!/^(\+?20)?0?\d{9,10}$/.test(s)) throw new ValidationError('رقم الهاتف غير صحيح');
    return s;
  },
  int(val, field, { min = 0, max = 1e9 } = {}) {
    const n = Number(val);
    if (!Number.isInteger(n) || n < min || n > max) throw new ValidationError(`قيمة «${field}» غير صحيحة (${min}-${max})`);
    return n;
  },
  oneOf(val, field, list) {
    if (!list.includes(val)) throw new ValidationError(`قيمة «${field}» غير مسموح بها`);
    return val;
  },
  date(val, field, { optional = true } = {}) {
    const s = String(val || '').trim();
    if (!s && optional) return null;
    if (!/^\d{4}-\d{2}-\d{2}/.test(s) || Number.isNaN(Date.parse(s))) throw new ValidationError(`تاريخ «${field}» غير صحيح`);
    return s.slice(0, 10);
  },
};

export const newId = (prefix) => `${prefix}-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
export const today = () => new Date().toISOString().slice(0, 10);
export const nowIso = () => new Date().toISOString();

/** إخفاء جزئي للبيانات الحساسة عند العرض (مثل الرقم القومي) */
export const maskTail = (s, keep = 4) => {
  const str = String(s || '');
  return str.length <= keep ? str : `${'•'.repeat(Math.max(0, str.length - keep))}${str.slice(-keep)}`;
};
