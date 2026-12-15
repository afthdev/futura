export type CurrencyCode = 'MYR' | 'IDR' | 'USD' | 'SGD' | 'EUR' | 'GBP' | 'JPY';
export type LanguageCode = 'en' | 'id';

export type SceneTheme =
  | 'sunset-beach'
  | 'starlight-garden'
  | 'sakura-dusk'
  | 'ivory-terrace'
  | 'midnight-ballroom'
  | 'emerald-forest'
  | 'autumn-vineyard'
  | 'coastal-cliff'
  | 'masjid-seroja'
  | 'bali-cliff'
  | 'kyoto-lantern'
  | 'alpine-meadow';

export type SceneLighting = 'auto' | 'morning' | 'sunset' | 'starry';

export type HairTone =
  | 'espresso'
  | 'chestnut'
  | 'ebony'
  | 'honey'
  | 'silver'
  | 'auburn'
  | 'platinum'
  | 'rose-gold'
  | 'midnight';

export type HairStyle =
  | 'textured'
  | 'side-part'
  | 'curly'
  | 'slick'
  | 'long-flow'
  | 'updo'
  | 'bob'
  | 'hijab';

export type PixelAccessory =
  | 'none'
  | 'tiara'
  | 'veil'
  | 'flower-crown'
  | 'glasses'
  | 'bowtie-rose'
  | 'peci'
  | 'blangkon';

export type SkinTone = 'fair' | 'warm' | 'golden' | 'tan' | 'deep';

export type PixelCompanion =
  | 'none'
  | 'cat'
  | 'dog'
  | 'cow'
  | 'goat'
  | 'eagle'
  | 'rabbit';

export type OutfitStyle =
  | 'slate-suit'
  | 'ivory-tux'
  | 'navy-suit'
  | 'emerald-suit'
  | 'burgundy-suit'
  | 'java-beskap'
  | 'pearl-gown'
  | 'blush-gown'
  | 'champagne-gown'
  | 'sage-gown'
  | 'lavender-gown'
  | 'ivory-kebaya';

export interface CoupleAppearance {
  partner1Hair: HairTone;
  partner1HairStyle?: HairStyle;
  partner1Outfit: OutfitStyle;
  partner1Accessory?: PixelAccessory;
  partner2Hair: HairTone;
  partner2HairStyle?: HairStyle;
  partner2Outfit: OutfitStyle;
  partner2Accessory?: PixelAccessory;
  partner1Skin?: SkinTone;
  partner2Skin?: SkinTone;
  companion?: PixelCompanion;
  lighting?: SceneLighting;
}

export interface WeddingProfile {
  partner1Name: string;
  partner2Name: string;
  weddingDate: string; // YYYY-MM-DD
  weddingTime: string; // HH:mm
  location: string;
  venueName: string;
  currency: CurrencyCode;
  language?: LanguageCode;
  totalBudget: number;
  sceneTheme: SceneTheme;
  appearance: CoupleAppearance;
  avatarDataUrl?: string;
}

export type ChecklistCategory =
  | 'venue'
  | 'photography'
  | 'attire'
  | 'catering'
  | 'guests'
  | 'ceremony'
  | 'documents'
  | 'other';

export type TimelinePhase =
  | '12m+'
  | '6-12m'
  | '3-6m'
  | '1-3m'
  | '1-2w'
  | '1w'
  | '1d';

export type TaskAssignee = 'both' | 'bride' | 'groom';

export type PriorityLevel = 'low' | 'medium' | 'high';

export interface ChecklistSubItem {
  id: string;
  title: string;
  done: boolean;
  notes?: string;
}

export interface ChecklistItem {
  id: string;
  title: string;
  category: ChecklistCategory;
  dueDate: string; // YYYY-MM-DD or ''
  done: boolean;
  priority: PriorityLevel;
  phase?: TimelinePhase;
  pic?: TaskAssignee;
  notes?: string;
  subtasks?: ChecklistSubItem[];
}

export type VendorStatus = 'shortlisted' | 'awaiting' | 'booked' | 'paid';

export type VendorCategory =
  | 'photography'
  | 'venue'
  | 'catering'
  | 'attire'
  | 'florist'
  | 'music'
  | 'makeup'
  | 'planner'
  | 'other';

export interface VendorDirectoryEntry {
  id: string;
  name: string;
  category: VendorCategory;
  region: string;
  services?: string;
  contact?: string;
  instagram?: string;
  website?: string;
  address?: string;
}

export interface VendorItem {
  id: string;
  name: string;
  category: VendorCategory;
  status: VendorStatus;
  quoteAmount: number;
  paidAmount: number;
  contact?: string;
  email?: string;
  website?: string;
  instagram?: string;
  tiktok?: string;
  capacityPax?: number;
  selected?: boolean;
  inclusions?: string[];
  prosNotes?: string;
  notes?: string;
  updatedAt: string;
}

export type ExpenseStatus = 'paid' | 'deposit' | 'planned';

export type BudgetSection = 'paperworks' | 'seserahan' | 'vendors' | 'others';

export interface BudgetExpense {
  id: string;
  title: string;
  category: VendorCategory;
  section?: BudgetSection;
  amount: number;
  remainingAmount?: number;
  status: ExpenseStatus;
  date: string; // YYYY-MM-DD
  vendorName?: string;
  link?: string;
}

export interface SavingEntry {
  id: string;
  date: string; // YYYY-MM-DD
  contributor: string;
  amount: number;
  kind: 'deposit' | 'withdraw';
  notes?: string;
}

export interface FundContributor {
  id: string;
  name: string;
  amount: number;
}

export type GuestRsvpStatus = 'pending' | 'attending' | 'declined';
export type ChatTemplateType = 'friends' | 'family' | 'others';

export interface GuestItem {
  id: string;
  name: string;
  inviteName: string;
  tag: string;
  phone?: string;
  address?: string;
  saveTheDateSent: boolean;
  inviteSent: boolean;
  rsvp: GuestRsvpStatus;
  accommodations?: string;
  giftSent?: boolean;
  templateType: ChatTemplateType;
}

export interface ChatTemplateConfig {
  masterInviteUrl: string;
  templates: Record<ChatTemplateType, string>;
}

export interface HoneymoonItineraryItem {
  id: string;
  date: string;
  time: string;
  category: string;
  location: string;
  details: string;
  estimatedCost: number;
  actualCost: number;
  status: ExpenseStatus;
}

export interface HoneymoonAccommodation {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  website?: string;
  priceTotal: number;
  bookingDate: string;
  duration: string;
  status: 'shortlisted' | 'booked' | 'paid';
  bookingRef?: string;
  notes?: string;
}

export interface HoneymoonPlan {
  startDate: string;
  endDate: string;
  budgetPlan: number;
  items: HoneymoonItineraryItem[];
  accommodations: HoneymoonAccommodation[];
}

export type MoodboardCategory =
  | 'venue'
  | 'attire'
  | 'decor'
  | 'makeup'
  | 'photo'
  | 'other';

export interface MoodboardItem {
  id: string;
  title: string;
  category: MoodboardCategory;
  notes?: string;
  imageDataUrl?: string;
}

export type CalendarEventCategory =
  | 'ceremony'
  | 'meeting'
  | 'fitting'
  | 'payment'
  | 'milestone';

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  location?: string;
  category: CalendarEventCategory;
  isWeddingDay?: boolean;
  notes?: string;
}

export interface WeddingPlanState {
  version: 1;
  onboarded: boolean;
  profile: WeddingProfile;
  checklist: ChecklistItem[];
  vendors: VendorItem[];
  expenses: BudgetExpense[];
  events: CalendarEvent[];
  savingTarget?: number;
  savingStartingBalance?: number;
  savings?: SavingEntry[];
  fundContributors?: FundContributor[];
  guests?: GuestItem[];
  chatConfig?: ChatTemplateConfig;
  honeymoon?: HoneymoonPlan;
  moodboard?: MoodboardItem[];
  vendorDirectory?: VendorDirectoryEntry[];
}

export type AppTab =
  | 'home'
  | 'checklist'
  | 'calendar'
  | 'budget'
  | 'vendors'
  | 'guests'
  | 'honeymoon'
  | 'moodboard';

export interface AttentionItem {
  id: string;
  kind: 'vendor-awaiting' | 'task-overdue' | 'task-soon' | 'budget-alert';
  title: string;
  subtitle: string;
  targetTab: AppTab;
  targetId?: string;
  urgent?: boolean;
}
