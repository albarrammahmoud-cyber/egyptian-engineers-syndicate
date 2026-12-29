import React, { useState } from 'react';
import { Sparkles, Briefcase, GraduationCap, TrendingUp, CheckCircle2, Loader2, Cpu } from 'lucide-react';
import { useSyndicate } from '../../context/SyndicateContext';

interface CareerMatchResult {
  division: string;
  experienceBand: string;
  governorate: string;
  sampleSize: number;
  salary: { mean: number; median: number; p25: number; p75: number };
  matchedJobs: { id: string; title: string; company: string; governorate: string; salaryRange: string; matchScore: number }[];
  recommendedCourses: { id: string; title: string; category: string; instructor: string }[];
  aiAdvice: string;
  aiSource: string;
}

const DIVISIONS = [
  'الهندسة المدنية',
  'الهندسة المعمارية',
  'الهندسة الكهربائية',
  'الهندسة الميكانيكية',
  'هندسة الحاسبات والذكاء الاصطناعي',
  'الهندسة الكيميائية والبترول',
];

const SKILL_CHIPS = [
  'BIM / Revit',
  'AutoCAD',
  'إدارة المشروعات PMP',
  'تحليل البيانات و AI',
  'الطاقة المتجددة',
  'PLC / SCADA',
  'التحول الرقمي',
  'السلامة والصحة المهنية',
];

export const CareerSkillMatcher: React.FC = () => {
  const { engineer, selectedGov, setPortalSection } = useSyndicate();
  const [division, setDivision] = useState<string>(engineer.division || DIVISIONS[0]);
  const [experienceYears, setExperienceYears] = useState<number>(5);
  const [selectedSkills, setSelectedSkills] = useState<string[]>(['BIM / Revit', 'إدارة المشروعات PMP']);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CareerMatchResult | null>(null);

  const toggleSkill = (sk: string) => {
    setSelectedSkills((prev) => (prev.includes(sk) ? prev.filter((x) => x !== sk) : [...prev, sk]));
  };

  const runMatch = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/ai/career-match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          division,
          experienceYears,
          governorate: selectedGov || 'البحيرة',
          skills: selectedSkills,
        }),
      });
      if (res.ok) {
        setResult(await res.json());
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-gradient-to-l from-[#0B1F3A] to-indigo-900 text-white rounded-3xl p-5 sm:p-6 shadow-md">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-amber-400/20 text-amber-200 px-3 py-1 rounded-full border border-amber-300/30 mb-2">
          <Sparkles className="w-3.5 h-3.5" /> الذكاء الاصطناعي للمسار المهني (Gemini 2.5 Flash + SQL)
        </span>
        <h2 className="text-xl sm:text-2xl font-black">مطابق الوظائف والمهارات والرواتب بالذكاء الاصطناعي</h2>
        <p className="text-xs sm:text-sm text-indigo-100 mt-1">
          حدّد تخصصك وسنوات خبرتك ومهاراتك؛ ليقوم النظام بمطابقتها مع دليل الرواتب (784 عينة) والوظائف المفتوحة والدورات التدريبية المناسبة.
        </p>
      </div>

      {/* Form */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">التخصص الهندسي</label>
            <select
              value={division}
              onChange={(e) => setDivision(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs font-bold bg-slate-50"
            >
              {DIVISIONS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              سنوات الخبرة العملية: <span className="text-emerald-700 font-black">{experienceYears} سنوات</span>
            </label>
            <input
              type="range"
              min={0}
              max={25}
              value={experienceYears}
              onChange={(e) => setExperienceYears(Number(e.target.value))}
              className="w-full accent-emerald-700 mt-2"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-2">مهاراتك الحالية (اختر ما ينطبق):</label>
          <div className="flex flex-wrap gap-2">
            {SKILL_CHIPS.map((sk) => {
              const active = selectedSkills.includes(sk);
              return (
                <button
                  key={sk}
                  type="button"
                  onClick={() => toggleSkill(sk)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition border ${
                    active
                      ? 'bg-[#0B1F3A] text-amber-300 border-[#0B1F3A]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {active ? '✓ ' : '+ '} {sk}
                </button>
              );
            })}
          </div>
        </div>

        <button
          onClick={runMatch}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-black cursor-pointer transition shadow disabled:opacity-60"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-amber-300" />}
          <span>{loading ? 'جارٍ التحليل ومطابقة الوظائف والرواتب...' : 'حلّل مساري المهني الآن بالذكاء الاصطناعي'}</span>
        </button>
      </div>

      {/* Results */}
      {result && (
        <div className="space-y-5">
          {/* Salary Band */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <span className="text-[11px] font-bold text-slate-500">وسيط الراتب (Median)</span>
              <div className="text-xl font-black text-emerald-700 mt-1">{result.salary.median.toLocaleString()} ج.م</div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <span className="text-[11px] font-bold text-slate-500">المتوسط (Mean)</span>
              <div className="text-xl font-black text-[#0B1F3A] mt-1">{result.salary.mean.toLocaleString()} ج.م</div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <span className="text-[11px] font-bold text-slate-500">النطاق السوقي (P25–P75)</span>
              <div className="text-base font-black text-indigo-700 mt-1.5">
                {result.salary.p25.toLocaleString()} – {result.salary.p75.toLocaleString()}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <span className="text-[11px] font-bold text-slate-500">حجم العينة المرجعية</span>
              <div className="text-xl font-black text-amber-600 mt-1">{result.sampleSize} عينة</div>
            </div>
          </div>

          {/* AI Advice */}
          <div className="bg-indigo-50 border border-indigo-200 rounded-3xl p-5 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-indigo-950 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-indigo-700" /> توصية المستشار المهني الذكي
              </h3>
              <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-white text-indigo-700 border border-indigo-200 inline-flex items-center gap-1">
                <Cpu className="w-3 h-3" /> {result.aiSource === 'gemini' ? 'Gemini 2.5 Flash' : 'محرك التحليل الذكي'}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-800 whitespace-pre-line leading-relaxed">{result.aiAdvice}</p>
          </div>

          {/* Jobs & Courses */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
              <h3 className="text-sm font-black text-[#0B1F3A] flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-emerald-700" /> أنسب الوظائف المتاحة لك
              </h3>
              {result.matchedJobs.map((j) => (
                <div key={j.id} className="rounded-2xl border border-slate-200 p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-extrabold text-[#0B1F3A]">{j.title}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{j.company} • {j.governorate}</div>
                    <div className="text-[11px] font-bold text-emerald-700 mt-0.5">{j.salaryRange}</div>
                  </div>
                  <span className="px-2.5 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-black shrink-0">
                    تطابق {j.matchScore}%
                  </span>
                </div>
              ))}
              <button
                onClick={() => setPortalSection('jobs')}
                className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
              >
                عرض جميع الوظائف في البوابة ←
              </button>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
              <h3 className="text-sm font-black text-[#0B1F3A] flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-amber-600" /> الدورات المقترحة لسد الفجوة المهارية
              </h3>
              {result.recommendedCourses.map((c) => (
                <div key={c.id} className="rounded-2xl border border-slate-200 p-3.5 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-extrabold text-[#0B1F3A]">{c.title}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{c.category} • {c.instructor}</div>
                  </div>
                </div>
              ))}
              <button
                onClick={() => setPortalSection('education')}
                className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
              >
                الانتقال لمنصة التعليم والتدريب ←
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
