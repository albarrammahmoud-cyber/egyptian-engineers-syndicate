import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Award, ShieldCheck, Printer, PlusCircle, CheckCircle2, QrCode, X } from 'lucide-react';
import { getAuthHeaders, useSyndicate } from '../../context/SyndicateContext';

interface CertificateItem {
  id: string;
  engineerName: string;
  syndicateNumber: string;
  title: string;
  category: string;
  issuer: string;
  hours: number;
  qrCode: string;
  qrSignature: string;
  issuedAt: string;
}

export const CertificatesCenter: React.FC = () => {
  const { showToast, events } = useSyndicate();
  const [certs, setCerts] = useState<CertificateItem[]>([]);
  const [selectedCert, setSelectedCert] = useState<CertificateItem | null>(null);
  const [verifyResult, setVerifyResult] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newHours, setNewHours] = useState(8);
  const [issuing, setIssuing] = useState(false);

  const loadCerts = async () => {
    try {
      const res = await fetch('/api/certificates', { headers: getAuthHeaders() });
      if (res.ok) setCerts(await res.json());
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadCerts();
  }, []);

  const issueCert = async (title: string, hours = 8, issuer = 'نقابة المهندسين بالبحيرة') => {
    if (!title.trim()) return;
    setIssuing(true);
    try {
      const res = await fetch('/api/certificates/issue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ title: title.trim(), hours, issuer, category: 'تطوير مهني' }),
      });
      if (res.ok) {
        const created = await res.json();
        setCerts((prev) => [created, ...prev]);
        setSelectedCert(created);
        setNewTitle('');
        showToast('تم إصدار الشهادة الرقمية وتوقيع كود QR بنجاح ✓');
      } else {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || 'تعذر إصدار الشهادة');
      }
    } finally {
      setIssuing(false);
    }
  };

  const verifyCertOnline = async (cert: CertificateItem) => {
    setVerifyResult('جارٍ التحقق الرقمي...');
    try {
      const res = await fetch(`/api/qr/verify/${encodeURIComponent(cert.qrCode)}?sig=${encodeURIComponent(cert.qrSignature)}`);
      const data = await res.json();
      if (data.valid && data.signatureVerified) {
        setVerifyResult(`✓ شهادة أصلية وموقعة رقمياً (HMAC-SHA256) باسم: ${data.holderName} — ${data.title}`);
      } else {
        setVerifyResult('تعذر التحقق من التوقيع الرقمي');
      }
    } catch {
      setVerifyResult('تعذر الاتصال بخادم التحقق');
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-gradient-to-l from-[#0B1F3A] to-amber-700 text-white rounded-3xl p-5 sm:p-6 shadow-md">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-white/15 text-amber-200 px-3 py-1 rounded-full mb-2">
          <Award className="w-3.5 h-3.5" /> شهادات رقمية موثقة بتوقيع HMAC-SHA256
        </span>
        <h2 className="text-xl sm:text-2xl font-black">مركز الشهادات الرقمية والتحقق الفوري (QR)</h2>
        <p className="text-xs sm:text-sm text-amber-100 mt-1">
          أصدر شهادة حضور رقمية معتمدة لأي دورة أو فعالية نقابية مع رمز QR موقع رقمياً يتيح لأي جهة التحقق الفوري من صحتها.
        </p>
      </div>

      {/* Quick Issue Form */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
        <h3 className="text-sm font-black text-[#0B1F3A] flex items-center gap-2">
          <PlusCircle className="w-4 h-4 text-emerald-700" /> إصدار شهادة حضور فورية لفعالية أو دورة
        </h3>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="اكتب اسم الدورة أو اختر من فعاليات النقابة أدناه..."
            className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs font-bold"
          />
          <input
            type="number"
            min={2}
            max={100}
            value={newHours}
            onChange={(e) => setNewHours(Number(e.target.value))}
            className="w-28 rounded-xl border border-slate-300 px-3 py-2.5 text-xs font-bold"
            title="عدد الساعات المعتمدة"
          />
          <button
            onClick={() => issueCert(newTitle, newHours)}
            disabled={issuing || !newTitle.trim()}
            className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black cursor-pointer disabled:opacity-50"
          >
            {issuing ? 'جارٍ الإصدار...' : 'إصدار الشهادة بـ QR'}
          </button>
        </div>

        {events.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[11px] font-bold text-slate-500">إصدار سريع لفعالية:</span>
            {events.slice(0, 3).map((ev) => (
              <button
                key={ev.id}
                onClick={() => issueCert(ev.title, 6, `${ev.committeeName} — نقابة البحيرة`)}
                className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 text-slate-700 cursor-pointer transition"
              >
                + {ev.title}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Certificates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {certs.map((c) => (
          <div key={c.id} className="bg-white rounded-3xl border border-slate-200 p-5 flex items-center justify-between gap-4 shadow-xs">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full">
                <ShieldCheck className="w-3 h-3" /> موثقة رقمياً • {c.hours} ساعات
              </span>
              <h4 className="text-sm font-black text-[#0B1F3A]">{c.title}</h4>
              <p className="text-[11px] text-slate-500">{c.issuer}</p>
              <p className="text-[11px] font-mono text-slate-400">{c.qrCode} • {c.issuedAt}</p>
              <div className="flex items-center gap-2 pt-2">
                <button
                  onClick={() => { setSelectedCert(c); setVerifyResult(null); }}
                  className="px-3 py-1.5 rounded-xl bg-[#0B1F3A] text-white text-xs font-bold cursor-pointer hover:bg-[#143059]"
                >
                  عرض وطباعة PDF
                </button>
                <button
                  onClick={() => { setSelectedCert(c); verifyCertOnline(c); }}
                  className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold cursor-pointer hover:bg-emerald-100"
                >
                  تحقق من QR
                </button>
              </div>
            </div>
            <div className="bg-white p-2 rounded-2xl border border-slate-200 shrink-0">
              <QRCodeSVG value={`${window.location.origin}/api/qr/verify/${c.qrCode}?sig=${c.qrSignature}`} size={84} />
            </div>
          </div>
        ))}
      </div>

      {/* Certificate Printable Modal */}
      {selectedCert && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" dir="rtl">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border-4 border-double border-amber-500 relative space-y-5">
            <button
              onClick={() => setSelectedCert(null)}
              className="absolute top-4 left-4 p-2 rounded-xl bg-slate-100 hover:bg-slate-200 cursor-pointer no-print"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center space-y-2 border-b border-amber-200 pb-4">
              <div className="text-xs font-black text-emerald-800">نقابة المهندسين المصرية — نقابة المهندسين الفرعية بالبحيرة</div>
              <h3 className="text-2xl font-black text-[#0B1F3A]">شهادة حضور وتطوير مهني معتمدة</h3>
              <p className="text-xs text-slate-500">تشهد النقابة بأن المهندس المذكور أدناه قد أتم بنجاح البرنامج التدريبي الموضح</p>
            </div>

            <div className="text-center space-y-2 py-2">
              <div className="text-2xl font-black text-emerald-800">{selectedCert.engineerName}</div>
              <div className="text-xs font-bold text-slate-600">رقم القيد النقابي: {selectedCert.syndicateNumber}</div>
              <div className="text-base font-extrabold text-[#0B1F3A] bg-slate-50 rounded-2xl py-3 px-4 border border-slate-200 mt-3">
                «{selectedCert.title}»
              </div>
              <div className="text-xs text-slate-600 pt-1">
                الجهة المانحة: <b>{selectedCert.issuer}</b> • الساعات المعتمدة: <b>{selectedCert.hours} ساعات</b> • تاريخ الإصدار: <b>{selectedCert.issuedAt}</b>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-3 border-t border-slate-200">
              <div className="text-xs text-slate-600 space-y-1">
                <div className="font-black text-[#0B1F3A] flex items-center gap-1.5">
                  <QrCode className="w-4 h-4 text-emerald-700" /> رمز التحقق الرقمي الموحد:
                </div>
                <div className="font-mono text-[11px] bg-slate-100 px-2.5 py-1 rounded-lg">{selectedCert.qrCode}</div>
                <div className="text-[10px] text-emerald-700 font-bold">التوقيع الرقمي: HMAC-SHA256 Verified ✓</div>
              </div>
              <div className="bg-white p-2 rounded-2xl border border-slate-200">
                <QRCodeSVG value={`${window.location.origin}/api/qr/verify/${selectedCert.qrCode}?sig=${selectedCert.qrSignature}`} size={96} />
              </div>
            </div>

            {verifyResult && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs font-bold text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{verifyResult}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 no-print">
              <button
                onClick={() => verifyCertOnline(selectedCert)}
                className="px-4 py-2 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold cursor-pointer"
              >
                التحقق الفوري من الخادم
              </button>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B1F3A] text-white text-xs font-bold cursor-pointer"
              >
                <Printer className="w-4 h-4" /> طباعة / حفظ PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
