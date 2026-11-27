import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, X, Send, Bot, User, Cpu } from 'lucide-react';
import { useSyndicate } from '../../context/SyndicateContext';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  source?: 'gemini' | 'local_smart';
}

export const AIAssistantWidget: React.FC = () => {
  const { selectedGov, selectedCenter, engineer } = useSyndicate();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `أهلاً بك م. ${engineer.name.split(' ')[1] || engineer.name} 👋\nأنا المساعد الذكي لنقابة المهندسين المصرية.\nاسألني عن أقرب الخصومات الطبية والتجارية في ${selectedGov} (${selectedCenter})، أو الفعاليات، أو بطاقات QR للأسرة.`,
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
    'ما الفعاليات المتاحة حالياً؟',
    'كيف أضيف أفراد أسرتي لبطاقة QR؟',
    'أريد تصفح الأكواد الهندسية',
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
          { id: `a-${Date.now()}`, role: 'assistant', text: data.reply, source: data.source },
        ]);
      } else {
        throw new Error('AI request failed');
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: `للبحث عن "${clean}" في ${selectedGov} (${selectedCenter})، يمكنك استخدام تبويب «الخصومات والموردين» أو «اللجان والإعلام» في البوابة، أو التواصل عبر زر واتساب المباشر.`,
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
          title="المساعد النقابي الذكي (AI)"
        >
          <Sparkles className="w-5 h-5 text-amber-300 animate-pulse" />
          <span className="text-xs font-extrabold hidden sm:inline">المساعد الذكي (AI)</span>
        </button>
      ) : (
        <div className="w-[calc(100vw-2rem)] sm:w-[390px] max-w-[390px] h-[75vh] max-h-[520px] bg-white rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-l from-[#0B1F3A] to-[#046A38] text-white px-4 py-3.5 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center">
                <Bot className="w-5 h-5 text-amber-300" />
              </div>
              <div>
                <h3 className="text-xs font-extrabold flex items-center gap-1.5">
                  <span>المساعد النقابي الذكي</span>
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                </h3>
                <p className="text-[10px] text-emerald-200">
                  النطاق: {selectedGov} — {selectedCenter}
                </p>
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="p-1.5 rounded-xl hover:bg-white/10 cursor-pointer transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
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
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line shadow-xs ${
                    m.role === 'user'
                      ? 'bg-[#0B1F3A] text-white rounded-tr-none'
                      : 'bg-white text-slate-800 border border-slate-200 rounded-tl-none'
                  }`}
                >
                  {m.text}
                  {m.role === 'assistant' && m.source && (
                    <div className="mt-1.5 pt-1 border-t border-slate-100 flex items-center gap-1 text-[9px] text-slate-400">
                      <Cpu className="w-2.5 h-2.5" />
                      <span>{m.source === 'gemini' ? 'مدعوم بـ Gemini AI' : 'محرك البحث الذكي المحلي'}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="inline-block w-3.5 h-3.5 border-2 border-emerald-600/30 border-t-emerald-600 rounded-full animate-spin" />
                <span>جارٍ البحث وصياغة الإجابة...</span>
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

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input);
            }}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="اكتب سؤالك هنا..."
              className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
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
