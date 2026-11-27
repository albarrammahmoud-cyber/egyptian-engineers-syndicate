import React, { useState } from 'react';
import { FileText, Download, Printer, BarChart3, Users, Building2, AlertCircle, Calendar } from 'lucide-react';
import type { Vendor, NonComplianceReport, SyndicateEvent, EngineerProfile } from '../../types';

interface PdfReportsProps {
  vendors: Vendor[];
  reports: NonComplianceReport[];
  events: SyndicateEvent[];
  engineer: EngineerProfile;
  selectedGov: string;
}

type ReportType = 'vendors' | 'compliance' | 'events' | 'member_card';

const REPORT_DEFS: Array<{ id: ReportType; label: string; desc: string; icon: React.ReactNode; color: string }> = [
  {
    id: 'vendors',
    label: 'تقرير الموردين المعتمدين',
    desc: 'قائمة كاملة بالموردين النشطين، قطاعاتهم، تغطيتهم الجغرافية، ونسب الخصم.',
    icon: <Building2 className="w-5 h-5" />,
    color: 'emerald',
  },
  {
    id: 'compliance',
    label: 'تقرير بلاغات عدم الالتزام',
    desc: 'ملخص إحصائي لبلاغات الموردين: الجديدة، قيد الفحص، والمعالجة.',
    icon: <AlertCircle className="w-5 h-5" />,
    color: 'red',
  },
  {
    id: 'events',
    label: 'تقرير الفعاليات والحجوزات',
    desc: 'بيانات جميع الفعاليات، اللجان المنظمة، وأعداد الحجوزات مقارنةً بالطاقة الاستيعابية.',
    icon: <Calendar className="w-5 h-5" />,
    color: 'purple',
  },
  {
    id: 'member_card',
    label: 'بطاقة العضو الرسمية',
    desc: 'وثيقة PDF للطباعة تتضمن بيانات المهندس وكود QR وختم النقابة.',
    icon: <Users className="w-5 h-5" />,
    color: 'amber',
  },
];

// Pure-JS PDF builder (no canvas required) using jsPDF
const buildPdfDataURL = async (type: ReportType, props: Omit<PdfReportsProps, 'selectedGov'> & { selectedGov: string }) => {
  // Dynamically import jsPDF so it only loads when needed
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const W = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 15;

  // Helper: draw header
  const drawHeader = (title: string, subtitle: string) => {
    doc.setFillColor(11, 31, 58); // #0B1F3A
    doc.rect(0, 0, W, 32, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Egyptian Engineers Syndicate', W - margin, 13, { align: 'right' });
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(title, W - margin, 20, { align: 'right' });
    doc.setFontSize(8);
    doc.setTextColor(100, 200, 150);
    doc.text(subtitle, W - margin, 27, { align: 'right' });
    doc.setTextColor(0, 0, 0);
  };

  // Helper: draw footer
  const drawFooter = (page: number) => {
    doc.setFontSize(7);
    doc.setTextColor(150);
    doc.text(
      `Non-Financial Platform  |  Generated: ${new Date().toLocaleString('ar-EG')}  |  Page ${page}`,
      W / 2, pageH - 8, { align: 'center' }
    );
    doc.setTextColor(0);
  };

  // Helper: draw colored badge
  const badge = (x: number, y: number, text: string, r: number, g: number, b: number) => {
    const tw = doc.getTextWidth(text) + 6;
    doc.setFillColor(r, g, b);
    doc.roundedRect(x - 3, y - 4, tw, 6, 1, 1, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(7);
    doc.text(text, x, y, {});
    doc.setTextColor(0);
    doc.setFontSize(9);
  };

  // ── VENDORS REPORT ──────────────────────────────────────────────
  if (type === 'vendors') {
    drawHeader('Approved Vendors Report', `Governorate: ${props.selectedGov}  |  Total: ${props.vendors.filter(v => v.status === 'live').length}`);
    let y = 40;
    doc.setFontSize(9); doc.setFont('helvetica', 'bold');
    // Stats row
    const live = props.vendors.filter(v => v.status === 'live').length;
    const pending = props.vendors.filter(v => v.status === 'pending_review').length;
    const draft = props.vendors.filter(v => !['live','pending_review'].includes(v.status)).length;
    doc.setFillColor(240, 253, 244); doc.roundedRect(margin, y, 55, 18, 2, 2, 'F');
    doc.setFillColor(255, 251, 235); doc.roundedRect(margin + 60, y, 55, 18, 2, 2, 'F');
    doc.setFillColor(241, 245, 249); doc.roundedRect(margin + 120, y, 55, 18, 2, 2, 'F');
    doc.setFontSize(14); doc.setTextColor(4, 106, 56);
    doc.text(String(live), margin + 28, y + 10, { align: 'center' });
    doc.setTextColor(217, 160, 38);
    doc.text(String(pending), margin + 88, y + 10, { align: 'center' });
    doc.setTextColor(100);
    doc.text(String(draft), margin + 148, y + 10, { align: 'center' });
    doc.setFontSize(7); doc.setTextColor(80);
    doc.text('Live', margin + 28, y + 15, { align: 'center' });
    doc.text('Pending Review', margin + 88, y + 15, { align: 'center' });
    doc.text('Draft / Other', margin + 148, y + 15, { align: 'center' });
    y += 26;

    // Table header
    doc.setFillColor(11, 31, 58);
    doc.rect(margin, y, W - margin * 2, 7, 'F');
    doc.setFontSize(7); doc.setFont('helvetica', 'bold'); doc.setTextColor(255, 255, 255);
    doc.text('Vendor Name', W - margin - 2, y + 5, { align: 'right' });
    doc.text('Category', margin + 100, y + 5, { align: 'right' });
    doc.text('Status', margin + 60, y + 5, { align: 'right' });
    doc.text('Max Disc %', margin + 25, y + 5, { align: 'right' });
    y += 10; doc.setFont('helvetica', 'normal'); doc.setTextColor(0);

    props.vendors.forEach((v, i) => {
      if (y > pageH - 20) { drawFooter(doc.getCurrentPageInfo().pageNumber); doc.addPage(); drawHeader('Approved Vendors (cont.)', ''); y = 40; }
      if (i % 2 === 0) { doc.setFillColor(248, 250, 252); doc.rect(margin, y - 3.5, W - margin * 2, 7, 'F'); }
      doc.setFontSize(8);
      doc.text(v.name.substring(0, 30), W - margin - 2, y, { align: 'right' });
      doc.text(v.category, margin + 100, y, { align: 'right' });
      const maxD = Math.max(0, ...v.discounts.map(d => d.discountPercent));
      doc.text(`${maxD}%`, margin + 25, y, { align: 'right' });
      // status badge
      const sc = v.status === 'live' ? [4, 106, 56] : v.status === 'pending_review' ? [161, 98, 7] : [100, 100, 100];
      badge(margin + 56, y, v.status, sc[0], sc[1], sc[2]);
      y += 7;
    });
    drawFooter(1);
  }

  // ── COMPLIANCE REPORT ───────────────────────────────────────────
  else if (type === 'compliance') {
    drawHeader('Non-Compliance Reports', `Total: ${props.reports.length}`);
    let y = 40;
    const newR = props.reports.filter(r => r.status === 'جديد').length;
    const inProg = props.reports.filter(r => r.status === 'قيد الفحص').length;
    const done = props.reports.filter(r => r.status === 'تمت المعالجة').length;
    // Stat boxes
    [[newR, 'New', 220, 38, 38], [inProg, 'In Review', 161, 98, 7], [done, 'Resolved', 4, 106, 56]].forEach(([v, l, r, g, b], i) => {
      doc.setFillColor(r as number, g as number, b as number);
      doc.roundedRect(margin + i * 60, y, 55, 18, 2, 2, 'F');
      doc.setFontSize(14); doc.setTextColor(255);
      doc.text(String(v), margin + i * 60 + 28, y + 10, { align: 'center' });
      doc.setFontSize(7);
      doc.text(l as string, margin + i * 60 + 28, y + 15, { align: 'center' });
    });
    doc.setTextColor(0); y += 26;

    // Table
    doc.setFillColor(11, 31, 58); doc.rect(margin, y, W - margin * 2, 7, 'F');
    doc.setFontSize(7); doc.setTextColor(255); doc.setFont('helvetica', 'bold');
    doc.text('Vendor Name', W - margin - 2, y + 5, { align: 'right' });
    doc.text('Reporter', margin + 100, y + 5, { align: 'right' });
    doc.text('Status', margin + 50, y + 5, { align: 'right' });
    doc.text('Date', margin + 20, y + 5, { align: 'right' });
    y += 10; doc.setFont('helvetica', 'normal'); doc.setTextColor(0);

    props.reports.forEach((rep, i) => {
      if (y > pageH - 20) { drawFooter(doc.getCurrentPageInfo().pageNumber); doc.addPage(); drawHeader('Compliance (cont.)', ''); y = 40; }
      if (i % 2 === 0) { doc.setFillColor(248, 250, 252); doc.rect(margin, y - 3.5, W - margin * 2, 7, 'F'); }
      doc.setFontSize(8);
      doc.text(rep.vendorName.substring(0, 28), W - margin - 2, y, { align: 'right' });
      doc.text(rep.reporterName.substring(0, 20), margin + 100, y, { align: 'right' });
      doc.text(rep.date, margin + 20, y, { align: 'right' });
      const sc = rep.status === 'تمت المعالجة' ? [4,106,56] : rep.status === 'قيد الفحص' ? [161,98,7] : [220,38,38];
      badge(margin + 46, y, rep.status, sc[0], sc[1], sc[2]);
      y += 7;
    });
    drawFooter(1);
  }

  // ── EVENTS REPORT ───────────────────────────────────────────────
  else if (type === 'events') {
    drawHeader('Events & Bookings Report', `Total Events: ${props.events.length}`);
    let y = 40;
    props.events.forEach((ev, i) => {
      if (y > pageH - 40) { drawFooter(doc.getCurrentPageInfo().pageNumber); doc.addPage(); drawHeader('Events (cont.)', ''); y = 40; }
      doc.setFillColor(i % 2 === 0 ? 248 : 255, i % 2 === 0 ? 250 : 255, i % 2 === 0 ? 252 : 255);
      doc.roundedRect(margin, y, W - margin * 2, 22, 2, 2, 'F');
      doc.setFontSize(9); doc.setFont('helvetica', 'bold'); doc.setTextColor(11, 31, 58);
      doc.text(ev.title.substring(0, 50), W - margin - 3, y + 7, { align: 'right' });
      doc.setFontSize(8); doc.setFont('helvetica', 'normal'); doc.setTextColor(80);
      doc.text(`${ev.date}  ${ev.time}  |  ${ev.center}`, W - margin - 3, y + 13, { align: 'right' });
      // Booking bar
      const pct = ev.seatsTotal > 0 ? ev.seatsBooked / ev.seatsTotal : 0;
      doc.setFillColor(220, 220, 220); doc.roundedRect(margin + 3, y + 16, 60, 3, 1, 1, 'F');
      doc.setFillColor(4, 106, 56); doc.roundedRect(margin + 3, y + 16, 60 * pct, 3, 1, 1, 'F');
      doc.setFontSize(7); doc.setTextColor(0);
      doc.text(`${ev.seatsBooked}/${ev.seatsTotal} seats`, margin + 65, y + 19);
      y += 26;
    });
    drawFooter(1);
  }

  // ── MEMBER CARD ─────────────────────────────────────────────────
  else if (type === 'member_card') {
    // Card-style layout centered on page
    const cW = 150, cH = 85, cX = (W - cW) / 2, cY = 40;
    // Background
    doc.setFillColor(11, 31, 58); doc.roundedRect(cX, cY, cW, cH, 4, 4, 'F');
    // Gold top stripe
    doc.setFillColor(217, 160, 38); doc.rect(cX, cY, cW, 10, 'F');
    doc.setFontSize(8); doc.setTextColor(11, 31, 58); doc.setFont('helvetica', 'bold');
    doc.text('EGYPTIAN ENGINEERS SYNDICATE — OFFICIAL MEMBER CARD', cX + cW / 2, cY + 7, { align: 'center' });
    // Name & details
    doc.setTextColor(255);
    doc.setFontSize(13); doc.setFont('helvetica', 'bold');
    doc.text(props.engineer.name, cX + cW - 10, cY + 22, { align: 'right' });
    doc.setFontSize(8); doc.setFont('helvetica', 'normal');
    doc.text(`Syndicate #: ${props.engineer.syndicateNumber}`, cX + cW - 10, cY + 30, { align: 'right' });
    doc.text(`Specialization: ${props.engineer.division}`, cX + cW - 10, cY + 37, { align: 'right' });
    doc.text(`Governorate: ${props.engineer.governorate} — ${props.engineer.center}`, cX + cW - 10, cY + 44, { align: 'right' });
    doc.text(`National ID: ${props.engineer.nationalId}`, cX + cW - 10, cY + 51, { align: 'right' });
    // QR placeholder box
    doc.setFillColor(255, 255, 255); doc.roundedRect(cX + 8, cY + 20, 32, 32, 2, 2, 'F');
    doc.setFontSize(5); doc.setTextColor(80);
    doc.text('QR CODE', cX + 24, cY + 54, { align: 'center' });
    doc.text(props.engineer.qrCode.substring(0, 20), cX + 24, cY + 58, { align: 'center' });
    // Emerald bottom stripe
    doc.setFillColor(4, 106, 56); doc.rect(cX, cY + cH - 10, cW, 10, 'F');
    doc.setFontSize(7); doc.setTextColor(255);
    doc.text('Non-Financial Platform | QR-Based Verification Only', cX + cW / 2, cY + cH - 4, { align: 'center' });
    // Watermark
    doc.setTextColor(255, 255, 255); doc.setFontSize(6); doc.setGState({ opacity: 0.1 } as any);
    doc.text('SYNDICATE', W / 2, 150, { align: 'center', angle: 45 });
    doc.setGState({ opacity: 1 } as any);

    doc.setTextColor(0);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(`Family Members: ${props.engineer.familyMembers.length}`, cX, cY + cH + 10);
    props.engineer.familyMembers.forEach((f, i) => {
      doc.setFontSize(8);
      doc.text(`  ${i + 1}. ${f.name} (${f.relation}) — QR: ${f.qrCode}`, cX, cY + cH + 18 + i * 7);
    });
    drawFooter(1);
  }

  return doc.output('datauristring');
};

export const PdfReports: React.FC<PdfReportsProps> = (props) => {
  const [generating, setGenerating] = useState<ReportType | null>(null);
  const [preview, setPreview] = useState<{ type: ReportType; dataUrl: string } | null>(null);

  const handleGenerate = async (type: ReportType) => {
    setGenerating(type);
    try {
      const dataUrl = await buildPdfDataURL(type, props);
      setPreview({ type, dataUrl });
    } catch (err) {
      console.error('PDF generation error:', err);
      alert('حدث خطأ أثناء إنشاء التقرير. تحقق من البيانات وأعد المحاولة.');
    } finally {
      setGenerating(null);
    }
  };

  const handleDownload = () => {
    if (!preview) return;
    const link = document.createElement('a');
    link.href = preview.dataUrl;
    link.download = `syndicate-${preview.type}-${Date.now()}.pdf`;
    link.click();
  };

  const colorMap: Record<string, string> = {
    emerald: 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100',
    red:     'bg-red-50 border-red-200 text-red-700 hover:bg-red-100',
    purple:  'bg-purple-50 border-purple-200 text-purple-700 hover:bg-purple-100',
    amber:   'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100',
  };

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex items-center gap-3 mb-2">
        <BarChart3 className="w-6 h-6 text-[#0B1F3A]" />
        <h2 className="text-lg font-extrabold text-[#0B1F3A]">تقارير PDF الإدارية</h2>
      </div>
      <p className="text-sm text-slate-500">اختر نوع التقرير لإنشائه وتنزيله فوراً — يُبنى التقرير محلياً بدون إرسال بيانات خارجية.</p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {REPORT_DEFS.map((r) => (
          <div key={r.id} className={`border rounded-2xl p-5 space-y-3 ${colorMap[r.color]}`}>
            <div className="flex items-center gap-2 font-extrabold text-sm">
              {r.icon}{r.label}
            </div>
            <p className="text-xs opacity-80 leading-relaxed">{r.desc}</p>
            <button
              onClick={() => handleGenerate(r.id)}
              disabled={generating === r.id}
              className="w-full py-2.5 rounded-xl text-xs font-bold border cursor-pointer transition flex items-center justify-center gap-2 bg-white/60 hover:bg-white/90 disabled:opacity-50"
            >
              {generating === r.id ? (
                <span className="inline-block w-3.5 h-3.5 border-2 border-current/30 border-t-current rounded-full animate-spin" />
              ) : (
                <FileText className="w-3.5 h-3.5" />
              )}
              {generating === r.id ? 'جارٍ الإنشاء...' : 'إنشاء التقرير'}
            </button>
          </div>
        ))}
      </div>

      {/* PDF Preview Modal */}
      {preview && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
              <span className="font-extrabold text-[#0B1F3A] text-sm">معاينة التقرير</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleDownload}
                  className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition"
                >
                  <Download className="w-3.5 h-3.5" />تنزيل PDF
                </button>
                <button
                  onClick={() => { if (preview) { const w = window.open(); w?.document.write(`<iframe src="${preview.dataUrl}" width="100%" height="100%" style="border:none"></iframe>`); } }}
                  className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition"
                >
                  <Printer className="w-3.5 h-3.5" />طباعة
                </button>
                <button
                  onClick={() => setPreview(null)}
                  className="p-2 hover:bg-slate-100 rounded-xl cursor-pointer transition text-slate-500"
                >
                  ✕
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-hidden p-4">
              <iframe
                src={preview.dataUrl}
                className="w-full h-full rounded-xl border border-slate-200"
                title="PDF Preview"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
