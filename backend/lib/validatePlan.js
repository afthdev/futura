const VALID_CURRENCIES = new Set(['MYR', 'IDR', 'USD', 'SGD', 'EUR', 'GBP', 'JPY']);
const VALID_LANGUAGES = new Set(['en', 'id']);
const VALID_THEMES = new Set([
  'sunset-beach',
  'starlight-garden',
  'sakura-dusk',
  'ivory-terrace',
  'midnight-ballroom',
  'emerald-forest',
  'autumn-vineyard',
  'coastal-cliff',
  'masjid-seroja',
  'bali-cliff',
  'kyoto-lantern',
  'alpine-meadow',
]);
const VALID_LIGHTING = new Set(['auto', 'morning', 'sunset', 'starry']);
const VALID_HAIR = new Set([
  'espresso',
  'chestnut',
  'ebony',
  'honey',
  'silver',
  'auburn',
  'platinum',
  'rose-gold',
  'midnight',
]);
const VALID_HAIR_STYLES = new Set([
  'textured',
  'side-part',
  'curly',
  'slick',
  'long-flow',
  'updo',
  'bob',
  'hijab',
]);
const VALID_ACCESSORIES = new Set([
  'none',
  'tiara',
  'veil',
  'flower-crown',
  'glasses',
  'bowtie-rose',
  'peci',
  'blangkon',
]);
const VALID_SKINS = new Set(['fair', 'warm', 'golden', 'tan', 'deep']);
const VALID_COMPANIONS = new Set(['none', 'cat', 'dog', 'cow', 'goat', 'eagle', 'rabbit']);
const VALID_OUTFITS = new Set([
  'slate-suit',
  'ivory-tux',
  'navy-suit',
  'emerald-suit',
  'burgundy-suit',
  'java-beskap',
  'pearl-gown',
  'blush-gown',
  'champagne-gown',
  'sage-gown',
  'lavender-gown',
  'ivory-kebaya',
]);
const VALID_CHECKLIST_CATS = new Set([
  'venue',
  'photography',
  'attire',
  'catering',
  'guests',
  'ceremony',
  'documents',
  'other',
]);
const VALID_PHASES = new Set(['12m+', '6-12m', '3-6m', '1-3m', '1-2w', '1w', '1d']);
const VALID_PICS = new Set(['both', 'bride', 'groom']);
const VALID_VENDOR_CATS = new Set([
  'photography',
  'venue',
  'catering',
  'attire',
  'florist',
  'music',
  'makeup',
  'planner',
  'other',
]);
const VALID_VENDOR_STATUS = new Set(['shortlisted', 'awaiting', 'booked', 'paid']);
const VALID_EXPENSE_STATUS = new Set(['paid', 'deposit', 'planned']);
const VALID_SECTIONS = new Set(['paperworks', 'seserahan', 'vendors', 'others']);
const VALID_EVENT_CATS = new Set(['ceremony', 'meeting', 'fitting', 'payment', 'milestone']);
const VALID_MOOD_CATS = new Set(['venue', 'attire', 'decor', 'makeup', 'photo', 'other']);
const VALID_TEMPLATE_TYPES = new Set(['friends', 'family', 'others']);

function sanitizeText(value, maxLength = 80) {
  return String(value ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}

function sanitizeMultilineText(value, maxLength = 1500) {
  return String(value ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\n{4,}/g, '\n\n\n')
    .trim()
    .slice(0, maxLength);
}

function sanitizeAmount(raw) {
  const num = typeof raw === 'number' ? raw : Number(String(raw ?? '').replace(/[^0-9.]/g, ''));
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.min(num, 999_999_999_999);
}

function isValidIsoDate(value) {
  if (typeof value !== 'string') return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return false;
  const y = Number(match[1]);
  const m = Number(match[2]) - 1;
  const d = Number(match[3]);
  const dt = new Date(y, m, d);
  return dt.getFullYear() === y && dt.getMonth() === m && dt.getDate() === d;
}

function isValidTime24(value) {
  if (typeof value !== 'string') return false;
  const match = /^(\d{2}):(\d{2})$/.exec(value.trim());
  if (!match) return false;
  const h = Number(match[1]);
  const m = Number(match[2]);
  return h >= 0 && h <= 23 && m >= 0 && m <= 59;
}

function sanitizeHttpUrl(value, maxLength = 240) {
  if (typeof value !== 'string') return '';
  const trimmed = sanitizeText(value, maxLength);
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

function isSafeImageDataUrl(value) {
  return (
    typeof value === 'string' &&
    /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value) &&
    value.length <= 350_000
  );
}

export function validateWeddingPlanPayload(candidate) {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) return null;
  if (candidate.version !== 1 || typeof candidate.onboarded !== 'boolean') return null;
  if (!candidate.profile || typeof candidate.profile !== 'object') return null;

  const p = candidate.profile;
  const partner1Name = sanitizeText(p.partner1Name ?? '', 32);
  const partner2Name = sanitizeText(p.partner2Name ?? '', 32);
  const weddingDate = isValidIsoDate(p.weddingDate) ? p.weddingDate : '';
  const weddingTime = isValidTime24(p.weddingTime) ? p.weddingTime : '12:30';
  const location = sanitizeText(p.location ?? '', 48);
  const venueName = sanitizeText(p.venueName ?? '', 64);

  if (candidate.onboarded && (!partner1Name || !partner2Name || !weddingDate || !location)) {
    return null;
  }

  const appObj = p.appearance && typeof p.appearance === 'object' ? p.appearance : {};

  const checklist = Array.isArray(candidate.checklist)
    ? candidate.checklist
        .filter((x) => x && typeof x === 'object')
        .slice(0, 300)
        .map((item, idx) => {
          const subtasks = Array.isArray(item.subtasks)
            ? item.subtasks
                .filter((s) => s && typeof s === 'object')
                .slice(0, 60)
                .map((sub, sIdx) => ({
                  id: sanitizeText(sub.id ?? `sub-${idx}-${sIdx}`, 40) || `sub-${idx}-${sIdx}`,
                  title: sanitizeText(sub.title ?? '', 90),
                  done: Boolean(sub.done),
                  notes: sub.notes ? sanitizeMultilineText(sub.notes, 400) : undefined,
                }))
                .filter((sub) => sub.title.length > 0)
            : undefined;
          const computedDone =
            subtasks && subtasks.length > 0 ? subtasks.every((s) => s.done) : Boolean(item.done);
          return {
            id: sanitizeText(item.id ?? `task-${idx}`, 40) || `task-${idx}`,
            title: sanitizeText(item.title ?? '', 90),
            category: VALID_CHECKLIST_CATS.has(String(item.category)) ? String(item.category) : 'other',
            dueDate: isValidIsoDate(item.dueDate) ? item.dueDate : '',
            done: computedDone,
            priority: ['low', 'medium', 'high'].includes(String(item.priority))
              ? String(item.priority)
              : 'medium',
            phase: VALID_PHASES.has(String(item.phase)) ? String(item.phase) : undefined,
            pic: VALID_PICS.has(String(item.pic)) ? String(item.pic) : undefined,
            notes: item.notes ? sanitizeMultilineText(item.notes, 1500) : undefined,
            subtasks: subtasks && subtasks.length > 0 ? subtasks : undefined,
          };
        })
        .filter((item) => item.title.length > 0)
    : [];

  const vendors = Array.isArray(candidate.vendors)
    ? candidate.vendors
        .filter((x) => x && typeof x === 'object')
        .slice(0, 200)
        .map((item, idx) => ({
          id: sanitizeText(item.id ?? `vendor-${idx}`, 40) || `vendor-${idx}`,
          name: sanitizeText(item.name ?? '', 70),
          category: VALID_VENDOR_CATS.has(String(item.category)) ? String(item.category) : 'other',
          status: VALID_VENDOR_STATUS.has(String(item.status))
            ? String(item.status)
            : 'shortlisted',
          quoteAmount: sanitizeAmount(item.quoteAmount),
          paidAmount: sanitizeAmount(item.paidAmount),
          contact: item.contact ? sanitizeText(item.contact, 80) : undefined,
          email: item.email ? sanitizeText(item.email, 80) : undefined,
          website: sanitizeHttpUrl(item.website) || undefined,
          instagram: item.instagram ? sanitizeText(item.instagram, 80) : undefined,
          tiktok: item.tiktok ? sanitizeText(item.tiktok, 80) : undefined,
          capacityPax:
            typeof item.capacityPax === 'number' &&
            Number.isFinite(item.capacityPax) &&
            item.capacityPax > 0
              ? Math.min(Math.round(item.capacityPax), 50_000)
              : undefined,
          selected: Boolean(item.selected),
          inclusions: Array.isArray(item.inclusions)
            ? item.inclusions.map((s) => sanitizeText(s, 48)).filter(Boolean).slice(0, 24)
            : undefined,
          prosNotes: item.prosNotes ? sanitizeMultilineText(item.prosNotes, 1500) : undefined,
          notes: item.notes ? sanitizeMultilineText(item.notes, 1500) : undefined,
          updatedAt:
            typeof item.updatedAt === 'string' ? item.updatedAt.slice(0, 32) : new Date().toISOString(),
        }))
        .filter((item) => item.name.length > 0)
    : [];

  const expenses = Array.isArray(candidate.expenses)
    ? candidate.expenses
        .filter((x) => x && typeof x === 'object')
        .slice(0, 300)
        .map((item, idx) => ({
          id: sanitizeText(item.id ?? `exp-${idx}`, 40) || `exp-${idx}`,
          title: sanitizeText(item.title ?? '', 80),
          category: VALID_VENDOR_CATS.has(String(item.category)) ? String(item.category) : 'other',
          section: VALID_SECTIONS.has(String(item.section)) ? String(item.section) : undefined,
          amount: sanitizeAmount(item.amount),
          remainingAmount:
            typeof item.remainingAmount === 'number' && item.remainingAmount > 0
              ? sanitizeAmount(item.remainingAmount)
              : undefined,
          status: VALID_EXPENSE_STATUS.has(String(item.status)) ? String(item.status) : 'paid',
          date: isValidIsoDate(item.date) ? item.date : weddingDate || '2026-12-08',
          vendorName: item.vendorName ? sanitizeText(item.vendorName, 70) : undefined,
          link: sanitizeHttpUrl(item.link) || undefined,
        }))
        .filter((item) => item.title.length > 0)
    : [];

  const events = Array.isArray(candidate.events)
    ? candidate.events
        .filter((x) => x && typeof x === 'object')
        .slice(0, 200)
        .map((item, idx) => ({
          id: sanitizeText(item.id ?? `evt-${idx}`, 40) || `evt-${idx}`,
          title: sanitizeText(item.title ?? '', 80),
          date: isValidIsoDate(item.date) ? item.date : weddingDate || '2026-12-08',
          time: isValidTime24(item.time) ? item.time : '12:00',
          location: item.location ? sanitizeText(item.location, 64) : undefined,
          category: VALID_EVENT_CATS.has(String(item.category)) ? String(item.category) : 'milestone',
          isWeddingDay: Boolean(item.isWeddingDay),
          notes: item.notes ? sanitizeMultilineText(item.notes, 600) : undefined,
        }))
        .filter((item) => item.title.length > 0)
    : [];

  const savings = Array.isArray(candidate.savings)
    ? candidate.savings
        .filter((x) => x && typeof x === 'object')
        .slice(0, 300)
        .map((item, idx) => ({
          id: sanitizeText(item.id ?? `sav-${idx}`, 40) || `sav-${idx}`,
          date: isValidIsoDate(item.date) ? item.date : weddingDate || '2026-12-08',
          contributor: sanitizeText(item.contributor ?? 'Couple', 40) || 'Couple',
          amount: sanitizeAmount(item.amount),
          kind: item.kind === 'withdraw' ? 'withdraw' : 'deposit',
          notes: item.notes ? sanitizeText(item.notes, 160) : undefined,
        }))
        .filter((item) => item.amount > 0)
    : [];

  const fundContributors = Array.isArray(candidate.fundContributors)
    ? candidate.fundContributors
        .filter((x) => x && typeof x === 'object')
        .slice(0, 20)
        .map((item, idx) => ({
          id: sanitizeText(item.id ?? `fund-${idx}`, 40) || `fund-${idx}`,
          name: sanitizeText(item.name ?? '', 48),
          amount: sanitizeAmount(item.amount),
        }))
        .filter((item) => item.name.length > 0)
    : [];

  const guests = Array.isArray(candidate.guests)
    ? candidate.guests
        .filter((x) => x && typeof x === 'object')
        .slice(0, 1200)
        .map((item, idx) => ({
          id: sanitizeText(item.id ?? `guest-${idx}`, 40) || `guest-${idx}`,
          name: sanitizeText(item.name ?? '', 70),
          inviteName: sanitizeText(item.inviteName ?? item.name ?? '', 80),
          tag: sanitizeText(item.tag ?? 'Other', 40) || 'Other',
          phone: item.phone ? sanitizeText(item.phone, 32) : undefined,
          address: item.address ? sanitizeText(item.address, 160) : undefined,
          saveTheDateSent: Boolean(item.saveTheDateSent),
          inviteSent: Boolean(item.inviteSent),
          rsvp: ['pending', 'attending', 'declined'].includes(String(item.rsvp))
            ? String(item.rsvp)
            : 'pending',
          accommodations: item.accommodations ? sanitizeText(item.accommodations, 80) : undefined,
          giftSent: Boolean(item.giftSent),
          templateType: VALID_TEMPLATE_TYPES.has(String(item.templateType))
            ? String(item.templateType)
            : 'friends',
        }))
        .filter((item) => item.name.length > 0)
    : [];

  const rawChat = candidate.chatConfig && typeof candidate.chatConfig === 'object' ? candidate.chatConfig : {};
  const rawTpl = rawChat.templates && typeof rawChat.templates === 'object' ? rawChat.templates : {};
  const chatConfig = {
    masterInviteUrl: sanitizeHttpUrl(rawChat.masterInviteUrl),
    templates: {
      friends: sanitizeText(rawTpl.friends ?? '', 500),
      family: sanitizeText(rawTpl.family ?? '', 500),
      others: sanitizeText(rawTpl.others ?? '', 500),
    },
  };

  const rawHm = candidate.honeymoon && typeof candidate.honeymoon === 'object' ? candidate.honeymoon : {};
  const honeymoon = {
    startDate: isValidIsoDate(rawHm.startDate) ? rawHm.startDate : '',
    endDate: isValidIsoDate(rawHm.endDate) ? rawHm.endDate : '',
    budgetPlan: typeof rawHm.budgetPlan === 'number' ? sanitizeAmount(rawHm.budgetPlan) : 10_000_000,
    items: Array.isArray(rawHm.items)
      ? rawHm.items
          .filter((x) => x && typeof x === 'object')
          .slice(0, 200)
          .map((item, idx) => ({
            id: sanitizeText(item.id ?? `hm-${idx}`, 40) || `hm-${idx}`,
            date: isValidIsoDate(item.date) ? item.date : '',
            time: isValidTime24(item.time) ? item.time : '10:00',
            category: sanitizeText(item.category ?? 'Activity', 40) || 'Activity',
            location: sanitizeText(item.location ?? '', 80),
            details: sanitizeText(item.details ?? '', 160),
            estimatedCost: sanitizeAmount(item.estimatedCost),
            actualCost: sanitizeAmount(item.actualCost),
            status: VALID_EXPENSE_STATUS.has(String(item.status)) ? String(item.status) : 'planned',
          }))
          .filter((item) => item.details.length > 0 || item.location.length > 0)
      : [],
    accommodations: Array.isArray(rawHm.accommodations)
      ? rawHm.accommodations
          .filter((x) => x && typeof x === 'object')
          .slice(0, 30)
          .map((item, idx) => ({
            id: sanitizeText(item.id ?? `acc-${idx}`, 40) || `acc-${idx}`,
            name: sanitizeText(item.name ?? '', 80),
            phone: item.phone ? sanitizeText(item.phone, 32) : undefined,
            email: item.email ? sanitizeText(item.email, 80) : undefined,
            website: sanitizeHttpUrl(item.website) || undefined,
            priceTotal: sanitizeAmount(item.priceTotal),
            bookingDate: isValidIsoDate(item.bookingDate) ? item.bookingDate : '',
            duration: sanitizeText(item.duration ?? '', 40),
            status: ['shortlisted', 'booked', 'paid'].includes(String(item.status))
              ? String(item.status)
              : 'shortlisted',
            bookingRef: item.bookingRef ? sanitizeText(item.bookingRef, 60) : undefined,
            notes: item.notes ? sanitizeMultilineText(item.notes, 600) : undefined,
          }))
          .filter((item) => item.name.length > 0)
      : [],
  };

  const moodboard = Array.isArray(candidate.moodboard)
    ? candidate.moodboard
        .filter((x) => x && typeof x === 'object')
        .slice(0, 60)
        .map((item, idx) => ({
          id: sanitizeText(item.id ?? `mood-${idx}`, 40) || `mood-${idx}`,
          title: sanitizeText(item.title ?? '', 70),
          category: VALID_MOOD_CATS.has(String(item.category)) ? String(item.category) : 'other',
          notes: item.notes ? sanitizeMultilineText(item.notes, 600) : undefined,
          imageDataUrl: isSafeImageDataUrl(item.imageDataUrl) ? item.imageDataUrl : undefined,
        }))
        .filter((item) => item.title.length > 0 || Boolean(item.imageDataUrl))
    : [];

  const vendorDirectory = Array.isArray(candidate.vendorDirectory)
    ? candidate.vendorDirectory
        .filter((x) => x && typeof x === 'object')
        .slice(0, 300)
        .map((item, idx) => ({
          id: sanitizeText(item.id ?? `dir-${idx}`, 40) || `dir-${idx}`,
          name: sanitizeText(item.name ?? '', 70),
          category: VALID_VENDOR_CATS.has(String(item.category)) ? String(item.category) : 'other',
          region: sanitizeText(item.region ?? 'General', 48) || 'General',
          services: item.services ? sanitizeMultilineText(item.services, 1500) : undefined,
          contact: item.contact ? sanitizeText(item.contact, 80) : undefined,
          instagram: item.instagram ? sanitizeText(item.instagram, 80) : undefined,
          website: sanitizeHttpUrl(item.website) || undefined,
          address: item.address ? sanitizeText(item.address, 160) : undefined,
        }))
        .filter((item) => item.name.length > 0)
    : [];

  return {
    version: 1,
    onboarded: candidate.onboarded,
    profile: {
      partner1Name,
      partner2Name,
      weddingDate,
      weddingTime,
      location,
      venueName,
      currency: VALID_CURRENCIES.has(String(p.currency)) ? String(p.currency) : 'IDR',
      language: VALID_LANGUAGES.has(String(p.language)) ? String(p.language) : undefined,
      totalBudget: sanitizeAmount(p.totalBudget),
      sceneTheme: VALID_THEMES.has(String(p.sceneTheme)) ? String(p.sceneTheme) : 'sunset-beach',
      appearance: {
        partner1Hair: VALID_HAIR.has(String(appObj.partner1Hair)) ? String(appObj.partner1Hair) : 'ebony',
        partner1HairStyle: VALID_HAIR_STYLES.has(String(appObj.partner1HairStyle))
          ? String(appObj.partner1HairStyle)
          : 'textured',
        partner1Outfit: VALID_OUTFITS.has(String(appObj.partner1Outfit))
          ? String(appObj.partner1Outfit)
          : 'slate-suit',
        partner1Accessory: VALID_ACCESSORIES.has(String(appObj.partner1Accessory))
          ? String(appObj.partner1Accessory)
          : 'bowtie-rose',
        partner2Hair: VALID_HAIR.has(String(appObj.partner2Hair)) ? String(appObj.partner2Hair) : 'chestnut',
        partner2HairStyle: VALID_HAIR_STYLES.has(String(appObj.partner2HairStyle))
          ? String(appObj.partner2HairStyle)
          : 'long-flow',
        partner2Outfit: VALID_OUTFITS.has(String(appObj.partner2Outfit))
          ? String(appObj.partner2Outfit)
          : 'pearl-gown',
        partner2Accessory: VALID_ACCESSORIES.has(String(appObj.partner2Accessory))
          ? String(appObj.partner2Accessory)
          : 'tiara',
        partner1Skin: VALID_SKINS.has(String(appObj.partner1Skin))
          ? String(appObj.partner1Skin)
          : 'warm',
        partner2Skin: VALID_SKINS.has(String(appObj.partner2Skin))
          ? String(appObj.partner2Skin)
          : 'warm',
        companion: VALID_COMPANIONS.has(String(appObj.companion))
          ? String(appObj.companion)
          : 'none',
        lighting: VALID_LIGHTING.has(String(appObj.lighting)) ? String(appObj.lighting) : 'auto',
      },
      avatarDataUrl: isSafeImageDataUrl(p.avatarDataUrl) ? p.avatarDataUrl : undefined,
    },
    checklist,
    vendors,
    expenses,
    events,
    savingTarget:
      typeof candidate.savingTarget === 'number' && candidate.savingTarget > 0
        ? sanitizeAmount(candidate.savingTarget)
        : undefined,
    savingStartingBalance:
      typeof candidate.savingStartingBalance === 'number' && candidate.savingStartingBalance >= 0
        ? sanitizeAmount(candidate.savingStartingBalance)
        : 0,
    savings,
    fundContributors,
    guests,
    chatConfig,
    honeymoon,
    moodboard,
    vendorDirectory,
  };
}
