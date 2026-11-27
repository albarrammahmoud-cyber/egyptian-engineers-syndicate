import React, { useState } from 'react';
import { X, Save, User, Phone, MapPin, Hash, Edit3, Trash2, PlusCircle, ChevronDown } from 'lucide-react';
import type { EngineerProfile, FamilyMember, KinshipRelation } from '../../types';
import { GOVERNORATES } from '../../data/governorates';

interface EditProfileModalProps {
  engineer: EngineerProfile;
  onSave: (updated: EngineerProfile) => void;
  onClose: () => void;
}

const RELATIONS: KinshipRelation[] = ['زوج/زوجة', 'ابن/ابنة', 'والد/والدة'];

const DIVISIONS = [
  'الهندسة المدنية', 'الهندسة الكهربائية', 'الهندسة الميكانيكية',
  'الهندسة المعمارية', 'الهندسة الكيميائية', 'هندسة الحاسبات والاتصالات',
  'الهندسة الزراعية', 'الهندسة التعدينية', 'الهندسة البترولية',
];

export const EditProfileModal: React.FC<EditProfileModalProps> = ({ engineer, onSave, onClose }) => {
  const [form, setForm] = useState<EngineerProfile>({ ...engineer, familyMembers: [...engineer.familyMembers] });
  const [activeTab, setActiveTab] = useState<'profile' | 'family'>('profile');
  const [editingFamIdx, setEditingFamIdx] = useState<number | null>(null);
  const [newFamName, setNewFamName] = useState('');
  const [newFamRelation, setNewFamRelation] = useState<KinshipRelation>('زوج/زوجة');
  const [newFamNid, setNewFamNid] = useState('');
  const [newFamBirth, setNewFamBirth] = useState('');
  const [saved, setSaved] = useState(false);

  const setField = <K extends keyof EngineerProfile>(key: K, val: EngineerProfile[K]) =>
    setForm((prev) => ({ ...prev, [key]: val }));

  const govCenters = GOVERNORATES.find((g) => g.name === form.governorate)?.centers ?? [];

  const handleSave = () => {
    onSave(form);
    setSaved(true);
    setTimeout(() => { setSaved(false); onClose(); }, 900);
  };

  const addFamilyMember = () => {
    if (!newFamName.trim()) return;
    const idx = form.familyMembers.length + 1;
    const newMember: FamilyMember = {
      id: `fam-edit-${Date.now()}`,
      name: newFamName.trim(),
      relation: newFamRelation,
      nationalId: newFamNid,
      birthYear: newFamBirth,
      qrCode: `ENG-EGY-${form.syndicateNumber}-F${idx}`,
      status: 'قيد المراجعة',
    };
    setForm((prev) => ({ ...prev, familyMembers: [...prev.familyMembers, newMember] }));
    setNewFamName(''); setNewFamNid(''); setNewFamBirth('');
  };

  const removeFamilyMember = (id: string) =>
    setForm((prev) => ({ ...prev, familyMembers: prev.familyMembers.filter((f) => f.id !== id) }));

  const updateFamilyField = (id: string, key: keyof FamilyMember, val: string) =>
    setForm((prev) => ({
      ...prev,
      familyMembers: prev.familyMembers.map((f) => (f.id === id ? { ...f, [key]: val } : f)),
    }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" dir="rtl">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="bg-[#0B1F3A] text-white px-6 py-4 rounded-t-3xl flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <Edit3 className="w-5 h-5 text-amber-300" />
            <div>
              <h2 className="font-extrabold text-sm">تعديل بيانات المهندس وأفراد الأسرة</h2>
              <p className="text-[11px] text-emerald-300">التغييرات تُحفظ في قاعدة البيانات فوراً</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-white/10 rounded-xl cursor-pointer transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50 shrink-0">
          {(['profile', 'family'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-3 text-sm font-bold cursor-pointer transition ${
                activeTab === tab
                  ? 'text-emerald-700 border-b-2 border-emerald-700 bg-white'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {tab === 'profile' ? '👤 بيانات المهندس' : '👨‍👩‍👧 أفراد الأسرة'}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {activeTab === 'profile' && (
            <>
              {/* Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  <User className="w-3.5 h-3.5 inline ml-1" />الاسم الكامل
                </label>
                <input
                  value={form.name}
                  onChange={(e) => setField('name', e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50"
                />
              </div>

              {/* National ID */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  <Hash className="w-3.5 h-3.5 inline ml-1" />الرقم القومي
                </label>
                <input
                  value={form.nationalId}
                  onChange={(e) => setField('nationalId', e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50"
                  dir="ltr"
                />
              </div>

              {/* Phone */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  <Phone className="w-3.5 h-3.5 inline ml-1" />رقم الهاتف
                </label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setField('phone', e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50"
                  dir="ltr"
                />
              </div>

              {/* Division */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">التخصص الهندسي</label>
                <div className="relative">
                  <select
                    value={form.division}
                    onChange={(e) => setField('division', e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 cursor-pointer"
                  >
                    {DIVISIONS.map((d) => <option key={d}>{d}</option>)}
                  </select>
                  <ChevronDown className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                </div>
              </div>

              {/* Governorate + Center */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    <MapPin className="w-3.5 h-3.5 inline ml-1" />المحافظة
                  </label>
                  <div className="relative">
                    <select
                      value={form.governorate}
                      onChange={(e) => { setField('governorate', e.target.value); setField('center', ''); }}
                      className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 cursor-pointer"
                    >
                      {GOVERNORATES.map((g) => <option key={g.id}>{g.name}</option>)}
                    </select>
                    <ChevronDown className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">المركز / المدينة</label>
                  <div className="relative">
                    <select
                      value={form.center}
                      onChange={(e) => setField('center', e.target.value)}
                      className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 cursor-pointer"
                    >
                      {govCenters.map((c) => <option key={c}>{c}</option>)}
                    </select>
                    <ChevronDown className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* Address */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">العنوان التفصيلي</label>
                <textarea
                  value={form.address}
                  onChange={(e) => setField('address', e.target.value)}
                  rows={2}
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 resize-none"
                />
              </div>
            </>
          )}

          {activeTab === 'family' && (
            <div className="space-y-4">
              {/* Existing members */}
              {form.familyMembers.map((f, idx) => (
                <div key={f.id} className="border border-slate-200 rounded-2xl overflow-hidden">
                  <div
                    className="flex items-center justify-between p-3 bg-slate-50 cursor-pointer"
                    onClick={() => setEditingFamIdx(editingFamIdx === idx ? null : idx)}
                  >
                    <div>
                      <span className="text-sm font-extrabold text-slate-800">{f.name}</span>
                      <span className="text-[11px] text-slate-500 mr-2 bg-slate-200 px-2 py-0.5 rounded-full">{f.relation}</span>
                      <span className={`text-[10px] mr-1 px-2 py-0.5 rounded-full font-bold ${
                        f.status === 'معتمد' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                      }`}>{f.status}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => { e.stopPropagation(); removeFamilyMember(f.id); }}
                        className="p-1.5 text-red-400 hover:bg-red-50 rounded-lg cursor-pointer transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  {editingFamIdx === idx && (
                    <div className="p-4 space-y-3 border-t border-slate-100">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">الاسم</label>
                          <input
                            value={f.name}
                            onChange={(e) => updateFamilyField(f.id, 'name', e.target.value)}
                            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">صلة القرابة</label>
                          <select
                            value={f.relation}
                            onChange={(e) => updateFamilyField(f.id, 'relation', e.target.value)}
                            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white cursor-pointer"
                          >
                            {RELATIONS.map((r) => <option key={r}>{r}</option>)}
                          </select>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">الرقم القومي</label>
                          <input
                            value={f.nationalId}
                            onChange={(e) => updateFamilyField(f.id, 'nationalId', e.target.value)}
                            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white"
                            dir="ltr"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">سنة الميلاد</label>
                          <input
                            value={f.birthYear ?? ''}
                            onChange={(e) => updateFamilyField(f.id, 'birthYear', e.target.value)}
                            placeholder="مثال: 2005"
                            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white"
                            dir="ltr"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}

              {/* Add new member */}
              <div className="border-2 border-dashed border-emerald-200 rounded-2xl p-4 space-y-3">
                <p className="text-xs font-extrabold text-emerald-700 flex items-center gap-1.5">
                  <PlusCircle className="w-4 h-4" />إضافة فرد جديد للأسرة
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">الاسم الكامل *</label>
                    <input
                      value={newFamName}
                      onChange={(e) => setNewFamName(e.target.value)}
                      placeholder="اسم الفرد"
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">صلة القرابة *</label>
                    <select
                      value={newFamRelation}
                      onChange={(e) => setNewFamRelation(e.target.value as KinshipRelation)}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white cursor-pointer"
                    >
                      {RELATIONS.map((r) => <option key={r}>{r}</option>)}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">الرقم القومي</label>
                    <input
                      value={newFamNid}
                      onChange={(e) => setNewFamNid(e.target.value)}
                      placeholder="14 رقم"
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white"
                      dir="ltr"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">سنة الميلاد</label>
                    <input
                      value={newFamBirth}
                      onChange={(e) => setNewFamBirth(e.target.value)}
                      placeholder="مثال: 2005"
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white"
                      dir="ltr"
                    />
                  </div>
                </div>
                <button
                  onClick={addFamilyMember}
                  disabled={!newFamName.trim()}
                  className="w-full bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 text-white py-2.5 rounded-xl text-xs font-bold cursor-pointer transition flex items-center justify-center gap-1.5"
                >
                  <PlusCircle className="w-4 h-4" />إضافة وإصدار بطاقة QR
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-100 px-6 py-4 bg-slate-50 rounded-b-3xl flex gap-3 shrink-0">
          <button
            onClick={handleSave}
            className={`flex-1 py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition shadow-md ${
              saved
                ? 'bg-emerald-500 text-white'
                : 'bg-emerald-700 hover:bg-emerald-800 text-white'
            }`}
          >
            <Save className="w-4 h-4" />
            {saved ? '✓ تم الحفظ!' : 'حفظ التعديلات'}
          </button>
          <button
            onClick={onClose}
            className="px-6 py-3 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-200 cursor-pointer transition border border-slate-200"
          >
            إلغاء
          </button>
        </div>
      </div>
    </div>
  );
};
