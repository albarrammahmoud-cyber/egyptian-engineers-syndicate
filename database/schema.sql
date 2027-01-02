-- =====================================================================
-- قاعدة البيانات العلائقية الموحدة — المنصة الرقمية لنقابة المهندسين (نقطة الارتكاز: البحيرة)
-- متوافقة مع SQLite (التطوير المحلي) و PostgreSQL (الإنتاج السحابي)
-- جميع البيانات المضمنة تجريبية/مجهولة الهوية وفق المادة السادسة بند 12 من كراسة الشروط
-- =====================================================================

-- ── 1. الهوية والمصادقة والصلاحيات ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  syndicate_number TEXT UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,              -- scrypt(N=16384,r=8,p=1) + salt عشوائي 16 بايت — لا تُخزن كلمات مرور صريحة
  role TEXT NOT NULL CHECK (role IN ('engineer', 'admin', 'vendor')),
  admin_role TEXT CHECK (admin_role IS NULL OR admin_role IN ('super_admin', 'governorate_admin', 'contract_reviewer', 'committee_editor', 'support_agent')),
  governorate TEXT,
  committee_id TEXT,
  engineer_id TEXT,
  vendor_id TEXT,
  is_demo INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until TEXT,
  last_login_at TEXT,
  created_at TEXT NOT NULL
);

-- ── 2. المهندس والأسرة (الهوية الرقمية) ─────────────────────────────────
CREATE TABLE IF NOT EXISTS engineers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  syndicate_number TEXT NOT NULL UNIQUE,
  national_id TEXT NOT NULL,
  division TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  governorate TEXT NOT NULL,
  center TEXT NOT NULL,
  qr_code TEXT NOT NULL UNIQUE,
  photo_initials TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS family_members (
  id TEXT PRIMARY KEY,
  engineer_id TEXT NOT NULL,
  name TEXT NOT NULL,
  relation TEXT NOT NULL,
  national_id TEXT NOT NULL,
  qr_code TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'قيد المراجعة',
  proof_document_name TEXT,
  birth_year TEXT,
  FOREIGN KEY (engineer_id) REFERENCES engineers(id) ON DELETE CASCADE
);

-- ── 3. المتعاقدون والخصومات ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS vendors (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  sector TEXT NOT NULL CHECK (sector IN ('medical', 'commercial')),
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  commercial_register TEXT NOT NULL,
  tax_card TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  whatsapp_number TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('draft', 'completing', 'awaiting_signature', 'pending_review', 'live', 'needs_revision')),
  signed_contract_file TEXT,
  reviewer_note TEXT,
  submission_type TEXT NOT NULL DEFAULT 'full_contract',
  contact_person TEXT,
  proposal_note TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS vendor_branches (
  id TEXT PRIMARY KEY,
  vendor_id TEXT NOT NULL,
  governorate TEXT NOT NULL,
  center TEXT NOT NULL,
  address TEXT NOT NULL,
  phone TEXT NOT NULL,
  FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS vendor_discounts (
  id TEXT PRIMARY KEY,
  vendor_id TEXT NOT NULL,
  service_name TEXT NOT NULL,
  discount_percent INTEGER NOT NULL,
  terms TEXT NOT NULL,
  FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS non_compliance_reports (
  id TEXT PRIMARY KEY,
  vendor_id TEXT NOT NULL,
  vendor_name TEXT NOT NULL,
  reporter_name TEXT NOT NULL,
  syndicate_number TEXT NOT NULL,
  governorate TEXT NOT NULL,
  center TEXT NOT NULL,
  details TEXT NOT NULL,
  date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'جديد'
);

CREATE TABLE IF NOT EXISTS suggested_vendors (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  governorate TEXT NOT NULL,
  center TEXT NOT NULL,
  phone TEXT NOT NULL,
  suggested_by TEXT NOT NULL,
  date TEXT NOT NULL
);

-- ── 4. اللجان والفعاليات ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS committees (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  chairperson TEXT NOT NULL,
  description TEXT NOT NULL,
  achievements TEXT NOT NULL DEFAULT '[]',   -- JSON array
  whatsapp_code TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  committee_id TEXT NOT NULL,
  committee_name TEXT NOT NULL,
  governorate TEXT NOT NULL,
  center TEXT NOT NULL,
  date TEXT NOT NULL,
  time TEXT NOT NULL,
  location TEXT NOT NULL,
  booking_method TEXT NOT NULL,
  seats_total INTEGER NOT NULL,
  seats_booked INTEGER NOT NULL DEFAULT 0,
  code TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS event_bookings (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (event_id, user_id),
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
);

-- ── 5. مخزن المحتوى الموحد مع دورة المراجعة والاعتماد وانتهاء الصلاحية ─────
-- (أخبار، مواد تعليمية، لوحة الشرف، المكتبة، الوظائف والمنح، المناقصات، الرحلات والتطوع)
CREATE TABLE IF NOT EXISTS content_items (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('news', 'education', 'honor', 'library', 'job', 'tender', 'social')),
  title TEXT NOT NULL,
  category TEXT,
  governorate TEXT,
  center TEXT,
  committee_id TEXT,
  code TEXT,
  data TEXT NOT NULL DEFAULT '{}',           -- JSON: الحقول الخاصة بكل نوع
  status TEXT NOT NULL DEFAULT 'pending_review' CHECK (status IN ('draft', 'pending_review', 'published', 'rejected', 'archived')),
  expires_at TEXT,                           -- يُخفى المحتوى تلقائياً بعد هذا التاريخ
  created_by TEXT,
  approved_by TEXT,
  reviewer_note TEXT,
  ai_review TEXT,                            -- نتيجة مراجعة الذكاء الاصطناعي الاسترشادية (JSON)
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- ── 6. دليل الرواتب الاسترشادي (عينات مجهولة الهوية) ──────────────────────
CREATE TABLE IF NOT EXISTS salary_samples (
  id TEXT PRIMARY KEY,
  division TEXT NOT NULL,
  experience_band TEXT NOT NULL,
  governorate TEXT NOT NULL,
  monthly_salary INTEGER NOT NULL,
  source TEXT NOT NULL,
  collected_at TEXT NOT NULL
);

-- ── 7. التواصل والشكاوى والمقترحات واسأل خبيراً ───────────────────────────
CREATE TABLE IF NOT EXISTS tickets (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('inquiry', 'complaint', 'suggestion', 'expert')),
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  governorate TEXT,
  center TEXT,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_progress', 'resolved', 'closed')),
  priority TEXT,
  ai_triage TEXT,
  response TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- ── 8. الإشعارات ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT,                              -- NULL = إشعار عام لجميع الأعضاء
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  governorate TEXT,
  expires_at TEXT,
  created_by TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS notification_reads (
  notification_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  read_at TEXT NOT NULL,
  PRIMARY KEY (notification_id, user_id)
);

-- ── 9. سجل العمليات والمساءلة (Audit Trail) ───────────────────────────────
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor_id TEXT,
  actor_name TEXT,
  actor_role TEXT,
  action TEXT NOT NULL,
  entity TEXT,
  entity_id TEXT,
  details TEXT,
  ip TEXT,
  created_at TEXT NOT NULL
);

-- ── 10. الشهادات الرقمية الموثقة بـ QR ─────────────────────────────────
CREATE TABLE IF NOT EXISTS certificates (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  engineer_name TEXT NOT NULL,
  syndicate_number TEXT NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  issuer TEXT NOT NULL,
  hours INTEGER NOT NULL DEFAULT 6,
  qr_code TEXT NOT NULL UNIQUE,
  issued_at TEXT NOT NULL
);

-- ── 11. المدفوعات الإلكترونية (Fawry / Paymob / InstaPay) ───────────────
CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  engineer_name TEXT NOT NULL,
  service_type TEXT NOT NULL,
  title TEXT NOT NULL,
  amount_egp INTEGER NOT NULL,
  provider TEXT NOT NULL CHECK (provider IN ('fawry', 'paymob', 'instapay')),
  reference_code TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'paid',
  created_at TEXT NOT NULL
);

-- ── 12. التحقق من الهوية عبر SMS / WhatsApp OTP ─────────────────────────
CREATE TABLE IF NOT EXISTS otp_verifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  phone TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('sms', 'whatsapp')),
  syndicate_number TEXT NOT NULL,
  national_id TEXT NOT NULL,
  code TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  verified_at TEXT,
  created_at TEXT NOT NULL
);

-- ── 13. منظومة التصويت الإلكتروني السري والمشفر عن بُعد (AES-256-GCM + Hash Chain) ──
CREATE TABLE IF NOT EXISTS elections (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  election_type TEXT NOT NULL CHECK (election_type IN ('general', 'branch', 'midterm')),
  scope_label TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('upcoming', 'open', 'closed')),
  show_live_results INTEGER NOT NULL DEFAULT 1,
  starts_at TEXT NOT NULL,
  ends_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS election_candidates (
  id TEXT PRIMARY KEY,
  election_id TEXT NOT NULL,
  name TEXT NOT NULL,
  syndicate_number TEXT NOT NULL,
  division TEXT NOT NULL,
  position_title TEXT NOT NULL,
  list_name TEXT,
  bio TEXT NOT NULL,
  symbol_code TEXT NOT NULL,
  FOREIGN KEY (election_id) REFERENCES elections(id) ON DELETE CASCADE
);

-- سجل الأهلية ومنع التصويت المزدوج فقط (مفصول تماماً عن جدول الأصوات ولا يحتوي على اختيار الناخب!)
CREATE TABLE IF NOT EXISTS election_voter_roll (
  id TEXT PRIMARY KEY,
  election_id TEXT NOT NULL,
  voter_hash TEXT NOT NULL,
  voted_at TEXT NOT NULL,
  UNIQUE (election_id, voter_hash),
  FOREIGN KEY (election_id) REFERENCES elections(id) ON DELETE CASCADE
);

-- صندوق الاقتراع الإلكتروني المشفر (خالٍ تماماً من أي معرف للناخب + سلسلة تجزئة SHA-256 لمنع التلاعب)
CREATE TABLE IF NOT EXISTS election_ballots (
  id TEXT PRIMARY KEY,
  election_id TEXT NOT NULL,
  candidate_id TEXT NOT NULL,
  encrypted_payload TEXT NOT NULL,
  receipt_code TEXT NOT NULL UNIQUE,
  prev_chain_hash TEXT NOT NULL,
  block_hash TEXT NOT NULL,
  cast_at TEXT NOT NULL,
  FOREIGN KEY (election_id) REFERENCES elections(id) ON DELETE CASCADE,
  FOREIGN KEY (candidate_id) REFERENCES election_candidates(id) ON DELETE CASCADE
);

-- ── 14. الخدمات الاجتماعية والرفاهية والبرقيات (قاعات • رمضان • باقات • حج وعمرة • برقيات) ──
CREATE TABLE IF NOT EXISTS member_service_requests (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  engineer_name TEXT NOT NULL,
  syndicate_number TEXT NOT NULL,
  service_kind TEXT NOT NULL CHECK (service_kind IN ('hall_booking', 'ramadan_coupons', 'mobile_bundles', 'hajj_umrah', 'telegram')),
  title TEXT NOT NULL,
  details_json TEXT NOT NULL DEFAULT '{}',
  amount_egp INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'completed', 'rejected')),
  reference_code TEXT NOT NULL UNIQUE,
  admin_note TEXT,
  created_at TEXT NOT NULL
);

-- ── الفهارس ───────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_branches_gov_center ON vendor_branches(governorate, center);
CREATE INDEX IF NOT EXISTS idx_vendors_status ON vendors(status);
CREATE INDEX IF NOT EXISTS idx_content_type_status ON content_items(type, status);
CREATE INDEX IF NOT EXISTS idx_content_expiry ON content_items(expires_at);
CREATE INDEX IF NOT EXISTS idx_salary_lookup ON salary_samples(division, experience_band, governorate);
CREATE INDEX IF NOT EXISTS idx_tickets_user ON tickets(user_id);
CREATE INDEX IF NOT EXISTS idx_tickets_status ON tickets(status);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_certificates_user ON certificates(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_user ON payments(user_id);
CREATE INDEX IF NOT EXISTS idx_otp_user ON otp_verifications(user_id);
CREATE INDEX IF NOT EXISTS idx_ballots_election ON election_ballots(election_id);
CREATE INDEX IF NOT EXISTS idx_voter_roll_election ON election_voter_roll(election_id);
CREATE INDEX IF NOT EXISTS idx_member_services_user ON member_service_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_member_services_kind ON member_service_requests(service_kind);
