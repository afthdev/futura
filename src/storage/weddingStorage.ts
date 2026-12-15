import {
  getDefaultChatConfig,
  getDefaultHoneymoonPlan,
  getDefaultProfile,
} from '../data/presets';
import type { WeddingPlanState } from '../types/wedding';
import { validateImportedPlan } from '../utils/validation';

const GUEST_STORAGE_KEY = 'futura.wedding.plan.v1';
const LAST_USER_KEY = 'futura.wedding.lastUserId.v1';

// TODO(security): localStorage stores only user-authored wedding planning data and an opaque
// cache-lookup user ID (never credentials or session tokens; authentication relies exclusively on HttpOnly cookies).

function storageKeyForUser(userId?: string | null): string {
  const cleanId = typeof userId === 'string' ? userId.trim() : '';
  return cleanId ? `${GUEST_STORAGE_KEY}.user.${cleanId}` : GUEST_STORAGE_KEY;
}

export function getLastCachedUserId(): string | null {
  try {
    const raw = window.localStorage.getItem(LAST_USER_KEY);
    return raw && raw.trim() ? raw.trim() : null;
  } catch {
    return null;
  }
}

export function setLastCachedUserId(userId: string | null): void {
  try {
    if (userId && userId.trim()) {
      window.localStorage.setItem(LAST_USER_KEY, userId.trim());
    } else {
      window.localStorage.removeItem(LAST_USER_KEY);
    }
  } catch {
    // Ignore storage access errors gracefully.
  }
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
    vendorDirectory: [],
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

/**
 * Loads the active user's cached plan synchronously on page refresh so authenticated
 * users stay on their exact view without flashing the onboarding/setup screen.
 */
export function loadInitialWeddingPlan(): WeddingPlanState {
  const lastUserId = getLastCachedUserId();
  if (lastUserId) {
    const cached = loadWeddingPlan(lastUserId);
    if (cached.onboarded) return cached;
  }

  // Seamless fallback for sessions cached before lastUserId was introduced
  try {
    const prefix = `${GUEST_STORAGE_KEY}.user.`;
    const userKeys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(prefix)) userKeys.push(k);
    }
    if (userKeys.length === 1) {
      const fallbackUserId = userKeys[0].slice(prefix.length);
      const cached = loadWeddingPlan(fallbackUserId);
      if (cached.onboarded) return cached;
    }
  } catch {
    // Ignore storage enumeration issues gracefully.
  }

  return loadWeddingPlan();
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
    if (userId && userId.trim()) {
      setLastCachedUserId(userId);
    }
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
