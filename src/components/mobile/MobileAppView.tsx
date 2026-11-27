import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  QrCode,
  MapPin,
  Calendar,
  MessageCircle,
  ShieldCheck,
  Navigation,
  Percent,
  Phone,
  Download,
  Bell,
  Edit3,
  Globe,
  LogOut,
} from 'lucide-react';
import { useSyndicate } from '../../context/SyndicateContext';
import { SyndicateLogo } from '../SyndicateLogo';

interface MobileAppViewProps {
  unreadNotifications?: number;
  onOpenNotifications?: () => void;
  onOpenEditProfile?: () => void;
  onLogout?: () => void;
}

export const MobileAppView: React.FC<MobileAppViewProps> = ({
  unreadNotifications = 0,
  onOpenNotifications,
  onOpenEditProfile,
  onLogout,
}) => {
  const {
    engineer,
    vendors,
    events,
    selectedGov,
    selectedCenter,
    setInterfaceMode,
    buildWhatsAppLink,
    bookEventSeat,
    installPWA,
  } = useSyndicate();

  const [activeTab, setActiveTab] = useState<'qr' | 'nearby' | 'events'>('qr');
  const [selectedPersonIdx, setSelectedPersonIdx] = useState<number>(0);

  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: minimal-ui)').matches ||
    window.matchMedia?.('(display-mode: fullscreen)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;

  const isAppShell =
    isStandalone ||
    new URLSearchParams(window.location.search).get('mode') === 'mobile' ||
    new URLSearchParams(window.location.search).get('pwa') === '1' ||
    (() => {
      try {
        return sessionStorage.getItem('syndicate_pwa_mode') === 'mobile';
      } catch {
        return false;
      }
    })();

  const allPasses = [
    {
      name: engineer.name,
      relation: 'المهندس (العضو الأساسي)',
      qr: engineer.qrCode,
      sub: `قيد رقم: ${engineer.syndicateNumber} • ${engineer.division}`,
    },
    ...engineer.familyMembers.map((f) => ({
      name: f.name,
      relation: f.relation,
      qr: f.qrCode,
      sub: `تابع للمهندس قيد: ${engineer.syndicateNumber}`,
    })),
  ];

  const activePass = allPasses[selectedPersonIdx] || allPasses[0];

  const nearbyVendors = vendors.filter(
    (v) =>
      v.status === 'live' &&
      v.branches.some((b) => b.governorate === selectedGov && b.center === selectedCenter)
  );
  const fallbackGovVendors =
    nearbyVendors.length > 0
      ? nearbyVendors
      : vendors.filter((v) => v.status === 'live' && v.branches.some((b) => b.governorate === selectedGov));

  return (
    <div className="max-w-7xl mx-auto lg:px-4 lg:py-8 flex flex-col lg:flex-row items-center lg:items-start justify-center gap-8">
      {/* Side Explanation (Desktop Preview Only) */}
      <div className="hidden lg:block max-w-md space-y-4 text-right">
        <div className="inline-flex items-center gap-2 bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full text-xs font-bold">
          <ShieldCheck className="w-4 h-4" />
          <span>الواجهة الثانية: تطبيق الهاتف الذكي للأعضاء والأسرة</span>
        </div>
        <h2 className="text-2xl font-black text-slate-900">
          وصول سريع أثناء الحركة وإبراز بطاقات QR الفورية
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          صُمم تطبيق الهاتف ليضع بطاقات الخصم الرقمية لجميع أفراد الأسرة في متناول اليد، مع تحديد أقرب مقدمي الخدمات المعتمدين في <strong className="text-emerald-700">{selectedGov} — {selectedCenter}</strong>، وإتاحة الاستفسار الفوري عبر واتساب.
        </p>
        <div className="bg-white rounded-2xl p-4 border border-slate-200 text-xs text-slate-700 space-y-2 text-right">
          <div className="font-extrabold text-[#0B1F3A]">خصائص التطبيق التفاعلي (PWA):</div>
          <p>• التبديل الفوري بين بطاقة المهندس والزوجة والأبناء والوالدين.</p>
          <p>• عرض أقرب المستشفيات والصيدليات والمتاجر حسب المركز المختار.</p>
          <p>• قابل للتثبيت مباشرة على أندرويد وآيفون بدون متجر تطبيقات.</p>
        </div>
        <button
          onClick={installPWA}
          className="w-full lg:w-auto inline-flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-800 text-white px-5 py-3 rounded-2xl text-sm font-bold shadow-md cursor-pointer transition"
        >
          <Download className="w-4 h-4" />
          <span>تثبيت التطبيق على الهاتف (PWA)</span>
        </button>
      </div>

      {/* Interactive Smartphone Frame (Full-screen on mobile/PWA, framed on desktop) */}
      <div className="w-full lg:max-w-[390px] lg:bg-slate-900 lg:rounded-[44px] lg:p-3 lg:shadow-2xl lg:border-4 lg:border-slate-800 relative">
        {/* Notch (Desktop Preview Only) */}
        <div className="hidden lg:block w-32 h-5 bg-slate-900 rounded-b-2xl mx-auto absolute top-3 left-1/2 -translate-x-1/2 z-20" />

        {/* Screen */}
        <div
          className={`bg-slate-50 lg:rounded-[34px] ${
            isAppShell ? 'min-h-screen' : 'min-h-[calc(100vh-140px)]'
          } lg:min-h-0 lg:h-[680px] flex flex-col overflow-hidden relative`}
        >
          {/* App Status & Top Header */}
          <div className="bg-[#0B1F3A] text-white pt-5 lg:pt-8 pb-4 px-4 rounded-b-3xl shadow-md shrink-0">
            <div className="flex items-center justify-between text-xs mb-3">
              <div className="flex items-center gap-2">
                <SyndicateLogo className="w-8 h-7 rounded-lg p-0.5" />
                <span className="font-extrabold text-amber-300">نقابة المهندسين</span>
              </div>
              <div className="flex items-center gap-1.5">
                {isAppShell && onOpenNotifications && (
                  <button
                    onClick={onOpenNotifications}
                    className="relative p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                    title="الإشعارات"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    {unreadNotifications > 0 && (
                      <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-red-500 text-[9px] font-bold flex items-center justify-center">
                        {unreadNotifications}
                      </span>
                    )}
                  </button>
                )}
                {isAppShell && onOpenEditProfile && (
                  <button
                    onClick={onOpenEditProfile}
                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-amber-300 cursor-pointer"
                    title="تعديل البيانات"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                )}
                {isAppShell && (
                  <button
                    onClick={() => setInterfaceMode('portal')}
                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-emerald-300 cursor-pointer"
                    title="فتح البوابة الكاملة"
                  >
                    <Globe className="w-3.5 h-3.5" />
                  </button>
                )}
                {isAppShell && onLogout && (
                  <button
                    onClick={onLogout}
                    className="p-1.5 rounded-lg bg-white/10 hover:bg-red-500/30 text-slate-200 cursor-pointer"
                    title="تسجيل الخروج"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-sm font-bold">{engineer.name}</div>
                <div className="text-[11px] text-slate-300 flex items-center gap-1.5 mt-0.5">
                  <span>قيد: {engineer.syndicateNumber}</span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-0.5 text-emerald-300">
                    <MapPin className="w-3 h-3" />
                    {selectedGov} - {selectedCenter}
                  </span>
                </div>
              </div>
              {!isStandalone && (
                <button
                  onClick={installPWA}
                  className="lg:hidden inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-xl text-[11px] font-bold shadow cursor-pointer shrink-0 transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>تثبيت التطبيق</span>
                </button>
              )}
            </div>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {activeTab === 'qr' && (
              <div className="space-y-4">
                <div className="text-xs font-extrabold text-slate-700">اختر بطاقة فرد الأسرة:</div>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {allPasses.map((p, idx) => (
                    <button
                      key={p.qr}
                      onClick={() => setSelectedPersonIdx(idx)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold shrink-0 cursor-pointer transition ${
                        selectedPersonIdx === idx
                          ? 'bg-emerald-700 text-white shadow'
                          : 'bg-white text-slate-700 border border-slate-200'
                      }`}
                    >
                      {p.relation}
                    </button>
                  ))}
                </div>

                {/* Digital Pass Card */}
                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm text-center space-y-3">
                  <span className="inline-block bg-amber-100 text-amber-800 text-[11px] font-bold px-3 py-0.5 rounded-full">
                    {activePass.relation}
                  </span>
                  <h3 className="text-base font-extrabold text-slate-900">{activePass.name}</h3>
                  <p className="text-[11px] text-slate-500">{activePass.sub}</p>
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 inline-flex flex-col items-center">
                    <QRCodeSVG value={activePass.qr} size={150} level="M" />
                    <span className="mt-2 font-mono text-[10px] font-bold text-slate-700">{activePass.qr}</span>
                  </div>
                  <div className="text-[11px] font-bold text-emerald-700">
                    بطاقة سارية • أبرز الرمز للمتعاقد للخصم الفوري
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'nearby' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1">
                    <Navigation className="w-3.5 h-3.5 text-emerald-700" />
                    الأقرب في {selectedCenter} ({fallbackGovVendors.length})
                  </span>
                </div>
                {fallbackGovVendors.map((v) => {
                  const maxD = Math.max(...v.discounts.map((d) => d.discountPercent));
                  const branch =
                    v.branches.find((b) => b.governorate === selectedGov && b.center === selectedCenter) ||
                    v.branches.find((b) => b.governorate === selectedGov) ||
                    v.branches[0];
                  return (
                    <div key={v.id} className="bg-white rounded-2xl p-3.5 border border-slate-200 shadow-xs space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                            {v.category}
                          </span>
                          <h4 className="text-xs font-extrabold text-slate-900 mt-1">{v.name}</h4>
                        </div>
                        <span className="bg-emerald-700 text-white text-xs font-black px-2 py-1 rounded-lg flex items-center shrink-0">
                          {maxD}
                          <Percent className="w-3 h-3" />
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {branch.center}: {branch.address}
                      </p>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11px] text-slate-600 flex items-center gap-1 font-mono">
                          <Phone className="w-3 h-3" />
                          {branch.phone}
                        </span>
                        <a
                          href={buildWhatsAppLink(v.name, v.code)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 bg-[#25D366] text-white px-2.5 py-1 rounded-lg text-[10px] font-bold"
                        >
                          <MessageCircle className="w-3 h-3" />
                          <span>واتساب</span>
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {activeTab === 'events' && (
              <div className="space-y-3">
                <div className="text-xs font-extrabold text-slate-800">فعاليات اللجان القريبة</div>
                {events.map((ev) => (
                  <div key={ev.id} className="bg-white rounded-2xl p-3.5 border border-slate-200 shadow-xs space-y-2">
                    <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                      {ev.committeeName}
                    </span>
                    <h4 className="text-xs font-extrabold text-slate-900">{ev.title}</h4>
                    <p className="text-[11px] text-slate-500">
                      {ev.date} • {ev.time} • {ev.center}
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        onClick={() => bookEventSeat(ev.id)}
                        className="flex-1 bg-[#0B1F3A] text-white py-1.5 rounded-lg text-[11px] font-bold cursor-pointer"
                      >
                        احجز مقعدك
                      </button>
                      <a
                        href={buildWhatsAppLink(ev.title, ev.code)}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-lg bg-[#25D366] text-white"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bottom Tab Bar */}
          <div className="bg-white border-t border-slate-200 px-3 py-2 grid grid-cols-3 gap-1 shrink-0">
            <button
              onClick={() => setActiveTab('qr')}
              className={`flex flex-col items-center gap-0.5 py-1.5 rounded-xl text-[10px] font-bold cursor-pointer ${
                activeTab === 'qr' ? 'text-emerald-700 bg-emerald-50' : 'text-slate-500'
              }`}
            >
              <QrCode className="w-4 h-4" />
              <span>بطاقات QR</span>
            </button>
            <button
              onClick={() => setActiveTab('nearby')}
              className={`flex flex-col items-center gap-0.5 py-1.5 rounded-xl text-[10px] font-bold cursor-pointer ${
                activeTab === 'nearby' ? 'text-emerald-700 bg-emerald-50' : 'text-slate-500'
              }`}
            >
              <MapPin className="w-4 h-4" />
              <span>الأقرب لي</span>
            </button>
            <button
              onClick={() => setActiveTab('events')}
              className={`flex flex-col items-center gap-0.5 py-1.5 rounded-xl text-[10px] font-bold cursor-pointer ${
                activeTab === 'events' ? 'text-emerald-700 bg-emerald-50' : 'text-slate-500'
              }`}
            >
              <Calendar className="w-4 h-4" />
              <span>الفعاليات</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
