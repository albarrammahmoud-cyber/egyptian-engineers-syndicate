import React, { useState } from 'react';
import { Library, HelpCircle, MessageCircle, Send } from 'lucide-react';
import { useSyndicate } from '../../context/SyndicateContext';

export const DigitalLibrary: React.FC = () => {
  const { library, buildWhatsAppLink, showToast } = useSyndicate();
  const [typeFilter, setTypeFilter] = useState<string>('الكل');
  const [question, setQuestion] = useState('');
  const [division, setDivision] = useState('الهندسة المدنية');

  const types = ['الكل', 'كود هندسي', 'أرشيف مشروعات', 'تطوير مهني', 'مكتبة الأسرة'];
  const filtered = typeFilter === 'الكل' ? library : library.filter((l) => l.type === typeFilter);

  const handleAskExpert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    showToast(`تم توجيه استشارتك في "${division}" إلى الاستشاريين المتطوعين بالنقابة.`);
    setQuestion('');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <Library className="w-6 h-6 text-emerald-700" />
            <span>المكتبة الرقمية الهندسية والثقافية</span>
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            الكودات الهندسية مصنفة حسب الشعبة، أرشيف المشروعات التنموية، ومكتبة الأسرة.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {types.map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition border ${
                typeFilter === t
                  ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          {filtered.map((item) => (
            <div key={item.id} className="rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-3 bg-slate-50/50">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="bg-emerald-100 text-emerald-800 font-bold px-2.5 py-0.5 rounded-full">{item.type}</span>
                  <span className="font-mono text-slate-400">{item.code}</span>
                </div>
                <h3 className="text-sm font-extrabold text-slate-900">{item.title}</h3>
                <p className="text-xs font-semibold text-slate-500">الشعبة: {item.division}</p>
                <p className="text-xs text-slate-600">{item.description}</p>
              </div>
              <a
                href={buildWhatsAppLink(item.title, item.code, 'طلب نسخة أو استفسار عن المرجع')}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1.5 bg-[#25D366] text-white px-3 py-2 rounded-xl text-xs font-bold w-fit"
              >
                <MessageCircle className="w-4 h-4" />
                <span>استفسر عبر واتساب</span>
              </a>
            </div>
          ))}
        </div>
      </div>

      {/* Ask an Expert */}
      <form onSubmit={handleAskExpert} className="bg-gradient-to-l from-[#0B1F3A] to-[#13335E] text-white rounded-2xl p-6 shadow-md space-y-4">
        <div className="flex items-center gap-2 text-amber-300 text-xs font-bold">
          <HelpCircle className="w-4 h-4" />
          <span>خدمة "اسأل خبيراً" للتوجيه الفني لشباب المهندسين</span>
        </div>
        <h3 className="text-lg font-extrabold">تواصل مع الاستشاريين المتطوعين من أبناء النقابة</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <select
            value={division}
            onChange={(e) => setDivision(e.target.value)}
            className="bg-white/10 border border-white/20 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none"
          >
            <option className="text-slate-900" value="الهندسة المدنية">الهندسة المدنية</option>
            <option className="text-slate-900" value="الهندسة الكهربائية">الهندسة الكهربائية</option>
            <option className="text-slate-900" value="الهندسة الميكانيكية">الهندسة الميكانيكية</option>
            <option className="text-slate-900" value="الهندسة المعمارية">الهندسة المعمارية</option>
          </select>
          <input
            type="text"
            required
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="اكتب استفسارك الهندسي أو الفني باختصار..."
            className="md:col-span-2 bg-white text-slate-900 rounded-xl px-4 py-2.5 text-sm focus:outline-none"
          />
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>إرسال الاستشارة الفنية</span>
          </button>
        </div>
      </form>
    </div>
  );
};
