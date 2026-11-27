import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const dbDir = path.join(rootDir, 'database');
const dbPath = path.join(dbDir, 'syndicate.db');
const schemaPath = path.join(dbDir, 'schema.sql');

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

export const db = new DatabaseSync(dbPath);
db.exec('PRAGMA foreign_keys = ON;');

const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
db.exec(schemaSql);

export function seedIfEmpty() {
  const row = db.prepare('SELECT COUNT(*) AS cnt FROM engineers').get();
  if (row && row.cnt > 0) return;

  db.exec('BEGIN');
  try {
    // 1. Seed Engineer
    db.prepare(`
      INSERT INTO engineers (id, name, syndicate_number, national_id, division, phone, address, governorate, center, qr_code, photo_initials)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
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
      'أم'
    );

    const insertFamily = db.prepare(`
      INSERT INTO family_members (id, engineer_id, name, relation, national_id, qr_code, status, proof_document_name, birth_year)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertFamily.run('fam-1', 'eng-1', 'د. سارة محمد إبراهيم', 'زوج/زوجة', '29108201805678', 'ENG-EGY-BEH-482910-SP1', 'معتمد', 'وثيقة_زواج_معتمدة.pdf', '1991');
    insertFamily.run('fam-2', 'eng-1', 'يوسف أحمد محمود', 'ابن/ابنة', '31403101801122', 'ENG-EGY-BEH-482910-CH1', 'معتمد', 'شهادة_ميلاد_يوسف.pdf', '2014');
    insertFamily.run('fam-3', 'eng-1', 'مريم أحمد محمود', 'ابن/ابنة', '31709151803344', 'ENG-EGY-BEH-482910-CH2', 'معتمد', 'شهادة_ميلاد_مريم.pdf', '2017');
    insertFamily.run('fam-4', 'eng-1', 'الحاج محمود عبد الرحمن', 'والد/والدة', '26001051809988', 'ENG-EGY-BEH-482910-PR1', 'معتمد', 'بطاقة_الوالد_معتمدة.pdf', '1960');

    // 2. Seed Vendors, Branches, Discounts
    const insertVendor = db.prepare(`
      INSERT INTO vendors (id, code, name, sector, category, description, commercial_register, tax_card, contact_phone, whatsapp_number, status, signed_contract_file, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertBranch = db.prepare(`
      INSERT INTO vendor_branches (id, vendor_id, governorate, center, address, phone)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const insertDiscount = db.prepare(`
      INSERT INTO vendor_discounts (id, vendor_id, service_name, discount_percent, terms)
      VALUES (?, ?, ?, ?, ?)
    `);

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
      insertVendor.run(v.id, v.code, v.name, v.sector, v.category, v.description, v.cr, v.tc, v.phone, v.wa, v.status, v.file, v.date);
      for (const b of v.branches) {
        insertBranch.run(b[0], v.id, b[1], b[2], b[3], b[4]);
      }
      for (const d of v.discounts) {
        insertDiscount.run(d[0], v.id, d[1], d[2], d[3]);
      }
    }

    // 3. Seed Reports
    db.prepare(`
      INSERT INTO non_compliance_reports (id, vendor_id, vendor_name, reporter_name, syndicate_number, governorate, center, details, date, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'rep-1',
      'v-com-1',
      'شركة الدلتا للأجهزة الكهربائية والإلكترونيات',
      'م. طارق السيد علي',
      '519032',
      'البحيرة',
      'دمنهور',
      'تم تطبيق خصم 8% بدلاً من 10% المعلن في مصفوفة الخصومات على شاشة التلفاز.',
      '2026-11-22',
      'قيد الفحص'
    );

    // 4. Seed Events
    const insertEvent = db.prepare(`
      INSERT INTO events (id, title, committee_id, committee_name, governorate, center, date, time, location, booking_method, seats_total, seats_booked, code)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertEvent.run('ev-1', 'ندوة تطبيقات الذكاء الاصطناعي في التصميم الإنشائي وإدارة المشروعات', 'com-sci', 'اللجنة العلمية والتدريب', 'البحيرة', 'دمنهور', '2026-12-05', '05:00 مساءً', 'القاعة الكبرى بنقابة المهندسين الفرعية بدمنهور', 'حجز مجاني بإبراز بطاقة QR عند الدخول أو تأكيد الحضور عبر واتساب', 120, 84, 'EVT-BEH-01');
    insertEvent.run('ev-2', 'زيارة ميدانية لمحطة معالجة المياه وتطوير البنية التحتية برشيد', 'com-youth', 'لجنة الشباب والتواصل', 'البحيرة', 'رشيد', '2026-12-12', '09:30 صباحاً', 'التجمع أمام مقر النقابة بدمنهور - التحرك لمدينة رشيد', 'التسجيل المسبق عبر بوابة اللجان وإرسال صورة القيد عبر واتساب اللجنة', 45, 32, 'EVT-BEH-02');
    insertEvent.run('ev-3', 'اليوم التوظيفي الهندسي لمصانع كفر الدوار والنوبارية', 'com-youth', 'لجنة الشباب والتواصل', 'البحيرة', 'كفر الدوار', '2026-12-18', '10:00 صباحاً', 'نادي المهندسين بكفر الدوار', 'حجز مقعد إلكتروني وإحضار السيرة الذاتية وبطاقة العضوية', 200, 145, 'EVT-BEH-03');

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

seedIfEmpty();
