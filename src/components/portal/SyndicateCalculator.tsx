import React, { useMemo, useState } from 'react';
import { Calculator, HeartPulse, Coins, PiggyBank, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { useSyndicate } from '../../context/SyndicateContext';

export const SyndicateCalculator: React.FC = () => {
  const { setPortalSection } = useSyndicate();

  // مدخلات الحاسبة
  const [graduationYear, setGraduationYear] = useState<number>(2016);
  const [includeSpouse, setIncludeSpouse] = useState<boolean>(true);
  const [childrenCount, setChildrenCount] = useState<number>(2);
  const [parentsCount, setParentsCount] = useState<number>(0);
  const [annualMedicalSpend, setAnnualMedicalSpend] = useState<number>(12000);
  const [annualRetailSpend, setAnnualRetailSpend] = useState<number>(18000);
  const [retirementYears, setRetirementYears] = useState<number>(30);

  const calc = useMemo(() => {
    const yearsSinceGrad = Math.max(0, 2026 - graduationYear);
    // اشتراك عضوية استرشادي حسب سنوات التخرج
    const membershipFee = yearsSinceGrad <= 5 ? 250 : yearsSinceGrad <= 15 ? 420 : 580;

    // تكلفة مشروع الرعاية الصحية الاسترشادية
    const engHealth = yearsSinceGrad <= 10 ? 550 : 750;
    const spouseHealth = includeSpouse ? 650 : 0;
    const childrenHealth = childrenCount * 350;
    const parentsHealth = parentsCount * 1100;
    const totalHealthcare = engHealth + spouseHealth + childrenHealth + parentsHealth;

    // التوفير السنوي المقدر من خصومات المنصة (متوسط 28% طبي، 15% تجاري)
    const medicalSavings = Math.round(annualMedicalSpend * 0.28);
    const retailSavings = Math.round(annualRetailSpend * 0.15);
    const totalSavings = medicalSavings + retailSavings;

    // المعاش النقابي الاسترشادي (قيمة أساسية + علاوة سنوات القيد)
    const estimatedMonthlyPension = Math.round(1600 + Math.min(retirementYears, 35) * 45);
    const netBenefit = totalSavings - (membershipFee + totalHealthcare);

    return {
      yearsSinceGrad,
      membershipFee,
      totalHealthcare,
      medicalSavings,
      retailSavings,
      totalSavings,
      estimatedMonthlyPension,
      netBenefit,
    };
  }, [graduationYear, includeSpouse, childrenCount, parentsCount, annualMedicalSpend, annualRetailSpend, retirementYears]);

  return (
    <div className="space-y-5">
      <div className="bg-gradient-to-l from-[#0B1F3A] to-emerald-800 text-white rounded-3xl p-5 sm:p-6 shadow-md">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-amber-400/20 text-amber-200 px-3 py-1 rounded-full border border-amber-300/30 mb-2">
          <Calculator className="w-3.5 h-3.5" /> أداة استرشادية ذكية للمهندس والأسرة
        </span>
        <h2 className="text-xl sm:text-2xl font-black">حاسبة خدمات النقابة (الاشتراك • الرعاية الصحية • المعاش • التوفير)</h2>
        <p className="text-xs sm:text-sm text-emerald-100 mt-1">
          احسب التزاماتك السنوية الاسترشادية وتعرف على قيمة التوفير الفعلي الذي تحققه لك بطاقة الخصم الرقمية لأسرتك.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Inputs */}
        <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 p-5 space-y-4">
          <h3 className="text-sm font-extrabold text-[#0B1F3A] border-b border-slate-100 pb-2.5">بيانات المهندس والأسرة</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">سنة التخرج: <span className="text-emerald-700">{graduationYear}</span></label>
              <input
                type="range"
                min={1985}
                max={2026}
                value={graduationYear}
                onChange={(e) => setGraduationYear(Number(e.target.value))}
                className="w-full accent-emerald-700"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">سنوات القيد عند التقاعد: <span className="text-emerald-700">{retirementYears} سنة</span></label>
              <input
                type="range"
                min={15}
                max={40}
                value={retirementYears}
                onChange={(e) => setRetirementYears(Number(e.target.value))}
                className="w-full accent-emerald-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <label className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={includeSpouse}
                onChange={(e) => setIncludeSpouse(e.target.checked)}
                className="accent-emerald-700"
              />
              <span>إضافة الزوج/الزوجة</span>
            </label>
            <div className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
              <label className="block text-[11px] font-bold text-slate-600">عدد الأبناء</label>
              <input
                type="number"
                min={0}
                max={8}
                value={childrenCount}
                onChange={(e) => setChildrenCount(Math.max(0, Math.min(8, Number(e.target.value))))}
                className="w-full bg-transparent text-sm font-black text-[#0B1F3A] focus:outline-none"
              />
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
              <label className="block text-[11px] font-bold text-slate-600">الوالدان</label>
              <input
                type="number"
                min={0}
                max={2}
                value={parentsCount}
                onChange={(e) => setParentsCount(Math.max(0, Math.min(2, Number(e.target.value))))}
                className="w-full bg-transparent text-sm font-black text-[#0B1F3A] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                متوسط إنفاق الأسرة السنوي على الخدمات الطبية (أشعة/تحاليل/عيادات):{' '}
                <span className="text-emerald-700 font-black">{annualMedicalSpend.toLocaleString()} ج.م</span>
              </label>
              <input
                type="range"
                min={2000}
                max={60000}
                step={1000}
                value={annualMedicalSpend}
                onChange={(e) => setAnnualMedicalSpend(Number(e.target.value))}
                className="w-full accent-emerald-700"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                متوسط الإنفاق السنوي على الخدمات التجارية والتعليمية: {' '}
                <span className="text-emerald-700 font-black">{annualRetailSpend.toLocaleString()} ج.م</span>
              </label>
              <input
                type="range"
                min={2000}
                max={80000}
                step={1000}
                value={annualRetailSpend}
                onChange={(e) => setAnnualRetailSpend(Number(e.target.value))}
                className="w-full accent-emerald-700"
              />
            </div>
          </div>
        </div>

        {/* Outputs */}
        <div className="lg:col-span-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 text-slate-500 text-xs font-bold mb-1">
                <ShieldCheck className="w-4 h-4 text-[#0B1F3A]" /> الاشتراك السنوي
              </div>
              <div className="text-2xl font-black text-[#0B1F3A]">{calc.membershipFee.toLocaleString()} <span className="text-xs font-bold">ج.م</span></div>
              <p className="text-[11px] text-slate-400 mt-1">أقدمية التخرج: {calc.yearsSinceGrad} سنة</p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 text-slate-500 text-xs font-bold mb-1">
                <HeartPulse className="w-4 h-4 text-rose-600" /> الرعاية الصحية للأسرة
              </div>
              <div className="text-2xl font-black text-rose-700">{calc.totalHealthcare.toLocaleString()} <span className="text-xs font-bold">ج.م</span></div>
              <p className="text-[11px] text-slate-400 mt-1">المهندس + {Number(includeSpouse) + childrenCount + parentsCount} تابعين</p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 text-slate-500 text-xs font-bold mb-1">
                <Coins className="w-4 h-4 text-amber-600" /> المعاش الشهري التقديري
              </div>
              <div className="text-2xl font-black text-amber-700">{calc.estimatedMonthlyPension.toLocaleString()} <span className="text-xs font-bold">ج.م</span></div>
              <p className="text-[11px] text-slate-400 mt-1">تقدير استرشادي عند سن التقاعد</p>
            </div>

            <div className="bg-emerald-50 rounded-2xl border border-emerald-200 p-4">
              <div className="flex items-center gap-2 text-emerald-800 text-xs font-bold mb-1">
                <PiggyBank className="w-4 h-4 text-emerald-700" /> التوفير السنوي المتوقع
              </div>
              <div className="text-2xl font-black text-emerald-800">{calc.totalSavings.toLocaleString()} <span className="text-xs font-bold">ج.م</span></div>
              <p className="text-[11px] text-emerald-700 mt-1">طبي {calc.medicalSavings.toLocaleString()} + تجاري {calc.retailSavings.toLocaleString()}</p>
            </div>
          </div>

          <div className="bg-gradient-to-l from-[#0B1F3A] to-[#12335e] text-white rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> صافي العائد الاقتصادي السنوي للأسرة
              </span>
              <span className="text-2xl font-black text-amber-300">
                {calc.netBenefit >= 0 ? `+${calc.netBenefit.toLocaleString()}` : calc.netBenefit.toLocaleString()} ج.م
              </span>
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              تغطي خصومات شبكة المتعاقدين الرقمية (بمتوسط 28% طبي و15% تجاري) تكلفة الاشتراك والرعاية الصحية بالكامل وتحقق وفراً حقيقياً للأسرة. الأرقام استرشادية وتخضع للائحة النقابة السارية.
            </p>
            <button
              onClick={() => setPortalSection('payments')}
              className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#0B1F3A] font-black text-xs cursor-pointer transition"
            >
              سداد الاشتراك أو الرعاية الصحية إلكترونياً الآن (Fawry / Paymob / InstaPay) ←
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
