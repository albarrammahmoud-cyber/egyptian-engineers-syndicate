import React, { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Stethoscope,
  ShoppingBag,
  Search,
  MapPin,
  Percent,
  MessageCircle,
  AlertTriangle,
  PlusCircle,
  QrCode,
  X,
  Phone,
  CheckCircle2,
} from 'lucide-react';
import { useSyndicate } from '../../context/SyndicateContext';
import { Vendor } from '../../types';

export const DiscountsDirectory: React.FC = () => {
  const {
    vendors,
    selectedGov,
    selectedCenter,
    engineer,
    buildWhatsAppLink,
    submitReport,
    suggestVendor,
    showToast,
  } = useSyndicate();

  const [sectorFilter, setSectorFilter] = useState<'all' | 'medical' | 'commercial'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterByCenter, setFilterByCenter] = useState(false);

  // Modals
  const [qrVendor, setQrVendor] = useState<Vendor | null>(null);
  const [reportVendor, setReportVendor] = useState<Vendor | null>(null);
  const [reportText, setReportText] = useState('');
  const [showSuggestModal, setShowSuggestModal] = useState(false);
  const [sugName, setSugName] = useState('');
  const [sugCat, setSugCat] = useState('مراكز أشعة');
  const [sugPhone, setSugPhone] = useState('');

  // Only show LIVE vendors! Pending vendors remain hidden until approved.
  const liveVendors = useMemo(() => {
    return vendors.filter((v) => {
      if (v.status !== 'live') return false;
      if (sectorFilter !== 'all' && v.sector !== sectorFilter) return false;

      const matchesGeo = v.branches.some((b) =>
        filterByCenter ? b.governorate === selectedGov && b.center === selectedCenter : b.governorate === selectedGov
      );
      if (!matchesGeo) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = `${v.name} ${v.category} ${v.description} ${v.discounts.map((d) => d.serviceName).join(' ')} ${v.branches
          .map((b) => `${b.governorate} ${b.center}`)
          .join(' ')}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [vendors, sectorFilter, selectedGov, selectedCenter, filterByCenter, searchQuery]);

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportVendor || !reportText.trim()) return;
    submitReport({
      vendorId: reportVendor.id,
      vendorName: reportVendor.name,
      reporterName: engineer.name,
      syndicateNumber: engineer.syndicateNumber,
      governorate: selectedGov,
      center: selectedCenter,
      details: reportText.trim(),
    });
    setReportText('');
    setReportVendor(null);
  };

  const handleSuggestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sugName.trim()) return;
    suggestVendor({
      name: sugName.trim(),
      category: sugCat,
      governorate: selectedGov,
      center: selectedCenter,
      phone: sugPhone.trim() || 'غير محدد',
      suggestedBy: engineer.name,
    });
    setSugName('');
    setSugPhone('');
    setShowSuggestModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">منظومة الخصومات الفورية والموردين</h2>
            <p className="text-sm text-slate-600 mt-1">
              عرض الموردين المعتمدين في <strong className="text-emerald-700">محافظة {selectedGov}</strong>
              {filterByCenter ? ` — مركز/مدينة ${selectedCenter}` : ' (كافة المراكز والمدن)'}
            </p>
          </div>
          <button
            onClick={() => setShowSuggestModal(true)}
            className="flex items-center gap-2 bg-[#0B1F3A] hover:bg-slate-800 text-white px-4 py-2.5 rounded-xl text-sm font-bold cursor-pointer transition shrink-0"
          >
            <PlusCircle className="w-4 h-4 text-amber-400" />
            <span>اقترح مورداً جديداً</span>
          </button>
        </div>

        {/* Filters Row */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث باسم المستشفى، الأشعة، الصيدلية، الأجهزة..."
              className="w-full pr-10 pl-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <div className="md:col-span-4 flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setSectorFilter('all')}
              className={`flex-1 py-2 rounded-lg text-xs font-bold cursor-pointer transition ${
                sectorFilter === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              الكل
            </button>
            <button
              onClick={() => setSectorFilter('medical')}
              className={`flex-1 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 cursor-pointer transition ${
                sectorFilter === 'medical' ? 'bg-emerald-700 text-white shadow-sm' : 'text-slate-600'
              }`}
            >
              <Stethoscope className="w-3.5 h-3.5" />
              <span>القطاع الطبي</span>
            </button>
            <button
              onClick={() => setSectorFilter('commercial')}
              className={`flex-1 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 cursor-pointer transition ${
                sectorFilter === 'commercial' ? 'bg-amber-600 text-white shadow-sm' : 'text-slate-600'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>القطاع التجاري</span>
            </button>
          </div>

          <div className="md:col-span-3 flex items-center">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer bg-slate-50 border border-slate-200 px-3 py-2.5 rounded-xl w-full">
              <input
                type="checkbox"
                checked={filterByCenter}
                onChange={(e) => setFilterByCenter(e.target.checked)}
                className="accent-emerald-700 w-4 h-4"
              />
              <span>حصر في مركز {selectedCenter} فقط</span>
            </label>
          </div>
        </div>
      </div>

      {/* Vendors List */}
      {liveVendors.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-slate-200">
          <p className="text-slate-600 font-bold">لا توجد جهات متعاقدة مطابقة للبحث في النطاق المحدد حالياً.</p>
          <p className="text-xs text-slate-500 mt-1">يمكنك إلغاء حصر المركز أو اقتراح مورد جديد للتعاقد معه في {selectedCenter}.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {liveVendors.map((vendor) => {
            const maxDiscount = Math.max(...vendor.discounts.map((d) => d.discountPercent));
            const govBranches = vendor.branches.filter((b) => b.governorate === selectedGov);
            return (
              <div
                key={vendor.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between hover:border-emerald-600/40 transition"
              >
                <div>
                  {/* Card Top */}
                  <div className="p-5 border-b border-slate-100 flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            vendor.sector === 'medical'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {vendor.category}
                        </span>
                        <span className="text-[11px] font-mono text-slate-400">{vendor.code}</span>
                      </div>
                      <h3 className="text-lg font-extrabold text-slate-900">{vendor.name}</h3>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">{vendor.description}</p>
                    </div>
                    <div className="bg-emerald-700 text-white px-3 py-2 rounded-xl text-center shrink-0 shadow-sm">
                      <div className="text-[10px] font-medium text-emerald-100">خصم حتى</div>
                      <div className="text-xl font-black flex items-center justify-center">
                        {maxDiscount}
                        <Percent className="w-4 h-4 mr-0.5" />
                      </div>
                    </div>
                  </div>

                  {/* Multi-branch list */}
                  <div className="px-5 py-3 bg-slate-50/70 border-b border-slate-100 space-y-1.5">
                    <div className="text-xs font-bold text-slate-700 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-emerald-700" />
                      <span>الفروع المتاحة ({govBranches.length} في {selectedGov}):</span>
                    </div>
                    {govBranches.map((b) => (
                      <div key={b.id} className="text-xs text-slate-600 flex items-center justify-between gap-2">
                        <span>
                          <strong className="text-slate-800">{b.center}:</strong> {b.address}
                        </span>
                        <span className="font-mono text-slate-500 shrink-0 flex items-center gap-1">
                          <Phone className="w-3 h-3" />
                          {b.phone}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Discount Matrix Table */}
                  <div className="p-5">
                    <h4 className="text-xs font-extrabold text-slate-800 mb-2">مصفوفة الخصومات الفورية والشروط:</h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-100 text-slate-700">
                            <th className="text-right p-2 rounded-r-lg font-bold">الخدمة / المنتج</th>
                            <th className="text-center p-2 font-bold">الخصم</th>
                            <th className="text-right p-2 rounded-l-lg font-bold">الشروط المنظمة</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {vendor.discounts.map((d) => (
                            <tr key={d.id}>
                              <td className="p-2 font-semibold text-slate-800">{d.serviceName}</td>
                              <td className="p-2 text-center">
                                <span className="inline-block bg-emerald-50 text-emerald-700 font-extrabold px-2 py-0.5 rounded-md border border-emerald-200">
                                  {d.discountPercent}%
                                </span>
                              </td>
                              <td className="p-2 text-slate-500">{d.terms}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* Action Footer */}
                <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setQrVendor(vendor);
                        showToast(`تم تفعيل رمز الخصم الفوري لدى ${vendor.name}`);
                      }}
                      className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition"
                    >
                      <QrCode className="w-4 h-4" />
                      <span>تفعيل رمز الخصم</span>
                    </button>
                    <a
                      href={buildWhatsAppLink(vendor.name, vendor.code)}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1.5 bg-[#25D366] hover:bg-[#1ebe5d] text-white px-3.5 py-2 rounded-xl text-xs font-bold transition"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>استفسر عبر واتساب</span>
                    </a>
                  </div>
                  <button
                    onClick={() => setReportVendor(vendor)}
                    className="flex items-center gap-1 text-rose-600 hover:text-rose-700 text-xs font-bold cursor-pointer px-2 py-1 rounded-lg hover:bg-rose-50 transition"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>إبلاغ عن عدم الالتزام بالخصم</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Activate QR Modal */}
      {qrVendor && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 text-center relative">
            <button
              onClick={() => setQrVendor(null)}
              className="absolute left-4 top-4 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full text-xs font-bold">
              <CheckCircle2 className="w-4 h-4" />
              <span>رمز الخصم الفوري مُفعّل</span>
            </div>
            <h3 className="text-lg font-extrabold text-slate-900">{qrVendor.name}</h3>
            <p className="text-xs text-slate-600">
              أبرز هذا الرمز لمسؤول الاستقبال أو الكاشير للتحقق من عضوية {engineer.name} (قيد رقم {engineer.syndicateNumber})
            </p>
            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 inline-flex flex-col items-center">
              <QRCodeSVG value={`${engineer.qrCode}|${qrVendor.code}`} size={160} level="M" />
              <span className="mt-2 font-mono text-xs font-bold text-slate-700">
                {engineer.qrCode} • {qrVendor.code}
              </span>
            </div>
            <p className="text-[11px] text-amber-700 font-semibold">
              منظومة غير مالية: يتم سداد القيمة بعد الخصم مباشرة لدى الجهة المتعاقدة.
            </p>
          </div>
        </div>
      )}

      {/* Non-compliance Report Modal */}
      {reportVendor && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleReportSubmit} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-rose-700 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                <span>إبلاغ عن عدم الالتزام بالخصم</span>
              </h3>
              <button type="button" onClick={() => setReportVendor(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              الجهة: <strong>{reportVendor.name}</strong> ({selectedGov} - {selectedCenter})
            </p>
            <textarea
              required
              rows={3}
              value={reportText}
              onChange={(e) => setReportText(e.target.value)}
              placeholder="اكتب تفاصيل عدم الالتزام بنسبة الخصم أو رفض البطاقة الرقمية..."
              className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-rose-500 focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setReportVendor(null)} className="px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer">
                إلغاء
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer">
                إرسال البلاغ للرقابة النقابية
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Suggest Vendor Modal */}
      {showSuggestModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSuggestSubmit} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">اقترح مورداً جديداً للتعاقد</h3>
              <button type="button" onClick={() => setShowSuggestModal(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">اسم المستشفى / المعمل / الشركة</label>
                <input
                  type="text"
                  required
                  value={sugName}
                  onChange={(e) => setSugName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  placeholder="مثال: مركز الفا للتحاليل - إيتاي البارود"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">التصنيف</label>
                <select
                  value={sugCat}
                  onChange={(e) => setSugCat(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="مراكز أشعة">مراكز أشعة</option>
                  <option value="معامل تحاليل">معامل تحاليل</option>
                  <option value="مستشفيات">مستشفيات</option>
                  <option value="صيدليات">صيدليات</option>
                  <option value="أجهزة كهربائية">أجهزة كهربائية</option>
                  <option value="مواد بناء وتشطيبات">مواد بناء وتشطيبات</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">رقم هاتف التواصل (اختياري)</label>
                <input
                  type="text"
                  value={sugPhone}
                  onChange={(e) => setSugPhone(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowSuggestModal(false)} className="px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer">
                إلغاء
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold cursor-pointer">
                إرسال الترشيح
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
