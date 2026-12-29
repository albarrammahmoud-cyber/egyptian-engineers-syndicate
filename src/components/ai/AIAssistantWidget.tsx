import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, X, Send, Bot, User, Cpu, ShieldCheck, Mic, MicOff, Volume2, VolumeX } from 'lucide-react';
import { useSyndicate } from '../../context/SyndicateContext';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  source?: 'gemini' | 'local_smart';
  piiRedactedCount?: number;
}

export const AIAssistantWidget: React.FC = () => {
  const { selectedGov, selectedCenter, engineer } = useSyndicate();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  const speakArabic = (text: string) => {
    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text.replace(/[*#_`]/g, '').slice(0, 400));
      utter.lang = 'ar-EG';
      utter.rate = 1.02;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore TTS errors
    }
  };

  const toggleVoiceInput = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const SR =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;
    if (!SR) {
      setMessages((prev) => [
        ...prev,
        {
          id: `v-${Date.now()}`,
          role: 'assistant',
          text: 'المتصفح الحالي لا يدعم الإدخال الصوتي المباشر؛ جرّب Google Chrome أو Microsoft Edge للاستخدام الصوتي العربي.',
          source: 'local_smart',
        },
      ]);
      return;
    }
    const rec = new SR() as {
      lang: string;
      interimResults: boolean;
      maxAlternatives: number;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
      stop: () => void;
    };
    rec.lang = 'ar-EG';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript.trim()) {
        setInput(transcript);
        sendPrompt(transcript);
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `أهلاً بك م. ${engineer.name.split(' ')[1] || engineer.name} 👋\nأنا المساعد الذكي المسؤول لنقابة المهندسين بالبحيرة.\nاسألني عن الخصومات الطبية والتجارية في ${selectedGov} (${selectedCenter})، دليل الرواتب، الوظائف، المعلم الذكي، أو الشكاوى.`,
      source: 'local_smart',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, open]);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener('open-ai-assistant', onOpen);
    return () => window.removeEventListener('open-ai-assistant', onOpen);
  }, []);

  const quickPrompts = [
    `أقرب خصومات طبية في ${selectedCenter}`,
    'أريد الاطلاع على دليل الرواتب المهنية',
    'ما الوظائف والفعاليات المتاحة؟',
    'كيف أقدم شكوى أو مقترحاً للنقابة؟',
  ];

  const sendPrompt = async (text: string) => {
    const clean = text.trim();
    if (!clean || loading) return;

    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text: clean };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'member',
          prompt: clean,
          governorate: selectedGov,
          center: selectedCenter,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: data.reply,
            source: data.source,
            piiRedactedCount: data.piiRedactedCount,
          },
        ]);
        if (autoSpeak && data.reply) speakArabic(data.reply);
      } else {
        throw new Error('AI request failed');
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: `للبحث عن "${clean}" في ${selectedGov} (${selectedCenter})، يمكنك استخدام شريط البحث الذكي الموحد أعلى البوابة الإلكترونية.`,
          source: 'local_smart',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-50 no-print" dir="rtl">
      {!open ? (
        <button
          onClick={() => setOpen(true)}
          className="flex items-center gap-2.5 bg-gradient-to-l from-[#0B1F3A] to-emerald-800 hover:from-[#0f294d] hover:to-emerald-700 text-white px-4 py-3.5 rounded-full shadow-2xl border border-amber-400/50 cursor-pointer transition-transform hover:scale-105"
          title="المساعد النقابي الذكي المسؤول (AI)"
        >
          <Sparkles className="w-5 h-5 text-amber-300 animate-pulse" />
          <span className="text-xs font-extrabold hidden sm:inline">المساعد الذكي (AI)</span>
        </button>
      ) : (
        <div className="w-[calc(100vw-2rem)] sm:w-[395px] max-w-[395px] h-[76vh] max-h-[545px] bg-white rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-l from-[#0B1F3A] to-[#046A38] text-white px-4 py-3 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center">
                <Bot className="w-5 h-5 text-amber-300" />
              </div>
              <div>
                <h3 className="text-xs font-extrabold flex items-center gap-1.5">
                  <span>المساعد النقابي الذكي المسؤول</span>
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                </h3>
                <p className="text-[10px] text-emerald-200 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" />
                  <span>حجب البيانات الشخصية مفعّل • {selectedGov} ({selectedCenter})</span>
                </p>
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              aria-label="إغلاق المساعد الذكي"
              className="p-1.5 rounded-xl hover:bg-white/10 cursor-pointer transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Responsible AI Transparency Strip (Article 5 - Item 7) */}
          <div className="bg-amber-50 border-b border-amber-200 px-3 py-1.5 text-[10px] text-amber-900 font-semibold">
            تنبيه: لا تدخل بيانات سرية؛ المخرجات استرشادية وتستند لقاعدة بيانات النقابة المعتمدة.
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex gap-2 ${m.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                    m.role === 'user'
                      ? 'bg-[#0B1F3A] text-amber-300'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {m.role === 'user' ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                </div>
                <div
                  className={`max-w-[83%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line shadow-xs ${
                    m.role === 'user'
                      ? 'bg-[#0B1F3A] text-white rounded-tr-none'
                      : 'bg-white text-slate-800 border border-slate-200 rounded-tl-none'
                  }`}
                >
                  {m.text}
                  {m.role === 'assistant' && (
                    <div className="mt-1.5 pt-1 border-t border-slate-100 flex flex-wrap items-center justify-between gap-1 text-[9px] text-slate-400">
                      <span className="flex items-center gap-1">
                        <Cpu className="w-2.5 h-2.5" />
                        {m.source === 'gemini' ? 'Gemini 2.5 Flash (مُنقى الخصوصية)' : 'محرك SQL الذكي المحلي'}
                      </span>
                      {(m.piiRedactedCount ?? 0) > 0 && (
                        <span className="text-emerald-700 font-bold">
                          تم حجب {m.piiRedactedCount} بيان شخصي
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="inline-block w-3.5 h-3.5 border-2 border-emerald-600/30 border-t-emerald-600 rounded-full animate-spin" />
                <span>جارٍ البحث وصياغة الإجابة الموثقة...</span>
              </div>
            )}
          </div>

          {/* Quick Prompts */}
          <div className="px-3 py-2 bg-white border-t border-slate-100 flex gap-1.5 overflow-x-auto shrink-0">
            {quickPrompts.map((qp) => (
              <button
                key={qp}
                onClick={() => sendPrompt(qp)}
                className="text-[10px] font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 px-2.5 py-1 rounded-full shrink-0 cursor-pointer transition"
              >
                {qp}
              </button>
            ))}
          </div>

          {/* Input + Arabic Voice Controls */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input);
            }}
            className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-1.5 shrink-0"
          >
            <button
              type="button"
              onClick={toggleVoiceInput}
              title={listening ? 'إيقاف الاستماع الصوتي' : 'تحدث بالعربية (مساعد صوتي)'}
              aria-label="إدخال صوتي عربي"
              className={`p-2.5 rounded-xl cursor-pointer transition ${
                listening
                  ? 'bg-rose-600 text-white animate-pulse'
                  : 'bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800'
              }`}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !autoSpeak;
                setAutoSpeak(next);
                if (!next && 'speechSynthesis' in window) window.speechSynthesis.cancel();
              }}
              title={autoSpeak ? 'إيقاف القراءة الصوتية للردود' : 'تفعيل القراءة الصوتية للردود'}
              aria-label="قراءة صوتية للردود"
              className={`p-2.5 rounded-xl cursor-pointer transition ${
                autoSpeak
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-500'
              }`}
            >
              {autoSpeak ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={listening ? 'جارٍ الاستماع لصوتك بالعربية...' : 'اسأل بالكتابة أو بالصوت...'}
              aria-label="إدخال سؤال للمساعد الذكي"
              className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label="إرسال"
              className="bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 text-white p-2.5 rounded-xl cursor-pointer transition"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
