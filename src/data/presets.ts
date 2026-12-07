import type {
  ChecklistCategory,
  ChecklistItem,
  CurrencyCode,
  HairTone,
  OutfitStyle,
  SceneTheme,
  VendorCategory,
  WeddingProfile,
} from '../types/wedding';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  label: string;
  decimals: number;
  presets: number[];
  defaultBudget: number;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  MYR: {
    code: 'MYR',
    symbol: 'RM',
    label: 'Malaysian Ringgit (RM)',
    decimals: 2,
    presets: [25000, 50000, 80000, 120000],
    defaultBudget: 50000,
  },
  IDR: {
    code: 'IDR',
    symbol: 'Rp',
    label: 'Indonesian Rupiah (Rp)',
    decimals: 0,
    presets: [50000000, 100000000, 200000000, 350000000],
    defaultBudget: 150000000,
  },
  USD: {
    code: 'USD',
    symbol: '$',
    label: 'US Dollar ($)',
    decimals: 2,
    presets: [15000, 30000, 50000, 75000],
    defaultBudget: 30000,
  },
  SGD: {
    code: 'SGD',
    symbol: 'S$',
    label: 'Singapore Dollar (S$)',
    decimals: 2,
    presets: [25000, 45000, 65000, 100000],
    defaultBudget: 45000,
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    label: 'Euro (€)',
    decimals: 2,
    presets: [15000, 25000, 40000, 60000],
    defaultBudget: 25000,
  },
  GBP: {
    code: 'GBP',
    symbol: '£',
    label: 'British Pound (£)',
    decimals: 2,
    presets: [15000, 25000, 35000, 55000],
    defaultBudget: 25000,
  },
  JPY: {
    code: 'JPY',
    symbol: '¥',
    label: 'Japanese Yen (¥)',
    decimals: 0,
    presets: [1500000, 3000000, 4500000, 6000000],
    defaultBudget: 3000000,
  },
};

export interface SceneMeta {
  id: SceneTheme;
  name: string;
  caption: string;
  previewSwatches: [string, string, string, string];
}

export const SCENE_THEMES: SceneMeta[] = [
  {
    id: 'sunset-beach',
    name: 'Sunset Shore',
    caption: 'Plum dusk & coral waves',
    previewSwatches: ['#3F182A', '#7A304A', '#D67B6C', '#E4B89B'],
  },
  {
    id: 'starlight-garden',
    name: 'Starlight Garden',
    caption: 'Indigo twilight & lanterns',
    previewSwatches: ['#1F223D', '#3E436E', '#7D7EA8', '#526B58'],
  },
  {
    id: 'sakura-dusk',
    name: 'Sakura Dusk',
    caption: 'Berry twilight & falling petals',
    previewSwatches: ['#482138', '#8B4563', '#E8A5B2', '#DEC6BC'],
  },
  {
    id: 'ivory-terrace',
    name: 'Ivory Terrace',
    caption: 'Warm terracotta & golden arch',
    previewSwatches: ['#502B31', '#8C4E4A', '#DCA075', '#EFE0CF'],
  },
];

export const HAIR_TONES: { id: HairTone; label: string; hex: string }[] = [
  { id: 'ebony', label: 'Ebony', hex: '#231D22' },
  { id: 'espresso', label: 'Espresso', hex: '#4B3228' },
  { id: 'chestnut', label: 'Chestnut', hex: '#8A5638' },
  { id: 'honey', label: 'Honey', hex: '#CCA05B' },
  { id: 'silver', label: 'Silver', hex: '#B9B5BE' },
];

export const OUTFIT_STYLES: { id: OutfitStyle; label: string; swatch: string }[] = [
  { id: 'slate-suit', label: 'Slate Suit', swatch: '#4B5568' },
  { id: 'navy-suit', label: 'Navy Suit', swatch: '#293757' },
  { id: 'ivory-tux', label: 'Ivory Tux', swatch: '#EAE3D8' },
  { id: 'pearl-gown', label: 'Pearl Gown', swatch: '#FAF7F2' },
  { id: 'blush-gown', label: 'Blush Gown', swatch: '#F1D4DA' },
  { id: 'champagne-gown', label: 'Champagne', swatch: '#EBD9B7' },
];

export const CHECKLIST_CATEGORY_LABELS: Record<ChecklistCategory, string> = {
  venue: 'Venue',
  photography: 'Photo & Video',
  attire: 'Attire & Beauty',
  catering: 'Catering',
  guests: 'Guests & Invites',
  ceremony: 'Ceremony',
  other: 'Other',
};

export const VENDOR_CATEGORY_LABELS: Record<VendorCategory, string> = {
  venue: 'Venue',
  photography: 'Photography',
  catering: 'Catering',
  attire: 'Attire',
  florist: 'Florist & Decor',
  music: 'Music & MC',
  makeup: 'Hair & Makeup',
  planner: 'Planner',
  other: 'Other',
};

export interface StarterPack {
  id: string;
  label: string;
  description: string;
  items: Array<{
    title: string;
    category: ChecklistCategory;
    monthsBefore: number;
    priority: 'low' | 'medium' | 'high';
  }>;
}

export const STARTER_PACKS: StarterPack[] = [
  {
    id: 'essentials',
    label: 'Core Foundations',
    description: 'Venue shortlist, guest count, and wedding timeline',
    items: [
      { title: 'Finalize guest list estimate', category: 'guests', monthsBefore: 10, priority: 'high' },
      { title: 'Shortlist & visit ceremony venues', category: 'venue', monthsBefore: 9, priority: 'high' },
      { title: 'Lock in wedding venue deposit', category: 'venue', monthsBefore: 8, priority: 'high' },
      { title: 'Confirm marriage registration requirements', category: 'ceremony', monthsBefore: 6, priority: 'medium' },
    ],
  },
  {
    id: 'visuals',
    label: 'Photo, Attire & Styling',
    description: 'Photographer, outfits, fittings, and makeup trial',
    items: [
      { title: 'Book photographer & videographer', category: 'photography', monthsBefore: 7, priority: 'high' },
      { title: 'Choose wedding outfits & tailoring', category: 'attire', monthsBefore: 5, priority: 'medium' },
      { title: 'Schedule hair & makeup trial', category: 'attire', monthsBefore: 3, priority: 'low' },
      { title: 'Final attire fitting & accessories check', category: 'attire', monthsBefore: 1, priority: 'medium' },
    ],
  },
  {
    id: 'hospitality',
    label: 'Catering, Decor & Invites',
    description: 'Menu tasting, floral palette, and invitations',
    items: [
      { title: 'Book catering & schedule menu tasting', category: 'catering', monthsBefore: 5, priority: 'high' },
      { title: 'Approve floral & table decor moodboard', category: 'venue', monthsBefore: 4, priority: 'medium' },
      { title: 'Send save-the-dates & digital invites', category: 'guests', monthsBefore: 4, priority: 'medium' },
      { title: 'Confirm final RSVP headcount & seating', category: 'guests', monthsBefore: 1, priority: 'high' },
    ],
  },
  {
    id: 'final-week',
    label: 'Ceremony & Final Countdown',
    description: 'Vows, music playlist, and vendor run-sheet',
    items: [
      { title: 'Curate ceremony & reception music playlist', category: 'ceremony', monthsBefore: 2, priority: 'low' },
      { title: 'Share D-Day run sheet with all vendors', category: 'ceremony', monthsBefore: 1, priority: 'high' },
    ],
  },
];

export function computeDueDateBefore(weddingDate: string, monthsBefore: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(weddingDate);
  if (!match) return '';
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const target = new Date(year, month - monthsBefore, day);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // If computed date is already far in the past, place it 14 days from today unless wedding is sooner
  const wedding = new Date(year, month, day);
  let chosen = target;
  if (target < today) {
    const soon = new Date(today);
    soon.setDate(soon.getDate() + 14);
    chosen = soon < wedding ? soon : wedding;
  }

  const y = chosen.getFullYear();
  const m = String(chosen.getMonth() + 1).padStart(2, '0');
  const d = String(chosen.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function buildStarterChecklist(
  weddingDate: string,
  selectedPackIds: string[]
): ChecklistItem[] {
  const items: ChecklistItem[] = [];
  let seq = 1;
  for (const pack of STARTER_PACKS) {
    if (!selectedPackIds.includes(pack.id)) continue;
    for (const template of pack.items) {
      items.push({
        id: `task-seed-${seq++}`,
        title: template.title,
        category: template.category,
        dueDate: computeDueDateBefore(weddingDate, template.monthsBefore),
        done: false,
        priority: template.priority,
      });
    }
  }
  return items;
}

export function getDefaultProfile(): WeddingProfile {
  const future = new Date();
  future.setFullYear(future.getFullYear() + 1);
  future.setMonth(future.getMonth() + 2);
  const y = future.getFullYear();
  const m = String(future.getMonth() + 1).padStart(2, '0');
  const d = String(future.getDate()).padStart(2, '0');

  return {
    partner1Name: '',
    partner2Name: '',
    weddingDate: `${y}-${m}-${d}`,
    weddingTime: '12:30',
    location: '',
    venueName: '',
    currency: 'MYR',
    totalBudget: 50000,
    sceneTheme: 'sunset-beach',
    appearance: {
      partner1Hair: 'ebony',
      partner1Outfit: 'slate-suit',
      partner2Hair: 'chestnut',
      partner2Outfit: 'pearl-gown',
    },
  };
}
