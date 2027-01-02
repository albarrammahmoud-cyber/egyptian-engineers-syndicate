import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const dbDir = path.join(rootDir, 'database');
const schemaPath = path.join(dbDir, 'schema.sql');

const DATABASE_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL;
export const isVercel = Boolean(process.env.VERCEL);
export const isPostgres = Boolean(DATABASE_URL);
export const dbType = isPostgres
  ? 'PostgreSQL (Cloud)'
  : isVercel
  ? 'SQLite (Vercel Serverless /tmp)'
  : 'SQLite (Local)';

let pgPool = null;
let sqliteDb = null;

function toPgPlaceholders(sql) {
  let i = 0;
  return sql.replace(/\?/g, () => `$${++i}`);
}

async function getSqlite() {
  if (!sqliteDb) {
    const { DatabaseSync } = await import('node:sqlite');
    const targetPath =
      process.env.SQLITE_PATH ||
      (isVercel ? path.join(os.tmpdir(), 'syndicate.db') : path.join(dbDir, 'syndicate.db'));
    if (targetPath !== ':memory:') {
      const dir = path.dirname(targetPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    }
    sqliteDb = new DatabaseSync(targetPath);
    sqliteDb.exec('PRAGMA foreign_keys = ON;');
  }
  return sqliteDb;
}

function getPgPool() {
  if (!pgPool) {
    const useSsl =
      DATABASE_URL &&
      !DATABASE_URL.includes('localhost') &&
      !DATABASE_URL.includes('127.0.0.1') &&
      !DATABASE_URL.includes('railway.internal');
    pgPool = new pg.Pool({
      connectionString: DATABASE_URL,
      ssl: useSsl ? { rejectUnauthorized: false } : false,
    });
  }
  return pgPool;
}

export async function queryAll(sql, params = []) {
  if (isPostgres) {
    const res = await getPgPool().query(toPgPlaceholders(sql), params);
    return res.rows;
  }
  const db = await getSqlite();
  return db.prepare(sql).all(...params);
}

export async function queryOne(sql, params = []) {
  if (isPostgres) {
    const res = await getPgPool().query(toPgPlaceholders(sql), params);
    return res.rows[0] || null;
  }
  const db = await getSqlite();
  return db.prepare(sql).get(...params) || null;
}

export async function execute(sql, params = []) {
  if (isPostgres) {
    await getPgPool().query(toPgPlaceholders(sql), params);
    return;
  }
  const db = await getSqlite();
  db.prepare(sql).run(...params);
}

export async function withTransaction(fn) {
  if (isPostgres) {
    const client = await getPgPool().connect();
    try {
      await client.query('BEGIN');
      const tx = {
        execute: async (sql, params = []) => {
          await client.query(toPgPlaceholders(sql), params);
        },
      };
      await fn(tx);
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
    return;
  }

  const db = await getSqlite();
  db.exec('BEGIN');
  try {
    const tx = {
      execute: async (sql, params = []) => {
        db.prepare(sql).run(...params);
      },
    };
    await fn(tx);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

// ترحيلات تدريجية آمنة لقواعد البيانات القائمة (لا تفشل إذا كان العمود موجوداً)
const MIGRATIONS = [
  'ALTER TABLE vendors ADD COLUMN owner_user_id TEXT',
  "ALTER TABLE vendors ADD COLUMN submission_type TEXT NOT NULL DEFAULT 'full_contract'",
  'ALTER TABLE vendors ADD COLUMN contact_person TEXT',
  'ALTER TABLE vendors ADD COLUMN proposal_note TEXT',
  'ALTER TABLE users ADD COLUMN is_verified_identity INTEGER NOT NULL DEFAULT 0',
];

async function runMigrations() {
  for (const sql of MIGRATIONS) {
    try {
      await execute(sql);
    } catch {
      // العمود موجود مسبقاً
    }
  }
}

async function seedEnhancements() {
  const certCount = await queryOne('SELECT COUNT(*) AS cnt FROM certificates');
  if (!certCount || Number(certCount.cnt) === 0) {
    const demoCerts = [
      [
        'cert-demo-1',
        'usr-eng-1',
        'م. أحمد محمود عبد الرحمن',
        '482910',
        'ورشة التحول الرقمي وبناء المنصات السحابية الهندسية',
        'التحول الرقمي',
        'لجنة التحول الرقمي — نقابة المهندسين بالبحيرة',
        12,
        'CERT-BEH-2026-482910-01',
        '2026-11-18',
      ],
      [
        'cert-demo-2',
        'usr-eng-1',
        'م. أحمد محمود عبد الرحمن',
        '482910',
        'الكود المصري لتصميم وتنفيذ المنشآت الخرسانية (تحديث 2026)',
        'الهندسة المدنية',
        'اللجنة العلمية والثقافية — نقابة المهندسين بالبحيرة',
        18,
        'CERT-BEH-2026-482910-02',
        '2026-12-05',
      ],
    ];
    for (const c of demoCerts) {
      try {
        await execute(
          `INSERT INTO certificates (id, user_id, engineer_name, syndicate_number, title, category, issuer, hours, qr_code, issued_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          c
        );
      } catch {
        // ignore if already exists
      }
    }
  }

  // إزالة سجلات اشتراك النقابة/الرعاية التجريبية القديمة وإبقاء الدورات والرحلات فقط
  try {
    await execute("DELETE FROM payments WHERE id IN ('pay-demo-1', 'pay-demo-2')");
  } catch {
    // ignore
  }

  const payCount = await queryOne("SELECT COUNT(*) AS cnt FROM payments WHERE service_type IN ('course', 'trip')");
  if (!payCount || Number(payCount.cnt) === 0) {
    const demoPays = [
      [
        'pay-demo-course-1',
        'usr-eng-1',
        'م. أحمد محمود عبد الرحمن',
        'course',
        'حجز دورة التحول الرقمي وإدارة المشروعات BIM',
        650,
        'instapay',
        'IPA-BEH-2026-88412',
        'paid',
        '2026-11-12T10:15:00.000Z',
      ],
      [
        'pay-demo-trip-1',
        'usr-eng-1',
        'م. أحمد محمود عبد الرحمن',
        'trip',
        'حجز رحلة نقابية أسرية (مصيف مرسى مطروح / شرم)',
        1200,
        'fawry',
        'FWR-9024-7715-09',
        'paid',
        '2026-11-24T14:30:00.000Z',
      ],
    ];
    for (const p of demoPays) {
      try {
        await execute(
          `INSERT INTO payments (id, user_id, engineer_name, service_type, title, amount_egp, provider, reference_code, status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          p
        );
      } catch {
        // ignore
      }
    }
  }

  // تهيئة بيانات الانتخابات النقابية الثلاث (العامة + الفرعية بالبحيرة + التجديد النصفي)
  const elCount = await queryOne('SELECT COUNT(*) AS cnt FROM elections');
  if (!elCount || Number(elCount.cnt) === 0) {
    const { encryptBallot, sha256Hex } = await import('./security.js');
    const demoElections = [
      [
        'el-general-2027',
        'انتخابات النقابة العامة للمهندسين — مقعد النقيب العام',
        'general',
        'جمهورية مصر العربية (27 محافظة)',
        'الاقتراع الإلكتروني السري عن بُعد لاختيار النقيب العام للمهندسين عبر هاتف العضو المسجل بقاعدة البيانات.',
        'open',
        1,
        '2027-01-01T08:00:00.000Z',
        '2027-06-30T20:00:00.000Z',
        '2027-01-01T08:00:00.000Z',
      ],
      [
        'el-branch-beheira-2027',
        'انتخابات النقابة الفرعية بالبحيرة — رئيس النقابة الفرعية',
        'branch',
        'محافظة البحيرة (16 مركزاً)',
        'التصويت السري المشفر لاختيار رئيس نقابة المهندسين الفرعية بمحافظة البحيرة للدورة الجديدة.',
        'open',
        1,
        '2027-01-01T08:00:00.000Z',
        '2027-06-30T20:00:00.000Z',
        '2027-01-01T08:00:00.000Z',
      ],
      [
        'el-midterm-2027',
        'انتخابات التجديد النصفي — ممثلو الشعب الهندسية (مدني • كهرباء • ميكانيكا)',
        'midterm',
        'التجديد النصفي للشُعب الهندسية',
        'التصويت الإلكتروني الآمن لانتخابات التجديد النصفي لمجالس الشعب الهندسية مع تشفير AES-256-GCM.',
        'open',
        1,
        '2027-01-01T08:00:00.000Z',
        '2027-06-30T20:00:00.000Z',
        '2027-01-01T08:00:00.000Z',
      ],
    ];
    for (const el of demoElections) {
      await execute(
        `INSERT INTO elections (id, title, election_type, scope_label, description, status, show_live_results, starts_at, ends_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        el
      );
    }

    const demoCandidates = [
      // General
      ['cand-gen-1', 'el-general-2027', 'أ.د. م. طارق عبد العزيز النبراوي (نموذج تجريبي)', '112045', 'الهندسة المدنية', 'مرشح مقعد النقيب العام', 'قائمة المهندس أولاً', 'برنامج التحول الرقمي الشامل، تطوير منظومة المعاشات والرعاية الصحية، وحماية المهنة.', 'الميزان الهندسي ⚖️'],
      ['cand-gen-2', 'el-general-2027', 'م. هاني ضاحي محمود (نموذج تجريبي)', '108312', 'الهندسة الكيميائية', 'مرشح مقعد النقيب العام', 'قائمة البناء والتنمية', 'تنمية الموارد الاستثمارية للنقابة، دعم شباب المهندسين، وتوسيع التعاقدات الطبية.', 'البرج الهندسي 🏗️'],
      ['cand-gen-3', 'el-general-2027', 'أ.د. م. سلمى إبراهيم شريف (نموذج تجريبي)', '125890', 'هندسة الحاسبات والذكاء الاصطناعي', 'مرشح مقعد النقيب العام', 'قائمة المستقبل الرقمي', 'رقمنة كافة الخدمات النقابية 100%، أكاديمية الذكاء الاصطناعي، وربط الخريجين بسوق العمل.', 'النجمة الرقمية ⭐'],
      // Beheira Branch
      ['cand-beh-1', 'el-branch-beheira-2027', 'م. شريف فؤاد المنياوي (نموذج تجريبي)', '240115', 'الهندسة المدنية', 'مرشح رئيس نقابة البحيرة الفرعية', 'قائمة نهضة البحيرة', 'تطوير نادي المهندسين بدمنهور، وتغطية المراكز الـ 16 بالرعاية الطبية والخصومات الرقمية.', 'القلم الهندسي ✏️'],
      ['cand-beh-2', 'el-branch-beheira-2027', 'م. خالد عبد الفتاح العشري (نموذج تجريبي)', '245620', 'الهندسة الكهربائية', 'مرشح رئيس نقابة البحيرة الفرعية', 'قائمة المهندسين المتحدين', 'دعم التدريب المهني المجاني، والتوسع في مشروعات الإسكان والرحلات الأسرية لمهندسي البحيرة.', 'الترس الذهبي ⚙️'],
      ['cand-beh-3', 'el-branch-beheira-2027', 'م. أمل محمد السعيد (نموذج تجريبي)', '251340', 'الهندسة المعمارية', 'مرشح رئيس نقابة البحيرة الفرعية', 'قائمة الكفاءة والشفافية', 'حوكمة إلكترونية شاملة، دعم المهندسات وأبناء المهندسين، وتكافؤ الفرص بجميع المراكز.', 'البوصلة 🧭'],
      // Midterm
      ['cand-mid-1', 'el-midterm-2027', 'م. كريم حسام الدين (نموذج تجريبي)', '381204', 'الهندسة المدنية', 'عضو مجلس شعبة الهندسة المدنية (تحت السن)', 'مستقل', 'تحديث الأكواد الإنشائية، ورش BIM مجانية، ودعم مهندسي المواقع الجدد.', 'الجسر 🌉'],
      ['cand-mid-2', 'el-midterm-2027', 'م. يوسف مصطفى عمارة (نموذج تجريبي)', '390455', 'الهندسة الكهربائية', 'عضو مجلس شعبة الهندسة الكهربائية (تحت السن)', 'قائمة الطاقة الذكية', 'تأهيل مهندسي الطاقة المتجددة والشبكات الذكية وربط الشعبة بشركات القطاع.', 'الشعاع ⚡'],
      ['cand-mid-3', 'el-midterm-2027', 'م. ندى علاء الدين (نموذج تجريبي)', '395118', 'الهندسة الميكانيكية', 'عضو مجلس شعبة الهندسة الميكانيكية (تحت السن)', 'قائمة الصناعة الوطنية', 'دعم التصنيع المحلي، دورات PLC و SCADA، وشراكات تدريب مع المناطق الصناعية.', 'المحرك 🔧'],
    ];
    for (const c of demoCandidates) {
      await execute(
        `INSERT INTO election_candidates (id, election_id, name, syndicate_number, division, position_title, list_name, bio, symbol_code)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        c
      );
    }

    // بذر أصوات تجريبية مشفرة ومربوطة بسلسلة SHA-256 (لإظهار الفرز اللحظي وفحص سلامة السلسلة فوراً)
    const initialVotes = {
      'el-general-2027': ['cand-gen-1', 'cand-gen-3', 'cand-gen-1', 'cand-gen-2', 'cand-gen-3', 'cand-gen-1'],
      'el-branch-beheira-2027': ['cand-beh-1', 'cand-beh-2', 'cand-beh-1', 'cand-beh-3', 'cand-beh-1'],
      'el-midterm-2027': ['cand-mid-1', 'cand-mid-2', 'cand-mid-3', 'cand-mid-1'],
    };
    for (const [elId, cands] of Object.entries(initialVotes)) {
      let prevHash = 'GENESIS-' + sha256Hex(elId).slice(0, 16).toUpperCase();
      for (let i = 0; i < cands.length; i++) {
        const cid = cands[i];
        const castAt = `2027-01-02T09:0${i}:00.000Z`;
        const receipt = `VOTE-${elId.slice(3, 6).toUpperCase()}-${sha256Hex(`${elId}:${i}:${cid}`).slice(0, 10).toUpperCase()}`;
        const encryptedPayload = encryptBallot({ electionId: elId, candidateId: cid, nonce: receipt });
        const blockHash = sha256Hex(`${prevHash}|${elId}|${cid}|${receipt}|${castAt}`);
        await execute(
          `INSERT INTO election_ballots (id, election_id, candidate_id, encrypted_payload, receipt_code, prev_chain_hash, block_hash, cast_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [`blt-seed-${elId}-${i}`, elId, cid, encryptedPayload, receipt, prevHash, blockHash, castAt]
        );
        prevHash = blockHash;
      }
    }
  }

  // بذر طلبات تجريبية للخدمات الاجتماعية والرفاهية والبرقيات
  const srvCount = await queryOne('SELECT COUNT(*) AS cnt FROM member_service_requests');
  if (!srvCount || Number(srvCount.cnt) === 0) {
    const demoServices = [
      [
        'srv-demo-1',
        'usr-eng-1',
        'م. أحمد محمود عبد الرحمن',
        '482910',
        'hall_booking',
        'حجز القاعة الملكية بنادي المهندسين بدمنهور (حفل زفاف)',
        JSON.stringify({ hallName: 'القاعة الملكية — نادي المهندسين بدمنهور', eventType: 'حفل زفاف', eventDate: '2027-04-15', guests: 200 }),
        18500,
        'approved',
        'SRV-HAL-2027-1042',
        'تمت الموافقة وتثبيت الموعد بخصم العضوية 35%',
        '2027-01-02T10:00:00.000Z',
      ],
      [
        'srv-demo-2',
        'usr-eng-1',
        'م. أحمد محمود عبد الرحمن',
        '482910',
        'ramadan_coupons',
        'حجز 2 بون مشتريات رمضان المخفض (فئة 1000 ج.م)',
        JSON.stringify({ tier: 'بون رمضان الذهبي (قيمة 1000 ج.م)', quantity: 2, pickupCenter: 'دمنهور — مقر النقابة الفرعية' }),
        1400,
        'completed',
        'SRV-RAM-2027-2088',
        'جاهز للاستلام بموجب بطاقة QR',
        '2027-01-02T10:30:00.000Z',
      ],
      [
        'srv-demo-3',
        'usr-eng-1',
        'م. أحمد محمود عبد الرحمن',
        '482910',
        'telegram',
        'برقية تهنئة بالتفوق العلمي — المهندسة سارة أحمد محمود',
        JSON.stringify({ telegramType: 'تفوق علمي', recipientName: 'م. سارة أحمد محمود', recipientPhone: '01012345678', message: 'يتقدم مجلس نقابة المهندسين بالبحيرة بأسمى آيات التهاني والتبريكات بمناسبة التفوق العلمي الباهر.' }),
        0,
        'completed',
        'SRV-TLG-2027-5519',
        'تم إصدار البرقية الرسمية باسم النقابة',
        '2027-01-02T11:00:00.000Z',
      ],
    ];
    for (const r of demoServices) {
      try {
        await execute(
          `INSERT INTO member_service_requests (id, user_id, engineer_name, syndicate_number, service_kind, title, details_json, amount_egp, status, reference_code, admin_note, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          r
        );
      } catch {
        // ignore
      }
    }
  }
}

export async function initDatabase() {
  const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
  if (isPostgres) {
    await getPgPool().query(schemaSql);
  } else {
    const db = await getSqlite();
    db.exec(schemaSql);
  }
  await runMigrations();
  await seedCore();
  const { seedExtended } = await import('./seed.js');
  await seedExtended();
  await seedEnhancements();
}

async function seedCore() {
  const row = await queryOne('SELECT COUNT(*) AS cnt FROM engineers');
  if (row && Number(row.cnt) > 0) return;

  await withTransaction(async (tx) => {
    await tx.execute(
      `INSERT INTO engineers (id, name, syndicate_number, national_id, division, phone, address, governorate, center, qr_code, photo_initials)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'eng-1',
        'م. أحمد محمود عبد الرحمن',
        '482910',
        '28805141801234',
        'الهندسة المدنية',
        '01012345678',
        'شارع الجمهورية، دمنهور، محافظة البحيرة',
        'البحيرة',
        'دمنهور',
        'ENG-EGY-BEH-482910-MAIN',
        'أم',
      ]
    );

    const famSql = `INSERT INTO family_members (id, engineer_id, name, relation, national_id, qr_code, status, proof_document_name, birth_year)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    await tx.execute(famSql, ['fam-1', 'eng-1', 'د. سارة محمد إبراهيم', 'زوج/زوجة', '29108201805678', 'ENG-EGY-BEH-482910-SP1', 'معتمد', 'وثيقة_زواج_معتمدة.pdf', '1991']);
    await tx.execute(famSql, ['fam-2', 'eng-1', 'يوسف أحمد محمود', 'ابن/ابنة', '31403101801122', 'ENG-EGY-BEH-482910-CH1', 'معتمد', 'شهادة_ميلاد_يوسف.pdf', '2014']);
    await tx.execute(famSql, ['fam-3', 'eng-1', 'مريم أحمد محمود', 'ابن/ابنة', '31709151803344', 'ENG-EGY-BEH-482910-CH2', 'معتمد', 'شهادة_ميلاد_مريم.pdf', '2017']);
    await tx.execute(famSql, ['fam-4', 'eng-1', 'الحاج محمود عبد الرحمن', 'والد/والدة', '26001051809988', 'ENG-EGY-BEH-482910-PR1', 'معتمد', 'بطاقة_الوالد_معتمدة.pdf', '1960']);

    const seedVendors = [
      {
        id: 'v-med-1',
        code: 'MED-BEH-101',
        name: 'مركز النيل التخصصي للأشعة والتحاليل',
        sector: 'medical',
        category: 'مراكز الأشعة',
        description: 'أحدث أجهزة الرنين المغناطيسي والأشعة المقطعية والموجات فوق الصوتية ومعامل التحاليل الشاملة.',
        cr: 'CR-44109-BEH',
        tc: 'TC-992-110-441',
        phone: '0453312200',
        wa: '201001112233',
        status: 'live',
        file: 'عقد_مركز_النيل_للأشعة_مختوم.pdf',
        date: '2026-10-01',
        branches: [
          ['b-1', 'البحيرة', 'دمنهور', 'شارع عبد السلام الشاذلي، برج الأطباء، الدور الثاني', '0453312200'],
          ['b-2', 'البحيرة', 'كفر الدوار', 'شارع بورسعيد، أمام المستشفى العام', '0452214455'],
          ['b-3', 'البحيرة', 'إيتاي البارود', 'ميدان المحطة، عمارة المهندسين', '0453431188'],
        ],
        discounts: [
          ['d-1', 'أشعة الرنين المغناطيسي (MRI)', 25, 'بإبراز بطاقة QR الرقمية للمهندس أو الأسرة'],
          ['d-2', 'الأشعة المقطعية والسونار', 30, 'خصم فوري على السعر النقدي المعلن'],
          ['d-3', 'باقات التحاليل الطبية الشاملة', 35, 'شامل تحاليل السكر والدهون ووظائف الكلى'],
        ],
      },
      {
        id: 'v-med-2',
        code: 'MED-BEH-102',
        name: 'مستشفى الصفوة التخصصي بالبحيرة',
        sector: 'medical',
        category: 'المستشفيات',
        description: 'مستشفى متكامل يضم أقسام الطوارئ، الجراحة العامة، النساء والتوليد، والعناية المركزة.',
        cr: 'CR-30912-BEH',
        tc: 'TC-881-209-330',
        phone: '0453358800',
        wa: '201002223344',
        status: 'live',
        file: 'عقد_مستشفى_الصفوة_مختوم.pdf',
        date: '2026-09-18',
        branches: [
          ['b-4', 'البحيرة', 'دمنهور', 'طريق القاهرة الإسكندرية الزراعي، مدخل دمنهور', '0453358800'],
          ['b-5', 'البحيرة', 'كوم حمادة', 'شارع التحرير الرئيسي، بجوار البنك الأهلي', '0453689900'],
        ],
        discounts: [
          ['d-4', 'الكشف بالعيادات الخارجية', 20, 'للمهندس والزوجة والأبناء والوالدين'],
          ['d-5', 'الإقامة الداخلية والعمليات الجراحية', 15, 'لا يشمل المستلزمات الطبية المستوردة'],
        ],
      },
      {
        id: 'v-com-1',
        code: 'COM-BEH-201',
        name: 'شركة الدلتا للأجهزة الكهربائية والإلكترونيات',
        sector: 'commercial',
        category: 'الأجهزة الكهربائية والإلكترونيات',
        description: 'موزع معتمد لأكبر الماركات العالمية والمحلية في التكييفات والشاشات والأجهزة المنزلية.',
        cr: 'CR-11820-BEH',
        tc: 'TC-412-901-887',
        phone: '0453349000',
        wa: '201005556677',
        status: 'live',
        file: 'عقد_الدلتا_للأجهزة_مختوم.pdf',
        date: '2026-10-05',
        branches: [
          ['b-11', 'البحيرة', 'دمنهور', 'شارع عرابي، المعرض الرئيسي', '0453349000'],
          ['b-12', 'البحيرة', 'النوبارية', 'الحي الأول، المجمع التجاري', '0452631100'],
        ],
        discounts: [
          ['d-10', 'الأجهزة المنزلية الكبيرة والشاشات', 10, 'خصم فوري على السعر الرسمي + ضمان الوكيل'],
          ['d-11', 'التكييفات والتركيب القياسي', 12, 'يشمل المعاينة المجانية بالبحيرة'],
        ],
      },
      {
        id: 'v-pending-1',
        code: 'MED-BEH-109',
        name: 'عيادات الأمل التخصصية للعلاج الطبيعي والتخاطب',
        sector: 'medical',
        category: 'العلاج الطبيعي والتخاطب',
        description: 'جلسات تأهيل حركي، علاج طبيعي بعد الإصابات، وتنمية مهارات وتخاطب للأطفال.',
        cr: 'CR-94102-BEH',
        tc: 'TC-190-552-741',
        phone: '01066778899',
        wa: '201066778899',
        status: 'pending_review',
        file: 'عقد_عيادات_الأمل_موقع_ومختوم.pdf',
        date: '2026-11-25',
        branches: [
          ['b-18', 'البحيرة', 'دمنهور', 'أرض أدمون، شارع المستشفى العام', '01066778899'],
          ['b-19', 'البحيرة', 'المحمودية', 'شارع ترعة المحمودية، بجوار النادي الرياضي', '01066778800'],
        ],
        discounts: [
          ['d-16', 'جلسة العلاج الطبيعي الشاملة', 30, 'خصم فوري لبطاقة الأسرة'],
          ['d-17', 'تقييم وجلسات التخاطب للأطفال', 25, 'تطبق على باقة 10 جلسات فأكثر'],
        ],
      },
    ];

    for (const v of seedVendors) {
      await tx.execute(
        `INSERT INTO vendors (id, code, name, sector, category, description, commercial_register, tax_card, contact_phone, whatsapp_number, status, signed_contract_file, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [v.id, v.code, v.name, v.sector, v.category, v.description, v.cr, v.tc, v.phone, v.wa, v.status, v.file, v.date]
      );
      for (const b of v.branches) {
        await tx.execute(
          `INSERT INTO vendor_branches (id, vendor_id, governorate, center, address, phone) VALUES (?, ?, ?, ?, ?, ?)`,
          [b[0], v.id, b[1], b[2], b[3], b[4]]
        );
      }
      for (const d of v.discounts) {
        await tx.execute(
          `INSERT INTO vendor_discounts (id, vendor_id, service_name, discount_percent, terms) VALUES (?, ?, ?, ?, ?)`,
          [d[0], v.id, d[1], d[2], d[3]]
        );
      }
    }

    await tx.execute(
      `INSERT INTO non_compliance_reports (id, vendor_id, vendor_name, reporter_name, syndicate_number, governorate, center, details, date, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'rep-1',
        'v-com-1',
        'شركة الدلتا للأجهزة الكهربائية والإلكترونيات',
        'م. طارق السيد علي',
        '519032',
        'البحيرة',
        'دمنهور',
        'تم تطبيق خصم 8% بدلاً من 10% المعلن في مصفوفة الخصومات على شاشة التلفاز.',
        '2026-11-22',
        'قيد الفحص',
      ]
    );

    const evSql = `INSERT INTO events (id, title, committee_id, committee_name, governorate, center, date, time, location, booking_method, seats_total, seats_booked, code)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    await tx.execute(evSql, ['ev-1', 'ندوة تطبيقات الذكاء الاصطناعي في التصميم الإنشائي وإدارة المشروعات', 'com-sci', 'اللجنة العلمية والتدريب', 'البحيرة', 'دمنهور', '2026-12-05', '05:00 مساءً', 'القاعة الكبرى بنقابة المهندسين الفرعية بدمنهور', 'حجز مجاني بإبراز بطاقة QR عند الدخول أو تأكيد الحضور عبر واتساب', 120, 84, 'EVT-BEH-01']);
    await tx.execute(evSql, ['ev-2', 'زيارة ميدانية لمحطة معالجة المياه وتطوير البنية التحتية برشيد', 'com-youth', 'لجنة الشباب والتواصل', 'البحيرة', 'رشيد', '2026-12-12', '09:30 صباحاً', 'التجمع أمام مقر النقابة بدمنهور - التحرك لمدينة رشيد', 'التسجيل المسبق عبر بوابة اللجان وإرسال صورة القيد عبر واتساب اللجنة', 45, 32, 'EVT-BEH-02']);
    await tx.execute(evSql, ['ev-3', 'اليوم التوظيفي الهندسي لمصانع كفر الدوار والنوبارية', 'com-youth', 'لجنة الشباب والتواصل', 'البحيرة', 'كفر الدوار', '2026-12-18', '10:00 صباحاً', 'نادي المهندسين بكفر الدوار', 'حجز مقعد إلكتروني وإحضار السيرة الذاتية وبطاقة العضوية', 200, 145, 'EVT-BEH-03']);
  });
}
