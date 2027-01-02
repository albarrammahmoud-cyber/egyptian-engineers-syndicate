import React, { useEffect, useState } from 'react';
import { CreditCard, Smartphone, Building, CheckCircle2, Receipt, ShieldCheck, Loader2 } from 'lucide-react';
import { getAuthHeaders, useSyndicate } from '../../context/SyndicateContext';

interface PaymentRecord {
  id: string;
  serviceType: string;
  title: string;
  amountEgp: number;
  provider: 'fawry' | 'paymob' | 'instapay';
  referenceCode: string;
  status: string;
  createdAt: string;
}

const SERVICES = [
  { id: 'course', category: 'دورات تدريبية', title: 'حجز دورة التحول الرقمي وإدارة المشروعات BIM', amount: 650 },
  { id: 'course', category: 'دورات تدريبية', title: 'حجز دورة الذكاء الاصطناعي وتطبيقاته الهندسية', amount: 550 },
  { id: 'trip', category: 'رحلات نقابية', title: 'حجز رحلة نقابية أسرية (مصيف مرسى مطروح / شرم)', amount: 1200 },
  { id: 'trip', category: 'رحلات نقابية', title: 'حجز رحلة اليوم الواحد للعائلات (الإسكندرية / العلمين)', amount: 450 },
  { id: 'hall_booking', category: 'قاعات الأفراح والسبوع', title: 'حجز القاعة الملكية بنادي المهندسين بدمنهور (خصم 35%)', amount: 18500 },
  { id: 'hall_booking', category: 'قاعات الأفراح والسبوع', title: 'حجز قاعة الياسمين للسبوع والخطوبة — دمنهور', amount: 9200 },
  { id: 'ramadan_coupons', category: 'بونات رمضان', title: 'بون رمضان الذهبي المدعوم (قيمة شرائية 1000 ج.م)', amount: 700 },
  { id: 'ramadan_coupons', category: 'بونات رمضان', title: 'كرتونة الخير الرمضانية العائلية (22 صنفاً)', amount: 280 },
  { id: 'mobile_bundles', category: 'باقات الموبايل', title: 'اشتراك باقة الموبايل المخفضة للمهندسين (خصم 55%)', amount: 195 },
  { id: 'hajj_umrah', category: 'الحج والعمرة', title: 'مقدم حجز / قسط شهري لبرنامج العمرة النقابي', amount: 3250 },
];

export const OnlinePaymentsCenter: React.FC = () => {
  const { showToast } = useSyndicate();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [selectedService, setSelectedService] = useState(SERVICES[0]);
  const [provider, setProvider] = useState<'fawry' | 'paymob' | 'instapay'>('instapay');
  const [processing, setProcessing] = useState(false);
  const [latestReceipt, setLatestReceipt] = useState<PaymentRecord | null>(null);

  useEffect(() => {
    fetch('/api/payments', { headers: getAuthHeaders() })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => Array.isArray(data) && setPayments(data))
      .catch(() => {});
  }, []);

  const handlePay = async () => {
    setProcessing(true);
    try {
      const res = await fetch('/api/payments/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({
          serviceType: selectedService.id,
          title: selectedService.title,
          amountEgp: selectedService.amount,
          provider,
        }),
      });
      if (res.ok) {
        const created: PaymentRecord = await res.json();
        setPayments((prev) => [created, ...prev]);
        setLatestReceipt(created);
        showToast(`تمت عملية السداد بنجاح عبر ${provider.toUpperCase()} — مرجع: ${created.referenceCode}`);
      } else {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || 'يرجى تسجيل الدخول لإتمام السداد');
      }
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-gradient-to-l from-[#0B1F3A] to-emerald-900 text-white rounded-3xl p-5 sm:p-6 shadow-md">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-amber-400/20 text-amber-200 px-3 py-1 rounded-full border border-amber-300/30 mb-2">
          <CreditCard className="w-3.5 h-3.5" /> بوابة الدفع الإلكتروني المؤسسية (Sandbox Ready)
        </span>
        <h2 className="text-xl sm:text-2xl font-black">المدفوعات الإلكترونية (Fawry • Paymob • InstaPay)</h2>
        <p className="text-xs sm:text-sm text-emerald-100 mt-1">
          سداد إلكتروني فوري لحجز <strong>الدورات التدريبية، الرحلات، قاعات الأفراح والسبوع، بونات رمضان، باقات الموبايل المخفضة، وبرامج الحج والعمرة</strong> (البرقيات مجانية، وتُستبعد اشتراكات العضوية والرعاية الصحية).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Checkout Card */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-5 space-y-4">
          <h3 className="text-sm font-black text-[#0B1F3A]">1. اختر الخدمة النقابية</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[340px] overflow-y-auto pl-1">
            {SERVICES.map((s) => (
              <button
                key={s.title}
                onClick={() => setSelectedService(s)}
                className={`text-right p-3.5 rounded-2xl border cursor-pointer transition ${
                  selectedService.title === s.title
                    ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-500/20'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span className="inline-block text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 mb-1">
                  {s.category}
                </span>
                <div className="text-xs font-extrabold text-[#0B1F3A]">{s.title}</div>
                <div className="text-sm font-black text-emerald-700 mt-1">{s.amount.toLocaleString()} ج.م</div>
              </button>
            ))}
          </div>

          <h3 className="text-sm font-black text-[#0B1F3A] pt-2">2. اختر بوابة الدفع المفضلة</h3>
          <div className="grid grid-cols-3 gap-2.5">
            {[
              { id: 'instapay' as const, label: 'InstaPay', sub: 'تحويل فوري', icon: <Smartphone className="w-4 h-4" /> },
              { id: 'fawry' as const, label: 'Fawry فوري', sub: 'كود سداد', icon: <Building className="w-4 h-4" /> },
              { id: 'paymob' as const, label: 'Paymob', sub: 'فيزا / ميزة', icon: <CreditCard className="w-4 h-4" /> },
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => setProvider(p.id)}
                className={`p-3 rounded-2xl border text-center cursor-pointer transition flex flex-col items-center gap-1 ${
                  provider === p.id
                    ? 'bg-[#0B1F3A] text-white border-[#0B1F3A] shadow'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {p.icon}
                <span className="text-xs font-black">{p.label}</span>
                <span className={`text-[10px] ${provider === p.id ? 'text-amber-300' : 'text-slate-400'}`}>{p.sub}</span>
              </button>
            ))}
          </div>

          <button
            onClick={handlePay}
            disabled={processing}
            className="w-full py-3 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-black cursor-pointer transition flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4 text-amber-300" />}
            <span>
              {processing
                ? 'جارٍ تنفيذ العملية وإصدار الإيصال...'
                : `تأكيد السداد (${selectedService.amount.toLocaleString()} ج.م) عبر ${provider.toUpperCase()}`}
            </span>
          </button>

          {latestReceipt && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 space-y-1">
              <div className="text-xs font-black text-emerald-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> إيصال سداد إلكتروني معتمد
              </div>
              <p className="text-xs text-slate-700">الخدمة: <b>{latestReceipt.title}</b></p>
              <p className="text-xs text-slate-700">
                المرجع: <span className="font-mono font-bold">{latestReceipt.referenceCode}</span> • المبلغ: <b>{latestReceipt.amountEgp} ج.م</b>
              </p>
            </div>
          )}
        </div>

        {/* History */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
          <h3 className="text-sm font-black text-[#0B1F3A] flex items-center gap-2">
            <Receipt className="w-4 h-4 text-emerald-700" /> سجل الإيصالات والمدفوعات ({payments.length})
          </h3>
          <div className="space-y-2.5 max-h-[380px] overflow-y-auto">
            {payments.map((p) => (
              <div key={p.id} className="rounded-2xl border border-slate-200 p-3.5 bg-slate-50/50">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-xs font-extrabold text-[#0B1F3A]">{p.title}</div>
                  <span className="text-xs font-black text-emerald-700 shrink-0">{p.amountEgp} ج.م</span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1.5">
                  <span className="font-mono">{p.referenceCode}</span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold uppercase text-[10px]">
                    {p.provider} • مدفوع ✓
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
