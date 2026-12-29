import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Sparkles, MapPin, RefreshCw } from 'lucide-react';

interface GapCategory {
  category: string;
  liveCount: number;
  prospectCount: number;
  gapLevel: 'covered' | 'ready_to_negotiate' | 'critical_gap';
}

interface GapCenterRow {
  center: string;
  liveTotal: number;
  prospectTotal: number;
  criticalGaps: number;
  readyOpportunities: number;
  categories: GapCategory[];
}

interface CoverageGapResponse {
  governorate: string;
  coreCategories: string[];
  summary: {
    totalCenters: number;
    totalLiveBranches: number;
    totalProspectOpportunities: number;
    centersNeedingAttention: number;
  };
  matrix: GapCenterRow[];
}

interface Props {
  onOpenVendorMatrix?: () => void;
}

export const CoverageGapAnalytics: React.FC<Props> = ({ onOpenVendorMatrix }) => {
  const [data, setData] = useState<CoverageGapResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/coverage-gaps?governorate=%D8%A7%D9%84%D8%A8%D8%AD%D9%8A%D8%B1%D8%A9');
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-5">
      <div className="bg-gradient-to-l from-[#0B1F3A] to-rose-900 text-white rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-amber-400/20 text-amber-200 px-3 py-1 rounded-full mb-2">
            <Sparkles className="w-3.5 h-3.5" /> تحليلات الحوكمة التنبؤية — محافظة البحيرة
          </span>
          <h3 className="text-lg sm:text-xl font-black">خريطة الفجوة الخدمية وفرص التعاقد ذات الأولوية</h3>
          <p className="text-xs text-rose-100 mt-1">
            يكشف النظام تلقائياً المراكز التي تفتقر لتخصصات طبية/خدمية معتمدة ويربطها بالعروض المقترحة الجاهزة للتفاوض.
          </p>
        </div>
        <button
          onClick={load}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> تحديث التحليل
        </button>
      </div>

      {data && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <div className="text-[11px] font-bold text-slate-500">إجمالي مراكز البحيرة</div>
              <div className="text-2xl font-black text-[#0B1F3A] mt-1">{data.summary.totalCenters}</div>
            </div>
            <div className="bg-emerald-50 rounded-2xl border border-emerald-200 p-4">
              <div className="text-[11px] font-bold text-emerald-800">فروع متعاقدة نشطة</div>
              <div className="text-2xl font-black text-emerald-800 mt-1">{data.summary.totalLiveBranches}</div>
            </div>
            <div className="bg-amber-50 rounded-2xl border border-amber-200 p-4">
              <div className="text-[11px] font-bold text-amber-800">عروض مقترحة جاهزة للتفاوض</div>
              <div className="text-2xl font-black text-amber-800 mt-1">{data.summary.totalProspectOpportunities}</div>
            </div>
            <div className="bg-rose-50 rounded-2xl border border-rose-200 p-4">
              <div className="text-[11px] font-bold text-rose-800">مراكز تحتاج توسعاً عاجلاً</div>
              <div className="text-2xl font-black text-rose-800 mt-1">{data.summary.centersNeedingAttention}</div>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-xs text-right">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="p-3 font-black">المركز</th>
                  {data.coreCategories.map((cat) => (
                    <th key={cat} className="p-3 font-black text-center">{cat}</th>
                  ))}
                  <th className="p-3 font-black text-center">الإجراء المقترح</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.matrix.map((row) => (
                  <tr key={row.center} className="hover:bg-slate-50">
                    <td className="p-3 font-extrabold text-[#0B1F3A] whitespace-nowrap">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-emerald-700" /> {row.center}
                      </span>
                    </td>
                    {row.categories.map((c) => (
                      <td key={c.category} className="p-2.5 text-center">
                        {c.gapLevel === 'covered' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                            <CheckCircle2 className="w-3 h-3" /> {c.liveCount} معتمد
                          </span>
                        ) : c.gapLevel === 'ready_to_negotiate' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-100 text-amber-900 font-black text-[10px]">
                            <Sparkles className="w-3 h-3" /> {c.prospectCount} عرض جاهز
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-50 text-rose-700 font-bold text-[10px]">
                            <AlertTriangle className="w-3 h-3" /> فجوة (0)
                          </span>
                        )}
                      </td>
                    ))}
                    <td className="p-2.5 text-center">
                      {row.readyOpportunities > 0 ? (
                        <button
                          onClick={onOpenVendorMatrix}
                          className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-[10px] cursor-pointer"
                        >
                          تفاوض الآن ({row.readyOpportunities})
                        </button>
                      ) : row.liveTotal === 0 ? (
                        <span className="text-[10px] font-bold text-rose-700">أولوية استقطاب موردين</span>
                      ) : (
                        <span className="text-[10px] font-bold text-emerald-700">تغطية جيدة ✓</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};
