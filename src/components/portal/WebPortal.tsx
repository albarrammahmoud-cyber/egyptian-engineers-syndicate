import React, { useEffect, useState } from 'react';
import {
  Home,
  QrCode,
  Percent,
  Users,
  GraduationCap,
  Library,
  Briefcase,
  Hammer,
  Plane,
  ArrowLeft,
  ShieldCheck,
  MapPin,
  Building2,
  TrendingUp,
  MessageSquarePlus,
  Search,
  X,
  Map as MapIcon,
  Sparkles,
  Calculator,
  Award,
  CreditCard,
  Vote,
  Gift,
} from 'lucide-react';
import { useSyndicate } from '../../context/SyndicateContext';
import { PortalSection, SearchResultItem } from '../../types';
import { FamilyDigitalID } from './FamilyDigitalID';
import { DiscountsDirectory } from './DiscountsDirectory';
import { BeheiraInteractiveMap } from './BeheiraInteractiveMap';
import { RemoteVotingCenter } from './RemoteVotingCenter';
import { SyndicateMemberServices } from './SyndicateMemberServices';
import { CommitteesAndMedia } from './CommitteesAndMedia';
import { EducationPlatform } from './EducationPlatform';
import { DigitalLibrary } from './DigitalLibrary';
import { JobsPortal, TendersPortal } from './JobsAndTenders';
import { CareerSkillMatcher } from './CareerSkillMatcher';
import { SalaryGuide } from './SalaryGuide';
import { SyndicateCalculator } from './SyndicateCalculator';
import { CertificatesCenter } from './CertificatesCenter';
import { OnlinePaymentsCenter } from './OnlinePaymentsCenter';
import { SocialAndVolunteering } from './SocialAndVolunteering';
import { InquiriesAndComplaints } from './InquiriesAndComplaints';

export const WebPortal: React.FC = () => {
  const {
    portalSection,
    setPortalSection,
    selectedGov,
    selectedCenter,
    vendors,
    events,
    news,
    jobs,
    engineer,
    setInterfaceMode,
  } = useSyndicate();

  const [globalQuery, setGlobalQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResultItem[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    const q = globalQuery.trim();
    if (q.length < 2) {
      setSearchResults([]);
      return;
    }
    let active = true;
    setSearching(true);
    const timer = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(q)}`)
        .then((r) => (r.ok ? r.json() : []))
        .then((res) => {
          if (active && Array.isArray(res)) setSearchResults(res);
        })
        .catch(() => {
          if (active) setSearchResults([]);
        })
        .finally(() => {
          if (active) setSearching(false);
        });
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [globalQuery]);

  const navItems: { id: PortalSection; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'الرئيسية', icon: <Home className="w-4 h-4" /> },
    { id: 'family', label: 'الهوية والأسرة (QR)', icon: <QrCode className="w-4 h-4" /> },
    { id: 'discounts', label: 'العروض والخصومات', icon: <Percent className="w-4 h-4" /> },
    { id: 'map', label: 'خريطة البحيرة GIS', icon: <MapIcon className="w-4 h-4" /> },
    { id: 'voting', label: 'التصويت الإلكتروني', icon: <Vote className="w-4 h-4" /> },
    { id: 'member_services', label: 'القاعات والرفاهية والبرقيات', icon: <Gift className="w-4 h-4" /> },
    { id: 'committees', label: 'الأخبار واللجان', icon: <Users className="w-4 h-4" /> },
    { id: 'education', label: 'التعليم والمعلم الذكي', icon: <GraduationCap className="w-4 h-4" /> },
    { id: 'library', label: 'المكتبة الرقمية', icon: <Library className="w-4 h-4" /> },
    { id: 'jobs', label: 'الوظائف والتدريب', icon: <Briefcase className="w-4 h-4" /> },
    { id: 'career_ai', label: 'مطابق الوظائف AI', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'salaries', label: 'دليل الرواتب', icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'calculator', label: 'حاسبة النقابة', icon: <Calculator className="w-4 h-4" /> },
    { id: 'certificates', label: 'الشهادات QR', icon: <Award className="w-4 h-4" /> },
    { id: 'payments', label: 'المدفوعات أونلاين', icon: <CreditCard className="w-4 h-4" /> },
    { id: 'tenders', label: 'المناقصات B2B', icon: <Hammer className="w-4 h-4" /> },
    { id: 'social', label: 'الرحلات والتطوع', icon: <Plane className="w-4 h-4" /> },
    { id: 'inquiries', label: 'الشكاوى والمقترحات', icon: <MessageSquarePlus className="w-4 h-4" /> },
  ];

  const liveGovVendors = vendors.filter(
    (v) => v.status === 'live' && v.branches.some((b) => b.governorate === selectedGov)
  );
  const centerVendors = liveGovVendors.filter((v) =>
    v.branches.some((b) => b.governorate === selectedGov && b.center === selectedCenter)
  );

  return (
    <div className="w-full max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-6 space-y-5 overflow-x-hidden">
      {/* Unified Smart Search Bar across all Portal Services (Article 4 - First) */}
      <div className="relative no-print">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs px-4 py-2.5 flex items-center gap-3">
          <Search className="w-5 h-5 text-emerald-700 shrink-0" />
          <input
            type="search"
            value={globalQuery}
            onChange={(e) => setGlobalQuery(e.target.value)}
            placeholder="البحث الذكي الموحد في جميع خدمات النقابة (أخبار، لجان، مستشفيات، وظائف، أكواد، تعليم، رحلات)..."
            aria-label="البحث الذكي الشامل في المنصة"
            className="w-full text-xs sm:text-sm bg-transparent focus:outline-none text-slate-800 placeholder:text-slate-400"
          />
          {globalQuery && (
            <button
              type="button"
              onClick={() => { setGlobalQuery(''); setSearchResults([]); }}
              aria-label="مسح البحث"
              className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {globalQuery.trim().length >= 2 && (
          <div className="mt-2 bg-white rounded-2xl border border-emerald-600/30 shadow-xl p-3 space-y-2 max-h-80 overflow-y-auto">
            <div className="text-[11px] font-bold text-slate-500 px-2 flex items-center justify-between">
              <span>نتائج البحث الموحد عن «{globalQuery}»</span>
              <span>{searching ? 'جارٍ البحث...' : `${searchResults.length} نتيجة`}</span>
            </div>
            {searchResults.length === 0 && !searching ? (
              <div className="text-xs text-slate-500 p-3 text-center">
                لا توجد نتائج مطابقة مباشرة — يمكنك سؤال المساعد الذكي (AI) في أسفل الشاشة.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {searchResults.map((item) => (
                  <button
                    key={`${item.section}-${item.id}`}
                    type="button"
                    onClick={() => {
                      setPortalSection(item.section);
                      setGlobalQuery('');
                      setSearchResults([]);
                    }}
                    className="text-right p-3 rounded-xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/40 transition cursor-pointer flex items-start justify-between gap-2"
                  >
                    <div>
                      <span className="inline-block text-[10px] font-bold bg-[#0B1F3A] text-amber-300 px-2 py-0.5 rounded-full mb-1">
                        {item.sectionLabel}
                      </span>
                      <div className="text-xs font-extrabold text-slate-900">{item.title}</div>
                      <div className="text-[11px] text-slate-500">{item.subtitle}</div>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400 shrink-0">{item.code}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Sub-navigation bar */}
      <div className="bg-white rounded-2xl p-2 border border-slate-200 shadow-xs overflow-x-auto no-print">
        <div className="flex items-center gap-1 min-w-max">
          {navItems.map((item) => {
            const active = portalSection === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setPortalSection(item.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  active
                    ? 'bg-[#0B1F3A] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Section */}
      {portalSection === 'home' && (
        <div className="space-y-6">
          {/* Institutional Hero */}
          <div className="bg-[#0B1F3A] bg-engineering-grid text-white rounded-3xl p-5 sm:p-7 lg:p-8 shadow-xl border border-amber-500/20 relative overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center relative z-10">
              <div className="lg:col-span-8 space-y-4">
                <div className="inline-flex items-center gap-2 bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 px-3 py-1 rounded-full text-xs font-bold">
                  <ShieldCheck className="w-4 h-4 text-amber-400" />
                  <span>نقابة المهندسين بالبحيرة — لجنة التحول الرقمي • مسابقة «رواد الهندسة الرقمية»</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-black leading-snug">
                  أهلاً بك، {engineer.name}
                  <span className="block text-amber-300 text-base sm:text-lg font-bold mt-1">
                    النطاق الجغرافي النشط: محافظة {selectedGov} ← مركز/مدينة {selectedCenter}
                  </span>
                </h2>
                <p className="text-slate-300 text-xs sm:text-sm leading-relaxed max-w-2xl">
                  منظومة رقمية متكاملة قابلة للتوسع القومي تخدم المهندس وأسرته عبر الموقع الإلكتروني، وتطبيق الهاتف (PWA)، وقاعدة البيانات العلائقية الموحدة، ولوحة التحكم المركزية، مع توظيف الذكاء الاصطناعي المسؤول وحماية الخصوصية.
                </p>
                <div className="flex flex-wrap gap-2.5 pt-1">
                  <button
                    onClick={() => setPortalSection('family')}
                    className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold shadow cursor-pointer transition"
                  >
                    <QrCode className="w-4 h-4" />
                    <span>بطاقات QR الموقعة للأسرة</span>
                  </button>
                  <button
                    onClick={() => setPortalSection('discounts')}
                    className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold shadow cursor-pointer transition"
                  >
                    <Percent className="w-4 h-4" />
                    <span>عروض وخصومات {selectedCenter}</span>
                  </button>
                  <button
                    onClick={() => setPortalSection('salaries')}
                    className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-amber-200 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border border-amber-400/30 cursor-pointer transition"
                  >
                    <TrendingUp className="w-4 h-4" />
                    <span>دليل الرواتب الاسترشادي</span>
                  </button>
                  <button
                    onClick={() => setInterfaceMode('mobile')}
                    className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border border-white/20 cursor-pointer transition"
                  >
                    <span>معاينة تطبيق الهاتف</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Live KPI Summary Card */}
              <div className="lg:col-span-4 grid grid-cols-2 gap-3">
                <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-2xl p-4">
                  <div className="text-xs text-slate-300">عروض معتمدة في {selectedGov}</div>
                  <div className="text-2xl font-black text-amber-300 mt-1">{liveGovVendors.length}</div>
                  <div className="text-[11px] text-emerald-300 mt-0.5">{centerVendors.length} في {selectedCenter}</div>
                </div>
                <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-2xl p-4">
                  <div className="text-xs text-slate-300">بطاقات الأسرة</div>
                  <div className="text-2xl font-black text-white mt-1">{engineer.familyMembers.length + 1}</div>
                  <div className="text-[11px] text-emerald-300 mt-0.5">موقعة رقمياً (HMAC)</div>
                </div>
                <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-2xl p-4">
                  <div className="text-xs text-slate-300">أخبار وفعاليات سارية</div>
                  <div className="text-2xl font-black text-white mt-1">{news.length + events.length}</div>
                  <div className="text-[11px] text-amber-300 mt-0.5">{jobs.length} فرص عمل وتدريب</div>
                </div>
                <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-2xl p-4">
                  <div className="text-xs text-slate-300">التغطية والتوسع</div>
                  <div className="text-2xl font-black text-emerald-300 mt-1">16 / 27</div>
                  <div className="text-[11px] text-slate-300 mt-0.5">مركز بالبحيرة / محافظة</div>
                </div>
              </div>
            </div>
          </div>

          {/* 10 Modular Services Directory Grid */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-emerald-700" />
                <span>الخدمات والوحدات العشر المتكاملة للبوابة الإلكترونية (تصميم معياري قابل للتوسع)</span>
              </h3>
              <span className="text-xs text-slate-500 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-emerald-700" />
                النطاق النشط: {selectedGov} - {selectedCenter}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
              {[
                {
                  id: 'family' as PortalSection,
                  title: '1. الهوية الرقمية والأسرة',
                  desc: 'إدارة ملف الأسرة وإصدار بطاقات QR الموقعة رقمياً.',
                  icon: <QrCode className="w-5 h-5 text-emerald-700" />,
                },
                {
                  id: 'discounts' as PortalSection,
                  title: '2. العروض والخصومات',
                  desc: 'دليل التعاقدات الطبية والتجارية مع آلية إيقاف المنتهي.',
                  icon: <Percent className="w-5 h-5 text-amber-600" />,
                },
                {
                  id: 'committees' as PortalSection,
                  title: '3. الأخبار وأقسام اللجان',
                  desc: 'المركز الإعلامي، صفحات اللجان المستقلة، وحجز الفعاليات.',
                  icon: <Users className="w-5 h-5 text-emerald-700" />,
                },
                {
                  id: 'education' as PortalSection,
                  title: '4. التعليم والمعلم الذكي',
                  desc: 'مراجعات دراسية وأداة AI لشرح الدروس والأسئلة بحماية للأطفال.',
                  icon: <GraduationCap className="w-5 h-5 text-amber-600" />,
                },
                {
                  id: 'library' as PortalSection,
                  title: '5. المكتبة الرقمية',
                  desc: 'الأكواد والمراجع المصنفة مع مراعاة حقوق النشر والتنزيل.',
                  icon: <Library className="w-5 h-5 text-emerald-700" />,
                },
                {
                  id: 'jobs' as PortalSection,
                  title: '6. الوظائف والتدريب',
                  desc: 'فرص العمل والتدريب الصيفي والمنح وفق سياسة تحقق النقابة.',
                  icon: <Briefcase className="w-5 h-5 text-amber-600" />,
                },
                {
                  id: 'salaries' as PortalSection,
                  title: '7. دليل الرواتب المهنية',
                  desc: 'الوسيط والمتوسط والنطاق التقريبي للأجور بإفصاح منهجي كامل.',
                  icon: <TrendingUp className="w-5 h-5 text-emerald-700" />,
                },
                {
                  id: 'tenders' as PortalSection,
                  title: '8. المناقصات والتعاون B2B',
                  desc: 'مناقصات الجهات وساحة التعاون بين المكاتب الهندسية.',
                  icon: <Hammer className="w-5 h-5 text-amber-600" />,
                },
                {
                  id: 'social' as PortalSection,
                  title: '9. الرحلات والتطوع',
                  desc: 'الرحلات العائلية وخصومات الأندية والقوافل التطوعية.',
                  icon: <Plane className="w-5 h-5 text-emerald-700" />,
                },
                {
                  id: 'inquiries' as PortalSection,
                  title: '10. الشكاوى والمقترحات',
                  desc: 'إرسال الاستفسارات والشكاوى والمقترحات ومتابعة رد النقابة.',
                  icon: <MessageSquarePlus className="w-5 h-5 text-amber-600" />,
                },
                {
                  id: 'map' as PortalSection,
                  title: '11. خريطة البحيرة التفاعلية (GIS)',
                  desc: 'استعراض مواقع المستشفيات والمتعاقدين على خريطة 16 مركزاً وفتح Google Maps.',
                  icon: <MapIcon className="w-5 h-5 text-emerald-700" />,
                },
                {
                  id: 'career_ai' as PortalSection,
                  title: '12. مطابق الوظائف والمهارات AI',
                  desc: 'تحليل مسارك المهني وتقدير راتبك وترشيح الوظائف والدورات بالذكاء الاصطناعي.',
                  icon: <Sparkles className="w-5 h-5 text-indigo-700" />,
                },
                {
                  id: 'calculator' as PortalSection,
                  title: '13. حاسبة خدمات النقابة الذكية',
                  desc: 'حساب الاشتراك السنوي، الرعاية الصحية للأسرة، المعاش، وصافي التوفير.',
                  icon: <Calculator className="w-5 h-5 text-amber-600" />,
                },
                {
                  id: 'certificates' as PortalSection,
                  title: '14. الشهادات الرقمية الموثقة (QR)',
                  desc: 'إصدار شهادات حضور موقعة رقمياً بـ HMAC-SHA256 قابلة للتحقق الفوري.',
                  icon: <Award className="w-5 h-5 text-emerald-700" />,
                },
                {
                  id: 'payments' as PortalSection,
                  title: '15. بوابة الدفع الإلكتروني للخدمات والأنشطة',
                  desc: 'سداد الدورات، الرحلات، القاعات، بونات رمضان، باقات الموبايل، والحج والعمرة عبر Fawry و Paymob و InstaPay.',
                  icon: <CreditCard className="w-5 h-5 text-[#0B1F3A]" />,
                },
                {
                  id: 'voting' as PortalSection,
                  title: '16. التصويت الإلكتروني السري عن بُعد',
                  desc: 'انتخابات النقابة العامة والفرعية والتجديد النصفي عبر هاتف العضو بتشفير AES-256-GCM.',
                  icon: <Vote className="w-5 h-5 text-emerald-700" />,
                },
                {
                  id: 'member_services' as PortalSection,
                  title: '17. القاعات، رمضان، الباقات، الحج والعمرة والبرقيات',
                  desc: 'حجز قاعات الأفراح والسبوع، بونات رمضان، باقات الموبايل، الحج والعمرة، وبرقيات التهنئة والمواساة.',
                  icon: <Gift className="w-5 h-5 text-amber-600" />,
                },
              ].map((card) => (
                <button
                  key={card.id}
                  onClick={() => setPortalSection(card.id)}
                  className="text-right bg-white rounded-2xl p-4 border border-slate-200 shadow-xs hover:border-emerald-600 hover:shadow-md transition cursor-pointer flex flex-col justify-between gap-2.5 group"
                >
                  <div className="space-y-1.5">
                    <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center group-hover:bg-emerald-50 transition">
                      {card.icon}
                    </div>
                    <h4 className="text-xs sm:text-sm font-extrabold text-slate-900">{card.title}</h4>
                    <p className="text-[11px] text-slate-600 leading-relaxed">{card.desc}</p>
                  </div>
                  <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                    <span>فتح القسم</span>
                    <ArrowLeft className="w-3 h-3 group-hover:-translate-x-1 transition" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {portalSection === 'family' && <FamilyDigitalID />}
      {portalSection === 'discounts' && <DiscountsDirectory />}
      {portalSection === 'map' && <BeheiraInteractiveMap />}
      {portalSection === 'voting' && <RemoteVotingCenter />}
      {portalSection === 'member_services' && <SyndicateMemberServices />}
      {portalSection === 'committees' && <CommitteesAndMedia />}
      {portalSection === 'education' && <EducationPlatform />}
      {portalSection === 'library' && <DigitalLibrary />}
      {portalSection === 'jobs' && <JobsPortal />}
      {portalSection === 'career_ai' && <CareerSkillMatcher />}
      {portalSection === 'salaries' && <SalaryGuide />}
      {portalSection === 'calculator' && <SyndicateCalculator />}
      {portalSection === 'certificates' && <CertificatesCenter />}
      {portalSection === 'payments' && <OnlinePaymentsCenter />}
      {portalSection === 'tenders' && <TendersPortal />}
      {portalSection === 'social' && <SocialAndVolunteering />}
      {portalSection === 'inquiries' && <InquiriesAndComplaints />}
    </div>
  );
};
