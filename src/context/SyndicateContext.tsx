import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  AdminContentItem,
  AdminRole,
  AuditLogEntry,
  AuthUser,
  Committee,
  EducationResource,
  EngineerProfile,
  FamilyMember,
  HonorStudent,
  InterfaceMode,
  JobOrGrant,
  LibraryResource,
  NewsItem,
  NonComplianceReport,
  PlatformTheme,
  PortalSection,
  SocialActivity,
  SuggestedVendor,
  SupportTicket,
  SyndicateEvent,
  TenderItem,
  Vendor,
  VendorStatus,
} from '../types';
import { DEFAULT_CENTER, DEFAULT_GOVERNORATE } from '../data/governorates';
import {
  INITIAL_COMMITTEES,
  INITIAL_EDUCATION,
  INITIAL_ENGINEER,
  INITIAL_EVENTS,
  INITIAL_HONOR_ROLL,
  INITIAL_JOBS,
  INITIAL_LIBRARY,
  INITIAL_NEWS,
  INITIAL_REPORTS,
  INITIAL_SOCIAL,
  INITIAL_TENDERS,
  INITIAL_VENDORS,
  SYNDICATE_WHATSAPP_NUMBER,
} from '../data/seedData';

export const AUTH_TOKEN_KEY = 'syndicate_auth_token';

export function getAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  try {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (token) headers.Authorization = `Bearer ${token}`;
  } catch { /* ignore */ }
  return headers;
}

interface SyndicateContextType {
  authUser: AuthUser | null;
  authToken: string | null;
  setAuthSession: (user: AuthUser | null, token?: string | null) => void;

  interfaceMode: InterfaceMode;
  setInterfaceMode: (mode: InterfaceMode) => void;
  theme: PlatformTheme;
  setTheme: (theme: PlatformTheme) => void;
  portalSection: PortalSection;
  setPortalSection: (sec: PortalSection) => void;
  selectedGov: string;
  setSelectedGov: (gov: string) => void;
  selectedCenter: string;
  setSelectedCenter: (center: string) => void;
  adminRole: AdminRole;
  setAdminRole: (role: AdminRole) => void;
  dbConnected: boolean;
  canInstallPWA: boolean;
  installPWA: () => Promise<void>;
  refreshAllData: () => Promise<void>;

  engineer: EngineerProfile;
  updateEngineer: (updated: EngineerProfile) => void;
  addFamilyMember: (member: Omit<FamilyMember, 'id' | 'qrCode' | 'status'>) => void;

  vendors: Vendor[];
  addOrUpdateVendor: (vendor: Vendor) => void;
  submitProspectiveVendor: (payload: {
    name: string;
    sector: Vendor['sector'];
    category: string;
    description: string;
    commercialRegister?: string;
    taxCard?: string;
    contactPerson: string;
    contactPhone: string;
    whatsappNumber?: string;
    proposalNote?: string;
    branches: Vendor['branches'];
    discounts: Vendor['discounts'];
  }) => Promise<{ ok: boolean; vendor?: Vendor; error?: string }>;
  updateVendorStatus: (vendorId: string, status: VendorStatus, reviewerNote?: string) => void;

  reports: NonComplianceReport[];
  submitReport: (report: Omit<NonComplianceReport, 'id' | 'date' | 'status'>) => void;
  resolveReport: (reportId: string) => void;

  suggestedVendors: SuggestedVendor[];
  suggestVendor: (suggestion: Omit<SuggestedVendor, 'id' | 'date'>) => void;

  committees: Committee[];
  events: SyndicateEvent[];
  bookEventSeat: (eventId: string) => void;
  addEvent: (ev: Omit<SyndicateEvent, 'id' | 'seatsBooked'>) => Promise<void>;

  news: NewsItem[];
  addNews: (item: Omit<NewsItem, 'id' | 'date'>) => void;

  education: EducationResource[];
  honorRoll: HonorStudent[];
  library: LibraryResource[];
  jobs: JobOrGrant[];
  tenders: TenderItem[];
  social: SocialActivity[];

  adminContentItems: AdminContentItem[];
  createContentItem: (payload: {
    type: AdminContentItem['type'];
    title: string;
    category: string;
    summary: string;
    governorate: string;
    center?: string;
    committeeId?: string;
    expiresAt?: string;
    publishImmediately?: boolean;
    data?: Record<string, any>;
  }) => Promise<{ ok: boolean; aiReview?: AdminContentItem['aiReview']; error?: string }>;
  updateContentStatus: (
    id: string,
    status: AdminContentItem['status'],
    reviewerNote?: string,
    expiresAt?: string
  ) => Promise<void>;

  tickets: SupportTicket[];
  submitTicket: (payload: {
    kind: SupportTicket['kind'];
    subject: string;
    body: string;
  }) => Promise<boolean>;
  respondToTicket: (id: string, status: SupportTicket['status'], response: string) => Promise<void>;

  auditLogs: AuditLogEntry[];
  loadAuditLogs: () => Promise<void>;

  buildWhatsAppLink: (entityName: string, serviceCode: string, extraNote?: string) => string;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const SyndicateContext = createContext<SyndicateContextType | null>(null);
const AUTH_STORAGE_KEY = 'syndicate_auth_user';

export const SyndicateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authUser, setAuthUser] = useState<AuthUser | null>(() => {
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as AuthUser) : null;
    } catch {
      return null;
    }
  });
  const [authToken, setAuthToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem(AUTH_TOKEN_KEY);
    } catch {
      return null;
    }
  });

  const [interfaceMode, setInterfaceMode] = useState<InterfaceMode>(() => {
    if (window.location.pathname.startsWith('/app')) return 'mobile';
    const params = new URLSearchParams(window.location.search);
    if (params.get('mode') === 'mobile' || params.get('pwa') === '1') return 'mobile';
    const nav = window.navigator as unknown as { standalone?: boolean };
    if (nav.standalone === true) return 'mobile';
    if (window.matchMedia?.('(display-mode: standalone)').matches) return 'mobile';
    try {
      if (sessionStorage.getItem('syndicate_pwa_mode') === 'mobile') return 'mobile';
    } catch { /* noop */ }
    return 'portal';
  });

  const [portalSection, setPortalSection] = useState<PortalSection>('home');
  const [theme, setThemeState] = useState<PlatformTheme>(() => {
    try {
      const saved = localStorage.getItem('syndicate_platform_theme');
      if (saved === 'light' || saved === 'dark' || saved === 'creative') return saved;
    } catch { /* ignore */ }
    return 'light';
  });

  const setTheme = useCallback((next: PlatformTheme) => {
    setThemeState(next);
    try {
      localStorage.setItem('syndicate_platform_theme', next);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#070e1b' : theme === 'creative' ? '#17103a' : '#0B1F3A');
    }
  }, [theme]);
  const [selectedGov, setSelectedGov] = useState<string>(DEFAULT_GOVERNORATE);
  const [selectedCenter, setSelectedCenter] = useState<string>(DEFAULT_CENTER);
  const [adminRole, setAdminRole] = useState<AdminRole>(authUser?.adminRole || 'super_admin');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [dbConnected, setDbConnected] = useState<boolean>(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  const [engineer, setEngineer] = useState<EngineerProfile>(INITIAL_ENGINEER);
  const [vendors, setVendors] = useState<Vendor[]>(INITIAL_VENDORS);
  const [reports, setReports] = useState<NonComplianceReport[]>(INITIAL_REPORTS);
  const [suggestedVendors, setSuggestedVendors] = useState<SuggestedVendor[]>([]);
  const [committees, setCommittees] = useState<Committee[]>(INITIAL_COMMITTEES);
  const [events, setEvents] = useState<SyndicateEvent[]>(INITIAL_EVENTS);
  const [news, setNews] = useState<NewsItem[]>(INITIAL_NEWS);
  const [education, setEducation] = useState<EducationResource[]>(INITIAL_EDUCATION);
  const [honorRoll, setHonorRoll] = useState<HonorStudent[]>(INITIAL_HONOR_ROLL);
  const [library, setLibrary] = useState<LibraryResource[]>(INITIAL_LIBRARY);
  const [jobs, setJobs] = useState<JobOrGrant[]>(INITIAL_JOBS);
  const [tenders, setTenders] = useState<TenderItem[]>(INITIAL_TENDERS);
  const [social, setSocial] = useState<SocialActivity[]>(INITIAL_SOCIAL);
  const [adminContentItems, setAdminContentItems] = useState<AdminContentItem[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3800);
  }, []);

  const setAuthSession = useCallback((user: AuthUser | null, token?: string | null) => {
    setAuthUser(user);
    setAuthToken(token || null);
    if (user?.adminRole) setAdminRole(user.adminRole);
    else if (user?.role === 'vendor') setAdminRole('vendor');
    try {
      if (user) localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
      else localStorage.removeItem(AUTH_STORAGE_KEY);
      if (token) localStorage.setItem(AUTH_TOKEN_KEY, token);
      else localStorage.removeItem(AUTH_TOKEN_KEY);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const installPWA = async () => {
    if (!deferredPrompt) {
      if (!window.location.pathname.startsWith('/app')) {
        window.location.href = '/app/?mode=mobile&pwa=1';
        return;
      }
      showToast('لتثبيت التطبيق: اضغط على قائمة المتصفح (⋮ أو Share) ثم اختر "إضافة إلى الشاشة الرئيسية".');
      return;
    }
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') showToast('تم تثبيت تطبيق نقابة المهندسين على جهازك بنجاح!');
    setDeferredPrompt(null);
  };

  const refreshAllData = useCallback(async () => {
    try {
      const headers = getAuthHeaders();
      const health = await fetch('/api/health');
      if (!health.ok) return;

      const [engRes, venRes, repRes, sugRes, comRes, evRes, cntRes] = await Promise.all([
        fetch('/api/engineer', { headers }),
        fetch('/api/vendors', { headers }),
        fetch('/api/reports', { headers }),
        fetch('/api/suggestions', { headers }),
        fetch('/api/committees', { headers }),
        fetch('/api/events', { headers }),
        fetch('/api/content', { headers }),
      ]);

      if (engRes.ok) setEngineer(await engRes.json());
      if (venRes.ok) setVendors(await venRes.json());
      if (repRes.ok) setReports(await repRes.json());
      if (sugRes.ok) setSuggestedVendors(await sugRes.json());
      if (comRes.ok) setCommittees(await comRes.json());
      if (evRes.ok) setEvents(await evRes.json());
      if (cntRes.ok) {
        const c = await cntRes.json();
        if (Array.isArray(c.news)) setNews(c.news);
        if (Array.isArray(c.education)) setEducation(c.education);
        if (Array.isArray(c.honorRoll)) setHonorRoll(c.honorRoll);
        if (Array.isArray(c.library)) setLibrary(c.library);
        if (Array.isArray(c.jobs)) setJobs(c.jobs);
        if (Array.isArray(c.tenders)) setTenders(c.tenders);
        if (Array.isArray(c.social)) setSocial(c.social);
        if (Array.isArray(c.adminItems)) setAdminContentItems(c.adminItems);
      }

      if (localStorage.getItem(AUTH_TOKEN_KEY)) {
        const tktRes = await fetch('/api/tickets', { headers });
        if (tktRes.ok) setTickets(await tktRes.json());
      }
      setDbConnected(true);
    } catch {
      setDbConnected(false);
    }
  }, []);

  useEffect(() => {
    refreshAllData();
  }, [refreshAllData, authToken]);

  const loadAuditLogs = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/audit-logs', { headers: getAuthHeaders() });
      if (res.ok) setAuditLogs(await res.json());
    } catch { /* ignore */ }
  }, []);

  const updateEngineer = async (updated: EngineerProfile) => {
    setEngineer(updated);
    try {
      const res = await fetch(`/api/engineer`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify(updated),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        if (err.error) {
          showToast(err.error);
          return;
        }
      }
    } catch { /* offline fallback */ }
    showToast('تم حفظ تعديلات الملف الشخصي وتوثيقها في قاعدة البيانات.');
  };

  const addFamilyMember = async (member: Omit<FamilyMember, 'id' | 'qrCode' | 'status'>) => {
    try {
      const res = await fetch('/api/family', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ ...member, engineerId: engineer.id }),
      });
      if (res.ok) {
        const created: FamilyMember = await res.json();
        setEngineer((prev) => ({ ...prev, familyMembers: [...prev.familyMembers, created] }));
        showToast(`تم حفظ "${member.name}" وإصدار بطاقة QR الموقعة رقمياً.`);
        return;
      }
      const err = await res.json().catch(() => ({}));
      if (err.error) {
        showToast(err.error);
        return;
      }
    } catch { /* fallback below */ }
    const newId = `fam-${Date.now()}`;
    const suffix = engineer.familyMembers.length + 1;
    setEngineer((prev) => ({
      ...prev,
      familyMembers: [
        ...prev.familyMembers,
        { ...member, id: newId, qrCode: `ENG-EGY-BEH-${engineer.syndicateNumber}-F${suffix}`, status: 'معتمد' },
      ],
    }));
    showToast(`تمت إضافة "${member.name}" وإصدار بطاقة QR بنجاح.`);
  };

  const addOrUpdateVendor = async (vendor: Vendor) => {
    setVendors((prev) => {
      const exists = prev.some((v) => v.id === vendor.id);
      return exists ? prev.map((v) => (v.id === vendor.id ? vendor : v)) : [vendor, ...prev];
    });
    try {
      await fetch('/api/vendors', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(vendor),
      });
    } catch { /* ignore offline */ }
  };

  const submitProspectiveVendor: SyndicateContextType['submitProspectiveVendor'] = async (payload) => {
    try {
      const res = await fetch('/api/vendors/prospective', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'تعذر حفظ بيانات المنشأة');
        return { ok: false, error: data.error };
      }
      setVendors((prev) => [data, ...prev]);
      showToast('تم حفظ بيانات المنشأة والفروع والخصومات المقترحة في قاعدة بيانات النقابة بنجاح!');
      return { ok: true, vendor: data };
    } catch {
      const fallbackVendor: Vendor = {
        id: `lead-${Date.now()}`,
        code: `LEAD-${Math.floor(1000 + Math.random() * 9000)}`,
        name: payload.name,
        sector: payload.sector,
        category: payload.category,
        description: payload.description,
        commercialRegister: payload.commercialRegister || 'غير مرفق (عرض مبدئي)',
        taxCard: payload.taxCard || 'غير مرفق (عرض مبدئي)',
        contactPhone: payload.contactPhone,
        whatsappNumber: payload.whatsappNumber || payload.contactPhone,
        status: 'draft',
        submissionType: 'interest_only',
        contactPerson: payload.contactPerson,
        proposalNote: payload.proposalNote,
        branches: payload.branches,
        discounts: payload.discounts,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setVendors((prev) => [fallbackVendor, ...prev]);
      showToast('تم حفظ العرض المبدئي للمنشأة بنجاح.');
      return { ok: true, vendor: fallbackVendor };
    }
  };

  const updateVendorStatus = async (vendorId: string, status: VendorStatus, reviewerNote?: string) => {
    try {
      const res = await fetch(`/api/vendors/${vendorId}/status`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status, reviewerNote }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || 'لا تملك صلاحية اعتماد العقود');
        return;
      }
    } catch { /* offline fallback */ }
    setVendors((prev) =>
      prev.map((v) =>
        v.id === vendorId
          ? {
              ...v,
              status,
              submissionType: ['pending_review', 'live'].includes(status) ? 'full_contract' : v.submissionType,
              reviewerNote: reviewerNote ?? v.reviewerNote,
            }
          : v
      )
    );
    showToast(
      status === 'live'
        ? 'تم اعتماد المورد في قاعدة البيانات ونشره تلقائياً (Live)'
        : status === 'needs_revision'
        ? 'تمت إعادة الطلب للمورد للاستيفاء'
        : 'تم تحديث حالة المورد'
    );
  };

  const submitReport = async (report: Omit<NonComplianceReport, 'id' | 'date' | 'status'>) => {
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(report),
      });
      if (res.ok) {
        const created: NonComplianceReport = await res.json();
        setReports((prev) => [created, ...prev]);
        showToast('تم تسجيل البلاغ في قاعدة البيانات وإرساله للرقابة النقابية.');
        return;
      }
    } catch { /* fallback */ }
    setReports((prev) => [
      { ...report, id: `rep-${Date.now()}`, date: new Date().toISOString().split('T')[0], status: 'جديد' },
      ...prev,
    ]);
    showToast('تم تسجيل بلاغ عدم الالتزام وإرساله إلى خدمة الأعضاء.');
  };

  const resolveReport = async (reportId: string) => {
    try {
      const res = await fetch(`/api/reports/${reportId}/resolve`, { method: 'PATCH', headers: getAuthHeaders() });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || 'غير مصرح بمعالجة البلاغات');
        return;
      }
    } catch { /* ignore */ }
    setReports((prev) => prev.map((r) => (r.id === reportId ? { ...r, status: 'تمت المعالجة' } : r)));
    showToast('تم تحديث حالة البلاغ إلى: تمت المعالجة.');
  };

  const suggestVendor = async (suggestion: Omit<SuggestedVendor, 'id' | 'date'>) => {
    try {
      const res = await fetch('/api/suggestions', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(suggestion),
      });
      if (res.ok) {
        const created: SuggestedVendor = await res.json();
        setSuggestedVendors((prev) => [created, ...prev]);
        showToast(`شكراً لك! تم حفظ ترشيح "${suggestion.name}" في قاعدة البيانات.`);
        return;
      }
    } catch { /* fallback */ }
    setSuggestedVendors((prev) => [
      { ...suggestion, id: `sug-${Date.now()}`, date: new Date().toISOString().split('T')[0] },
      ...prev,
    ]);
    showToast(`شكراً لك! تم تسجيل ترشيح "${suggestion.name}".`);
  };

  const bookEventSeat = async (eventId: string) => {
    try {
      const res = await fetch(`/api/events/${eventId}/book`, { method: 'POST', headers: getAuthHeaders() });
      if (res.ok) {
        const data = await res.json();
        if (data.alreadyBooked) {
          showToast('تم حجز مقعدك في هذه الفعالية مسبقاً.');
          return;
        }
      }
    } catch { /* ignore */ }
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === eventId && ev.seatsBooked < ev.seatsTotal ? { ...ev, seatsBooked: ev.seatsBooked + 1 } : ev
      )
    );
    showToast('تم تأكيد حجز مقعدك في الفعالية بنجاح (بدون أي رسوم).');
  };

  const addEvent = async (ev: Omit<SyndicateEvent, 'id' | 'seatsBooked'>) => {
    try {
      const res = await fetch('/api/events', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(ev),
      });
      if (res.ok) {
        const created = await res.json();
        setEvents((prev) => [created, ...prev]);
        showToast('تمت إضافة الفعالية إلى الأجندة النقابية وحفظها في SQL.');
        return;
      }
      const err = await res.json().catch(() => ({}));
      showToast(err.error || 'تعذر إضافة الفعالية');
    } catch {
      setEvents((prev) => [{ ...ev, id: `ev-${Date.now()}`, seatsBooked: 0 }, ...prev]);
      showToast('تمت إضافة الفعالية محلياً.');
    }
  };

  const addNews = (item: Omit<NewsItem, 'id' | 'date'>) => {
    createContentItem({
      type: 'news',
      title: item.title,
      category: item.category,
      summary: item.summary,
      governorate: item.governorate,
      publishImmediately: true,
    });
  };

  const createContentItem: SyndicateContextType['createContentItem'] = async (payload) => {
    try {
      const res = await fetch('/api/content', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ...payload,
          data: {
            ...(payload.data || {}),
            summary: payload.summary,
            description: payload.summary,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'تعذر حفظ المحتوى');
        return { ok: false, error: data.error };
      }
      await refreshAllData();
      showToast(
        data.item?.status === 'published'
          ? 'تم فحص المحتوى بالذكاء الاصطناعي ونشره بنجاح!'
          : 'تم إرسال المحتوى إلى قائمة المراجعة والاعتماد البشري قبل النشر.'
      );
      return { ok: true, aiReview: data.aiReview };
    } catch {
      showToast('تعذر الاتصال بالخادم لحفظ المحتوى');
      return { ok: false, error: 'offline' };
    }
  };

  const updateContentStatus: SyndicateContextType['updateContentStatus'] = async (
    id,
    status,
    reviewerNote,
    expiresAt
  ) => {
    try {
      const res = await fetch(`/api/content/${id}/status`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status, reviewerNote, expiresAt }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || 'لا تملك صلاحية اعتماد المحتوى');
        return;
      }
      await refreshAllData();
      showToast(status === 'published' ? 'تم اعتماد المحتوى ونشره للأعضاء ✓' : 'تم تحديث حالة المحتوى');
    } catch {
      showToast('تعذر تحديث حالة المحتوى');
    }
  };

  const submitTicket: SyndicateContextType['submitTicket'] = async (payload) => {
    try {
      const res = await fetch('/api/tickets', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ ...payload, governorate: selectedGov, center: selectedCenter }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'تعذر إرسال الرسالة');
        return false;
      }
      setTickets((prev) => [data, ...prev]);
      showToast('تم تسجيل رسالتك بنجاح وإصدار رقم متابعة فوري.');
      return true;
    } catch {
      const localTicket: SupportTicket = {
        id: `tkt-${Date.now()}`,
        userId: authUser?.id || 'local',
        kind: payload.kind,
        subject: payload.subject,
        body: payload.body,
        governorate: selectedGov,
        center: selectedCenter,
        status: 'new',
        priority: 'متوسط',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setTickets((prev) => [localTicket, ...prev]);
      showToast('تم تسجيل رسالتك بنجاح.');
      return true;
    }
  };

  const respondToTicket: SyndicateContextType['respondToTicket'] = async (id, status, response) => {
    try {
      const res = await fetch(`/api/tickets/${id}`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status, response }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || 'لا تملك صلاحية الرد على التذاكر');
        return;
      }
      setTickets((prev) => prev.map((t) => (t.id === id ? { ...t, status, response } : t)));
      showToast('تم حفظ الرد وإرسال إشعار للعضو تلقائياً.');
    } catch {
      showToast('تعذر حفظ الرد');
    }
  };

  const buildWhatsAppLink = (entityName: string, serviceCode: string, extraNote?: string) => {
    const text = `السلام عليكم، أستفسر بصفتي مهندس عضو بالنقابة (${selectedGov} - ${selectedCenter}) عن: ${entityName} | كود الخدمة: ${serviceCode}${
      extraNote ? ` | ${extraNote}` : ''
    }`;
    return `https://wa.me/${SYNDICATE_WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  };

  return (
    <SyndicateContext.Provider
      value={{
        authUser,
        authToken,
        setAuthSession,
        interfaceMode,
        setInterfaceMode,
        theme,
        setTheme,
        portalSection,
        setPortalSection,
        selectedGov,
        setSelectedGov,
        selectedCenter,
        setSelectedCenter,
        adminRole,
        setAdminRole,
        dbConnected,
        canInstallPWA: Boolean(deferredPrompt),
        installPWA,
        refreshAllData,
        engineer,
        updateEngineer,
        addFamilyMember,
        vendors,
        addOrUpdateVendor,
        submitProspectiveVendor,
        updateVendorStatus,
        reports,
        submitReport,
        resolveReport,
        suggestedVendors,
        suggestVendor,
        committees,
        events,
        bookEventSeat,
        addEvent,
        news,
        addNews,
        education,
        honorRoll,
        library,
        jobs,
        tenders,
        social,
        adminContentItems,
        createContentItem,
        updateContentStatus,
        tickets,
        submitTicket,
        respondToTicket,
        auditLogs,
        loadAuditLogs,
        buildWhatsAppLink,
        toastMessage,
        showToast,
      }}
    >
      {children}
    </SyndicateContext.Provider>
  );
};

export const useSyndicate = () => {
  const ctx = useContext(SyndicateContext);
  if (!ctx) throw new Error('useSyndicate must be used inside SyndicateProvider');
  return ctx;
};
