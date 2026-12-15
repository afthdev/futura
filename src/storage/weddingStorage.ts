import {
  getDefaultChatConfig,
  getDefaultHoneymoonPlan,
  getDefaultProfile,
} from '../data/presets';
import type { WeddingPlanState } from '../types/wedding';
import { validateImportedPlan } from '../utils/validation';

const GUEST_STORAGE_KEY = 'futura.wedding.plan.v1';

// TODO(security): localStorage stores only user-authored wedding planning data
// (never credentials or session tokens; authentication relies exclusively on HttpOnly cookies).

function storageKeyForUser(userId?: string | null): string {
  const cleanId = typeof userId === 'string' ? userId.trim() : '';
  return cleanId ? `${GUEST_STORAGE_KEY}.user.${cleanId}` : GUEST_STORAGE_KEY;
}

export function createEmptyWeddingState(): WeddingPlanState {
  return {
    version: 1,
    onboarded: false,
    profile: getDefaultProfile(),
    checklist: [],
    vendors: [],
    expenses: [],
    events: [],
    savingStartingBalance: 0,
    savings: [],
    fundContributors: [],
    guests: [],
    chatConfig: getDefaultChatConfig(),
    honeymoon: getDefaultHoneymoonPlan(),
    moodboard: [],
  };
}

export function loadWeddingPlan(userId?: string | null): WeddingPlanState {
  try {
    const raw = window.localStorage.getItem(storageKeyForUser(userId));
    if (!raw) return createEmptyWeddingState();
    const parsed: unknown = JSON.parse(raw);
    const validated = validateImportedPlan(parsed);
    return validated ?? createEmptyWeddingState();
  } catch {
    return createEmptyWeddingState();
  }
}

export function loadGuestWeddingPlan(): WeddingPlanState | null {
  try {
    const raw = window.localStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return validateImportedPlan(parsed);
  } catch {
    return null;
  }
}

export function saveWeddingPlan(state: WeddingPlanState, userId?: string | null): void {
  try {
    window.localStorage.setItem(storageKeyForUser(userId), JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully in private browsing modes.
  }
}

export function clearWeddingPlan(userId?: string | null): void {
  try {
    window.localStorage.removeItem(storageKeyForUser(userId));
  } catch {
    // Ignore storage access errors gracefully.
  }
}

export function clearGuestWeddingPlan(): void {
  try {
    window.localStorage.removeItem(GUEST_STORAGE_KEY);
  } catch {
    // Ignore storage access errors gracefully.
  }
}
