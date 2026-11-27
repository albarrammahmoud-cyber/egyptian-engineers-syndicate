import React, { useState } from 'react';
import { GraduationCap, Cpu, Compass, Award, MessageCircle, BookOpen } from 'lucide-react';
import { useSyndicate } from '../../context/SyndicateContext';

export const EducationPlatform: React.FC = () => {
  const { education, honorRoll, buildWhatsAppLink } = useSyndicate();
  const [stageFilter, setStageFilter] = useState<string>('الكل');

  const stages = ['الكل', 'الإعدادية', 'الثانوية', 'أكاديمية المستقبل', 'إرشاد أكاديمي'];
  const filtered = stageFilter === 'الكل' ? education : education.filter((e) => e.stage === stageFilter);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-l from-emerald-800 to-[#0B1F3A] text-white rounded-2xl p-6 shadow-md">
        <div className="flex items-center gap-2 text-amber-300 text-xs font-bold mb-2">
          <GraduationCap className="w-4 h-4" />
          <span>المنصة التعليمية لأبناء المهندسين</span>
        </div>
        <h2 className="text-2xl font-extrabold">بنك الملخصات، أكاديمية مهارات المستقبل، ولوحة الشرف</h2>
        <p className="text-slate-200 text-sm mt-1">
          مواد ومراجعات دراسية مجانية، مسارات برمجة وذكاء اصطناعي للنشء، إرشاد أكاديمي، واحتفاء بالمتفوقين.
        </p>
      </div>

      {/* Stage Filter */}
      <div className="flex flex-wrap gap-2">
        {stages.map((st) => (
          <button
            key={st}
            onClick={() => setStageFilter(st)}
            className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition border ${
              stageFilter === st
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {/* Resources Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((res) => (
          <div key={res.id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full text-xs font-bold">
                  {res.stage === 'أكاديمية المستقبل' ? (
                    <Cpu className="w-3.5 h-3.5" />
                  ) : res.stage === 'إرشاد أكاديمي' ? (
                    <Compass className="w-3.5 h-3.5" />
                  ) : (
                    <BookOpen className="w-3.5 h-3.5" />
                  )}
                  {res.stage}
                </span>
                <span className="text-[11px] font-mono text-slate-400">{res.code}</span>
              </div>
              <h3 className="text-base font-extrabold text-slate-900">{res.title}</h3>
              <p className="text-xs font-semibold text-amber-700">التخصص/المادة: {res.subject}</p>
              <p className="text-xs text-slate-600 leading-relaxed">{res.description}</p>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <a
                href={buildWhatsAppLink(res.title, res.code, 'طلب روابط المواد التعليمية')}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 bg-[#25D366] text-white px-3.5 py-2 rounded-xl text-xs font-bold"
              >
                <MessageCircle className="w-4 h-4" />
                <span>استفسر أو اطلب المادة عبر واتساب</span>
              </a>
            </div>
          </div>
        ))}
      </div>

      {/* Honor Roll */}
      <div className="bg-white rounded-2xl p-6 border border-amber-300/60 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-600" />
            <span>لوحة شرف المتفوقين من أبناء المهندسين والمهندسين المتميزين</span>
          </h3>
          <span className="text-xs font-bold text-amber-700 bg-amber-50 px-3 py-1 rounded-full">دفعة 2026</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {honorRoll.map((h) => (
            <div key={h.id} className="rounded-xl bg-gradient-to-b from-amber-50/80 to-white border border-amber-200 p-4 space-y-1.5">
              <span className="inline-block text-[11px] font-bold bg-amber-600 text-white px-2.5 py-0.5 rounded-full">
                {h.category}
              </span>
              <h4 className="text-base font-extrabold text-slate-900">{h.studentName}</h4>
              <p className="text-xs text-slate-500">{h.engineerParent} • {h.governorate}</p>
              <p className="text-xs font-semibold text-emerald-800 pt-1">{h.achievement}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
