import React, { useState } from 'react';
import {
  GraduationCap,
  Cpu,
  Compass,
  Award,
  MessageCircle,
  BookOpen,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  HelpCircle,
} from 'lucide-react';
import { useSyndicate } from '../../context/SyndicateContext';

interface QuizQuestion {
  q: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const EducationPlatform: React.FC = () => {
  const { education, honorRoll, buildWhatsAppLink } = useSyndicate();
  const [stageFilter, setStageFilter] = useState<string>('الكل');

  // المعلم الذكي ومولّد الأسئلة الآمن للأطفال (المادة الخامسة — بند 5 وبند 7)
  const [tutorStage, setTutorStage] = useState('الإعدادية');
  const [tutorSubject, setTutorSubject] = useState('الرياضيات والعلوم');
  const [tutorTopic, setTutorTopic] = useState('قوانين الحركة والسرعة المنتظمة');
  const [tutorLoading, setTutorLoading] = useState(false);
  const [tutorExplanation, setTutorExplanation] = useState<string | null>(null);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [piiBlockedNotice, setPiiBlockedNotice] = useState(false);

  const stages = ['الكل', 'الابتدائية', 'الإعدادية', 'الثانوية', 'أكاديمية المستقبل', 'إرشاد أكاديمي'];
  const filtered = stageFilter === 'الكل' ? education : education.filter((e) => e.stage === stageFilter);

  const askSmartTutor = async (quizMode: boolean) => {
    if (!tutorTopic.trim() || tutorLoading) return;
    // فحص مبدئي على جهاز المستخدم لمنع إرسال أرقام هواتف أو أرقام قومية للأطفال
    const hasNumbers = /\d{8,}/.test(tutorTopic);
    setPiiBlockedNotice(hasNumbers);
    const safeTopic = tutorTopic.replace(/\d{8,}/g, '[محجوب_لحماية_الطفل]');

    setTutorLoading(true);
    setSelectedAnswers({});
    try {
      const res = await fetch('/api/ai/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'edu_tutor',
          prompt: safeTopic,
          contextData: { stage: tutorStage, subject: tutorSubject, quizMode },
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setTutorExplanation(data.reply);
        setQuizQuestions(Array.isArray(data.structured?.questions) ? data.structured.questions : []);
        if (data.piiRedactedCount > 0) setPiiBlockedNotice(true);
      }
    } catch {
      setTutorExplanation(`شرح استرشادي مبسط لدرس «${safeTopic}» (${tutorSubject} — ${tutorStage}): راجع التعريفات والقوانين في الكتاب المدرسي المعتمد وطبّق بأمثلة تدريبية.`);
    } finally {
      setTutorLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-l from-emerald-800 to-[#0B1F3A] text-white rounded-2xl p-6 shadow-md">
        <div className="flex items-center gap-2 text-amber-300 text-xs font-bold mb-2">
          <GraduationCap className="w-4 h-4" />
          <span>الخدمات التعليمية لأبناء المهندسين (المادة الخامسة — بند 5)</span>
        </div>
        <h2 className="text-2xl font-extrabold">المحتوى الدراسي المنظم، المعلم الذكي، ولوحة شرف المتفوقين</h2>
        <p className="text-slate-200 text-xs sm:text-sm mt-1">
          محتوى منظم حسب المرحلة والصف والمادة، مع أدوات ذكاء اصطناعي لشرح الدروس وإنشاء الاختبارات التدريبية وفق ضوابط حماية بيانات الأطفال وحقوق الملكية الفكرية.
        </p>
      </div>

      {/* Child-Safe AI Tutor & Quiz Generator */}
      <div className="bg-white rounded-2xl p-6 border-2 border-emerald-600/30 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">المعلم الذكي ومولّد الاختبارات التدريبية (AI)</h3>
              <p className="text-xs text-slate-500">اشرح أي مفهوم دراسي أو أنشئ أسئلة تدريبية فورية بدون تسجيل أي بيانات شخصية للطفل</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            حماية خصوصية الأطفال مفعّلة
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">المرحلة الدراسية</label>
            <select
              value={tutorStage}
              onChange={(e) => setTutorStage(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold bg-slate-50"
            >
              <option value="الابتدائية">المرحلة الابتدائية</option>
              <option value="الإعدادية">المرحلة الإعدادية</option>
              <option value="الثانوية">المرحلة الثانوية</option>
              <option value="أكاديمية المستقبل">أكاديمية المستقبل (برمجة وAI)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">المادة العلمية</label>
            <select
              value={tutorSubject}
              onChange={(e) => setTutorSubject(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold bg-slate-50"
            >
              <option value="الرياضيات والعلوم">الرياضيات والعلوم</option>
              <option value="الفيزياء والرياضيات التطبيقية">الفيزياء والرياضيات التطبيقية</option>
              <option value="الكيمياء والأحياء">الكيمياء والأحياء</option>
              <option value="البرمجة والذكاء الاصطناعي">البرمجة والذكاء الاصطناعي</option>
              <option value="اللغة العربية والإنجليزية">اللغة العربية والإنجليزية</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">عنوان الدرس أو المفهوم (لا تكتب أي بيانات شخصية)</label>
            <input
              type="text"
              value={tutorTopic}
              onChange={(e) => setTutorTopic(e.target.value)}
              placeholder="مثال: قانون أوم، نظرية فيثاغورس، الحلقات التكرارية في Python..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-slate-50"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={tutorLoading || !tutorTopic.trim()}
            onClick={() => askSmartTutor(false)}
            className="inline-flex items-center gap-1.5 bg-[#0B1F3A] hover:bg-slate-800 disabled:opacity-50 text-white px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-amber-300" />
            <span>{tutorLoading ? 'جارٍ التوليد...' : 'شرح مبسط للدرس (AI)'}</span>
          </button>
          <button
            type="button"
            disabled={tutorLoading || !tutorTopic.trim()}
            onClick={() => askSmartTutor(true)}
            className="inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
            <span>إنشاء اختبار تدريبي تفاعلي (Quiz)</span>
          </button>
        </div>

        {piiBlockedNotice && (
          <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 text-xs text-amber-900">
            🛡️ <strong>درع حماية بيانات الأطفال:</strong> تم رصد وحجب أرقام طويلة تلقائياً قبل معالجة الطلب التزاماً بعدم جمع أو إرسال أي بيانات شخصية للأطفال.
          </div>
        )}

        {(tutorExplanation || quizQuestions.length > 0) && (
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-4">
            {tutorExplanation && (
              <div className="text-xs text-slate-800 whitespace-pre-line leading-relaxed">{tutorExplanation}</div>
            )}

            {quizQuestions.length > 0 && (
              <div className="space-y-3 pt-2 border-t border-slate-200">
                <div className="text-xs font-extrabold text-[#0B1F3A]">أسئلة تدريبية تفاعلية لقياس الفهم:</div>
                {quizQuestions.map((qq, qIdx) => {
                  const chosen = selectedAnswers[qIdx];
                  const answered = chosen !== undefined;
                  return (
                    <div key={qIdx} className="bg-white rounded-xl p-3.5 border border-slate-200 space-y-2">
                      <div className="text-xs font-bold text-slate-900">{qIdx + 1}. {qq.q}</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {qq.options.map((opt, oIdx) => {
                          const isCorrect = oIdx === qq.correctIndex;
                          const isSelected = chosen === oIdx;
                          let cls = 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700';
                          if (answered) {
                            if (isCorrect) cls = 'border-emerald-500 bg-emerald-50 text-emerald-900 font-bold';
                            else if (isSelected) cls = 'border-rose-400 bg-rose-50 text-rose-800';
                          }
                          return (
                            <button
                              key={oIdx}
                              type="button"
                              onClick={() => setSelectedAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                              className={`text-right px-3 py-2 rounded-lg border text-xs cursor-pointer transition ${cls}`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {answered && (
                        <div className="text-[11px] text-emerald-800 bg-emerald-50/60 rounded-lg px-3 py-1.5 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>{qq.explanation}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-200">
              * تنويه دقة المحتوى والملكية الفكرية: الشرح والأسئلة مولّدة استرشادياً بالذكاء الاصطناعي ولا تغني عن الكتاب المدرسي المعتمد من وزارة التربية والتعليم، ولا تتضمن نسخاً لمصنفات محمية.
            </div>
          </div>
        )}
      </div>

      {/* Stage Filter */}
      <div className="flex flex-wrap gap-2">
        {stages.map((st) => (
          <button
            key={st}
            onClick={() => setStageFilter(st)}
            className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition border ${
              stageFilter === st
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {/* Resources Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((res) => (
          <div key={res.id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full text-xs font-bold">
                  {res.stage === 'أكاديمية المستقبل' ? (
                    <Cpu className="w-3.5 h-3.5" />
                  ) : res.stage === 'إرشاد أكاديمي' ? (
                    <Compass className="w-3.5 h-3.5" />
                  ) : (
                    <BookOpen className="w-3.5 h-3.5" />
                  )}
                  {res.stage}
                </span>
                <span className="text-[11px] font-mono text-slate-400">{res.code}</span>
              </div>
              <h3 className="text-base font-extrabold text-slate-900">{res.title}</h3>
              <p className="text-xs font-semibold text-amber-700">التخصص/المادة: {res.subject}</p>
              <p className="text-xs text-slate-600 leading-relaxed">{res.description}</p>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <a
                href={buildWhatsAppLink(res.title, res.code, 'طلب روابط المواد التعليمية')}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 bg-[#25D366] text-white px-3.5 py-2 rounded-xl text-xs font-bold"
              >
                <MessageCircle className="w-4 h-4" />
                <span>اطلب المادة عبر واتساب</span>
              </a>
            </div>
          </div>
        ))}
      </div>

      {/* Honor Roll (Privacy-respecting initials) */}
      <div className="bg-white rounded-2xl p-6 border border-amber-300/60 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-600" />
            <span>لوحة شرف المتفوقين (بيانات تجريبية تراعي خصوصية الأبناء)</span>
          </h3>
          <span className="text-xs font-bold text-amber-700 bg-amber-50 px-3 py-1 rounded-full">دفعة 2026</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {honorRoll.map((h) => (
            <div key={h.id} className="rounded-xl bg-gradient-to-b from-amber-50/80 to-white border border-amber-200 p-4 space-y-1.5">
              <span className="inline-block text-[11px] font-bold bg-amber-600 text-white px-2.5 py-0.5 rounded-full">
                {h.category}
              </span>
              <h4 className="text-base font-extrabold text-slate-900">{h.studentName}</h4>
              <p className="text-xs text-slate-500">{h.engineerParent} • {h.governorate}</p>
              <p className="text-xs font-semibold text-emerald-800 pt-1">{h.achievement}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
