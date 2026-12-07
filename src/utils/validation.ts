import { CURRENCIES, HAIR_TONES, OUTFIT_STYLES, SCENE_THEMES } from '../data/presets';
import type {
  CurrencyCode,
  HairTone,
  OutfitStyle,
  SceneTheme,
  WeddingPlanState,
} from '../types/wedding';
import { parseLocalDate } from './formatters';

const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_AVATAR_FILE_BYTES = 3 * 1024 * 1024; // 3 MB upload limit

export function sanitizeText(value: string, maxLength = 80): string {
  return value.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLength);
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

export function isSafeAvatarDataUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  return /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value) && value.length <= 300_000;
}

/**
 * Validates MIME type, size limit, and re-encodes an uploaded image onto a
 * fixed 160x160 canvas (stripping metadata / active payloads) into a safe data URL.
 */
export async function processAvatarUpload(file: File): Promise<string> {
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

  const size = 160;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Image processing is unavailable in this browser.');

  const side = Math.min(img.width, img.height);
  const sx = (img.width - side) / 2;
  const sy = (img.height - side) / 2;
  ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);

  const safeUrl = canvas.toDataURL('image/jpeg', 0.85);
  if (!isSafeAvatarDataUrl(safeUrl)) {
    throw new Error('Processed image exceeded safety limits.');
  }
  return safeUrl;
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

  const checklist = Array.isArray(obj.checklist)
    ? obj.checklist
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
        .slice(0, 300)
        .map((item, idx) => ({
          id: sanitizeText(String(item.id ?? `task-${idx}`), 40) || `task-${idx}`,
          title: sanitizeText(String(item.title ?? ''), 90),
          category: (['venue', 'photography', 'attire', 'catering', 'guests', 'ceremony', 'other'].includes(
            String(item.category)
          )
            ? String(item.category)
            : 'other') as WeddingPlanState['checklist'][number]['category'],
          dueDate: typeof item.dueDate === 'string' && isValidIsoDate(item.dueDate) ? item.dueDate : '',
          done: Boolean(item.done),
          priority: (['low', 'medium', 'high'].includes(String(item.priority))
            ? String(item.priority)
            : 'medium') as WeddingPlanState['checklist'][number]['priority'],
          notes: item.notes ? sanitizeText(String(item.notes), 200) : undefined,
        }))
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
          notes: item.notes ? sanitizeText(String(item.notes), 220) : undefined,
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
          amount: sanitizeAmount(Number(item.amount ?? 0)),
          status: (['paid', 'deposit', 'planned'].includes(String(item.status))
            ? String(item.status)
            : 'paid') as WeddingPlanState['expenses'][number]['status'],
          date: typeof item.date === 'string' && isValidIsoDate(item.date) ? item.date : weddingDate || '2026-12-08',
          vendorName: item.vendorName ? sanitizeText(String(item.vendorName), 70) : undefined,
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
          notes: item.notes ? sanitizeText(String(item.notes), 200) : undefined,
        }))
        .filter((item) => item.title.length > 0)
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
      totalBudget: sanitizeAmount(Number(p.totalBudget ?? 0)),
      sceneTheme: isValidSceneTheme(p.sceneTheme) ? p.sceneTheme : 'sunset-beach',
      appearance: {
        partner1Hair: isValidHairTone(appObj.partner1Hair) ? appObj.partner1Hair : 'ebony',
        partner1Outfit: isValidOutfitStyle(appObj.partner1Outfit) ? appObj.partner1Outfit : 'slate-suit',
        partner2Hair: isValidHairTone(appObj.partner2Hair) ? appObj.partner2Hair : 'chestnut',
        partner2Outfit: isValidOutfitStyle(appObj.partner2Outfit) ? appObj.partner2Outfit : 'pearl-gown',
      },
      avatarDataUrl: isSafeAvatarDataUrl(p.avatarDataUrl) ? p.avatarDataUrl : undefined,
    },
    checklist,
    vendors,
    expenses,
    events,
  };
}
