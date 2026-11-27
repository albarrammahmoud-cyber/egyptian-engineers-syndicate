import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dbType, execute, initDatabase, queryAll, queryOne, withTransaction } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, database: dbType, timestamp: new Date().toISOString() });
});

app.get('/api/engineer', async (_req, res, next) => {
  try {
    const eng = await queryOne('SELECT * FROM engineers LIMIT 1');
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
  } catch (err) {
    next(err);
  }
});

app.patch('/api/engineer', async (req, res, next) => {
  try {
    const { id = 'eng-1', name, nationalId, division, phone, address, governorate, center, familyMembers } = req.body;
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
            [f.id, id, f.name, f.relation, f.nationalId || '', f.qrCode, f.status || 'معتمد', f.proofDocumentName || null, f.birthYear || null]
          );
        }
      }
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

app.post('/api/family', async (req, res, next) => {
  try {
    const { engineerId = 'eng-1', name, relation, nationalId, proofDocumentName } = req.body;
    const countRow = await queryOne('SELECT COUNT(*) AS cnt FROM family_members WHERE engineer_id = ?', [engineerId]);
    const eng = await queryOne('SELECT syndicate_number FROM engineers WHERE id = ?', [engineerId]);
    const id = `fam-${Date.now()}`;
    const qrCode = `ENG-EGY-BEH-${eng?.syndicate_number || '482910'}-F${Number(countRow?.cnt || 0) + 1}`;

    await execute(
      `INSERT INTO family_members (id, engineer_id, name, relation, national_id, qr_code, status, proof_document_name)
       VALUES (?, ?, ?, ?, ?, ?, 'معتمد', ?)`,
      [id, engineerId, name, relation, nationalId, qrCode, proofDocumentName || 'مستند_قرابة.pdf']
    );

    res.status(201).json({ id, name, relation, nationalId, qrCode, status: 'معتمد', proofDocumentName });
  } catch (err) {
    next(err);
  }
});

app.get('/api/vendors', async (_req, res, next) => {
  try {
    const [vendors, branches, discounts] = await Promise.all([
      queryAll('SELECT * FROM vendors ORDER BY created_at DESC'),
      queryAll('SELECT * FROM vendor_branches'),
      queryAll('SELECT * FROM vendor_discounts'),
    ]);

    res.json(
      vendors.map((v) => ({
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
      }))
    );
  } catch (err) {
    next(err);
  }
});

app.post('/api/vendors', async (req, res, next) => {
  try {
    const v = req.body;
    await withTransaction(async (tx) => {
      await tx.execute(
        `INSERT INTO vendors (id, code, name, sector, category, description, commercial_register, tax_card, contact_phone, whatsapp_number, status, signed_contract_file, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           name=excluded.name, sector=excluded.sector, category=excluded.category,
           description=excluded.description, status=excluded.status, signed_contract_file=excluded.signed_contract_file`,
        [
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
          v.createdAt,
        ]
      );

      await tx.execute('DELETE FROM vendor_branches WHERE vendor_id = ?', [v.id]);
      for (const b of v.branches || []) {
        await tx.execute(
          'INSERT INTO vendor_branches (id, vendor_id, governorate, center, address, phone) VALUES (?, ?, ?, ?, ?, ?)',
          [b.id, v.id, b.governorate, b.center, b.address, b.phone]
        );
      }

      await tx.execute('DELETE FROM vendor_discounts WHERE vendor_id = ?', [v.id]);
      for (const d of v.discounts || []) {
        await tx.execute(
          'INSERT INTO vendor_discounts (id, vendor_id, service_name, discount_percent, terms) VALUES (?, ?, ?, ?, ?)',
          [d.id, v.id, d.serviceName, d.discountPercent, d.terms]
        );
      }
    });
    res.status(201).json(v);
  } catch (err) {
    next(err);
  }
});

app.patch('/api/vendors/:id/status', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, reviewerNote } = req.body;
    await execute('UPDATE vendors SET status = ?, reviewer_note = ? WHERE id = ?', [status, reviewerNote || null, id]);
    res.json({ ok: true, id, status });
  } catch (err) {
    next(err);
  }
});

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

app.post('/api/reports', async (req, res, next) => {
  try {
    const r = req.body;
    const id = `rep-${Date.now()}`;
    const date = new Date().toISOString().split('T')[0];
    await execute(
      `INSERT INTO non_compliance_reports (id, vendor_id, vendor_name, reporter_name, syndicate_number, governorate, center, details, date, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'جديد')`,
      [id, r.vendorId, r.vendorName, r.reporterName, r.syndicateNumber, r.governorate, r.center, r.details, date]
    );
    res.status(201).json({ ...r, id, date, status: 'جديد' });
  } catch (err) {
    next(err);
  }
});

app.patch('/api/reports/:id/resolve', async (req, res, next) => {
  try {
    await execute("UPDATE non_compliance_reports SET status = 'تمت المعالجة' WHERE id = ?", [req.params.id]);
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

app.post('/api/suggestions', async (req, res, next) => {
  try {
    const s = req.body;
    const id = `sug-${Date.now()}`;
    const date = new Date().toISOString().split('T')[0];
    await execute(
      `INSERT INTO suggested_vendors (id, name, category, governorate, center, phone, suggested_by, date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, s.name, s.category, s.governorate, s.center, s.phone, s.suggestedBy, date]
    );
    res.status(201).json({ ...s, id, date });
  } catch (err) {
    next(err);
  }
});

app.get('/api/events', async (_req, res, next) => {
  try {
    const rows = await queryAll('SELECT * FROM events');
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

app.post('/api/events/:id/book', async (req, res, next) => {
  try {
    await execute('UPDATE events SET seats_booked = seats_booked + 1 WHERE id = ? AND seats_booked < seats_total', [
      req.params.id,
    ]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.use((_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Database or server error' });
});

initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Syndicate API running on http://localhost:${PORT} [${dbType}]`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  });
