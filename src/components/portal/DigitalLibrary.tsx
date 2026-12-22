import React, { useState } from 'react';
import { Library, HelpCircle, MessageCircle, Send, Download, Search, ShieldCheck } from 'lucide-react';
import { useSyndicate } from '../../context/SyndicateContext';
import type { LibraryResource } from '../../types';

export const DigitalLibrary: React.FC = () => {
  const { library, buildWhatsAppLink, submitTicket } = useSyndicate();
  const [typeFilter, setTypeFilter] = useState<string>('الكل');
  const [searchQuery, setSearchQuery] = useState('');
  const [question, setQuestion] = useState('');
  const [division, setDivision] = useState('الهندسة المدنية');

  const types = ['الكل', 'كود هندسي', 'أرشيف مشروعات', 'تطوير مهني', 'مكتبة الأسرة'];
  const filtered = library.filter((l) => {
    if (typeFilter !== 'الكل' && l.type !== typeFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      return `${l.title} ${l.division} ${l.description} ${l.code}`.toLowerCase().includes(q);
    }
    return true;
  });

  const handleDownloadGuide = (item: LibraryResource) => {
    const content = [
      `نقابة المهندسين بالبحيرة — المكتبة الرقمية الهندسية والثقافية`,
      `========================================================`,
      `العنوان: ${item.title}`,
      `التصنيف: ${item.type} | الشعبة: ${item.division}`,
      `الكود المرجعي: ${item.code}`,
      `حالة حقوق النشر والترخيص: ${item.license || 'مادة مسموح بنشرها للأعضاء'}`,
      ``,
      `ملخص المرجع:`,
      item.description,
      ``,
      `ملاحظة حقوق الملكية الفكرية (المادة الخامسة - بند 4):`,
      `تُتاح التنزيلات المباشرة حصراً للأدلة والمواد المملوكة للنقابة أو ذات الرخص المفتوحة، بينما تُربط الكودات القياسية بجهات إصدارها الرسمية.`,
    ].join('\n');

    const blob = new Blob(['\uFEFF' + content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${item.code}-summary.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAskExpert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    const ok = await submitTicket({
      kind: 'expert',
      subject: `استشارة فنية (${division})`,
      body: question.trim(),
    });
    if (ok) setQuestion('');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
              <Library className="w-6 h-6 text-emerald-700" />
              <span>المكتبة الرقمية الهندسية والثقافية</span>
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              مكتبة مصنفة للأكواد والأدلة الفنية والمراجع وأرشيف المشروعات، مع البحث والتنزيل حيث تسمح حقوق النشر والتراخيص.
            </p>
          </div>
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث في المكتبة والأكواد..."
              className="w-full pr-9 pl-3 py-2 rounded-xl border border-slate-300 text-xs focus:border-emerald-600 focus:outline-none bg-slate-50"
            />
          </div>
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
          {filtered.map((item) => {
            const canDownload = item.downloadable !== false && item.type !== 'كود هندسي';
            return (
              <div key={item.id} className="rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-3 bg-slate-50/50">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="bg-emerald-100 text-emerald-800 font-bold px-2.5 py-0.5 rounded-full">{item.type}</span>
                    <span className="font-mono text-slate-400">{item.code}</span>
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-900">{item.title}</h3>
                  <p className="text-xs font-semibold text-slate-500">الشعبة: {item.division}</p>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
                  <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>الترخيص وحقوق النشر: {item.license || 'ملخص استرشادي — مراعاة حقوق النشر'}</span>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/70">
                  {canDownload && (
                    <button
                      type="button"
                      onClick={() => handleDownloadGuide(item)}
                      className="inline-flex items-center gap-1.5 bg-[#0B1F3A] hover:bg-slate-800 text-white px-3 py-2 rounded-xl text-xs font-bold cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>تنزيل الملخص المسموح بنشره</span>
                    </button>
                  )}
                  <a
                    href={buildWhatsAppLink(item.title, item.code, 'استفسار عن الاطلاع بمكتبة النقابة')}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 bg-[#25D366] text-white px-3 py-2 rounded-xl text-xs font-bold"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>استفسر عبر واتساب</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Ask an Expert — saved in unified tickets DB */}
      <form onSubmit={handleAskExpert} className="bg-gradient-to-l from-[#0B1F3A] to-[#13335E] text-white rounded-2xl p-6 shadow-md space-y-4">
        <div className="flex items-center gap-2 text-amber-300 text-xs font-bold">
          <HelpCircle className="w-4 h-4" />
          <span>خدمة "اسأل خبيراً" للتوجيه الفني لشباب المهندسين (مرتبطة بنظام التذاكر المركزي)</span>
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
            <option className="text-slate-900" value="هندسة الحاسبات والاتصالات">هندسة الحاسبات والاتصالات</option>
          </select>
          <input
            type="text"
            required
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="اكتب استفسارك الهندسي أو الفني ليُسجّل برقم متابعة..."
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
