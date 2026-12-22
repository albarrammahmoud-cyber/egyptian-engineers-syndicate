import React from 'react';
import {
  MapPin,
  Smartphone,
  Globe,
  FileSignature,
  ShieldCheck,
  BadgeCheck,
  Bell,
  LogOut,
  Edit3,
  Sparkles,
  Download,
} from 'lucide-react';
import { useSyndicate } from '../context/SyndicateContext';
import { GOVERNORATES } from '../data/governorates';
import { InterfaceMode, AuthUser } from '../types';
import { SyndicateLogo } from './SyndicateLogo';
import { ThemeSwitcher } from './ThemeSwitcher';

interface TopBarProps {
  authUser?: AuthUser | null;
  onLogout?: () => void;
  unreadNotifications?: number;
  onOpenNotifications?: () => void;
  onOpenEditProfile?: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  authUser,
  onLogout,
  unreadNotifications = 0,
  onOpenNotifications,
  onOpenEditProfile,
}) => {
  const {
    interfaceMode,
    setInterfaceMode,
    selectedGov,
    setSelectedGov,
    selectedCenter,
    setSelectedCenter,
    dbConnected,
    installPWA,
  } = useSyndicate();

  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;

  const currentGovObj = GOVERNORATES.find((g) => g.name === selectedGov) || GOVERNORATES[0];

  const handleGovChange = (govName: string) => {
    setSelectedGov(govName);
    const gov = GOVERNORATES.find((g) => g.name === govName);
    if (gov && gov.centers.length > 0) {
      setSelectedCenter(gov.centers[0]);
    }
  };

  const modes: { id: InterfaceMode; label: string; sub: string; icon: React.ReactNode }[] = [
    { id: 'portal', label: 'البوابة الإلكترونية', sub: 'Web Portal', icon: <Globe className="w-4 h-4" /> },
    { id: 'mobile', label: 'تطبيق الهاتف', sub: 'Mobile App', icon: <Smartphone className="w-4 h-4" /> },
    { id: 'vendor', label: 'بوابة المتعاقدين', sub: 'Vendor Portal', icon: <FileSignature className="w-4 h-4" /> },
    { id: 'admin', label: 'لوحة التحكم المركزية', sub: 'Admin & RBAC', icon: <ShieldCheck className="w-4 h-4" /> },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#0B1F3A] text-white shadow-lg border-b border-amber-500/30 no-print">
      {/* Top Sovereign Strip */}
      <div className="bg-[#071529] border-b border-white/10 px-3 sm:px-4 py-1.5 text-[11px] sm:text-xs">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2 text-emerald-300 font-medium">
            <BadgeCheck className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="sm:hidden">نقابة البحيرة • رواد الهندسة الرقمية</span>
            <span className="hidden sm:inline">نقابة المهندسين بالبحيرة — لجنة التحول الرقمي • مسابقة «رواد الهندسة الرقمية» (منظومة غير مالية • QR موقع رقمياً)</span>
          </div>
          <div className="flex items-center gap-2 text-slate-300">
            <ThemeSwitcher />
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                dbConnected ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30' : 'bg-amber-500/20 text-amber-300'
              }`}
            >
              {dbConnected ? 'قاعدة بيانات SQL متصلة ✓' : 'وضع المعاينة المحلي'}
            </span>
            <span className="hidden sm:inline">•</span>
            <span className="hidden sm:inline text-emerald-300 font-semibold">البحيرة (16 مركزاً)</span>
            <span className="hidden sm:inline">←</span>
            <span className="hidden sm:inline text-amber-300 font-semibold">توسع قومي (27 محافظة)</span>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <div className="max-w-7xl mx-auto px-4 py-3 flex flex-col lg:flex-row items-center justify-between gap-4">
        {/* Brand Identity + Quick Actions */}
        <div className="flex items-center gap-3 w-full lg:w-auto justify-between lg:justify-start">
          <div className="flex items-center gap-3">
            <SyndicateLogo className="w-14 h-12 shrink-0" />
            <div>
              <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-white leading-tight">
                نقابة المهندسين بالبحيرة
              </h1>
              <p className="text-[11px] text-slate-300 font-medium">
                {authUser ? `مرحباً، ${authUser.name}` : 'المنصة الرقمية المتكاملة لخدمات المهندس والأسرة'}
              </p>
            </div>
          </div>

          {/* Mobile/Compact Action Icons */}
          <div className="flex items-center gap-1.5 lg:hidden">
            {!isStandalone && (
              <button
                onClick={installPWA}
                className="flex items-center gap-1 px-2.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer transition shadow"
                title="تثبيت التطبيق على الهاتف"
              >
                <Download className="w-3.5 h-3.5" />
                <span>تثبيت</span>
              </button>
            )}
            <button
              onClick={() => window.dispatchEvent(new Event('open-ai-assistant'))}
              className="p-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/40 cursor-pointer transition"
              title="المساعد الذكي (AI)"
              aria-label="المساعد الذكي"
            >
              <Sparkles className="w-4 h-4" />
            </button>
            {onOpenNotifications && (
              <button
                onClick={onOpenNotifications}
                className="relative p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer transition"
                title="الإشعارات"
                aria-label="الإشعارات"
              >
                <Bell className="w-4 h-4" />
                {unreadNotifications > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadNotifications}
                  </span>
                )}
              </button>
            )}
            {onOpenEditProfile && (
              <button
                onClick={onOpenEditProfile}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-amber-300 cursor-pointer transition"
                title="تعديل الملف الشخصي"
                aria-label="تعديل الملف الشخصي"
              >
                <Edit3 className="w-4 h-4" />
              </button>
            )}
            {onLogout && (
              <button
                onClick={onLogout}
                className="p-2 rounded-xl bg-white/10 hover:bg-red-500/30 text-slate-200 cursor-pointer transition"
                title="تسجيل الخروج"
                aria-label="تسجيل الخروج"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Hierarchical Geo Switcher */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 bg-white/10 border border-white/15 rounded-xl px-3 py-2 sm:py-1.5 w-full lg:w-auto justify-center">
          <div className="flex items-center gap-1.5 text-amber-300 text-xs font-bold">
            <MapPin className="w-4 h-4 shrink-0" />
            <span>النطاق:</span>
          </div>
          <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
            <select
              aria-label="اختيار المحافظة"
              value={selectedGov}
              onChange={(e) => handleGovChange(e.target.value)}
              className="w-full sm:w-auto bg-[#071529] text-white text-xs font-semibold rounded-lg px-2 py-1.5 border border-white/20 focus:outline-none focus:border-amber-400 cursor-pointer"
            >
              {GOVERNORATES.map((g) => (
                <option key={g.id} value={g.name}>
                  محافظة {g.name}
                </option>
              ))}
            </select>
            <select
              aria-label="اختيار المركز أو المدينة"
              value={selectedCenter}
              onChange={(e) => setSelectedCenter(e.target.value)}
              className="w-full sm:w-auto bg-[#071529] text-emerald-300 text-xs font-semibold rounded-lg px-2 py-1.5 border border-white/20 focus:outline-none focus:border-emerald-400 cursor-pointer"
            >
              {currentGovObj.centers.map((c) => (
                <option key={c} value={c}>
                  مركز/مدينة {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 4 Integrated Interfaces Switcher + Desktop Actions */}
        <div className="flex items-center gap-2 w-full lg:w-auto">
          <nav aria-label="تبديل واجهات المنظومة" className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 flex-1 lg:flex-initial">
            {modes.map((m) => {
              const active = interfaceMode === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => setInterfaceMode(m.id)}
                  className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                    active
                      ? 'bg-emerald-700 text-white border-emerald-400 shadow-md'
                      : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/15'
                  }`}
                >
                  {m.icon}
                  <span className="truncate">{m.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Desktop Action Icons */}
          <div className="hidden lg:flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => window.dispatchEvent(new Event('open-ai-assistant'))}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/40 text-xs font-bold cursor-pointer transition"
              title="المساعد الذكي المسؤول (AI)"
            >
              <Sparkles className="w-4 h-4" />
              <span>AI</span>
            </button>
            {onOpenNotifications && (
              <button
                onClick={onOpenNotifications}
                className="relative p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer transition border border-white/10"
                title="الإشعارات"
                aria-label="الإشعارات"
              >
                <Bell className="w-4 h-4" />
                {unreadNotifications > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadNotifications}
                  </span>
                )}
              </button>
            )}
            {onOpenEditProfile && (
              <button
                onClick={onOpenEditProfile}
                className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-amber-300 cursor-pointer transition border border-white/10"
                title="تعديل بيانات المهندس والأسرة"
                aria-label="تعديل بيانات المهندس والأسرة"
              >
                <Edit3 className="w-4 h-4" />
              </button>
            )}
            {onLogout && (
              <button
                onClick={onLogout}
                className="p-2.5 rounded-xl bg-white/10 hover:bg-red-500/30 text-slate-200 cursor-pointer transition border border-white/10"
                title="تسجيل الخروج"
                aria-label="تسجيل الخروج"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
