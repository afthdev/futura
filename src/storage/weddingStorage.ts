import {
  getDefaultChatConfig,
  getDefaultHoneymoonPlan,
  getDefaultProfile,
} from '../data/presets';
import type { WeddingPlanState } from '../types/wedding';
import { validateImportedPlan } from '../utils/validation';

const STORAGE_KEY = 'futura.wedding.plan.v1';

// TODO(security): Futura is a 100% client-side offline-first PWA with no backend or auth tokens;
// localStorage stores only user-authored wedding planning data (never credentials or session tokens).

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

export function loadWeddingPlan(): WeddingPlanState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyWeddingState();
    const parsed: unknown = JSON.parse(raw);
    const validated = validateImportedPlan(parsed);
    return validated ?? createEmptyWeddingState();
  } catch {
    return createEmptyWeddingState();
  }
}

export function saveWeddingPlan(state: WeddingPlanState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully in private browsing modes.
  }
}

export function clearWeddingPlan(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage access errors gracefully.
  }
}
