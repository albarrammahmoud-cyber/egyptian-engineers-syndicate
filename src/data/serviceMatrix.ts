import type { VendorSector } from '../types';

export interface ServiceMatrixCategory {
  id: string;
  label: string;
  shortLabel: string;
  sector: VendorSector;
  emoji: string;
  sampleServices: string[];
}

/**
 * مصفوفة الخدمات القياسية المعتمدة للاستعلام وتسجيل الموردين (طبي + تجاري وخدمي)
 */
export const SERVICE_MATRIX: ServiceMatrixCategory[] = [
  // القطاع الطبي
  {
    id: 'hospitals',
    label: 'المستشفيات',
    shortLabel: 'مستشفى',
    sector: 'medical',
    emoji: '🏥',
    sampleServices: ['الكشف بالعيادات الخارجية والطوارئ', 'العمليات الجراحية والإقامة الداخلية'],
  },
  {
    id: 'radiology',
    label: 'مراكز الأشعة',
    shortLabel: 'أشعة',
    sector: 'medical',
    emoji: '🩻',
    sampleServices: ['أشعة الرنين المغناطيسي والأشعة المقطعية', 'الموجات فوق الصوتية والدوبلر الملون'],
  },
  {
    id: 'labs',
    label: 'معامل التحاليل',
    shortLabel: 'تحاليل',
    sector: 'medical',
    emoji: '🧪',
    sampleServices: ['التحاليل الطبية والفحوصات الشاملة', 'سحب العينات المنزلي المجاني'],
  },
  {
    id: 'pharmacies',
    label: 'الصيدليات',
    shortLabel: 'صيدليات',
    sector: 'medical',
    emoji: '💊',
    sampleServices: ['الأدوية المحلية والمستوردة', 'المستلزمات الطبية والعناية الشخصية'],
  },
  {
    id: 'dental',
    label: 'عيادات الأسنان',
    shortLabel: 'أسنان',
    sector: 'medical',
    emoji: '🦷',
    sampleServices: ['حشو العصب والتركيبات الثابتة', 'تقويم وزراعة الأسنان'],
  },
  {
    id: 'clinics',
    label: 'المراكز الطبية المتخصصة',
    shortLabel: 'مراكز وعيادات',
    sector: 'medical',
    emoji: '🩺',
    sampleServices: ['الكشف التخصصي والفحوصات الدقيقة', 'العمليات الصغرى والليزر'],
  },
  {
    id: 'optics',
    label: 'البصريات والسمعيات',
    shortLabel: 'بصريات وسمعيات',
    sector: 'medical',
    emoji: '👓',
    sampleServices: ['النظارات الطبية والشمسية والعدسات', 'سماعات الأذن الطبية وقياس السمع'],
  },
  {
    id: 'physio',
    label: 'العلاج الطبيعي والتخاطب',
    shortLabel: 'علاج طبيعي',
    sector: 'medical',
    emoji: '🏃',
    sampleServices: ['جلسات التأهيل الحركي والعلاج الطبيعي', 'جلسات التخاطب وتنمية المهارات'],
  },

  // القطاع التجاري والخدمي
  {
    id: 'electronics',
    label: 'الأجهزة الكهربائية والإلكترونيات',
    shortLabel: 'أجهزة كهربائية',
    sector: 'commercial',
    emoji: '🔌',
    sampleServices: ['الأجهزة المنزلية والشاشات', 'التكييفات وأنظمة الطاقة'],
  },
  {
    id: 'building',
    label: 'مواد البناء والتشطيبات',
    shortLabel: 'مواد بناء',
    sector: 'commercial',
    emoji: '🧱',
    sampleServices: ['السيراميك والبورسلين والأدوات الصحية', 'الدهانات ومستلزمات التشطيب'],
  },
  {
    id: 'furniture',
    label: 'الأثاث والمفروشات',
    shortLabel: 'أثاث ومفروشات',
    sector: 'commercial',
    emoji: '🛋️',
    sampleServices: ['غرف النوم والمعيشة والأثاث المكتبي', 'المفروشات والمراتب والسجاد'],
  },
  {
    id: 'automotive',
    label: 'صيانة وخدمات السيارات',
    shortLabel: 'خدمات سيارات',
    sector: 'commercial',
    emoji: '🚗',
    sampleServices: ['الصيانة الدورية والفحص بالكمبيوتر', 'الإطارات والبطاريات والزيوت'],
  },
  {
    id: 'restaurants',
    label: 'المطاعم والكافيهات',
    shortLabel: 'مطاعم وكافيهات',
    sector: 'commercial',
    emoji: '🍽️',
    sampleServices: ['الوجبات العائلية والضيافة', 'الحفلات والمناسبات الخاصة'],
  },
  {
    id: 'apparel',
    label: 'الملابس والمستلزمات',
    shortLabel: 'ملابس ومستلزمات',
    sector: 'commercial',
    emoji: '👔',
    sampleServices: ['الملابس الجاهزة والرسمية والأحذية', 'مستلزمات الأسرة والأدوات المدرسية'],
  },
  {
    id: 'training',
    label: 'المراكز التعليمية والتدريبية',
    shortLabel: 'تدريب وتعليم',
    sector: 'commercial',
    emoji: '🎓',
    sampleServices: ['دورات اللغات والبرمجيات الهندسية', 'برامج مهارات الأطفال والنشء'],
  },
];
