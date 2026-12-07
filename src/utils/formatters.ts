import { CURRENCIES } from '../data/presets';
import type {
  AttentionItem,
  CurrencyCode,
  WeddingPlanState,
} from '../types/wedding';

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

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

export function formatShortDate(isoDate: string): string {
  const date = parseLocalDate(isoDate);
  if (!date) return isoDate;
  return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatTime12h(time24: string): string {
  const match = /^(\d{2}):(\d{2})$/.exec(time24.trim());
  if (!match) return time24;
  const hours = Number(match[1]);
  const minutes = match[2];
  if (hours > 23 || Number(minutes) > 59) return time24;
  const period = hours >= 12 ? 'PM' : 'AM';
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${h12}:${minutes} ${period}`;
}

export function formatCurrency(amount: number, currency: CurrencyCode): string {
  const cfg = CURRENCIES[currency] ?? CURRENCIES.MYR;
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: cfg.decimals,
    maximumFractionDigits: cfg.decimals,
  }).format(safe);

  if (cfg.symbol === '$' || cfg.symbol === '€' || cfg.symbol === '£' || cfg.symbol === '¥') {
    return `${cfg.symbol}${formatted}`;
  }
  return `${cfg.symbol} ${formatted}`;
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
  referenceNow: Date = new Date()
): AttentionItem[] {
  const items: AttentionItem[] = [];

  for (const vendor of state.vendors) {
    if (vendor.status === 'awaiting') {
      items.push({
        id: `attn-vendor-${vendor.id}`,
        kind: 'vendor-awaiting',
        title: 'Awaiting vendor response',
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
        subtitle: `Overdue · ${formatShortDate(task.dueDate)}`,
        targetTab: 'checklist',
        targetId: task.id,
        urgent: true,
      });
    } else if (days <= 14) {
      const label = days === 0 ? 'Due today' : days === 1 ? 'Due tomorrow' : `Due in ${days}d`;
      items.push({
        id: `attn-soon-${task.id}`,
        kind: 'task-soon',
        title: task.title,
        subtitle: `${label} · ${formatShortDate(task.dueDate)}`,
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
      title: 'Wedding budget exceeded',
      subtitle: `${formatCurrency(budget.usedAmount, state.profile.currency)} used of ${formatCurrency(
        budget.totalBudget,
        state.profile.currency
      )}`,
      targetTab: 'budget',
      urgent: true,
    });
  }

  return items.slice(0, 5);
}

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
