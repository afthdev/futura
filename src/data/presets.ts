import type {
  BudgetSection,
  ChatTemplateConfig,
  ChecklistCategory,
  ChecklistItem,
  CurrencyCode,
  HairStyle,
  HairTone,
  HoneymoonPlan,
  MoodboardCategory,
  OutfitStyle,
  PixelAccessory,
  PixelCompanion,
  SceneLighting,
  SceneTheme,
  SkinTone,
  TaskAssignee,
  TimelinePhase,
  VendorCategory,
  WeddingProfile,
} from '../types/wedding';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  label: string;
  locale: string;
  thousandsSep: string;
  decimalSep: string;
  decimals: number;
  presets: Array<{ value: number; shortLabel: string }>;
  defaultBudget: number;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  IDR: {
    code: 'IDR',
    symbol: 'Rp',
    label: 'Indonesian Rupiah (Rp)',
    locale: 'id-ID',
    thousandsSep: '.',
    decimalSep: ',',
    decimals: 0,
    presets: [
      { value: 50_000_000, shortLabel: 'Rp 50 jt' },
      { value: 100_000_000, shortLabel: 'Rp 100 jt' },
      { value: 150_000_000, shortLabel: 'Rp 150 jt' },
      { value: 250_000_000, shortLabel: 'Rp 250 jt' },
    ],
    defaultBudget: 150_000_000,
  },
  MYR: {
    code: 'MYR',
    symbol: 'RM',
    label: 'Malaysian Ringgit (RM)',
    locale: 'en-US',
    thousandsSep: ',',
    decimalSep: '.',
    decimals: 2,
    presets: [
      { value: 25_000, shortLabel: 'RM 25k' },
      { value: 50_000, shortLabel: 'RM 50k' },
      { value: 80_000, shortLabel: 'RM 80k' },
      { value: 120_000, shortLabel: 'RM 120k' },
    ],
    defaultBudget: 50_000,
  },
  SGD: {
    code: 'SGD',
    symbol: 'S$',
    label: 'Singapore Dollar (S$)',
    locale: 'en-US',
    thousandsSep: ',',
    decimalSep: '.',
    decimals: 2,
    presets: [
      { value: 25_000, shortLabel: 'S$25k' },
      { value: 45_000, shortLabel: 'S$45k' },
      { value: 65_000, shortLabel: 'S$65k' },
      { value: 100_000, shortLabel: 'S$100k' },
    ],
    defaultBudget: 45_000,
  },
  USD: {
    code: 'USD',
    symbol: '$',
    label: 'US Dollar ($)',
    locale: 'en-US',
    thousandsSep: ',',
    decimalSep: '.',
    decimals: 2,
    presets: [
      { value: 15_000, shortLabel: '$15k' },
      { value: 30_000, shortLabel: '$30k' },
      { value: 50_000, shortLabel: '$50k' },
      { value: 75_000, shortLabel: '$75k' },
    ],
    defaultBudget: 30_000,
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    label: 'Euro (€)',
    locale: 'en-US',
    thousandsSep: ',',
    decimalSep: '.',
    decimals: 2,
    presets: [
      { value: 15_000, shortLabel: '€15k' },
      { value: 25_000, shortLabel: '€25k' },
      { value: 40_000, shortLabel: '€40k' },
      { value: 60_000, shortLabel: '€60k' },
    ],
    defaultBudget: 25_000,
  },
  GBP: {
    code: 'GBP',
    symbol: '£',
    label: 'British Pound (£)',
    locale: 'en-US',
    thousandsSep: ',',
    decimalSep: '.',
    decimals: 2,
    presets: [
      { value: 15_000, shortLabel: '£15k' },
      { value: 25_000, shortLabel: '£25k' },
      { value: 35_000, shortLabel: '£35k' },
      { value: 55_000, shortLabel: '£55k' },
    ],
    defaultBudget: 25_000,
  },
  JPY: {
    code: 'JPY',
    symbol: '¥',
    label: 'Japanese Yen (¥)',
    locale: 'en-US',
    thousandsSep: ',',
    decimalSep: '.',
    decimals: 0,
    presets: [
      { value: 1_500_000, shortLabel: '¥1.5M' },
      { value: 3_000_000, shortLabel: '¥3M' },
      { value: 4_500_000, shortLabel: '¥4.5M' },
      { value: 6_000_000, shortLabel: '¥6M' },
    ],
    defaultBudget: 3_000_000,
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
    caption: 'Berry twilight & petals',
    previewSwatches: ['#482138', '#8B4563', '#E8A5B2', '#DEC6BC'],
  },
  {
    id: 'ivory-terrace',
    name: 'Ivory Terrace',
    caption: 'Terracotta & golden arch',
    previewSwatches: ['#502B31', '#8C4E4A', '#DCA075', '#EFE0CF'],
  },
  {
    id: 'midnight-ballroom',
    name: 'Midnight Ballroom',
    caption: 'Obsidian hall & chandeliers',
    previewSwatches: ['#181629', '#2E2A4A', '#D9B670', '#F5E7C4'],
  },
  {
    id: 'emerald-forest',
    name: 'Emerald Forest',
    caption: 'Misty pines & fireflies',
    previewSwatches: ['#162C25', '#274B3E', '#4F7A5E', '#D8C7A8'],
  },
  {
    id: 'autumn-vineyard',
    name: 'Autumn Vineyard',
    caption: 'Amber hills & golden leaves',
    previewSwatches: ['#47211B', '#873D2A', '#D97B3F', '#E8C59B'],
  },
  {
    id: 'coastal-cliff',
    name: 'Coastal Cliff',
    caption: 'Azure horizon & white stone',
    previewSwatches: ['#1D3A5C', '#3A6B94', '#86B8D6', '#F3ECE2'],
  },
  {
    id: 'masjid-seroja',
    name: 'Seroja Courtyard',
    caption: 'Golden dome & marble arches',
    previewSwatches: ['#173A3A', '#2A635D', '#DFB66A', '#F3EDE2'],
  },
  {
    id: 'bali-cliff',
    name: 'Bali Ocean Gate',
    caption: 'Tropical palms & warm sea',
    previewSwatches: ['#352445', '#8C434F', '#E69A64', '#4B7D8C'],
  },
  {
    id: 'kyoto-lantern',
    name: 'Lantern Bridge',
    caption: 'Crimson bridge & river glow',
    previewSwatches: ['#201B36', '#46335A', '#C84B47', '#F6D18B'],
  },
  {
    id: 'alpine-meadow',
    name: 'Alpine Meadow',
    caption: 'Snowy peaks & wildflowers',
    previewSwatches: ['#243E5C', '#5680A8', '#789E74', '#EFF4F8'],
  },
];

export const SCENE_LIGHTING_MODES: { id: SceneLighting; label: string }[] = [
  { id: 'auto', label: 'Auto (Clock)' },
  { id: 'morning', label: 'Morning' },
  { id: 'sunset', label: 'Golden Dusk' },
  { id: 'starry', label: 'Starry Night' },
];

export const HAIR_STYLES: { id: HairStyle; label: string }[] = [
  { id: 'textured', label: 'Textured Fringe' },
  { id: 'side-part', label: 'Classic Part' },
  { id: 'curly', label: 'Soft Curly' },
  { id: 'slick', label: 'Swept Back' },
  { id: 'long-flow', label: 'Long Flowing' },
  { id: 'updo', label: 'Bridal Bun' },
  { id: 'bob', label: 'Wavy Bob' },
  { id: 'hijab', label: 'Bridal Hijab' },
];

export const PIXEL_ACCESSORIES: { id: PixelAccessory; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'tiara', label: 'Pearl Tiara' },
  { id: 'veil', label: 'Bridal Veil' },
  { id: 'flower-crown', label: 'Flower Crown' },
  { id: 'glasses', label: 'Glasses' },
  { id: 'bowtie-rose', label: 'Boutonniere' },
  { id: 'peci', label: 'Peci / Songkok' },
  { id: 'blangkon', label: 'Blangkon' },
];

export const HAIR_TONES: { id: HairTone; label: string; hex: string }[] = [
  { id: 'ebony', label: 'Ebony', hex: '#231D22' },
  { id: 'espresso', label: 'Espresso', hex: '#4B3228' },
  { id: 'chestnut', label: 'Chestnut', hex: '#8A5638' },
  { id: 'auburn', label: 'Auburn', hex: '#8F3A2B' },
  { id: 'honey', label: 'Honey', hex: '#CCA05B' },
  { id: 'platinum', label: 'Platinum', hex: '#EFEAE0' },
  { id: 'silver', label: 'Silver', hex: '#B9B5BE' },
  { id: 'rose-gold', label: 'Rose Gold', hex: '#D9939B' },
  { id: 'midnight', label: 'Midnight', hex: '#1F2942' },
];

export const SKIN_TONES: { id: SkinTone; label: string; hex: string }[] = [
  { id: 'fair', label: 'Fair', hex: '#F9DEC9' },
  { id: 'warm', label: 'Warm', hex: '#F2C7A6' },
  { id: 'golden', label: 'Golden', hex: '#DFA77E' },
  { id: 'tan', label: 'Tan', hex: '#BE845E' },
  { id: 'deep', label: 'Deep', hex: '#8B5A3C' },
];

export const PIXEL_COMPANIONS: { id: PixelCompanion; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'cat', label: 'Siamese Cat' },
  { id: 'dog', label: 'Golden Retriever' },
  { id: 'cow', label: 'Cow' },
  { id: 'goat', label: 'Goat' },
  { id: 'eagle', label: 'Eagle' },
  { id: 'rabbit', label: 'Rabbit' },
];

export const OUTFIT_STYLES: { id: OutfitStyle; label: string; swatch: string }[] = [
  { id: 'slate-suit', label: 'Slate Suit', swatch: '#4B5568' },
  { id: 'navy-suit', label: 'Navy Suit', swatch: '#293757' },
  { id: 'ivory-tux', label: 'Ivory Tux', swatch: '#EAE3D8' },
  { id: 'emerald-suit', label: 'Emerald Suit', swatch: '#264E40' },
  { id: 'burgundy-suit', label: 'Burgundy Tux', swatch: '#5E2034' },
  { id: 'java-beskap', label: 'Javanese Beskap', swatch: '#2B2229' },
  { id: 'pearl-gown', label: 'Pearl Gown', swatch: '#FAF7F2' },
  { id: 'blush-gown', label: 'Blush Gown', swatch: '#F1D4DA' },
  { id: 'champagne-gown', label: 'Champagne Gown', swatch: '#EBD9B7' },
  { id: 'sage-gown', label: 'Sage Gown', swatch: '#C9DBC7' },
  { id: 'lavender-gown', label: 'Lavender Gown', swatch: '#DDD2EE' },
  { id: 'ivory-kebaya', label: 'Ivory Kebaya', swatch: '#F7EFE2' },
];

export const CHECKLIST_CATEGORY_LABELS: Record<ChecklistCategory, string> = {
  venue: 'Venue',
  photography: 'Photo & Video',
  attire: 'Attire & Beauty',
  catering: 'Catering',
  guests: 'Guests & Invites',
  ceremony: 'Ceremony',
  documents: 'Documents',
  other: 'Other',
};

export interface DocumentPackPreset {
  id: string;
  title: string;
  phase: TimelinePhase;
  notes: string;
  items: string[];
}

export const DOCUMENT_PACK_PRESETS: DocumentPackPreset[] = [
  {
    id: 'kua-civil',
    title: 'Marriage Registration & Legal Docs',
    phase: '1-3m',
    notes: 'Complete all required identity & civil/KUA registration paperwork.',
    items: [
      'Photocopy of KTP (Bride & Groom)',
      'Photocopy of Family Card (KK)',
      'Birth Certificate (Akta Kelahiran)',
      'Letter of Introduction (Surat Pengantar RT/RW)',
      'Forms N1, N2 & N4 from Kelurahan',
      'Passport Photos (2x3 & 4x6)',
      'Pre-marital Health / Vaccination Certificate',
    ],
  },
  {
    id: 'vendor-contracts',
    title: 'Signed Vendor Contracts & Receipts',
    phase: '3-6m',
    notes: 'Keep final signed agreements and deposit invoices organized.',
    items: [
      'Venue booking agreement & floor plan',
      'Catering menu & headcount confirmation',
      'Photo & video deliverables contract',
      'Wedding organizer rundown sign-off',
    ],
  },
];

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

export const TIMELINE_PHASES: Array<{ id: TimelinePhase; label: string }> = [
  { id: '12m+', label: '12+ Months Before' },
  { id: '6-12m', label: '6–12 Months Before' },
  { id: '3-6m', label: '3–6 Months Before' },
  { id: '1-3m', label: '1–3 Months Before' },
  { id: '1-2w', label: '1–2 Weeks Before' },
  { id: '1w', label: '1 Week Before' },
  { id: '1d', label: '1 Day Before' },
];

export const TIMELINE_PHASE_LABELS: Record<TimelinePhase, string> = {
  '12m+': '12+ Months',
  '6-12m': '6–12 Months',
  '3-6m': '3–6 Months',
  '1-3m': '1–3 Months',
  '1-2w': '1–2 Weeks',
  '1w': '1 Week',
  '1d': '1 Day Before',
};

export const TASK_PIC_LABELS: Record<TaskAssignee, string> = {
  both: 'Both',
  bride: 'Bride',
  groom: 'Groom',
};

export const BUDGET_SECTION_LABELS: Record<BudgetSection, string> = {
  paperworks: 'Paperworks',
  seserahan: 'Seserahan',
  vendors: 'Vendors',
  others: 'Others',
};

export const BUDGET_SECTION_STARTERS: Record<
  BudgetSection,
  Array<{ title: string; category: VendorCategory; amount: number }>
> = {
  paperworks: [
    { title: 'Surat pengantar nikah & KUA admin', category: 'other', amount: 600_000 },
    { title: 'Document copies (KTP, KK, photo)', category: 'other', amount: 150_000 },
  ],
  seserahan: [
    { title: 'Gold / Mahar', category: 'other', amount: 15_000_000 },
    { title: 'Skincare & makeup set', category: 'makeup', amount: 1_500_000 },
    { title: 'Attire & footwear seserahan', category: 'attire', amount: 2_500_000 },
  ],
  vendors: [
    { title: 'Venue booking deposit', category: 'venue', amount: 20_000_000 },
    { title: 'Catering package deposit', category: 'catering', amount: 25_000_000 },
  ],
  others: [
    { title: 'Souvenir & thank-you cards', category: 'other', amount: 3_000_000 },
    { title: 'Family uniform & transport', category: 'other', amount: 4_000_000 },
  ],
};

export const WO_SERVICE_OPTIONS = [
  'Consultation Session',
  'Budgeting',
  'Staff Crew',
  'Venue',
  'Decoration',
  'Catering',
  'MUA',
  'Hairstylist',
  'Wedding Attire',
  'Photo & Video',
  'MC',
  'Entertainment',
];

export const CATERING_MENU_OPTIONS = [
  'Appetizer',
  'Main Course',
  'Soup & Salad',
  'Dessert',
  'Drinks',
];

export const COMPARE_CATEGORY_TABS: Array<{ id: VendorCategory; label: string }> = [
  { id: 'planner', label: 'WO' },
  { id: 'venue', label: 'Venue' },
  { id: 'catering', label: 'Catering' },
  { id: 'makeup', label: 'MUA' },
  { id: 'attire', label: 'Attire' },
  { id: 'photography', label: 'Photo & Video' },
];

export const GUEST_TAGS = [
  'Bride Family',
  'Bride Friend',
  'Bride Work Colleague',
  'Groom Family',
  'Groom Friend',
  'Groom Work Colleague',
  'Couple Friend',
  'Groomsman',
  'Bridesmaid',
  'Other',
];

export const MOODBOARD_CATEGORY_LABELS: Record<MoodboardCategory, string> = {
  venue: 'Venue',
  attire: 'Attire',
  decor: 'Decor & Florals',
  makeup: 'Hair & Makeup',
  photo: 'Photo Style',
  other: 'Inspiration',
};

export function getDefaultChatConfig(): ChatTemplateConfig {
  return {
    masterInviteUrl: '',
    templates: {
      friends:
        'Halo {{Name for the Invitation}}! Dengan penuh kebahagiaan, kami mengundangmu ke hari spesial kami. Detail undangan: {{Invitation Link}}',
      family:
        'Assalamualaikum / Salam hangat {{Name for the Invitation}}, mohon doa restu dan kehadirannya di hari pernikahan kami: {{Invitation Link}}',
      others:
        'Kepada Yth. {{Name for the Invitation}}, kami mengundang Bapak/Ibu/Saudara/i ke acara pernikahan kami. Info lengkap: {{Invitation Link}}',
    },
  };
}

export function getDefaultHoneymoonPlan(): HoneymoonPlan {
  return {
    startDate: '',
    endDate: '',
    budgetPlan: 10_000_000,
    items: [],
    accommodations: [],
  };
}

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
    description: 'Guest list, venue visit, deposit, and registration',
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
    description: 'Photographer, wedding attire, fittings, and makeup trial',
    items: [
      { title: 'Book photographer & videographer', category: 'photography', monthsBefore: 7, priority: 'high' },
      { title: 'Choose wedding outfits & tailoring', category: 'attire', monthsBefore: 5, priority: 'medium' },
      { title: 'Schedule hair & makeup trial', category: 'attire', monthsBefore: 3, priority: 'low' },
      { title: 'Final attire fitting & rings check', category: 'attire', monthsBefore: 1, priority: 'medium' },
    ],
  },
  {
    id: 'hospitality',
    label: 'Catering, Decor & Invites',
    description: 'Menu tasting, floral decor, invites, and final RSVP',
    items: [
      { title: 'Book catering & schedule menu tasting', category: 'catering', monthsBefore: 5, priority: 'high' },
      { title: 'Approve floral & table decor moodboard', category: 'venue', monthsBefore: 4, priority: 'medium' },
      { title: 'Send save-the-dates & digital invites', category: 'guests', monthsBefore: 4, priority: 'medium' },
      { title: 'Confirm final RSVP headcount & seating', category: 'guests', monthsBefore: 1, priority: 'high' },
    ],
  },
  {
    id: 'final-week',
    label: 'Ceremony & Run-Sheet',
    description: 'Music playlist and D-Day schedule for vendors',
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
      const phase: TimelinePhase =
        template.monthsBefore >= 12
          ? '12m+'
          : template.monthsBefore >= 6
            ? '6-12m'
            : template.monthsBefore >= 3
              ? '3-6m'
              : template.monthsBefore >= 1
                ? '1-3m'
                : '1-2w';
      items.push({
        id: `task-seed-${seq++}`,
        title: template.title,
        category: template.category,
        dueDate: computeDueDateBefore(weddingDate, template.monthsBefore),
        done: false,
        priority: template.priority,
        phase,
        pic: 'both',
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
    weddingTime: '10:00',
    location: '',
    venueName: '',
    currency: 'IDR',
    totalBudget: CURRENCIES.IDR.defaultBudget,
    sceneTheme: 'sunset-beach',
    appearance: {
      partner1Hair: 'ebony',
      partner1HairStyle: 'textured',
      partner1Outfit: 'slate-suit',
      partner1Accessory: 'bowtie-rose',
      partner2Hair: 'chestnut',
      partner2HairStyle: 'long-flow',
      partner2Outfit: 'pearl-gown',
      partner2Accessory: 'tiara',
      partner1Skin: 'warm',
      partner2Skin: 'warm',
      companion: 'none',
      lighting: 'auto',
    },
  };
}
