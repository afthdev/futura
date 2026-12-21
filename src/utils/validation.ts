import {
  CURRENCIES,
  getDefaultChatConfig,
  getDefaultHoneymoonPlan,
  HAIR_STYLES,
  HAIR_TONES,
  OUTFIT_STYLES,
  PIXEL_ACCESSORIES,
  PIXEL_COMPANIONS,
  SCENE_LIGHTING_MODES,
  SCENE_THEMES,
  SKIN_TONES,
} from '../data/presets';
import type {
  BudgetSection,
  ChatTemplateType,
  CurrencyCode,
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
  WeddingPlanState,
} from '../types/wedding';
import { parseLocalDate } from './formatters';

const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_AVATAR_FILE_BYTES = 3 * 1024 * 1024; // 3 MB upload limit

export function sanitizeHttpUrl(value: unknown, maxLength = 240): string {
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

export function sanitizeText(value: string, maxLength = 80): string {
  return value.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLength);
}

export function sanitizeMultilineText(value: string, maxLength = 1500): string {
  return value
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\n{4,}/g, '\n\n\n')
    .trim()
    .slice(0, maxLength);
}

export function sanitizeAmount(raw: string | number): number {
  const num = typeof raw === 'number' ? raw : Number(String(raw).replace(/[^0-9.]/g, ''));
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.min(num, 999_999_999_999);
}

export function isValidIsoDate(value: string): boolean {
  return parseLocalDate(value) !== null;
}

export function isValidTime24(value: string): boolean {
  const match = /^(\d{2}):(\d{2})$/.exec(value.trim());
  if (!match) return false;
  const h = Number(match[1]);
  const m = Number(match[2]);
  return h >= 0 && h <= 23 && m >= 0 && m <= 59;
}

export function isValidCurrency(value: unknown): value is CurrencyCode {
  return typeof value === 'string' && value in CURRENCIES;
}

export function isValidSceneTheme(value: unknown): value is SceneTheme {
  return SCENE_THEMES.some((scene) => scene.id === value);
}

export function isValidHairTone(value: unknown): value is HairTone {
  return HAIR_TONES.some((tone) => tone.id === value);
}

export function isValidOutfitStyle(value: unknown): value is OutfitStyle {
  return OUTFIT_STYLES.some((outfit) => outfit.id === value);
}

export function isValidSkinTone(value: unknown): value is SkinTone {
  return SKIN_TONES.some((tone) => tone.id === value);
}

export function isValidCompanion(value: unknown): value is PixelCompanion {
  return PIXEL_COMPANIONS.some((c) => c.id === value);
}

export function isValidHairStyle(value: unknown): value is HairStyle {
  return HAIR_STYLES.some((s) => s.id === value);
}

export function isValidAccessory(value: unknown): value is PixelAccessory {
  return PIXEL_ACCESSORIES.some((a) => a.id === value);
}

export function isValidSceneLighting(value: unknown): value is SceneLighting {
  return SCENE_LIGHTING_MODES.some((m) => m.id === value);
}

export function isValidLanguage(value: unknown): value is LanguageCode {
  return value === 'en' || value === 'id';
}

export function isSafeAvatarDataUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  return /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value) && value.length <= 350_000;
}

/**
 * Validates MIME type, size limit, and re-encodes an uploaded image onto a
 * bounded canvas (stripping metadata / active payloads) into a safe JPEG data URL.
 */
export async function processSafeImageUpload(
  file: File,
  options: { maxDimension?: number; cropSquare?: boolean } = {}
): Promise<string> {
  const { maxDimension = 160, cropSquare = true } = options;
  if (!ALLOWED_IMAGE_MIMES.has(file.type)) {
    throw new Error('Please choose a PNG, JPEG, or WebP image.');
  }
  if (file.size > MAX_AVATAR_FILE_BYTES) {
    throw new Error('Image must be 3 MB or smaller.');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not read the selected image.'));
    };
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Invalid or corrupted image file.'));
    el.src = rawDataUrl;
  });

  const canvas = document.createElement('canvas');
  if (cropSquare) {
    canvas.width = maxDimension;
    canvas.height = maxDimension;
  } else {
    const scale = Math.min(1, maxDimension / Math.max(img.width || 1, img.height || 1));
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Image processing is unavailable in this browser.');

  if (cropSquare) {
    const side = Math.min(img.width, img.height);
    const sx = (img.width - side) / 2;
    const sy = (img.height - side) / 2;
    ctx.drawImage(img, sx, sy, side, side, 0, 0, canvas.width, canvas.height);
  } else {
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  }

  const safeUrl = canvas.toDataURL('image/jpeg', 0.82);
  if (!isSafeAvatarDataUrl(safeUrl)) {
    throw new Error('Processed image exceeded safety limits.');
  }
  return safeUrl;
}

export async function processAvatarUpload(file: File): Promise<string> {
  return processSafeImageUpload(file, { maxDimension: 160, cropSquare: true });
}

export function validateImportedPlan(candidate: unknown): WeddingPlanState | null {
  if (!candidate || typeof candidate !== 'object') return null;
  const obj = candidate as Record<string, unknown>;
  if (obj.version !== 1 || typeof obj.onboarded !== 'boolean') return null;
  if (!obj.profile || typeof obj.profile !== 'object') return null;

  const p = obj.profile as Record<string, unknown>;
  const partner1Name = sanitizeText(String(p.partner1Name ?? ''), 32);
  const partner2Name = sanitizeText(String(p.partner2Name ?? ''), 32);
  const weddingDate = typeof p.weddingDate === 'string' && isValidIsoDate(p.weddingDate)
    ? p.weddingDate
    : '';
  const weddingTime = typeof p.weddingTime === 'string' && isValidTime24(p.weddingTime)
    ? p.weddingTime
    : '12:30';
  const location = sanitizeText(String(p.location ?? ''), 48);
  const venueName = sanitizeText(String(p.venueName ?? ''), 64);

  if (obj.onboarded && (!partner1Name || !partner2Name || !weddingDate || !location)) {
    return null;
  }

  const appObj = (p.appearance && typeof p.appearance === 'object'
    ? (p.appearance as Record<string, unknown>)
    : {}) as Record<string, unknown>;

  const VALID_PHASES = new Set<string>(['12m+', '6-12m', '3-6m', '1-3m', '1-2w', '1w', '1d']);
  const VALID_PICS = new Set<string>(['both', 'bride', 'groom']);
  const VALID_SECTIONS = new Set<string>(['paperworks', 'seserahan', 'vendors', 'others']);

  const checklist = Array.isArray(obj.checklist)
    ? obj.checklist
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
        .slice(0, 300)
        .map((item, idx) => {
          const subtasks = Array.isArray(item.subtasks)
            ? item.subtasks
                .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
                .slice(0, 60)
                .map((sub, sIdx) => ({
                  id: sanitizeText(String(sub.id ?? `sub-${idx}-${sIdx}`), 40) || `sub-${idx}-${sIdx}`,
                  title: sanitizeText(String(sub.title ?? ''), 90),
                  done: Boolean(sub.done),
                  notes: sub.notes ? sanitizeMultilineText(String(sub.notes), 400) : undefined,
                }))
                .filter((sub) => sub.title.length > 0)
            : undefined;
          const computedDone =
            subtasks && subtasks.length > 0 ? subtasks.every((s) => s.done) : Boolean(item.done);
          return {
            id: sanitizeText(String(item.id ?? `task-${idx}`), 40) || `task-${idx}`,
            title: sanitizeText(String(item.title ?? ''), 90),
            category: ([
              'venue',
              'photography',
              'attire',
              'catering',
              'guests',
              'ceremony',
              'documents',
              'other',
            ].includes(String(item.category))
              ? String(item.category)
              : 'other') as WeddingPlanState['checklist'][number]['category'],
            dueDate: typeof item.dueDate === 'string' && isValidIsoDate(item.dueDate) ? item.dueDate : '',
            done: computedDone,
            priority: (['low', 'medium', 'high'].includes(String(item.priority))
              ? String(item.priority)
              : 'medium') as WeddingPlanState['checklist'][number]['priority'],
            phase: VALID_PHASES.has(String(item.phase))
              ? (String(item.phase) as TimelinePhase)
              : undefined,
            pic: VALID_PICS.has(String(item.pic)) ? (String(item.pic) as TaskAssignee) : undefined,
            notes: item.notes ? sanitizeMultilineText(String(item.notes), 1500) : undefined,
            subtasks: subtasks && subtasks.length > 0 ? subtasks : undefined,
          };
        })
        .filter((item) => item.title.length > 0)
    : [];

  const vendors = Array.isArray(obj.vendors)
    ? obj.vendors
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
        .slice(0, 200)
        .map((item, idx) => ({
          id: sanitizeText(String(item.id ?? `vendor-${idx}`), 40) || `vendor-${idx}`,
          name: sanitizeText(String(item.name ?? ''), 70),
          category: (['photography', 'venue', 'catering', 'attire', 'florist', 'music', 'makeup', 'planner', 'other'].includes(
            String(item.category)
          )
            ? String(item.category)
            : 'other') as WeddingPlanState['vendors'][number]['category'],
          status: (['shortlisted', 'awaiting', 'booked', 'paid'].includes(String(item.status))
            ? String(item.status)
            : 'shortlisted') as WeddingPlanState['vendors'][number]['status'],
          quoteAmount: sanitizeAmount(Number(item.quoteAmount ?? 0)),
          paidAmount: sanitizeAmount(Number(item.paidAmount ?? 0)),
          contact: item.contact ? sanitizeText(String(item.contact), 80) : undefined,
          email: item.email ? sanitizeText(String(item.email), 80) : undefined,
          website: sanitizeHttpUrl(item.website) || undefined,
          instagram: item.instagram ? sanitizeText(String(item.instagram), 80) : undefined,
          tiktok: item.tiktok ? sanitizeText(String(item.tiktok), 80) : undefined,
          capacityPax:
            typeof item.capacityPax === 'number' && Number.isFinite(item.capacityPax) && item.capacityPax > 0
              ? Math.min(Math.round(item.capacityPax), 50_000)
              : undefined,
          selected: Boolean(item.selected),
          inclusions: Array.isArray(item.inclusions)
            ? item.inclusions
                .map((s) => sanitizeText(String(s), 48))
                .filter(Boolean)
                .slice(0, 24)
            : undefined,
          prosNotes: item.prosNotes ? sanitizeMultilineText(String(item.prosNotes), 1500) : undefined,
          notes: item.notes ? sanitizeMultilineText(String(item.notes), 1500) : undefined,
          updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt.slice(0, 32) : new Date().toISOString(),
        }))
        .filter((item) => item.name.length > 0)
    : [];

  const expenses = Array.isArray(obj.expenses)
    ? obj.expenses
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
        .slice(0, 300)
        .map((item, idx) => ({
          id: sanitizeText(String(item.id ?? `exp-${idx}`), 40) || `exp-${idx}`,
          title: sanitizeText(String(item.title ?? ''), 80),
          category: (['photography', 'venue', 'catering', 'attire', 'florist', 'music', 'makeup', 'planner', 'other'].includes(
            String(item.category)
          )
            ? String(item.category)
            : 'other') as WeddingPlanState['expenses'][number]['category'],
          section: VALID_SECTIONS.has(String(item.section))
            ? (String(item.section) as BudgetSection)
            : undefined,
          amount: sanitizeAmount(Number(item.amount ?? 0)),
          remainingAmount:
            typeof item.remainingAmount === 'number' && item.remainingAmount > 0
              ? sanitizeAmount(item.remainingAmount)
              : undefined,
          status: (['paid', 'deposit', 'planned'].includes(String(item.status))
            ? String(item.status)
            : 'paid') as WeddingPlanState['expenses'][number]['status'],
          date: typeof item.date === 'string' && isValidIsoDate(item.date) ? item.date : weddingDate || '2026-12-08',
          vendorName: item.vendorName ? sanitizeText(String(item.vendorName), 70) : undefined,
          link: sanitizeHttpUrl(item.link) || undefined,
        }))
        .filter((item) => item.title.length > 0)
    : [];

  const events = Array.isArray(obj.events)
    ? obj.events
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
        .slice(0, 200)
        .map((item, idx) => ({
          id: sanitizeText(String(item.id ?? `evt-${idx}`), 40) || `evt-${idx}`,
          title: sanitizeText(String(item.title ?? ''), 80),
          date: typeof item.date === 'string' && isValidIsoDate(item.date) ? item.date : weddingDate || '2026-12-08',
          time: typeof item.time === 'string' && isValidTime24(item.time) ? item.time : '12:00',
          location: item.location ? sanitizeText(String(item.location), 64) : undefined,
          category: (['ceremony', 'meeting', 'fitting', 'payment', 'milestone'].includes(String(item.category))
            ? String(item.category)
            : 'milestone') as WeddingPlanState['events'][number]['category'],
          isWeddingDay: Boolean(item.isWeddingDay),
          notes: item.notes ? sanitizeMultilineText(String(item.notes), 600) : undefined,
        }))
        .filter((item) => item.title.length > 0)
    : [];

  const savings = Array.isArray(obj.savings)
    ? obj.savings
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
        .slice(0, 300)
        .map((item, idx) => ({
          id: sanitizeText(String(item.id ?? `sav-${idx}`), 40) || `sav-${idx}`,
          date: typeof item.date === 'string' && isValidIsoDate(item.date) ? item.date : weddingDate || '2026-12-08',
          contributor: sanitizeText(String(item.contributor ?? 'Couple'), 40) || 'Couple',
          amount: sanitizeAmount(Number(item.amount ?? 0)),
          kind: (item.kind === 'withdraw' ? 'withdraw' : 'deposit') as 'deposit' | 'withdraw',
          notes: item.notes ? sanitizeText(String(item.notes), 160) : undefined,
        }))
        .filter((item) => item.amount > 0)
    : [];

  const fundContributors = Array.isArray(obj.fundContributors)
    ? obj.fundContributors
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
        .slice(0, 20)
        .map((item, idx) => ({
          id: sanitizeText(String(item.id ?? `fund-${idx}`), 40) || `fund-${idx}`,
          name: sanitizeText(String(item.name ?? ''), 48),
          amount: sanitizeAmount(Number(item.amount ?? 0)),
        }))
        .filter((item) => item.name.length > 0)
    : [];

  const VALID_TEMPLATE_TYPES = new Set<string>(['friends', 'family', 'others']);
  const guests = Array.isArray(obj.guests)
    ? obj.guests
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
        .slice(0, 1200)
        .map((item, idx) => ({
          id: sanitizeText(String(item.id ?? `guest-${idx}`), 40) || `guest-${idx}`,
          name: sanitizeText(String(item.name ?? ''), 70),
          inviteName: sanitizeText(String(item.inviteName ?? item.name ?? ''), 80),
          tag: sanitizeText(String(item.tag ?? 'Other'), 40) || 'Other',
          phone: item.phone ? sanitizeText(String(item.phone), 32) : undefined,
          address: item.address ? sanitizeText(String(item.address), 160) : undefined,
          saveTheDateSent: Boolean(item.saveTheDateSent),
          inviteSent: Boolean(item.inviteSent),
          rsvp: (['pending', 'attending', 'declined'].includes(String(item.rsvp))
            ? String(item.rsvp)
            : 'pending') as 'pending' | 'attending' | 'declined',
          accommodations: item.accommodations ? sanitizeText(String(item.accommodations), 80) : undefined,
          giftSent: Boolean(item.giftSent),
          templateType: (VALID_TEMPLATE_TYPES.has(String(item.templateType))
            ? String(item.templateType)
            : 'friends') as ChatTemplateType,
        }))
        .filter((item) => item.name.length > 0)
    : [];

  const defaultChat = getDefaultChatConfig();
  const rawChat = (obj.chatConfig && typeof obj.chatConfig === 'object'
    ? (obj.chatConfig as Record<string, unknown>)
    : {}) as Record<string, unknown>;
  const rawTemplates = (rawChat.templates && typeof rawChat.templates === 'object'
    ? (rawChat.templates as Record<string, unknown>)
    : {}) as Record<string, unknown>;
  const chatConfig = {
    masterInviteUrl: sanitizeHttpUrl(rawChat.masterInviteUrl),
    templates: {
      friends: sanitizeText(String(rawTemplates.friends ?? defaultChat.templates.friends), 500) || defaultChat.templates.friends,
      family: sanitizeText(String(rawTemplates.family ?? defaultChat.templates.family), 500) || defaultChat.templates.family,
      others: sanitizeText(String(rawTemplates.others ?? defaultChat.templates.others), 500) || defaultChat.templates.others,
    },
  };

  const defaultHoneymoon = getDefaultHoneymoonPlan();
  const rawHm = (obj.honeymoon && typeof obj.honeymoon === 'object'
    ? (obj.honeymoon as Record<string, unknown>)
    : {}) as Record<string, unknown>;
  const honeymoon = {
    startDate: typeof rawHm.startDate === 'string' && isValidIsoDate(rawHm.startDate) ? rawHm.startDate : '',
    endDate: typeof rawHm.endDate === 'string' && isValidIsoDate(rawHm.endDate) ? rawHm.endDate : '',
    budgetPlan:
      typeof rawHm.budgetPlan === 'number'
        ? sanitizeAmount(rawHm.budgetPlan)
        : defaultHoneymoon.budgetPlan,
    items: Array.isArray(rawHm.items)
      ? rawHm.items
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
          .slice(0, 200)
          .map((item, idx) => ({
            id: sanitizeText(String(item.id ?? `hm-${idx}`), 40) || `hm-${idx}`,
            date: typeof item.date === 'string' && isValidIsoDate(item.date) ? item.date : '',
            time: typeof item.time === 'string' && isValidTime24(item.time) ? item.time : '10:00',
            category: sanitizeText(String(item.category ?? 'Activity'), 40) || 'Activity',
            location: sanitizeText(String(item.location ?? ''), 80),
            details: sanitizeText(String(item.details ?? ''), 160),
            estimatedCost: sanitizeAmount(Number(item.estimatedCost ?? 0)),
            actualCost: sanitizeAmount(Number(item.actualCost ?? 0)),
            status: (['planned', 'deposit', 'paid'].includes(String(item.status))
              ? String(item.status)
              : 'planned') as 'planned' | 'deposit' | 'paid',
          }))
          .filter((item) => item.details.length > 0 || item.location.length > 0)
      : [],
    accommodations: Array.isArray(rawHm.accommodations)
      ? rawHm.accommodations
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
          .slice(0, 30)
          .map((item, idx) => ({
            id: sanitizeText(String(item.id ?? `acc-${idx}`), 40) || `acc-${idx}`,
            name: sanitizeText(String(item.name ?? ''), 80),
            phone: item.phone ? sanitizeText(String(item.phone), 32) : undefined,
            email: item.email ? sanitizeText(String(item.email), 80) : undefined,
            website: sanitizeHttpUrl(item.website) || undefined,
            priceTotal: sanitizeAmount(Number(item.priceTotal ?? 0)),
            bookingDate: typeof item.bookingDate === 'string' && isValidIsoDate(item.bookingDate) ? item.bookingDate : '',
            duration: sanitizeText(String(item.duration ?? ''), 40),
            status: (['shortlisted', 'booked', 'paid'].includes(String(item.status))
              ? String(item.status)
              : 'shortlisted') as 'shortlisted' | 'booked' | 'paid',
            bookingRef: item.bookingRef ? sanitizeText(String(item.bookingRef), 60) : undefined,
            notes: item.notes ? sanitizeMultilineText(String(item.notes), 600) : undefined,
          }))
          .filter((item) => item.name.length > 0)
      : [],
  };

  const VALID_MOOD_CATS = new Set<string>(['venue', 'attire', 'decor', 'makeup', 'photo', 'other']);
  const moodboard = Array.isArray(obj.moodboard)
    ? obj.moodboard
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
        .slice(0, 60)
        .map((item, idx) => ({
          id: sanitizeText(String(item.id ?? `mood-${idx}`), 40) || `mood-${idx}`,
          title: sanitizeText(String(item.title ?? ''), 70),
          category: (VALID_MOOD_CATS.has(String(item.category))
            ? String(item.category)
            : 'other') as MoodboardCategory,
          notes: item.notes ? sanitizeMultilineText(String(item.notes), 600) : undefined,
          imageDataUrl: isSafeAvatarDataUrl(item.imageDataUrl) ? item.imageDataUrl : undefined,
        }))
        .filter((item) => item.title.length > 0 || Boolean(item.imageDataUrl))
    : [];

  const vendorDirectory = Array.isArray(obj.vendorDirectory)
    ? obj.vendorDirectory
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
        .slice(0, 300)
        .map((item, idx) => ({
          id: sanitizeText(String(item.id ?? `dir-${idx}`), 40) || `dir-${idx}`,
          name: sanitizeText(String(item.name ?? ''), 70),
          category: ([
            'photography',
            'venue',
            'catering',
            'attire',
            'florist',
            'music',
            'makeup',
            'planner',
            'other',
          ].includes(String(item.category))
            ? String(item.category)
            : 'other') as WeddingPlanState['vendors'][number]['category'],
          region: sanitizeText(String(item.region ?? 'General'), 48) || 'General',
          services: item.services ? sanitizeMultilineText(String(item.services), 1500) : undefined,
          contact: item.contact ? sanitizeText(String(item.contact), 80) : undefined,
          instagram: item.instagram ? sanitizeText(String(item.instagram), 80) : undefined,
          website: sanitizeHttpUrl(item.website) || undefined,
          address: item.address ? sanitizeText(String(item.address), 160) : undefined,
        }))
        .filter((item) => item.name.length > 0)
    : [];

  return {
    version: 1,
    onboarded: obj.onboarded,
    profile: {
      partner1Name,
      partner2Name,
      weddingDate,
      weddingTime,
      location,
      venueName,
      currency: isValidCurrency(p.currency) ? p.currency : 'IDR',
      language: isValidLanguage(p.language) ? p.language : undefined,
      totalBudget: sanitizeAmount(Number(p.totalBudget ?? 0)),
      sceneTheme: isValidSceneTheme(p.sceneTheme) ? p.sceneTheme : 'sunset-beach',
      appearance: {
        partner1Hair: isValidHairTone(appObj.partner1Hair) ? appObj.partner1Hair : 'ebony',
        partner1HairStyle: isValidHairStyle(appObj.partner1HairStyle)
          ? appObj.partner1HairStyle
          : 'textured',
        partner1Outfit: isValidOutfitStyle(appObj.partner1Outfit) ? appObj.partner1Outfit : 'slate-suit',
        partner1Accessory: isValidAccessory(appObj.partner1Accessory)
          ? appObj.partner1Accessory
          : 'bowtie-rose',
        partner2Hair: isValidHairTone(appObj.partner2Hair) ? appObj.partner2Hair : 'chestnut',
        partner2HairStyle: isValidHairStyle(appObj.partner2HairStyle)
          ? appObj.partner2HairStyle
          : 'long-flow',
        partner2Outfit: isValidOutfitStyle(appObj.partner2Outfit) ? appObj.partner2Outfit : 'pearl-gown',
        partner2Accessory: isValidAccessory(appObj.partner2Accessory)
          ? appObj.partner2Accessory
          : 'tiara',
        partner1Skin: isValidSkinTone(appObj.partner1Skin) ? appObj.partner1Skin : 'warm',
        partner2Skin: isValidSkinTone(appObj.partner2Skin) ? appObj.partner2Skin : 'warm',
        companion: isValidCompanion(appObj.companion) ? appObj.companion : 'none',
        lighting: isValidSceneLighting(appObj.lighting) ? appObj.lighting : 'auto',
      },
      avatarDataUrl: isSafeAvatarDataUrl(p.avatarDataUrl) ? p.avatarDataUrl : undefined,
    },
    checklist,
    vendors,
    expenses,
    events,
    savingTarget:
      typeof obj.savingTarget === 'number' && obj.savingTarget > 0
        ? sanitizeAmount(obj.savingTarget)
        : undefined,
    savingStartingBalance:
      typeof obj.savingStartingBalance === 'number' && obj.savingStartingBalance >= 0
        ? sanitizeAmount(obj.savingStartingBalance)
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
