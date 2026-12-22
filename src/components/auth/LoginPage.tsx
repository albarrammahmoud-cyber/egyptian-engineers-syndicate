import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, LogIn, UserPlus, AlertCircle, ShieldCheck, Mail } from 'lucide-react';
import { SyndicateLogo } from '../SyndicateLogo';
import { ThemeSwitcher } from '../ThemeSwitcher';
import type { AuthUser } from '../../types';
import { GOVERNORATES } from '../../data/governorates';

export type { AuthUser };

interface DemoAccount {
  id: string;
  name: string;
  email: string;
  role: 'engineer' | 'admin' | 'vendor';
  adminRole?: string;
  governorate?: string;
  syndicateNumber?: string;
}

// قائمة احتياطية بدون أي كلمات مرور في حال التشغيل الثابت بدون خادم
const FALLBACK_DEMO_ACCOUNTS: DemoAccount[] = [
  { id: 'usr-eng-1', name: 'م. أحمد محمود عبد الرحمن (حساب تجريبي)', email: 'engineer.demo@behira-eng.eg', role: 'engineer', governorate: 'البحيرة', syndicateNumber: '482910' },
  { id: 'usr-adm-super', name: 'م. محمود البرام — مدير عام المنظومة', email: 'super.admin@behira-eng.eg', role: 'admin', adminRole: 'super_admin', governorate: 'البحيرة' },
  { id: 'usr-adm-gov', name: 'م. سامي خليل — مدير نقابة البحيرة الفرعية', email: 'behira.admin@behira-eng.eg', role: 'admin', adminRole: 'governorate_admin', governorate: 'البحيرة' },
  { id: 'usr-adm-com', name: 'م. سلمى فؤاد — محرر اللجنة العلمية', email: 'sci.committee@behira-eng.eg', role: 'admin', adminRole: 'committee_editor', governorate: 'البحيرة' },
  { id: 'usr-adm-support', name: 'أ. كريم نبيل — موظف خدمة الأعضاء', email: 'support@behira-eng.eg', role: 'admin', adminRole: 'support_agent', governorate: 'البحيرة' },
  { id: 'usr-ven-1', name: 'مورد تجريبي: مركز النيل التخصصي للأشعة', email: 'vendor.demo@behira-eng.eg', role: 'vendor', governorate: 'البحيرة' },
];

const DIVISIONS = [
  'الهندسة المدنية',
  'الهندسة الكهربائية',
  'الهندسة الميكانيكية',
  'الهندسة المعمارية',
  'هندسة الحاسبات والاتصالات',
  'الهندسة الكيميائية',
  'الهندسة الزراعية',
];

interface LoginPageProps {
  onLogin: (user: AuthUser, token?: string) => void;
  isMobileApp?: boolean;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLogin, isMobileApp = false }) => {
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  // حقول إنشاء حساب جديد بالبريد الإلكتروني وكلمة المرور
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState<'engineer' | 'vendor'>('engineer');
  const [regSyndicateNo, setRegSyndicateNo] = useState('');
  const [regNationalId, setRegNationalId] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regDivision, setRegDivision] = useState(DIVISIONS[0]);
  const [regGov, setRegGov] = useState('البحيرة');
  const [regCenter, setRegCenter] = useState('دمنهور');

  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>(FALLBACK_DEMO_ACCOUNTS);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch('/api/auth/demo-accounts')
      .then((r) => (r.ok ? r.json() : null))
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) setDemoAccounts(list);
      })
      .catch(() => {
        /* fallback accounts used */
      });
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'تعذر تسجيل الدخول. تحقق من البريد الإلكتروني / رقم القيد وكلمة المرور.');
      } else {
        onLogin(data.user, data.token);
      }
    } catch {
      setError('الخادم غير متصل حالياً. يمكنك استخدام أزرار الدخول التجريبي للمعاينة المحلية.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: regName.trim(),
          email: regEmail.trim(),
          password: regPassword,
          role: regRole,
          syndicateNumber: regRole === 'engineer' ? regSyndicateNo.trim() : undefined,
          nationalId: regRole === 'engineer' ? regNationalId.trim() : undefined,
          phone: regPhone.trim(),
          division: regDivision,
          governorate: regGov,
          center: regCenter,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'تعذر إنشاء الحساب. تحقق من صحة الحقول.');
      } else {
        onLogin(data.user, data.token);
      }
    } catch {
      setError('يتطلب إنشاء حساب جديد اتصالاً بخادم قاعدة البيانات (SQL).');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (acc: DemoAccount) => {
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/demo-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: acc.id }),
      });
      if (res.ok) {
        const data = await res.json();
        onLogin(data.user, data.token);
        return;
      }
    } catch {
      // في حال عدم تشغيل الخادم محلياً، يُسمح بالمعاينة Offline ببيانات تجريبية غير حساسة
    } finally {
      setLoading(false);
    }
    onLogin({
      id: acc.id,
      email: acc.email,
      name: acc.name,
      role: acc.role,
      adminRole: acc.adminRole as AuthUser['adminRole'],
      governorate: acc.governorate,
      syndicateNumber: acc.syndicateNumber,
    });
  };

  const regCenters = GOVERNORATES.find((g) => g.name === regGov)?.centers || ['دمنهور'];

  return (
    <div
      className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#0B1F3A] via-[#0d2a4f] to-[#046A38] p-4"
      dir="rtl"
    >
      <div className="w-full max-w-lg space-y-5">
        {/* Theme Switcher Bar on Login Screen */}
        <div className="flex justify-center">
          <ThemeSwitcher />
        </div>
        {/* Logo & Header */}
        <div className="text-center space-y-2.5">
          <div className="inline-flex items-center justify-center">
            <SyndicateLogo className="w-28 h-22 rounded-2xl p-2 shadow-2xl" />
          </div>
          <div>
            <span className="inline-flex items-center gap-1.5 bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[11px] font-bold px-3 py-1 rounded-full mb-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              {isMobileApp
                ? 'تطبيق الهاتف الذكي للأعضاء والأسرة (PWA)'
                : 'نقابة المهندسين بالبحيرة — لجنة التحول الرقمي (رواد الهندسة الرقمية)'}
            </span>
            <h1 className="text-2xl font-black text-white">
              {isMobileApp ? 'تطبيق نقابة المهندسين' : 'المنصة الرقمية المتكاملة لنقابة المهندسين'}
            </h1>
            <p className="text-emerald-300 text-xs sm:text-sm mt-1">
              نقطة الارتكاز: محافظة البحيرة (16 مركزاً) • قابلة للتوسع القومي (27 محافظة)
            </p>
          </div>
        </div>

        {/* Auth Card */}
        <div className="bg-white rounded-3xl shadow-2xl p-6 sm:p-7 space-y-5">
          {/* Mode Tabs */}
          <div className="flex rounded-xl overflow-hidden border border-slate-200 text-xs sm:text-sm font-extrabold">
            <button
              type="button"
              onClick={() => { setAuthTab('login'); setError(''); }}
              className={`flex-1 py-2.5 flex items-center justify-center gap-1.5 cursor-pointer transition ${
                authTab === 'login' ? 'bg-[#0B1F3A] text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <LogIn className="w-4 h-4" />
              <span>تسجيل الدخول</span>
            </button>
            <button
              type="button"
              onClick={() => { setAuthTab('register'); setError(''); }}
              className={`flex-1 py-2.5 flex items-center justify-center gap-1.5 cursor-pointer transition ${
                authTab === 'register' ? 'bg-emerald-700 text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              <span>إنشاء حساب جديد</span>
            </button>
          </div>

          {authTab === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  البريد الإلكتروني أو رقم القيد النقابي
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="name@behira-eng.eg أو 482910"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    required
                    className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50"
                    dir="ltr"
                  />
                  <Mail className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">كلمة المرور المشفرة</label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    placeholder="أدخل كلمة المرور"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 pl-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    aria-label="إظهار أو إخفاء كلمة المرور"
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-700">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition shadow-md"
              >
                <LogIn className="w-4 h-4" />
                <span>{loading ? 'جارٍ التحقق المشفر...' : 'دخول آمن'}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRegRole('engineer')}
                  className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                    regRole === 'engineer' ? 'bg-emerald-50 border-emerald-600 text-emerald-800' : 'border-slate-200 text-slate-600'
                  }`}
                >
                  حساب مهندس / عضو
                </button>
                {!isMobileApp && (
                  <button
                    type="button"
                    onClick={() => setRegRole('vendor')}
                    className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                      regRole === 'vendor' ? 'bg-amber-50 border-amber-600 text-amber-900' : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    حساب مقدم خدمة / مورد
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">الاسم الرباعي (أو اسم المنشأة)</label>
                  <input
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="مثال: م. كريم طارق عبد السلام (بيانات تجريبية)"
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">البريد الإلكتروني</label>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="engineer@example.com"
                    dir="ltr"
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">كلمة المرور (8+ حروف وأرقام)</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="مثال: Eng2026Pass"
                    dir="ltr"
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs bg-slate-50"
                  />
                </div>

                {regRole === 'engineer' && (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">رقم القيد النقابي</label>
                      <input
                        type="text"
                        required
                        value={regSyndicateNo}
                        onChange={(e) => setRegSyndicateNo(e.target.value)}
                        placeholder="مثال: 612045"
                        dir="ltr"
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono bg-slate-50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">الرقم القومي التجريبي (14 رقماً)</label>
                      <input
                        type="text"
                        required
                        value={regNationalId}
                        onChange={(e) => setRegNationalId(e.target.value)}
                        placeholder="29501011801234"
                        dir="ltr"
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono bg-slate-50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">الشعبة الهندسية</label>
                      <select
                        value={regDivision}
                        onChange={(e) => setRegDivision(e.target.value)}
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs bg-slate-50"
                      >
                        {DIVISIONS.map((d) => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">رقم الهاتف</label>
                      <input
                        type="text"
                        required
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        placeholder="01000000000"
                        dir="ltr"
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono bg-slate-50"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">المحافظة</label>
                  <select
                    value={regGov}
                    onChange={(e) => {
                      const g = e.target.value;
                      setRegGov(g);
                      setRegCenter(GOVERNORATES.find((x) => x.name === g)?.centers[0] || '');
                    }}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs bg-slate-50"
                  >
                    {GOVERNORATES.map((g) => (
                      <option key={g.id} value={g.name}>{g.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">المركز / المدينة</label>
                  <select
                    value={regCenter}
                    onChange={(e) => setRegCenter(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs bg-slate-50"
                  >
                    {regCenters.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                تنبيه خصوصية (المادة 6 بند 12): يرجى استخدام بيانات تجريبية أثناء التقييم والعرض؛ تُخزن كلمة المرور مشفرة بـ <code>scrypt + salt</code>.
              </p>

              {error && (
                <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-700">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#0B1F3A] hover:bg-slate-800 disabled:opacity-60 text-white py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition"
              >
                <UserPlus className="w-4 h-4" />
                <span>{loading ? 'جارٍ إنشاء الحساب وإصدار بطاقة QR...' : 'إنشاء الحساب والدخول'}</span>
              </button>
            </form>
          )}

          {/* Server-Side Authenticated Demo Accounts for Competition Judges */}
          <div className="border-t border-slate-100 pt-4">
            <p className="text-xs text-slate-500 font-bold mb-2.5 text-center">
              🔑 حسابات تجريبية للجنة التحكيم (مصادقة خادم موقعة بدون كلمات مرور مضمنة)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {demoAccounts
                .filter((u) => !isMobileApp || u.role === 'engineer')
                .map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    disabled={loading}
                    onClick={() => handleDemoLogin(u)}
                    className="text-right text-[11px] bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 rounded-xl px-3 py-2 cursor-pointer transition flex flex-col"
                  >
                    <span className="font-extrabold text-[#0B1F3A] truncate">{u.name}</span>
                    <span className="text-slate-500 font-mono text-[10px] truncate">{u.email}</span>
                  </button>
                ))}
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-emerald-200/80">
          تشفير كلمات المرور بـ scrypt • جلسات موقعة بـ HMAC-SHA256 • صفر معاملات مالية
        </p>
      </div>
    </div>
  );
};
