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

// ── AI Assistant Endpoint (Gemini API + Smart SQL Fallback) ─────────────────
app.post('/api/ai/assist', async (req, res, next) => {
  try {
    const {
      mode = 'member',
      prompt = '',
      governorate = 'البحيرة',
      center = 'دمنهور',
      contextData = null,
    } = req.body || {};

    if (!String(prompt).trim()) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    // Fetch live grounded context from SQL DB
    const [vendors, branches, discounts, events] = await Promise.all([
      queryAll("SELECT id, code, name, sector, category, whatsapp_number FROM vendors WHERE status = 'live'"),
      queryAll('SELECT vendor_id, governorate, center, address, phone FROM vendor_branches'),
      queryAll('SELECT vendor_id, service_name, discount_percent, terms FROM vendor_discounts'),
      queryAll('SELECT title, committee_name, governorate, center, date, time, location, seats_total, seats_booked, code FROM events'),
    ]);

    const enrichedVendors = vendors.map((v) => ({
      name: v.name,
      code: v.code,
      category: v.category,
      sector: v.sector === 'medical' ? 'طبي' : 'تجاري',
      branches: branches.filter((b) => b.vendor_id === v.id),
      discounts: discounts.filter((d) => d.vendor_id === v.id),
    }));

    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      const systemInstruction =
        mode === 'admin_reply'
          ? `أنت موظف خدمة أعضاء محترف في نقابة المهندسين المصرية. صغ رد واتساب مهذب ومختصر ومنظم بالعربية يتضمن الكود والخصم والمكان والشروط، مع التأكيد على أن المنصة غير مالية والتحقق يتم ببطاقة QR فقط.`
          : mode === 'report_triage'
          ? `أنت مراقب جودة التعاقدات في نقابة المهندسين المصرية. حلّل البلاغ التالي وصنّفه من حيث: (1) مستوى الأولوية: عاجل/متوسط/منخفض، (2) نوع المخالفة، (3) الإجراء المقترح خلال 72 ساعة. أجب بالعربية بنقاط موجزة.`
          : `أنت المساعد الذكي الرسمي لمنصة نقابة المهندسين المصرية (منصة غير مالية بالكامل، بدون بوابات دفع، التحقق عبر بطاقات QR). النطاق الجغرافي الحالي للعضو: محافظة ${governorate} - مركز ${center}. أجب بالعربية بأسلوب واضح ومختصر ومفيد مستنداً فقط إلى البيانات المتاحة التالية:\nالموردون المعتمدون: ${JSON.stringify(enrichedVendors.slice(0, 15))}\nالفعاليات المتاحة: ${JSON.stringify(events.slice(0, 10))}`;

      const userContent = contextData
        ? `${prompt}\n\nبيانات السياق:\n${JSON.stringify(contextData)}`
        : prompt;

      try {
        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemInstruction }] },
              contents: [{ role: 'user', parts: [{ text: userContent }] }],
              generationConfig: { temperature: 0.4, maxOutputTokens: 600 },
            }),
          }
        );

        if (geminiRes.ok) {
          const data = await geminiRes.json();
          const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) {
            return res.json({ reply: text, source: 'gemini' });
          }
        }
      } catch (err) {
        console.warn('Gemini API fallback triggered:', err?.message || err);
      }
    }

    // Smart SQL-grounded local fallback (works without external API key)
    const q = String(prompt).toLowerCase();
    let reply = '';

    if (mode === 'admin_reply' && contextData) {
      reply = [
        `السلام عليكم م. عضو نقابة المهندسين المصرية 👷‍♂️✨`,
        `بخصوص استفساركم حول: *${contextData.title}*`,
        `📌 *المزايا والخصم:* ${contextData.discountOrBenefit}`,
        `📍 *العنوان:* ${contextData.location}`,
        `🆔 *كود الخدمة:* ${contextData.code}`,
        `📋 *آلية الاستفادة:* ${contextData.terms} (منظومة غير مالية — التحقق عبر بطاقة QR فقط).`,
        `نسعد بخدمتكم دائماً.`,
      ].join('\n');
    } else if (mode === 'report_triage' && contextData) {
      const txt = `${contextData.details || ''} ${prompt}`.toLowerCase();
      const urgent = /رفض|مشكلة|أغلى|طوارئ|إلغاء|سوء/.test(txt);
      reply = [
        `📊 **تحليل البلاغ الذكي:**`,
        `• **الأولوية:** ${urgent ? '🔴 عاجل (يتطلب تدخلاً خلال 24 ساعة)' : '🟡 متوسط (معالجة خلال 72 ساعة)'}`,
        `• **التصنيف:** ${txt.includes('رفض') ? 'عدم قبول بطاقة QR / رفض تطبيق الخصم' : 'مخالفة شروط التعاقد المعلنة'}`,
        `• **الإجراء المقترح:** التواصل مع مسؤول التعاقدات ومراجعة فرع ${contextData.center || center}، وإبلاغ المهندس بنتيجة الفحص.`,
      ].join('\n');
    } else {
      const govVendors = enrichedVendors.filter((v) =>
        v.branches.some((b) => b.governorate === governorate || b.center === center)
      );
      const matchedVendors = (govVendors.length > 0 ? govVendors : enrichedVendors).filter((v) => {
        if (q.includes('طبي') || q.includes('مستشف') || q.includes('صيدل') || q.includes('معمل') || q.includes('تحاليل') || q.includes('أسنان')) {
          return v.sector === 'طبي';
        }
        if (q.includes('تجاري') || q.includes('مطعم') || q.includes('أثاث') || q.includes('خصم')) {
          return true;
        }
        return v.name.toLowerCase().includes(q) || v.category.toLowerCase().includes(q);
      });

      if (q.includes('فعال') || q.includes('ندوة') || q.includes('دورة') || q.includes('لجان')) {
        const list = events.slice(0, 3).map((e) => `• **${e.title}** (${e.date} - ${e.center}) — كود: \`${e.code}\``);
        reply = list.length
          ? `📅 **أقرب الفعاليات المتاحة مجاناً:**\n${list.join('\n')}\n\nيمكنك الحجز مجاناً من تبويب **اللجان والإعلام** أو من تطبيق الهاتف.`
          : 'لا توجد فعاليات مسجلة حالياً في النطاق المختار.';
      } else if (q.includes('أسرة') || q.includes('بطاقة') || q.includes('qr') || q.includes('زوج') || q.includes('ابن')) {
        reply = `🪪 **إصدار بطاقات QR للأسرة:**\nادخل إلى قسم **الهوية والأسرة (QR)** واضغط «إضافة فرد للأسرة» لإدخال الاسم وصلة القرابة والرقم القومي، وسيصدر رمز QR فوري مجاني للزوج/الزوجة والأبناء والوالدين.`;
      } else if (q.includes('كود') || q.includes('مكتبة') || q.includes('هندسي')) {
        reply = `📚 **المكتبة الرقمية والأكواد الهندسية:**\nيمكنك تصفح الأكواد المصرية (الخرسانة، الحريق، التوصيلات) وأرشيف المشروعات من قسم **المكتبة الرقمية** في البوابة الإلكترونية.`;
      } else if (matchedVendors.length > 0) {
        const lines = matchedVendors.slice(0, 4).map((v) => {
          const maxD = Math.max(0, ...v.discounts.map((d) => d.discountPercent));
          const br = v.branches.find((b) => b.center === center) || v.branches[0];
          return `• **${v.name}** (${v.category}) — خصم حتى **${maxD}%** | 📍 ${br ? `${br.center}: ${br.address}` : governorate} | كود: \`${v.code}\``;
        });
        reply = `🏥 **الموردون المعتمدون في ${governorate} (${center}):**\n${lines.join('\n')}\n\n💡 أبرز بطاقة **QR** عند الزيارة للاستفادة الفورية بدون أي رسوم.`;
      } else {
        reply = `مرحباً بك في المساعد الذكي لنقابة المهندسين المصرية (${governorate} - ${center})! 👷‍♂️\nيمكنني مساعدتك في:\n• البحث عن **الخصومات الطبية والتجارية** في مركزك\n• معرفة **الفعاليات والندوات المجانية**\n• شرح **بطاقات QR للأسرة** أو **المكتبة الهندسية**.\nاكتب ما تبحث عنه وسأرشدك فوراً.`;
      }
    }

    res.json({ reply, source: 'local_smart' });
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
