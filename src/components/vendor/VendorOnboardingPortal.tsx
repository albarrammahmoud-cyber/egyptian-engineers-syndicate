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
  Sparkles,
  Send,
  Database,
  UserCheck,
  MapPin,
} from 'lucide-react';
import { useSyndicate } from '../../context/SyndicateContext';
import { GOVERNORATES } from '../../data/governorates';
import { SERVICE_MATRIX } from '../../data/serviceMatrix';
import { DiscountItem, Vendor, VendorBranch, VendorSector } from '../../types';

export const VendorOnboardingPortal: React.FC = () => {
  const { addOrUpdateVendor, submitProspectiveVendor, vendors, showToast, setInterfaceMode } = useSyndicate();

  // المساران داخل بوابة الموردين:
  // 1) 'prospective': إضافة بيانات المنشأة والفروع والخصومات المقترحة بدون إتمام تعاقد فعلي
  // 2) 'contract': دورة التعاقد الرسمي الكاملة (5 خطوات شاملة طباعة وتوقيع العقد)
  const [portalTrack, setPortalTrack] = useState<'prospective' | 'contract'>('prospective');

  // ═══════════════════════════════════════════════════════════════════════
  // أولاً: حالة قسم تسجيل عرض مبدئي بدون إتمام التعاقد الفعلي (Prospective Lead)
  // ═══════════════════════════════════════════════════════════════════════
  const [pName, setPName] = useState('');
  const [pCategory, setPCategory] = useState<string>(SERVICE_MATRIX[0].label);
  const [pSector, setPSector] = useState<VendorSector>(SERVICE_MATRIX[0].sector);
  const [pDesc, setPDesc] = useState('');
  const [pContactPerson, setPContactPerson] = useState('');
  const [pPhone, setPPhone] = useState('');
  const [pWhatsapp, setPWhatsapp] = useState('');
  const [pCR, setPCR] = useState('');
  const [pTC, setPTC] = useState('');
  const [pNote, setPNote] = useState('');

  const [pBranches, setPBranches] = useState<VendorBranch[]>([
    {
      id: 'pbr-init-1',
      governorate: 'البحيرة',
      center: 'دمنهور',
      address: 'شارع عبد السلام الشاذلي، البرج الطبي',
      phone: '0453310000',
    },
  ]);
  const [pbGov, setPbGov] = useState('البحيرة');
  const [pbCenter, setPbCenter] = useState('دمنهور');
  const [pbAddr, setPbAddr] = useState('');
  const [pbPhone, setPbPhone] = useState('');

  const [pDiscounts, setPDiscounts] = useState<DiscountItem[]>([
    {
      id: 'pdsc-init-1',
      serviceName: SERVICE_MATRIX[0].sampleServices[0],
      discountPercent: 25,
      terms: 'خصم مقترح لأعضاء نقابة المهندسين وأسرهم',
    },
  ]);
  const [pdService, setPdService] = useState('');
  const [pdPercent, setPdPercent] = useState(20);
  const [pdTerms, setPdTerms] = useState('خصم مقترح لصالح النقابة');
  const [pSubmitting, setPSubmitting] = useState(false);
  const [submittedLead, setSubmittedLead] = useState<Vendor | null>(null);

  const selectProspectiveMatrixCategory = (catLabel: string) => {
    const found = SERVICE_MATRIX.find((m) => m.label === catLabel);
    setPCategory(catLabel);
    if (found) {
      setPSector(found.sector);
      if (pDiscounts.length === 1 && pDiscounts[0].id === 'pdsc-init-1') {
        setPDiscounts([
          {
            id: 'pdsc-init-1',
            serviceName: found.sampleServices[0],
            discountPercent: 25,
            terms: 'خصم مقترح لأعضاء نقابة المهندسين وأسرهم',
          },
        ]);
      }
    }
  };

  const addProspectiveBranch = () => {
    if (!pbAddr.trim()) return;
    setPBranches((prev) => [
      ...prev,
      {
        id: `pbr-${Date.now()}`,
        governorate: pbGov,
        center: pbCenter,
        address: pbAddr.trim(),
        phone: pbPhone.trim() || pPhone || '0450000000',
      },
    ]);
    setPbAddr('');
    setPbPhone('');
  };

  const addProspectiveDiscount = () => {
    if (!pdService.trim()) return;
    setPDiscounts((prev) => [
      ...prev,
      {
        id: `pdsc-${Date.now()}`,
        serviceName: pdService.trim(),
        discountPercent: Number(pdPercent),
        terms: pdTerms.trim() || 'خصم مقترح لصالح النقابة',
      },
    ]);
    setPdService('');
  };

  const handleProspectiveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim() || !pPhone.trim() || pBranches.length === 0 || pDiscounts.length === 0) {
      showToast('يرجى استيفاء اسم المنشأة ورقم الهاتف وفرع واحد وبند خصم مقترح واحد على الأقل.');
      return;
    }
    setPSubmitting(true);
    const res = await submitProspectiveVendor({
      name: pName.trim(),
      sector: pSector,
      category: pCategory,
      description: pDesc.trim() || `${pCategory} — عرض خصومات مقترح لصالح نقابة المهندسين`,
      commercialRegister: pCR.trim() || undefined,
      taxCard: pTC.trim() || undefined,
      contactPerson: pContactPerson.trim() || 'مسؤول التعاقدات بالمنشأة',
      contactPhone: pPhone.trim(),
      whatsappNumber: pWhatsapp.trim() || undefined,
      proposalNote: pNote.trim() || undefined,
      branches: pBranches,
      discounts: pDiscounts,
    });
    setPSubmitting(false);
    if (res.ok && res.vendor) {
      setSubmittedLead(res.vendor);
      setPName('');
      setPDesc('');
      setPNote('');
    }
  };

  // ═══════════════════════════════════════════════════════════════════════
  // ثانياً: حالة دورة التعاقد الرسمي الكاملة (5 خطوات)
  // ═══════════════════════════════════════════════════════════════════════
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [vendorId] = useState(() => `v-new-${Date.now()}`);
  const [vendorCode] = useState(() => `VND-EGY-${Math.floor(100 + Math.random() * 899)}`);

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

  const [bGov, setBGov] = useState('البحيرة');
  const [bCenter, setBCenter] = useState('كفر الدوار');
  const [bAddr, setBAddr] = useState('');
  const [bPhone, setBPhone] = useState('');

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
    submissionType: 'full_contract',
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
  const pbCenters = GOVERNORATES.find((g) => g.name === pbGov)?.centers || [];

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Header & Track Selector */}
      <div className="bg-[#0B1F3A] text-white rounded-2xl p-6 shadow-md space-y-5 no-print">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 bg-amber-500/20 text-amber-300 border border-amber-400/30 px-3 py-1 rounded-full text-xs font-bold mb-2">
              <FileSignature className="w-4 h-4" />
              <span>الواجهة الثالثة: بوابة الموردين ومقدمي الخدمات الطبية والتجارية</span>
            </div>
            <h2 className="text-2xl font-extrabold">إيداع عروض الخصومات المبدئية أو إتمام التعاقد الرسمي</h2>
            <p className="text-slate-300 text-xs mt-1">
              اختر بين تسجيل بيانات منشأتك وعروضك المقترحة في بنك معلومات النقابة بدون تعاقد فوري، أو استكمال دورة التعاقد الرسمي الموثق.
            </p>
          </div>
        </div>

        {/* Two Distinct Portal Tracks */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setPortalTrack('prospective')}
            className={`text-right p-4 rounded-2xl border-2 transition cursor-pointer flex items-start gap-3 ${
              portalTrack === 'prospective'
                ? 'bg-emerald-700 border-amber-400 text-white shadow-lg'
                : 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10'
            }`}
          >
            <div className="p-2.5 rounded-xl bg-white/15 shrink-0">
              <Sparkles className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <div className="text-sm font-extrabold">1. تسجيل بيانات وعروض مقترحة (بدون إتمام التعاقد الفعلي)</div>
              <p className="text-[11px] text-slate-200/90 mt-1 leading-relaxed">
                أضف بيانات المنشأة والفروع ونسب الخصم المقترحة لصالح النقابة؛ تُحفظ مباشرة في قاعدة البيانات المركزية لتستعلم عنها لجان النقابة عند التفاوض.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setPortalTrack('contract')}
            className={`text-right p-4 rounded-2xl border-2 transition cursor-pointer flex items-start gap-3 ${
              portalTrack === 'contract'
                ? 'bg-emerald-700 border-amber-400 text-white shadow-lg'
                : 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10'
            }`}
          >
            <div className="p-2.5 rounded-xl bg-white/15 shrink-0">
              <FileSignature className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <div className="text-sm font-extrabold">2. دورة التعاقد الرسمي الكاملة (5 خطوات وتوقيع العقد)</div>
              <p className="text-[11px] text-slate-200/90 mt-1 leading-relaxed">
                توليد نموذج العقد الرسمي المُعبأ، طباعته وتوقيعه وختمه، ثم إعادة رفعه لاعتماده ونشره للجمهور.
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          المسار الأول: قسم تسجيل بيانات المنشأة والخصومات المقترحة بدون تعاقد فعلي
         ══════════════════════════════════════════════════════════════════════ */}
      {portalTrack === 'prospective' && (
        <div className="space-y-6">
          {submittedLead && (
            <div className="bg-emerald-50 border-2 border-emerald-500 rounded-2xl p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-7 h-7 text-emerald-700 shrink-0" />
                  <div>
                    <h3 className="text-base font-extrabold text-emerald-950">
                      تم حفظ بيانات «{submittedLead.name}» وعروضها المقترحة في قاعدة بيانات المنظومة!
                    </h3>
                    <p className="text-xs text-emerald-800">
                      الكود المرجعي في بنك عروض النقابة: <strong className="font-mono">{submittedLead.code}</strong> • التصنيف: <strong>{submittedLead.category}</strong> (محفوظ بدون تعاقد فعلي ولا يظهر للجمهور العام).
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setInterfaceMode('admin')}
                    className="inline-flex items-center gap-1.5 bg-[#0B1F3A] text-amber-300 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    <Database className="w-4 h-4" />
                    <span>استعلم عنه الآن في لوحة التحكم المركزية</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubmittedLead(null)}
                    className="bg-white border border-emerald-300 text-emerald-900 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    إضافة منشأة أخرى
                  </button>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleProspectiveSubmit} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-6">
            <div className="border-b border-slate-200 pb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <Database className="w-5 h-5 text-emerald-700" />
                  <span>نموذج إيداع بيانات منشأة وعروض خصومات مقترحة لصالح النقابة (بدون إتمام التعاقد)</span>
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  تُحفظ هذه البيانات في سجل العروض المبدئية بقاعدة البيانات ليتمكن مسؤولو النقابة من الاستعلام عنها حسب المحافظة ومصفوفة الخدمات.
                </p>
              </div>
              <span className="text-[11px] font-bold bg-amber-100 text-amber-900 px-3 py-1 rounded-full">
                حفظ استرشادي بدون التزام تعاقدي فوري
              </span>
            </div>

            {/* 1. الاختيار من مصفوفة الخدمات القياسية */}
            <div className="space-y-2.5">
              <label className="block text-xs font-extrabold text-slate-800">
                أولاً: اختر تخصص المنشأة من مصفوفة الخدمات المعتمدة:
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                {SERVICE_MATRIX.map((srv) => {
                  const active = pCategory === srv.label;
                  return (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={() => selectProspectiveMatrixCategory(srv.label)}
                      className={`p-2.5 rounded-xl border text-right transition cursor-pointer flex items-center gap-2 ${
                        active
                          ? 'bg-[#0B1F3A] text-white border-emerald-500 shadow-sm'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <span className="text-lg shrink-0">{srv.emoji}</span>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold truncate">{srv.shortLabel}</div>
                        <div className={`text-[10px] truncate ${active ? 'text-emerald-300' : 'text-slate-400'}`}>
                          {srv.sector === 'medical' ? 'قطاع طبي' : 'تجاري/خدمي'}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. البيانات الأساسية للمنشأة والتواصل */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <h4 className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-emerald-700" />
                <span>ثانياً: بيانات المنشأة ومسؤول التواصل:</span>
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">اسم المستشفى / المركز / المعمل / الشركة *</label>
                  <input
                    type="text"
                    required
                    value={pName}
                    onChange={(e) => setPName(e.target.value)}
                    placeholder={`مثال: ${pCategory} — فرع دمنهور`}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">اسم مسؤول التواصل بالمنشأة *</label>
                  <input
                    type="text"
                    required
                    value={pContactPerson}
                    onChange={(e) => setPContactPerson(e.target.value)}
                    placeholder="مثال: د. طارق محمود — مدير التعاقدات"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">رقم الهاتف للتواصل *</label>
                  <input
                    type="text"
                    required
                    value={pPhone}
                    onChange={(e) => setPPhone(e.target.value)}
                    placeholder="01000000000 أو 0453300000"
                    dir="ltr"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs font-mono bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">رقم واتساب (اختياري)</label>
                  <input
                    type="text"
                    value={pWhatsapp}
                    onChange={(e) => setPWhatsapp(e.target.value)}
                    placeholder="201000000000"
                    dir="ltr"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs font-mono bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">السجل التجاري / الترخيص (اختياري حالياً)</label>
                  <input
                    type="text"
                    value={pCR}
                    onChange={(e) => setPCR(e.target.value)}
                    placeholder="يُستكمل عند إتمام التعاقد الفعلي"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs bg-slate-50"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">نبذة عن التجهيزات والخدمات المقدمة</label>
                  <input
                    type="text"
                    value={pDesc}
                    onChange={(e) => setPDesc(e.target.value)}
                    placeholder="اكتب نبذة مختصرة عن خدمات المنشأة ومواعيد العمل..."
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">رقم البطاقة الضريبية (اختياري حالياً)</label>
                  <input
                    type="text"
                    value={pTC}
                    onChange={(e) => setPTC(e.target.value)}
                    placeholder="اختياري في مرحلة إبداء الرغبة"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs bg-slate-50"
                  />
                </div>
              </div>
            </div>

            {/* 3. الفروع داخل المحافظات والمراكز */}
            <div className="space-y-3 pt-3 border-t border-slate-100">
              <h4 className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-emerald-700" />
                <span>ثالثاً: الفروع وعناوينها الجغرافية ({pBranches.length}):</span>
              </h4>
              <div className="space-y-2">
                {pBranches.map((b) => (
                  <div key={b.id} className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs">
                    <span>
                      <strong>{b.governorate} — {b.center}:</strong> {b.address} ({b.phone})
                    </span>
                    <button
                      type="button"
                      onClick={() => setPBranches((prev) => prev.filter((x) => x.id !== b.id))}
                      className="text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-6 gap-2">
                <select
                  value={pbGov}
                  onChange={(e) => {
                    const g = e.target.value;
                    setPbGov(g);
                    setPbCenter(GOVERNORATES.find((x) => x.name === g)?.centers[0] || '');
                  }}
                  className="rounded-xl border border-slate-300 px-2.5 py-2 text-xs bg-slate-50"
                >
                  {GOVERNORATES.map((g) => (
                    <option key={g.id} value={g.name}>{g.name}</option>
                  ))}
                </select>
                <select
                  value={pbCenter}
                  onChange={(e) => setPbCenter(e.target.value)}
                  className="rounded-xl border border-slate-300 px-2.5 py-2 text-xs bg-slate-50"
                >
                  {pbCenters.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <input
                  type="text"
                  value={pbAddr}
                  onChange={(e) => setPbAddr(e.target.value)}
                  placeholder="العنوان التفصيلي للفرع..."
                  className="md:col-span-2 rounded-xl border border-slate-300 px-3 py-2 text-xs bg-slate-50"
                />
                <input
                  type="text"
                  value={pbPhone}
                  onChange={(e) => setPbPhone(e.target.value)}
                  placeholder="هاتف الفرع"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs bg-slate-50"
                />
                <button
                  type="button"
                  onClick={addProspectiveBranch}
                  className="bg-[#0B1F3A] text-white rounded-xl px-3 py-2 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>إضافة فرع</span>
                </button>
              </div>
            </div>

            {/* 4. مصفوفة الخصومات المقترحة لصالح النقابة */}
            <div className="space-y-3 pt-3 border-t border-slate-100">
              <h4 className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                <Percent className="w-4 h-4 text-emerald-700" />
                <span>رابعاً: الخصومات والمزايا المقترحة لصالح أعضاء نقابة المهندسين وأسرهم ({pDiscounts.length}):</span>
              </h4>
              <div className="space-y-2">
                {pDiscounts.map((d) => (
                  <div key={d.id} className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs">
                    <div>
                      <strong className="text-slate-900">{d.serviceName}</strong>
                      <span className="mx-2 text-emerald-700 font-black">({d.discountPercent}%)</span>
                      <span className="text-slate-500">— {d.terms}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPDiscounts((prev) => prev.filter((x) => x.id !== d.id))}
                      className="text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                <input
                  type="text"
                  value={pdService}
                  onChange={(e) => setPdService(e.target.value)}
                  placeholder="اسم الخدمة / الفحص / المنتج..."
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs bg-slate-50"
                />
                <input
                  type="number"
                  min={1}
                  max={95}
                  value={pdPercent}
                  onChange={(e) => setPdPercent(Number(e.target.value))}
                  placeholder="نسبة الخصم المقترحة %"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs bg-slate-50"
                />
                <input
                  type="text"
                  value={pdTerms}
                  onChange={(e) => setPdTerms(e.target.value)}
                  placeholder="شروط أو مزايا إضافية..."
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs bg-slate-50"
                />
                <button
                  type="button"
                  onClick={addProspectiveDiscount}
                  className="bg-[#0B1F3A] text-white rounded-xl px-3 py-2 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>إضافة خصم مقترح</span>
                </button>
              </div>
            </div>

            {/* 5. ملاحظات إضافية للجنة التعاقدات */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">رسالة أو مزايا إضافية مقترحة للجنة الرعاية الصحية والتعاقدات (اختياري)</label>
              <textarea
                rows={2}
                value={pNote}
                onChange={(e) => setPNote(e.target.value)}
                placeholder="مثال: استعداد لاستقبال وفد المعاينة من النقابة، أو تقديم كشف/سحب منزلي مجاني..."
                className="w-full rounded-xl border border-slate-300 p-3 text-xs bg-slate-50"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
              <span className="text-[11px] text-slate-500">
                * يتم الاحتفاظ بالبيانات في قاعدة بيانات المنظومة للاستعلام الداخلي فقط ولا تُنشر للأعضاء إلا بعد إبرام التعاقد الفعلي.
              </span>
              <button
                type="submit"
                disabled={pSubmitting}
                className="inline-flex items-center gap-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white px-6 py-3 rounded-xl text-sm font-extrabold shadow-md cursor-pointer transition"
              >
                <Send className="w-4 h-4" />
                <span>{pSubmitting ? 'جارٍ الحفظ في قاعدة البيانات...' : 'حفظ بيانات المنشأة والعرض المقترح'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          المسار الثاني: دورة التعاقد الرسمي الكاملة (5 خطوات)
         ══════════════════════════════════════════════════════════════════════ */}
      {portalTrack === 'contract' && (
        <div className="space-y-6">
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

          {step === 1 && (
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-emerald-700" />
                  <span>المرحلة 1: بيانات المنشأة والفروع للتعاقد الرسمي</span>
                </h3>
                <span className="font-mono text-xs text-slate-500">كود العقد: {vendorCode}</span>
              </div>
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
                  <label className="block text-xs font-bold text-slate-700 mb-1">تصنيف الخدمة من المصفوفة</label>
                  <select
                    value={category}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCategory(val);
                      const found = SERVICE_MATRIX.find((m) => m.label === val);
                      if (found) setSector(found.sector);
                    }}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    {SERVICE_MATRIX.map((m) => (
                      <option key={m.id} value={m.label}>
                        {m.emoji} {m.label}
                      </option>
                    ))}
                  </select>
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
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">هاتف التعاقدات</label>
                  <input
                    type="text"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-xs font-bold text-slate-700 mb-1">وصف المنشأة</label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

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

          {step === 2 && (
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
              <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <Percent className="w-5 h-5 text-emerald-700" />
                <span>المرحلة 2: مصفوفة الخصومات الفورية والشروط</span>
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

          {step === 3 && (
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 no-print">
                <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <FileDown className="w-5 h-5 text-emerald-700" />
                  <span>المرحلة 3: نموذج العقد الرسمي المُعبأ تلقائياً</span>
                </h3>
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 bg-[#0B1F3A] text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>طباعة / حفظ العقد كـ PDF</span>
                </button>
              </div>

              <div className="border-2 border-slate-800 rounded-xl p-6 sm:p-8 bg-white space-y-4 text-sm leading-relaxed">
                <div className="text-center border-b-2 border-slate-200 pb-4">
                  <div className="text-xs font-bold text-emerald-800">جمهورية مصر العربية</div>
                  <h4 className="text-xl font-black text-slate-900">نقابة المهندسين بالبحيرة — عقد اتفاق وتقديم خصومات فورية</h4>
                  <div className="text-xs font-mono text-slate-500 mt-1">كود التعاقد المرجعي: {vendorCode}</div>
                </div>
                <p>
                  أُبرم هذا العقد إلكترونياً بين كل من:
                  <br />
                  <strong>أولاً:</strong> نقابة المهندسين بالبحيرة (الطرف الأول).
                  <br />
                  <strong>ثانياً:</strong> السادة / <strong>{name}</strong> ({category})، سجل تجاري رقم (<strong>{commercialRegister}</strong>)، بطاقة ضريبية رقم (<strong>{taxCard}</strong>)، هاتف: (<strong>{contactPhone}</strong>) (الطرف الثاني).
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
                    تم استلام العقد الموقع ({signedFileName}). يمكنك الانتقال إلى <strong>لوحة التحكم المركزية (مسؤول التعاقدات)</strong> لمحاكاة مطابقة العقد واعتماده.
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
      )}
    </div>
  );
};
