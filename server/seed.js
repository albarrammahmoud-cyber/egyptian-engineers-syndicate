// ═══════════════════════════════════════════════════════════════════════
// بذر البيانات التجريبية المجهولة الهوية لجميع وحدات المنظومة
// (المادة السادسة - بند 12: بيانات تجريبية/مجهولة الهوية لأغراض النموذج الأولي فقط)
// ═══════════════════════════════════════════════════════════════════════
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { queryOne, withTransaction } from './db.js';
import { hashPassword, nowIso } from './security.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const seedJsonPath = path.resolve(__dirname, '..', 'database', 'seed', 'content.json');

// توليد كلمات مرور تجريبية من متغير بيئة أو قيم افتراضية مشفرة بـ scrypt (لا تُنشر في الواجهة الأمامية)
const DEMO_PASS_PREFIX = process.env.DEMO_SEED_SECRET || 'Behira@2026';

export async function seedExtended() {
  const seedData = JSON.parse(fs.readFileSync(seedJsonPath, 'utf-8'));
  const now = nowIso();

  // 1. حسابات المستخدمين التجريبية (6 أدوار RBAC + مهندس + مورد)
  const userCnt = await queryOne('SELECT COUNT(*) AS cnt FROM users');
  if (!userCnt || Number(userCnt.cnt) === 0) {
    const demoUsers = [
      {
        id: 'usr-eng-1',
        email: 'engineer.demo@behira-eng.eg',
        syndicateNumber: '482910',
        name: 'م. أحمد محمود عبد الرحمن (حساب تجريبي)',
        pw: `${DEMO_PASS_PREFIX}#Eng1`,
        role: 'engineer',
        adminRole: null,
        gov: 'البحيرة',
        committeeId: null,
        engineerId: 'eng-1',
        vendorId: null,
      },
      {
        id: 'usr-adm-super',
        email: 'super.admin@behira-eng.eg',
        syndicateNumber: 'ADM-001',
        name: 'م. محمود البرام — مدير عام المنظومة',
        pw: `${DEMO_PASS_PREFIX}#Super1`,
        role: 'admin',
        adminRole: 'super_admin',
        gov: 'البحيرة',
        committeeId: null,
        engineerId: null,
        vendorId: null,
      },
      {
        id: 'usr-adm-gov',
        email: 'behira.admin@behira-eng.eg',
        syndicateNumber: 'ADM-002',
        name: 'م. سامي خليل — مدير نقابة البحيرة الفرعية',
        pw: `${DEMO_PASS_PREFIX}#Gov2`,
        role: 'admin',
        adminRole: 'governorate_admin',
        gov: 'البحيرة',
        committeeId: null,
        engineerId: null,
        vendorId: null,
      },
      {
        id: 'usr-adm-contract',
        email: 'contracts@behira-eng.eg',
        syndicateNumber: 'ADM-003',
        name: 'أ. هاني عبد السلام — مسؤول التعاقدات',
        pw: `${DEMO_PASS_PREFIX}#Con3`,
        role: 'admin',
        adminRole: 'contract_reviewer',
        gov: 'البحيرة',
        committeeId: null,
        engineerId: null,
        vendorId: null,
      },
      {
        id: 'usr-adm-com',
        email: 'sci.committee@behira-eng.eg',
        syndicateNumber: 'ADM-004',
        name: 'م. سلمى فؤاد — محرر اللجنة العلمية والتدريب',
        pw: `${DEMO_PASS_PREFIX}#Com4`,
        role: 'admin',
        adminRole: 'committee_editor',
        gov: 'البحيرة',
        committeeId: 'com-sci',
        engineerId: null,
        vendorId: null,
      },
      {
        id: 'usr-adm-support',
        email: 'support@behira-eng.eg',
        syndicateNumber: 'ADM-005',
        name: 'أ. كريم نبيل — موظف خدمة الأعضاء',
        pw: `${DEMO_PASS_PREFIX}#Sup5`,
        role: 'admin',
        adminRole: 'support_agent',
        gov: 'البحيرة',
        committeeId: null,
        engineerId: null,
        vendorId: null,
      },
      {
        id: 'usr-ven-1',
        email: 'vendor.demo@behira-eng.eg',
        syndicateNumber: null,
        name: 'مورد تجريبي: مركز النيل التخصصي للأشعة',
        pw: `${DEMO_PASS_PREFIX}#Ven6`,
        role: 'vendor',
        adminRole: null,
        gov: 'البحيرة',
        committeeId: null,
        engineerId: null,
        vendorId: 'v-med-1',
      },
    ];

    await withTransaction(async (tx) => {
      for (const u of demoUsers) {
        await tx.execute(
          `INSERT INTO users (id, email, syndicate_number, name, password_hash, role, admin_role, governorate, committee_id, engineer_id, vendor_id, is_demo, is_active, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?)`,
          [u.id, u.email, u.syndicateNumber, u.name, hashPassword(u.pw), u.role, u.adminRole, u.gov, u.committeeId, u.engineerId, u.vendorId, now]
        );
      }
    });
  }

  // 2. اللجان النقابية
  const comCnt = await queryOne('SELECT COUNT(*) AS cnt FROM committees');
  if (!comCnt || Number(comCnt.cnt) === 0) {
    await withTransaction(async (tx) => {
      for (const c of seedData.committees) {
        await tx.execute(
          `INSERT INTO committees (id, name, chairperson, description, achievements, whatsapp_code, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [c.id, c.name, c.chairperson, c.description, JSON.stringify(c.achievements || []), c.whatsappInquiryCode, now]
        );
      }
    });
  }

  // 3. مخزن المحتوى الموحد (الأخبار، التعليم، الشرف، المكتبة، الوظائف، المناقصات، الرحلات)
  const contentCnt = await queryOne('SELECT COUNT(*) AS cnt FROM content_items');
  if (!contentCnt || Number(contentCnt.cnt) === 0) {
    await withTransaction(async (tx) => {
      for (const item of seedData.content) {
        await tx.execute(
          `INSERT INTO content_items (id, type, title, category, governorate, center, committee_id, code, data, status, expires_at, created_by, approved_by, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, 'usr-adm-super', 'usr-adm-super', ?, ?)`,
          [
            item.id,
            item.type,
            item.title,
            item.category || null,
            item.governorate || 'البحيرة',
            item.center || null,
            item.committeeId || null,
            item.code || null,
            JSON.stringify({ ...(item.data || {}), date: item.date || item.data?.date || '2026-12-01' }),
            item.expiresAt || null,
            item.date ? `${item.date}T10:00:00.000Z` : now,
            now,
          ]
        );
      }
      // عنصر قيد المراجعة لتوضيح دورة الاعتماد عملياً للجنة التحكيم
      await tx.execute(
        `INSERT INTO content_items (id, type, title, category, governorate, center, committee_id, code, data, status, expires_at, created_by, ai_review, created_at, updated_at)
         VALUES (?, 'news', ?, 'أنشطة اللجان', 'البحيرة', 'دمنهور', 'com-sci', 'NWS-PEND-01', ?, 'pending_review', '2027-03-01', 'usr-adm-com', ?, ?, ?)`,
        [
          'news-pending-1',
          'ورشة عمل تطبيقية حول استخدام الذكاء الاصطناعي المسؤول في إعداد التقارير الهندسية',
          JSON.stringify({
            summary: 'تنظم اللجنة العلمية بنقابة البحيرة ورشة عمل مجانية لشباب المهندسين حول أدوات الذكاء الاصطناعي وضوابط الخصوصية.',
            date: '2026-12-28',
          }),
          JSON.stringify({
            duplicateFound: false,
            qualityScore: 94,
            notes: 'الصياغة واضحة ومكتملة ولا يوجد تكرار مع الأخبار المنشورة — جاهز للاعتماد البشري.',
          }),
          now,
          now,
        ]
      );
    });
  }

  // 4. عينات دليل الرواتب المهنية الاسترشادي (مجهولة الهوية 100% — المادة 5 بند 6)
  const salCnt = await queryOne('SELECT COUNT(*) AS cnt FROM salary_samples');
  if (!salCnt || Number(salCnt.cnt) === 0) {
    const divisions = [
      { name: 'الهندسة المدنية', base: 9500 },
      { name: 'الهندسة الكهربائية', base: 10500 },
      { name: 'الهندسة الميكانيكية', base: 10200 },
      { name: 'الهندسة المعمارية', base: 9800 },
      { name: 'هندسة الحاسبات والاتصالات', base: 14500 },
      { name: 'الهندسة الكيميائية', base: 11000 },
      { name: 'الهندسة الزراعية', base: 8800 },
    ];
    const bands = [
      { label: 'حديث التخرج (0 - 2 سنة)', mult: 1.0 },
      { label: 'متوسط الخبرة (3 - 5 سنوات)', mult: 1.55 },
      { label: 'خبرة متقدمة (6 - 10 سنوات)', mult: 2.3 },
      { label: 'استشاري / قيادي (+10 سنوات)', mult: 3.35 },
    ];
    const govMults = [
      { gov: 'البحيرة', mult: 1.0 },
      { gov: 'الإسكندرية', mult: 1.12 },
      { gov: 'القاهرة', mult: 1.25 },
      { gov: 'الجيزة', mult: 1.2 },
    ];
    const offsets = [0.82, 0.91, 0.97, 1.0, 1.04, 1.15, 1.32]; // لتكوين توزيع واقعي يظهر فرق المتوسط والوسيط

    await withTransaction(async (tx) => {
      let idx = 1;
      for (const d of divisions) {
        for (const b of bands) {
          for (const g of govMults) {
            for (const off of offsets) {
              const salary = Math.round((d.base * b.mult * g.mult * off) / 100) * 100;
              await tx.execute(
                `INSERT INTO salary_samples (id, division, experience_band, governorate, monthly_salary, source, collected_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [
                  `sal-${idx++}`,
                  d.name,
                  b.label,
                  g.gov,
                  salary,
                  'استبيان استرشادي تجريبي مجهول الهوية (نموذج مسابقة رواد الهندسة الرقمية)',
                  '2026-11',
                ]
              );
            }
          }
        }
      }
    });
  }

  // 5. الإشعارات والتذاكر وسجل التدقيق الأولي
  const notifCnt = await queryOne('SELECT COUNT(*) AS cnt FROM notifications');
  if (!notifCnt || Number(notifCnt.cnt) === 0) {
    await withTransaction(async (tx) => {
      const initNotifs = [
        ['notif-1', null, 'event', 'مسابقة رواد الهندسة الرقمية — نقابة البحيرة', 'انطلاق التقييم الفني للمنصات الرقمية المتكاملة لخدمة المهندسين وأسرهم تحت إشراف لجنة التحول الرقمي.', 'البحيرة', '2027-02-01'],
        ['notif-2', 'usr-eng-1', 'family', 'تفعيل بطاقات الهوية الرقمية (QR) للأسرة', 'جميع بطاقات QR الموقعة رقمياً لملف أسرتك مفعّلة للاستفادة الفورية من الخصومات الطبية والتجارية.', 'البحيرة', null],
        ['notif-3', null, 'success', 'تعاقدات طبية جديدة بمراكز البحيرة', 'تم اعتماد مراكز أشعة وتحاليل جديدة في دمنهور وكفر الدوار وإيتاي البارود بخصم يصل إلى 35%.', 'البحيرة', '2027-06-01'],
      ];
      for (const n of initNotifs) {
        await tx.execute(
          `INSERT INTO notifications (id, user_id, kind, title, body, governorate, expires_at, created_by, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'usr-adm-super', ?)`,
          [...n, now]
        );
      }

      await tx.execute(
        `INSERT INTO tickets (id, user_id, kind, subject, body, governorate, center, status, priority, response, created_at, updated_at)
         VALUES ('tkt-1', 'usr-eng-1', 'suggestion', 'اقتراح إضافة دورات BIM مسائية بدمنهور', 'نقترح تنظيم دورة عملية في Revit الإنشائي يومي الجمعة والسبت بمقر النقابة الفرعية بدمنهور.', 'البحيرة', 'دمنهور', 'resolved', 'متوسط', 'شكراً لمقترحكم البنّاء — تم إدراجه في خطة اللجنة العلمية لشهر يناير.', ?, ?)`,
        [now, now]
      );

      await tx.execute(
        `INSERT INTO audit_logs (id, actor_id, actor_name, actor_role, action, entity, entity_id, details, ip, created_at)
         VALUES ('aud-init-1', 'system', 'النظام الآلي', 'system', 'SYSTEM_SEED_INIT', 'database', 'schema-v2', 'تهيئة قاعدة البيانات الموحدة وتشفير الحسابات التجريبية بـ scrypt', '127.0.0.1', ?)`,
        [now]
      );
    });
  }

  // 6. بذر عروض الموردين المبدئية (بدون إتمام تعاقد فعلي) لاختبار مصفوفة الاستعلام بالمحافظة
  const prospCnt = await queryOne("SELECT COUNT(*) AS cnt FROM vendors WHERE submission_type = 'interest_only'");
  if (!prospCnt || Number(prospCnt.cnt) === 0) {
    const prospectiveSeed = [
      {
        id: 'v-prosp-1',
        code: 'LEAD-BEH-301',
        name: 'مستشفى دار الشفاء التخصصي بدمنهور',
        sector: 'medical',
        category: 'المستشفيات',
        description: 'مستشفى متعدد التخصصات يضم غرف عمليات مجهزة وعناية مركزة وحضّانات أطفال وطوارئ 24 ساعة.',
        cr: 'غير مرفق (عرض مبدئي)',
        tc: 'غير مرفق (عرض مبدئي)',
        phone: '0453377100',
        wa: '201011223301',
        contactPerson: 'د. شريف عبد المنعم — مدير التعاقدات',
        proposalNote: 'نرغب في تقديم خصم خاص لمهندسي البحيرة وأسرهم تمهيداً لزيارة وفد النقابة وتوقيع البروتوكول.',
        date: '2026-12-10',
        branches: [
          ['pb-1', 'البحيرة', 'دمنهور', 'شارع عبد السلام الشاذلي، بجوار المحافظة', '0453377100'],
          ['pb-2', 'البحيرة', 'أبو حمص', 'الطريق الزراعي، مدخل مدينة أبو حمص', '0452570111'],
        ],
        discounts: [
          ['pd-1', 'الكشف بالعيادات الخارجية والطوارئ', 30, 'خصم مقترح للمهندس والأسرة'],
          ['pd-2', 'العمليات الجراحية والإقامة الداخلية', 20, 'شامل فتح غرفة العمليات'],
        ],
      },
      {
        id: 'v-prosp-2',
        code: 'LEAD-BEH-302',
        name: 'مركز دلتا سكان للأشعة التشخيصية والرنين',
        sector: 'medical',
        category: 'مراكز الأشعة',
        description: 'رنين مغناطيسي مفتوح، أشعة مقطعية متعددة المقاطع، ماموجرام، ودوبلر ملون.',
        cr: 'CR-77120-BEH',
        tc: 'غير مرفق (عرض مبدئي)',
        phone: '0452248800',
        wa: '201022334402',
        contactPerson: 'أ. محمد رجب — المدير الإداري',
        proposalNote: 'مستعدون لتفعيل الخصم فور معاينة لجنة الرعاية الصحية للمركز.',
        date: '2026-12-12',
        branches: [
          ['pb-3', 'البحيرة', 'كفر الدوار', 'شارع المحكمة، برج النور الطبي', '0452248800'],
          ['pb-4', 'البحيرة', 'رشيد', 'شارع البحر الرئيسي، أمام مجلس المدينة', '0452923300'],
        ],
        discounts: [
          ['pd-3', 'أشعة الرنين المغناطيسي والأشعة المقطعية', 35, 'عرض مبدئي خاص لنقابة المهندسين'],
          ['pd-4', 'الأشعة العادية والموجات الصوتية والدوبلر', 40, 'تسليم التقرير فوراً'],
        ],
      },
      {
        id: 'v-prosp-3',
        code: 'LEAD-BEH-303',
        name: 'معامل الرواد للتحاليل الطبية والباثولوجيا',
        sector: 'medical',
        category: 'معامل التحاليل',
        description: 'تحاليل طبية شاملة، دلالات أورام، هرمونات، وسحب عينات من المنازل مجاناً.',
        cr: 'CR-55301-BEH',
        tc: 'TC-331-880-112',
        phone: '0453439900',
        wa: '201033445503',
        contactPerson: 'د. منى فوزي — مديرة المعمل',
        proposalNote: 'نوفر خدمة سحب العينات المنزلية مجاناً لكبار السن ووالدي المهندسين.',
        date: '2026-12-14',
        branches: [
          ['pb-5', 'البحيرة', 'إيتاي البارود', 'شارع الجمهورية، أمام بنك مصر', '0453439900'],
          ['pb-6', 'البحيرة', 'كوم حمادة', 'ميدان الساعة، برج الأطباء', '0453684411'],
          ['pb-7', 'البحيرة', 'دمنهور', 'ميدان الساعة، أعلى صيدلية الإسعاف', '0453329911'],
        ],
        discounts: [
          ['pd-5', 'كافة التحاليل الفردية والفحوصات الدورية', 45, 'شامل السحب المنزلي المجاني'],
          ['pd-6', 'باقة الفحص الشامل للأسرة', 50, 'عرض مقترح للجنة الرعاية الصحية'],
        ],
      },
      {
        id: 'v-prosp-4',
        code: 'LEAD-BEH-304',
        name: 'سلسلة صيدليات الشفاء الحديثة',
        sector: 'medical',
        category: 'الصيدليات',
        description: 'توفير الأدوية المحلية والمستوردة ومستلزمات العناية الطبية والتوصيل المنزلي.',
        cr: 'غير مرفق (عرض مبدئي)',
        tc: 'غير مرفق (عرض مبدئي)',
        phone: '0453319090',
        wa: '201044556604',
        contactPerson: 'د. حسام الجندي',
        proposalNote: 'خصم مقترح على الأدوية المحلية والمستوردة ومستحضرات التجميل الطبية.',
        date: '2026-12-16',
        branches: [
          ['pb-8', 'البحيرة', 'دمنهور', 'شارع افلاقة الرئيسي', '0453319090'],
          ['pb-9', 'البحيرة', 'الدلنجات', 'شارع عرابي، وسط البلد', '0453602211'],
        ],
        discounts: [
          ['pd-7', 'الأدوية المحلية', 12, 'بإبراز بطاقة QR الرقمية'],
          ['pd-8', 'المستلزمات الطبية ومستحضرات العناية', 20, 'توصيل مجاني داخل المركز'],
        ],
      },
      {
        id: 'v-prosp-5',
        code: 'LEAD-BEH-305',
        name: 'مركز سمايل كير لطب وجراحة وزراعة الأسنان',
        sector: 'medical',
        category: 'عيادات الأسنان',
        description: 'زراعة وتقويم الأسنان، حشوات تجميلية بالليزر، وعلاج أسنان الأطفال.',
        cr: 'غير مرفق (عرض مبدئي)',
        tc: 'غير مرفق (عرض مبدئي)',
        phone: '01099887711',
        wa: '201099887711',
        contactPerson: 'د. عمرو السعيد',
        proposalNote: 'الكشف المبدئي والاستشارة مجاناً لأعضاء النقابة في حال التعاقد.',
        date: '2026-12-18',
        branches: [
          ['pb-10', 'البحيرة', 'دمنهور', 'أرض أدمون، برج المهندسين', '01099887711'],
        ],
        discounts: [
          ['pd-9', 'حشو العصب والتركيبات الثابتة والزيركون', 30, 'الكشف مجاني'],
          ['pd-10', 'تقويم وزراعة الأسنان', 20, 'إمكانية السداد على دفعات لدى المركز'],
        ],
      },
      {
        id: 'v-prosp-6',
        code: 'LEAD-BEH-306',
        name: 'مؤسسة البنيان لمواد البناء والسيراميك والتشطيبات',
        sector: 'commercial',
        category: 'مواد البناء والتشطيبات',
        description: 'توريد السيراميك والبورسلين والأدوات الصحية والدهانات الحديثة للمهندسين والمكاتب الهندسية.',
        cr: 'CR-90811-BEH',
        tc: 'TC-771-220-500',
        phone: '0452291100',
        wa: '201055667706',
        contactPerson: 'م. طارق المنياوي',
        proposalNote: 'عروض خاصة لشباب المهندسين المقبلين على الزواج وللمكاتب الهندسية.',
        date: '2026-12-19',
        branches: [
          ['pb-11', 'البحيرة', 'كفر الدوار', 'الطريق الدولي الساحلي، معرض البنيان', '0452291100'],
          ['pb-12', 'البحيرة', 'وادي النطرون', 'المنطقة التجارية الأولى', '0453554400'],
        ],
        discounts: [
          ['pd-11', 'السيراميك والبورسلين والأطقم الصحية', 18, 'توريد مجاني داخل مراكز البحيرة'],
          ['pd-12', 'الدهانات ومستلزمات التشطيب الكهربائي', 15, 'خصم فوري على قائمة الأسعار'],
        ],
      },
    ];

    await withTransaction(async (tx) => {
      for (const v of prospectiveSeed) {
        await tx.execute(
          `INSERT INTO vendors (id, code, name, sector, category, description, commercial_register, tax_card, contact_phone, whatsapp_number, status, submission_type, contact_person, proposal_note, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', 'interest_only', ?, ?, ?)`,
          [v.id, v.code, v.name, v.sector, v.category, v.description, v.cr, v.tc, v.phone, v.wa, v.contactPerson, v.proposalNote, v.date]
        );
        for (const b of v.branches) {
          await tx.execute(
            'INSERT INTO vendor_branches (id, vendor_id, governorate, center, address, phone) VALUES (?, ?, ?, ?, ?, ?)',
            [b[0], v.id, b[1], b[2], b[3], b[4]]
          );
        }
        for (const d of v.discounts) {
          await tx.execute(
            'INSERT INTO vendor_discounts (id, vendor_id, service_name, discount_percent, terms) VALUES (?, ?, ?, ?, ?)',
            [d[0], v.id, d[1], d[2], d[3]]
          );
        }
      }
    });
  }
}
