import { CURRENCIES } from '../data/presets';
import { MONTHS_SHORT_BY_LANG } from '../i18n/translations';
import type {
  AttentionItem,
  CurrencyCode,
  LanguageCode,
  WeddingPlanState,
} from '../types/wedding';

export function parseLocalDate(isoDate: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDaysUntil(isoDate: string, referenceNow: Date = new Date()): number | null {
  const target = parseLocalDate(isoDate);
  if (!target) return null;
  const today = new Date(
    referenceNow.getFullYear(),
    referenceNow.getMonth(),
    referenceNow.getDate()
  );
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / 86_400_000);
}

export function formatShortDate(isoDate: string, lang: LanguageCode = 'en'): string {
  const date = parseLocalDate(isoDate);
  if (!date) return isoDate;
  const months = MONTHS_SHORT_BY_LANG[lang] ?? MONTHS_SHORT_BY_LANG.en;
  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatTime12h(time24: string, lang: LanguageCode = 'en'): string {
  const match = /^(\d{2}):(\d{2})$/.exec(time24.trim());
  if (!match) return time24;
  const hours = Number(match[1]);
  const minutes = match[2];
  if (hours > 23 || Number(minutes) > 59) return time24;
  if (lang === 'id') {
    return `${String(hours).padStart(2, '0')}:${minutes} WIB`;
  }
  const period = hours >= 12 ? 'PM' : 'AM';
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${h12}:${minutes} ${period}`;
}

export function formatNumber(value: number, currency: CurrencyCode = 'IDR'): string {
  const cfg = CURRENCIES[currency] ?? CURRENCIES.IDR;
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat(cfg.locale, {
    maximumFractionDigits: 0,
  }).format(Math.round(safe));
}

export function formatCurrency(amount: number, currency: CurrencyCode): string {
  const cfg = CURRENCIES[currency] ?? CURRENCIES.IDR;
  const safe = Number.isFinite(amount) ? amount : 0;
  const abs = Math.abs(safe);
  const sign = safe < 0 ? '-' : '';
  const formatted = new Intl.NumberFormat(cfg.locale, {
    minimumFractionDigits: cfg.decimals,
    maximumFractionDigits: cfg.decimals,
  }).format(abs);

  if (cfg.symbol === '$' || cfg.symbol === '€' || cfg.symbol === '£' || cfg.symbol === '¥') {
    return `${sign}${cfg.symbol}${formatted}`;
  }
  return `${sign}${cfg.symbol} ${formatted}`;
}

/**
 * Formats a numeric string for live input display using the active currency's separators.
 * Examples:
 * - IDR: 150000000 -> "150.000.000"
 * - MYR/USD: 50000.5 -> "50,000.5"
 */
export function formatAmountForInput(value: number, currency: CurrencyCode): string {
  if (!Number.isFinite(value) || value <= 0) return '';
  const cfg = CURRENCIES[currency] ?? CURRENCIES.IDR;
  if (cfg.decimals === 0) {
    return new Intl.NumberFormat(cfg.locale, {
      maximumFractionDigits: 0,
    }).format(Math.round(value));
  }
  const hasFraction = Math.abs(value - Math.trunc(value)) > 0.0001;
  return new Intl.NumberFormat(cfg.locale, {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: cfg.decimals,
  }).format(value);
}

/**
 * Parses a user-typed formatted money string according to the active currency's decimal rules.
 */
export function parseFormattedAmount(raw: string, currency: CurrencyCode): number {
  const cfg = CURRENCIES[currency] ?? CURRENCIES.IDR;
  const trimmed = raw.trim();
  if (!trimmed) return 0;

  if (cfg.decimals === 0) {
    const digitsOnly = trimmed.replace(/\D/g, '');
    if (!digitsOnly) return 0;
    const parsed = Number(digitsOnly);
    return Number.isFinite(parsed) ? Math.min(parsed, 999_999_999_999) : 0;
  }

  // Allow digits + decimal dot (strip thousands commas and symbols)
  const cleaned = trimmed.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  const normalized =
    parts.length > 1 ? `${parts[0]}.${parts.slice(1).join('').slice(0, cfg.decimals)}` : parts[0];
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.min(parsed, 999_999_999_999);
}

/**
 * Masks PII contact info (emails or phone numbers) for safe display in summary cards.
 */
export function maskContact(raw?: string): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.includes('@')) {
    const [local, domain] = trimmed.split('@');
    const visible = local.slice(0, 1) || '*';
    return `${visible}***@${domain ?? '***'}`;
  }
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length >= 6) {
    return `***-***-${digits.slice(-4)}`;
  }
  if (trimmed.length <= 3) return '***';
  return `${trimmed.slice(0, 2)}***`;
}

export function computeBudgetSummary(state: WeddingPlanState) {
  const totalBudget = Math.max(0, state.profile.totalBudget);
  const usedAmount = state.expenses
    .filter((item) => item.status === 'paid' || item.status === 'deposit')
    .reduce((sum, item) => sum + Math.max(0, item.amount), 0);
  const plannedAmount = state.expenses
    .filter((item) => item.status === 'planned')
    .reduce((sum, item) => sum + Math.max(0, item.amount), 0);
  const remainingAmount = totalBudget - usedAmount;
  const percentUsed =
    totalBudget > 0 ? Math.min(100, Math.round((usedAmount / totalBudget) * 100)) : 0;

  return {
    totalBudget,
    usedAmount,
    plannedAmount,
    remainingAmount,
    percentUsed,
    isOverBudget: totalBudget > 0 && usedAmount > totalBudget,
  };
}

export function computeAttentionItems(
  state: WeddingPlanState,
  referenceNow: Date = new Date(),
  lang: LanguageCode = 'en'
): AttentionItem[] {
  const items: AttentionItem[] = [];
  const isId = lang === 'id';

  for (const vendor of state.vendors) {
    if (vendor.status === 'awaiting') {
      items.push({
        id: `attn-vendor-${vendor.id}`,
        kind: 'vendor-awaiting',
        title: isId ? 'Menunggu respons vendor' : 'Awaiting vendor response',
        subtitle: vendor.name,
        targetTab: 'vendors',
        targetId: vendor.id,
        urgent: false,
      });
    }
  }

  const openTasks = state.checklist
    .filter((task) => !task.done && task.dueDate)
    .map((task) => ({
      task,
      days: getDaysUntil(task.dueDate, referenceNow),
    }))
    .filter((entry): entry is { task: typeof entry.task; days: number } => entry.days !== null)
    .sort((a, b) => a.days - b.days);

  for (const { task, days } of openTasks) {
    if (days < 0) {
      items.push({
        id: `attn-overdue-${task.id}`,
        kind: 'task-overdue',
        title: task.title,
        subtitle: `${isId ? 'Terlewat' : 'Overdue'} · ${formatShortDate(task.dueDate, lang)}`,
        targetTab: 'checklist',
        targetId: task.id,
        urgent: true,
      });
    } else if (days <= 14) {
      const label =
        days === 0
          ? isId
            ? 'Jatuh tempo hari ini'
            : 'Due today'
          : days === 1
            ? isId
              ? 'Jatuh tempo besok'
              : 'Due tomorrow'
            : isId
              ? `${days} hari lagi`
              : `Due in ${days}d`;
      items.push({
        id: `attn-soon-${task.id}`,
        kind: 'task-soon',
        title: task.title,
        subtitle: `${label} · ${formatShortDate(task.dueDate, lang)}`,
        targetTab: 'checklist',
        targetId: task.id,
        urgent: days <= 3,
      });
    }
  }

  const budget = computeBudgetSummary(state);
  if (budget.isOverBudget) {
    items.push({
      id: 'attn-budget-over',
      kind: 'budget-alert',
      title: isId ? 'Anggaran pernikahan terlampaui' : 'Wedding budget exceeded',
      subtitle: isId
        ? `${formatCurrency(budget.usedAmount, state.profile.currency)} terpakai dari ${formatCurrency(
            budget.totalBudget,
            state.profile.currency
          )}`
        : `${formatCurrency(budget.usedAmount, state.profile.currency)} used of ${formatCurrency(
            budget.totalBudget,
            state.profile.currency
          )}`,
      targetTab: 'budget',
      urgent: true,
    });
  }

  return items.slice(0, 5);
}

export function computeSavingSummary(state: WeddingPlanState) {
  const target = Math.max(0, state.savingTarget ?? state.profile.totalBudget);
  const starting = Math.max(0, state.savingStartingBalance ?? 0);
  const entries = state.savings ?? [];
  const totalDeposited = entries
    .filter((entry) => entry.kind === 'deposit')
    .reduce((sum, entry) => sum + Math.max(0, entry.amount), 0);
  const totalWithdrawn = entries
    .filter((entry) => entry.kind === 'withdraw')
    .reduce((sum, entry) => sum + Math.max(0, entry.amount), 0);
  const currentSaved = Math.max(0, starting + totalDeposited - totalWithdrawn);
  const remaining = target - currentSaved;
  const percentSaved = target > 0 ? Math.min(100, Math.round((currentSaved / target) * 100)) : 0;

  return {
    target,
    starting,
    totalDeposited,
    totalWithdrawn,
    currentSaved,
    remaining,
    percentSaved,
  };
}

export function computeGuestSummary(state: WeddingPlanState) {
  const guests = state.guests ?? [];
  const total = guests.length;
  const inviteSent = guests.filter((g) => g.inviteSent).length;
  const confirmed = guests.filter((g) => g.rsvp === 'attending').length;
  const declined = guests.filter((g) => g.rsvp === 'declined').length;
  return { total, inviteSent, confirmed, declined };
}

export function buildPersonalInviteLink(masterUrl: string, inviteName: string): string {
  const trimmed = masterUrl.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    if (inviteName.trim()) {
      parsed.searchParams.set('to', inviteName.trim());
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

export function buildWhatsAppUrl(rawPhone: string, message: string): string {
  let digits = rawPhone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    digits = `62${digits.slice(1)}`;
  }
  if (digits.length < 7 || digits.length > 16) return '';
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function computeDateSpanDays(startIso: string, endIso: string): number | null {
  const start = parseLocalDate(startIso);
  const end = parseLocalDate(endIso);
  if (!start || !end || end < start) return null;
  return Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
}

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function maskEmail(rawEmail: string): string {
  const trimmed = rawEmail.trim();
  const atIndex = trimmed.indexOf('@');
  if (atIndex <= 0 || atIndex === trimmed.length - 1) return '***';
  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1);
  const visible = local.length <= 2 ? local[0] : local.slice(0, 2);
  return `${visible}***@${domain}`;
}
