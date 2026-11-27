import React from 'react';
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
} from 'lucide-react';
import { useSyndicate } from '../../context/SyndicateContext';
import { PortalSection } from '../../types';
import { FamilyDigitalID } from './FamilyDigitalID';
import { DiscountsDirectory } from './DiscountsDirectory';
import { CommitteesAndMedia } from './CommitteesAndMedia';
import { EducationPlatform } from './EducationPlatform';
import { DigitalLibrary } from './DigitalLibrary';
import { JobsPortal, TendersPortal } from './JobsAndTenders';
import { SocialAndVolunteering } from './SocialAndVolunteering';

export const WebPortal: React.FC = () => {
  const {
    portalSection,
    setPortalSection,
    selectedGov,
    selectedCenter,
    vendors,
    events,
    engineer,
    setInterfaceMode,
  } = useSyndicate();

  const navItems: { id: PortalSection; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'الرئيسية', icon: <Home className="w-4 h-4" /> },
    { id: 'family', label: 'الهوية والأسرة (QR)', icon: <QrCode className="w-4 h-4" /> },
    { id: 'discounts', label: 'الخصومات والموردين', icon: <Percent className="w-4 h-4" /> },
    { id: 'committees', label: 'اللجان والإعلام', icon: <Users className="w-4 h-4" /> },
    { id: 'education', label: 'المنصة التعليمية', icon: <GraduationCap className="w-4 h-4" /> },
    { id: 'library', label: 'المكتبة الرقمية', icon: <Library className="w-4 h-4" /> },
    { id: 'jobs', label: 'التوظيف والمنح', icon: <Briefcase className="w-4 h-4" /> },
    { id: 'tenders', label: 'المناقصات B2B', icon: <Hammer className="w-4 h-4" /> },
    { id: 'social', label: 'الرحلات والتطوع', icon: <Plane className="w-4 h-4" /> },
  ];

  const liveGovVendors = vendors.filter(
    (v) => v.status === 'live' && v.branches.some((b) => b.governorate === selectedGov)
  );
  const centerVendors = liveGovVendors.filter((v) =>
    v.branches.some((b) => b.governorate === selectedGov && b.center === selectedCenter)
  );

  return (
    <div className="w-full max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-6 space-y-5 sm:space-y-6 overflow-x-hidden">
      {/* Sub-navigation bar */}
      <div className="bg-white rounded-2xl p-2 border border-slate-200 shadow-xs overflow-x-auto no-print">
        <div className="flex items-center gap-1 min-w-max">
          {navItems.map((item) => {
            const active = portalSection === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setPortalSection(item.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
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
          <div className="bg-[#0B1F3A] bg-engineering-grid text-white rounded-3xl p-4 sm:p-6 lg:p-8 shadow-xl border border-amber-500/20 relative overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center relative z-10">
              <div className="lg:col-span-8 space-y-4">
                <div className="inline-flex items-center gap-2 bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 px-3 py-1 rounded-full text-xs font-bold">
                  <ShieldCheck className="w-4 h-4 text-amber-400" />
                  <span>بوابة الخدمات الرقمية غير المالية — نقابة المهندسين المصرية</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-black leading-snug">
                  أهلاً بك، {engineer.name}
                  <span className="block text-amber-300 text-lg sm:text-xl font-bold mt-1">
                    النطاق الجغرافي النشط: محافظة {selectedGov} ← مركز/مدينة {selectedCenter}
                  </span>
                </h2>
                <p className="text-slate-300 text-sm leading-relaxed max-w-2xl">
                  منظومة متكاملة تخدم المهندس وأسرته (الزوجة، الأبناء، والوالدين) عبر بطاقات الخصم الرقمية QR، شبكة التعاقدات الطبية والتجارية، اللجان، التعليم، المكتبة الهندسية، التوظيف، والمناقصات دون أي معاملات مالية أو بوابات دفع.
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <button
                    onClick={() => setPortalSection('family')}
                    className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow cursor-pointer transition"
                  >
                    <QrCode className="w-4 h-4" />
                    <span>إبراز بطاقات QR للأسرة</span>
                  </button>
                  <button
                    onClick={() => setPortalSection('discounts')}
                    className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 px-5 py-2.5 rounded-xl text-sm font-bold shadow cursor-pointer transition"
                  >
                    <Percent className="w-4 h-4" />
                    <span>تصفح خصومات {selectedCenter}</span>
                  </button>
                  <button
                    onClick={() => setInterfaceMode('mobile')}
                    className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-4 py-2.5 rounded-xl text-sm font-bold border border-white/20 cursor-pointer transition"
                  >
                    <span>معاينة تطبيق الهاتف</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Live KPI Summary Card */}
              <div className="lg:col-span-4 grid grid-cols-2 gap-3">
                <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-2xl p-4">
                  <div className="text-xs text-slate-300">موردون في {selectedGov}</div>
                  <div className="text-2xl font-black text-amber-300 mt-1">{liveGovVendors.length}</div>
                  <div className="text-[11px] text-emerald-300 mt-0.5">{centerVendors.length} في {selectedCenter}</div>
                </div>
                <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-2xl p-4">
                  <div className="text-xs text-slate-300">بطاقات الأسرة</div>
                  <div className="text-2xl font-black text-white mt-1">{engineer.familyMembers.length + 1}</div>
                  <div className="text-[11px] text-emerald-300 mt-0.5">بطاقات QR مفعّلة</div>
                </div>
                <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-2xl p-4">
                  <div className="text-xs text-slate-300">فعاليات اللجان</div>
                  <div className="text-2xl font-black text-white mt-1">{events.length}</div>
                  <div className="text-[11px] text-amber-300 mt-0.5">متاحة للحجز المجاني</div>
                </div>
                <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-2xl p-4">
                  <div className="text-xs text-slate-300">النطاق القومي</div>
                  <div className="text-2xl font-black text-emerald-300 mt-1">27</div>
                  <div className="text-[11px] text-slate-300 mt-0.5">محافظة ومركز</div>
                </div>
              </div>
            </div>
          </div>

          {/* 8 Modules Quick Directory Grid */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-emerald-700" />
                <span>الخدمات والمكونات الثمانية للبوابة الإلكترونية</span>
              </h3>
              <span className="text-xs text-slate-500 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-emerald-700" />
                مضبوط تلقائياً على {selectedGov} - {selectedCenter}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  id: 'family' as PortalSection,
                  title: '1. الهوية الرقمية والأسرة',
                  desc: 'إدارة ملف الزوجة والأبناء والوالدين وإصدار بطاقات QR الفورية.',
                  icon: <QrCode className="w-6 h-6 text-emerald-700" />,
                },
                {
                  id: 'discounts' as PortalSection,
                  title: '2. الخصومات الطبية والتجارية',
                  desc: 'مستشفيات، أشعة، صيدليات، أجهزة، سيارات، وتفعيل رمز الخصم.',
                  icon: <Percent className="w-6 h-6 text-amber-600" />,
                },
                {
                  id: 'committees' as PortalSection,
                  title: '3. اللجان والمركز الإعلامي',
                  desc: 'أخبار النقابة، صفحات اللجان المستقلة، وأجندة حجز الفعاليات.',
                  icon: <Users className="w-6 h-6 text-emerald-700" />,
                },
                {
                  id: 'education' as PortalSection,
                  title: '4. المنصة التعليمية للأبناء',
                  desc: 'بنك الملخصات، أكاديمية الذكاء الاصطناعي، ولوحة شرف المتفوقين.',
                  icon: <GraduationCap className="w-6 h-6 text-amber-600" />,
                },
                {
                  id: 'library' as PortalSection,
                  title: '5. المكتبة الرقمية واسأل خبيراً',
                  desc: 'الكودات الهندسية، أرشيف مشروعات المحافظة، واستشارات المتطوعين.',
                  icon: <Library className="w-6 h-6 text-emerald-700" />,
                },
                {
                  id: 'jobs' as PortalSection,
                  title: '6. التوظيف والمنح والتمويل',
                  desc: 'وظائف الشركات والمصانع، التدريب الصيفي، وحاضنات الأعمال.',
                  icon: <Briefcase className="w-6 h-6 text-amber-600" />,
                },
                {
                  id: 'tenders' as PortalSection,
                  title: '7. بوابة المناقصات B2B',
                  desc: 'مناقصات الجهات وساحة التعاون بين المكاتب ومقاولي الباطن.',
                  icon: <Hammer className="w-6 h-6 text-emerald-700" />,
                },
                {
                  id: 'social' as PortalSection,
                  title: '8. الرحلات والأندية والتطوع',
                  desc: 'المصايف، خصومات الأندية، والقوافل الهندسية والبيئية.',
                  icon: <Plane className="w-6 h-6 text-amber-600" />,
                },
              ].map((card) => (
                <button
                  key={card.id}
                  onClick={() => setPortalSection(card.id)}
                  className="text-right bg-white rounded-2xl p-5 border border-slate-200 shadow-xs hover:border-emerald-600 hover:shadow-md transition cursor-pointer flex flex-col justify-between gap-3 group"
                >
                  <div className="space-y-2">
                    <div className="w-11 h-11 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center group-hover:bg-emerald-50 transition">
                      {card.icon}
                    </div>
                    <h4 className="text-sm font-extrabold text-slate-900">{card.title}</h4>
                    <p className="text-xs text-slate-600 leading-relaxed">{card.desc}</p>
                  </div>
                  <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                    <span>فتح القسم</span>
                    <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {portalSection === 'family' && <FamilyDigitalID />}
      {portalSection === 'discounts' && <DiscountsDirectory />}
      {portalSection === 'committees' && <CommitteesAndMedia />}
      {portalSection === 'education' && <EducationPlatform />}
      {portalSection === 'library' && <DigitalLibrary />}
      {portalSection === 'jobs' && <JobsPortal />}
      {portalSection === 'tenders' && <TendersPortal />}
      {portalSection === 'social' && <SocialAndVolunteering />}
    </div>
  );
};
