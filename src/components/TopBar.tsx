import React from 'react';
import {
  Building2,
  MapPin,
  Smartphone,
  Globe,
  FileSignature,
  ShieldCheck,
  BadgeCheck,
} from 'lucide-react';
import { useSyndicate } from '../context/SyndicateContext';
import { GOVERNORATES } from '../data/governorates';
import { InterfaceMode } from '../types';

export const TopBar: React.FC = () => {
  const {
    interfaceMode,
    setInterfaceMode,
    selectedGov,
    setSelectedGov,
    selectedCenter,
    setSelectedCenter,
    dbConnected,
  } = useSyndicate();

  const currentGovObj = GOVERNORATES.find((g) => g.name === selectedGov) || GOVERNORATES[0];

  const handleGovChange = (govName: string) => {
    setSelectedGov(govName);
    const gov = GOVERNORATES.find((g) => g.name === govName);
    if (gov && gov.centers.length > 0) {
      setSelectedCenter(gov.centers[0]);
    }
  };

  const modes: { id: InterfaceMode; label: string; sub: string; icon: React.ReactNode }[] = [
    { id: 'portal', label: 'البوابة الإلكترونية', sub: 'Web Portal', icon: <Globe className="w-4 h-4" /> },
    { id: 'mobile', label: 'تطبيق الهاتف', sub: 'Mobile App', icon: <Smartphone className="w-4 h-4" /> },
    { id: 'vendor', label: 'بوابة المتعاقدين', sub: 'Vendor Portal', icon: <FileSignature className="w-4 h-4" /> },
    { id: 'admin', label: 'الإدارة والاستعلام', sub: 'Admin & Support', icon: <ShieldCheck className="w-4 h-4" /> },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#0B1F3A] text-white shadow-lg border-b border-amber-500/30 no-print">
      {/* Top Sovereign Strip */}
      <div className="bg-[#071529] border-b border-white/10 px-4 py-1.5 text-xs">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-emerald-300 font-medium">
            <BadgeCheck className="w-4 h-4 text-amber-400 shrink-0" />
            <span>منظومة نقابية غير مالية بالكامل — بدون بوابات دفع أو تحصيل رسوم • التحقق عبر QR والربط المباشر فقط</span>
          </div>
          <div className="flex items-center gap-2 text-slate-300">
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                dbConnected ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30' : 'bg-amber-500/20 text-amber-300'
              }`}
            >
              {dbConnected ? 'SQL متصل ✓' : 'وضع محلي'}
            </span>
            <span>•</span>
            <span>النطاق القومي:</span>
            <span className="text-amber-300 font-semibold">27 محافظة</span>
            <span>•</span>
            <span>الارتكاز:</span>
            <span className="text-emerald-300 font-semibold">البحيرة (16 مركزاً)</span>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <div className="max-w-7xl mx-auto px-4 py-3 flex flex-col lg:flex-row items-center justify-between gap-4">
        {/* Brand Identity */}
        <div className="flex items-center gap-3 w-full lg:w-auto justify-between lg:justify-start">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 p-0.5 shadow-md shrink-0">
              <div className="w-full h-full bg-[#0B1F3A] rounded-[10px] flex items-center justify-center">
                <Building2 className="w-6 h-6 text-amber-400" />
              </div>
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-white leading-tight">
                نقابة المهندسين المصرية
              </h1>
              <p className="text-xs text-slate-300 font-medium">
                المنصة الرقمية المتكاملة لخدمات المهندس والأسرة
              </p>
            </div>
          </div>
        </div>

        {/* Hierarchical Geo Switcher (Governorate -> Center) */}
        <div className="flex flex-wrap items-center gap-2 bg-white/10 border border-white/15 rounded-xl px-3 py-1.5 w-full lg:w-auto justify-center">
          <div className="flex items-center gap-1.5 text-amber-300 text-xs font-bold">
            <MapPin className="w-4 h-4" />
            <span>النطاق الحالي:</span>
          </div>
          <select
            aria-label="اختيار المحافظة"
            value={selectedGov}
            onChange={(e) => handleGovChange(e.target.value)}
            className="bg-[#071529] text-white text-xs font-semibold rounded-lg px-2.5 py-1.5 border border-white/20 focus:outline-none focus:border-amber-400 cursor-pointer"
          >
            {GOVERNORATES.map((g) => (
              <option key={g.id} value={g.name}>
                محافظة {g.name}
              </option>
            ))}
          </select>
          <span className="text-slate-400 text-xs">←</span>
          <select
            aria-label="اختيار المركز أو المدينة"
            value={selectedCenter}
            onChange={(e) => setSelectedCenter(e.target.value)}
            className="bg-[#071529] text-emerald-300 text-xs font-semibold rounded-lg px-2.5 py-1.5 border border-white/20 focus:outline-none focus:border-emerald-400 cursor-pointer"
          >
            {currentGovObj.centers.map((c) => (
              <option key={c} value={c}>
                مركز/مدينة {c}
              </option>
            ))}
          </select>
        </div>

        {/* 4 Integrated Interfaces Switcher */}
        <nav className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 w-full lg:w-auto">
          {modes.map((m) => {
            const active = interfaceMode === m.id;
            return (
              <button
                key={m.id}
                onClick={() => setInterfaceMode(m.id)}
                className={`flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                  active
                    ? 'bg-emerald-700 text-white border-emerald-400 shadow-md'
                    : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/15'
                }`}
              >
                {m.icon}
                <span className="truncate">{m.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
