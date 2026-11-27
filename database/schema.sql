-- قاعدة البيانات العلائقية للمنصة الرقمية لنقابة المهندسين المصرية
-- متوافقة مع SQLite (للتشغيل المحلي المباشر) و PostgreSQL / MySQL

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
  status TEXT NOT NULL DEFAULT 'معتمد',
  proof_document_name TEXT,
  birth_year TEXT,
  FOREIGN KEY (engineer_id) REFERENCES engineers(id) ON DELETE CASCADE
);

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

CREATE TABLE IF NOT EXISTS news (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  date TEXT NOT NULL,
  governorate TEXT NOT NULL,
  category TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_branches_gov_center ON vendor_branches(governorate, center);
CREATE INDEX IF NOT EXISTS idx_vendors_status ON vendors(status);
