import React, { useMemo, useState } from 'react';
import { MapPin, Navigation, Building2, Percent, Phone, ExternalLink, Filter, Layers } from 'lucide-react';
import { useSyndicate } from '../../context/SyndicateContext';
import type { Vendor } from '../../types';

interface CenterGeo {
  name: string;
  x: number; // SVG 0..560
  y: number; // SVG 0..420
  lat: number;
  lng: number;
}

const BEHEIRA_CENTERS_GEO: CenterGeo[] = [
  { name: 'رشيد', x: 245, y: 38, lat: 31.4044, lng: 30.4164 },
  { name: 'إدكو', x: 185, y: 58, lat: 31.307, lng: 30.2966 },
  { name: 'كفر الدوار', x: 138, y: 112, lat: 31.1338, lng: 30.1297 },
  { name: 'المحمودية', x: 285, y: 98, lat: 31.184, lng: 30.525 },
  { name: 'الرحمانية', x: 345, y: 115, lat: 31.1066, lng: 30.642 },
  { name: 'أبو حمص', x: 205, y: 145, lat: 31.0996, lng: 30.3125 },
  { name: 'دمنهور', x: 268, y: 162, lat: 31.0364, lng: 30.4682 },
  { name: 'شبراخيت', x: 365, y: 168, lat: 31.0285, lng: 30.7131 },
  { name: 'حوش عيسى', x: 192, y: 208, lat: 30.9125, lng: 30.289 },
  { name: 'أبو المطامير', x: 118, y: 195, lat: 30.9163, lng: 30.1743 },
  { name: 'إيتاي البارود', x: 318, y: 222, lat: 30.8856, lng: 30.6637 },
  { name: 'الدلنجات', x: 246, y: 246, lat: 30.8278, lng: 30.5356 },
  { name: 'كوم حمادة', x: 332, y: 286, lat: 30.7611, lng: 30.7002 },
  { name: 'النوبارية الجديدة', x: 132, y: 282, lat: 30.6667, lng: 30.0667 },
  { name: 'بدر', x: 268, y: 328, lat: 30.5761, lng: 30.7155 },
  { name: 'وادي النطرون', x: 175, y: 366, lat: 30.3822, lng: 30.3514 },
];

export const BeheiraInteractiveMap: React.FC = () => {
  const { vendors, selectedCenter, setSelectedCenter } = useSyndicate();
  const [activeCenter, setActiveCenter] = useState<string>(
    BEHEIRA_CENTERS_GEO.some((c) => c.name === selectedCenter) ? selectedCenter : 'دمنهور'
  );
  const [categoryFilter, setCategoryFilter] = useState<string>('الكل');
  const [includeProspective, setIncludeProspective] = useState<boolean>(true);

  const beheiraVendors = useMemo(() => {
    return vendors.filter((v) => {
      const isLive = v.status === 'live';
      const isProspect = v.submissionType === 'interest_only';
      if (!isLive && !(includeProspective && isProspect)) return false;
      if (categoryFilter !== 'الكل' && v.category !== categoryFilter) return false;
      return v.branches.some((b) => b.governorate === 'البحيرة');
    });
  }, [vendors, categoryFilter, includeProspective]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    vendors.forEach((v) => {
      if (v.branches.some((b) => b.governorate === 'البحيرة')) set.add(v.category);
    });
    return ['الكل', ...Array.from(set)];
  }, [vendors]);

  const centerVendorMap = useMemo(() => {
    const map: Record<string, Vendor[]> = {};
    for (const c of BEHEIRA_CENTERS_GEO) {
      map[c.name] = beheiraVendors.filter((v) =>
        v.branches.some((b) => b.governorate === 'البحيرة' && b.center === c.name)
      );
    }
    return map;
  }, [beheiraVendors]);

  const selectedGeo = BEHEIRA_CENTERS_GEO.find((c) => c.name === activeCenter) || BEHEIRA_CENTERS_GEO[6];
  const selectedVendors = centerVendorMap[activeCenter] || [];

  const openGoogleMaps = (query: string, lat?: number, lng?: number) => {
    const q = lat && lng ? `${query} ${lat},${lng}` : `${query}، محافظة البحيرة، مصر`;
    window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`, '_blank', 'noopener');
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-gradient-to-l from-[#0B1F3A] to-[#046A38] text-white rounded-3xl p-5 sm:p-6 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-amber-400/20 text-amber-200 px-3 py-1 rounded-full border border-amber-300/30 mb-2">
              <MapPin className="w-3.5 h-3.5" /> خريطة جغرافية تفاعلية (GIS) — 16 مركزاً بالبحيرة
            </span>
            <h2 className="text-xl sm:text-2xl font-black">الخريطة التفاعلية للخدمات والمتعاقدين بمحافظة البحيرة</h2>
            <p className="text-xs sm:text-sm text-emerald-100 mt-1">
              استعرض توزيع المستشفيات، مراكز الأشعة، معامل التحاليل، والجهات المتعاقدة والمقترحة على خريطة المحافظة وافتح الاتجاهات عبر Google Maps.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-xl px-3 py-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={includeProspective}
                onChange={(e) => setIncludeProspective(e.target.checked)}
                className="accent-amber-400"
              />
              <Layers className="w-3.5 h-3.5 text-amber-300" />
              <span>إظهار العروض المقترحة</span>
            </label>
          </div>
        </div>
      </div>

      {/* Category Filter */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold text-slate-600 flex items-center gap-1 ml-2">
          <Filter className="w-3.5 h-3.5 text-emerald-700" /> التخصص:
        </span>
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
              categoryFilter === cat
                ? 'bg-[#0B1F3A] text-white shadow'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Map + Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Interactive SVG Geo Map */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-extrabold text-[#0B1F3A]">خريطة مراكز محافظة البحيرة</h3>
            <div className="flex items-center gap-3 text-[11px] font-bold">
              <span className="flex items-center gap-1 text-emerald-700">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" /> مراكز بها خدمات
              </span>
              <span className="flex items-center gap-1 text-amber-600">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" /> المركز المحدد
              </span>
              <span className="flex items-center gap-1 text-slate-400">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-300 inline-block" /> متاح للتوسع
              </span>
            </div>
          </div>

          <div className="relative bg-gradient-to-b from-sky-50 to-emerald-50/40 rounded-2xl border border-slate-200 overflow-hidden">
            <svg viewBox="0 0 520 410" className="w-full h-auto select-none" role="img" aria-label="خريطة محافظة البحيرة التفاعلية">
              {/* البحر المتوسط */}
              <path d="M 0 0 L 520 0 L 520 35 Q 350 15 240 32 Q 120 45 0 70 Z" fill="#bae6fd" opacity="0.7" />
              <text x="115" y="25" fontSize="11" fontWeight="bold" fill="#0369a1">البحر المتوسط</text>

              {/* حدود تقريبية لمحافظة البحيرة */}
              <path
                d="M 185 45 L 260 32 L 365 95 L 405 170 L 385 275 L 300 355 L 180 392 L 95 340 L 82 220 L 105 110 Z"
                fill="#ffffff"
                stroke="#047857"
                strokeWidth="2.2"
                strokeLinejoin="round"
                opacity="0.92"
              />
              {/* فرع رشيد للنيل */}
              <path
                d="M 250 32 Q 335 100 375 175 Q 390 250 355 320"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="3.5"
                strokeDasharray="6 3"
                opacity="0.7"
              />

              {/* نقاط المراكز الـ 16 */}
              {BEHEIRA_CENTERS_GEO.map((c) => {
                const count = (centerVendorMap[c.name] || []).length;
                const isSelected = c.name === activeCenter;
                const fill = isSelected ? '#d97706' : count > 0 ? '#059669' : '#94a3b8';
                return (
                  <g
                    key={c.name}
                    transform={`translate(${c.x}, ${c.y})`}
                    onClick={() => {
                      setActiveCenter(c.name);
                      setSelectedCenter(c.name);
                    }}
                    className="cursor-pointer"
                  >
                    {isSelected && (
                      <circle r="20" fill="#f59e0b" opacity="0.22">
                        <animate attributeName="r" values="14;23;14" dur="2s" repeatCount="indefinite" />
                      </circle>
                    )}
                    <circle r={isSelected ? 13 : count > 0 ? 10 : 7} fill={fill} stroke="#ffffff" strokeWidth="2.2" />
                    {count > 0 && (
                      <text y="3.5" textAnchor="middle" fontSize="9.5" fontWeight="bold" fill="#ffffff">
                        {count}
                      </text>
                    )}
                    <text
                      y={isSelected ? 25 : 21}
                      textAnchor="middle"
                      fontSize={isSelected ? '11.5' : '10'}
                      fontWeight={isSelected ? '900' : '700'}
                      fill={isSelected ? '#0B1F3A' : '#334155'}
                    >
                      {c.name}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Selected Center Panel */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <span className="text-[11px] font-bold text-emerald-700">المركز المحدد على الخريطة</span>
                <h3 className="text-lg font-black text-[#0B1F3A]">مركز {selectedGeo.name}</h3>
                <p className="text-[11px] text-slate-500">
                  إحداثيات GPS: {selectedGeo.lat.toFixed(4)}°N, {selectedGeo.lng.toFixed(4)}°E
                </p>
              </div>
              <button
                onClick={() => openGoogleMaps(`مركز ${selectedGeo.name}`, selectedGeo.lat, selectedGeo.lng)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer transition shrink-0"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>Google Maps</span>
              </button>
            </div>

            {selectedVendors.length === 0 ? (
              <div className="bg-slate-50 border border-dashed border-slate-200 rounded-2xl p-6 text-center space-y-2">
                <Building2 className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-slate-600">لا توجد منشآت مسجلة في «{selectedGeo.name}» وفق التصفية الحالية</p>
                <p className="text-[11px] text-slate-400">
                  يمكن لأي مورد محلي تسجيل عرضه المبدئي عبر «بوابة المتعاقدين»، أو جرب اختيار «دمنهور» أو «كفر الدوار» أو «إيتاي البارود».
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[340px] overflow-y-auto pl-1">
                {selectedVendors.map((v) => {
                  const branch = v.branches.find((b) => b.center === selectedGeo.name) || v.branches[0];
                  const maxD = Math.max(0, ...v.discounts.map((d) => d.discountPercent));
                  const isProspect = v.submissionType === 'interest_only';
                  return (
                    <div key={v.id} className="rounded-2xl border border-slate-200 p-3.5 hover:border-emerald-400 transition bg-slate-50/50">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-extrabold text-[#0B1F3A]">{v.name}</span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                isProspect
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {isProspect ? 'عرض مقترح' : 'متعاقد معتمد'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">{v.category} • {branch?.address}</p>
                        </div>
                        <span className="inline-flex items-center gap-0.5 bg-[#0B1F3A] text-amber-300 text-xs font-black px-2.5 py-1 rounded-xl shrink-0">
                          <Percent className="w-3 h-3" /> {maxD}%
                        </span>
                      </div>
                      <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-slate-100 text-[11px]">
                        <span className="text-slate-600 flex items-center gap-1">
                          <Phone className="w-3 h-3 text-emerald-700" /> {branch?.phone || v.contactPhone}
                        </span>
                        <button
                          onClick={() => openGoogleMaps(`${v.name} ${branch?.address || selectedGeo.name}`)}
                          className="text-emerald-700 hover:text-emerald-900 font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>الاتجاهات</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
