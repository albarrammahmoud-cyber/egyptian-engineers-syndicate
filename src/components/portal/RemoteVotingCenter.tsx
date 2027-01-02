import React, { useEffect, useState } from 'react';
import {
  Vote,
  ShieldCheck,
  Lock,
  Smartphone,
  MessageCircle,
  CheckCircle2,
  KeyRound,
  Search,
  Copy,
  RefreshCw,
  Award,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import { getAuthHeaders, useSyndicate } from '../../context/SyndicateContext';

interface CandidateItem {
  id: string;
  electionId: string;
  name: string;
  syndicateNumber: string;
  division: string;
  positionTitle: string;
  listName: string;
  bio: string;
  symbolCode: string;
  votes: number | null;
  percent: number;
}

interface ElectionItem {
  id: string;
  title: string;
  electionType: 'general' | 'branch' | 'midterm';
  scopeLabel: string;
  description: string;
  status: 'upcoming' | 'open' | 'closed';
  showLiveResults: boolean;
  startsAt: string;
  endsAt: string;
  totalVotes: number;
  hasVoted: boolean;
  registeredPhoneMasked: string;
  candidates: CandidateItem[];
}

interface Props {
  isAdminView?: boolean;
  compact?: boolean;
}

const TYPE_LABELS: Record<ElectionItem['electionType'], string> = {
  general: 'النقابة العامة',
  branch: 'النقابة الفرعية (البحيرة)',
  midterm: 'التجديد النصفي للشُعب',
};

export const RemoteVotingCenter: React.FC<Props> = ({ isAdminView = false, compact = false }) => {
  const { showToast, authUser } = useSyndicate();
  const [elections, setElections] = useState<ElectionItem[]>([]);
  const [activeId, setActiveId] = useState<string>('el-general-2027');
  const [selectedCandidateId, setSelectedCandidateId] = useState<string>('');
  const [channel, setChannel] = useState<'sms' | 'whatsapp'>('sms');
  const [otpId, setOtpId] = useState<string | null>(null);
  const [demoCode, setDemoCode] = useState<string | null>(null);
  const [otpInput, setOtpInput] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [sealedReceipt, setSealedReceipt] = useState<{ receiptCode: string; blockHash: string; castAt: string } | null>(null);

  // التحقق من إيصال وسلامة السلسلة
  const [receiptQuery, setReceiptQuery] = useState('');
  const [receiptResult, setReceiptResult] = useState<{ valid: boolean; text: string } | null>(null);
  const [chainResult, setChainResult] = useState<{ chainValid: boolean; totalSealedBallots: number; latestBlockHash: string } | null>(null);

  const loadElections = async () => {
    try {
      const res = await fetch('/api/elections', { headers: getAuthHeaders() });
      if (res.ok) {
        const data: ElectionItem[] = await res.json();
        setElections(data);
        if (data.length > 0 && !data.some((e) => e.id === activeId)) {
          setActiveId(data[0].id);
        }
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadElections();
  }, [authUser?.id]);

  const activeElection = elections.find((e) => e.id === activeId) || elections[0];

  const handleSelectElection = (id: string) => {
    setActiveId(id);
    setSelectedCandidateId('');
    setOtpId(null);
    setDemoCode(null);
    setOtpInput('');
    setSealedReceipt(null);
    setReceiptResult(null);
    setChainResult(null);
  };

  const requestVoteOtp = async () => {
    if (!activeElection || !selectedCandidateId) {
      showToast('يرجى اختيار مرشح واحد أولاً قبل طلب رمز التحقق');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/elections/${activeElection.id}/request-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ channel }),
      });
      const data = await res.json();
      if (res.ok) {
        setOtpId(data.otpId);
        setDemoCode(data.demoCode);
        setOtpInput(data.demoCode || '');
        showToast(`تم إرسال رمز التصويت السري إلى هاتفك المسجل (${data.maskedPhone})`);
      } else {
        showToast(data.error || 'تعذر إرسال رمز التصويت');
      }
    } finally {
      setLoading(false);
    }
  };

  const castSecretVote = async () => {
    if (!activeElection || !selectedCandidateId || !otpId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/elections/${activeElection.id}/cast`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({
          candidateId: selectedCandidateId,
          otpId,
          code: otpInput,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setSealedReceipt({ receiptCode: data.receiptCode, blockHash: data.blockHash, castAt: data.castAt });
        setReceiptQuery(data.receiptCode);
        setOtpId(null);
        setDemoCode(null);
        setOtpInput('');
        showToast('تم إيداع صوتك المشفر بنجاح بسرية تامة 100% ✓');
        await loadElections();
      } else {
        showToast(data.error || 'تعذر إتمام التصويت');
      }
    } finally {
      setLoading(false);
    }
  };

  const verifyReceipt = async () => {
    if (!activeElection || !receiptQuery.trim()) return;
    const res = await fetch(`/api/elections/${activeElection.id}/verify-receipt/${encodeURIComponent(receiptQuery.trim())}`);
    const data = await res.json();
    if (res.ok && data.valid) {
      setReceiptResult({
        valid: true,
        text: `✓ الإيصال (${data.receiptCode}) موثق ومختوم داخل الصندوق المشفر AES-256-GCM (تجزئة: ${String(data.blockHash).slice(0, 18)}...) دون كشف هويتك أو اختيارك.`,
      });
    } else {
      setReceiptResult({ valid: false, text: data.error || 'لم يتم العثور على الإيصال' });
    }
  };

  const verifyChain = async () => {
    if (!activeElection) return;
    const res = await fetch(`/api/elections/${activeElection.id}/verify-integrity`);
    if (res.ok) {
      const data = await res.json();
      setChainResult(data);
      showToast(data.chainValid ? 'سلسلة الكتل التشفيرية سليمة 100% دون أي تلاعب ✓' : 'تم رصد خلل في السلسلة!');
    }
  };

  const toggleElectionStatus = async (status: 'open' | 'closed') => {
    if (!activeElection) return;
    const res = await fetch(`/api/admin/elections/${activeElection.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      showToast(status === 'open' ? 'تم فتح باب التصويت الإلكتروني ✓' : 'تم إغلاق باب التصويت واعتماد الصندوق ✓');
      await loadElections();
    } else {
      const err = await res.json().catch(() => ({}));
      showToast(err.error || 'يتطلب صلاحية مدير عام أو مدير النقابة الفرعية');
    }
  };

  return (
    <div className="space-y-4">
      {/* Sovereign Hero Header */}
      <div className="bg-gradient-to-l from-[#0B1F3A] via-[#0e2a50] to-[#046A38] text-white rounded-3xl p-5 shadow-md space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-amber-400/20 text-amber-200 px-3 py-1 rounded-full border border-amber-300/30">
            <Lock className="w-3.5 h-3.5" /> تشفير AES-256-GCM • سرية تامة 100% • سلسلة SHA-256 ضد التلاعب
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-white/10 px-3 py-1 rounded-full">
            <Smartphone className="w-3.5 h-3.5 text-emerald-300" />
            هاتفك المسجل بالنقابة: <span className="font-mono">{activeElection?.registeredPhoneMasked || '*******5678'}</span>
          </span>
        </div>
        <h2 className={`${compact ? 'text-base' : 'text-xl sm:text-2xl'} font-black flex items-center gap-2`}>
          <Vote className="w-6 h-6 text-amber-300 shrink-0" />
          <span>منظومة التصويت الإلكتروني السري عن بُعد (انتخابات النقابة)</span>
        </h2>
        <p className="text-xs text-emerald-100 leading-relaxed">
          شارك بأمان وسرية 100% في انتخابات <strong>النقابة العامة</strong> و<strong>النقابة الفرعية</strong> و<strong>التجديد النصفي</strong> عبر هاتفك المسجل بقاعدة بيانات النقابة؛ يُفصل سجل الأهلية تماماً عن صندوق الأصوات المشفر لضمان استحالة كشف هوية الناخب أو اختياره.
        </p>
      </div>

      {/* 3 Election Track Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {elections.map((el) => {
          const active = el.id === activeElection?.id;
          return (
            <button
              key={el.id}
              type="button"
              onClick={() => handleSelectElection(el.id)}
              className={`text-right p-3.5 rounded-2xl border transition cursor-pointer ${
                active
                  ? 'bg-[#0B1F3A] text-white border-[#0B1F3A] shadow-md'
                  : 'bg-white text-slate-800 border-slate-200 hover:border-emerald-500'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${active ? 'bg-amber-400 text-[#0B1F3A]' : 'bg-emerald-100 text-emerald-800'}`}>
                  {TYPE_LABELS[el.electionType]}
                </span>
                <span className={`text-[10px] font-bold ${el.status === 'open' ? (active ? 'text-emerald-300' : 'text-emerald-700') : 'text-rose-500'}`}>
                  {el.status === 'open' ? '● التصويت مفتوح' : '● مغلق'}
                </span>
              </div>
              <div className="text-xs font-extrabold leading-snug">{el.title}</div>
              <div className={`text-[10px] mt-1.5 flex items-center justify-between ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                <span>الأصوات المختومة: {el.totalVotes}</span>
                {el.hasVoted && <span className="text-emerald-400 font-black">✓ تم التصويت</span>}
              </div>
            </button>
          );
        })}
      </div>

      {activeElection && (
        <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 space-y-4 shadow-xs">
          {/* Election Header & Admin Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm sm:text-base font-black text-[#0B1F3A]">{activeElection.title}</h3>
              <p className="text-xs text-slate-500 mt-0.5">{activeElection.scopeLabel} • {activeElection.description}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={verifyChain}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-bold cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" /> فحص سلامة السلسلة SHA-256
              </button>
              {isAdminView && (
                <button
                  type="button"
                  onClick={() => toggleElectionStatus(activeElection.status === 'open' ? 'closed' : 'open')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black text-white cursor-pointer ${
                    activeElection.status === 'open' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-700 hover:bg-emerald-800'
                  }`}
                >
                  {activeElection.status === 'open' ? 'إغلاق الصندوق الآن' : 'فتح باب التصويت'}
                </button>
              )}
            </div>
          </div>

          {chainResult && (
            <div className={`rounded-2xl p-3.5 text-xs font-bold flex items-center justify-between gap-2 border ${
              chainResult.chainValid ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}>
              <span className="flex items-center gap-2">
                {chainResult.chainValid ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> : <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />}
                <span>
                  {chainResult.chainValid
                    ? `سلسلة الكتل سليمة 100% — إجمالي البطاقات المختومة: ${chainResult.totalSealedBallots} • أحدث بصمة: ${chainResult.latestBlockHash.slice(0, 18)}...`
                    : 'تم اكتشاف تعارض في سلسلة الكتل!'}
                </span>
              </span>
            </div>
          )}

          {/* Candidates List */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {activeElection.candidates.map((c) => {
              const selected = selectedCandidateId === c.id;
              return (
                <div
                  key={c.id}
                  onClick={() => !activeElection.hasVoted && activeElection.status === 'open' && setSelectedCandidateId(c.id)}
                  className={`rounded-2xl border p-4 transition flex flex-col justify-between gap-3 ${
                    activeElection.hasVoted || activeElection.status !== 'open'
                      ? 'bg-slate-50/70 border-slate-200'
                      : selected
                      ? 'bg-emerald-50 border-emerald-600 ring-2 ring-emerald-500/25 cursor-pointer'
                      : 'bg-white border-slate-200 hover:border-emerald-400 cursor-pointer'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900">
                        الرمز: {c.symbolCode}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">قيد {c.syndicateNumber}</span>
                    </div>
                    <h4 className="text-sm font-black text-[#0B1F3A]">{c.name}</h4>
                    <div className="text-[11px] font-bold text-emerald-700">{c.positionTitle} • {c.division}</div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">{c.bio}</p>
                  </div>

                  {/* Live Tally Bar */}
                  {c.votes !== null && (
                    <div className="space-y-1 pt-2 border-t border-slate-100">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                        <span>الفرز اللحظي المشفر</span>
                        <span className="text-emerald-700">{c.votes} صوت ({c.percent}%)</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                        <div className="h-full bg-emerald-600 rounded-full transition-all" style={{ width: `${c.percent}%` }} />
                      </div>
                    </div>
                  )}

                  {!activeElection.hasVoted && activeElection.status === 'open' && (
                    <div className={`text-center py-1.5 rounded-xl text-xs font-black ${
                      selected ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {selected ? '✓ تم اختيار هذا المرشح' : 'اختر هذا المرشح'}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Registered-Mobile OTP & Cast Vote Controls */}
          {!isAdminView && (
            <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 space-y-3">
              {activeElection.hasVoted ? (
                <div className="flex items-center gap-2 text-emerald-800 text-xs sm:text-sm font-black">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>لقد أدليت بصوتك السري المشفر في هذه الانتخابات بنجاح — يمنع النظام التصويت المزدوج تلقائياً.</span>
                </div>
              ) : activeElection.status !== 'open' ? (
                <div className="text-xs font-bold text-rose-700">باب التصويت مغلق حالياً لهذه الانتخابات.</div>
              ) : !otpId ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-xs font-black text-[#0B1F3A] flex items-center gap-1.5">
                      <KeyRound className="w-4 h-4 text-emerald-700" />
                      <span>الخطوة 2: التحقق الثنائي عبر هاتفك المسجل ({activeElection.registeredPhoneMasked})</span>
                    </div>
                    <p className="text-[11px] text-slate-500">يُرسل رمز تحقق أحادي الاستخدام لهاتفك المسجل بقاعدة بيانات النقابة فقط.</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setChannel('sms')}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer inline-flex items-center gap-1 ${
                        channel === 'sms' ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]' : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      <Smartphone className="w-3.5 h-3.5" /> SMS
                    </button>
                    <button
                      type="button"
                      onClick={() => setChannel('whatsapp')}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer inline-flex items-center gap-1 ${
                        channel === 'whatsapp' ? 'bg-emerald-700 text-white border-emerald-700' : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                    </button>
                    <button
                      type="button"
                      onClick={requestVoteOtp}
                      disabled={loading || !selectedCandidateId}
                      className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-black cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
                    >
                      {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Lock className="w-3.5 h-3.5" />}
                      <span>إرسال رمز التصويت السري</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {demoCode && (
                    <div className="text-xs font-bold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                      رمز التحقق التجريبي المرسل لهاتفك المسجل ({activeElection.registeredPhoneMasked}):{' '}
                      <span className="font-mono text-sm bg-white px-2 py-0.5 rounded border border-emerald-300">{demoCode}</span>
                    </div>
                  )}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <input
                      type="text"
                      maxLength={6}
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value)}
                      placeholder="أدخل رمز OTP المكون من 6 أرقام"
                      className="flex-1 rounded-xl border border-emerald-400 bg-white px-3.5 py-2.5 text-sm font-mono font-bold text-center tracking-widest"
                    />
                    <button
                      type="button"
                      onClick={castSecretVote}
                      disabled={loading || otpInput.length !== 6}
                      className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-black cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
                    >
                      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Vote className="w-4 h-4" />}
                      <span>تأكيد وإيداع الصوت المشفر (AES-256)</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Sealed Anonymous Receipt */}
              {sealedReceipt && (
                <div className="bg-emerald-50 border-2 border-emerald-500 rounded-2xl p-4 space-y-2">
                  <div className="text-xs sm:text-sm font-black text-emerald-900 flex items-center gap-2">
                    <Award className="w-5 h-5 text-emerald-700" />
                    <span>إيصال اقتراع سري مجهول الهوية (مختوم بـ AES-256-GCM)</span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-xl p-2.5 border border-emerald-200">
                    <span className="font-mono text-sm font-black text-[#0B1F3A]">{sealedReceipt.receiptCode}</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(sealedReceipt.receiptCode);
                        showToast('تم نسخ رمز الإيصال السري');
                      }}
                      className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" /> نسخ الإيصال
                    </button>
                  </div>
                  <p className="text-[11px] text-emerald-800">
                    احتفظ بهذا الرمز للتحقق في أي وقت من وجود صوتك داخل الصندوق المشفر دون أن يكشف الرمز هويتك أو مرشحك.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Anonymous Receipt Verifier */}
          <div className="pt-3 border-t border-slate-100 space-y-2">
            <div className="text-xs font-black text-[#0B1F3A] flex items-center gap-1.5">
              <Search className="w-4 h-4 text-emerald-700" /> التحقق العام من إيصال التصويت المجهول
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={receiptQuery}
                onChange={(e) => setReceiptQuery(e.target.value)}
                placeholder="أدخل رمز الإيصال مثل VOTE-GEN-..."
                className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono"
              />
              <button
                type="button"
                onClick={verifyReceipt}
                className="px-4 py-2 rounded-xl bg-[#0B1F3A] text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1"
              >
                <RefreshCw className="w-3.5 h-3.5" /> تحقق
              </button>
            </div>
            {receiptResult && (
              <div className={`text-xs font-bold p-2.5 rounded-xl border ${
                receiptResult.valid ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}>
                {receiptResult.text}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
