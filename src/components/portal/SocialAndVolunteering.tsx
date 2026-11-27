import React from 'react';
import { Plane, HeartHandshake, MessageCircle, CheckCircle2 } from 'lucide-react';
import { useSyndicate } from '../../context/SyndicateContext';

export const SocialAndVolunteering: React.FC = () => {
  const { social, buildWhatsAppLink, showToast } = useSyndicate();

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <Plane className="w-6 h-6 text-emerald-700" />
            <span>الخدمات الأسرية والاجتماعية ومنصة التطوع</span>
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            الرحلات العائلية والمصايف، خصومات الأندية والأنشطة الرياضية، والقوافل الهندسية والبيئية التطوعية.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {social.map((act) => (
            <div key={act.id} className="rounded-xl border border-slate-200 p-5 flex flex-col justify-between gap-4 bg-slate-50/40">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="bg-emerald-100 text-emerald-800 font-bold px-2.5 py-0.5 rounded-full">{act.kind}</span>
                  <span className="font-mono text-slate-400">{act.code}</span>
                </div>
                <h3 className="text-base font-extrabold text-slate-900">{act.title}</h3>
                <p className="text-xs text-slate-500">
                  {act.governorate} • الموعد: {act.date}
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">{act.details}</p>
                <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-lg p-2.5 text-xs font-bold">
                  {act.discountOrBenefit}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-200">
                <button
                  onClick={() => showToast(`تم تسجيل رغبتك في "${act.title}" — سيتم التواصل عبر واتساب.`)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#0B1F3A] hover:bg-slate-800 text-white px-3 py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                  {act.kind === 'تطوع وقوافل' ? <HeartHandshake className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                  <span>{act.kind === 'تطوع وقوافل' ? 'سجل كمتطوع' : 'طلب حجز / اشتراك'}</span>
                </button>
                <a
                  href={buildWhatsAppLink(act.title, act.code)}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2 rounded-xl bg-[#25D366] text-white"
                  title="استفسر عبر واتساب"
                >
                  <MessageCircle className="w-4 h-4" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
