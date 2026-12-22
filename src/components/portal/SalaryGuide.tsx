import React, { useEffect, useState } from 'react';
import { TrendingUp, Info, AlertTriangle, Database, BarChart3 } from 'lucide-react';
import type { SalaryGuideResponse } from '../../types';

const FALLBACK_SALARY_DATA: SalaryGuideResponse = {
  overall: { count: 196, min: 7200, p25: 11200, median: 16500, mean: 18400, p75: 23800, max: 48000 },
  breakdown: [
    { division: 'الهندسة المدنية', experienceBand: 'حديث التخرج (0 - 2 سنة)', count: 7, min: 7800, p25: 8600, median: 9500, mean: 9700, p75: 10900, max: 12500 },
    { division: 'الهندسة المدنية', experienceBand: 'متوسط الخبرة (3 - 5 سنوات)', count: 7, min: 12100, p25: 13400, median: 14700, mean: 15100, p75: 16900, max: 19400 },
    { division: 'الهندسة الكهربائية', experienceBand: 'متوسط الخبرة (3 - 5 سنوات)', count: 7, min: 13400, p25: 14800, median: 16300, mean: 16700, p75: 18700, max: 21500 },
    { division: 'هندسة الحاسبات والاتصالات', experienceBand: 'متوسط الخبرة (3 - 5 سنوات)', count: 7, min: 18400, p25: 20500, median: 22500, mean: 23100, p75: 25800, max: 29700 },
  ],
  filters: {
    divisions: ['الهندسة المدنية', 'الهندسة الكهربائية', 'الهندسة الميكانيكية', 'الهندسة المعمارية', 'هندسة الحاسبات والاتصالات'],
    experienceBands: ['حديث التخرج (0 - 2 سنة)', 'متوسط الخبرة (3 - 5 سنوات)', 'خبرة متقدمة (6 - 10 سنوات)', 'استشاري / قيادي (+10 سنوات)'],
    governorates: ['البحيرة', 'الإسكندرية', 'القاهرة', 'الجيزة'],
  },
  methodology: {
    source: 'بيانات استرشادية تجريبية مجهولة الهوية بالكامل — نموذج مسابقة «رواد الهندسة الرقمية» بنقابة المهندسين بالبحيرة',
    collectionPeriod: 'نوفمبر 2026',
    totalSampleSize: 784,
    filteredSampleSize: 196,
    statisticalMethod:
      'حساب المتوسط الحسابي (Mean)، والوسيط الإحصائي (Median - القيمة الوسطى الأقل تأثراً بالقيم المتطرفة)، والنطاق الربيعي (P25–P75) والحدين الأدنى والأعلى بالجنيه المصري شهرياً.',
    disclaimer:
      'تنبيه منهجي إلزامي (المادة الخامسة - بند 6): هذه الأرقام تقديرات استرشادية تقريبية مبنية على عينة تجريبية ولا تُعد حقائق مؤكدة أو جدول أجور إلزامياً.',
  },
};

export const SalaryGuide: React.FC = () => {
  const [division, setDivision] = useState('الكل');
  const [experienceBand, setExperienceBand] = useState('الكل');
  const [governorate, setGovernorate] = useState('البحيرة');
  const [data, setData] = useState<SalaryGuideResponse>(FALLBACK_SALARY_DATA);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams({ division, experienceBand, governorate });
    fetch(`/api/salaries?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (active && res && res.overall) setData(res);
      })
      .catch(() => { /* keep fallback */ })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [division, experienceBand, governorate]);

  const fmt = (n?: number) => (typeof n === 'number' ? `${n.toLocaleString('ar-EG')} ج.م` : '-');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-l from-[#0B1F3A] to-emerald-900 text-white rounded-2xl p-6 shadow-md space-y-2">
        <div className="inline-flex items-center gap-2 bg-amber-400/20 border border-amber-300/40 text-amber-200 px-3 py-1 rounded-full text-xs font-bold">
          <TrendingUp className="w-4 h-4" />
          <span>دليل الرواتب المهنية الاسترشادي (المادة الخامسة — بند 6)</span>
        </div>
        <h2 className="text-2xl font-extrabold">مؤشرات الأجور الهندسية حسب الشعبة وسنوات الخبرة والموقع الجغرافي</h2>
        <p className="text-xs sm:text-sm text-slate-200 max-w-3xl leading-relaxed">
          يميز هذا الدليل إحصائياً بين <strong>الوسيط (Median)</strong> و<strong>المتوسط الحسابي (Mean)</strong> و<strong>النطاق التقريبي (P25–P75 والحدين الأدنى والأعلى)</strong> مع الإفصاح الكامل عن المصدر وحجم العينة ومنهجية التحليل.
        </p>
      </div>

      {/* Mandatory Methodological Disclosure Banner */}
      <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 sm:p-5 space-y-2 text-xs text-amber-950">
        <div className="font-extrabold flex items-center gap-2 text-sm text-amber-900">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
          <span>إفصاح منهجي وإخلاء مسؤولية إحصائي (تقديرات استرشادية غير ملزمة)</span>
        </div>
        <p className="leading-relaxed font-semibold">{data.methodology.disclaimer}</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-1 text-[11px] text-slate-700">
          <div className="bg-white/80 rounded-xl p-2.5 border border-amber-200">
            <strong>المصدر وتاريخ الجمع:</strong> {data.methodology.source} ({data.methodology.collectionPeriod})
          </div>
          <div className="bg-white/80 rounded-xl p-2.5 border border-amber-200">
            <strong>حجم العينة:</strong> {data.methodology.filteredSampleSize} مفردة مطابقة من إجمالي {data.methodology.totalSampleSize} عينة مجهولة الهوية
          </div>
          <div className="bg-white/80 rounded-xl p-2.5 border border-amber-200">
            <strong>منهجية التحليل:</strong> {data.methodology.statisticalMethod}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">الشعبة الهندسية</label>
          <select
            value={division}
            onChange={(e) => setDivision(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs font-bold bg-slate-50"
          >
            <option value="الكل">جميع الشعب الهندسية</option>
            {data.filters.divisions.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">مستوى وسنوات الخبرة</label>
          <select
            value={experienceBand}
            onChange={(e) => setExperienceBand(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs font-bold bg-slate-50"
          >
            <option value="الكل">جميع مستويات الخبرة</option>
            {data.filters.experienceBands.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">النطاق الجغرافي</label>
          <select
            value={governorate}
            onChange={(e) => setGovernorate(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs font-bold bg-slate-50"
          >
            <option value="الكل">كافة المحافظات المتاحة بالعينة</option>
            {data.filters.governorates.map((g) => (
              <option key={g} value={g}>محافظة {g}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Overall KPI Summary */}
      {data.overall && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl p-4 border-2 border-emerald-600/40 shadow-xs">
            <div className="text-xs text-slate-500 font-bold">الوسيط الإحصائي (Median)</div>
            <div className="text-xl sm:text-2xl font-black text-emerald-700 mt-1">{fmt(data.overall.median)}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">50% من العينة أعلى و50% أقل</div>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
            <div className="text-xs text-slate-500 font-bold">المتوسط الحسابي (Mean)</div>
            <div className="text-xl sm:text-2xl font-black text-[#0B1F3A] mt-1">{fmt(data.overall.mean)}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">مجموع الأجور مقسوماً على حجم العينة</div>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
            <div className="text-xs text-slate-500 font-bold">النطاق المعتاد (P25 – P75)</div>
            <div className="text-base sm:text-lg font-black text-amber-700 mt-1">
              {fmt(data.overall.p25)} — {fmt(data.overall.p75)}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">النطاق الربيعي الأوسط للأجور</div>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
            <div className="text-xs text-slate-500 font-bold flex items-center gap-1">
              <Database className="w-3.5 h-3.5 text-emerald-700" />
              <span>النطاق الكلي وحجم العينة</span>
            </div>
            <div className="text-base sm:text-lg font-black text-slate-800 mt-1">
              {fmt(data.overall.min)} — {fmt(data.overall.max)}
            </div>
            <div className="text-[11px] text-emerald-700 font-bold mt-0.5">عينة مفلترة: {data.overall.count} مهندساً</div>
          </div>
        </div>
      )}

      {/* Detailed Breakdown Table */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-emerald-700" />
            <span>جدول المقارنة التفصيلي (الوسيط مقابل المتوسط والنطاق التقريبي شهرياً)</span>
          </h3>
          {loading && <span className="text-xs text-emerald-700 font-bold">جارٍ التحديث...</span>}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[#0B1F3A] text-white">
                <th className="text-right p-3 rounded-tr-xl">الشعبة الهندسية</th>
                <th className="text-right p-3">مستوى الخبرة</th>
                <th className="text-center p-3">العينة</th>
                <th className="text-center p-3 text-emerald-300">الوسيط (Median)</th>
                <th className="text-center p-3 text-amber-300">المتوسط (Mean)</th>
                <th className="text-center p-3 rounded-tl-xl">النطاق التقريبي (أدنى – أعلى)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.breakdown.map((row, idx) => (
                <tr key={`${row.division}-${row.experienceBand}-${idx}`} className="hover:bg-slate-50">
                  <td className="p-3 font-extrabold text-slate-900">{row.division}</td>
                  <td className="p-3 text-slate-700 font-semibold">{row.experienceBand}</td>
                  <td className="p-3 text-center font-mono text-slate-500">{row.count}</td>
                  <td className="p-3 text-center font-extrabold text-emerald-700 bg-emerald-50/50">{fmt(row.median)}</td>
                  <td className="p-3 text-center font-bold text-[#0B1F3A]">{fmt(row.mean)}</td>
                  <td className="p-3 text-center text-slate-600">
                    {fmt(row.min)} — {fmt(row.max)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-start gap-2 text-[11px] text-slate-500 bg-slate-50 rounded-xl p-3 border border-slate-200">
          <Info className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <span>
            لماذا نعرض <strong>الوسيط</strong> إلى جانب <strong>المتوسط</strong>؟ لأن المتوسط الحسابي قد يرتفع بسبب عدد قليل من الرواتب الاستثنائية المرتفعة في الشركات الكبرى، بينما يعبر الوسيط بدقة عن الأجر النموذجي للمهندس في منتصف التوزيع.
          </span>
        </div>
      </div>
    </div>
  );
};
