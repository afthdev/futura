import type { AppTab } from '../types/wedding';

export interface RouteState {
  tab: AppTab;
  subTab?: string;
}

const VALID_TABS: ReadonlySet<AppTab> = new Set<AppTab>([
  'home',
  'checklist',
  'calendar',
  'budget',
  'vendors',
  'guests',
  'honeymoon',
  'moodboard',
]);

const VALID_SUBTABS: Partial<Record<AppTab, ReadonlySet<string>>> = {
  checklist: new Set(['list', 'documents', 'timeline']),
  budget: new Set(['overview', 'sections', 'saving']),
  vendors: new Set(['list', 'compare', 'directory']),
  guests: new Set(['list', 'chat']),
};

export function sanitizeRoute(tab: unknown, subTab?: unknown): RouteState {
  if (typeof tab !== 'string' || !VALID_TABS.has(tab as AppTab)) {
    return { tab: 'home' };
  }
  const safeTab = tab as AppTab;
  const allowedSubs = VALID_SUBTABS[safeTab];
  if (typeof subTab === 'string' && allowedSubs?.has(subTab)) {
    return { tab: safeTab, subTab };
  }
  return { tab: safeTab };
}

export function parseHashRoute(hash: string): RouteState {
  const cleaned = hash.replace(/^#\/?/, '').trim();
  if (!cleaned) {
    return { tab: 'home' };
  }
  const [rawTab, rawSubTab] = cleaned.split('/');
  return sanitizeRoute(rawTab, rawSubTab);
}

export function formatHashRoute(route: RouteState): string {
  const safe = sanitizeRoute(route.tab, route.subTab);
  if (safe.tab === 'home') {
    return '';
  }
  return safe.subTab ? `#/${safe.tab}/${safe.subTab}` : `#/${safe.tab}`;
}

export function readCurrentRoute(): RouteState {
  if (typeof window === 'undefined') {
    return { tab: 'home' };
  }
  return parseHashRoute(window.location.hash);
}

export function syncHashRoute(route: RouteState, mode: 'push' | 'replace' = 'push'): void {
  if (typeof window === 'undefined') return;
  const nextHash = formatHashRoute(route);
  const currentHash = window.location.hash;
  if (nextHash === currentHash) return;

  const baseUrl = `${window.location.pathname}${window.location.search}`;
  const targetUrl = nextHash ? `${baseUrl}${nextHash}` : baseUrl;

  if (mode === 'replace') {
    window.history.replaceState(null, '', targetUrl);
  } else {
    window.history.pushState(null, '', targetUrl);
  }
}
