import React, { useState } from 'react';
import { ShieldCheck, MessageCircle, Smartphone, CheckCircle2, KeyRound, Loader2 } from 'lucide-react';
import { getAuthHeaders, useSyndicate } from '../../context/SyndicateContext';

export const OtpVerificationCard: React.FC = () => {
  const { authUser, engineer, setAuthSession, showToast } = useSyndicate();
  const [phone, setPhone] = useState(engineer.phone || '01012345678');
  const [syndicateNumber, setSyndicateNumber] = useState(engineer.syndicateNumber || '482910');
  const [nationalId, setNationalId] = useState(engineer.nationalId || '28805141801234');
  const [channel, setChannel] = useState<'whatsapp' | 'sms'>('whatsapp');
  const [otpId, setOtpId] = useState<string | null>(null);
  const [demoCode, setDemoCode] = useState<string | null>(null);
  const [codeInput, setCodeInput] = useState('');
  const [loading, setLoading] = useState(false);

  const isVerified = Boolean(authUser?.isVerifiedIdentity);

  const requestOtp = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ phone, channel, syndicateNumber, nationalId }),
      });
      const data = await res.json();
      if (res.ok) {
        setOtpId(data.otpId);
        setDemoCode(data.demoCode);
        setCodeInput(data.demoCode || '');
        showToast(`تم إرسال رمز التحقق عبر ${channel === 'whatsapp' ? 'واتساب' : 'SMS'} إلى ${data.maskedPhone}`);
      } else {
        showToast(data.error || 'تعذر إرسال رمز التحقق');
      }
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async () => {
    if (!otpId) return;
    setLoading(true);
    try {
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ otpId, code: codeInput }),
      });
      const data = await res.json();
      if (res.ok && data.user) {
        const token = sessionStorage.getItem('syndicate_auth_token') || '';
        setAuthSession(data.user, token);
        setOtpId(null);
        setDemoCode(null);
        showToast('تم توثيق هويتك النقابية بنجاح عبر OTP — شارة «عضو موثَّق ✓» مفعلة الآن!');
      } else {
        showToast(data.error || 'رمز التحقق غير صحيح');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-black text-[#0B1F3A] flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-emerald-700" /> توثيق الهوية النقابية عبر SMS / WhatsApp OTP
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            اربط حسابك برقم القيد النقابي والرقم القومي ورقم هاتفك لتفعيل شارة العضو الموثَّق.
          </p>
        </div>
        {isVerified && (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-black shrink-0">
            <CheckCircle2 className="w-4 h-4" /> عضو موثَّق ✓
          </span>
        )}
      </div>

      {!isVerified && !otpId && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={syndicateNumber}
              onChange={(e) => setSyndicateNumber(e.target.value)}
              placeholder="رقم القيد النقابي"
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
            />
            <input
              type="text"
              value={nationalId}
              onChange={(e) => setNationalId(e.target.value)}
              placeholder="الرقم القومي (14 رقماً)"
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
            />
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="رقم الهاتف"
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setChannel('whatsapp')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer border ${
                channel === 'whatsapp' ? 'bg-emerald-700 text-white border-emerald-700' : 'bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              <MessageCircle className="w-3.5 h-3.5" /> WhatsApp OTP
            </button>
            <button
              type="button"
              onClick={() => setChannel('sms')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer border ${
                channel === 'sms' ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]' : 'bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" /> SMS OTP
            </button>
            <button
              type="button"
              onClick={requestOtp}
              disabled={loading}
              className="mr-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-black cursor-pointer disabled:opacity-60"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
              <span>إرسال رمز التحقق الآن</span>
            </button>
          </div>
        </div>
      )}

      {otpId && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 space-y-3">
          {demoCode && (
            <p className="text-[11px] font-bold text-emerald-900">
              رمز التحقق التجريبي (بيئة المعاينة والتحكيم): <span className="font-mono text-sm bg-white px-2 py-0.5 rounded border border-emerald-300">{demoCode}</span>
            </p>
          )}
          <div className="flex items-center gap-2">
            <input
              type="text"
              maxLength={6}
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder="أدخل الرمز المكون من 6 أرقام"
              className="flex-1 rounded-xl border border-emerald-300 bg-white px-3 py-2 text-xs font-mono font-bold text-center tracking-widest"
            />
            <button
              type="button"
              onClick={verifyOtp}
              disabled={loading || codeInput.length !== 6}
              className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black cursor-pointer disabled:opacity-50"
            >
              تأكيد وتوثيق الحساب
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
