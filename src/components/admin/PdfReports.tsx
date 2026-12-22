import React, { useRef, useState } from 'react';
import { FileText, Printer, BarChart3, Users, Building2, AlertCircle, Calendar, ShieldCheck } from 'lucide-react';
import type { Vendor, NonComplianceReport, SyndicateEvent, EngineerProfile, SupportTicket } from '../../types';

interface PdfReportsProps {
  vendors: Vendor[];
  reports: NonComplianceReport[];
  events: SyndicateEvent[];
  engineer: EngineerProfile;
  tickets?: SupportTicket[];
  selectedGov: string;
}

type ReportType = 'vendors' | 'compliance' | 'events' | 'member_card';

const REPORT_DEFS: Array<{ id: ReportType; label: string; desc: string; icon: React.ReactNode; color: string }> = [
  {
    id: 'vendors',
    label: 'تقرير التعاقدات والعروض المعتمدة',
    desc: 'إحصاء عربي كامل للموردين النشطين حسب القطاع والتغطية الجغرافية ونسب الخصم.',
    icon: <Building2 className="w-5 h-5" />,
    color: 'emerald',
  },
  {
    id: 'compliance',
    label: 'تقرير البلاغات والشكاوى (مُعمّى الهوية)',
    desc: 'ملخص إحصائي لبلاغات عدم الالتزام والتذاكر مع تعمية أسماء وأرقام قيد المُبلّغين لحماية الخصوصية.',
    icon: <AlertCircle className="w-5 h-5" />,
    color: 'red',
  },
  {
    id: 'events',
    label: 'تقرير استخدام الفعاليات واللجان',
    desc: 'نسب إشغال وحجوزات الفعاليات والندوات مقارنةً بالطاقة الاستيعابية لكل لجنة.',
    icon: <Calendar className="w-5 h-5" />,
    color: 'purple',
  },
  {
    id: 'member_card',
    label: 'بطاقة العضوية والأسرة الرسمية للطباعة',
    desc: 'وثيقة عربية رسمية قابلة للطباعة والحفظ كـ PDF مع تعمية جزئية للرقم القومي.',
    icon: <Users className="w-5 h-5" />,
    color: 'amber',
  },
];

const maskId = (val: string, keep = 3) => {
  const s = String(val || '');
  return s.length <= keep ? '***' : `${'*'.repeat(Math.min(6, s.length - keep))}${s.slice(-keep)}`;
};

const esc = (s: unknown) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

function buildArabicReportHtml(type: ReportType, props: PdfReportsProps): string {
  const dateStr = new Date().toLocaleString('ar-EG');
  let title = '';
  let bodyHtml = '';

  if (type === 'vendors') {
    title = `تقرير الموردين والعروض المعتمدة — محافظة ${esc(props.selectedGov)}`;
    const live = props.vendors.filter((v) => v.status === 'live');
    const pending = props.vendors.filter((v) => v.status === 'pending_review');
    bodyHtml = `
      <div class="kpis">
        <div class="kpi"><strong>${live.length}</strong><span>موردون معتمدون (Live)</span></div>
        <div class="kpi"><strong>${pending.length}</strong><span>عقود قيد المراجعة</span></div>
        <div class="kpi"><strong>${live.filter((v) => v.sector === 'medical').length}</strong><span>القطاع الطبي</span></div>
        <div class="kpi"><strong>${live.filter((v) => v.sector === 'commercial').length}</strong><span>القطاع التجاري</span></div>
      </div>
      <table>
        <thead><tr><th>الكود</th><th>اسم الجهة المتعاقدة</th><th>التصنيف</th><th>الحالة</th><th>أعلى خصم</th><th>المراكز المغطاة</th></tr></thead>
        <tbody>
          ${props.vendors
            .map((v) => {
              const maxD = Math.max(0, ...v.discounts.map((d) => d.discountPercent));
              return `<tr>
                <td><code>${esc(v.code)}</code></td>
                <td><strong>${esc(v.name)}</strong></td>
                <td>${esc(v.category)}</td>
                <td>${v.status === 'live' ? 'معتمد ومنشور' : 'قيد المراجعة'}</td>
                <td><strong>${maxD}%</strong></td>
                <td>${esc(v.branches.map((b) => b.center).join('، '))}</td>
              </tr>`;
            })
            .join('')}
        </tbody>
      </table>`;
  } else if (type === 'compliance') {
    title = 'تقرير إحصائي لبلاغات عدم الالتزام والشكاوى (مُراعٍ للخصوصية)';
    const resolved = props.reports.filter((r) => r.status === 'تمت المعالجة').length;
    const tktCount = props.tickets?.length || 0;
    bodyHtml = `
      <div class="notice">إشعار خصوصية (المادة الرابعة — رابعاً): تم إخفاء الأسماء الكاملة وأرقام القيد الشخصية للمُبلّغين تلقائياً في هذا التقرير الإحصائي.</div>
      <div class="kpis">
        <div class="kpi"><strong>${props.reports.length}</strong><span>إجمالي بلاغات الخصومات</span></div>
        <div class="kpi"><strong>${resolved}</strong><span>بلاغات تمت معالجتها</span></div>
        <div class="kpi"><strong>${props.reports.length - resolved}</strong><span>بلاغات قيد الفحص</span></div>
        <div class="kpi"><strong>${tktCount}</strong><span>إجمالي تذاكر التواصل</span></div>
      </div>
      <table>
        <thead><tr><th>التاريخ</th><th>الجهة محل البلاغ</th><th>المركز</th><th>قيد المُبلّغ (مُعمّى)</th><th>ملخص الملاحظة</th><th>الحالة</th></tr></thead>
        <tbody>
          ${props.reports
            .map(
              (r) => `<tr>
                <td>${esc(r.date)}</td>
                <td><strong>${esc(r.vendorName)}</strong></td>
                <td>${esc(r.governorate)} - ${esc(r.center)}</td>
                <td><code>${esc(maskId(r.syndicateNumber))}</code></td>
                <td>${esc(r.details)}</td>
                <td>${esc(r.status)}</td>
              </tr>`
            )
            .join('')}
        </tbody>
      </table>`;
  } else if (type === 'events') {
    title = 'تقرير إحصائي لفعاليات اللجان ونسب الإشغال';
    const totalSeats = props.events.reduce((a, e) => a + e.seatsTotal, 0);
    const totalBooked = props.events.reduce((a, e) => a + e.seatsBooked, 0);
    bodyHtml = `
      <div class="kpis">
        <div class="kpi"><strong>${props.events.length}</strong><span>إجمالي الفعاليات</span></div>
        <div class="kpi"><strong>${totalBooked}</strong><span>إجمالي المقاعد المحجوزة</span></div>
        <div class="kpi"><strong>${totalSeats}</strong><span>الطاقة الاستيعابية</span></div>
        <div class="kpi"><strong>${totalSeats ? Math.round((totalBooked / totalSeats) * 100) : 0}%</strong><span>متوسط نسبة الإشغال</span></div>
      </div>
      <table>
        <thead><tr><th>الكود</th><th>عنوان الفعالية</th><th>اللجنة المنظمة</th><th>التاريخ والمكان</th><th>الإشغال</th></tr></thead>
        <tbody>
          ${props.events
            .map(
              (e) => `<tr>
                <td><code>${esc(e.code)}</code></td>
                <td><strong>${esc(e.title)}</strong></td>
                <td>${esc(e.committeeName)}</td>
                <td>${esc(e.date)} — ${esc(e.center)}</td>
                <td><strong>${e.seatsBooked} / ${e.seatsTotal}</strong> (${Math.round((e.seatsBooked / Math.max(1, e.seatsTotal)) * 100)}%)</td>
              </tr>`
            )
            .join('')}
        </tbody>
      </table>`;
  } else {
    title = 'وثيقة الهوية النقابية الرقمية وملف الأسرة المعتمد';
    bodyHtml = `
      <div class="card">
        <h3>${esc(props.engineer.name)}</h3>
        <p><strong>رقم القيد النقابي:</strong> ${esc(props.engineer.syndicateNumber)} &nbsp;|&nbsp; <strong>الشعبة:</strong> ${esc(props.engineer.division)}</p>
        <p><strong>النطاق:</strong> محافظة ${esc(props.engineer.governorate)} — مركز ${esc(props.engineer.center)}</p>
        <p><strong>الرقم القومي (محمي):</strong> <code>${esc(maskId(props.engineer.nationalId, 4))}</code></p>
        <p><strong>معرف QR الأساسي الموقع:</strong> <code>${esc(props.engineer.qrCode)}</code></p>
      </div>
      <h4>أفراد الأسرة المشمولون بمظلة الخصم الفوري (${props.engineer.familyMembers.length}):</h4>
      <table>
        <thead><tr><th>الاسم</th><th>صلة القرابة</th><th>الحالة</th><th>رمز البطاقة الرقمية (QR)</th></tr></thead>
        <tbody>
          ${props.engineer.familyMembers
            .map(
              (f) => `<tr>
                <td><strong>${esc(f.name)}</strong></td>
                <td>${esc(f.relation)}</td>
                <td>${esc(f.status)}</td>
                <td><code>${esc(f.qrCode)}</code></td>
              </tr>`
            )
            .join('')}
        </tbody>
      </table>`;
  }

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8" />
<title>${title}</title>
<style>
  body { font-family: 'Segoe UI', Tahoma, Arial, sans-serif; margin: 0; padding: 24px; color: #0f172a; direction: rtl; }
  .hdr { background: #0B1F3A; color: #fff; padding: 18px 22px; border-radius: 14px; display: flex; justify-content: space-between; align-items: center; border-bottom: 4px solid #f59e0b; }
  .hdr h1 { margin: 0; font-size: 18px; }
  .hdr p { margin: 4px 0 0; font-size: 12px; color: #a7f3d0; }
  h2 { font-size: 16px; color: #0B1F3A; margin: 18px 0 12px; }
  .notice { background: #fffbeb; border: 1px solid #fcd34d; padding: 10px 14px; border-radius: 10px; font-size: 12px; margin-bottom: 14px; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 16px; }
  .kpi { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px; text-align: center; }
  .kpi strong { display: block; font-size: 20px; color: #047857; }
  .kpi span { font-size: 11px; color: #475569; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th { background: #0B1F3A; color: #fff; padding: 9px; text-align: right; }
  td { border-bottom: 1px solid #e2e8f0; padding: 8px 9px; }
  tr:nth-child(even) td { background: #f8fafc; }
  .card { border: 2px solid #0B1F3A; border-radius: 12px; padding: 16px; margin-bottom: 16px; background: #f8fafc; }
  .card h3 { margin: 0 0 8px; color: #0B1F3A; }
  .card p { margin: 4px 0; font-size: 12px; }
  .ftr { margin-top: 24px; padding-top: 10px; border-top: 1px solid #cbd5e1; font-size: 11px; color: #64748b; display: flex; justify-content: space-between; }
  @media print { body { padding: 0; } }
</style>
</head>
<body>
  <div class="hdr">
    <div>
      <h1>نقابة المهندسين بالبحيرة — لجنة التحول الرقمي</h1>
      <p>المنصة الرقمية المتكاملة (رواد الهندسة الرقمية) • منظومة غير مالية بالكامل</p>
    </div>
    <div style="text-align:left;font-size:11px">تاريخ الإصدار:<br/><strong>${esc(dateStr)}</strong></div>
  </div>
  <h2>${title}</h2>
  ${bodyHtml}
  <div class="ftr">
    <span>تقرير إحصائي مُولّد محلياً مع مراعاة حماية الخصوصية وتعمية البيانات الحساسة</span>
    <span>بيانات تجريبية للنموذج الأولي</span>
  </div>
</body>
</html>`;
}

export const PdfReports: React.FC<PdfReportsProps> = (props) => {
  const [preview, setPreview] = useState<{ type: ReportType; html: string } | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const handleGenerate = (type: ReportType) => {
    const html = buildArabicReportHtml(type, props);
    setPreview({ type, html });
  };

  const handlePrintPdf = () => {
    iframeRef.current?.contentWindow?.focus();
    iframeRef.current?.contentWindow?.print();
  };

  const colorMap: Record<string, string> = {
    emerald: 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100',
    red: 'bg-red-50 border-red-200 text-red-800 hover:bg-red-100',
    purple: 'bg-purple-50 border-purple-200 text-purple-800 hover:bg-purple-100',
    amber: 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100',
  };

  return (
    <div className="space-y-5" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <BarChart3 className="w-6 h-6 text-[#0B1F3A]" />
          <div>
            <h2 className="text-lg font-extrabold text-[#0B1F3A]">التقارير الإحصائية العربية القابلة للطباعة وPDF</h2>
            <p className="text-xs text-slate-500">
              تُبنى التقارير بخط عربي سليم 100% مع تعمية البيانات الشخصية تلقائياً (المادة الرابعة — رابعاً).
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1 rounded-full">
          <ShieldCheck className="w-3.5 h-3.5" />
          حماية الخصوصية مفعّلة
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {REPORT_DEFS.map((r) => (
          <div key={r.id} className={`border rounded-2xl p-5 space-y-3 ${colorMap[r.color]}`}>
            <div className="flex items-center gap-2 font-extrabold text-sm">
              {r.icon}
              <span>{r.label}</span>
            </div>
            <p className="text-xs opacity-90 leading-relaxed">{r.desc}</p>
            <button
              type="button"
              onClick={() => handleGenerate(r.id)}
              className="w-full py-2.5 rounded-xl text-xs font-bold border cursor-pointer transition flex items-center justify-center gap-2 bg-white/80 hover:bg-white"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>معاينة وطباعة / حفظ كـ PDF</span>
            </button>
          </div>
        ))}
      </div>

      {preview && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl h-[85vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
              <span className="font-extrabold text-[#0B1F3A] text-sm">معاينة التقرير الرسمي العربي</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrintPdf}
                  className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>طباعة / حفظ كـ PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreview(null)}
                  className="px-3 py-1.5 hover:bg-slate-100 rounded-xl cursor-pointer transition text-slate-600 text-xs font-bold"
                >
                  إغلاق ✕
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-hidden p-4 bg-slate-100">
              <iframe
                ref={iframeRef}
                srcDoc={preview.html}
                className="w-full h-full rounded-xl border border-slate-200 bg-white"
                title="معاينة التقرير العربي"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
