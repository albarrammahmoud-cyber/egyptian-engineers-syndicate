import React, { useMemo, useState } from 'react';
import {
  LayoutGrid,
  MapPin,
  Search,
  Percent,
  Phone,
  MessageCircle,
  Copy,
  ArrowUpRight,
  UserCheck,
  Building2,
  Calendar,
  Scale,
  FileText,
  Printer,
  X,
} from 'lucide-react';
import { useSyndicate } from '../../context/SyndicateContext';
import { GOVERNORATES } from '../../data/governorates';
import { SERVICE_MATRIX } from '../../data/serviceMatrix';
import type { Vendor } from '../../types';

export const VendorMatrixInquiry: React.FC = () => {
  const { vendors, selectedGov, updateVendorStatus, showToast } = useSyndicate();

  const [queryGov, setQueryGov] = useState<string>(selectedGov || 'البحيرة');
  const [queryCenter, setQueryCenter] = useState<string>('الكل');
  const [selectedService, setSelectedService] = useState<string>('الكل');
  const [scopeFilter, setScopeFilter] = useState<'interest_only' | 'all'>('interest_only');
  const [searchText, setSearchText] = useState<string>('');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [mouVendor, setMouVendor] = useState<Vendor | null>(null);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) {
        showToast('يمكنك مقارنة حتى 3 موردين في نفس الوقت');
        return prev;
      }
      return [...prev, id];
    });
  };

  const comparedVendors = useMemo(
    () => vendors.filter((v) => compareIds.includes(v.id)),
    [vendors, compareIds]
  );

  const availableCenters = useMemo(() => {
    return GOVERNORATES.find((g) => g.name === queryGov)?.centers || [];
  }, [queryGov]);

  // الموردون داخل المحافظة والمركز ونطاق التسجيل (قبل فلترة مصفوفة الخدمة لحساب عدادات المصفوفة بدقة)
  const geoScopedVendors = useMemo(() => {
    return vendors.filter((v) => {
      const subType = v.submissionType || 'full_contract';
      if (scopeFilter === 'interest_only' && subType !== 'interest_only') return false;

      if (queryGov !== 'الكل') {
        const hasBranchInGov = v.branches.some(
          (b) => b.governorate === queryGov && (queryCenter === 'الكل' || b.center === queryCenter)
        );
        if (!hasBranchInGov) return false;
      }

      if (searchText.trim()) {
        const q = searchText.trim().toLowerCase();
        const hay = `${v.name} ${v.category} ${v.description} ${v.contactPerson || ''} ${v.proposalNote || ''} ${v.discounts
          .map((d) => d.serviceName)
          .join(' ')} ${v.branches.map((b) => `${b.center} ${b.address}`).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [vendors, scopeFilter, queryGov, queryCenter, searchText]);

  // حساب عدد المنشآت لكل خدمة في المصفوفة داخل المحافظة المحددة
  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const v of geoScopedVendors) {
      map[v.category] = (map[v.category] || 0) + 1;
    }
    return map;
  }, [geoScopedVendors]);

  const finalResults = useMemo(() => {
    if (selectedService === 'الكل') return geoScopedVendors;
    return geoScopedVendors.filter((v) => v.category === selectedService);
  }, [geoScopedVendors, selectedService]);

  const copyOfferSummary = (v: Vendor) => {
    const maxD = Math.max(0, ...v.discounts.map((d) => d.discountPercent));
    const summary = [
      `📋 *بطاقة استعلام عرض مورد — نقابة المهندسين*`,
      `• *المنشأة:* ${v.name} (${v.category})`,
      `• *الحالة:* ${v.submissionType === 'interest_only' ? 'عرض مبدئي مسجل بدون تعاقد فعلي' : `مسار تعاقدي (${v.status})`}`,
      `• *الكود المرجعي:* ${v.code} | *أعلى خصم مقترح:* ${maxD}%`,
      `• *مسؤول التواصل:* ${v.contactPerson || 'غير محدد'} — هاتف: ${v.contactPhone}`,
      `• *الفروع:* ${v.branches.map((b) => `${b.governorate} (${b.center}: ${b.address})`).join(' | ')}`,
      `• *الخصومات المقترحة:* ${v.discounts.map((d) => `${d.serviceName}: ${d.discountPercent}% (${d.terms})`).join(' | ')}`,
      v.proposalNote ? `• *ملاحظات العرض:* ${v.proposalNote}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    navigator.clipboard?.writeText(summary);
    showToast(`تم نسخ بطاقة عرض "${v.name}" لعرضها على اللجنة المختصة.`);
  };

  const buildNegotiationWhatsApp = (v: Vendor) => {
    const rawPhone = (v.whatsappNumber || v.contactPhone || '').replace(/[^\d]/g, '');
    const intlPhone = rawPhone.startsWith('20') ? rawPhone : rawPhone.startsWith('0') ? `2${rawPhone}` : `20${rawPhone}`;
    const msg = `السلام عليكم، نتواصل معكم من لجنة التعاقدات والرعاية الصحية بنقابة المهندسين بخصوص العرض المبدئي المسجل من منشأتكم (${v.name} — كود ${v.code}) للتنسيق واستكمال إجراءات التعاقد الرسمي.`;
    return `https://wa.me/${intlPhone}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <div className="space-y-6">
      {/* Header & Geo/Scope Filters */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <LayoutGrid className="w-5 h-5 text-emerald-700" />
              <span>بنك الاستعلام عن عروض الموردين المسجلة بالمحافظة (مصفوفة الخدمات)</span>
            </h3>
            <p className="text-xs text-slate-600 mt-1">
              استعلم عن أي منشأة سبق أن أودعت بياناتها وفروعها وخصوماتها المقترحة في قاعدة البيانات (بدون تعاقد فعلي) من خلال اختيار الخدمة والمحافظة والمركز.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 bg-amber-100 text-amber-900 text-xs font-extrabold px-3.5 py-1.5 rounded-full shrink-0">
            <span>نتائج الاستعلام المطابقة:</span>
            <strong>{finalResults.length}</strong>
          </span>
        </div>

        {/* Filter Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">المحافظة</label>
            <select
              value={queryGov}
              onChange={(e) => {
                setQueryGov(e.target.value);
                setQueryCenter('الكل');
              }}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs font-bold bg-slate-50"
            >
              <option value="الكل">جميع محافظات الجمهورية (27)</option>
              {GOVERNORATES.map((g) => (
                <option key={g.id} value={g.name}>
                  محافظة {g.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">المركز / المدينة</label>
            <select
              value={queryCenter}
              onChange={(e) => setQueryCenter(e.target.value)}
              disabled={queryGov === 'الكل'}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs font-bold bg-slate-50 disabled:opacity-50"
            >
              <option value="الكل">كل مراكز ومدن المحافظة</option>
              {availableCenters.map((c) => (
                <option key={c} value={c}>
                  مركز/مدينة {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">نوع السجل في قاعدة البيانات</label>
            <select
              value={scopeFilter}
              onChange={(e) => setScopeFilter(e.target.value as 'interest_only' | 'all')}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs font-bold bg-slate-50"
            >
              <option value="interest_only">عروض الموردين بدون تعاقد فعلي فقط</option>
              <option value="all">كل الموردين بالمحافظة (عروض مبدئية + متعاقدين)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">بحث نصي إضافي</label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="اسم المنشأة أو الفحص أو المركز..."
                className="w-full pr-9 pl-3 py-2.5 rounded-xl border border-slate-300 text-xs bg-slate-50"
              />
            </div>
          </div>
        </div>

        {/* Interactive Service Matrix Grid */}
        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          <div className="text-xs font-extrabold text-slate-800">
            مصفوفة الخدمات للاستعلام الفوري (اضغط لاختيار التخصص الخدمي):
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
            <button
              type="button"
              onClick={() => setSelectedService('الكل')}
              className={`p-2.5 rounded-xl border text-right transition cursor-pointer flex flex-col justify-between gap-1 ${
                selectedService === 'الكل'
                  ? 'bg-[#0B1F3A] text-white border-emerald-500 shadow-sm'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-base">📋</span>
                <span
                  className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${
                    selectedService === 'الكل' ? 'bg-amber-400 text-slate-950' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {geoScopedVendors.length}
                </span>
              </div>
              <div className="text-[11px] font-extrabold">كل الخدمات</div>
            </button>

            {SERVICE_MATRIX.map((srv) => {
              const count = categoryCounts[srv.label] || 0;
              const active = selectedService === srv.label;
              return (
                <button
                  key={srv.id}
                  type="button"
                  onClick={() => setSelectedService(srv.label)}
                  className={`p-2.5 rounded-xl border text-right transition cursor-pointer flex flex-col justify-between gap-1 ${
                    active
                      ? 'bg-emerald-700 text-white border-emerald-500 shadow-sm'
                      : count > 0
                      ? 'bg-white text-slate-800 border-emerald-300 hover:border-emerald-500'
                      : 'bg-slate-50/70 text-slate-500 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-base">{srv.emoji}</span>
                    <span
                      className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${
                        active
                          ? 'bg-white text-emerald-900'
                          : count > 0
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200/70 text-slate-500'
                      }`}
                    >
                      {count}
                    </span>
                  </div>
                  <div className="text-[11px] font-extrabold truncate" title={srv.label}>
                    {srv.shortLabel}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Results Cards */}
      {finalResults.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 border border-slate-200 text-center space-y-2">
          <Building2 className="w-10 h-10 text-slate-400 mx-auto" />
          <div className="text-sm font-extrabold text-slate-800">
            لا توجد منشآت مسجلة تحت تصنيف «{selectedService}» في النطاق الجغرافي المحدد حالياً.
          </div>
          <p className="text-xs text-slate-500">
            يمكنك اختيار «كل الخدمات» من المصفوفة أعلاه أو إضافة عرض منشأة جديد من «بوابة المتعاقدين».
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {finalResults.map((v) => {
            const maxDiscount = Math.max(0, ...v.discounts.map((d) => d.discountPercent));
            const isProspective = v.submissionType === 'interest_only';
            const relevantBranches =
              queryGov === 'الكل' ? v.branches : v.branches.filter((b) => b.governorate === queryGov);

            return (
              <div
                key={v.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {/* Card Header */}
                  <div className="p-5 border-b border-slate-100 flex items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${
                            isProspective
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {isProspective ? 'عرض مبدئي (بدون تعاقد فعلي)' : `متعاقد (${v.status})`}
                        </span>
                        <span className="text-[11px] font-bold bg-[#0B1F3A] text-amber-300 px-2.5 py-0.5 rounded-full">
                          {v.category}
                        </span>
                        <span className="text-[11px] font-mono text-slate-400">{v.code}</span>
                      </div>
                      <h4 className="text-base font-extrabold text-slate-900">{v.name}</h4>
                      <p className="text-xs text-slate-600 leading-relaxed">{v.description}</p>
                      <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-slate-500">
                        {v.contactPerson && (
                          <span className="flex items-center gap-1 font-semibold text-slate-700">
                            <UserCheck className="w-3.5 h-3.5 text-emerald-700" />
                            {v.contactPerson}
                          </span>
                        )}
                        <span className="flex items-center gap-1 font-mono">
                          <Phone className="w-3.5 h-3.5 text-emerald-700" />
                          {v.contactPhone}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {v.createdAt}
                        </span>
                      </div>
                    </div>

                    <div className="bg-emerald-700 text-white px-3 py-2 rounded-xl text-center shrink-0 shadow-xs">
                      <div className="text-[10px] text-emerald-100">خصم مقترح</div>
                      <div className="text-lg font-black flex items-center justify-center">
                        {maxDiscount}
                        <Percent className="w-3.5 h-3.5 mr-0.5" />
                      </div>
                    </div>
                  </div>

                  {/* Branches */}
                  <div className="px-5 py-3 bg-slate-50/70 border-b border-slate-100 space-y-1">
                    <div className="text-[11px] font-extrabold text-slate-700 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-emerald-700" />
                      <span>الفروع المسجلة ({relevantBranches.length}):</span>
                    </div>
                    {relevantBranches.map((b) => (
                      <div key={b.id} className="text-xs text-slate-600 flex items-center justify-between gap-2">
                        <span>
                          <strong className="text-slate-800">{b.governorate} — {b.center}:</strong> {b.address}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500 shrink-0">{b.phone}</span>
                      </div>
                    ))}
                  </div>

                  {/* Proposed Discounts Matrix */}
                  <div className="p-5 space-y-3">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-100 text-slate-700">
                            <th className="text-right p-2 rounded-r-lg">الخدمة المقترحة</th>
                            <th className="text-center p-2">الخصم</th>
                            <th className="text-right p-2 rounded-l-lg">الشروط / المزايا</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {v.discounts.map((d) => (
                            <tr key={d.id}>
                              <td className="p-2 font-bold text-slate-800">{d.serviceName}</td>
                              <td className="p-2 text-center font-extrabold text-emerald-700">{d.discountPercent}%</td>
                              <td className="p-2 text-slate-500">{d.terms}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {v.proposalNote && (
                      <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-xs text-amber-950">
                        <strong>ملاحظة المنشأة للنقابة:</strong> {v.proposalNote}
                      </div>
                    )}
                  </div>
                </div>

                {/* Governance Action Footer */}
                <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={buildNegotiationWhatsApp(v)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 bg-[#25D366] hover:bg-[#1ebe5d] text-white px-3 py-1.5 rounded-xl text-xs font-bold transition"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>تواصل لإتمام التعاقد</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => copyOfferSummary(v)}
                      className="inline-flex items-center gap-1.5 bg-[#0B1F3A] text-white px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>نسخ بطاقة العرض</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCompare(v.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer border ${
                        compareIds.includes(v.id)
                          ? 'bg-indigo-700 text-white border-indigo-700'
                          : 'bg-white text-indigo-800 border-indigo-200 hover:bg-indigo-50'
                      }`}
                    >
                      <Scale className="w-3.5 h-3.5" />
                      <span>{compareIds.includes(v.id) ? 'مضاف للمقارنة ✓' : 'أضف للمقارنة'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMouVendor(v)}
                      className="inline-flex items-center gap-1.5 bg-amber-100 hover:bg-amber-200 text-amber-950 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>خطاب دعوة تعاقد PDF</span>
                    </button>
                  </div>

                  {isProspective && (
                    <button
                      type="button"
                      onClick={() =>
                        updateVendorStatus(v.id, 'pending_review', 'تمت الترقية من سجل العروض المبدئية لاستكمال التعاقد')
                      }
                      className="inline-flex items-center gap-1 text-emerald-700 hover:underline text-xs font-extrabold cursor-pointer"
                    >
                      <span>ترقية لمراجعة العقود</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Floating Compare Bar */}
      {comparedVendors.length >= 2 && (
        <div className="fixed bottom-5 left-5 z-40 bg-[#0B1F3A] text-white px-5 py-3 rounded-2xl shadow-2xl border border-amber-400/40 flex items-center gap-3 no-print">
          <Scale className="w-4 h-4 text-amber-300" />
          <span className="text-xs font-bold">تم تحديد {comparedVendors.length} موردين للمقارنة</span>
          <button
            onClick={() => setShowCompareModal(true)}
            className="px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#0B1F3A] text-xs font-black cursor-pointer"
          >
            عرض جدول المقارنة الذكية
          </button>
          <button onClick={() => setCompareIds([])} className="text-slate-300 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Side-by-Side Comparison Modal */}
      {showCompareModal && comparedVendors.length >= 2 && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" dir="rtl">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-6 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-black text-[#0B1F3A] flex items-center gap-2">
                <Scale className="w-5 h-5 text-indigo-700" /> المقارنة الذكية بين عروض الموردين
              </h3>
              <button onClick={() => setShowCompareModal(false)} className="p-1.5 rounded-xl bg-slate-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-700">
                    <th className="p-3 font-black">معيار المقارنة</th>
                    {comparedVendors.map((v) => (
                      <th key={v.id} className="p-3 font-black text-[#0B1F3A]">{v.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="p-3 font-bold text-slate-600">التخصص</td>
                    {comparedVendors.map((v) => <td key={v.id} className="p-3">{v.category}</td>)}
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-slate-600">أعلى نسبة خصم</td>
                    {comparedVendors.map((v) => {
                      const mx = Math.max(0, ...v.discounts.map((d) => d.discountPercent));
                      return <td key={v.id} className="p-3 font-black text-emerald-700 text-base">{mx}%</td>;
                    })}
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-slate-600">عدد الفروع المغطاة</td>
                    {comparedVendors.map((v) => (
                      <td key={v.id} className="p-3 font-bold">{v.branches.length} فرع ({v.branches.map((b) => b.center).join('، ')})</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-slate-600">عدد الخدمات المشمولة بالخصم</td>
                    {comparedVendors.map((v) => <td key={v.id} className="p-3">{v.discounts.length} خدمة</td>)}
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-slate-600">مؤشر الأفضلية التعاقدية (AI Score)</td>
                    {comparedVendors.map((v) => {
                      const mx = Math.max(0, ...v.discounts.map((d) => d.discountPercent));
                      const score = Math.min(99, Math.round(mx * 1.4 + v.branches.length * 12 + v.discounts.length * 6));
                      return (
                        <td key={v.id} className="p-3">
                          <span className="px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-900 font-black">{score} / 100</span>
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-slate-600">إجراء مباشر</td>
                    {comparedVendors.map((v) => (
                      <td key={v.id} className="p-3">
                        <button
                          onClick={() => { setShowCompareModal(false); setMouVendor(v); }}
                          className="px-3 py-1.5 rounded-xl bg-emerald-700 text-white font-bold cursor-pointer"
                        >
                          إصدار خطاب دعوة للتعاقد
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Official MOU Invitation Letter PDF Modal */}
      {mouVendor && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" dir="rtl">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-7 shadow-2xl border-2 border-[#0B1F3A] space-y-4">
            <div className="flex items-start justify-between border-b-2 border-amber-500 pb-3">
              <div>
                <div className="text-xs font-black text-emerald-800">نقابة المهندسين المصرية — نقابة المهندسين الفرعية بالبحيرة</div>
                <h3 className="text-lg font-black text-[#0B1F3A] mt-1">خطاب دعوة رسمية لإتمام التعاقد (MOU Draft)</h3>
                <p className="text-[11px] text-slate-500">رقم مرجعي: BEH-MOU-{mouVendor.code} • التاريخ: {new Date().toISOString().slice(0, 10)}</p>
              </div>
              <button onClick={() => setMouVendor(null)} className="p-1.5 rounded-xl bg-slate-100 cursor-pointer no-print">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs sm:text-sm text-slate-800 space-y-3 leading-relaxed">
              <p>السادة / إدارة <strong>{mouVendor.name}</strong> ({mouVendor.category}) المحترمين،</p>
              <p>تحية طيبة وبعد،،،</p>
              <p>
                تتشرف لجنة التعاقدات والرعاية الصحية بنقابة المهندسين بالبحيرة بإخطاركم بقبول العرض المبدئي المقدم من سيادتكم عبر المنصة الرقمية للنقابة، والذي يشمل تغطية فروعكم في:{' '}
                <strong>{mouVendor.branches.map((b) => `${b.governorate} (${b.center})`).join('، ')}</strong>، بنسبة خصم تصل إلى{' '}
                <strong>{Math.max(0, ...mouVendor.discounts.map((d) => d.discountPercent))}%</strong> لصالح المهندسين وأسرهم.
              </p>
              <p>
                نرجو التكرم بموافاتنا بصورة السجل التجاري والبطاقة الضريبية وتوقيع البروتوكول الرسمي بمقر النقابة بدمنهور أو عبر بوابة المتعاقدين الرقمية لتفعيل ظهور منشأتكم فوراً على التطبيق والموقع الإلكتروني.
              </p>
              <div className="pt-4 flex items-center justify-between text-xs font-bold text-[#0B1F3A]">
                <span>مقرر لجنة الرعاية والتعاقدات</span>
                <span>يعتمد،، نقيب المهندسين بالبحيرة</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 no-print">
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B1F3A] text-white text-xs font-bold cursor-pointer"
              >
                <Printer className="w-4 h-4" /> طباعة / حفظ الخطاب PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
