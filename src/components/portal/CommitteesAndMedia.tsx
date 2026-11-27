import React, { useState } from 'react';
import { Calendar, Newspaper, Users, MapPin, Clock, CheckCircle2, MessageCircle } from 'lucide-react';
import { useSyndicate } from '../../context/SyndicateContext';

export const CommitteesAndMedia: React.FC = () => {
  const { committees, events, news, selectedGov, bookEventSeat, buildWhatsAppLink } = useSyndicate();
  const [selectedCommitteeId, setSelectedCommitteeId] = useState<string>('all');
  const [bookedIds, setBookedIds] = useState<string[]>([]);

  const filteredEvents =
    selectedCommitteeId === 'all' ? events : events.filter((e) => e.committeeId === selectedCommitteeId);

  const handleBook = (id: string) => {
    if (bookedIds.includes(id)) return;
    bookEventSeat(id);
    setBookedIds((prev) => [...prev, id]);
  };

  return (
    <div className="space-y-6">
      {/* News Ticker / Cards */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <Newspaper className="w-5 h-5 text-emerald-700" />
            <span>المركز الإعلامي وأخبار النقابة</span>
          </h2>
          <span className="text-xs font-bold text-slate-500">محافظة {selectedGov} والنقابة العامة</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {news.map((item) => (
            <div key={item.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="bg-[#0B1F3A] text-amber-300 px-2.5 py-0.5 rounded-full font-bold">{item.category}</span>
                <span className="text-slate-500">{item.date}</span>
              </div>
              <h3 className="text-sm font-extrabold text-slate-900">{item.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{item.summary}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Independent Committees */}
      <div className="space-y-3">
        <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
          <Users className="w-5 h-5 text-emerald-700" />
          <span>صفحات اللجان النقابية المستقلة</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {committees.map((com) => (
            <div key={com.id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <h4 className="text-base font-extrabold text-[#0B1F3A]">{com.name}</h4>
                <p className="text-xs font-bold text-emerald-700">رئيس اللجنة: {com.chairperson}</p>
                <p className="text-xs text-slate-600 leading-relaxed">{com.description}</p>
                <ul className="space-y-1 pt-1">
                  {com.achievements.map((ach, i) => (
                    <li key={i} className="text-[11px] text-slate-700 flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                      <span>{ach}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                <button
                  onClick={() => setSelectedCommitteeId(com.id)}
                  className="text-xs font-bold text-[#0B1F3A] hover:underline cursor-pointer"
                >
                  عرض فعاليات اللجنة
                </button>
                <a
                  href={buildWhatsAppLink(com.name, com.whatsappInquiryCode)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 bg-[#25D366] text-white px-3 py-1.5 rounded-lg text-[11px] font-bold"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>استفسر عبر واتساب</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Events Calendar & Seat Booking */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-emerald-700" />
            <span>أجندة الفعاليات وحجز المقاعد</span>
          </h3>
          <select
            value={selectedCommitteeId}
            onChange={(e) => setSelectedCommitteeId(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-bold"
          >
            <option value="all">جميع اللجان</option>
            {committees.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredEvents.map((ev) => {
            const isBooked = bookedIds.includes(ev.id);
            const remaining = ev.seatsTotal - ev.seatsBooked;
            return (
              <div key={ev.id} className="rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-3 bg-slate-50/50">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                      {ev.committeeName}
                    </span>
                    <span className="font-mono text-slate-400">{ev.code}</span>
                  </div>
                  <h4 className="text-sm font-extrabold text-slate-900">{ev.title}</h4>
                  <div className="space-y-1 text-xs text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>{ev.date}</span>
                      <Clock className="w-3.5 h-3.5 text-slate-400 mr-2" />
                      <span>{ev.time}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{ev.location}</span>
                    </div>
                  </div>
                  <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2">
                    <strong>طريقة الحجز:</strong> {ev.bookingMethod}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-200 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">المقاعد المتاحة:</span>
                    <span className="font-extrabold text-emerald-700">
                      {remaining} من {ev.seatsTotal}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleBook(ev.id)}
                      disabled={isBooked || remaining <= 0}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                        isBooked
                          ? 'bg-emerald-100 text-emerald-800 cursor-default'
                          : 'bg-[#0B1F3A] hover:bg-slate-800 text-white'
                      }`}
                    >
                      {isBooked ? 'تم تأكيد حجز مقعدك ✓' : 'احجز مقعدك مجاناً'}
                    </button>
                    <a
                      href={buildWhatsAppLink(ev.title, ev.code)}
                      target="_blank"
                      rel="noreferrer"
                      className="p-2 rounded-xl bg-[#25D366] text-white"
                      title="استفسر عبر واتساب"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
