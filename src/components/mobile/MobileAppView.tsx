import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  QrCode,
  MapPin,
  Newspaper,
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
  Briefcase,
  BookOpen,
  MessageSquarePlus,
  Send,
  Vote,
} from 'lucide-react';
import { useSyndicate } from '../../context/SyndicateContext';
import { SyndicateLogo } from '../SyndicateLogo';
import { ThemeSwitcher } from '../ThemeSwitcher';
import { RemoteVotingCenter } from '../portal/RemoteVotingCenter';
import type { SupportTicket } from '../../types';

interface MobileAppViewProps {
  unreadNotifications?: number;
  onOpenNotifications?: () => void;
  onOpenEditProfile?: () => void;
  onLogout?: () => void;
}

type MobileTab = 'qr' | 'voting' | 'news' | 'nearby' | 'jobs' | 'library' | 'support';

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
    news,
    jobs,
    library,
    education,
    tickets,
    submitTicket,
    selectedGov,
    selectedCenter,
    setInterfaceMode,
    buildWhatsAppLink,
    bookEventSeat,
    installPWA,
  } = useSyndicate();

  const [activeTab, setActiveTab] = useState<MobileTab>('qr');
  const [selectedPersonIdx, setSelectedPersonIdx] = useState<number>(0);

  // نموذج الشكاوى والمقترحات داخل تطبيق الهاتف
  const [tktKind, setTktKind] = useState<SupportTicket['kind']>('inquiry');
  const [tktSubject, setTktSubject] = useState('');
  const [tktBody, setTktBody] = useState('');

  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;

  const isAppShell =
    isStandalone ||
    window.location.pathname.startsWith('/app') ||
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
      qr: engineer.qrSignature ? `${engineer.qrCode}|SIG:${engineer.qrSignature}` : engineer.qrCode,
      codeLabel: engineer.qrCode,
      sub: `قيد رقم: ${engineer.syndicateNumber} • ${engineer.division}`,
    },
    ...engineer.familyMembers.map((f) => ({
      name: f.name,
      relation: f.relation,
      qr: f.qrSignature ? `${f.qrCode}|SIG:${f.qrSignature}` : f.qrCode,
      codeLabel: f.qrCode,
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

  const downloadMobileResource = (title: string, code: string, desc: string) => {
    const text = `نقابة المهندسين بالبحيرة — تطبيق الهاتف الذكي\nالعنوان: ${title}\nالكود: ${code}\n\n${desc}\n`;
    const blob = new Blob(['\uFEFF' + text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${code}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleMobileTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tktSubject.trim() || !tktBody.trim()) return;
    const ok = await submitTicket({ kind: tktKind, subject: tktSubject.trim(), body: tktBody.trim() });
    if (ok) {
      setTktSubject('');
      setTktBody('');
    }
  };

  return (
    <div className="max-w-7xl mx-auto lg:px-4 lg:py-8 flex flex-col lg:flex-row items-center lg:items-start justify-center gap-8">
      {/* Side Explanation (Desktop Preview Only) */}
      <div className="hidden lg:block max-w-md space-y-4 text-right">
        <div className="inline-flex items-center gap-2 bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full text-xs font-bold">
          <ShieldCheck className="w-4 h-4" />
          <span>الواجهة الثانية: تطبيق الهاتف المحمول المتكامل (المادة الرابعة — ثانياً)</span>
        </div>
        <h2 className="text-2xl font-black text-slate-900">
          تطبيق هاتف ذكي (PWA) يغطي كافة خدمات العضو والأسرة
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          يعمل كتطبيق مستقل بمعزل عن المتصفح (`/app/`) ويرتبط لحظياً بقاعدة البيانات المركزية ولوحة التحكم في <strong className="text-emerald-700">{selectedGov} — {selectedCenter}</strong>.
        </p>
        <div className="bg-white rounded-2xl p-4 border border-slate-200 text-xs text-slate-700 space-y-1.5 text-right">
          <div className="font-extrabold text-[#0B1F3A]">الوظائف المنفذة فعلياً في تطبيق الهاتف:</div>
          <p>1. تسجيل الدخول بالبريد الإلكتروني وبطاقات QR الموقعة للأسرة.</p>
          <p>2. استعراض الأخبار والإعلانات واستقبال الإشعارات وحجز الفعاليات.</p>
          <p>3. الوصول إلى العروض والخصومات الأقرب جغرافياً.</p>
          <p>4. تصفح الوظائف وفرص التدريب المحدثة.</p>
          <p>5. تصفح وتحميل المواد المسموح بنشرها من المكتبة والتعليم.</p>
          <p>6. تقديم الاستفسارات والشكاوى والمقترحات ومتابعة الرد الرسمي.</p>
        </div>
        <button
          onClick={installPWA}
          className="w-full lg:w-auto inline-flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-800 text-white px-5 py-3 rounded-2xl text-sm font-bold shadow-md cursor-pointer transition"
        >
          <Download className="w-4 h-4" />
          <span>تثبيت التطبيق على الهاتف (PWA)</span>
        </button>
      </div>

      {/* Interactive Smartphone Frame */}
      <div className="w-full lg:max-w-[400px] lg:bg-slate-900 lg:rounded-[44px] lg:p-3 lg:shadow-2xl lg:border-4 lg:border-slate-800 relative">
        <div className="hidden lg:block w-32 h-5 bg-slate-900 rounded-b-2xl mx-auto absolute top-3 left-1/2 -translate-x-1/2 z-20" />

        <div
          className={`bg-slate-50 lg:rounded-[34px] ${
            isAppShell ? 'min-h-screen' : 'min-h-[calc(100vh-140px)]'
          } lg:min-h-0 lg:h-[700px] flex flex-col overflow-hidden relative`}
        >
          {/* App Header */}
          <div className="bg-[#0B1F3A] text-white pt-5 lg:pt-8 pb-3.5 px-4 rounded-b-3xl shadow-md shrink-0">
            <div className="flex items-center justify-between text-xs mb-2.5">
              <div className="flex items-center gap-2">
                <SyndicateLogo className="w-8 h-7 rounded-lg p-0.5" />
                <span className="font-extrabold text-amber-300">نقابة المهندسين بالبحيرة</span>
              </div>
              <div className="flex items-center gap-1.5">
                <ThemeSwitcher compact />
                {onOpenNotifications && (
                  <button
                    onClick={onOpenNotifications}
                    className="relative p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                    title="الإشعارات والتنبيهات"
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
                <div className="text-xs sm:text-sm font-bold">{engineer.name}</div>
                <div className="text-[10px] text-slate-300 flex items-center gap-1.5 mt-0.5">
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
                  className="lg:hidden inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1.5 rounded-xl text-[10px] font-bold shadow cursor-pointer shrink-0 transition"
                >
                  <Download className="w-3 h-3" />
                  <span>تثبيت</span>
                </button>
              )}
            </div>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5">
            {/* TAB 1: QR Passes */}
            {activeTab === 'qr' && (
              <div className="space-y-3.5">
                <div className="text-xs font-extrabold text-slate-700">اختر بطاقة الهوية الرقمية:</div>
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {allPasses.map((p, idx) => (
                    <button
                      key={p.codeLabel}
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

                <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm text-center space-y-2.5">
                  <span className="inline-block bg-amber-100 text-amber-800 text-[11px] font-bold px-3 py-0.5 rounded-full">
                    {activePass.relation}
                  </span>
                  <h3 className="text-sm font-extrabold text-slate-900">{activePass.name}</h3>
                  <p className="text-[11px] text-slate-500">{activePass.sub}</p>
                  <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 inline-flex flex-col items-center">
                    <QRCodeSVG value={activePass.qr} size={142} level="M" />
                    <span className="mt-2 font-mono text-[10px] font-bold text-slate-700">{activePass.codeLabel}</span>
                  </div>
                  <div className="text-[11px] font-bold text-emerald-700">
                    بطاقة موقعة رقمياً • أبرز الرمز للخصم الفوري
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: News & Events */}
            {activeTab === 'news' && (
              <div className="space-y-3">
                <div className="text-xs font-extrabold text-slate-800">أحدث الأخبار والإعلانات ({news.length})</div>
                {news.map((n) => (
                  <div key={n.id} className="bg-white rounded-2xl p-3 border border-slate-200 shadow-xs space-y-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="bg-[#0B1F3A] text-amber-300 px-2 py-0.5 rounded-full font-bold">{n.category}</span>
                      <span className="text-slate-400">{n.date}</span>
                    </div>
                    <h4 className="text-xs font-extrabold text-slate-900">{n.title}</h4>
                    <p className="text-[11px] text-slate-600 leading-relaxed">{n.summary}</p>
                  </div>
                ))}

                <div className="text-xs font-extrabold text-slate-800 pt-1">الفعاليات والحفلات والندوات ({events.length})</div>
                {events.map((ev) => (
                  <div key={ev.id} className="bg-white rounded-2xl p-3 border border-slate-200 shadow-xs space-y-1.5">
                    <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                      {ev.committeeName}
                    </span>
                    <h4 className="text-xs font-extrabold text-slate-900">{ev.title}</h4>
                    <p className="text-[11px] text-slate-500">{ev.date} • {ev.time} • {ev.center}</p>
                    <button
                      onClick={() => bookEventSeat(ev.id)}
                      className="w-full bg-[#0B1F3A] text-white py-1.5 rounded-lg text-[11px] font-bold cursor-pointer"
                    >
                      احجز مقعدك مجاناً ({ev.seatsTotal - ev.seatsBooked} متاح)
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* TAB 3: Nearby Discounts */}
            {activeTab === 'nearby' && (
              <div className="space-y-3">
                <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1">
                  <Navigation className="w-3.5 h-3.5 text-emerald-700" />
                  العروض والخصومات في {selectedCenter} ({fallbackGovVendors.length})
                </span>
                {fallbackGovVendors.map((v) => {
                  const maxD = Math.max(...v.discounts.map((d) => d.discountPercent));
                  const branch =
                    v.branches.find((b) => b.governorate === selectedGov && b.center === selectedCenter) ||
                    v.branches[0];
                  return (
                    <div key={v.id} className="bg-white rounded-2xl p-3 border border-slate-200 shadow-xs space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                            {v.category}
                          </span>
                          <h4 className="text-xs font-extrabold text-slate-900 mt-1">{v.name}</h4>
                        </div>
                        <span className="bg-emerald-700 text-white text-xs font-black px-2 py-1 rounded-lg flex items-center shrink-0">
                          {maxD}<Percent className="w-3 h-3" />
                        </span>
                      </div>
                      {branch && <p className="text-[11px] text-slate-500">{branch.center}: {branch.address}</p>}
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11px] text-slate-600 flex items-center gap-1 font-mono">
                          <Phone className="w-3 h-3" />
                          {branch?.phone || v.contactPhone}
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

            {/* TAB 4: Jobs & Training */}
            {activeTab === 'jobs' && (
              <div className="space-y-3">
                <div className="text-xs font-extrabold text-slate-800">الوظائف وفرص التدريب ({jobs.length})</div>
                {jobs.map((j) => (
                  <div key={j.id} className="bg-white rounded-2xl p-3 border border-slate-200 shadow-xs space-y-1.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full">{j.kind}</span>
                      <span className="text-slate-400">حتى {j.deadline}</span>
                    </div>
                    <h4 className="text-xs font-extrabold text-slate-900">{j.title}</h4>
                    <p className="text-[11px] font-bold text-emerald-700">{j.organization}</p>
                    <p className="text-[11px] text-slate-600">{j.requirements}</p>
                    <a
                      href={buildWhatsAppLink(j.title, j.code)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 bg-[#0B1F3A] text-white px-3 py-1.5 rounded-lg text-[10px] font-bold"
                    >
                      <span>التقديم / الاستفسار</span>
                    </a>
                  </div>
                ))}
              </div>
            )}

            {/* TAB 5: Library & Education Downloads */}
            {activeTab === 'library' && (
              <div className="space-y-3">
                <div className="text-xs font-extrabold text-slate-800">المكتبة الرقمية والمواد التعليمية</div>
                {library.map((item) => {
                  const canDl = item.downloadable !== false && item.type !== 'كود هندسي';
                  return (
                    <div key={item.id} className="bg-white rounded-2xl p-3 border border-slate-200 shadow-xs space-y-1.5">
                      <span className="text-[10px] font-bold bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-full">
                        {item.type}
                      </span>
                      <h4 className="text-xs font-extrabold text-slate-900">{item.title}</h4>
                      <p className="text-[11px] text-slate-600">{item.description}</p>
                      {canDl && (
                        <button
                          type="button"
                          onClick={() => downloadMobileResource(item.title, item.code, item.description)}
                          className="inline-flex items-center gap-1 bg-emerald-700 text-white px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer"
                        >
                          <Download className="w-3 h-3" />
                          <span>تحميل المادة</span>
                        </button>
                      )}
                    </div>
                  );
                })}
                {education.map((ed) => (
                  <div key={ed.id} className="bg-white rounded-2xl p-3 border border-amber-200 shadow-xs space-y-1.5">
                    <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                      تعليم الأبناء — {ed.stage}
                    </span>
                    <h4 className="text-xs font-extrabold text-slate-900">{ed.title}</h4>
                    <p className="text-[11px] text-slate-600">{ed.description}</p>
                    <button
                      type="button"
                      onClick={() => downloadMobileResource(ed.title, ed.code, ed.description)}
                      className="inline-flex items-center gap-1 bg-[#0B1F3A] text-white px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer"
                    >
                      <Download className="w-3 h-3" />
                      <span>تحميل الملخص</span>
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* TAB 6: Support, Complaints & Suggestions */}
            {activeTab === 'voting' && <RemoteVotingCenter compact />}

            {activeTab === 'support' && (
              <div className="space-y-3">
                <form onSubmit={handleMobileTicket} className="bg-white rounded-2xl p-3.5 border border-slate-200 shadow-xs space-y-2.5">
                  <div className="text-xs font-extrabold text-slate-900">تقديم استفسار أو شكوى أو مقترح</div>
                  <select
                    value={tktKind}
                    onChange={(e) => setTktKind(e.target.value as SupportTicket['kind'])}
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs bg-slate-50"
                  >
                    <option value="inquiry">استفسار نقابي</option>
                    <option value="complaint">شكوى رسمية</option>
                    <option value="suggestion">مقترح تطويري</option>
                  </select>
                  <input
                    type="text"
                    required
                    value={tktSubject}
                    onChange={(e) => setTktSubject(e.target.value)}
                    placeholder="عنوان الموضوع..."
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs bg-slate-50"
                  />
                  <textarea
                    required
                    rows={3}
                    value={tktBody}
                    onChange={(e) => setTktBody(e.target.value)}
                    placeholder="التفاصيل..."
                    className="w-full rounded-xl border border-slate-300 p-2.5 text-xs bg-slate-50"
                  />
                  <button
                    type="submit"
                    className="w-full bg-emerald-700 text-white py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>إرسال للنقابة</span>
                  </button>
                </form>

                {/* Android APK / TWA Packaging & Push Quick Actions */}
                <div className="bg-gradient-to-l from-[#0B1F3A] to-emerald-900 text-white rounded-2xl p-3.5 space-y-2">
                  <div className="text-xs font-black">تثبيت التطبيق وحزمة Android APK (TWA / Capacitor)</div>
                  <p className="text-[10px] text-emerald-100 leading-relaxed">
                    التطبيق جاهز للتثبيت الفوري كـ PWA مع إشعارات Web Push، ومهيأ للتغليف كـ Android APK لمتجر Google Play عبر <span className="font-mono">capacitor.config.ts</span> و <span className="font-mono">assetlinks.json</span>.
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={installPWA}
                      className="flex-1 bg-amber-400 text-[#0B1F3A] py-1.5 rounded-xl text-[11px] font-black cursor-pointer"
                    >
                      تثبيت على الهاتف الآن
                    </button>
                    <button
                      type="button"
                      onClick={() => window.dispatchEvent(new CustomEvent('open-ai-assistant'))}
                      className="flex-1 bg-white/15 text-white py-1.5 rounded-xl text-[11px] font-bold cursor-pointer"
                    >
                      المساعد الصوتي AI 🎙️
                    </button>
                  </div>
                </div>

                {/* Quick Access to Social Welfare Services (Halls, Ramadan, Mobile Bundles, Hajj/Umrah, Telegrams) */}
                <button
                  type="button"
                  onClick={() => setInterfaceMode('portal')}
                  className="w-full text-right bg-amber-50 border border-amber-200 rounded-2xl p-3 text-xs font-extrabold text-amber-950 cursor-pointer hover:bg-amber-100 transition"
                >
                  🎁 القاعات • بونات رمضان • باقات الموبايل • الحج والعمرة • برقيات التهنئة والمواساة ←
                </button>

                <div className="text-xs font-extrabold text-slate-800">رسائلي السابقة ({tickets.length})</div>
                {tickets.map((t) => (
                  <div key={t.id} className="bg-white rounded-2xl p-3 border border-slate-200 text-[11px] space-y-1">
                    <div className="font-extrabold text-slate-900">{t.subject}</div>
                    <p className="text-slate-600">{t.body}</p>
                    {t.response && (
                      <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg p-2 mt-1">
                        <strong>رد النقابة:</strong> {t.response}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 7-Item Mobile Bottom Navigation Bar */}
          <div className="bg-white border-t border-slate-200 px-1 py-1.5 grid grid-cols-7 gap-0.5 shrink-0">
            {[
              { id: 'qr' as MobileTab, label: 'QR', icon: <QrCode className="w-4 h-4" /> },
              { id: 'voting' as MobileTab, label: 'التصويت', icon: <Vote className="w-4 h-4" /> },
              { id: 'news' as MobileTab, label: 'الأخبار', icon: <Newspaper className="w-4 h-4" /> },
              { id: 'nearby' as MobileTab, label: 'العروض', icon: <MapPin className="w-4 h-4" /> },
              { id: 'jobs' as MobileTab, label: 'الوظائف', icon: <Briefcase className="w-4 h-4" /> },
              { id: 'library' as MobileTab, label: 'المكتبة', icon: <BookOpen className="w-4 h-4" /> },
              { id: 'support' as MobileTab, label: 'تواصل', icon: <MessageSquarePlus className="w-4 h-4" /> },
            ].map((tb) => (
              <button
                key={tb.id}
                onClick={() => setActiveTab(tb.id)}
                className={`flex flex-col items-center gap-0.5 py-1.5 rounded-xl text-[9px] font-extrabold cursor-pointer ${
                  activeTab === tb.id ? 'text-emerald-700 bg-emerald-50' : 'text-slate-500'
                }`}
              >
                {tb.icon}
                <span>{tb.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
