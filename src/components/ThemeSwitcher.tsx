import React from 'react';
import { Sun, Moon, Palette } from 'lucide-react';
import { useSyndicate } from '../context/SyndicateContext';
import type { PlatformTheme } from '../types';

interface ThemeSwitcherProps {
  compact?: boolean;
}

const THEMES: Array<{ id: PlatformTheme; label: string; short: string; icon: React.ReactNode }> = [
  { id: 'light', label: 'فاتح (Light)', short: 'فاتح', icon: <Sun className="w-3.5 h-3.5" /> },
  { id: 'dark', label: 'داكن (Dark)', short: 'داكن', icon: <Moon className="w-3.5 h-3.5" /> },
  { id: 'creative', label: 'إبداعي (Creative)', short: 'إبداعي', icon: <Palette className="w-3.5 h-3.5" /> },
];

export const ThemeSwitcher: React.FC<ThemeSwitcherProps> = ({ compact = false }) => {
  const { theme, setTheme } = useSyndicate();

  return (
    <div
      role="group"
      aria-label="اختيار ثيم المنصة"
      className="inline-flex items-center gap-0.5 bg-white/10 border border-white/15 rounded-xl p-1"
    >
      {THEMES.map((t) => {
        const active = theme === t.id;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => setTheme(t.id)}
            title={`تفعيل الثيم: ${t.label}`}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-extrabold cursor-pointer transition-all ${
              active
                ? t.id === 'creative'
                  ? 'bg-gradient-to-l from-indigo-500 to-teal-500 text-white shadow-sm'
                  : t.id === 'dark'
                  ? 'bg-slate-900 text-amber-300 border border-amber-400/40 shadow-sm'
                  : 'bg-amber-400 text-slate-950 shadow-sm'
                : 'text-slate-200 hover:bg-white/10'
            }`}
          >
            {t.icon}
            {!compact && <span>{t.short}</span>}
          </button>
        );
      })}
    </div>
  );
};
