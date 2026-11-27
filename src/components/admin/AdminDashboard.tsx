import React, { useMemo, useState } from 'react';
import {
  ShieldCheck,
  Search,
  Copy,
  CheckCircle2,
  XCircle,
  FileCheck,
  AlertTriangle,
  Lock,
  Unlock,
  MessageCircle,
  BarChart3,
  Sparkles,
} from 'lucide-react';
import { useSyndicate } from '../../context/SyndicateContext';
import { AdminRole } from '../../types';
import { PdfReports } from './PdfReports';

interface LookupResult {
  id: string;
  section: string;
  title: string;
  code: string;
  discountOrBenefit: string;
  location: string;
  terms: string;
}

export const AdminDashboard: React.FC = () => {
  const {
    adminRole,
    setAdminRole,
    engineer,
    selectedGov,
    vendors,
    updateVendorStatus,
    events,
    education,
    library,
    jobs,
    tenders,
    social,
    reports,
    resolveReport,
    suggestedVendors,
    showToast,
  } = useSyndicate();

  const [isAuthenticated, setIsAuthenticated] = useState(true);
  const [passwordInput, setPasswordInput] = useState('ENG-ADMIN-2026');
  const [quickQuery, setQuickQuery] = useState('');
  const [activeAdminTab, setActiveAdminTab] = useState<'lookup' | 'contracts' | 'reports' | 'pdf'>('lookup');
  const [aiReportAnalysis, setAiReportAnalysis] = useState<Record<string, string>>({});
  const [aiLoadingId, setAiLoadingId] = useState<string | null>(null);

  const roles: { id: AdminRole; label: string; scope: string }[] = [
    { id: 'super_admin', label: '1. مدير عام المنظومة (Super Admin)', scope: 'إدارة شاملة لكافة المحافظات واللجان والصلاحيات' },
    { id: 'governorate_admin', label: '2. مدير النقابة الفرعية (البحيرة)', scope: 'إدارة محتوى وموردي وأنشطة محافظة البحيرة' },
    { id: 'contract_reviewer', label: '3. مسؤول التعاقدات (Contract Reviewer)', scope: 'مراجعة العقود المرفوعة واعتماد أو رفض الموردين' },
    { id: 'committee_editor', label: '4. مسؤول اللجنة (Committee Editor)', scope: 'إدارة أخبار وفعاليات وحجوزات اللجان' },
    { id: 'support_agent', label: '5. موظف خدمة الأعضاء (Support Agent)', scope: 'لوحة الاستعلام الفوري، نسخ ردود واتساب، والبلاغات' },
    { id: 'vendor', label: '6. المتعاقد / المورد (Vendor)', scope: 'متابعة حالة اعتماد العقد والفروع' },
  ];

  // Unified Instant Quick-Lookup Index across ALL platform sections
  const allIndexedItems: LookupResult[] = useMemo(() => {
    const list: LookupResult[] = [];
    vendors
      .filter((v) => v.status === 'live')
      .forEach((v) => {
        const maxD = Math.max(...v.discounts.map((d) => d.discountPercent));
        list.push({
          id: v.id,
          section: v.sector === 'medical' ? 'القطاع الطبي' : 'القطاع التجاري',
          title: v.name,
          code: v.code,
          discountOrBenefit: `خصم حتى ${maxD}% (${v.discounts.map((d) => `${d.serviceName}: ${d.discountPercent}%`).join(' | ')})`,
          location: v.branches.map((b) => `${b.governorate} - ${b.center}: ${b.address}`).join(' || '),
          terms: v.discounts[0]?.terms || 'بإبراز بطاقة QR الرقمية',
        });
      });

    events.forEach((ev) =>
      list.push({
        id: ev.id,
        section: 'الفعاليات واللجان',
        title: ev.title,
        code: ev.code,
        discountOrBenefit: ev.bookingMethod,
        location: `${ev.governorate} - ${ev.center}: ${ev.location} (${ev.date})`,
        terms: `المقاعد المتاحة: ${ev.seatsTotal - ev.seatsBooked}`,
      })
    );

    education.forEach((ed) =>
      list.push({
        id: ed.id,
        section: 'المنصة التعليمية',
        title: ed.title,
        code: ed.code,
        discountOrBenefit: `مجاني لأبناء المهندسين — ${ed.stage}`,
        location: 'متاح إلكترونياً عبر البوابة',
        terms: ed.description,
      })
    );

    library.forEach((lib) =>
      list.push({
        id: lib.id,
        section: 'المكتبة الرقمية',
        title: lib.title,
        code: lib.code,
        discountOrBenefit: lib.type,
        location: lib.governorate,
        terms: lib.description,
      })
    );

    jobs.forEach((j) =>
      list.push({
        id: j.id,
        section: 'التوظيف والمنح',
        title: j.title,
        code: j.code,
        discountOrBenefit: `${j.kind} — ${j.organization}`,
        location: `${j.governorate} - ${j.center}`,
        terms: `آخر موعد: ${j.deadline} | ${j.requirements}`,
      })
    );

    tenders.forEach((t) =>
      list.push({
        id: t.id,
        section: 'المناقصات B2B',
        title: t.title,
        code: t.code,
        discountOrBenefit: t.kind,
        location: `${t.governorate} - ${t.center}`,
        terms: `التخصص: ${t.specialization} | الإغلاق: ${t.deadline}`,
      })
    );

    social.forEach((s) =>
      list.push({
        id: s.id,
        section: 'الرحلات والتطوع',
        title: s.title,
        code: s.code,
        discountOrBenefit: s.discountOrBenefit,
        location: `${s.governorate} (${s.date})`,
        terms: s.details,
      })
    );

    return list;
  }, [vendors, events, education, library, jobs, tenders, social]);

  const lookupResults = useMemo(() => {
    const q = quickQuery.trim().toLowerCase();
    if (!q) return allIndexedItems.slice(0, 8);
    const tokens = q.split(/\s+/);
    return allIndexedItems.filter((item) => {
      const hay = `${item.section} ${item.title} ${item.code} ${item.discountOrBenefit} ${item.location} ${item.terms}`.toLowerCase();
      return tokens.every((tk) => hay.includes(tk));
    });
  }, [quickQuery, allIndexedItems]);

  const copyWhatsAppReply = (item: LookupResult) => {
    const formatted = `*نقابة المهندسين المصرية — خدمة الأعضاء*
*الجهة / الخدمة:* ${item.title}
*القسم:* ${item.section} (كود: ${item.code})
*الميزة / الخصم:* ${item.discountOrBenefit}
*العنوان / النطاق:* ${item.location}
*الشروط:* ${item.terms}
*لإبراز بطاقة QR أو الاستعلام:* https://engineers-syndicate.eg`;

    navigator.clipboard?.writeText(formatted);
    showToast(`تم نسخ الرد الجاهز للواتساب لـ "${item.title}" — جاهز للّصق الفوري!`);
  };

  const generateSmartWhatsAppReply = async (item: LookupResult) => {
    setAiLoadingId(`reply-${item.id}`);
    try {
      const res = await fetch('/api/ai/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'admin_reply',
          prompt: `صغ رد واتساب للعضو عن ${item.title}`,
          governorate: selectedGov,
          contextData: item,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        navigator.clipboard?.writeText(data.reply);
        showToast(`✨ تم توليد ونسخ الرد الذكي لـ "${item.title}" بنجاح!`);
      } else {
        copyWhatsAppReply(item);
      }
    } catch {
      copyWhatsAppReply(item);
    } finally {
      setAiLoadingId(null);
    }
  };

  const analyzeReportWithAI = async (rep: { id: string; vendorName: string; details: string; governorate: string; center: string }) => {
    setAiLoadingId(`rep-${rep.id}`);
    try {
      const res = await fetch('/api/ai/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'report_triage',
          prompt: rep.details,
          governorate: rep.governorate,
          center: rep.center,
          contextData: rep,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setAiReportAnalysis((prev) => ({ ...prev, [rep.id]: data.reply }));
      }
    } finally {
      setAiLoadingId(null);
    }
  };

  const pendingVendors = vendors.filter((v) => v.status === 'pending_review');

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto my-12 bg-white rounded-2xl p-6 border border-slate-200 shadow-lg space-y-4 text-center">
        <Lock className="w-10 h-10 text-[#0B1F3A] mx-auto" />
        <h2 className="text-lg font-extrabold text-slate-900">دخول مقيد بصلاحيات الإدارة والموظفين</h2>
        <p className="text-xs text-slate-600">أدخل كلمة المرور الخاصة بموظفي النقابة ومجلس الإدارة</p>
        <input
          type="password"
          value={passwordInput}
          onChange={(e) => setPasswordInput(e.target.value)}
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-center font-mono"
        />
        <button
          onClick={() => setIsAuthenticated(true)}
          className="w-full bg-emerald-700 text-white py-2.5 rounded-xl text-sm font-bold cursor-pointer"
        >
          تسجيل الدخول للوحة التحكم
        </button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-6 space-y-5 sm:space-y-6 overflow-x-hidden">
      {/* Header & RBAC Role Selector */}
      <div className="bg-[#0B1F3A] text-white rounded-2xl p-4 sm:p-6 shadow-md space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-3 py-1 rounded-full text-xs font-bold mb-2">
              <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
              <span>الواجهة الرابعة: لوحة الإدارة وخدمة العملاء (RBAC & Quick-Lookup)</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold">لوحة التحكم الهرمية والاستعلام الفوري عبر واتساب</h2>
          </div>
          <div className="flex items-center gap-2 w-full md:w-auto">
            <select
              value={adminRole}
              onChange={(e) => setAdminRole(e.target.value as AdminRole)}
              className="bg-[#071529] border border-amber-400/50 text-amber-300 text-xs font-bold rounded-xl px-3 py-2 cursor-pointer"
            >
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
            <button
              onClick={() => setIsAuthenticated(false)}
              className="bg-white/10 hover:bg-white/20 p-2 rounded-xl text-xs cursor-pointer"
              title="قفل الجلسة"
            >
              <Unlock className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="text-xs text-slate-300 bg-white/5 px-3 py-2 rounded-xl border border-white/10">
          <strong>صلاحية الدور النشط:</strong> {roles.find((r) => r.id === adminRole)?.scope}
        </div>
      </div>

      {/* Admin Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setActiveAdminTab('lookup')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer flex items-center gap-2 ${
            activeAdminTab === 'lookup' ? 'bg-emerald-700 text-white' : 'bg-white text-slate-700 border border-slate-200'
          }`}
        >
          <Search className="w-4 h-4" />
          <span>لوحة الاستعلام الفوري للواتساب</span>
        </button>
        <button
          onClick={() => setActiveAdminTab('contracts')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer flex items-center gap-2 ${
            activeAdminTab === 'contracts' ? 'bg-emerald-700 text-white' : 'bg-white text-slate-700 border border-slate-200'
          }`}
        >
          <FileCheck className="w-4 h-4" />
          <span>اعتماد العقود والموردين ({pendingVendors.length} قيد المراجعة)</span>
        </button>
        <button
          onClick={() => setActiveAdminTab('reports')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer flex items-center gap-2 ${
            activeAdminTab === 'reports' ? 'bg-emerald-700 text-white' : 'bg-white text-slate-700 border border-slate-200'
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          <span>بلاغات عدم الالتزام والترشيحات ({reports.length})</span>
        </button>
        <button
          onClick={() => setActiveAdminTab('pdf')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer flex items-center gap-2 ${
            activeAdminTab === 'pdf' ? 'bg-emerald-700 text-white' : 'bg-white text-slate-700 border border-slate-200'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>تقارير PDF</span>
        </button>
      </div>

      {/* TAB 1: Quick-Lookup Desk */}
      {activeAdminTab === 'lookup' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
          <div>
            <h3 className="text-lg font-extrabold text-slate-900">محرك البحث اللحظي الشامل لموظفي خدمة العملاء</h3>
            <p className="text-xs text-slate-600 mt-0.5">
              ابحث بكلمة واحدة (مثل: <strong className="text-emerald-700">أشعة دمنهور</strong> أو <strong className="text-emerald-700">رحلة</strong> أو <strong className="text-emerald-700">منحة</strong>) وانسخ الرد المنسق للواتساب بضغطة زر.
            </p>
          </div>

          <div className="relative">
            <Search className="w-5 h-5 text-emerald-700 absolute right-4 top-3.5" />
            <input
              type="text"
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder="اكتب كلمة البحث (مثال: أشعة دمنهور، رحلة، منحة، كود، أسنان)..."
              className="w-full pr-12 pl-4 py-3 rounded-2xl border-2 border-emerald-600/30 focus:border-emerald-700 focus:outline-none text-sm font-semibold bg-slate-50/50"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {lookupResults.map((item) => (
              <div key={`${item.section}-${item.id}`} className="rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-3 bg-slate-50/50">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="bg-[#0B1F3A] text-amber-300 font-bold px-2.5 py-0.5 rounded-full">{item.section}</span>
                    <span className="font-mono text-slate-400">{item.code}</span>
                  </div>
                  <h4 className="text-sm font-extrabold text-slate-900">{item.title}</h4>
                  <p className="text-xs font-bold text-emerald-700">{item.discountOrBenefit}</p>
                  <p className="text-xs text-slate-600">{item.location}</p>
                  <p className="text-[11px] text-slate-500">الشروط: {item.terms}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => copyWhatsAppReply(item)}
                    className="flex-1 inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1ebe5d] text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition"
                  >
                    <Copy className="w-4 h-4" />
                    <MessageCircle className="w-4 h-4" />
                    <span>نسخ الرد الجاهز</span>
                  </button>
                  <button
                    onClick={() => generateSmartWhatsAppReply(item)}
                    disabled={aiLoadingId === `reply-${item.id}`}
                    className="inline-flex items-center justify-center gap-1.5 bg-[#0B1F3A] hover:bg-[#13325b] disabled:opacity-50 text-amber-300 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition"
                    title="صياغة رد مخصص بالذكاء الاصطناعي ونسخه"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{aiLoadingId === `reply-${item.id}` ? 'جارٍ الصياغة...' : 'رد ذكي (AI)'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: Contract Reviewer Queue */}
      {activeAdminTab === 'contracts' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-lg font-extrabold text-slate-900">طلبات اعتماد المتعاقدين والعقود المرفوعة</h3>
          {pendingVendors.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
              لا توجد عقود قيد المراجعة حالياً. يمكنك تسجيل مورد جديد من «بوابة المتعاقدين».
            </div>
          ) : (
            <div className="space-y-4">
              {pendingVendors.map((v) => (
                <div key={v.id} className="rounded-xl border-2 border-amber-300 bg-amber-50/40 p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="bg-amber-200 text-amber-900 text-xs font-bold px-2.5 py-0.5 rounded-full">
                        قيد المراجعة النقابية (محجوب عن الجمهور)
                      </span>
                      <h4 className="text-base font-extrabold text-slate-900 mt-1">{v.name}</h4>
                      <p className="text-xs text-slate-600">
                        السجل التجاري: {v.commercialRegister} • الضريبية: {v.taxCard} • الملف المرفوع: <strong>{v.signedContractFile}</strong>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateVendorStatus(v.id, 'live')}
                        className="inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>اعتماد ونشر فوري (Live)</span>
                      </button>
                      <button
                        onClick={() => updateVendorStatus(v.id, 'needs_revision', 'يرجى استيفاء ختم المنشأة')}
                        className="inline-flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>مطلوب استيفاء</span>
                      </button>
                    </div>
                  </div>
                  <div className="text-xs text-slate-700">
                    <strong>الفروع:</strong> {v.branches.map((b) => `${b.governorate} (${b.center})`).join('، ')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Non-Compliance Reports & Suggestions */}
      {activeAdminTab === 'reports' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
            <h3 className="text-base font-extrabold text-slate-900">بلاغات عدم الالتزام بالخصومات</h3>
            {reports.map((r) => (
              <div key={r.id} className="rounded-xl border border-slate-200 p-4 space-y-2 bg-slate-50/50">
                <div className="flex items-center justify-between text-xs">
                  <strong className="text-slate-900">{r.vendorName}</strong>
                  <span className={`px-2 py-0.5 rounded-full font-bold ${r.status === 'تمت المعالجة' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                    {r.status}
                  </span>
                </div>
                <p className="text-xs text-slate-600">{r.details}</p>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span>المُبلغ: {r.reporterName} (قيد {r.syndicateNumber}) • {r.governorate} - {r.center}</span>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => analyzeReportWithAI(r)}
                      disabled={aiLoadingId === `rep-${r.id}`}
                      className="inline-flex items-center gap-1 text-[#0B1F3A] hover:text-emerald-700 font-bold cursor-pointer disabled:opacity-50"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>{aiLoadingId === `rep-${r.id}` ? 'جارٍ التحليل...' : 'تحليل ذكي (AI)'}</span>
                    </button>
                    {r.status !== 'تمت المعالجة' && (
                      <button onClick={() => resolveReport(r.id)} className="text-emerald-700 font-bold hover:underline cursor-pointer">
                        تحديد كـ تمت المعالجة
                      </button>
                    )}
                  </div>
                </div>
                {aiReportAnalysis[r.id] && (
                  <div className="mt-2 bg-white border border-amber-200 rounded-xl p-3 text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                    {aiReportAnalysis[r.id]}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
            <h3 className="text-base font-extrabold text-slate-900">ترشيحات الأعضاء لموردين جدد ({suggestedVendors.length})</h3>
            {suggestedVendors.length === 0 ? (
              <p className="text-xs text-slate-500">لا توجد ترشيحات جديدة بعد.</p>
            ) : (
              suggestedVendors.map((s) => (
                <div key={s.id} className="rounded-xl border border-slate-200 p-3 text-xs space-y-1">
                  <div className="font-extrabold text-slate-900">{s.name} ({s.category})</div>
                  <div className="text-slate-600">{s.governorate} - {s.center} • هاتف: {s.phone}</div>
                  <div className="text-slate-400">مقترح من: {s.suggestedBy}</div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeAdminTab === 'pdf' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
          <PdfReports
            vendors={vendors}
            reports={reports}
            events={events}
            engineer={engineer}
            selectedGov={selectedGov}
          />
        </div>
      )}
    </div>
  );
};
