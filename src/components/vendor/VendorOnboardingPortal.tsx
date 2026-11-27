import React, { useState } from 'react';
import {
  FileSignature,
  Building2,
  Percent,
  FileDown,
  UploadCloud,
  CheckCircle2,
  Plus,
  Trash2,
  Printer,
  Clock,
  ShieldAlert,
} from 'lucide-react';
import { useSyndicate } from '../../context/SyndicateContext';
import { GOVERNORATES } from '../../data/governorates';
import { DiscountItem, Vendor, VendorBranch, VendorSector } from '../../types';

export const VendorOnboardingPortal: React.FC = () => {
  const { addOrUpdateVendor, vendors, showToast, setInterfaceMode } = useSyndicate();

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [vendorId] = useState(() => `v-new-${Date.now()}`);
  const [vendorCode] = useState(() => `VND-EGY-${Math.floor(100 + Math.random() * 899)}`);

  // Step 1: Registration & Branches
  const [name, setName] = useState('مركز الحياة التخصصي للعيون والليزك');
  const [sector, setSector] = useState<VendorSector>('medical');
  const [category, setCategory] = useState('المراكز الطبية المتخصصة');
  const [description, setDescription] = useState('فحوصات العيون الشاملة وتصحيح الإبصار بأحدث التقنيات.');
  const [commercialRegister, setCommercialRegister] = useState('CR-80231-BEH');
  const [taxCard, setTaxCard] = useState('TC-450-112-908');
  const [contactPhone, setContactPhone] = useState('0453390111');

  const [branches, setBranches] = useState<VendorBranch[]>([
    {
      id: 'nb-1',
      governorate: 'البحيرة',
      center: 'دمنهور',
      address: 'شارع الجمهورية، أمام مبنى المحافظة',
      phone: '0453390111',
    },
  ]);

  // New branch form
  const [bGov, setBGov] = useState('البحيرة');
  const [bCenter, setBCenter] = useState('كفر الدوار');
  const [bAddr, setBAddr] = useState('');
  const [bPhone, setBPhone] = useState('');

  // Step 2: Discount Matrix
  const [discounts, setDiscounts] = useState<DiscountItem[]>([
    {
      id: 'nd-1',
      serviceName: 'الكشف الطبي وفحص قاع العين',
      discountPercent: 30,
      terms: 'بإبراز بطاقة QR الرقمية للمهندس أو الأسرة',
    },
    {
      id: 'nd-2',
      serviceName: 'عمليات تصحيح الإبصار والليزك',
      discountPercent: 20,
      terms: 'خصم فوري على السعر المعلن',
    },
  ]);
  const [dService, setDService] = useState('');
  const [dPercent, setDPercent] = useState(15);
  const [dTerms, setDTerms] = useState('بإبراز بطاقة QR الرقمية');

  // Step 4: Signed contract file
  const [signedFileName, setSignedFileName] = useState('عقد_مختوم_وموقع_مركز_الحياة.pdf');

  const currentVendorInStore = vendors.find((v) => v.id === vendorId);

  const addBranch = () => {
    if (!bAddr.trim()) return;
    setBranches((prev) => [
      ...prev,
      {
        id: `nb-${Date.now()}`,
        governorate: bGov,
        center: bCenter,
        address: bAddr.trim(),
        phone: bPhone.trim() || contactPhone,
      },
    ]);
    setBAddr('');
    setBPhone('');
  };

  const addDiscount = () => {
    if (!dService.trim()) return;
    setDiscounts((prev) => [
      ...prev,
      {
        id: `nd-${Date.now()}`,
        serviceName: dService.trim(),
        discountPercent: Number(dPercent),
        terms: dTerms.trim(),
      },
    ]);
    setDService('');
  };

  const buildVendorPayload = (status: Vendor['status']): Vendor => ({
    id: vendorId,
    code: vendorCode,
    name,
    sector,
    category,
    description,
    commercialRegister,
    taxCard,
    contactPhone,
    whatsappNumber: `2${contactPhone}`,
    status,
    signedContractFile: status === 'pending_review' ? signedFileName : undefined,
    branches,
    discounts,
    createdAt: new Date().toISOString().split('T')[0],
  });

  const handleSubmitForReview = () => {
    addOrUpdateVendor(buildVendorPayload('pending_review'));
    setStep(5);
    showToast('تم رفع العقد الموقع والمختوم! المورد الآن "قيد المراجعة النقابية" ومحجوب عن الجمهور لحين الاعتماد.');
  };

  const stepsMeta = [
    { num: 1, title: '1. التسجيل والفروع', statusText: 'مسودة تسجيل (Draft)' },
    { num: 2, title: '2. مصفوفة الخصومات', statusText: 'استكمال البيانات' },
    { num: 3, title: '3. العقد المُعبأ PDF', statusText: 'بانتظار التوقيع والختم' },
    { num: 4, title: '4. الرفع بعد التوقيع', statusText: 'قيد المراجعة النقابية' },
    { num: 5, title: '5. المراجعة والاعتماد', statusText: 'متابعة حالة النشر' },
  ];

  const govCenters = GOVERNORATES.find((g) => g.name === bGov)?.centers || [];

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-l from-[#0B1F3A] to-[#13335E] text-white rounded-2xl p-6 shadow-md no-print">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 bg-amber-500/20 text-amber-300 border border-amber-400/30 px-3 py-1 rounded-full text-xs font-bold mb-2">
              <FileSignature className="w-4 h-4" />
              <span>الواجهة الثالثة: بوابة المتعاقدين والموردين (Vendor Onboarding Lifecycle)</span>
            </div>
            <h2 className="text-2xl font-extrabold">دورة تسجيل واعتماد المتعاقدين في 5 خطوات متسلسلة</h2>
            <p className="text-slate-300 text-xs mt-1">
              لا يظهر أي مورد للجمهور إلا بعد استيفاء التوقيع والختم ومطابقة مسؤول التعاقدات واعتماده رسمياً.
            </p>
          </div>
          <span className="font-mono text-xs bg-white/10 px-3 py-1.5 rounded-xl border border-white/15 shrink-0">
            كود الطلب: {vendorCode}
          </span>
        </div>
      </div>

      {/* 5-Step Progress Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 no-print">
        {stepsMeta.map((s) => {
          const active = step === s.num;
          const passed = step > s.num;
          return (
            <button
              key={s.num}
              onClick={() => setStep(s.num as 1 | 2 | 3 | 4 | 5)}
              className={`p-3 rounded-xl border text-right transition cursor-pointer ${
                active
                  ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm'
                  : passed
                  ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              <div className="text-xs font-extrabold">{s.title}</div>
              <div className={`text-[10px] mt-0.5 ${active ? 'text-emerald-100' : 'text-slate-400'}`}>
                {s.statusText}
              </div>
            </button>
          );
        })}
      </div>

      {/* Step 1: Registration & Branches */}
      {step === 1 && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
          <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-emerald-700" />
            <span>المرحلة 1: بيانات المنشأة والفروع (الحالة: مسودة تسجيل)</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">اسم المستشفى / الشركة / المركز</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">القطاع</label>
              <select
                value={sector}
                onChange={(e) => setSector(e.target.value as VendorSector)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="medical">القطاع الطبي والمستشفيات</option>
                <option value="commercial">القطاع التجاري والخدمات</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">التصنيف الفرعي</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">رقم السجل التجاري</label>
              <input
                type="text"
                value={commercialRegister}
                onChange={(e) => setCommercialRegister(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">رقم البطاقة الضريبية</label>
              <input
                type="text"
                value={taxCard}
                onChange={(e) => setTaxCard(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </div>
          </div>

          {/* Branches */}
          <div className="border-t border-slate-200 pt-4 space-y-3">
            <h4 className="text-sm font-extrabold text-slate-800">فروع المنشأة ({branches.length})</h4>
            <div className="space-y-2">
              {branches.map((b) => (
                <div key={b.id} className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs">
                  <span>
                    <strong>{b.governorate} — {b.center}:</strong> {b.address} ({b.phone})
                  </span>
                  <button
                    onClick={() => setBranches((prev) => prev.filter((x) => x.id !== b.id))}
                    className="text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-2 pt-2">
              <select
                value={bGov}
                onChange={(e) => {
                  const g = e.target.value;
                  setBGov(g);
                  const first = GOVERNORATES.find((x) => x.name === g)?.centers[0] || '';
                  setBCenter(first);
                }}
                className="rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
              >
                {GOVERNORATES.map((g) => (
                  <option key={g.id} value={g.name}>{g.name}</option>
                ))}
              </select>
              <select
                value={bCenter}
                onChange={(e) => setBCenter(e.target.value)}
                className="rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
              >
                {govCenters.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <input
                type="text"
                value={bAddr}
                onChange={(e) => setBAddr(e.target.value)}
                placeholder="العنوان التفصيلي للفرع"
                className="md:col-span-2 rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={addBranch}
                className="bg-[#0B1F3A] text-white rounded-xl px-3 py-2 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة فرع</span>
              </button>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              onClick={() => setStep(2)}
              className="bg-emerald-700 hover:bg-emerald-800 text-white px-6 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
            >
              التالي: مصفوفة الخصومات ←
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Discount Matrix */}
      {step === 2 && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
          <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <Percent className="w-5 h-5 text-emerald-700" />
            <span>المرحلة 2: مصفوفة الخصومات الفورية والشروط (الحالة: استكمال البيانات)</span>
          </h3>

          <div className="space-y-2">
            {discounts.map((d) => (
              <div key={d.id} className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs">
                <div>
                  <strong className="text-slate-900">{d.serviceName}</strong>
                  <span className="mx-2 text-emerald-700 font-black">({d.discountPercent}%)</span>
                  <span className="text-slate-500">— {d.terms}</span>
                </div>
                <button
                  onClick={() => setDiscounts((prev) => prev.filter((x) => x.id !== d.id))}
                  className="text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-2 pt-2">
            <input
              type="text"
              value={dService}
              onChange={(e) => setDService(e.target.value)}
              placeholder="اسم الخدمة أو المنتج"
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="number"
              min={1}
              max={90}
              value={dPercent}
              onChange={(e) => setDPercent(Number(e.target.value))}
              placeholder="نسبة الخصم %"
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={dTerms}
              onChange={(e) => setDTerms(e.target.value)}
              placeholder="الشروط المنظمة"
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
            <button
              type="button"
              onClick={addDiscount}
              className="bg-[#0B1F3A] text-white rounded-xl px-3 py-2 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة بند خصم</span>
            </button>
          </div>

          <div className="flex justify-between pt-2">
            <button onClick={() => setStep(1)} className="text-xs font-bold text-slate-600 cursor-pointer">
              → السابق
            </button>
            <button
              onClick={() => setStep(3)}
              className="bg-emerald-700 hover:bg-emerald-800 text-white px-6 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
            >
              التالي: توليد العقد المُعبأ PDF ←
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Auto-Injected Official Contract */}
      {step === 3 && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 no-print">
            <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <FileDown className="w-5 h-5 text-emerald-700" />
              <span>المرحلة 3: نموذج العقد الرسمي المُعبأ تلقائياً (بانتظار التوقيع والختم)</span>
            </h3>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 bg-[#0B1F3A] text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة / حفظ العقد كـ PDF</span>
            </button>
          </div>

          {/* Printable Contract Template */}
          <div className="border-2 border-slate-800 rounded-xl p-6 sm:p-8 bg-white space-y-4 text-sm leading-relaxed">
            <div className="text-center border-b-2 border-slate-200 pb-4">
              <div className="text-xs font-bold text-emerald-800">جمهورية مصر العربية</div>
              <h4 className="text-xl font-black text-slate-900">نقابة المهندسين المصرية — عقد اتفاق وتقديم خصومات فورية</h4>
              <div className="text-xs font-mono text-slate-500 mt-1">كود التعاقد المرجعي: {vendorCode}</div>
            </div>
            <p>
              أُبرم هذا العقد إلكترونياً بين كل من:
              <br />
              <strong>أولاً:</strong> نقابة المهندسين المصرية (الطرف الأول).
              <br />
              <strong>ثانياً:</strong> السادة / <strong>{name}</strong>، سجل تجاري رقم (<strong>{commercialRegister}</strong>)، بطاقة ضريبية رقم (<strong>{taxCard}</strong>)، هاتف: (<strong>{contactPhone}</strong>) (الطرف الثاني).
            </p>
            <div>
              <strong>البند الأول (النطاق الجغرافي للفروع المشمولة):</strong>
              <ul className="list-disc pr-6 mt-1 text-xs space-y-1">
                {branches.map((b) => (
                  <li key={b.id}>
                    محافظة {b.governorate} — مركز/مدينة {b.center}: {b.address}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <strong>البند الثاني (مصفوفة الخصومات الفورية المعتمدة):</strong>
              <div className="overflow-x-auto mt-2">
                <table className="w-full text-xs border border-slate-300">
                  <thead className="bg-slate-100">
                    <tr>
                      <th className="border border-slate-300 p-2 text-right">الخدمة / المنتج</th>
                      <th className="border border-slate-300 p-2 text-center">نسبة الخصم الفوري</th>
                      <th className="border border-slate-300 p-2 text-right">الشروط</th>
                    </tr>
                  </thead>
                  <tbody>
                    {discounts.map((d) => (
                      <tr key={d.id}>
                        <td className="border border-slate-300 p-2">{d.serviceName}</td>
                        <td className="border border-slate-300 p-2 text-center font-bold">{d.discountPercent}%</td>
                        <td className="border border-slate-300 p-2">{d.terms}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <p className="text-xs text-slate-700">
              <strong>البند الثالث (الالتزام بالمنظومة غير المالية):</strong> يلتزم الطرف الثاني بمنح الخصم الفوري بمجرد إبراز بطاقة الهوية الرقمية (QR) للمهندس أو أحد أفراد أسرته، دون تحصيل أي رسوم إضافية.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8 pt-6 sm:pt-8 text-center text-xs font-bold">
              <div>
                <div>توقيع وختم الطرف الثاني (المتعاقد)</div>
                <div className="mt-8 border-t border-dashed border-slate-400 pt-1">التوقيع والختم الرسمي</div>
              </div>
              <div>
                <div>اعتماد الطرف الأول (نقابة المهندسين)</div>
                <div className="mt-8 border-t border-dashed border-slate-400 pt-1">مسؤول التعاقدات بالنقابة</div>
              </div>
            </div>
          </div>

          <div className="flex justify-between pt-2 no-print">
            <button onClick={() => setStep(2)} className="text-xs font-bold text-slate-600 cursor-pointer">
              → السابق
            </button>
            <button
              onClick={() => setStep(4)}
              className="bg-emerald-700 hover:bg-emerald-800 text-white px-6 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
            >
              التالي: رفع العقد الموقع والمختوم ←
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Upload Signed & Stamped Contract */}
      {step === 4 && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
          <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <UploadCloud className="w-5 h-5 text-emerald-700" />
            <span>المرحلة 4: إعادة رفع العقد بعد التوقيع والختم</span>
          </h3>
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-900 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              بعد الرفع، تتحول حالة المنشأة إلى <strong>«قيد المراجعة النقابية»</strong> وتظل <strong>محجوبة عن الجمهور</strong> حتى يراجعها مسؤول التعاقدات ويعتمدها.
            </span>
          </div>
          <div className="border-2 border-dashed border-slate-300 rounded-2xl p-6 text-center space-y-3">
            <UploadCloud className="w-10 h-10 text-emerald-700 mx-auto" />
            <div className="text-sm font-bold text-slate-800">اختر ملف العقد الموقع والمختوم + المستندات الرسمية (PDF / صورة)</div>
            <input
              type="file"
              onChange={(e) => setSignedFileName(e.target.files?.[0]?.name || 'عقد_مختوم_وموقع.pdf')}
              className="text-xs mx-auto block"
            />
            <div className="text-xs text-emerald-700 font-semibold">الملف المحدد: {signedFileName}</div>
          </div>
          <div className="flex justify-between">
            <button onClick={() => setStep(3)} className="text-xs font-bold text-slate-600 cursor-pointer">
              → السابق
            </button>
            <button
              onClick={handleSubmitForReview}
              className="bg-emerald-700 hover:bg-emerald-800 text-white px-6 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
            >
              إرسال للاعتماد النقابي
            </button>
          </div>
        </div>
      )}

      {/* Step 5: Live Review Status */}
      {step === 5 && (
        <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm text-center space-y-4">
          {currentVendorInStore?.status === 'live' ? (
            <>
              <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
              <h3 className="text-xl font-black text-emerald-800">معتمد ومنشور (Live)!</h3>
              <p className="text-sm text-slate-600 max-w-lg mx-auto">
                تمت مراجعة العقد واعتماد <strong>{currentVendorInStore.name}</strong> بنجاح، وهو ظاهر الآن للأعضاء في كافة المراكز المحددة.
              </p>
            </>
          ) : (
            <>
              <Clock className="w-14 h-14 text-amber-500 mx-auto" />
              <h3 className="text-xl font-black text-slate-900">الطلب قيد المراجعة النقابية (محجوب عن الجمهور)</h3>
              <p className="text-sm text-slate-600 max-w-lg mx-auto">
                تم استلام العقد الموقع ({signedFileName}). يمكنك الانتقال الآن إلى <strong>لوحة الإدارة (مسؤول التعاقدات)</strong> لمحاكاة مطابقة العقد واعتماده لحظياً.
              </p>
              <button
                onClick={() => setInterfaceMode('admin')}
                className="inline-flex items-center gap-2 bg-[#0B1F3A] text-white px-5 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
              >
                <span>الانتقال إلى لوحة مسؤول التعاقدات للاعتماد</span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};
