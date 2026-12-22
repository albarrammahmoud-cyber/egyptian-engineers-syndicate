import React, { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { SyndicateProvider, useSyndicate } from './context/SyndicateContext';
import { TopBar } from './components/TopBar';
import { WebPortal } from './components/portal/WebPortal';
import { MobileAppView } from './components/mobile/MobileAppView';
import { VendorOnboardingPortal } from './components/vendor/VendorOnboardingPortal';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { LoginPage, type AuthUser } from './components/auth/LoginPage';
import { NotificationCenter, useNotifications } from './components/notifications/NotificationCenter';
import { EditProfileModal } from './components/profile/EditProfileModal';
import { AIAssistantWidget } from './components/ai/AIAssistantWidget';

const PWA_MODE_KEY = 'syndicate_pwa_mode';

function detectAppShell(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.location.pathname.startsWith('/app')) return true;
  const params = new URLSearchParams(window.location.search);
  if (params.get('mode') === 'mobile' || params.get('pwa') === '1') return true;
  const nav = window.navigator as unknown as { standalone?: boolean };
  if (nav.standalone === true) return true;
  if (window.matchMedia) {
    return window.matchMedia('(display-mode: standalone)').matches;
  }
  return false;
}

function isPwaSession(): boolean {
  if (detectAppShell()) return true;
  try {
    return sessionStorage.getItem(PWA_MODE_KEY) === 'mobile';
  } catch {
    return false;
  }
}

const MainShell: React.FC = () => {
  const {
    authUser,
    authToken,
    setAuthSession,
    interfaceMode,
    setInterfaceMode,
    toastMessage,
    engineer,
    updateEngineer,
  } = useSyndicate();

  useEffect(() => {
    try {
      localStorage.removeItem(PWA_MODE_KEY);
      if (detectAppShell()) {
        sessionStorage.setItem(PWA_MODE_KEY, 'mobile');
      }
    } catch { /* ignore */ }
  }, []);

  const [showEditProfile, setShowEditProfile] = useState(false);

  const {
    notifications,
    unreadCount,
    open: notifOpen,
    setOpen: setNotifOpen,
    markRead,
    markAllRead,
    dismiss,
  } = useNotifications(authToken);

  const handleLogin = (user: AuthUser, token?: string) => {
    setAuthSession(user, token || null);
    if (user.role === 'admin') setInterfaceMode('admin');
    else if (user.role === 'vendor') setInterfaceMode('vendor');
    else {
      const isPWA = isPwaSession();
      setInterfaceMode(isPWA ? 'mobile' : 'portal');
      if (isPWA) {
        try { sessionStorage.setItem(PWA_MODE_KEY, 'mobile'); } catch { /* noop */ }
      }
    }
  };

  const handleLogout = () => {
    if (isPwaSession()) {
      try {
        sessionStorage.setItem(PWA_MODE_KEY, 'mobile');
        const url = new URL(window.location.href);
        url.searchParams.set('mode', 'mobile');
        url.searchParams.set('pwa', '1');
        window.history.replaceState({}, '', url.toString());
      } catch { /* noop */ }
    }
    setAuthSession(null, null);
  };

  const inMobileApp = isPwaSession();

  if (!authUser) {
    return <LoginPage onLogin={handleLogin} isMobileApp={inMobileApp} />;
  }

  const isAppShell = isPwaSession() && interfaceMode === 'mobile';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:right-2 focus:z-50 focus:bg-amber-400 focus:text-slate-950 focus:px-4 focus:py-2 focus:rounded-xl focus:text-xs focus:font-extrabold"
      >
        تخطي إلى المحتوى الرئيسي
      </a>

      {!isAppShell && (
        <TopBar
          authUser={authUser}
          onLogout={handleLogout}
          unreadNotifications={unreadCount}
          onOpenNotifications={() => setNotifOpen(true)}
          onOpenEditProfile={() => setShowEditProfile(true)}
        />
      )}

      <main id="main-content" className="flex-1 flex flex-col">
        {interfaceMode === 'portal' && <WebPortal />}
        {interfaceMode === 'mobile' && (
          <MobileAppView
            unreadNotifications={unreadCount}
            onOpenNotifications={() => setNotifOpen(true)}
            onOpenEditProfile={() => setShowEditProfile(true)}
            onLogout={handleLogout}
          />
        )}
        {interfaceMode === 'vendor' && <VendorOnboardingPortal />}
        {interfaceMode === 'admin' && <AdminDashboard />}
      </main>

      {notifOpen && (
        <NotificationCenter
          notifications={notifications}
          onMarkRead={markRead}
          onMarkAllRead={markAllRead}
          onDismiss={dismiss}
          onClose={() => setNotifOpen(false)}
        />
      )}

      {showEditProfile && (
        <EditProfileModal
          engineer={engineer}
          onSave={updateEngineer}
          onClose={() => setShowEditProfile(false)}
        />
      )}

      <AIAssistantWidget />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-5 z-50 bg-[#0B1F3A] text-white px-4 py-3 rounded-2xl shadow-xl border border-emerald-400/50 flex items-center gap-2.5 text-xs font-bold max-w-md no-print"
        >
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {!isAppShell && (
        <footer className="bg-[#0B1F3A] text-slate-300 text-xs py-5 px-4 mt-10 border-t border-amber-500/20 no-print">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-right">
            <div>
              <strong className="text-white">نقابة المهندسين بالبحيرة — لجنة التحول الرقمي</strong> • مسابقة «رواد الهندسة الرقمية» (منظومة غير مالية والتحقق عبر QR)
            </div>
            <div className="text-slate-400">
              نقطة الارتكاز: محافظة البحيرة (16 مركزاً) • قابلة للتوسع القومي (27 محافظة) • بيانات تجريبية للنموذج الأولي
            </div>
          </div>
        </footer>
      )}
    </div>
  );
};

export function App() {
  return (
    <SyndicateProvider>
      <MainShell />
    </SyndicateProvider>
  );
}

export default App;
