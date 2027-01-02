import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  Moon,
  Smartphone,
  Compass,
  Mail,
  CheckCircle2,
  Printer,
  MessageCircle,
  Calendar,
  Clock,
  X,
  Loader2,
  Gift,
} from 'lucide-react';
import { getAuthHeaders, useSyndicate } from '../../context/SyndicateContext';

type ServiceKind = 'hall_booking' | 'ramadan_coupons' | 'mobile_bundles' | 'hajj_umrah' | 'telegram';

interface ServiceRequestItem {
  id: string;
  engineerName: string;
  syndicateNumber: string;
  serviceKind: ServiceKind;
  title: string;
  details: Record<string, unknown>;
  amountEgp: number;
  status: 'pending' | 'approved' | 'completed' | 'rejected';
  referenceCode: string;
  adminNote: string;
  createdAt: string;
}

interface Props {
  isAdminView?: boolean;
}

const HALLS = [
  { name: 'القاعة الملكية — نادي المهندسين بدمنهور', capacity: 250, basePrice: 28000, memberPrice: 18500 },
  { name: 'قاعة الياسمين (سبوع وخطوبة) — دمنهور', capacity: 120, basePrice: 14000, memberPrice: 9200 },
  { name: 'قاعة النيل المفتوحة — نادي المهندسين برشيد', capacity: 180, basePrice: 20000, memberPrice: 13000 },
];

const RAMADAN_TIERS = [
  { name: 'بون رمضان الفضي (قيمة شرائية 500 ج.م)', market: 500, price: 350 },
  { name: 'بون رمضان الذهبي (قيمة شرائية 1000 ج.م)', market: 1000, price: 700 },
  { name: 'كرتونة الخير الرمضانية العائلية (22 صنفاً)', market: 480, price: 280 },
];

const MOBILE_PLANS = [
  { operator: 'فودافون بزنس للمهندسين (Vodafone)', plan: 'باقة 12000 فليكس + 40 جيجا', market: 420, price: 195 },
  { operator: 'أورنج نقابة المهندسين (Orange)', plan: 'باقة 10000 وحدة + 35 جيجا', market: 380, price: 185 },
  { operator: 'WE نقابة المهندسين', plan: 'باقة 15000 دقيقة + 50 جيجا', market: 360, price: 175 },
  { operator: 'اتصالات كوربوريت (e&)', plan: 'باقة 9000 وحدة + 30 جيجا', market: 350, price: 165 },
];

const HAJJ_PROGRAMS = [
  { name: 'عمرة رجب وشعبان الاقتصادية (10 أيام — فنادق 4 نجوم)', price: 38500 },
  { name: 'عمرة شهر رمضان المبارك (14 يوماً — قريب من الحرم)', price: 54000 },
  { name: 'قرعة الحج السياحي بنقابة المهندسين (موسم 1448 هـ)', price: 185000 },
];

const TELEGRAM_TEMPLATES: Record<string, string> = {
  'تهنئة بالأفراح والزواج':
    'يتقدم السيد النقيب ومجلس نقابة المهندسين بالبحيرة بأسمى آيات التهاني والتبريكات بمناسبة الزفاف السعيد، سائلين المولى عز وجل أن يبارك لهما وعليهما وأن يجمع بينهما في خير.',
  'تهنئة بالتفوق العلمي':
    'يتقدم مجلس نقابة المهندسين بالبحيرة بخالص التهنئة والفخر بمناسبة التفوق العلمي والنجاح الباهر، متمنين دوام التميز والرفعة في خدمة الوطن ومهنة الهندسة.',
  'مواساة وتعزية في حالة الوفاة':
    'إنا لله وإنا إليه راجعون. يتقدم السيد النقيب ومجلس نقابة المهندسين بالبحيرة بخالص العزاء وصادق المواساة في الفقيد الراحل، سائلين الله أن يتغمده بواسع رحمته ويلهم أهله الصبر والسلوان.',
};

const KIND_LABELS: Record<ServiceKind, string> = {
  hall_booking: 'قاعات الأفراح والسبوع',
  ramadan_coupons: 'بونات رمضان',
  mobile_bundles: 'باقات الموبايل المخفضة',
  hajj_umrah: 'الحج والعمرة',
  telegram: 'برقيات التهنئة والمواساة',
};

export const SyndicateMemberServices: React.FC<Props> = ({ isAdminView = false }) => {
  const { showToast, engineer, selectedCenter } = useSyndicate();
  const [activeTab, setActiveTab] = useState<ServiceKind>('hall_booking');
  const [requests, setRequests] = useState<ServiceRequestItem[]>([]);
  const [submitting, setSubmitting] = useState(false);

  // 1. Hall Booking state
  const [hallIdx, setHallIdx] = useState(0);
  const [eventType, setEventType] = useState('حفل زفاف');
  const [eventDate, setEventDate] = useState('2027-05-10');
  const [guests, setGuests] = useState(180);

  // 2. Ramadan Coupons state
  const [ramIdx, setRamIdx] = useState(1);
  const [ramQty, setRamQty] = useState(2);
  const [pickupCenter, setPickupCenter] = useState(selectedCenter || 'دمنهور');

  // 3. Mobile Bundles state
  const [mobIdx, setMobIdx] = useState(0);
  const [mobNumber, setMobNumber] = useState(engineer.phone || '01012345678');
  const [mobAction, setMobAction] = useState('تحويل خطي الحالي لنظام النقابة');

  // 4. Hajj & Umrah state
  const [hajjIdx, setHajjIdx] = useState(0);
  const [roomType, setRoomType] = useState('غرفة ثلاثية');
  const [companions, setCompanions] = useState(1);
  const [installment, setInstallment] = useState(true);

  // 5. Telegrams state
  const [tgType, setTgType] = useState('تهنئة بالأفراح والزواج');
  const [tgRecipient, setTgRecipient] = useState('');
  const [tgPhone, setTgPhone] = useState('');
  const [tgMessage, setTgMessage] = useState(TELEGRAM_TEMPLATES['تهنئة بالأفراح والزواج']);
  const [previewTelegram, setPreviewTelegram] = useState<ServiceRequestItem | null>(null);

  const loadRequests = async () => {
    try {
      const res = await fetch('/api/member-services', { headers: getAuthHeaders() });
      if (res.ok) setRequests(await res.json());
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const submitRequest = async (payload: { serviceKind: ServiceKind; title: string; amountEgp: number; details: Record<string, unknown> }) => {
    setSubmitting(true);
    try {
      const res = await fetch('/api/member-services', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok) {
        setRequests((prev) => [data, ...prev]);
        showToast(`تم تسجيل الطلب بنجاح — رقم المرجع: ${data.referenceCode} ✓`);
        if (payload.serviceKind === 'telegram') {
          setPreviewTelegram(data);
          setTgRecipient('');
          setTgPhone('');
        }
      } else {
        showToast(data.error || 'يرجى تسجيل الدخول لإتمام الطلب');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const updateAdminStatus = async (id: string, status: 'approved' | 'completed' | 'rejected') => {
    const note = status === 'approved' ? 'تم الاعتماد من اللجنة الاجتماعية' : status === 'completed' ? 'تم التنفيذ والتسليم بنجاح' : 'يرجى استكمال البيانات';
    const res = await fetch(`/api/admin/member-services/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify({ status, adminNote: note }),
    });
    if (res.ok) {
      showToast('تم تحديث حالة الطلب وإرسال إشعار فوري للمهندس ✓');
      await loadRequests();
    } else {
      const err = await res.json().catch(() => ({}));
      showToast(err.error || 'يتطلب صلاحية إدارية');
    }
  };

  const tabs: { id: ServiceKind; label: string; icon: React.ReactNode }[] = [
    { id: 'hall_booking', label: 'قاعات الأفراح والسبوع', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'ramadan_coupons', label: 'بونات رمضان', icon: <Moon className="w-4 h-4" /> },
    { id: 'mobile_bundles', label: 'باقات الموبايل المخفضة', icon: <Smartphone className="w-4 h-4" /> },
    { id: 'hajj_umrah', label: 'الحج والعمرة', icon: <Compass className="w-4 h-4" /> },
    { id: 'telegram', label: 'برقيات التهنئة والمواساة', icon: <Mail className="w-4 h-4" /> },
  ];

  const shareTelegramWhatsApp = (item: ServiceRequestItem) => {
    const d = item.details || {};
    const text = [
      `🏛️ *نقابة المهندسين بالبحيرة — برقية رسمية*`,
      `📌 *النوع:* ${String(d.telegramType || '')}`,
      `👤 *إلى السيد/ة:* ${String(d.recipientName || '')}`,
      `✉️ ${String(d.message || '')}`,
      `🔢 *مرجع البرقية:* ${item.referenceCode}`,
    ].join('\n');
    const raw = String(d.recipientPhone || '').replace(/[^\d]/g, '');
    const phoneParam = raw ? (raw.startsWith('20') ? raw : raw.startsWith('0') ? `2${raw}` : `20${raw}`) : '';
    window.open(`https://wa.me/${phoneParam}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  };

  return (
    <div className="space-y-5">
      {/* Hero Banner */}
      <div className="bg-gradient-to-l from-[#0B1F3A] to-[#046A38] text-white rounded-3xl p-5 sm:p-6 shadow-md">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-amber-400/20 text-amber-200 px-3 py-1 rounded-full border border-amber-300/30 mb-2">
          <Gift className="w-3.5 h-3.5" /> اللجنة الاجتماعية والرفاهية — نقابة المهندسين بالبحيرة
        </span>
        <h2 className="text-xl sm:text-2xl font-black">
          {isAdminView ? 'إدارة واعتماد الخدمات الاجتماعية والبرقيات' : 'مركز الخدمات الاجتماعية والرفاهية للأعضاء وأسرهم'}
        </h2>
        <p className="text-xs sm:text-sm text-emerald-100 mt-1">
          حجز قاعات الأفراح والسبوع • بونات رمضان المدعومة • باقات الموبايل المخفضة • برامج الحج والعمرة • برقيات التهنئة والمواساة الرسمية.
        </p>
      </div>

      {/* 5 Service Tabs (Member View) */}
      {!isAdminView && (
        <>
          <div className="flex flex-wrap gap-2">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-extrabold cursor-pointer transition border ${
                  activeTab === t.id
                    ? 'bg-[#0B1F3A] text-amber-300 border-[#0B1F3A] shadow'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-500'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            ))}
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-4">
            {/* 1. Hall Booking */}
            {activeTab === 'hall_booking' && (
              <div className="space-y-4">
                <h3 className="text-base font-black text-[#0B1F3A]">حجز قاعات الأفراح والسبوع بنادي المهندسين (خصم العضوية 35%)</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {HALLS.map((h, i) => (
                    <button
                      key={h.name}
                      type="button"
                      onClick={() => setHallIdx(i)}
                      className={`text-right p-4 rounded-2xl border cursor-pointer transition ${
                        hallIdx === i ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-500/20' : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="text-xs font-black text-[#0B1F3A]">{h.name}</div>
                      <div className="text-[11px] text-slate-500 mt-1">السعة حتى {h.capacity} فرداً</div>
                      <div className="mt-2 flex items-center gap-2">
                        <span className="text-sm font-black text-emerald-700">{h.memberPrice.toLocaleString()} ج.م</span>
                        <span className="text-[11px] line-through text-slate-400">{h.basePrice.toLocaleString()} ج.م</span>
                      </div>
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">نوع المناسبة</label>
                    <select value={eventType} onChange={(e) => setEventType(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold">
                      <option>حفل زفاف</option>
                      <option>حفل سبوع</option>
                      <option>عقد قران (كتب كتاب)</option>
                      <option>حفل خطوبة</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">التاريخ المقترح</label>
                    <input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">عدد المدعوين التقديري</label>
                    <input type="number" min={30} max={350} value={guests} onChange={(e) => setGuests(Number(e.target.value))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold" />
                  </div>
                </div>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() =>
                    submitRequest({
                      serviceKind: 'hall_booking',
                      title: `حجز ${HALLS[hallIdx].name} (${eventType})`,
                      amountEgp: HALLS[hallIdx].memberPrice,
                      details: { hallName: HALLS[hallIdx].name, eventType, eventDate, guests },
                    })
                  }
                  className="px-6 py-2.5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-black cursor-pointer inline-flex items-center gap-2 disabled:opacity-60"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Calendar className="w-4 h-4" />}
                  <span>تأكيد طلب حجز القاعة ({HALLS[hallIdx].memberPrice.toLocaleString()} ج.م)</span>
                </button>
              </div>
            )}

            {/* 2. Ramadan Coupons */}
            {activeTab === 'ramadan_coupons' && (
              <div className="space-y-4">
                <h3 className="text-base font-black text-[#0B1F3A]">حجز بونات رمضان وكراتين الخير المدعومة للأعضاء (دعم نقابي 30%–40%)</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {RAMADAN_TIERS.map((r, i) => (
                    <button
                      key={r.name}
                      type="button"
                      onClick={() => setRamIdx(i)}
                      className={`text-right p-4 rounded-2xl border cursor-pointer transition ${
                        ramIdx === i ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-500/20' : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="text-xs font-black text-[#0B1F3A]">{r.name}</div>
                      <div className="mt-2 flex items-center gap-2">
                        <span className="text-sm font-black text-emerald-700">{r.price} ج.م</span>
                        <span className="text-[11px] line-through text-slate-400">بدلاً من {r.market} ج.م</span>
                      </div>
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">عدد البونات / الكراتين (الحد الأقصى 5)</label>
                    <input type="number" min={1} max={5} value={ramQty} onChange={(e) => setRamQty(Math.max(1, Math.min(5, Number(e.target.value))))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">نقطة الاستلام المفضلة</label>
                    <select value={pickupCenter} onChange={(e) => setPickupCenter(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold">
                      <option>دمنهور — مقر النقابة الفرعية</option>
                      <option>كفر الدوار — مكتب خدمات المهندسين</option>
                      <option>إيتاي البارود — نقطة التوزيع المعتمدة</option>
                      <option>كوم حمادة — نقطة التوزيع المعتمدة</option>
                      <option>رشيد — نادي المهندسين</option>
                    </select>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() =>
                    submitRequest({
                      serviceKind: 'ramadan_coupons',
                      title: `حجز ${ramQty} × ${RAMADAN_TIERS[ramIdx].name}`,
                      amountEgp: RAMADAN_TIERS[ramIdx].price * ramQty,
                      details: { tier: RAMADAN_TIERS[ramIdx].name, quantity: ramQty, pickupCenter },
                    })
                  }
                  className="px-6 py-2.5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-black cursor-pointer inline-flex items-center gap-2 disabled:opacity-60"
                >
                  <Moon className="w-4 h-4 text-amber-300" />
                  <span>حجز بونات رمضان ({(RAMADAN_TIERS[ramIdx].price * ramQty).toLocaleString()} ج.م)</span>
                </button>
              </div>
            )}

            {/* 3. Discounted Mobile Bundles */}
            {activeTab === 'mobile_bundles' && (
              <div className="space-y-4">
                <h3 className="text-base font-black text-[#0B1F3A]">حجز باقات الموبايل المخفضة للمهندسين (خصم شركات 45% – 55%)</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {MOBILE_PLANS.map((m, i) => (
                    <button
                      key={m.operator}
                      type="button"
                      onClick={() => setMobIdx(i)}
                      className={`text-right p-4 rounded-2xl border cursor-pointer transition ${
                        mobIdx === i ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-500/20' : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="text-xs font-black text-[#0B1F3A]">{m.operator}</div>
                      <div className="text-[11px] font-bold text-slate-600 mt-0.5">{m.plan}</div>
                      <div className="mt-2 flex items-center gap-2">
                        <span className="text-sm font-black text-emerald-700">{m.price} ج.م / شهرياً</span>
                        <span className="text-[11px] line-through text-slate-400">{m.market} ج.م</span>
                      </div>
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">رقم الموبايل المطلوب تفعيله</label>
                    <input type="text" value={mobNumber} onChange={(e) => setMobNumber(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono font-bold" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">نوع الطلب</label>
                    <select value={mobAction} onChange={(e) => setMobAction(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold">
                      <option>تحويل خطي الحالي لنظام النقابة</option>
                      <option>استخراج شريحة جديدة (SIM / eSIM)</option>
                      <option>إضافة خط فرعي لأحد أفراد الأسرة</option>
                    </select>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() =>
                    submitRequest({
                      serviceKind: 'mobile_bundles',
                      title: `اشتراك ${MOBILE_PLANS[mobIdx].operator} — ${MOBILE_PLANS[mobIdx].plan}`,
                      amountEgp: MOBILE_PLANS[mobIdx].price,
                      details: { operator: MOBILE_PLANS[mobIdx].operator, plan: MOBILE_PLANS[mobIdx].plan, mobileNumber: mobNumber, action: mobAction },
                    })
                  }
                  className="px-6 py-2.5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-black cursor-pointer inline-flex items-center gap-2 disabled:opacity-60"
                >
                  <Smartphone className="w-4 h-4" />
                  <span>تقديم طلب تفعيل الباقة ({MOBILE_PLANS[mobIdx].price} ج.م/شهر)</span>
                </button>
              </div>
            )}

            {/* 4. Hajj & Umrah */}
            {activeTab === 'hajj_umrah' && (
              <div className="space-y-4">
                <h3 className="text-base font-black text-[#0B1F3A]">خدمات وبرامج الحج والعمرة لأعضاء النقابة وأسرهم (بالتقسيط الميسر)</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {HAJJ_PROGRAMS.map((h, i) => (
                    <button
                      key={h.name}
                      type="button"
                      onClick={() => setHajjIdx(i)}
                      className={`text-right p-4 rounded-2xl border cursor-pointer transition ${
                        hajjIdx === i ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-500/20' : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="text-xs font-black text-[#0B1F3A]">{h.name}</div>
                      <div className="text-sm font-black text-emerald-700 mt-2">{h.price.toLocaleString()} ج.م / للفرد</div>
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">نوع الغرفة</label>
                    <select value={roomType} onChange={(e) => setRoomType(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold">
                      <option>غرفة ثنائية</option>
                      <option>غرفة ثلاثية</option>
                      <option>غرفة رباعية</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">إجمالي الأفراد (المهندس + المرافقين)</label>
                    <input type="number" min={1} max={6} value={companions} onChange={(e) => setCompanions(Math.max(1, Math.min(6, Number(e.target.value))))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold" />
                  </div>
                  <label className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-bold cursor-pointer mt-4 sm:mt-5">
                    <input type="checkbox" checked={installment} onChange={(e) => setInstallment(e.target.checked)} className="accent-emerald-700" />
                    <span>طلب تقسيط نقابي بدون فوائد (12 شهراً)</span>
                  </label>
                </div>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() =>
                    submitRequest({
                      serviceKind: 'hajj_umrah',
                      title: `تسجيل ${HAJJ_PROGRAMS[hajjIdx].name} (${companions} فرد)`,
                      amountEgp: HAJJ_PROGRAMS[hajjIdx].price * companions,
                      details: { program: HAJJ_PROGRAMS[hajjIdx].name, roomType, companions, installment },
                    })
                  }
                  className="px-6 py-2.5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-black cursor-pointer inline-flex items-center gap-2 disabled:opacity-60"
                >
                  <Compass className="w-4 h-4 text-amber-300" />
                  <span>تسجيل طلب الحج / العمرة ({(HAJJ_PROGRAMS[hajjIdx].price * companions).toLocaleString()} ج.م)</span>
                </button>
              </div>
            )}

            {/* 5. Official Syndicate Telegrams */}
            {activeTab === 'telegram' && (
              <div className="space-y-4">
                <h3 className="text-base font-black text-[#0B1F3A]">إصدار برقيات التهنئة والمواساة الرسمية باسم نقابة المهندسين (مجاناً للأعضاء)</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {Object.keys(TELEGRAM_TEMPLATES).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => {
                        setTgType(k);
                        setTgMessage(TELEGRAM_TEMPLATES[k]);
                      }}
                      className={`p-3 rounded-2xl border text-xs font-black cursor-pointer transition ${
                        tgType === k ? 'bg-[#0B1F3A] text-amber-300 border-[#0B1F3A]' : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {k}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">اسم المُرسَل إليه (المهندس أو الأسرة)</label>
                    <input
                      type="text"
                      value={tgRecipient}
                      onChange={(e) => setTgRecipient(e.target.value)}
                      placeholder="مثال: م. محمد عبد الله وأسرته"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">رقم هاتف / واتساب المُرسَل إليه (اختياري)</label>
                    <input
                      type="text"
                      value={tgPhone}
                      onChange={(e) => setTgPhone(e.target.value)}
                      placeholder="010xxxxxxxx"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono font-bold"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">نص البرقية الرسمية</label>
                  <textarea
                    rows={3}
                    value={tgMessage}
                    onChange={(e) => setTgMessage(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-3 text-xs leading-relaxed"
                  />
                </div>
                <button
                  type="button"
                  disabled={submitting || !tgRecipient.trim()}
                  onClick={() =>
                    submitRequest({
                      serviceKind: 'telegram',
                      title: `برقية ${tgType} — ${tgRecipient.trim()}`,
                      amountEgp: 0,
                      details: { telegramType: tgType, recipientName: tgRecipient.trim(), recipientPhone: tgPhone.trim(), message: tgMessage },
                    })
                  }
                  className="px-6 py-2.5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-black cursor-pointer inline-flex items-center gap-2 disabled:opacity-50"
                >
                  <Mail className="w-4 h-4 text-amber-300" />
                  <span>إصدار البرقية الرسمية وطباعتها / إرسالها عبر واتساب</span>
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {/* Requests History / Admin Review Table */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
        <h3 className="text-sm font-black text-[#0B1F3A] flex items-center gap-2">
          <Clock className="w-4 h-4 text-emerald-700" />
          <span>{isAdminView ? `جميع طلبات الخدمات الاجتماعية والبرقيات (${requests.length})` : `سجل طلباتي وحجوزاتي (${requests.length})`}</span>
        </h3>
        <div className="space-y-2.5">
          {requests.map((r) => (
            <div key={r.id} className="rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-900">
                    {KIND_LABELS[r.serviceKind]}
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">{r.referenceCode}</span>
                  <span
                    className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                      r.status === 'completed' || r.status === 'approved'
                        ? 'bg-emerald-100 text-emerald-800'
                        : r.status === 'rejected'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {r.status === 'approved' ? 'معتمد ✓' : r.status === 'completed' ? 'مكتمل ✓' : r.status === 'rejected' ? 'مرفوض' : 'قيد المراجعة'}
                  </span>
                </div>
                <div className="text-xs sm:text-sm font-extrabold text-[#0B1F3A]">{r.title}</div>
                <div className="text-[11px] text-slate-500">
                  {isAdminView && <strong className="text-slate-700 ml-2">{r.engineerName} (قيد {r.syndicateNumber}) •</strong>}
                  {r.amountEgp > 0 ? `التكلفة المدعومة: ${r.amountEgp.toLocaleString()} ج.م` : 'خدمة مجانية للأعضاء'}
                  {r.adminNote ? ` • ${r.adminNote}` : ''}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {r.serviceKind === 'telegram' && (
                  <>
                    <button
                      type="button"
                      onClick={() => setPreviewTelegram(r)}
                      className="px-3 py-1.5 rounded-xl bg-[#0B1F3A] text-white text-xs font-bold cursor-pointer"
                    >
                      عرض البرقية PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => shareTelegramWhatsApp(r)}
                      className="px-3 py-1.5 rounded-xl bg-[#25D366] text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> واتساب
                    </button>
                  </>
                )}
                {isAdminView && r.status === 'pending' && (
                  <>
                    <button
                      type="button"
                      onClick={() => updateAdminStatus(r.id, 'approved')}
                      className="px-3 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> اعتماد
                    </button>
                    <button
                      type="button"
                      onClick={() => updateAdminStatus(r.id, 'rejected')}
                      className="px-3 py-1.5 rounded-xl bg-rose-100 text-rose-800 text-xs font-bold cursor-pointer"
                    >
                      رفض
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Official Printable Syndicate Telegram Modal */}
      {previewTelegram && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" dir="rtl">
          <div className="bg-white rounded-3xl max-w-xl w-full p-7 shadow-2xl border-4 border-double border-amber-500 space-y-4 relative">
            <button onClick={() => setPreviewTelegram(null)} className="absolute top-4 left-4 p-2 rounded-xl bg-slate-100 cursor-pointer no-print">
              <X className="w-4 h-4" />
            </button>
            <div className="text-center border-b border-amber-200 pb-3 space-y-1">
              <div className="text-xs font-black text-emerald-800">نقابة المهندسين المصرية — نقابة المهندسين الفرعية بالبحيرة</div>
              <h3 className="text-xl font-black text-[#0B1F3A]">
                برقية {String(previewTelegram.details?.telegramType || 'رسمية')}
              </h3>
              <div className="text-[11px] font-mono text-slate-400">رقم المرجع: {previewTelegram.referenceCode}</div>
            </div>

            <div className="text-center space-y-3 py-2">
              <div className="text-base font-black text-emerald-800">
                السيد / السيدة: {String(previewTelegram.details?.recipientName || '')}
              </div>
              <p className="text-sm text-slate-800 leading-loose bg-slate-50 rounded-2xl p-4 border border-slate-200">
                {String(previewTelegram.details?.message || '')}
              </p>
              <div className="text-xs font-bold text-[#0B1F3A] pt-2">
                مع تحيات مجلس نقابة المهندسين بالبحيرة — مقدم الطلب: {previewTelegram.engineerName}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 no-print">
              <button
                type="button"
                onClick={() => shareTelegramWhatsApp(previewTelegram)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#25D366] text-white text-xs font-bold cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" /> إرسال عبر واتساب
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B1F3A] text-white text-xs font-bold cursor-pointer"
              >
                <Printer className="w-4 h-4" /> طباعة / حفظ PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
