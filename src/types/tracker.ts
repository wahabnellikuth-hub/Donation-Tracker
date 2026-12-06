export type Language = 'ml' | 'en';
export type ConfigStage = 'draft' | 'published';

export type SectionKey =
  | 'hero_banner'
  | 'project_intro'
  | 'collection_progress'
  | 'live_materials'
  | 'contributor_list'
  | 'collection_summary'
  | 'donate_whatsapp'
  | 'project_info'
  | 'footer';

export type NumberFormatMode = 'indian' | 'standard' | 'compact';
export type ProgressBarStyle = 'rounded' | 'striped' | 'gradient' | 'minimal';
export type FontSizeMode = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type AlignmentMode = 'left' | 'center' | 'right';
export type VerticalAlignmentMode = 'top' | 'center' | 'bottom';
export type VerticalPaddingMode = 'compact' | 'normal' | 'spacious';
export type CardStyleMode = 'elevated' | 'outlined' | 'soft' | 'flat';
export type BannerDisplayStyle = 'overlay' | 'split' | 'minimal' | 'gradient';
export type ImageFitMode = 'cover' | 'contain';
export type ImagePositionMode = 'center' | 'top' | 'bottom';
export type MalayalamFontFamily = 'Noto Sans Malayalam' | 'Manjari';
export type DonorSortMode = 'latest' | 'highest' | 'alphabetical';

export interface ProjectInfo {
  id: string;
  titleMl: string;
  titleEn: string;
  headingMl: string;
  headingEn: string;
  introMl: string;
  introEn: string;
  detailsMl: string;
  detailsEn: string;
  locationMl: string;
  locationEn: string;
  targetAmount: number;
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  upiId: string;
  whatsappNumber: string;
  whatsappMessageMl: string;
  whatsappMessageEn: string;
  organizerNameMl: string;
  organizerNameEn: string;
  organizerPhone: string;
  updatedAt: string;
}

export interface MaterialCategory {
  id: string;
  slug: string;
  nameMl: string;
  nameEn: string;
  unitMl: string;
  unitEn: string;
  targetQty: number;
  collectedQty: number;
  allowHalf?: boolean;
  hasUnitPrice?: boolean;
  unitPrice: number;
  estimatedBudget: number;
  collectedAmount: number;
  displayOrder: number;
  isActive: boolean;
  icon: string;
  updatedAt: string;
}

export interface Contributor {
  id: string;
  categoryId: string;
  contributorName: string;
  isAnonymous: boolean;
  quantity: number;
  amount: number;
  noteMl: string;
  noteEn: string;
  contributedAt: string;
  isVerified: boolean;
  isPaid?: boolean;
  syncedToCategory?: boolean;
  createdAt: string;
}

export interface CarouselSettings {
  autoScroll: boolean;
  transitionDurationMs: number;
  waitTimeMs: number; // default 2000ms (2 seconds)
  navigationMode: 'auto' | 'manual' | 'both';
  cardsVisible: 1 | 2 | 3 | 4;
  cardBgColor: string;
  cardTextColor: string;
  titleSize: FontSizeMode;
  showTargetQty: boolean;
  showCollectedQty: boolean;
  showRemainingQty: boolean;
  showEstimatedBudget: boolean;
  showPercentage: boolean;
  showUnitPrice: boolean;
  showLastUpdated: boolean;
  showProgressBar: boolean;
}

export interface DonorDisplaySettings {
  showNames: boolean;
  showQuantities: boolean;
  showAmounts: boolean;
  showDonorTotal?: boolean;
  showAnonymous: boolean;
  sortBy: DonorSortMode;
  maxDisplayCount: number;
  showViewAll: boolean;
}

export interface ViewerSettings {
  stage: ConfigStage;
  defaultLanguage: Language;
  fontFamily: MalayalamFontFamily;
  numberFormat: NumberFormatMode;
  progressBarStyle: ProgressBarStyle;
  showFinancialAmounts: boolean;
  showContributorNames: boolean;
  showEstimatedBudgets: boolean;
  carouselSettings: CarouselSettings;
  donorSettings: DonorDisplaySettings;
  updatedAt: string;
  publishedAt: string | null;
}

export interface ViewerSectionConfig {
  id: string;
  stage: ConfigStage;
  sectionKey: SectionKey;
  titleMl: string;
  titleEn: string;
  subtitleMl: string;
  subtitleEn: string;
  descriptionMl: string;
  descriptionEn: string;
  isActive: boolean;
  isVisible: boolean;
  sortOrder: number;
  backgroundColor: string;
  textColor: string;
  fontSize: FontSizeMode;
  headingAlignment: AlignmentMode;
  verticalAlign?: VerticalAlignmentMode;
  verticalPadding?: VerticalPaddingMode;
  cardStyle: CardStyleMode;
  displayStyle: string;
  numberFormat: 'inherit' | NumberFormatMode;
  progressBarStyle: 'inherit' | ProgressBarStyle;
  showFinancialAmounts: boolean;
  showContributorNames: boolean;
  showEstimatedBudgets: boolean;
  updatedAt: string;
}

export interface BannerSettings {
  stage: ConfigStage;
  isActive: boolean;
  imageUrl: string;
  storagePath: string;
  headingMl: string;
  headingEn: string;
  subtitleMl: string;
  subtitleEn: string;
  descriptionMl: string;
  descriptionEn: string;
  heightPx: number;
  displayStyle: BannerDisplayStyle;
  textAlignment: AlignmentMode;
  verticalAlignment?: VerticalAlignmentMode;
  textColor: string;
  brightness: number; // 20 - 150
  overlayOpacity: number; // 0 - 90
  imageFit: ImageFitMode;
  imagePosition: ImagePositionMode;
  scheduleEnabled: boolean;
  scheduleStart: string;
  scheduleEnd: string;
  updatedAt: string;
}

export interface ViewerTranslation {
  id: string;
  stage: ConfigStage;
  translationKey: string;
  textMl: string;
  textEn: string;
  category: string;
  updatedAt: string;
}

export interface ViewerBundle {
  settings: ViewerSettings;
  sections: ViewerSectionConfig[];
  banner: BannerSettings;
  translations: Record<string, ViewerTranslation>;
}

export interface AdminUserRecord {
  id: string;
  email: string;
  fullName: string;
  role: 'super_admin' | 'admin' | 'editor';
  isActive: boolean;
  createdAt: string;
}

export interface SecurityAuditLog {
  id: string;
  actorEmail: string;
  action: string;
  details: string;
  createdAt: string;
}

export interface AppDatabaseState {
  projectInfo: ProjectInfo;
  categories: MaterialCategory[];
  contributors: Contributor[];
  draft: ViewerBundle;
  published: ViewerBundle;
  admins: AdminUserRecord[];
  auditLogs: SecurityAuditLog[];
  hasUnpublishedChanges: boolean;
  adminPasscodeHash?: string; // local fallback mode only
}
