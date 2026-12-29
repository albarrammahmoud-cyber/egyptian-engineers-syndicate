import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  UserCheck,
  Users,
  PlusCircle,
  Printer,
  ShieldCheck,
  FileCheck2,
  Phone,
  MapPin,
  Building,
  BadgeCheck,
  Edit3,
} from 'lucide-react';
import { useSyndicate } from '../../context/SyndicateContext';
import { KinshipRelation } from '../../types';
import { OtpVerificationCard } from '../profile/OtpVerificationCard';
import { EditProfileModal } from '../profile/EditProfileModal';

export const FamilyDigitalID: React.FC = () => {
  const { engineer, updateEngineer, addFamilyMember } = useSyndicate();
  const [showAddForm, setShowAddForm] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [name, setName] = useState('');
  const [relation, setRelation] = useState<KinshipRelation>('زوج/زوجة');
  const [nationalId, setNationalId] = useState('');
  const [proofDoc, setProofDoc] = useState('مستند_إثبات_قرابة.pdf');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !nationalId.trim()) return;
    addFamilyMember({
      name: name.trim(),
      relation,
      nationalId: nationalId.trim(),
      proofDocumentName: proofDoc,
    });
    setName('');
    setNationalId('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-l from-[#0B1F3A] to-[#13335E] text-white rounded-2xl p-6 shadow-md border border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-3 py-1 rounded-full text-xs font-bold mb-2">
            <ShieldCheck className="w-4 h-4" />
            <span>الهوية الرقمية الموحدة وبطاقات الخصم (QR)</span>
          </div>
          <h2 className="text-2xl font-extrabold">ملف المهندس والأسرة الرقمي</h2>
          <p className="text-slate-300 text-sm mt-1">
            بطاقة هوية رقمية ورمز QR مستقل لكل فرد في الأسرة (المهندس، الزوج/الزوجة، الأبناء، الوالدين) للحصول على الخصم الفوري دون كارنيه ورقي.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
          <button
            onClick={() => setShowEditModal(true)}
            className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-[#0B1F3A] px-4 py-2.5 rounded-xl text-sm font-bold shadow cursor-pointer transition"
          >
            <Edit3 className="w-4 h-4" />
            <span>تعديل البيانات</span>
          </button>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-4 py-2.5 rounded-xl text-sm font-bold border border-white/20 cursor-pointer transition"
          >
            <Printer className="w-4 h-4" />
            <span>طباعة البطاقات</span>
          </button>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2.5 rounded-xl text-sm font-bold shadow cursor-pointer transition"
          >
            <PlusCircle className="w-4 h-4" />
            <span>إضافة فرد للأسرة</span>
          </button>
        </div>
      </div>

      {/* Add Family Member Form */}
      {showAddForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl p-6 border-2 border-emerald-600/30 shadow-sm space-y-4 no-print"
        >
          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-700" />
            <span>تسجيل فرد جديد في الملف الأسري (إرفاق مستند القرابة مرة واحدة للاعتماد)</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الاسم رباعي</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: سارة أحمد محمود"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">صلة القرابة</label>
              <select
                value={relation}
                onChange={(e) => setRelation(e.target.value as KinshipRelation)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              >
                <option value="زوج/زوجة">زوج / زوجة</option>
                <option value="ابن/ابنة">ابن / ابنة</option>
                <option value="والد/والدة">والد / والدة</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">الرقم القومي</label>
              <input
                type="text"
                required
                value={nationalId}
                onChange={(e) => setNationalId(e.target.value)}
                placeholder="14 رقم"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">مستند إثبات القرابة</label>
              <input
                type="file"
                onChange={(e) => setProofDoc(e.target.files?.[0]?.name || 'مستند_إثبات_قرابة.pdf')}
                className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs bg-slate-50"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-sm font-bold bg-emerald-700 hover:bg-emerald-800 text-white cursor-pointer"
            >
              حفظ وإصدار بطاقة QR
            </button>
          </div>
        </form>
      )}

      {/* Main Engineer Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-slate-900 text-white px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-sm">
            <UserCheck className="w-4 h-4 text-amber-400" />
            <span>البطاقة النقابية الرقمية الأساسية للمهندس</span>
          </div>
          <span className="text-xs bg-emerald-600 text-white px-2.5 py-0.5 rounded-full font-bold">
            عضوية سارية • تحقق فوري
          </span>
        </div>
        <div className="p-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-right">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#0B1F3A] to-emerald-800 text-white flex items-center justify-center text-2xl font-black shadow-inner shrink-0 border-2 border-amber-400">
              {engineer.photoInitials}
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-extrabold text-slate-900">{engineer.name}</h3>
              <div className="flex flex-wrap justify-center sm:justify-start gap-x-5 gap-y-1.5 text-sm text-slate-600">
                <span className="flex items-center gap-1.5">
                  <BadgeCheck className="w-4 h-4 text-emerald-700" />
                  <strong>رقم القيد:</strong> {engineer.syndicateNumber}
                </span>
                <span className="flex items-center gap-1.5">
                  <Building className="w-4 h-4 text-amber-600" />
                  <strong>الشعبة:</strong> {engineer.division}
                </span>
                <span className="flex items-center gap-1.5">
                  <Phone className="w-4 h-4 text-slate-500" />
                  <strong>الهاتف:</strong> {engineer.phone}
                </span>
              </div>
              <div className="flex flex-wrap justify-center sm:justify-start gap-x-5 gap-y-1 text-xs text-slate-500">
                <span>
                  <strong>الرقم القومي:</strong> {engineer.nationalId}
                </span>
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {engineer.address}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center bg-slate-50 p-4 rounded-2xl border border-slate-200 shrink-0">
            <QRCodeSVG
              value={engineer.qrSignature ? `${engineer.qrCode}|SIG:${engineer.qrSignature}` : engineer.qrCode}
              size={112}
              level="M"
            />
            <span className="text-[11px] font-mono font-bold text-slate-700 mt-2">{engineer.qrCode}</span>
            <span className="text-[10px] text-emerald-700 font-bold">موقع رقمياً (HMAC) • يُبرز للخصم الفوري</span>
          </div>
        </div>
      </div>

      {/* Family Members QR Passes Grid */}
      <div>
        <h3 className="text-lg font-extrabold text-slate-900 mb-3 flex items-center gap-2">
          <Users className="w-5 h-5 text-emerald-700" />
          <span>بطاقات الخصم الرقمية لأفراد الأسرة ({engineer.familyMembers.length} أفراد)</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {engineer.familyMembers.map((member) => (
            <div
              key={member.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center justify-between gap-4 hover:border-emerald-600/40 transition"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                    {member.relation}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                    {member.status}
                  </span>
                </div>
                <h4 className="text-base font-extrabold text-slate-900">{member.name}</h4>
                <p className="text-xs text-slate-500">الرقم القومي: {member.nationalId}</p>
                {member.proofDocumentName && (
                  <p className="text-[11px] text-slate-500 flex items-center gap-1">
                    <FileCheck2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>مستند القرابة: {member.proofDocumentName}</span>
                  </p>
                )}
              </div>
              <div className="flex flex-col items-center bg-slate-50 p-3 rounded-xl border border-slate-200 shrink-0">
                <QRCodeSVG
                  value={member.qrSignature ? `${member.qrCode}|SIG:${member.qrSignature}` : member.qrCode}
                  size={84}
                  level="M"
                />
                <span className="text-[10px] font-mono text-slate-600 mt-1.5">{member.qrCode}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SMS / WhatsApp OTP Identity Verification */}
      <OtpVerificationCard />

      {showEditModal && (
        <EditProfileModal
          engineer={engineer}
          onSave={updateEngineer}
          onClose={() => setShowEditModal(false)}
        />
      )}
    </div>
  );
};
