import React, { useState } from 'react';
import { Eye, EyeOff, LogIn, AlertCircle } from 'lucide-react';
import { SyndicateLogo } from '../SyndicateLogo';

export type UserRole = 'engineer' | 'admin' | 'vendor';

export interface AuthUser {
  id: string;
  name: string;
  role: UserRole;
  syndicateNumber?: string;
  governorate?: string;
  adminLevel?: 'super' | 'governorate' | 'support';
}

// Demo credentials — replace with real API auth in production
const DEMO_USERS: Array<AuthUser & { password: string }> = [
  {
    id: 'eng-001',
    name: 'م. أحمد محمود عبد الرحمن',
    role: 'engineer',
    password: '123456',
    syndicateNumber: 'BEH-2019-04521',
    governorate: 'البحيرة',
  },
  {
    id: 'adm-001',
    name: 'أ. محمود البرام — سوبر أدمن',
    role: 'admin',
    password: 'admin2024',
    adminLevel: 'super',
    governorate: 'البحيرة',
  },
  {
    id: 'adm-002',
    name: 'أ. سامي خليل — مدير المحافظة',
    role: 'admin',
    password: 'gov2024',
    adminLevel: 'governorate',
    governorate: 'البحيرة',
  },
  {
    id: 'ven-001',
    name: 'مورد: مجمع البحيرة الطبي',
    role: 'vendor',
    password: 'vendor2024',
    governorate: 'البحيرة',
  },
];

interface LoginPageProps {
  onLogin: (user: AuthUser) => void;
  isMobileApp?: boolean;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLogin, isMobileApp = false }) => {
  const [loginType, setLoginType] = useState<'syndicateNumber' | 'nationalId'>('syndicateNumber');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    await new Promise((r) => setTimeout(r, 600)); // simulate network
    const found = DEMO_USERS.find(
      (u) => u.password === password && (u.syndicateNumber === identifier || u.id === identifier || identifier === u.name.slice(0, 5))
    );
    if (found) {
      const { password: _pw, ...user } = found;
      onLogin(user);
    } else {
      setError('رقم القيد / الرقم القومي أو كلمة المرور غير صحيحة. تحقق من البيانات وأعد المحاولة.');
    }
    setLoading(false);
  };

  const quickLogin = (u: (typeof DEMO_USERS)[0]) => {
    const { password: _pw, ...user } = u;
    onLogin(user);
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#0B1F3A] via-[#0d2a4f] to-[#046A38] p-4"
      dir="rtl"
    >
      <div className="w-full max-w-md space-y-6">
        {/* Logo & Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center">
            <SyndicateLogo className="w-32 h-24 rounded-2xl p-2 shadow-2xl" />
          </div>
          <div>
            {isMobileApp && (
              <span className="inline-block bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[11px] font-bold px-3 py-1 rounded-full mb-2">
                تطبيق الهاتف الذكي للأعضاء والأسرة
              </span>
            )}
            <h1 className="text-2xl font-black text-white">
              {isMobileApp ? 'تطبيق نقابة المهندسين' : 'نقابة المهندسين المصرية'}
            </h1>
            <p className="text-emerald-300 text-sm mt-1">
              {isMobileApp
                ? 'تسجيل دخول الأعضاء • بطاقات QR والخدمات النقابية'
                : 'المنصة الرقمية المتكاملة للخدمات غير المالية'}
            </p>
          </div>
        </div>

        {/* Login Card */}
        <div className="bg-white rounded-3xl shadow-2xl p-7 space-y-5">
          <h2 className="text-lg font-extrabold text-[#0B1F3A]">تسجيل الدخول</h2>

          {/* Toggle login type */}
          <div className="flex rounded-xl overflow-hidden border border-slate-200 text-sm font-bold">
            <button
              type="button"
              onClick={() => setLoginType('syndicateNumber')}
              className={`flex-1 py-2.5 cursor-pointer transition ${
                loginType === 'syndicateNumber'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              رقم القيد
            </button>
            <button
              type="button"
              onClick={() => setLoginType('nationalId')}
              className={`flex-1 py-2.5 cursor-pointer transition ${
                loginType === 'nationalId'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              الرقم القومي
            </button>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {loginType === 'syndicateNumber' ? 'رقم القيد النقابي' : 'الرقم القومي (14 رقم)'}
              </label>
              <input
                type={loginType === 'nationalId' ? 'number' : 'text'}
                placeholder={loginType === 'syndicateNumber' ? 'مثال: BEH-2019-04521' : 'أدخل رقمك القومي'}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500 placeholder:text-slate-400 bg-slate-50"
                dir="ltr"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">كلمة المرور</label>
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
              className="w-full bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white py-3.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition shadow-md"
            >
              {loading ? (
                <span className="inline-block w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              ) : (
                <LogIn className="w-4 h-4" />
              )}
              {loading ? 'جارٍ التحقق...' : 'دخول'}
            </button>
          </form>

          {/* Quick Demo Login */}
          <div className="border-t border-slate-100 pt-4">
            <p className="text-xs text-slate-500 font-bold mb-3 text-center">🔑 دخول سريع للتجربة</p>
            <div className="grid grid-cols-1 gap-2">
              {DEMO_USERS.filter((u) => !isMobileApp || u.role === 'engineer').map((u) => (
                <button
                  key={u.id}
                  onClick={() => quickLogin(u)}
                  className="text-right text-xs bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 rounded-xl px-3 py-2.5 cursor-pointer transition"
                >
                  <span className="font-bold text-[#0B1F3A]">{u.name}</span>
                  <span className="text-slate-400 mr-2">
                    ({u.role === 'engineer' ? '🏗️ مهندس' : u.role === 'admin' ? '⚙️ إدارة' : '🏪 مورد'})
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-emerald-200/60">
          منصة غير مالية بالكامل • التحقق عبر QR والويب المباشر فقط
        </p>
      </div>
    </div>
  );
};
