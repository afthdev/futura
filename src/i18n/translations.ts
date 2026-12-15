import type {
  BudgetSection,
  CalendarEventCategory,
  ChecklistCategory,
  HairStyle,
  HairTone,
  LanguageCode,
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
  VendorStatus,
} from '../types/wedding';

export const MONTHS_LONG: Record<LanguageCode, string[]> = {
  en: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
  id: [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ],
};

export const MONTHS_SHORT_BY_LANG: Record<LanguageCode, string[]> = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  id: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'],
};

export const WEEKDAYS_SHORT: Record<LanguageCode, string[]> = {
  en: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
  id: ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'],
};

export const CHECKLIST_CAT_I18N: Record<LanguageCode, Record<ChecklistCategory, string>> = {
  en: {
    venue: 'Venue',
    photography: 'Photo & Video',
    attire: 'Attire & Beauty',
    catering: 'Catering',
    guests: 'Guests & Invites',
    ceremony: 'Ceremony',
    documents: 'Documents',
    other: 'Other',
  },
  id: {
    venue: 'Venue',
    photography: 'Foto & Video',
    attire: 'Busana & MUA',
    catering: 'Katering',
    guests: 'Tamu & Undangan',
    ceremony: 'Akad & Resepsi',
    documents: 'Dokumen',
    other: 'Lainnya',
  },
};

export const VENDOR_CAT_I18N: Record<LanguageCode, Record<VendorCategory, string>> = {
  en: {
    venue: 'Venue',
    photography: 'Photography',
    catering: 'Catering',
    attire: 'Attire',
    florist: 'Florist & Decor',
    music: 'Music & MC',
    makeup: 'Hair & Makeup',
    planner: 'Planner',
    other: 'Other',
  },
  id: {
    venue: 'Venue',
    photography: 'Fotografi',
    catering: 'Katering',
    attire: 'Busana',
    florist: 'Dekor & Bunga',
    music: 'Musik & MC',
    makeup: 'MUA & Hairdo',
    planner: 'WO / Planner',
    other: 'Lainnya',
  },
};

export const VENDOR_STATUS_I18N: Record<LanguageCode, Record<VendorStatus, string>> = {
  en: {
    shortlisted: 'Shortlisted',
    awaiting: 'Awaiting',
    booked: 'Booked',
    paid: 'Paid',
  },
  id: {
    shortlisted: 'Kandidat',
    awaiting: 'Menunggu',
    booked: 'Terbooking',
    paid: 'Lunas',
  },
};

export const EVENT_CAT_I18N: Record<LanguageCode, Record<CalendarEventCategory, string>> = {
  en: {
    ceremony: 'Ceremony',
    meeting: 'Vendor Meeting',
    fitting: 'Fitting & Trial',
    payment: 'Payment Due',
    milestone: 'Milestone',
  },
  id: {
    ceremony: 'Akad / Resepsi',
    meeting: 'Meeting Vendor',
    fitting: 'Fitting & Tes',
    payment: 'Jatuh Tempo',
    milestone: 'Target Penting',
  },
};

export const TIMELINE_PHASE_I18N: Record<LanguageCode, Record<TimelinePhase, string>> = {
  en: {
    '12m+': '12+ Months',
    '6-12m': '6–12 Months',
    '3-6m': '3–6 Months',
    '1-3m': '1–3 Months',
    '1-2w': '1–2 Weeks',
    '1w': '1 Week',
    '1d': '1 Day Before',
  },
  id: {
    '12m+': '12+ Bulan',
    '6-12m': '6–12 Bulan',
    '3-6m': '3–6 Bulan',
    '1-3m': '1–3 Bulan',
    '1-2w': '1–2 Minggu',
    '1w': '1 Minggu',
    '1d': 'H-1',
  },
};

export const TIMELINE_PHASE_LONG_I18N: Record<LanguageCode, Record<TimelinePhase, string>> = {
  en: {
    '12m+': '12+ Months Before',
    '6-12m': '6–12 Months Before',
    '3-6m': '3–6 Months Before',
    '1-3m': '1–3 Months Before',
    '1-2w': '1–2 Weeks Before',
    '1w': '1 Week Before',
    '1d': '1 Day Before',
  },
  id: {
    '12m+': '12+ Bulan Sebelumnya',
    '6-12m': '6–12 Bulan Sebelumnya',
    '3-6m': '3–6 Bulan Sebelumnya',
    '1-3m': '1–3 Bulan Sebelumnya',
    '1-2w': '1–2 Minggu Sebelumnya',
    '1w': '1 Minggu Sebelumnya',
    '1d': '1 Hari Sebelumnya (H-1)',
  },
};

export const TASK_PIC_I18N: Record<LanguageCode, Record<TaskAssignee, string>> = {
  en: { both: 'Both', bride: 'Bride', groom: 'Groom' },
  id: { both: 'Berdua', bride: 'Wanita', groom: 'Pria' },
};

export const BUDGET_SECTION_I18N: Record<LanguageCode, Record<BudgetSection, string>> = {
  en: {
    paperworks: 'Paperworks',
    seserahan: 'Seserahan',
    vendors: 'Vendors',
    others: 'Others',
  },
  id: {
    paperworks: 'Administrasi',
    seserahan: 'Seserahan',
    vendors: 'Vendor',
    others: 'Lainnya',
  },
};

export const MOODBOARD_CAT_I18N: Record<LanguageCode, Record<MoodboardCategory, string>> = {
  en: {
    venue: 'Venue',
    attire: 'Attire',
    decor: 'Decor & Florals',
    makeup: 'Hair & Makeup',
    photo: 'Photo Style',
    other: 'Inspiration',
  },
  id: {
    venue: 'Venue',
    attire: 'Busana',
    decor: 'Dekor & Bunga',
    makeup: 'MUA & Rambut',
    photo: 'Gaya Foto',
    other: 'Inspirasi',
  },
};

export const SCENE_THEME_I18N: Record<
  LanguageCode,
  Record<SceneTheme, { name: string; caption: string }>
> = {
  en: {
    'sunset-beach': { name: 'Sunset Shore', caption: 'Plum dusk & coral waves' },
    'starlight-garden': { name: 'Starlight Garden', caption: 'Indigo twilight & lanterns' },
    'sakura-dusk': { name: 'Sakura Dusk', caption: 'Berry twilight & petals' },
    'ivory-terrace': { name: 'Ivory Terrace', caption: 'Terracotta & golden arch' },
    'midnight-ballroom': { name: 'Midnight Ballroom', caption: 'Obsidian hall & chandeliers' },
    'emerald-forest': { name: 'Emerald Forest', caption: 'Misty pines & fireflies' },
    'autumn-vineyard': { name: 'Autumn Vineyard', caption: 'Amber hills & golden leaves' },
    'coastal-cliff': { name: 'Coastal Cliff', caption: 'Azure horizon & white stone' },
    'masjid-seroja': { name: 'Seroja Courtyard', caption: 'Golden dome & marble arches' },
    'bali-cliff': { name: 'Bali Ocean Gate', caption: 'Tropical palms & warm sea' },
    'kyoto-lantern': { name: 'Lantern Bridge', caption: 'Crimson bridge & river glow' },
    'alpine-meadow': { name: 'Alpine Meadow', caption: 'Snowy peaks & wildflowers' },
  },
  id: {
    'sunset-beach': { name: 'Pantai Senja', caption: 'Langit senja & ombak hangat' },
    'starlight-garden': { name: 'Taman Bintang', caption: 'Malam indigo & lentera' },
    'sakura-dusk': { name: 'Senja Sakura', caption: 'Kelopak bunga & langit lembayung' },
    'ivory-terrace': { name: 'Teras Gading', caption: 'Terakota & gerbang emas' },
    'midnight-ballroom': { name: 'Ballroom Malam', caption: 'Aula mewah & lampu kristal' },
    'emerald-forest': { name: 'Hutan Zamrud', caption: 'Pinus berkabut & kunang-kunang' },
    'autumn-vineyard': { name: 'Kebun Musim Gugur', caption: 'Bukit amber & daun emas' },
    'coastal-cliff': { name: 'Tebing Pesisir', caption: 'Cakrawala biru & batu putih' },
    'masjid-seroja': { name: 'Pelataran Masjid', caption: 'Kubah emas & lengkung marmer' },
    'bali-cliff': { name: 'Gapura Pantai Bali', caption: 'Palem tropis & laut senja' },
    'kyoto-lantern': { name: 'Jembatan Lentera', caption: 'Jembatan merah & cahaya sungai' },
    'alpine-meadow': { name: 'Padang Alpen', caption: 'Puncak salju & bunga liar' },
  },
};

export const HAIR_STYLE_I18N: Record<LanguageCode, Record<HairStyle, string>> = {
  en: {
    textured: 'Textured Fringe',
    'side-part': 'Classic Part',
    curly: 'Soft Curly',
    slick: 'Swept Back',
    'long-flow': 'Long Flowing',
    updo: 'Bridal Bun',
    bob: 'Wavy Bob',
    hijab: 'Bridal Hijab',
  },
  id: {
    textured: 'Poni Bertekstur',
    'side-part': 'Belah Samping',
    curly: 'Ikal Lembut',
    slick: 'Sisir Belakang',
    'long-flow': 'Panjang Terurai',
    updo: 'Sanggul Modern',
    bob: 'Bob Bergelombang',
    hijab: 'Hijab Pengantin',
  },
};

export const HAIR_TONE_I18N: Record<LanguageCode, Record<HairTone, string>> = {
  en: {
    ebony: 'Ebony',
    espresso: 'Espresso',
    chestnut: 'Chestnut',
    auburn: 'Auburn',
    honey: 'Honey',
    platinum: 'Platinum',
    silver: 'Silver',
    'rose-gold': 'Rose Gold',
    midnight: 'Midnight',
  },
  id: {
    ebony: 'Hitam Pekat',
    espresso: 'Cokelat Tua',
    chestnut: 'Kastanye',
    auburn: 'Cokelat Merah',
    honey: 'Pirang Madu',
    platinum: 'Platina',
    silver: 'Perak',
    'rose-gold': 'Rose Gold',
    midnight: 'Biru Malam',
  },
};

export const SKIN_TONE_I18N: Record<LanguageCode, Record<SkinTone, string>> = {
  en: {
    fair: 'Fair',
    warm: 'Warm',
    golden: 'Golden',
    tan: 'Tan',
    deep: 'Deep',
  },
  id: {
    fair: 'Cerah',
    warm: 'Hangat',
    golden: 'Kuning Langsat',
    tan: 'Sawo Matang',
    deep: 'Eksotis',
  },
};

export const OUTFIT_I18N: Record<LanguageCode, Record<OutfitStyle, string>> = {
  en: {
    'slate-suit': 'Slate Suit',
    'navy-suit': 'Navy Suit',
    'ivory-tux': 'Ivory Tux',
    'emerald-suit': 'Emerald Suit',
    'burgundy-suit': 'Burgundy Tux',
    'java-beskap': 'Javanese Beskap',
    'pearl-gown': 'Pearl Gown',
    'blush-gown': 'Blush Gown',
    'champagne-gown': 'Champagne Gown',
    'sage-gown': 'Sage Gown',
    'lavender-gown': 'Lavender Gown',
    'ivory-kebaya': 'Ivory Kebaya',
  },
  id: {
    'slate-suit': 'Jas Abu',
    'navy-suit': 'Jas Navy',
    'ivory-tux': 'Tuksedo Gading',
    'emerald-suit': 'Jas Zamrud',
    'burgundy-suit': 'Tuksedo Marun',
    'java-beskap': 'Beskap Jawa',
    'pearl-gown': 'Gaun Mutiara',
    'blush-gown': 'Gaun Blush',
    'champagne-gown': 'Gaun Sampanye',
    'sage-gown': 'Gaun Sage',
    'lavender-gown': 'Gaun Lavender',
    'ivory-kebaya': 'Kebaya Gading',
  },
};

export const ACCESSORY_I18N: Record<LanguageCode, Record<PixelAccessory, string>> = {
  en: {
    none: 'None',
    tiara: 'Pearl Tiara',
    veil: 'Bridal Veil',
    'flower-crown': 'Flower Crown',
    glasses: 'Glasses',
    'bowtie-rose': 'Boutonniere',
    peci: 'Peci / Songkok',
    blangkon: 'Blangkon',
  },
  id: {
    none: 'Tanpa Aksesori',
    tiara: 'Tiara Mutiara',
    veil: 'Veil Pengantin',
    'flower-crown': 'Mahkota Bunga',
    glasses: 'Kacamata',
    'bowtie-rose': 'Bunga Jas',
    peci: 'Peci / Songkok',
    blangkon: 'Blangkon',
  },
};

export const LIGHTING_I18N: Record<LanguageCode, Record<SceneLighting, string>> = {
  en: {
    auto: 'Auto (Clock)',
    morning: 'Morning',
    sunset: 'Golden Dusk',
    starry: 'Starry Night',
  },
  id: {
    auto: 'Otomatis (Jam)',
    morning: 'Pagi Cerah',
    sunset: 'Senja Emas',
    starry: 'Malam Berbintang',
  },
};

export const COMPANION_I18N: Record<LanguageCode, Record<PixelCompanion, string>> = {
  en: {
    none: 'None',
    cat: 'Siamese Cat',
    dog: 'Golden Retriever',
    cow: 'Cow',
    goat: 'Goat',
    eagle: 'Eagle',
    rabbit: 'Rabbit',
  },
  id: {
    none: 'Tanpa Hewan',
    cat: 'Kucing Siam',
    dog: 'Golden Retriever',
    cow: 'Sapi',
    goat: 'Kambing',
    eagle: 'Elang',
    rabbit: 'Kelinci',
  },
};
