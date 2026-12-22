// ═══════════════════════════════════════════════════════════════════════
// منظومة الذكاء الاصطناعي المسؤول (Responsible AI Engine)
// متوافقة مع المادة الخامسة (بند 5 وبند 7) من كراسة شروط «رواد الهندسة الرقمية»:
// 1. تنقيح وحجب البيانات الشخصية تلقائياً (PII Redaction) قبل أي إرسال خارجي
// 2. 5 أوضاع متخصصة: المساعد النقابي | ردود الدعم | فرز البلاغات | مراجعة المحتوى والتكرار | المعلم الذكي للأبناء
// 3. محرك محلي ذكي (Local SQL Fallback) يعمل بكفاءة دون توقف حتى بدون مفتاح خارجي
// 4. وسم شفاف للمخرجات + فرض المراجعة البشرية (Human-in-the-Loop) للمخرجات الحساسة
// ═══════════════════════════════════════════════════════════════════════
import { queryAll } from './db.js';

export const AI_DISCLAIMER =
  'تنبيه شفافية: هذا المخرج استرشادي مولّد بالذكاء الاصطناعي ويخضع للتحقق والمراجعة البشرية ولا يُعد قراراً أو معلومة نقابية مؤكدة بذاته.';

/**
 * تنقيح البيانات الشخصية والسرية (PII Redaction Guardrail)
 * يحجب الأرقام القومية (14 رقماً)، الهواتف، البريد الإلكتروني، وأرقام القيد قبل مغادرة الخادم.
 */
export function redactPII(input) {
  let redactedCount = 0;
  const countAndMask = (tag) => () => {
    redactedCount += 1;
    return tag;
  };

  let text = typeof input === 'string' ? input : JSON.stringify(input ?? '');
  // الرقم القومي المصري (14 رقماً يبدأ بـ 2 أو 3)
  text = text.replace(/\b[23]\d{13}\b/g, countAndMask('[رقم_قومي_محجوب]'));
  // البريد الإلكتروني
  text = text.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, countAndMask('[بريد_إلكتروني_محجوب]'));
  // أرقام الهواتف المصرية والدولية
  text = text.replace(/(?:\+?20|0)?1[0125]\d{8}\b/g, countAndMask('[هاتف_محجوب]'));
  text = text.replace(/\b0\d{8,10}\b/g, countAndMask('[هاتف_أرضي_محجوب]'));
  // السجل التجاري والبطاقة الضريبية
  text = text.replace(/\b(?:CR|TC)-[\w-]+\b/gi, countAndMask('[مستند_ضريبي_محجوب]'));
  // حقول الأسماء وأرقام القيد في JSON إن وجدت
  text = text.replace(/"(reporterName|nationalId|syndicateNumber|taxCard|commercialRegister)"\s*:\s*"[^"]*"/g, (_m, k) => {
    redactedCount += 1;
    return `"${k}":"[محجوب_للخصوصية]"`;
  });

  return { sanitizedText: text, redactedCount };
}

/** حساب التشابه النصي لاكتشاف التكرار قبل النشر (Jaccard Bigrams) */
export function computeTextSimilarity(a, b) {
  const norm = (s) =>
    String(s || '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  const na = norm(a);
  const nb = norm(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  const grams = (str) => {
    const set = new Set();
    const words = str.split(' ').filter((w) => w.length > 1);
    for (const w of words) set.add(w);
    for (let i = 0; i < str.length - 2; i++) set.add(str.slice(i, i + 3));
    return set;
  };
  const sa = grams(na);
  const sb = grams(nb);
  let inter = 0;
  for (const x of sa) if (sb.has(x)) inter++;
  return sa.size + sb.size - inter > 0 ? inter / (sa.size + sb.size - inter) : 0;
}

/** فحص المحتوى واكتشاف التكرار محلياً ضد قاعدة البيانات */
export async function checkContentQualityAndDuplicates({ title = '', summary = '', type = 'news', expiresAt = null }) {
  const existing = await queryAll('SELECT id, type, title, data, status FROM content_items');
  const vendors = await queryAll('SELECT id, name, description FROM vendors');

  let bestMatch = null;
  let maxSim = 0;
  const candidateText = `${title} ${summary}`;

  for (const item of existing) {
    let itemBody = '';
    try {
      const parsed = JSON.parse(item.data || '{}');
      itemBody = parsed.summary || parsed.description || parsed.details || '';
    } catch { /* ignore */ }
    const sim = Math.max(
      computeTextSimilarity(title, item.title),
      computeTextSimilarity(candidateText, `${item.title} ${itemBody}`)
    );
    if (sim > maxSim) {
      maxSim = sim;
      bestMatch = { id: item.id, title: item.title, entity: item.type };
    }
  }
  for (const v of vendors) {
    const sim = computeTextSimilarity(title, v.name);
    if (sim > maxSim) {
      maxSim = sim;
      bestMatch = { id: v.id, title: v.name, entity: 'vendor' };
    }
  }

  const issues = [];
  if (String(title).trim().length < 10) issues.push('العنوان قصير جداً؛ يُفضّل توضيح موضوع الخدمة أو الإعلان بدقة.');
  if (String(summary).trim().length < 20) issues.push('الوصف مختصر أكثر من اللازم؛ أضف الشروط أو الفئة المستهدفة.');
  if (['job', 'tender', 'social'].includes(type) && !expiresAt) {
    issues.push('يُوصى بتحديد تاريخ انتهاء صلاحية (expires_at) لإيقاف الإعلان تلقائياً بعد انتهاء موعده.');
  }
  const piiCheck = redactPII(candidateText);
  if (piiCheck.redactedCount > 0) {
    issues.push(`تنبيه خصوصية: تم رصد (${piiCheck.redactedCount}) بيانات شخصية/هواتف في النص العام؛ تأكد من وجود تصريح بنشرها.`);
  }

  const duplicateFound = maxSim >= 0.48;
  const similarityPercent = Math.round(maxSim * 100);
  const qualityScore = Math.max(25, 100 - (duplicateFound ? 40 : 0) - issues.length * 12);

  return {
    duplicateFound,
    similarityPercent,
    similarItem: maxSim >= 0.25 ? bestMatch : null,
    qualityScore,
    issues,
    requiresHumanApproval: true,
    recommendation: duplicateFound
      ? `تحذير تكرار (${similarityPercent}%): يتشابه هذا الإدخال بدرجة كبيرة مع «${bestMatch?.title}». يُرجى المراجعة البشرية قبل الاعتماد.`
      : issues.length > 0
      ? 'لم يُرصد تكرار، لكن توجد ملاحظات جودة يُستحسن استيفاؤها قبل الاعتماد البشري.'
      : 'المحتوى متكامل وغير مكرر — جاهز للمراجعة والاعتماد البشري قبل النشر.',
  };
}

/** بنك المعلم الذكي المحلي الآمن للأطفال (يعمل كبديل فوري أو مع Gemini) */
function buildLocalEduResponse({ stage = 'الإعدادية', subject = 'الرياضيات والعلوم', topic = '', quizMode = false }) {
  const cleanTopic = topic || subject;
  if (quizMode) {
    return {
      lessonSummary: `مراجعة تدريبية مبسطة في (${subject} — المرحلة ${stage}) حول: ${cleanTopic}`,
      questions: [
        {
          q: `ما الخطوة الهندسية/العلمية الأولى عند التعامل مع مسألة في «${cleanTopic}»؟`,
          options: [
            'تحديد المعطيات والمطلوب والقانون المنظم بدقة',
            'التخمين العشوائي بدون قراءة الوحدات',
            'تجاهل شروط المسألة والقفز للنتيجة',
            'حفظ الأرقام دون فهم العلاقة العلمية',
          ],
          correctIndex: 0,
          explanation: 'فهم المعطيات وتوحيد وحدات القياس هو أساس التفكير العلمي والهندسي السليم.',
        },
        {
          q: `أيٌّ مما يلي يُعد ممارسة صحيحة للتحقق من صحة الحل في «${subject}»؟`,
          options: [
            'عدم مراجعة الخطوات بعد كتابة الناتج',
            'التعويض العكسي ومراجعة منطقية الوحدة القياسية للناتج',
            'حذف خطوات الحل الوسطية',
            'الاعتماد على الذاكرة فقط دون ورقة وقلم',
          ],
          correctIndex: 1,
          explanation: 'التعويض العكسي وفحص وحدات القياس يكتشف أكثر من 90% من الأخطاء الحسابية.',
        },
        {
          q: 'عند استخدام أدوات الذكاء الاصطناعي في المذاكرة، ما القاعدة الذهبية لحماية خصوصيتك؟',
          options: [
            'كتابة اسمي الكامل ورقم هاتفي وعنوان منزلي',
            'عدم مشاركة أي بيانات شخصية والتحقق من الشرح في الكتاب المدرسي المعتمد',
            'نسخ الإجابة دون فهمها أو مراجعتها',
            'مشاركة كلمات المرور مع الآخرين',
          ],
          correctIndex: 1,
          explanation: 'حماية بيانات الأطفال وعدم مشاركة المعلومات الشخصية ومراجعة الكتاب المدرسي قاعدة أساسية.',
        },
      ],
    };
  }

  return {
    lessonSummary: [
      `📘 **شرح مبسط (${stage} — ${subject}): ${cleanTopic}**`,
      `1. **الفكرة الأساسية:** يعتمد فهم «${cleanTopic}» على ربط المفهوم النظري بتطبيقه العملي في حياتنا اليومية والهندسية.`,
      `2. **خطوات الفهم والتطبيق:**`,
      `   • استخرج المفاهيم الأساسية والتعريفات من الكتاب المدرسي المعتمد.`,
      `   • لخّص القوانين أو القواعد في نقاط قصيرة واضحة مع وحدات القياس.`,
      `   • طبّق بمثال محلول خطوة بخطوة ثم جرّب اختباراً تدريبياً قصيراً.`,
      `3. **نصيحة للمذاكرة الذكية:** ارجع دائماً لكتاب الوزارة كمصدر أساسي، واستخدم الأسئلة التدريبية لقياس استيعابك بدون إدخال أي بيانات شخصية.`,
    ].join('\n'),
    questions: [],
  };
}

/** الموجّه الرئيسي للذكاء الاصطناعي المسؤول */
export async function runResponsibleAI({
  mode = 'member',
  prompt = '',
  governorate = 'البحيرة',
  center = 'دمنهور',
  contextData = null,
}) {
  // 1. بوابة تنقيح الخصوصية الإلزامية قبل أي معالجة خارجية
  const piiPrompt = redactPII(prompt);
  const piiCtx = contextData ? redactPII(contextData) : { sanitizedText: '', redactedCount: 0 };
  const totalRedacted = piiPrompt.redactedCount + piiCtx.redactedCount;

  // وضع فحص المحتوى والتكرار
  if (mode === 'content_review') {
    const check = await checkContentQualityAndDuplicates({
      title: contextData?.title || prompt,
      summary: contextData?.summary || '',
      type: contextData?.type || 'news',
      expiresAt: contextData?.expiresAt || null,
    });
    return {
      reply: check.recommendation,
      structured: check,
      source: 'local_smart',
      piiRedactedCount: totalRedacted,
      requiresHumanReview: true,
      disclaimer: AI_DISCLAIMER,
    };
  }

  // جلب السياق العام المعتمد من SQL (بيانات عامة غير شخصية فقط!)
  const todayStr = new Date().toISOString().slice(0, 10);
  const [vendors, branches, discounts, events, contentRows] = await Promise.all([
    queryAll("SELECT id, code, name, sector, category FROM vendors WHERE status = 'live'"),
    queryAll('SELECT vendor_id, governorate, center, address, phone FROM vendor_branches'),
    queryAll('SELECT vendor_id, service_name, discount_percent, terms FROM vendor_discounts'),
    queryAll('SELECT title, committee_name, governorate, center, date, time, location, seats_total, seats_booked, code FROM events'),
    queryAll(
      "SELECT type, title, category, governorate, code, data, expires_at FROM content_items WHERE status = 'published'"
    ),
  ]);

  const activeContent = contentRows.filter((c) => !c.expires_at || c.expires_at >= todayStr);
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
    let systemInstruction = '';
    if (mode === 'admin_reply') {
      systemInstruction =
        'أنت موظف خدمة أعضاء محترف في نقابة المهندسين بالبحيرة. صغ رد واتساب مهذب ومختصر بالعربية يتضمن الكود والخصم والمكان والشروط، مع التأكيد أن المنصة غير مالية والتحقق ببطاقة QR فقط.';
    } else if (mode === 'report_triage') {
      systemInstruction =
        'أنت مراقب جودة التعاقدات والشكاوى في نقابة المهندسين. حلّل النص المُنقى من البيانات الشخصية وصنّفه إلى: (1) الأولوية: عاجل/متوسط/منخفض، (2) التصنيف، (3) توصية استرشادية للمراجع البشري خلال 72 ساعة.';
    } else if (mode === 'edu_tutor') {
      systemInstruction =
        'أنت معلم ذكي آمن لأبناء المهندسين. التزم بدقة المناهج العلمية، واحترام حقوق الملكية الفكرية (لا تنسخ كتباً محمية حرفياً)، وحماية الأطفال (ارفض طلب أي بيانات شخصية للطفل). اشرح بوضوح وبساطة بالعربية.';
    } else {
      systemInstruction = `أنت المساعد الذكي الرسمي لمنصة نقابة المهندسين بالبحيرة (رواد الهندسة الرقمية — منصة غير مالية، التحقق عبر QR). النطاق الحالي: ${governorate} - ${center}. استند حصراً للبيانات المعتمدة التالية ولا تقدّم معلومات غير موثقة كحقائق:\nالموردون: ${JSON.stringify(enrichedVendors.slice(0, 15))}\nالفعاليات: ${JSON.stringify(events.slice(0, 10))}\nالمحتوى المنشور: ${JSON.stringify(activeContent.slice(0, 15).map((c) => ({ type: c.type, title: c.title, code: c.code })))}`;
    }

    const userContent = piiCtx.sanitizedText
      ? `${piiPrompt.sanitizedText}\n\nسياق مُنقى من البيانات الشخصية:\n${piiCtx.sanitizedText}`
      : piiPrompt.sanitizedText;

    try {
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents: [{ role: 'user', parts: [{ text: userContent }] }],
            generationConfig: { temperature: 0.35, maxOutputTokens: 650 },
          }),
        }
      );

      if (geminiRes.ok) {
        const data = await geminiRes.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          const eduFallback =
            mode === 'edu_tutor' && contextData?.quizMode
              ? buildLocalEduResponse(contextData)
              : undefined;
          return {
            reply: text,
            structured: eduFallback,
            source: 'gemini',
            piiRedactedCount: totalRedacted,
            requiresHumanReview: mode !== 'member',
            disclaimer: AI_DISCLAIMER,
          };
        }
      }
    } catch (err) {
      console.warn('Gemini API fallback triggered:', err?.message || err);
    }
  }

  // ── المحرك المحلي الذكي المعتمد على SQL (Local Smart Grounded Engine) ────
  if (mode === 'edu_tutor') {
    const edu = buildLocalEduResponse({
      stage: contextData?.stage || 'الإعدادية',
      subject: contextData?.subject || 'الرياضيات والعلوم',
      topic: piiPrompt.sanitizedText,
      quizMode: Boolean(contextData?.quizMode),
    });
    return {
      reply: edu.lessonSummary,
      structured: edu,
      source: 'local_smart',
      piiRedactedCount: totalRedacted,
      requiresHumanReview: false,
      disclaimer: AI_DISCLAIMER,
    };
  }

  if (mode === 'admin_reply' && contextData) {
    const reply = [
      `السلام عليكم م. عضو نقابة المهندسين 👷‍♂️✨`,
      `بخصوص استفساركم حول: *${contextData.title}*`,
      `📌 *المزايا / الخصم:* ${contextData.discountOrBenefit}`,
      `📍 *العنوان / النطاق:* ${contextData.location}`,
      `🆔 *كود الخدمة:* ${contextData.code}`,
      `📋 *الشروط:* ${contextData.terms} (منظومة غير مالية — التحقق عبر بطاقة QR فقط).`,
    ].join('\n');
    return {
      reply,
      source: 'local_smart',
      piiRedactedCount: totalRedacted,
      requiresHumanReview: true,
      disclaimer: AI_DISCLAIMER,
    };
  }

  if (mode === 'report_triage') {
    const txt = `${piiCtx.sanitizedText} ${piiPrompt.sanitizedText}`.toLowerCase();
    const urgent = /رفض|مشكلة|أغلى|طوارئ|إلغاء|سوء|احتجاز/.test(txt);
    const reply = [
      `📊 **تحليل وفرز استرشادي (تم حجب ${totalRedacted} بيان شخصي تلقائياً):**`,
      `• **الأولوية المقترحة:** ${urgent ? '🔴 عاجل (مراجعة بشرية خلال 24 ساعة)' : '🟡 متوسط (معالجة خلال 72 ساعة)'}`,
      `• **التصنيف المبدئي:** ${txt.includes('رفض') ? 'رفض بطاقة QR / عدم تطبيق نسبة الخصم' : 'ملاحظة تعاقدية أو خدمية'}`,
      `• **التوصية للمسؤول المختص:** مراجعة فرع (${contextData?.center || center}) والتحقق من التزام المتعاقد ببنود العقد قبل اعتماد القرار النهائي.`,
    ].join('\n');
    return {
      reply,
      source: 'local_smart',
      piiRedactedCount: totalRedacted,
      requiresHumanReview: true,
      disclaimer: AI_DISCLAIMER,
    };
  }

  const q = String(piiPrompt.sanitizedText).toLowerCase();
  let reply = '';
  const govVendors = enrichedVendors.filter((v) =>
    v.branches.some((b) => b.governorate === governorate || b.center === center)
  );
  const matchedVendors = (govVendors.length > 0 ? govVendors : enrichedVendors).filter((v) => {
    if (/طبي|مستشف|صيدل|معمل|تحاليل|أشعة|أسنان/.test(q)) return v.sector === 'طبي';
    if (/تجاري|مطعم|أثاث|أجهزة|خصم/.test(q)) return true;
    return v.name.toLowerCase().includes(q) || v.category.toLowerCase().includes(q);
  });

  if (/راتب|رواتب|أجر|أجور|مرتب/.test(q)) {
    reply = `💼 **دليل الرواتب المهنية الاسترشادي:**\nيمكنك فتح تبويب **«دليل الرواتب»** في البوابة لاستعراض المتوسط والوسيط والنطاق التقريبي للأجور حسب الشعبة وسنوات الخبرة والمحافظة، مع الإفصاح الكامل عن حجم العينة والمنهجية.`;
  } else if (/شكو|مقترح|استفسار|تواصل/.test(q)) {
    reply = `📩 **التواصل والشكاوى والمقترحات:**\nيمكنك تسجيل شكوى أو مقترح أو استفسار رسمي برقم تتبع فوري من تبويب **«الشكاوى والتواصل»** في الموقع أو تطبيق الهاتف.`;
  } else if (/وظيف|تدريب|عمل|منح/.test(q)) {
    const jobs = activeContent.filter((c) => c.type === 'job').slice(0, 3);
    reply = jobs.length
      ? `💼 **أحدث فرص العمل والتدريب المتاحة:**\n${jobs.map((j) => `• **${j.title}** (${j.governorate}) — كود: \`${j.code}\``).join('\n')}`
      : 'لا توجد وظائف سارية مطابقة حالياً.';
  } else if (/فعال|ندوة|دورة|لجان/.test(q)) {
    const list = events.slice(0, 3).map((e) => `• **${e.title}** (${e.date} - ${e.center}) — كود: \`${e.code}\``);
    reply = list.length
      ? `📅 **أقرب الفعاليات المتاحة مجاناً:**\n${list.join('\n')}`
      : 'لا توجد فعاليات مسجلة حالياً في النطاق المختار.';
  } else if (/أسرة|بطاقة|qr|زوج|ابن/.test(q)) {
    reply = `🪪 **بطاقات الهوية الرقمية الموقعة (QR):**\nادخل إلى قسم **الهوية والأسرة (QR)** لإضافة الزوج/الزوجة أو الأبناء أو الوالدين وإرفاق مستند القرابة لإصدار رمز QR موقع رقمياً للتحقق الفوري.`;
  } else if (/كود|مكتبة|هندسي|تعليم/.test(q)) {
    reply = `📚 **المكتبة الرقمية والمنصة التعليمية:**\nتصفح الأدلة الهندسية المصنفة مع مراعاة حقوق النشر من **المكتبة الرقمية**، أو استخدم **المعلم الذكي ومولّد الأسئلة** في **المنصة التعليمية للأبناء**.`;
  } else if (matchedVendors.length > 0) {
    const lines = matchedVendors.slice(0, 4).map((v) => {
      const maxD = Math.max(0, ...v.discounts.map((d) => d.discountPercent));
      const br = v.branches.find((b) => b.center === center) || v.branches[0];
      return `• **${v.name}** (${v.category}) — خصم حتى **${maxD}%** | 📍 ${br ? `${br.center}: ${br.address}` : governorate} | كود: \`${v.code}\``;
    });
    reply = `🏥 **الموردون المعتمدون في ${governorate} (${center}):**\n${lines.join('\n')}\n\n💡 أبرز بطاقة **QR** الموقعة عند الزيارة للاستفادة الفورية بدون أي رسوم.`;
  } else {
    reply = `مرحباً بك في المساعد الذكي لنقابة المهندسين بالبحيرة (${governorate} - ${center})! 👷‍♂️\nيمكنني إرشادك حول: **الخصومات الطبية والتجارية**، **دليل الرواتب الاسترشادي**، **الوظائف والتدريب**، **المعلم الذكي للأبناء**، **المكتبة الهندسية**، أو **تقديم الشكاوى والمقترحات**.`;
  }

  return {
    reply,
    source: 'local_smart',
    piiRedactedCount: totalRedacted,
    requiresHumanReview: false,
    disclaimer: AI_DISCLAIMER,
  };
}
