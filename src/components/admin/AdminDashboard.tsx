import React, { useEffect, useMemo, useState } from 'react';
import {
  ShieldCheck,
  Search,
  Copy,
  CheckCircle2,
  XCircle,
  FileCheck,
  AlertTriangle,
  MessageCircle,
  BarChart3,
  Sparkles,
  Newspaper,
  Database,
  Download,
  Upload,
  Bell,
  Clock,
  Archive,
  Send,
  LayoutGrid,
  Vote,
  Gift,
} from 'lucide-react';
import { getAuthHeaders, useSyndicate } from '../../context/SyndicateContext';
import { AdminContentItem, AdminRole } from '../../types';
import { PdfReports } from './PdfReports';
import { VendorMatrixInquiry } from './VendorMatrixInquiry';
import { CoverageGapAnalytics } from './CoverageGapAnalytics';
import { RemoteVotingCenter } from '../portal/RemoteVotingCenter';
import { SyndicateMemberServices } from '../portal/SyndicateMemberServices';

interface LookupResult {
  id: string;
  section: string;
  title: string;
  code: string;
  discountOrBenefit: string;
  location: string;
  terms: string;
}

type AdminTab = 'lookup' | 'vendor_matrix' | 'coverage_gaps' | 'elections' | 'member_services' | 'cms' | 'contracts' | 'reports' | 'governance' | 'pdf';

export const AdminDashboard: React.FC = () => {
  const {
    authUser,
    setAuthSession,
    adminRole,
    setAdminRole,
    engineer,
    selectedGov,
    vendors,
    updateVendorStatus,
    committees,
    events,
    education,
    library,
    jobs,
    tenders,
    social,
    reports,
    resolveReport,
    suggestedVendors,
    adminContentItems,
    createContentItem,
    updateContentStatus,
    tickets,
    respondToTicket,
    auditLogs,
    loadAuditLogs,
    refreshAllData,
    showToast,
  } = useSyndicate();

  const [quickQuery, setQuickQuery] = useState('');
  const [activeAdminTab, setActiveAdminTab] = useState<AdminTab>('lookup');
  const [aiReportAnalysis, setAiReportAnalysis] = useState<Record<string, { text: string; redacted: number }>>({});
  const [aiLoadingId, setAiLoadingId] = useState<string | null>(null);

  // حقول إضافة محتوى جديد مع دورة الاعتماد وتاريخ انتهاء الصلاحية
  const [cntType, setCntType] = useState<AdminContentItem['type']>('news');
  const [cntTitle, setCntTitle] = useState('');
  const [cntCategory, setCntCategory] = useState('أخبار النقابة');
  const [cntSummary, setCntSummary] = useState('');
  const [cntCommittee, setCntCommittee] = useState('com-digital');
  const [cntExpires, setCntExpires] = useState('');
  const [cntPrecheck, setCntPrecheck] = useState<AdminContentItem['aiReview'] | null>(null);

  // حقول إرسال إشعار عام
  const [notifTitle, setNotifTitle] = useState('');
  const [notifBody, setNotifBody] = useState('');
  const [notifExpires, setNotifExpires] = useState('');

  // ردود التذاكر
  const [ticketReplies, setTicketReplies] = useState<Record<string, string>>({});

  useEffect(() => {
    if (activeAdminTab === 'governance') {
      loadAuditLogs();
    }
  }, [activeAdminTab, loadAuditLogs]);

  const roles: { id: AdminRole; demoUserId: string; label: string; scope: string }[] = [
    { id: 'super_admin', demoUserId: 'usr-adm-super', label: '1. مدير عام المنظومة (Super Admin)', scope: 'صلاحيات كاملة: المحتوى، الاعتماد، العقود، سجل التدقيق، والنسخ الاحتياطي' },
    { id: 'governorate_admin', demoUserId: 'usr-adm-gov', label: '2. مدير نقابة البحيرة الفرعية', scope: 'إدارة واعتماد محتوى وعروض وإشعارات وتقارير محافظة البحيرة' },
    { id: 'contract_reviewer', demoUserId: 'usr-adm-contract', label: '3. مسؤول التعاقدات (Contract Reviewer)', scope: 'مراجعة واعتماد أو إيقاف عقود الموردين ومعالجة بلاغات الخصم' },
    { id: 'committee_editor', demoUserId: 'usr-adm-com', label: '4. محرر اللجنة العلمية (Committee Editor)', scope: 'إضافة أخبار وفعاليات لجنته فقط (تخضع لدورة الاعتماد قبل النشر)' },
    { id: 'support_agent', demoUserId: 'usr-adm-support', label: '5. موظف خدمة الأعضاء (Support Agent)', scope: 'لوحة الاستعلام الفوري، الرد على الشكاوى والمقترحات، وفرز البلاغات' },
  ];

  const switchAuthenticatedRole = async (newRole: AdminRole) => {
    setAdminRole(newRole);
    const target = roles.find((r) => r.id === newRole);
    if (!target) return;
    try {
      const res = await fetch('/api/auth/demo-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: target.demoUserId }),
      });
      if (res.ok) {
        const data = await res.json();
        setAuthSession(data.user, data.token);
        showToast(`تم التبديل الفعلي لجلسة: ${data.user.name} (صلاحيات RBAC مطبقة في الخادم)`);
      }
    } catch { /* offline */ }
  };

  // فهرس الاستعلام الفوري
  const allIndexedItems: LookupResult[] = useMemo(() => {
    const list: LookupResult[] = [];
    vendors
      .filter((v) => v.status === 'live')
      .forEach((v) => {
        const maxD = Math.max(0, ...v.discounts.map((d) => d.discountPercent));
        list.push({
          id: v.id,
          section: v.sector === 'medical' ? 'القطاع الطبي' : 'القطاع التجاري',
          title: v.name,
          code: v.code,
          discountOrBenefit: `خصم حتى ${maxD}%`,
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
        location: 'متاح إلكترونياً عبر البوابة والتطبيق',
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
        section: 'الوظائف والتدريب',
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
    if (!q) return allIndexedItems.slice(0, 6);
    const tokens = q.split(/\s+/);
    return allIndexedItems.filter((item) => {
      const hay = `${item.section} ${item.title} ${item.code} ${item.discountOrBenefit} ${item.location} ${item.terms}`.toLowerCase();
      return tokens.every((tk) => hay.includes(tk));
    });
  }, [quickQuery, allIndexedItems]);

  const copyWhatsAppReply = (item: LookupResult) => {
    const formatted = `*نقابة المهندسين بالبحيرة — خدمة الأعضاء*
*الجهة / الخدمة:* ${item.title}
*القسم:* ${item.section} (كود: ${item.code})
*الميزة / الخصم:* ${item.discountOrBenefit}
*العنوان / النطاق:* ${item.location}
*الشروط:* ${item.terms}
*(منظومة غير مالية — التحقق عبر بطاقة QR فقط)*`;

    navigator.clipboard?.writeText(formatted);
    showToast(`تم نسخ الرد الجاهز للواتساب لـ "${item.title}"`);
  };

  const generateSmartWhatsAppReply = async (item: LookupResult) => {
    setAiLoadingId(`reply-${item.id}`);
    try {
      const res = await fetch('/api/ai/assist', {
        method: 'POST',
        headers: getAuthHeaders(),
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
        showToast(`✨ تم توليد المسودة بالذكاء الاصطناعي ونسخها — راجعها بشرياً قبل الإرسال!`);
      } else {
        copyWhatsAppReply(item);
      }
    } catch {
      copyWhatsAppReply(item);
    } finally {
      setAiLoadingId(null);
    }
  };

  const analyzeReportWithAI = async (rep: { id: string; vendorName: string; details: string; governorate: string; center: string; reporterName: string; syndicateNumber: string }) => {
    setAiLoadingId(`rep-${rep.id}`);
    try {
      const res = await fetch('/api/ai/assist', {
        method: 'POST',
        headers: getAuthHeaders(),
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
        setAiReportAnalysis((prev) => ({
          ...prev,
          [rep.id]: { text: data.reply, redacted: Number(data.piiRedactedCount || 0) },
        }));
      } else {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || 'تأكد من تسجيل الدخول بحساب إداري');
      }
    } finally {
      setAiLoadingId(null);
    }
  };

  const runAiContentPrecheck = async () => {
    if (!cntTitle.trim()) return;
    setAiLoadingId('content-check');
    try {
      const res = await fetch('/api/ai/assist', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          mode: 'content_review',
          prompt: cntTitle,
          contextData: { title: cntTitle, summary: cntSummary, type: cntType, expiresAt: cntExpires || null },
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setCntPrecheck(data.structured);
      }
    } finally {
      setAiLoadingId(null);
    }
  };

  const handleCreateContent = async (e: React.FormEvent, publishImmediately: boolean) => {
    e.preventDefault();
    if (!cntTitle.trim() || !cntSummary.trim()) return;
    const result = await createContentItem({
      type: cntType,
      title: cntTitle.trim(),
      category: cntCategory.trim(),
      summary: cntSummary.trim(),
      governorate: selectedGov,
      committeeId: cntCommittee || undefined,
      expiresAt: cntExpires || undefined,
      publishImmediately,
    });
    if (result.aiReview) setCntPrecheck(result.aiReview);
    if (result.ok) {
      setCntTitle('');
      setCntSummary('');
      setCntExpires('');
    }
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifTitle.trim() || !notifBody.trim()) return;
    try {
      const res = await fetch('/api/notifications', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          kind: 'info',
          title: notifTitle.trim(),
          body: notifBody.trim(),
          governorate: selectedGov,
          expiresAt: notifExpires || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'لا تملك صلاحية بث الإشعارات');
        return;
      }
      setNotifTitle('');
      setNotifBody('');
      setNotifExpires('');
      showToast('تم بث الإشعار العام لجميع الأعضاء وتوثيقه في سجل التدقيق.');
    } catch {
      showToast('تعذر الاتصال بالخادم');
    }
  };

  const handleExportBackup = async () => {
    try {
      const res = await fetch('/api/admin/backup', { headers: getAuthHeaders() });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'النسخ الاحتياطي متاح للسوبر أدمن فقط');
        return;
      }
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `behira-syndicate-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      loadAuditLogs();
      showToast('تم تصدير النسخة الاحتياطية المشفرة الجاهزة للاستعادة بنجاح.');
    } catch {
      showToast('تعذر تصدير النسخة الاحتياطية');
    }
  };

  const handleRestoreBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await fetch('/api/admin/restore', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(parsed),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'فشلت استعادة النسخة الاحتياطية');
        return;
      }
      await refreshAllData();
      await loadAuditLogs();
      showToast(`تمت استعادة قاعدة البيانات بنجاح (${data.restoredRows} سجلاً داخل Transaction واحدة).`);
    } catch {
      showToast('ملف النسخة الاحتياطية غير صالح');
    } finally {
      e.target.value = '';
    }
  };

  const pendingVendors = vendors.filter((v) => v.status === 'pending_review');
  const prospectiveVendors = vendors.filter((v) => v.submissionType === 'interest_only');
  const liveVendors = vendors.filter((v) => v.status === 'live');
  const pendingContent = adminContentItems.filter((c) => c.status === 'pending_review');
  const expiredContent = adminContentItems.filter((c) => c.isExpired);

  return (
    <div className="w-full max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-6 space-y-5 overflow-x-hidden">
      {/* Header & Server-Enforced RBAC Role Switcher */}
      <div className="bg-[#0B1F3A] text-white rounded-2xl p-4 sm:p-6 shadow-md space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-3 py-1 rounded-full text-xs font-bold mb-2">
              <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
              <span>لوحة التحكم المركزية والحوكمة (RBAC + دورة الاعتماد + سجل التدقيق)</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold">إدارة المنظومة الرقمية لنقابة المهندسين بالبحيرة</h2>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <label className="text-[11px] text-amber-200 font-bold">اختبار صلاحيات الدور (RBAC):</label>
            <select
              value={adminRole}
              onChange={(e) => switchAuthenticatedRole(e.target.value as AdminRole)}
              className="bg-[#071529] border border-amber-400/50 text-amber-300 text-xs font-bold rounded-xl px-3 py-2 cursor-pointer"
            >
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {authUser?.role !== 'admin' && (
          <div className="bg-amber-500/20 border border-amber-400/40 rounded-xl p-3 text-xs text-amber-200 flex flex-wrap items-center justify-between gap-2">
            <span>أنت تتصفح حالياً بحساب ({authUser?.name}). لتنفيذ إجراءات الاعتماد المحمية في الخادم، فعّل جلسة مدير تجريبية:</span>
            <button
              type="button"
              onClick={() => switchAuthenticatedRole('super_admin')}
              className="bg-amber-400 text-slate-950 font-extrabold px-3 py-1.5 rounded-lg cursor-pointer"
            >
              تفعيل جلسة مدير المنظومة للتحكيم
            </button>
          </div>
        )}

        <div className="text-xs text-slate-300 bg-white/5 px-3 py-2 rounded-xl border border-white/10">
          <strong>نطاق الصلاحية الفعلي في الخادم:</strong> {roles.find((r) => r.id === adminRole)?.scope}
        </div>
      </div>

      {/* 6 Comprehensive Admin Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'lookup' as AdminTab, label: 'الاستعلام الفوري', icon: <Search className="w-4 h-4" /> },
          { id: 'vendor_matrix' as AdminTab, label: `عروض الموردين ومصفوفة الخدمات (${prospectiveVendors.length})`, icon: <LayoutGrid className="w-4 h-4" /> },
          { id: 'coverage_gaps' as AdminTab, label: 'خريطة الفجوة الخدمية (GIS)', icon: <Sparkles className="w-4 h-4" /> },
          { id: 'elections' as AdminTab, label: 'إدارة الانتخابات والتصويت', icon: <Vote className="w-4 h-4" /> },
          { id: 'member_services' as AdminTab, label: 'القاعات والرفاهية والبرقيات', icon: <Gift className="w-4 h-4" /> },
          { id: 'cms' as AdminTab, label: `إدارة المحتوى والاعتماد (${pendingContent.length})`, icon: <Newspaper className="w-4 h-4" /> },
          { id: 'contracts' as AdminTab, label: `عقود الموردين (${pendingVendors.length})`, icon: <FileCheck className="w-4 h-4" /> },
          { id: 'reports' as AdminTab, label: `الشكاوى والبلاغات (${tickets.length + reports.length})`, icon: <AlertTriangle className="w-4 h-4" /> },
          { id: 'governance' as AdminTab, label: 'سجل التدقيق والنسخ الاحتياطي', icon: <Database className="w-4 h-4" /> },
          { id: 'pdf' as AdminTab, label: 'التقارير الإحصائية PDF', icon: <BarChart3 className="w-4 h-4" /> },
        ].map((tb) => (
          <button
            key={tb.id}
            onClick={() => setActiveAdminTab(tb.id)}
            className={`px-3.5 py-2.5 rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1.5 transition ${
              activeAdminTab === tb.id
                ? 'bg-emerald-700 text-white shadow-sm'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {tb.icon}
            <span>{tb.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: Quick-Lookup Desk */}
      {activeAdminTab === 'lookup' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
          <div>
            <h3 className="text-lg font-extrabold text-slate-900">محرك الاستعلام اللحظي الشامل لموظفي خدمة الأعضاء</h3>
            <p className="text-xs text-slate-600 mt-0.5">
              ابحث بكلمة واحدة (مثل: <strong className="text-emerald-700">أشعة دمنهور</strong> أو <strong className="text-emerald-700">وظيفة</strong>) وانسخ الرد المنسق أو صغه بالذكاء الاصطناعي مع مراجعة بشرية.
            </p>
          </div>

          <div className="relative">
            <Search className="w-5 h-5 text-emerald-700 absolute right-4 top-3.5" />
            <input
              type="text"
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder="اكتب كلمة البحث (أشعة، مستشفى، رحلة، منحة، كود)..."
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
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{aiLoadingId === `reply-${item.id}` ? 'جارٍ الصياغة...' : 'مسودة ذكية (AI)'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 1.5: Prospective Vendors Bank & Service Matrix Inquiry */}
      {activeAdminTab === 'vendor_matrix' && <VendorMatrixInquiry />}

      {/* TAB 1.6: Predictive Geographic Coverage Gaps Analytics */}
      {activeAdminTab === 'coverage_gaps' && (
        <CoverageGapAnalytics onOpenVendorMatrix={() => setActiveAdminTab('vendor_matrix')} />
      )}

      {/* TAB 1.7: Encrypted Elections & Remote Voting Oversight */}
      {activeAdminTab === 'elections' && <RemoteVotingCenter isAdminView />}

      {/* TAB 1.8: Social Welfare Services & Official Telegrams */}
      {activeAdminTab === 'member_services' && <SyndicateMemberServices isAdminView />}

      {/* TAB 2: Central Content Management, AI Dedup Check, Approval Workflow & Expiry */}
      {activeAdminTab === 'cms' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Add Content Form */}
            <form
              onSubmit={(e) => handleCreateContent(e, false)}
              className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4"
            >
              <h3 className="text-base font-extrabold text-slate-900">
                إضافة محتوى جديد (أخبار، لجان، وظائف، مكتبة، تعليم) مع فحص التكرار بالذكاء الاصطناعي
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">القسم</label>
                  <select
                    value={cntType}
                    onChange={(e) => setCntType(e.target.value as AdminContentItem['type'])}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold bg-slate-50"
                  >
                    <option value="news">الأخبار والإعلانات</option>
                    <option value="job">الوظائف والتدريب</option>
                    <option value="library">المكتبة الرقمية</option>
                    <option value="education">المواد التعليمية</option>
                    <option value="tender">المناقصات B2B</option>
                    <option value="social">الرحلات والتطوع</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">اللجنة المختصة</label>
                  <select
                    value={cntCommittee}
                    onChange={(e) => setCntCommittee(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-slate-50"
                  >
                    {committees.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">تاريخ انتهاء الصلاحية</label>
                  <input
                    type="date"
                    value={cntExpires}
                    onChange={(e) => setCntExpires(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-slate-50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">عنوان الخبر / الإعلان / المادة</label>
                  <input
                    type="text"
                    required
                    value={cntTitle}
                    onChange={(e) => setCntTitle(e.target.value)}
                    placeholder="اكتب عنواناً واضحاً..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">التصنيف الفرعي</label>
                  <input
                    type="text"
                    value={cntCategory}
                    onChange={(e) => setCntCategory(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-slate-50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">التفاصيل / الشروط</label>
                <textarea
                  required
                  rows={3}
                  value={cntSummary}
                  onChange={(e) => setCntSummary(e.target.value)}
                  placeholder="اكتب ملخص المحتوى والشروط المنظمة..."
                  className="w-full rounded-xl border border-slate-300 p-3 text-xs bg-slate-50"
                />
              </div>

              {cntPrecheck && (
                <div
                  className={`rounded-xl p-3.5 text-xs border space-y-1.5 ${
                    cntPrecheck.duplicateFound
                      ? 'bg-rose-50 border-rose-300 text-rose-900'
                      : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  }`}
                >
                  <div className="font-extrabold flex items-center justify-between">
                    <span>🤖 نتيجة فحص الذكاء الاصطناعي قبل النشر (تقييم الجودة: {cntPrecheck.qualityScore}/100)</span>
                    <span>نسبة التشابه: {cntPrecheck.similarityPercent}%</span>
                  </div>
                  <p>{cntPrecheck.recommendation}</p>
                  {cntPrecheck.issues?.map((iss, idx) => (
                    <p key={idx} className="text-[11px] opacity-90">• {iss}</p>
                  ))}
                  <p className="text-[10px] opacity-75 pt-1">
                    * فحص استرشادي — يخضع القرار النهائي للمراجعة والاعتماد البشري.
                  </p>
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={runAiContentPrecheck}
                  disabled={!cntTitle.trim() || aiLoadingId === 'content-check'}
                  className="inline-flex items-center gap-1.5 bg-amber-100 hover:bg-amber-200 text-amber-950 px-3.5 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{aiLoadingId === 'content-check' ? 'جارٍ الفحص...' : 'فحص التكرار والجودة (AI)'}</span>
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 bg-[#0B1F3A] hover:bg-slate-800 text-white px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                >
                  <Clock className="w-4 h-4" />
                  <span>إرسال لدورة المراجعة والاعتماد</span>
                </button>
                {(adminRole === 'super_admin' || adminRole === 'governorate_admin') && (
                  <button
                    type="button"
                    onClick={(e) => handleCreateContent(e as any, true)}
                    className="inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>اعتماد ونشر فوري</span>
                  </button>
                )}
              </div>
            </form>

            {/* Broadcast Notification Form */}
            <form
              onSubmit={handleSendBroadcast}
              className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4 h-fit"
            >
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Bell className="w-5 h-5 text-amber-500" />
                <span>إدارة وبث الإشعارات والتنبيهات للأعضاء</span>
              </h3>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">عنوان الإشعار</label>
                <input
                  type="text"
                  required
                  value={notifTitle}
                  onChange={(e) => setNotifTitle(e.target.value)}
                  placeholder="مثال: فتح باب التسجيل في ملتقى التوظيف بدمنهور"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">نص الإشعار</label>
                <textarea
                  required
                  rows={3}
                  value={notifBody}
                  onChange={(e) => setNotifBody(e.target.value)}
                  placeholder="تفاصيل الحدث والموعد..."
                  className="w-full rounded-xl border border-slate-300 p-3 text-xs bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">تاريخ انتهاء صلاحية الإشعار (اختياري)</label>
                <input
                  type="date"
                  value={notifExpires}
                  onChange={(e) => setNotifExpires(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-slate-50"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-emerald-700 hover:bg-emerald-800 text-white py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>بث الإشعار للموقع وتطبيق الهاتف</span>
              </button>
            </form>
          </div>

          {/* Human-in-the-Loop Content Approval Queue & Auto-Expired Items */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
            <h3 className="text-base font-extrabold text-slate-900">
              قائمة مراجعة واعتماد المحتوى قبل النشر ({pendingContent.length} بانتظار الاعتماد البشري • {expiredContent.length} منتهي الصلاحية ومخفي تلقائياً)
            </h3>

            {pendingContent.length === 0 ? (
              <p className="text-xs text-slate-500 bg-slate-50 p-4 rounded-xl border border-slate-200">
                لا يوجد محتوى معلق بانتظار المراجعة حالياً.
              </p>
            ) : (
              <div className="space-y-3">
                {pendingContent.map((item) => (
                  <div key={item.id} className="rounded-xl border-2 border-amber-300 bg-amber-50/40 p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold bg-amber-200 text-amber-950 px-2.5 py-0.5 rounded-full">
                          قيد المراجعة قبل النشر ({item.type})
                        </span>
                        <h4 className="text-sm font-extrabold text-slate-900 mt-1">{item.title}</h4>
                        <p className="text-xs text-slate-600">{item.data?.summary || item.data?.description}</p>
                        {item.aiReview && (
                          <p className="text-[11px] text-emerald-800 mt-1">
                            🤖 فحص الذكاء الاصطناعي: {item.aiReview.recommendation}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => updateContentStatus(item.id, 'published')}
                          className="inline-flex items-center gap-1 bg-emerald-700 hover:bg-emerald-800 text-white px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>اعتماد بشري ونشر</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => updateContentStatus(item.id, 'rejected', 'يرجى استيفاء التفاصيل')}
                          className="inline-flex items-center gap-1 bg-rose-600 hover:bg-rose-700 text-white px-3 py-2 rounded-xl text-xs font-bold cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>رفض</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {expiredContent.length > 0 && (
              <div className="pt-2 space-y-2">
                <h4 className="text-xs font-extrabold text-slate-700">محتوى موقوف تلقائياً لانتهاء تاريخ صلاحيته:</h4>
                {expiredContent.map((item) => (
                  <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs">
                    <div>
                      <span className="font-bold text-slate-800">{item.title}</span>
                      <span className="text-rose-600 font-bold mr-2">(انتهى في {item.expiresAt})</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => updateContentStatus(item.id, 'archived')}
                      className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 font-bold cursor-pointer"
                    >
                      <Archive className="w-3.5 h-3.5" />
                      <span>أرشفة</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: Contract Reviewer Queue & Active Offers Control */}
      {activeAdminTab === 'contracts' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
            <h3 className="text-lg font-extrabold text-slate-900">طلبات اعتماد المتعاقدين والعقود المرفوعة ({pendingVendors.length})</h3>
            {pendingVendors.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
                لا توجد عقود قيد المراجعة حالياً.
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
                          السجل التجاري: {v.commercialRegister} • الضريبية: {v.taxCard} • الملف: <strong>{v.signedContractFile}</strong>
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateVendorStatus(v.id, 'live')}
                          className="inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>اعتماد ونشر فوري</span>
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
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
            <h3 className="text-base font-extrabold text-slate-900">إدارة العروض النشطة وإيقاف المنتهي منها ({liveVendors.length})</h3>
            <div className="space-y-2">
              {liveVendors.map((v) => (
                <div key={v.id} className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs">
                  <div>
                    <strong className="text-slate-900">{v.name}</strong>
                    <span className="text-slate-500 mr-2">({v.category} • كود: {v.code})</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateVendorStatus(v.id, 'needs_revision', 'إيقاف العرض لانتهاء مدة التعاقد أو التحديث')}
                    className="text-rose-600 hover:underline font-bold cursor-pointer"
                  >
                    إيقاف العرض / تعليق
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Member Tickets, Non-Compliance Reports & Suggestions */}
      {activeAdminTab === 'reports' && (
        <div className="space-y-6">
          {/* Member Tickets */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
            <h3 className="text-base font-extrabold text-slate-900">
              استفسارات وشكاوى ومقترحات الأعضاء واستشارات «اسأل خبيراً» ({tickets.length})
            </h3>
            {tickets.length === 0 ? (
              <p className="text-xs text-slate-500">لا توجد تذاكر مسجلة.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {tickets.map((t) => (
                  <div key={t.id} className="rounded-xl border border-slate-200 p-4 space-y-2.5 bg-slate-50/50">
                    <div className="flex items-center justify-between text-xs">
                      <strong className="text-slate-900">{t.subject}</strong>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
                        {t.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{t.body}</p>
                    {t.response && (
                      <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-2 text-xs text-emerald-900">
                        <strong>الرد المسجل:</strong> {t.response}
                      </div>
                    )}
                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={ticketReplies[t.id] || ''}
                        onChange={(e) => setTicketReplies((prev) => ({ ...prev, [t.id]: e.target.value }))}
                        placeholder="اكتب رد النقابة الرسمي لإشعار العضو..."
                        className="flex-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const txt = (ticketReplies[t.id] || '').trim();
                          if (!txt) return;
                          respondToTicket(t.id, 'resolved', txt);
                          setTicketReplies((prev) => ({ ...prev, [t.id]: '' }));
                        }}
                        className="bg-emerald-700 text-white px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                      >
                        رد وإغلاق
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Vendor Non-Compliance Reports with PII-Redacted AI Triage */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
              <h3 className="text-base font-extrabold text-slate-900">بلاغات عدم التزام الموردين (مع فرز AI المُنقّى من البيانات الشخصية)</h3>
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
                    <span>{r.governorate} - {r.center} • {r.date}</span>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => analyzeReportWithAI(r)}
                        disabled={aiLoadingId === `rep-${r.id}`}
                        className="inline-flex items-center gap-1 text-[#0B1F3A] hover:text-emerald-700 font-bold cursor-pointer disabled:opacity-50"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                        <span>{aiLoadingId === `rep-${r.id}` ? 'جارٍ التحليل...' : 'فرز ذكي آمن (AI)'}</span>
                      </button>
                      {r.status !== 'تمت المعالجة' && (
                        <button onClick={() => resolveReport(r.id)} className="text-emerald-700 font-bold hover:underline cursor-pointer">
                          اعتماد المعالجة البشرية
                        </button>
                      )}
                    </div>
                  </div>
                  {aiReportAnalysis[r.id] && (
                    <div className="mt-2 bg-white border border-amber-200 rounded-xl p-3 text-xs text-slate-700 space-y-1.5">
                      <div className="text-[10px] font-bold text-emerald-700">
                        🛡️ حارس الخصوصية: تم حجب ({aiReportAnalysis[r.id].redacted}) بيانات شخصية قبل التحليل
                      </div>
                      <div className="whitespace-pre-line leading-relaxed">{aiReportAnalysis[r.id].text}</div>
                      <div className="text-[10px] text-amber-700 pt-1 border-t border-slate-100">
                        * توصية استرشادية غير ملزمة — تخضع للتحقق البشري من مسؤول التعاقدات.
                      </div>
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
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: Audit Trail & Backup / Disaster Recovery */}
      {activeAdminTab === 'governance' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">النسخ الاحتياطي وخطة استعادة البيانات (المادة الرابعة — ثالثاً والمادة السادسة — بند 6)</h3>
                <p className="text-xs text-slate-600 mt-1">
                  تدعم المنظومة النسخ الاحتياطي اللحظي الموحد بصيغة JSON القياسية المتوافقة مع كلٍّ من SQLite المحلي وPostgreSQL السحابي، مع استعادة ذرية كاملة داخل معاملة واحدة (Atomic SQL Transaction).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="inline-flex items-center gap-1.5 bg-[#0B1F3A] hover:bg-slate-800 text-white px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                >
                  <Download className="w-4 h-4 text-amber-300" />
                  <span>تصدير نسخة احتياطية كاملة</span>
                </button>
                <label className="inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer">
                  <Upload className="w-4 h-4" />
                  <span>استعادة من ملف نسخة</span>
                  <input type="file" accept=".json" onChange={handleRestoreBackup} className="hidden" />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                <strong className="text-[#0B1F3A] block mb-1">1. النسخ الدوري التلقائي (PostgreSQL)</strong>
                نسخ يومي تلقائي على سحابة Railway مع Point-in-Time Recovery (PITR) وحفظ لقطات خارجية مشفرة.
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                <strong className="text-[#0B1F3A] block mb-1">2. أهداف الاستعادة (RPO / RTO)</strong>
                هدف نقطة الاستعادة (RPO): أقل من 24 ساعة للنموذج الأولي • زمن استعادة الخدمة (RTO): أقل من 10 دقائق عبر الحاويات (`Dockerfile`).
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                <strong className="text-[#0B1F3A] block mb-1">3. حماية كلمات المرور أثناء النسخ</strong>
                يُستثنى جدول تجزئات كلمات المرور والمفاتيح السرية من النسخ المتداولة منعاً لأي تسريب.
              </div>
            </div>
          </div>

          {/* Live Audit Trail */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                سجل العمليات والتعديلات المهمة لدعم المساءلة (Audit Log — {auditLogs.length} عملية موثقة)
              </h3>
              <button
                type="button"
                onClick={loadAuditLogs}
                className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
              >
                تحديث السجل ↻
              </button>
            </div>
            <div className="overflow-x-auto max-h-96">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-700">
                    <th className="text-right p-2.5">التوقيت</th>
                    <th className="text-right p-2.5">المنفّذ</th>
                    <th className="text-right p-2.5">الدور</th>
                    <th className="text-right p-2.5">العملية</th>
                    <th className="text-right p-2.5">التفاصيل</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50">
                      <td className="p-2.5 font-mono text-[11px] text-slate-500">{log.createdAt?.replace('T', ' ').slice(0, 19)}</td>
                      <td className="p-2.5 font-bold text-slate-800">{log.actorName}</td>
                      <td className="p-2.5 text-emerald-700 font-semibold">{log.actorRole}</td>
                      <td className="p-2.5 font-mono text-[11px] text-[#0B1F3A]">{log.action}</td>
                      <td className="p-2.5 text-slate-600">{log.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: Privacy-Preserving Arabic Printable Reports */}
      {activeAdminTab === 'pdf' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
          <PdfReports
            vendors={vendors}
            reports={reports}
            events={events}
            engineer={engineer}
            tickets={tickets}
            selectedGov={selectedGov}
          />
        </div>
      )}
    </div>
  );
};
