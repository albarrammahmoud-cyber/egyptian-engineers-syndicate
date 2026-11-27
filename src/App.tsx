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

const AUTH_STORAGE_KEY = 'syndicate_auth_user';
const PWA_MODE_KEY = 'syndicate_pwa_mode'; // persists 'mobile' across logout/login

// Detect standalone / PWA mode as early as possible (synchronous)
function detectAppShell(): boolean {
  const params = new URLSearchParams(window.location.search);
  if (params.get('mode') === 'mobile' || params.get('pwa') === '1') return true;
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as unknown as { standalone?: boolean };
  if (nav.standalone === true) return true; // iOS Safari
  if (window.matchMedia) {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: minimal-ui)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches
    );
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
  const { interfaceMode, setInterfaceMode, toastMessage, engineer, updateEngineer } = useSyndicate();

  useEffect(() => {
    try {
      // Clean up legacy localStorage flag so regular browser tabs don't get stuck in mobile mode
      localStorage.removeItem(PWA_MODE_KEY);
      if (detectAppShell()) {
        sessionStorage.setItem(PWA_MODE_KEY, 'mobile');
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const [authUser, setAuthUser] = useState<AuthUser | null>(() => {
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as AuthUser) : null;
    } catch {
      return null;
    }
  });

  const [showEditProfile, setShowEditProfile] = useState(false);

  const {
    notifications,
    unreadCount,
    open: notifOpen,
    setOpen: setNotifOpen,
    markRead,
    markAllRead,
    dismiss,
  } = useNotifications();

  const handleLogin = (user: AuthUser) => {
    setAuthUser(user);
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
    } catch {
      // ignore storage errors
    }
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
    // Persist PWA mode & URL params in sessionStorage BEFORE clearing auth so next login stays in mobile app
    // without affecting regular browser tabs
    if (isPwaSession()) {
      try {
        sessionStorage.setItem(PWA_MODE_KEY, 'mobile');
        const url = new URL(window.location.href);
        url.searchParams.set('mode', 'mobile');
        url.searchParams.set('pwa', '1');
        window.history.replaceState({}, '', url.toString());
      } catch {
        /* noop */
      }
    }
    setAuthUser(null);
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const inMobileApp = isPwaSession();

  if (!authUser) {
    return <LoginPage onLogin={handleLogin} isMobileApp={inMobileApp} />;
  }

  const isAppShell = isPwaSession() && interfaceMode === 'mobile';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {!isAppShell && (
        <TopBar
          authUser={authUser}
          onLogout={handleLogout}
          unreadNotifications={unreadCount}
          onOpenNotifications={() => setNotifOpen(true)}
          onOpenEditProfile={() => setShowEditProfile(true)}
        />
      )}

      <main className="flex-1 flex flex-col">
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

      {/* Notification Center Drawer */}
      {notifOpen && (
        <NotificationCenter
          notifications={notifications}
          onMarkRead={markRead}
          onMarkAllRead={markAllRead}
          onDismiss={dismiss}
          onClose={() => setNotifOpen(false)}
        />
      )}

      {/* Edit Engineer & Family Profile Modal */}
      {showEditProfile && (
        <EditProfileModal
          engineer={engineer}
          onSave={updateEngineer}
          onClose={() => setShowEditProfile(false)}
        />
      )}

      {/* AI Assistant Widget */}
      <AIAssistantWidget />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 left-5 z-50 bg-[#0B1F3A] text-white px-4 py-3 rounded-2xl shadow-xl border border-emerald-400/50 flex items-center gap-2.5 text-xs font-bold max-w-md no-print">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Institutional Footer (hidden in installed mobile app shell) */}
      {!isAppShell && (
        <footer className="bg-[#0B1F3A] text-slate-300 text-xs py-5 px-4 mt-10 border-t border-amber-500/20 no-print">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-right">
            <div>
              <strong className="text-white">نقابة المهندسين المصرية</strong> — المنصة الرقمية المتكاملة للخدمات غير المالية والتحقق عبر QR
            </div>
            <div className="text-slate-400">
              تغطية شاملة لـ 27 محافظة • نقطة الارتكاز: محافظة البحيرة (16 مركزاً)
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
