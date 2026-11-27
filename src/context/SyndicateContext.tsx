import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AdminRole,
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
  PortalSection,
  SocialActivity,
  SuggestedVendor,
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

interface SyndicateContextType {
  interfaceMode: InterfaceMode;
  setInterfaceMode: (mode: InterfaceMode) => void;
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

  engineer: EngineerProfile;
  updateEngineer: (updated: EngineerProfile) => void;
  addFamilyMember: (member: Omit<FamilyMember, 'id' | 'qrCode' | 'status'>) => void;

  vendors: Vendor[];
  addOrUpdateVendor: (vendor: Vendor) => void;
  updateVendorStatus: (vendorId: string, status: VendorStatus, reviewerNote?: string) => void;

  reports: NonComplianceReport[];
  submitReport: (report: Omit<NonComplianceReport, 'id' | 'date' | 'status'>) => void;
  resolveReport: (reportId: string) => void;

  suggestedVendors: SuggestedVendor[];
  suggestVendor: (suggestion: Omit<SuggestedVendor, 'id' | 'date'>) => void;

  committees: Committee[];
  events: SyndicateEvent[];
  bookEventSeat: (eventId: string) => void;
  addEvent: (ev: Omit<SyndicateEvent, 'id' | 'seatsBooked'>) => void;

  news: NewsItem[];
  addNews: (item: Omit<NewsItem, 'id' | 'date'>) => void;

  education: EducationResource[];
  honorRoll: HonorStudent[];
  library: LibraryResource[];
  jobs: JobOrGrant[];
  tenders: TenderItem[];
  social: SocialActivity[];

  buildWhatsAppLink: (entityName: string, serviceCode: string, extraNote?: string) => string;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const SyndicateContext = createContext<SyndicateContextType | null>(null);

export const SyndicateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [interfaceMode, setInterfaceMode] = useState<InterfaceMode>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('mode') === 'mobile' || params.get('pwa') === '1') return 'mobile';
    const nav = window.navigator as unknown as { standalone?: boolean };
    if (nav.standalone === true) return 'mobile';
    if (window.matchMedia) {
      const isStandalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        window.matchMedia('(display-mode: minimal-ui)').matches ||
        window.matchMedia('(display-mode: fullscreen)').matches;
      if (isStandalone) return 'mobile';
    }
    // Fall back to persisted PWA mode (per-window sessionStorage, survives logout/login within the PWA)
    try {
      if (sessionStorage.getItem('syndicate_pwa_mode') === 'mobile') return 'mobile';
    } catch { /* noop */ }
    return 'portal';
  });
  const [portalSection, setPortalSection] = useState<PortalSection>('home');
  const [selectedGov, setSelectedGov] = useState<string>(DEFAULT_GOVERNORATE);
  const [selectedCenter, setSelectedCenter] = useState<string>(DEFAULT_CENTER);
  const [adminRole, setAdminRole] = useState<AdminRole>('super_admin');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [dbConnected, setDbConnected] = useState<boolean>(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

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
      showToast('لتثبيت التطبيق: اضغط على قائمة المتصفح (⋮ أو Share) ثم اختر "إضافة إلى الشاشة الرئيسية".');
      return;
    }
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      showToast('تم تثبيت تطبيق نقابة المهندسين على جهازك بنجاح!');
    }
    setDeferredPrompt(null);
  };

  const [engineer, setEngineer] = useState<EngineerProfile>(INITIAL_ENGINEER);
  const [vendors, setVendors] = useState<Vendor[]>(INITIAL_VENDORS);
  const [reports, setReports] = useState<NonComplianceReport[]>(INITIAL_REPORTS);
  const [suggestedVendors, setSuggestedVendors] = useState<SuggestedVendor[]>([]);
  const [committees] = useState<Committee[]>(INITIAL_COMMITTEES);
  const [events, setEvents] = useState<SyndicateEvent[]>(INITIAL_EVENTS);
  const [news, setNews] = useState<NewsItem[]>(INITIAL_NEWS);
  const [education] = useState<EducationResource[]>(INITIAL_EDUCATION);
  const [honorRoll] = useState<HonorStudent[]>(INITIAL_HONOR_ROLL);
  const [library] = useState<LibraryResource[]>(INITIAL_LIBRARY);
  const [jobs] = useState<JobOrGrant[]>(INITIAL_JOBS);
  const [tenders] = useState<TenderItem[]>(INITIAL_TENDERS);
  const [social] = useState<SocialActivity[]>(INITIAL_SOCIAL);

  // Sync with SQL Backend API on mount
  useEffect(() => {
    let active = true;
    async function loadFromSQL() {
      try {
        const health = await fetch('/api/health');
        if (!health.ok) return;
        const [engRes, venRes, repRes, sugRes, evRes] = await Promise.all([
          fetch('/api/engineer'),
          fetch('/api/vendors'),
          fetch('/api/reports'),
          fetch('/api/suggestions'),
          fetch('/api/events'),
        ]);
        if (!active) return;
        if (engRes.ok) setEngineer(await engRes.json());
        if (venRes.ok) setVendors(await venRes.json());
        if (repRes.ok) setReports(await repRes.json());
        if (sugRes.ok) setSuggestedVendors(await sugRes.json());
        if (evRes.ok) setEvents(await evRes.json());
        setDbConnected(true);
      } catch {
        setDbConnected(false);
      }
    }
    loadFromSQL();
    return () => {
      active = false;
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3500);
  };

  const updateEngineer = async (updated: EngineerProfile) => {
    setEngineer(updated);
    try {
      await fetch(`/api/engineer`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      });
    } catch {
      // offline fallback — already updated in state
    }
    showToast('تم حفظ تعديلات الملف الشخصي بنجاح.');
  };

  const addFamilyMember = async (member: Omit<FamilyMember, 'id' | 'qrCode' | 'status'>) => {    try {
      const res = await fetch('/api/family', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...member, engineerId: engineer.id }),
      });
      if (res.ok) {
        const created: FamilyMember = await res.json();
        setEngineer((prev) => ({ ...prev, familyMembers: [...prev.familyMembers, created] }));
        showToast(`تم حفظ "${member.name}" في قاعدة البيانات وإصدار بطاقة QR بنجاح.`);
        return;
      }
    } catch {
      // fallback below
    }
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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(vendor),
      });
    } catch {
      // ignore offline
    }
  };

  const updateVendorStatus = async (vendorId: string, status: VendorStatus, reviewerNote?: string) => {
    setVendors((prev) =>
      prev.map((v) => (v.id === vendorId ? { ...v, status, reviewerNote: reviewerNote ?? v.reviewerNote } : v))
    );
    try {
      await fetch(`/api/vendors/${vendorId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, reviewerNote }),
      });
    } catch {
      // ignore offline
    }
    const label =
      status === 'live'
        ? 'تم اعتماد المورد في قاعدة البيانات ونشره تلقائياً (Live)'
        : status === 'needs_revision'
        ? 'تمت إعادة الطلب للمورد للاستيفاء'
        : 'تم تحديث حالة المورد';
    showToast(label);
  };

  const submitReport = async (report: Omit<NonComplianceReport, 'id' | 'date' | 'status'>) => {
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(report),
      });
      if (res.ok) {
        const created: NonComplianceReport = await res.json();
        setReports((prev) => [created, ...prev]);
        showToast('تم تسجيل البلاغ في قاعدة البيانات وإرساله للرقابة النقابية.');
        return;
      }
    } catch {
      // fallback
    }
    setReports((prev) => [
      { ...report, id: `rep-${Date.now()}`, date: new Date().toISOString().split('T')[0], status: 'جديد' },
      ...prev,
    ]);
    showToast('تم تسجيل بلاغ عدم الالتزام وإرساله إلى خدمة الأعضاء.');
  };

  const resolveReport = async (reportId: string) => {
    setReports((prev) => prev.map((r) => (r.id === reportId ? { ...r, status: 'تمت المعالجة' } : r)));
    try {
      await fetch(`/api/reports/${reportId}/resolve`, { method: 'PATCH' });
    } catch {
      // ignore
    }
    showToast('تم تحديث حالة البلاغ إلى: تمت المعالجة.');
  };

  const suggestVendor = async (suggestion: Omit<SuggestedVendor, 'id' | 'date'>) => {
    try {
      const res = await fetch('/api/suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(suggestion),
      });
      if (res.ok) {
        const created: SuggestedVendor = await res.json();
        setSuggestedVendors((prev) => [created, ...prev]);
        showToast(`شكراً لك! تم حفظ ترشيح "${suggestion.name}" في قاعدة البيانات.`);
        return;
      }
    } catch {
      // fallback
    }
    setSuggestedVendors((prev) => [
      { ...suggestion, id: `sug-${Date.now()}`, date: new Date().toISOString().split('T')[0] },
      ...prev,
    ]);
    showToast(`شكراً لك! تم تسجيل ترشيح "${suggestion.name}" للتواصل والتعاقد.`);
  };

  const bookEventSeat = async (eventId: string) => {
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === eventId && ev.seatsBooked < ev.seatsTotal ? { ...ev, seatsBooked: ev.seatsBooked + 1 } : ev
      )
    );
    try {
      await fetch(`/api/events/${eventId}/book`, { method: 'POST' });
    } catch {
      // ignore
    }
    showToast('تم تأكيد حجز مقعدك في الفعالية بنجاح (بدون أي رسوم).');
  };

  const addEvent = (ev: Omit<SyndicateEvent, 'id' | 'seatsBooked'>) => {
    setEvents((prev) => [{ ...ev, id: `ev-${Date.now()}`, seatsBooked: 0 }, ...prev]);
    showToast('تمت إضافة الفعالية إلى الأجندة النقابية.');
  };

  const addNews = (item: Omit<NewsItem, 'id' | 'date'>) => {
    setNews((prev) => [{ ...item, id: `news-${Date.now()}`, date: new Date().toISOString().split('T')[0] }, ...prev]);
    showToast('تم نشر الخبر في المركز الإعلامي للنقابة.');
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
        interfaceMode,
        setInterfaceMode,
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
        engineer,
        updateEngineer,
        addFamilyMember,
        vendors,
        addOrUpdateVendor,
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
