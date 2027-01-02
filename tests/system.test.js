// ═══════════════════════════════════════════════════════════════════════
// حزمة الاختبارات الآلية الشاملة للنموذج الأولي (المادة السادسة بند 3 و11 + المادة السابعة بند 12)
// تختبر: الوظائف الأساسية، التحقق من المدخلات، المصادقة المشفرة، الصلاحيات (RBAC)،
// إيقاف المحتوى المنتهي، دليل الرواتب الإحصائي، حجب البيانات الشخصية في الـ AI،
// كشف التكرار، التحقق من توقيع QR، والنسخ الاحتياطي والاستعادة.
// ═══════════════════════════════════════════════════════════════════════
import test from 'node:test';
import assert from 'node:assert/strict';

process.env.SQLITE_PATH = ':memory:';
process.env.NO_AUTO_LISTEN = '1';

const { startServer } = await import('../server/index.js');
const { redactPII, checkContentQualityAndDuplicates } = await import('../server/ai.js');
const { hashPassword, verifyPassword } = await import('../server/security.js');

let server;
let baseUrl;

test.before(async () => {
  server = await startServer(0);
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  if (server) await new Promise((r) => server.close(r));
});

async function api(path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

test('1. فحص صحة الخادم وتشفير كلمات المرور بـ scrypt', async () => {
  const h = await api('/api/health');
  assert.equal(h.status, 200);
  assert.equal(h.data.ok, true);

  const hashed = hashPassword('EngSecure2026');
  assert.ok(hashed.startsWith('scrypt$'));
  assert.equal(verifyPassword('EngSecure2026', hashed), true);
  assert.equal(verifyPassword('WrongPass', hashed), false);
});

test('2. إنشاء حساب شخصي بالبريد الإلكتروني وتسجيل الدخول والتحقق من المدخلات', async () => {
  // رفض كلمة مرور ضعيفة
  const bad = await api('/api/auth/register', {
    method: 'POST',
    body: { name: 'م. اختبار', email: 'weak@test.eg', password: '123', role: 'engineer', syndicateNumber: '991100', nationalId: '29501011801234' },
  });
  assert.equal(bad.status, 400);

  // تسجيل حساب صحيح
  const ok = await api('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'م. كريم طارق التجريبي',
      email: 'karim.demo@test.eg',
      password: 'SafePass2026',
      role: 'engineer',
      syndicateNumber: '774411',
      nationalId: '29501011801234',
      phone: '01011223344',
      division: 'الهندسة الكهربائية',
      governorate: 'البحيرة',
      center: 'كفر الدوار',
    },
  });
  assert.equal(ok.status, 201);
  assert.ok(ok.data.token);
  assert.equal(ok.data.user.email, 'karim.demo@test.eg');

  // تسجيل الدخول بالبريد الإلكتروني وكلمة المرور
  const login = await api('/api/auth/login', {
    method: 'POST',
    body: { identifier: 'karim.demo@test.eg', password: 'SafePass2026' },
  });
  assert.equal(login.status, 200);
  assert.ok(login.data.token);
});

test('3. التحقق من توقيع بطاقة الهوية الرقمية (HMAC QR Verification)', async () => {
  const eng = await api('/api/engineer');
  assert.equal(eng.status, 200);
  assert.ok(eng.data.qrSignature);

  const validQr = await api(`/api/qr/verify/${encodeURIComponent(eng.data.qrCode)}?sig=${encodeURIComponent(eng.data.qrSignature)}`);
  assert.equal(validQr.status, 200);
  assert.equal(validQr.data.valid, true);
  assert.equal(validQr.data.signatureVerified, true);
});

test('4. فرض صلاحيات الوصول حسب الدور الوظيفي (RBAC Enforcement)', async () => {
  const engDemo = await api('/api/auth/demo-login', { method: 'POST', body: { userId: 'usr-eng-1' } });
  const engToken = engDemo.data.token;

  // لا يجوز للمهندس العادي اعتماد مورد أو الوصول للنسخ الاحتياطي
  const forbiddenApprove = await api('/api/vendors/v-pending-1/status', {
    method: 'PATCH',
    token: engToken,
    body: { status: 'live' },
  });
  assert.equal(forbiddenApprove.status, 403);

  const forbiddenBackup = await api('/api/admin/backup', { token: engToken });
  assert.equal(forbiddenBackup.status, 403);

  // محرر اللجنة عندما يضيف خبراً يُحفظ تلقائياً كـ pending_review وليس published
  const comDemo = await api('/api/auth/demo-login', { method: 'POST', body: { userId: 'usr-adm-com' } });
  const created = await api('/api/content', {
    method: 'POST',
    token: comDemo.data.token,
    body: {
      type: 'news',
      title: 'ندوة جديدة في التحول الرقمي لفرع دمنهور الأسبوع القادم',
      category: 'ندوات علمية',
      summary: 'ندوة علمية مفتوحة لشباب المهندسين لمناقشة تطبيقات النمذجة الرقمية الحديثة.',
      governorate: 'البحيرة',
      publishImmediately: true,
    },
  });
  assert.equal(created.status, 201);
  assert.equal(created.data.item.status, 'pending_review');

  // مدير المنظومة يعتمد المحتوى فينتقل للنشر
  const superDemo = await api('/api/auth/demo-login', { method: 'POST', body: { userId: 'usr-adm-super' } });
  const approved = await api(`/api/content/${created.data.item.id}/status`, {
    method: 'PATCH',
    token: superDemo.data.token,
    body: { status: 'published' },
  });
  assert.equal(approved.status, 200);
});

test('5. الإخفاء التلقائي للإعلانات المنتهية الصلاحية (Auto-Expiry)', async () => {
  const cnt = await api('/api/content');
  assert.equal(cnt.status, 200);
  // الوظيفة التجريبية المنتهية (JOB-BEH-OLD بتاريخ 2026-10-01) يجب ألا تظهر للأعضاء
  const expiredVisible = cnt.data.jobs.some((j) => j.code === 'JOB-BEH-OLD');
  assert.equal(expiredVisible, false);
});

test('6. دليل الرواتب الاسترشادي (تمييز المتوسط والوسيط والإفصاح عن حجم العينة)', async () => {
  const sal = await api('/api/salaries?governorate=%D8%A7%D9%84%D8%A8%D8%AD%D9%8A%D8%B1%D8%A9');
  assert.equal(sal.status, 200);
  assert.ok(sal.data.overall.count > 0);
  assert.ok(sal.data.overall.median > 0);
  assert.ok(sal.data.overall.mean > 0);
  assert.ok(sal.data.methodology.disclaimer.includes('تقديرات استرشادية'));
});

test('7. حجب البيانات الشخصية في الذكاء الاصطناعي وكشف التكرار والمعلم الذكي', async () => {
  const sample = 'رقمي القومي 29005141801234 وهاتفي 01098765432 وبريدي eng@behira.eg';
  const red = redactPII(sample);
  assert.equal(red.redactedCount, 3);
  assert.ok(!red.sanitizedText.includes('29005141801234'));
  assert.ok(!red.sanitizedText.includes('01098765432'));

  const dup = await checkContentQualityAndDuplicates({
    title: 'إطلاق المنظومة الرقمية غير المالية وبطاقات QR الموحدة لأسرة المهندس',
    summary: 'تفعيل التحقق اللحظي عبر رموز QR بالبحيرة',
    type: 'news',
  });
  assert.equal(dup.duplicateFound, true);

  const edu = await api('/api/ai/assist', {
    method: 'POST',
    body: {
      mode: 'edu_tutor',
      prompt: 'قانون نيوتن الثاني',
      contextData: { stage: 'الثانوية', subject: 'الفيزياء', quizMode: true },
    },
  });
  assert.equal(edu.status, 200);
  assert.equal(edu.data.structured.questions.length, 3);
});

test('8. دورة الشكاوى والمقترحات وسجل التدقيق والنسخ الاحتياطي والاستعادة', async () => {
  const engDemo = await api('/api/auth/demo-login', { method: 'POST', body: { userId: 'usr-eng-1' } });
  const tkt = await api('/api/tickets', {
    method: 'POST',
    token: engDemo.data.token,
    body: { kind: 'suggestion', subject: 'اقتراح تطبيق مكتبة صوتية', body: 'نقترح إضافة ملخصات صوتية للمحاضرات الهندسية.' },
  });
  assert.equal(tkt.status, 201);

  const superDemo = await api('/api/auth/demo-login', { method: 'POST', body: { userId: 'usr-adm-super' } });
  const reply = await api(`/api/tickets/${tkt.data.id}`, {
    method: 'PATCH',
    token: superDemo.data.token,
    body: { status: 'resolved', response: 'تمت إحالة المقترح للجنة التحول الرقمي.' },
  });
  assert.equal(reply.status, 200);

  const backup = await api('/api/admin/backup', { token: superDemo.data.token });
  assert.equal(backup.status, 200);
  assert.ok(Array.isArray(backup.data.tables.engineers));

  const restore = await api('/api/admin/restore', {
    method: 'POST',
    token: superDemo.data.token,
    body: backup.data,
  });
  assert.equal(restore.status, 200);
  assert.ok(restore.data.restoredRows > 20);

  const logs = await api('/api/admin/audit-logs', { token: superDemo.data.token });
  assert.equal(logs.status, 200);
  assert.ok(logs.data.some((l) => l.action === 'DB_BACKUP_RESTORE'));
});

test('9. تسجيل عرض مورد مبدئي بدون تعاقد فعلي والاستعلام عنه بمصفوفة الخدمات والمحافظة', async () => {
  // 1. تسجيل منشأة تحاليل جديدة في مركز رشيد بدون إتمام تعاقد فعلي
  const created = await api('/api/vendors/prospective', {
    method: 'POST',
    body: {
      name: 'معامل النخبة للتحاليل الطبية — رشيد',
      sector: 'medical',
      category: 'معامل التحاليل',
      description: 'تحاليل شاملة وسحب منزلي مجاني',
      contactPerson: 'د. هيثم زكي',
      contactPhone: '0452921122',
      proposalNote: 'خصم مبدئي 45% لصالح أعضاء نقابة البحيرة',
      branches: [
        { governorate: 'البحيرة', center: 'رشيد', address: 'شارع البحر، أمام المستشفى العام', phone: '0452921122' },
      ],
      discounts: [
        { serviceName: 'كافة التحاليل الطبية الدورية', discountPercent: 45, terms: 'عرض مقترح للنقابة' },
      ],
    },
  });
  assert.equal(created.status, 201);
  assert.equal(created.data.submissionType, 'interest_only');
  assert.equal(created.data.status, 'draft');

  // 2. الاستعلام عبر مصفوفة الخدمات (معامل التحاليل + محافظة البحيرة + عروض بدون تعاقد)
  const matrixQuery = await api(
    `/api/vendors?governorate=${encodeURIComponent('البحيرة')}&category=${encodeURIComponent('معامل التحاليل')}&submissionType=interest_only`
  );
  assert.equal(matrixQuery.status, 200);
  assert.ok(matrixQuery.data.some((v) => v.name.includes('معامل النخبة')));
  assert.ok(matrixQuery.data.every((v) => v.status !== 'live'));

  // 3. ترقية العرض المبدئي إلى قائمة مراجعة العقود بواسطة مسؤول التعاقدات
  const superDemo = await api('/api/auth/demo-login', { method: 'POST', body: { userId: 'usr-adm-super' } });
  const promoted = await api(`/api/vendors/${created.data.id}/status`, {
    method: 'PATCH',
    token: superDemo.data.token,
    body: { status: 'pending_review', reviewerNote: 'تم استلام العقد الموقع للمراجعة' },
  });
  assert.equal(promoted.status, 200);
  assert.equal(promoted.data.submissionType, 'full_contract');
});

test('10. توافق مدخل Vercel Serverless (api/index.js) مع التهيئة الكسولة لقاعدة البيانات', async () => {
  const http = await import('node:http');
  const { default: vercelHandler } = await import('../api/index.js');
  const serverlessSim = http.createServer((req, res) => vercelHandler(req, res));
  await new Promise((resolve) => serverlessSim.listen(0, resolve));
  const simBase = `http://127.0.0.1:${serverlessSim.address().port}`;
  try {
    const res = await fetch(`${simBase}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);

    const venRes = await fetch(`${simBase}/api/vendors?submissionType=interest_only`);
    assert.equal(venRes.status, 200);
    const vendors = await venRes.json();
    assert.ok(vendors.length >= 6);
  } finally {
    await new Promise((resolve) => serverlessSim.close(resolve));
  }
});

test('11. التصويت الإلكتروني السري والمشفر (AES-256-GCM + OTP + منع التكرار + سلامة سلسلة SHA-256)', async () => {
  const engDemo = await api('/api/auth/demo-login', { method: 'POST', body: { userId: 'usr-eng-1' } });
  const token = engDemo.data.token;

  const list = await api('/api/elections', { token });
  assert.equal(list.status, 200);
  assert.equal(list.data.length, 3);
  const el = list.data.find((e) => e.id === 'el-branch-beheira-2027');
  assert.ok(el && el.candidates.length >= 3);

  // 1. طلب OTP لهاتف العضو المسجل بالنقابة
  const otpReq = await api(`/api/elections/${el.id}/request-otp`, {
    method: 'POST',
    token,
    body: { channel: 'sms' },
  });
  assert.equal(otpReq.status, 200);
  assert.ok(otpReq.data.otpId && otpReq.data.demoCode?.length === 6);

  // 2. إيداع صوت مشفر AES-256-GCM
  const cast = await api(`/api/elections/${el.id}/cast`, {
    method: 'POST',
    token,
    body: {
      candidateId: el.candidates[0].id,
      otpId: otpReq.data.otpId,
      code: otpReq.data.demoCode,
    },
  });
  assert.equal(cast.status, 201);
  assert.equal(cast.data.encryption, 'AES-256-GCM');
  assert.ok(cast.data.receiptCode.startsWith('VOTE-'));

  // 3. منع التصويت المزدوج تماماً (400)
  const doubleTry = await api(`/api/elections/${el.id}/request-otp`, {
    method: 'POST',
    token,
    body: { channel: 'sms' },
  });
  assert.equal(doubleTry.status, 400);

  // 4. التحقق العام من الإيصال المجهول وسلامة سلسلة الكتل SHA-256
  const verReceipt = await api(`/api/elections/${el.id}/verify-receipt/${encodeURIComponent(cast.data.receiptCode)}`);
  assert.equal(verReceipt.status, 200);
  assert.equal(verReceipt.data.valid, true);

  const verChain = await api(`/api/elections/${el.id}/verify-integrity`);
  assert.equal(verChain.status, 200);
  assert.equal(verChain.data.chainValid, true);
  assert.ok(verChain.data.totalSealedBallots >= 6);
});

test('12. الخدمات الاجتماعية والرفاهية والبرقيات (قاعات • رمضان • باقات • حج وعمرة • برقيات)', async () => {
  const engDemo = await api('/api/auth/demo-login', { method: 'POST', body: { userId: 'usr-eng-1' } });
  const token = engDemo.data.token;

  const hallReq = await api('/api/member-services', {
    method: 'POST',
    token,
    body: {
      serviceKind: 'hall_booking',
      title: 'حجز قاعة الياسمين للسبوع — دمنهور',
      amountEgp: 9200,
      details: { hallName: 'قاعة الياسمين', eventType: 'حفل سبوع', guests: 100 },
    },
  });
  assert.equal(hallReq.status, 201);
  assert.ok(hallReq.data.referenceCode.startsWith('SRV-HAL-'));

  const tgReq = await api('/api/member-services', {
    method: 'POST',
    token,
    body: {
      serviceKind: 'telegram',
      title: 'برقية تهنئة بالأفراح — م. خالد علي',
      amountEgp: 0,
      details: { telegramType: 'تهنئة بالأفراح والزواج', recipientName: 'م. خالد علي' },
    },
  });
  assert.equal(tgReq.status, 201);
  assert.equal(tgReq.data.status, 'completed');

  const superDemo = await api('/api/auth/demo-login', { method: 'POST', body: { userId: 'usr-adm-super' } });
  const approved = await api(`/api/admin/member-services/${hallReq.data.id}`, {
    method: 'PATCH',
    token: superDemo.data.token,
    body: { status: 'approved', adminNote: 'تمت الموافقة وتثبيت الحجز' },
  });
  assert.equal(approved.status, 200);
  assert.equal(approved.data.status, 'approved');
});
