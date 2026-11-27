export type InterfaceMode = 'portal' | 'mobile' | 'vendor' | 'admin';

export type PortalSection =
  | 'home'
  | 'family'
  | 'discounts'
  | 'committees'
  | 'education'
  | 'library'
  | 'jobs'
  | 'tenders'
  | 'social';

export type AdminRole =
  | 'super_admin'
  | 'governorate_admin'
  | 'contract_reviewer'
  | 'committee_editor'
  | 'support_agent'
  | 'vendor';

export interface Governorate {
  id: string;
  name: string;
  centers: string[];
}

export type KinshipRelation = 'مهندس' | 'زوج/زوجة' | 'ابن/ابنة' | 'والد/والدة';

export interface FamilyMember {
  id: string;
  name: string;
  relation: KinshipRelation;
  nationalId: string;
  qrCode: string;
  status: 'معتمد' | 'قيد المراجعة';
  proofDocumentName?: string;
  birthYear?: string;
}

export interface EngineerProfile {
  id: string;
  name: string;
  syndicateNumber: string;
  nationalId: string;
  division: string;
  phone: string;
  address: string;
  governorate: string;
  center: string;
  qrCode: string;
  photoInitials: string;
  familyMembers: FamilyMember[];
}

export type VendorSector = 'medical' | 'commercial';

export type VendorStatus =
  | 'draft'
  | 'completing'
  | 'awaiting_signature'
  | 'pending_review'
  | 'live'
  | 'needs_revision';

export interface VendorBranch {
  id: string;
  governorate: string;
  center: string;
  address: string;
  phone: string;
}

export interface DiscountItem {
  id: string;
  serviceName: string;
  discountPercent: number;
  terms: string;
}

export interface Vendor {
  id: string;
  code: string;
  name: string;
  sector: VendorSector;
  category: string;
  description: string;
  commercialRegister: string;
  taxCard: string;
  contactPhone: string;
  whatsappNumber: string;
  status: VendorStatus;
  signedContractFile?: string;
  reviewerNote?: string;
  branches: VendorBranch[];
  discounts: DiscountItem[];
  createdAt: string;
}

export interface NonComplianceReport {
  id: string;
  vendorId: string;
  vendorName: string;
  reporterName: string;
  syndicateNumber: string;
  governorate: string;
  center: string;
  details: string;
  date: string;
  status: 'جديد' | 'قيد الفحص' | 'تمت المعالجة';
}

export interface SuggestedVendor {
  id: string;
  name: string;
  category: string;
  governorate: string;
  center: string;
  phone: string;
  suggestedBy: string;
  date: string;
}

export interface Committee {
  id: string;
  name: string;
  chairperson: string;
  description: string;
  achievements: string[];
  whatsappInquiryCode: string;
}

export interface SyndicateEvent {
  id: string;
  title: string;
  committeeId: string;
  committeeName: string;
  governorate: string;
  center: string;
  date: string;
  time: string;
  location: string;
  bookingMethod: string;
  seatsTotal: number;
  seatsBooked: number;
  code: string;
}

export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  date: string;
  governorate: string;
  category: string;
}

export interface EducationResource {
  id: string;
  title: string;
  stage: 'الابتدائية' | 'الإعدادية' | 'الثانوية' | 'أكاديمية المستقبل' | 'إرشاد أكاديمي';
  subject: string;
  description: string;
  code: string;
}

export interface HonorStudent {
  id: string;
  studentName: string;
  engineerParent: string;
  governorate: string;
  achievement: string;
  category: 'تفوق علمي' | 'تفوق رياضي' | 'مهندس متميز';
  year: string;
}

export interface LibraryResource {
  id: string;
  title: string;
  type: 'كود هندسي' | 'أرشيف مشروعات' | 'تطوير مهني' | 'مكتبة الأسرة';
  division: string;
  governorate: string;
  description: string;
  code: string;
}

export interface JobOrGrant {
  id: string;
  title: string;
  organization: string;
  kind: 'وظيفة' | 'تدريب صيفي' | 'ريادة أعمال' | 'منحة وتمويل';
  governorate: string;
  center: string;
  deadline: string;
  requirements: string;
  externalUrl?: string;
  code: string;
}

export interface TenderItem {
  id: string;
  title: string;
  entity: string;
  kind: 'مناقصة جهة/مصنع' | 'تعاون مكاتب هندسية';
  specialization: string;
  governorate: string;
  center: string;
  deadline: string;
  details: string;
  code: string;
}

export interface SocialActivity {
  id: string;
  title: string;
  kind: 'رحلة عائلية' | 'مصيف' | 'نادي ورياضة' | 'تطوع وقوافل';
  governorate: string;
  date: string;
  details: string;
  discountOrBenefit: string;
  code: string;
}
