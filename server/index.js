import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { db } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// Health Check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, database: 'SQLite (node:sqlite)', timestamp: new Date().toISOString() });
});

// Get Engineer + Family Members
app.get('/api/engineer', (_req, res) => {
  const eng = db.prepare('SELECT * FROM engineers LIMIT 1').get();
  if (!eng) return res.status(404).json({ error: 'Engineer not found' });
  const family = db.prepare('SELECT * FROM family_members WHERE engineer_id = ?').all(eng.id);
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
    photoInitials: eng.photo_initials,
    familyMembers: family.map((f) => ({
      id: f.id,
      name: f.name,
      relation: f.relation,
      nationalId: f.national_id,
      qrCode: f.qr_code,
      status: f.status,
      proofDocumentName: f.proof_document_name,
      birthYear: f.birth_year,
    })),
  });
});

// Add Family Member
app.post('/api/family', (req, res) => {
  const { engineerId = 'eng-1', name, relation, nationalId, proofDocumentName } = req.body;
  const countRow = db.prepare('SELECT COUNT(*) AS cnt FROM family_members WHERE engineer_id = ?').get(engineerId);
  const eng = db.prepare('SELECT syndicate_number FROM engineers WHERE id = ?').get(engineerId);
  const id = `fam-${Date.now()}`;
  const qrCode = `ENG-EGY-BEH-${eng?.syndicate_number || '482910'}-F${(countRow?.cnt || 0) + 1}`;

  db.prepare(`
    INSERT INTO family_members (id, engineer_id, name, relation, national_id, qr_code, status, proof_document_name)
    VALUES (?, ?, ?, ?, ?, ?, 'معتمد', ?)
  `).run(id, engineerId, name, relation, nationalId, qrCode, proofDocumentName || 'مستند_قرابة.pdf');

  res.status(201).json({ id, name, relation, nationalId, qrCode, status: 'معتمد', proofDocumentName });
});

// Get All Vendors (with branches & discounts)
app.get('/api/vendors', (_req, res) => {
  const vendors = db.prepare('SELECT * FROM vendors ORDER BY created_at DESC').all();
  const branches = db.prepare('SELECT * FROM vendor_branches').all();
  const discounts = db.prepare('SELECT * FROM vendor_discounts').all();

  const result = vendors.map((v) => ({
    id: v.id,
    code: v.code,
    name: v.name,
    sector: v.sector,
    category: v.category,
    description: v.description,
    commercialRegister: v.commercial_register,
    taxCard: v.tax_card,
    contactPhone: v.contact_phone,
    whatsappNumber: v.whatsapp_number,
    status: v.status,
    signedContractFile: v.signed_contract_file,
    reviewerNote: v.reviewer_note,
    createdAt: v.created_at,
    branches: branches
      .filter((b) => b.vendor_id === v.id)
      .map((b) => ({ id: b.id, governorate: b.governorate, center: b.center, address: b.address, phone: b.phone })),
    discounts: discounts
      .filter((d) => d.vendor_id === v.id)
      .map((d) => ({ id: d.id, serviceName: d.service_name, discountPercent: d.discount_percent, terms: d.terms })),
  }));
  res.json(result);
});

// Create or Update Vendor (Vendor Onboarding Lifecycle)
app.post('/api/vendors', (req, res) => {
  const v = req.body;
  db.exec('BEGIN');
  try {
    db.prepare(`
      INSERT INTO vendors (id, code, name, sector, category, description, commercial_register, tax_card, contact_phone, whatsapp_number, status, signed_contract_file, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        name=excluded.name, sector=excluded.sector, category=excluded.category,
        description=excluded.description, status=excluded.status, signed_contract_file=excluded.signed_contract_file
    `).run(
      v.id,
      v.code,
      v.name,
      v.sector,
      v.category,
      v.description,
      v.commercialRegister,
      v.taxCard,
      v.contactPhone,
      v.whatsappNumber,
      v.status,
      v.signedContractFile || null,
      v.createdAt
    );

    db.prepare('DELETE FROM vendor_branches WHERE vendor_id = ?').run(v.id);
    const insB = db.prepare('INSERT INTO vendor_branches (id, vendor_id, governorate, center, address, phone) VALUES (?, ?, ?, ?, ?, ?)');
    for (const b of v.branches || []) {
      insB.run(b.id, v.id, b.governorate, b.center, b.address, b.phone);
    }

    db.prepare('DELETE FROM vendor_discounts WHERE vendor_id = ?').run(v.id);
    const insD = db.prepare('INSERT INTO vendor_discounts (id, vendor_id, service_name, discount_percent, terms) VALUES (?, ?, ?, ?, ?)');
    for (const d of v.discounts || []) {
      insD.run(d.id, v.id, d.serviceName, d.discountPercent, d.terms);
    }

    db.exec('COMMIT');
    res.status(201).json(v);
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(500).json({ error: String(err) });
  }
});

// Approve or Reject Vendor (Contract Reviewer)
app.patch('/api/vendors/:id/status', (req, res) => {
  const { id } = req.params;
  const { status, reviewerNote } = req.body;
  db.prepare('UPDATE vendors SET status = ?, reviewer_note = ? WHERE id = ?').run(status, reviewerNote || null, id);
  res.json({ ok: true, id, status });
});

// Reports
app.get('/api/reports', (_req, res) => {
  const rows = db.prepare('SELECT * FROM non_compliance_reports ORDER BY date DESC').all();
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
});

app.post('/api/reports', (req, res) => {
  const r = req.body;
  const id = `rep-${Date.now()}`;
  const date = new Date().toISOString().split('T')[0];
  db.prepare(`
    INSERT INTO non_compliance_reports (id, vendor_id, vendor_name, reporter_name, syndicate_number, governorate, center, details, date, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'جديد')
  `).run(id, r.vendorId, r.vendorName, r.reporterName, r.syndicateNumber, r.governorate, r.center, r.details, date);
  res.status(201).json({ ...r, id, date, status: 'جديد' });
});

app.patch('/api/reports/:id/resolve', (req, res) => {
  db.prepare("UPDATE non_compliance_reports SET status = 'تمت المعالجة' WHERE id = ?").run(req.params.id);
  res.json({ ok: true });
});

// Suggested Vendors
app.get('/api/suggestions', (_req, res) => {
  const rows = db.prepare('SELECT * FROM suggested_vendors ORDER BY date DESC').all();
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
});

app.post('/api/suggestions', (req, res) => {
  const s = req.body;
  const id = `sug-${Date.now()}`;
  const date = new Date().toISOString().split('T')[0];
  db.prepare(`
    INSERT INTO suggested_vendors (id, name, category, governorate, center, phone, suggested_by, date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, s.name, s.category, s.governorate, s.center, s.phone, s.suggestedBy, date);
  res.status(201).json({ ...s, id, date });
});

// Events & Seat Booking
app.get('/api/events', (_req, res) => {
  const rows = db.prepare('SELECT * FROM events').all();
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
});

app.post('/api/events/:id/book', (req, res) => {
  db.prepare('UPDATE events SET seats_booked = seats_booked + 1 WHERE id = ? AND seats_booked < seats_total').run(
    req.params.id
  );
  res.json({ ok: true });
});

// Serve built frontend in production
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.use((_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Syndicate SQL API Server running on http://localhost:${PORT}`);
});
