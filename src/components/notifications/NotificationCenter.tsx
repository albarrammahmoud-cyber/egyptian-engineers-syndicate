import React, { useEffect, useState } from 'react';
import { Bell, X, CheckCheck, Info, AlertTriangle, CalendarCheck, FileText, Users } from 'lucide-react';
import { getAuthHeaders } from '../../context/SyndicateContext';

export type NotifKind = 'info' | 'success' | 'warning' | 'event' | 'report' | 'family';

export interface Notification {
  id: string;
  kind: NotifKind;
  title: string;
  body: string;
  date: string;
  expiresAt?: string;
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
  { id: 'n1', kind: 'event',   title: 'مسابقة رواد الهندسة الرقمية — نقابة البحيرة', body: 'انطلاق التقييم الفني للمنصات الرقمية المتكاملة لخدمة المهندسين وأسرهم تحت إشراف لجنة التحول الرقمي.', date: '2026-12-01', read: false },
  { id: 'n2', kind: 'family',  title: 'بطاقات QR الموقعة للأسرة مفعّلة', body: 'جميع بطاقات الخصم الرقمية لملف أسرتك سارية وموقعة رقمياً للتحقق الفوري.', date: '2026-11-26', read: false },
  { id: 'n3', kind: 'success', title: 'موردون جدد بمراكز البحيرة', body: 'تم اعتماد مراكز أشعة وتحاليل جديدة في دمنهور وكفر الدوار وإيتاي البارود.', date: '2026-11-25', read: true },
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
  const [pushState, setPushState] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? window.Notification.permission : 'unsupported'
  );

  const enableDevicePush = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const perm = await window.Notification.requestPermission();
    setPushState(perm);
    if (perm === 'granted') {
      sendTestDeviceNotification();
    }
  };

  const sendTestDeviceNotification = async () => {
    if (typeof window === 'undefined' || !('Notification' in window) || window.Notification.permission !== 'granted') return;
    const title = 'نقابة المهندسين بالبحيرة — إشعار فوري ✓';
    const body = 'تم تفعيل تنبيهات الهاتف (Web Push) بنجاح؛ ستصلك أخبار الخصومات والشكاوى فور صدورها.';
    try {
      const reg = await navigator.serviceWorker?.ready;
      if (reg?.showNotification) {
        await reg.showNotification(title, { body, icon: '/icon-192.png', dir: 'rtl', lang: 'ar' });
        return;
      }
    } catch {
      // fallback to window Notification
    }
    new window.Notification(title, { body, icon: '/icon-192.png' });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-end"
      dir="rtl"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-sm h-full bg-white shadow-2xl flex flex-col">
        <div className="bg-[#0B1F3A] text-white px-5 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-amber-300" />
            <div>
              <h2 className="font-extrabold text-sm">مركز الإشعارات والتنبيهات</h2>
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
            <button onClick={onClose} aria-label="إغلاق الإشعارات" className="p-1 hover:bg-white/10 rounded-lg cursor-pointer transition">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Web Push Controls Bar */}
        <div className="px-4 py-2.5 bg-emerald-50 border-b border-emerald-200 flex items-center justify-between gap-2 shrink-0">
          <span className="text-[11px] font-bold text-emerald-900">
            {pushState === 'granted'
              ? 'إشعارات الجهاز (Web Push) مفعّلة ✓'
              : pushState === 'denied'
              ? 'الإشعارات محظورة من إعدادات المتصفح'
              : 'فعّل الإشعارات الفورية على جهازك'}
          </span>
          {pushState === 'granted' ? (
            <button
              onClick={sendTestDeviceNotification}
              className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[10px] font-bold cursor-pointer shrink-0"
            >
              تجربة إشعار
            </button>
          ) : pushState !== 'unsupported' && pushState !== 'denied' ? (
            <button
              onClick={enableDevicePush}
              className="px-2.5 py-1 rounded-lg bg-[#0B1F3A] text-white text-[10px] font-bold cursor-pointer shrink-0"
            >
              تفعيل الآن
            </button>
          ) : null}
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {notifications.length === 0 && (
            <div className="flex flex-col items-center justify-center h-48 text-slate-400 text-sm">
              <Bell className="w-8 h-8 mb-2 opacity-30" />
              <span>لا توجد إشعارات نشطة</span>
            </div>
          )}
          {notifications.map((n) => {
            const meta = KIND_META[n.kind] || KIND_META.info;
            return (
              <div
                key={n.id}
                className={`px-5 py-4 flex gap-3 transition cursor-pointer ${
                  n.read ? 'bg-white hover:bg-slate-50' : 'bg-slate-50 hover:bg-slate-100'
                }`}
                onClick={() => onMarkRead(n.id)}
              >
                <div className={`mt-0.5 p-2 rounded-xl ${meta.bg} ${meta.color} shrink-0`}>
                  {meta.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-1">
                    <span className={`text-xs font-extrabold ${n.read ? 'text-slate-700' : 'text-[#0B1F3A]'}`}>
                      {n.title}
                    </span>
                    <button
                      onClick={(e) => { e.stopPropagation(); onDismiss(n.id); }}
                      aria-label="إخفاء الإشعار"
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

        <div className="border-t border-slate-100 p-4 bg-slate-50 shrink-0">
          <p className="text-center text-[11px] text-slate-400">
            متزامن مع قاعدة البيانات • تُخفى الإشعارات المنتهية تلقائياً
          </p>
        </div>
      </div>
    </div>
  );
};

export const useNotifications = (authToken?: string | null) => {
  const [notifications, setNotifications] = useState<Notification[]>(INITIAL_NOTIFS);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    fetch('/api/notifications', { headers: getAuthHeaders() })
      .then((r) => (r.ok ? r.json() : null))
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) setNotifications(list);
      })
      .catch(() => { /* keep initial fallback */ });
  }, [authToken, open]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    fetch(`/api/notifications/${id}/read`, { method: 'POST', headers: getAuthHeaders() }).catch(() => {});
  };

  const markAllRead = () => {
    notifications.forEach((n) => {
      if (!n.read) fetch(`/api/notifications/${n.id}/read`, { method: 'POST', headers: getAuthHeaders() }).catch(() => {});
    });
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const dismiss = (id: string) =>
    setNotifications((prev) => prev.filter((n) => n.id !== id));

  return { notifications, unreadCount, open, setOpen, markRead, markAllRead, dismiss };
};
