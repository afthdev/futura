export type CurrencyCode = 'MYR' | 'IDR' | 'USD' | 'SGD' | 'EUR' | 'GBP' | 'JPY';

export type SceneTheme =
  | 'sunset-beach'
  | 'starlight-garden'
  | 'sakura-dusk'
  | 'ivory-terrace';

export type HairTone = 'espresso' | 'chestnut' | 'ebony' | 'honey' | 'silver';
export type OutfitStyle =
  | 'slate-suit'
  | 'ivory-tux'
  | 'navy-suit'
  | 'pearl-gown'
  | 'blush-gown'
  | 'champagne-gown';

export interface CoupleAppearance {
  partner1Hair: HairTone;
  partner1Outfit: OutfitStyle;
  partner2Hair: HairTone;
  partner2Outfit: OutfitStyle;
}

export interface WeddingProfile {
  partner1Name: string;
  partner2Name: string;
  weddingDate: string; // YYYY-MM-DD
  weddingTime: string; // HH:mm
  location: string;
  venueName: string;
  currency: CurrencyCode;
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
  | 'other';

export type PriorityLevel = 'low' | 'medium' | 'high';

export interface ChecklistItem {
  id: string;
  title: string;
  category: ChecklistCategory;
  dueDate: string; // YYYY-MM-DD or ''
  done: boolean;
  priority: PriorityLevel;
  notes?: string;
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

export interface VendorItem {
  id: string;
  name: string;
  category: VendorCategory;
  status: VendorStatus;
  quoteAmount: number;
  paidAmount: number;
  contact?: string;
  notes?: string;
  updatedAt: string;
}

export type ExpenseStatus = 'paid' | 'deposit' | 'planned';

export interface BudgetExpense {
  id: string;
  title: string;
  category: VendorCategory;
  amount: number;
  status: ExpenseStatus;
  date: string; // YYYY-MM-DD
  vendorName?: string;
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
}

export type AppTab = 'home' | 'checklist' | 'calendar' | 'budget' | 'vendors';

export interface AttentionItem {
  id: string;
  kind: 'vendor-awaiting' | 'task-overdue' | 'task-soon' | 'budget-alert';
  title: string;
  subtitle: string;
  targetTab: AppTab;
  targetId?: string;
  urgent?: boolean;
}
