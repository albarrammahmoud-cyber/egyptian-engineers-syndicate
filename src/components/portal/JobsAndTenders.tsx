import React, { useState } from 'react';
import { Briefcase, Hammer, ExternalLink, MessageCircle, Building2, ShieldAlert, TrendingUp } from 'lucide-react';
import { useSyndicate } from '../../context/SyndicateContext';

export const JobsPortal: React.FC = () => {
  const { jobs, selectedGov, buildWhatsAppLink, setPortalSection } = useSyndicate();
  const [kindFilter, setKindFilter] = useState<string>('الكل');

  const kinds = ['الكل', 'وظيفة', 'تدريب صيفي', 'ريادة أعمال', 'منحة وتمويل'];
  const filtered = jobs.filter((j) => kindFilter === 'الكل' || j.kind === kindFilter);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
              <Briefcase className="w-6 h-6 text-emerald-700" />
              <span>بوابة التوظيف والتدريب وفرص التمويل</span>
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              وظائف الشركات والمصانع، التدريب الصيفي للطلاب، ودليل المنح وحاضنات الأعمال (بمحافظة {selectedGov} والجمهورية) — تُخفى الإعلانات المنتهية تلقائياً.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPortalSection('salaries')}
            className="inline-flex items-center gap-1.5 bg-[#0B1F3A] text-amber-300 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer shrink-0 w-fit"
          >
            <TrendingUp className="w-4 h-4" />
            <span>استعرض دليل الرواتب الاسترشادي</span>
          </button>
        </div>

        {/* Mandatory Policy Notice (Article 5 - Item 3) */}
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-950 flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>
            <strong>تنويه سياسة النشر والتحقق (المادة الخامسة — بند 3):</strong> تخضع جميع إعلانات الوظائف والتدريب لدورة مراجعة واعتماد قبل النشر عبر لوحة التحكم المركزية، وتقع مسؤولية التحقق من جهات العمل المعلنة وآلية اعتمادها وفق السياسة الرسمية التي تعتمدها النقابة.
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {kinds.map((k) => (
            <button
              key={k}
              onClick={() => setKindFilter(k)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition border ${
                kindFilter === k
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {k}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
          {filtered.map((job) => (
            <div key={job.id} className="rounded-xl border border-slate-200 p-5 flex flex-col justify-between gap-4 bg-slate-50/40">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="bg-amber-100 text-amber-800 font-bold px-2.5 py-0.5 rounded-full">{job.kind}</span>
                  <span className="font-mono text-slate-400">{job.code}</span>
                </div>
                <h3 className="text-sm font-extrabold text-slate-900">{job.title}</h3>
                <p className="text-xs font-bold text-emerald-700">جهة العمل: {job.organization}</p>
                <p className="text-xs text-slate-500">
                  {job.governorate} - {job.center} • الموعد النهائي: <strong>{job.deadline}</strong>
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">{job.requirements}</p>
                {job.howToApply && (
                  <p className="text-[11px] text-slate-700 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                    <strong>طريقة التقديم:</strong> {job.howToApply}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-200">
                <a
                  href={buildWhatsAppLink(job.title, job.code)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 bg-[#25D366] text-white px-3 py-2 rounded-xl text-xs font-bold"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>التقديم / الاستفسار</span>
                </a>
                {job.externalUrl && (
                  <a
                    href={job.externalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 bg-[#0B1F3A] text-white px-3 py-2 rounded-xl text-xs font-bold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>رابط التقديم الرسمي</span>
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const TendersPortal: React.FC = () => {
  const { tenders, buildWhatsAppLink } = useSyndicate();

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <Hammer className="w-6 h-6 text-amber-600" />
            <span>بوابة المناقصات وطلبات الشراء (B2B & Tenders)</span>
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            مناقصات الجهات والمصانع وساحة التعاون بين المكاتب الهندسية وشركات المقاولات (مقاولو الباطن وتوريد الخامات).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tenders.map((t) => (
            <div key={t.id} className="rounded-xl border border-slate-200 p-5 flex flex-col justify-between gap-4 bg-slate-50/50">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="bg-[#0B1F3A] text-amber-300 font-bold px-2.5 py-0.5 rounded-full">{t.kind}</span>
                  <span className="font-mono text-slate-400">{t.code}</span>
                </div>
                <h3 className="text-base font-extrabold text-slate-900">{t.title}</h3>
                <p className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5" />
                  <span>{t.entity}</span>
                </p>
                <p className="text-xs text-slate-500">
                  التخصص: {t.specialization} • {t.governorate} ({t.center}) • الإغلاق: {t.deadline}
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">{t.details}</p>
              </div>
              <div className="pt-3 border-t border-slate-200">
                <a
                  href={buildWhatsAppLink(t.title, t.code, 'طلب كراسة الشروط / التواصل للتعاون')}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 bg-[#25D366] text-white px-4 py-2 rounded-xl text-xs font-bold"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>استفسر وتواصل عبر واتساب</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
