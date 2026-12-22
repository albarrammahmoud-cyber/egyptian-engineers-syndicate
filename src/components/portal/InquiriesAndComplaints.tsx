import React, { useState } from 'react';
import { MessageSquarePlus, Send, CheckCircle2, Clock, MessageCircle } from 'lucide-react';
import { useSyndicate } from '../../context/SyndicateContext';
import type { SupportTicket } from '../../types';

const KIND_LABELS: Record<SupportTicket['kind'], string> = {
  inquiry: 'استفسار نقابي / خدمي',
  complaint: 'شكوى رسمية',
  suggestion: 'مقترح تطويري',
  expert: 'استشارة فنية (اسأل خبيراً)',
};

const STATUS_LABELS: Record<SupportTicket['status'], { label: string; badge: string }> = {
  new: { label: 'جديد — قيد الاستلام', badge: 'bg-amber-100 text-amber-800' },
  in_progress: { label: 'قيد الفحص والمعالجة', badge: 'bg-blue-100 text-blue-800' },
  resolved: { label: 'تم الرد والمعالجة ✓', badge: 'bg-emerald-100 text-emerald-800' },
  closed: { label: 'مغلق', badge: 'bg-slate-200 text-slate-700' },
};

export const InquiriesAndComplaints: React.FC = () => {
  const { tickets, submitTicket, selectedGov, selectedCenter, buildWhatsAppLink } = useSyndicate();
  const [kind, setKind] = useState<SupportTicket['kind']>('inquiry');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !body.trim() || submitting) return;
    setSubmitting(true);
    const ok = await submitTicket({ kind, subject: subject.trim(), body: body.trim() });
    if (ok) {
      setSubject('');
      setBody('');
    }
    setSubmitting(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-l from-[#0B1F3A] to-[#13335E] text-white rounded-2xl p-6 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 px-3 py-1 rounded-full text-xs font-bold mb-2">
            <MessageSquarePlus className="w-4 h-4" />
            <span>منظومة التواصل والشكاوى والمقترحات (المادة الرابعة — أولاً وثانياً)</span>
          </div>
          <h2 className="text-2xl font-extrabold">تقديم الاستفسارات والشكاوى والمقترحات النقابية</h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            تُسجّل رسالتك مباشرة في قاعدة البيانات المركزية برقم تتبع، وتُوجّه لمسؤول النقابة المختص في ({selectedGov} — {selectedCenter}) للرد الرسمي مع إشعار فوري.
          </p>
        </div>
        <a
          href={buildWhatsAppLink('خدمة الأعضاء بنقابة المهندسين', 'SUP-DIRECT')}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 bg-[#25D366] hover:bg-[#1ebe5d] text-white px-4 py-2.5 rounded-xl text-xs font-bold shrink-0 w-fit"
        >
          <MessageCircle className="w-4 h-4" />
          <span>تواصل فوري عبر واتساب</span>
        </a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Submission Form */}
        <form onSubmit={handleSubmit} className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4 h-fit">
          <h3 className="text-base font-extrabold text-slate-900">إرسال رسالة جديدة للإدارة أو اللجان</h3>

          <div className="grid grid-cols-2 gap-2">
            {(['inquiry', 'complaint', 'suggestion', 'expert'] as SupportTicket['kind'][]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`py-2 px-2.5 rounded-xl text-xs font-bold border cursor-pointer transition text-right ${
                  kind === k
                    ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {KIND_LABELS[k]}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">عنوان الموضوع</label>
            <input
              type="text"
              required
              minLength={4}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="مثال: مقترح تفعيل ورش عمل التحول الرقمي بكفر الدوار"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs focus:border-emerald-600 focus:outline-none bg-slate-50"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">التفاصيل الكاملة</label>
            <textarea
              required
              rows={4}
              minLength={8}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="اكتب تفاصيل استفسارك أو شكواك أو مقترحك بوضوح..."
              className="w-full rounded-xl border border-slate-300 p-3.5 text-xs focus:border-emerald-600 focus:outline-none bg-slate-50"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white py-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer transition"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'جارٍ التسجيل في قاعدة البيانات...' : 'إرسال وتسجيل رقم المتابعة'}</span>
          </button>
        </form>

        {/* Member Tickets History & Official Responses */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-slate-900">سجل رسائلك ومتابعة ردود النقابة ({tickets.length})</h3>
            <span className="text-[11px] text-slate-500">مرتبط مباشرة بلوحة التحكم المركزية</span>
          </div>

          {tickets.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500">
              لا توجد رسائل مسجلة بعد. استخدم النموذج المجاور لإرسال استفسار أو شكوى أو مقترح.
            </div>
          ) : (
            <div className="space-y-3">
              {tickets.map((t) => {
                const st = STATUS_LABELS[t.status] || STATUS_LABELS.new;
                return (
                  <div key={t.id} className="rounded-xl border border-slate-200 p-4 space-y-2.5 bg-slate-50/50">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div className="flex items-center gap-2">
                        <span className="bg-[#0B1F3A] text-amber-300 font-bold px-2.5 py-0.5 rounded-full">
                          {KIND_LABELS[t.kind] || t.kind}
                        </span>
                        <span className="font-mono text-slate-400">#{t.id}</span>
                      </div>
                      <span className={`px-2.5 py-0.5 rounded-full font-bold ${st.badge}`}>{st.label}</span>
                    </div>
                    <h4 className="text-sm font-extrabold text-slate-900">{t.subject}</h4>
                    <p className="text-xs text-slate-600 leading-relaxed">{t.body}</p>
                    <div className="text-[11px] text-slate-400 flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{t.createdAt?.slice(0, 10)}</span>
                      {t.governorate && <span>• {t.governorate} ({t.center})</span>}
                    </div>
                    {t.response && (
                      <div className="mt-2 bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-950 space-y-1">
                        <div className="font-extrabold text-emerald-800 flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>الرد الرسمي من النقابة:</span>
                        </div>
                        <p className="leading-relaxed">{t.response}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
