import React, { useState } from 'react';
import { Bell, X, CheckCheck, Info, AlertTriangle, CalendarCheck, FileText, Users } from 'lucide-react';

export type NotifKind = 'info' | 'success' | 'warning' | 'event' | 'report' | 'family';

export interface Notification {
  id: string;
  kind: NotifKind;
  title: string;
  body: string;
  date: string;
  read: boolean;
}

const KIND_META: Record<NotifKind, { icon: React.ReactNode; color: string; bg: string }> = {
  info:    { icon: <Info className="w-4 h-4" />,         color: 'text-blue-600',   bg: 'bg-blue-50' },
  success: { icon: <CheckCheck className="w-4 h-4" />,   color: 'text-emerald-600',bg: 'bg-emerald-50' },
  warning: { icon: <AlertTriangle className="w-4 h-4" />,color: 'text-amber-600',  bg: 'bg-amber-50' },
  event:   { icon: <CalendarCheck className="w-4 h-4" />,color: 'text-purple-600', bg: 'bg-purple-50' },
  report:  { icon: <FileText className="w-4 h-4" />,     color: 'text-red-600',    bg: 'bg-red-50' },
  family:  { icon: <Users className="w-4 h-4" />,        color: 'text-teal-600',   bg: 'bg-teal-50' },
};

const INITIAL_NOTIFS: Notification[] = [
  { id: 'n1', kind: 'event',   title: 'فعالية اللجنة الاجتماعية',      body: 'تم حجز مقعدك في ندوة التطوير المهني — الأحد 1 ديسمبر 2026 الساعة 10 صباحاً',  date: '2026-11-27', read: false },
  { id: 'n2', kind: 'family',  title: 'بطاقة QR جديدة للأسرة',          body: 'تم إصدار بطاقة QR لـ"سارة أحمد" (ابنة) بنجاح وهي سارية الآن.',               date: '2026-11-26', read: false },
  { id: 'n3', kind: 'success', title: 'مورد جديد معتمد في محافظتك',      body: 'صيدلية النور — دمنهور: خصم 20% على جميع الأدوية لأعضاء النقابة وأسرهم.',   date: '2026-11-25', read: false },
  { id: 'n4', kind: 'warning', title: 'تحديث مطلوب في ملف الأسرة',       body: 'الرجاء مراجعة بيانات الزوجة لاستكمال الوثائق المطلوبة قبل 15 ديسمبر 2026.', date: '2026-11-24', read: true  },
  { id: 'n5', kind: 'info',    title: 'رسالة من الإدارة النقابية',        body: 'اجتماع الجمعية العمومية السنوية — 20 ديسمبر 2026، قاعة المؤتمرات الكبرى.',  date: '2026-11-23', read: true  },
  { id: 'n6', kind: 'report',  title: 'بلاغ عدم التزام — تم استلامه',    body: 'تم تسجيل بلاغك بخصوص (مورد: م. الرياض للأثاث) وسيُعالَج خلال 72 ساعة.',   date: '2026-11-22', read: true  },
];

interface NotificationCenterProps {
  notifications: Notification[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onDismiss: (id: string) => void;
  onClose: () => void;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  notifications, onMarkRead, onMarkAllRead, onDismiss, onClose,
}) => {
  const unread = notifications.filter((n) => !n.read).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-end"
      dir="rtl"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />

      {/* Panel */}
      <div className="relative w-full max-w-sm h-full bg-white shadow-2xl flex flex-col">
        {/* Header */}
        <div className="bg-[#0B1F3A] text-white px-5 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-amber-300" />
            <div>
              <h2 className="font-extrabold text-sm">الإشعارات</h2>
              {unread > 0 && (
                <p className="text-[11px] text-emerald-300">{unread} إشعار غير مقروء</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {unread > 0 && (
              <button
                onClick={onMarkAllRead}
                className="text-[11px] text-emerald-300 hover:text-white cursor-pointer transition"
              >
                قراءة الكل
              </button>
            )}
            <button onClick={onClose} className="p-1 hover:bg-white/10 rounded-lg cursor-pointer transition">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {notifications.length === 0 && (
            <div className="flex flex-col items-center justify-center h-48 text-slate-400 text-sm">
              <Bell className="w-8 h-8 mb-2 opacity-30" />
              <span>لا توجد إشعارات</span>
            </div>
          )}
          {notifications.map((n) => {
            const meta = KIND_META[n.kind];
            return (
              <div
                key={n.id}
                className={`px-5 py-4 flex gap-3 transition cursor-pointer ${
                  n.read ? 'bg-white hover:bg-slate-50' : 'bg-slate-50 hover:bg-slate-100'
                }`}
                onClick={() => onMarkRead(n.id)}
              >
                {/* Icon */}
                <div className={`mt-0.5 p-2 rounded-xl ${meta.bg} ${meta.color} shrink-0`}>
                  {meta.icon}
                </div>
                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-1">
                    <span className={`text-xs font-extrabold ${n.read ? 'text-slate-700' : 'text-[#0B1F3A]'}`}>
                      {n.title}
                    </span>
                    <button
                      onClick={(e) => { e.stopPropagation(); onDismiss(n.id); }}
                      className="text-slate-300 hover:text-red-400 cursor-pointer shrink-0 transition"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed mt-0.5">{n.body}</p>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className="text-[10px] text-slate-400">{n.date}</span>
                    {!n.read && (
                      <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-100 p-4 bg-slate-50 shrink-0">
          <p className="text-center text-[11px] text-slate-400">
            الإشعارات تُحدَّث تلقائياً • نقابة المهندسين المصرية
          </p>
        </div>
      </div>
    </div>
  );
};

// Hook to manage notifications state
export const useNotifications = () => {
  const [notifications, setNotifications] = useState<Notification[]>(INITIAL_NOTIFS);
  const [open, setOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const addNotification = (notif: Omit<Notification, 'id' | 'read' | 'date'>) => {
    setNotifications((prev) => [
      { ...notif, id: `n-${Date.now()}`, read: false, date: new Date().toISOString().split('T')[0] },
      ...prev,
    ]);
  };

  const markRead = (id: string) =>
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));

  const markAllRead = () =>
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));

  const dismiss = (id: string) =>
    setNotifications((prev) => prev.filter((n) => n.id !== id));

  return { notifications, unreadCount, open, setOpen, addNotification, markRead, markAllRead, dismiss };
};
