import { useEffect, useRef, useState } from 'react';
import {
  checkSession,
  fetchServerPlan,
  logoutSession,
  saveServerPlan,
  UnauthorizedError,
  type AuthUser,
} from './api/client';
import { SCENE_THEMES } from './data/presets';
import { I18nProvider, useI18n } from './i18n/I18nContext';
import { AuthGate } from './components/AuthGate';
import { BottomNav } from './components/BottomNav';
import { BudgetView } from './components/BudgetView';
import { CalendarView } from './components/CalendarView';
import { ChecklistView } from './components/ChecklistView';
import { GuestsView } from './components/GuestsView';
import { HomeView } from './components/HomeView';
import { HoneymoonView } from './components/HoneymoonView';
import { HowToModal } from './components/HowToModal';
import { MoodboardView } from './components/MoodboardView';
import { OnboardingWizard } from './components/OnboardingWizard';
import { PlannerMenuModal, type DirectoryDestination } from './components/PlannerMenuModal';
import { SettingsModal, type SettingsTab } from './components/SettingsModal';
import { VendorsView } from './components/VendorsView';
import {
  clearGuestWeddingPlan,
  clearWeddingPlan,
  createEmptyWeddingState,
  getLastCachedUserId,
  loadGuestWeddingPlan,
  loadInitialWeddingPlan,
  loadWeddingPlan,
  saveWeddingPlan,
  setLastCachedUserId,
} from './storage/weddingStorage';
import type { AppTab, WeddingPlanState, WeddingProfile } from './types/wedding';
import {
  readCurrentRoute,
  sanitizeRoute,
  syncHashRoute,
  type RouteState,
} from './utils/navigation';
import { validateImportedPlan } from './utils/validation';

export function App() {
  const [plan, setPlan] = useState<WeddingPlanState>(() => loadInitialWeddingPlan());
  return (
    <I18nProvider initialLang={plan.profile.language}>
      <AppInner plan={plan} setPlan={setPlan} />
    </I18nProvider>
  );
}

function AppInner({
  plan,
  setPlan,
}: {
  plan: WeddingPlanState;
  setPlan: React.Dispatch<React.SetStateAction<WeddingPlanState>>;
}) {
  const { L } = useI18n();
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [reloginRequired, setReloginRequired] = useState(false);
  const [serverReady, setServerReady] = useState(false);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const lastSessionVerifyRef = useRef<number>(Date.now());
  const initialOnboardedRef = useRef<boolean>(plan.onboarded);

  const [route, setRoute] = useState<RouteState>(() => readCurrentRoute());
  const activeTab = route.tab;
  const requestedSubTab = route.subTab;

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('wedding');
  const [menuOpen, setMenuOpen] = useState(false);
  const [howToOpen, setHowToOpen] = useState(false);
  const [navPulse, setNavPulse] = useState(0);
  const [showPhoneNumbers, setShowPhoneNumbers] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);
  const syncTimer = useRef<number | null>(null);
  const skipNextSync = useRef(false);
  const pendingSyncPlanRef = useRef<WeddingPlanState | null>(null);

  function scrollToTop() {
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      try {
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      } catch {
        // Fallback for environments without ScrollToOptions support
      }
    }
  }

  useEffect(() => {
    const theme = plan.profile.sceneTheme || 'sunset-beach';
    document.documentElement.dataset.theme = theme;
    const themeMeta = SCENE_THEMES.find((s) => s.id === theme);
    const metaTag = document.querySelector('meta[name="theme-color"]');
    if (metaTag && themeMeta) {
      metaTag.setAttribute('content', themeMeta.previewSwatches[0]);
    }
  }, [plan.profile.sceneTheme]);

  useEffect(() => {
    function handleLocationSync() {
      const next = readCurrentRoute();
      setRoute((prev) =>
        prev.tab === next.tab && prev.subTab === next.subTab ? prev : next
      );
    }
    window.addEventListener('hashchange', handleLocationSync);
    window.addEventListener('popstate', handleLocationSync);
    return () => {
      window.removeEventListener('hashchange', handleLocationSync);
      window.removeEventListener('popstate', handleLocationSync);
    };
  }, []);

  function requireRelogin(showNotice = true) {
    if (syncTimer.current !== null) {
      window.clearTimeout(syncTimer.current);
      syncTimer.current = null;
    }
    setLastCachedUserId(null);
    setAuthUser(null);
    setServerReady(false);
    setSettingsOpen(false);
    setMenuOpen(false);
    setHowToOpen(false);
    skipNextSync.current = true;
    setPlan(createEmptyWeddingState());
    updateRoute({ tab: 'home' }, 'replace');
    setReloginRequired(true);
    setLoginOpen(true);
    if (showNotice) {
      showToast(
        L(
          'Session expired — please sign in again',
          'Sesi berakhir — silakan masuk kembali'
        )
      );
    }
  }

  useEffect(() => {
    let cancelled = false;

    const urlParams = new URLSearchParams(window.location.search);
    const oauthError = urlParams.get('error');
    if (oauthError) {
      urlParams.delete('error');
      urlParams.delete('error_description');
      const nextSearch = urlParams.toString();
      const cleanUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
      window.history.replaceState(null, '', cleanUrl);
      setLoginOpen(true);
      showToast(L('Google sign-in could not be completed', 'Masuk dengan Google tidak dapat diselesaikan'));
    }

    checkSession()
      .then(async (sessionResult) => {
        if (cancelled) return;
        lastSessionVerifyRef.current = Date.now();
        if (sessionResult.status === 'authenticated') {
          const user = sessionResult.user;
          setAuthUser(user);
          setLastCachedUserId(user.id);
          setReloginRequired(false);
          setLoginOpen(false);
          try {
            const remotePlan = await fetchServerPlan();
            if (cancelled) return;
            const safeRemote = remotePlan ? validateImportedPlan(remotePlan) : null;
            if (safeRemote) {
              skipNextSync.current = true;
              saveWeddingPlan(safeRemote, user.id);
              setPlan(safeRemote);
            } else {
              const cachedUserPlan = loadWeddingPlan(user.id);
              const guestPlan = loadGuestWeddingPlan();
              const candidate = cachedUserPlan.onboarded
                ? cachedUserPlan
                : guestPlan?.onboarded
                  ? guestPlan
                  : null;
              if (candidate) {
                skipNextSync.current = true;
                saveWeddingPlan(candidate, user.id);
                setPlan(candidate);
                await saveServerPlan(candidate);
                if (guestPlan?.onboarded) {
                  clearGuestWeddingPlan();
                }
              } else {
                skipNextSync.current = true;
                setPlan(createEmptyWeddingState());
              }
            }
          } catch (err) {
            if (cancelled) return;
            if (err instanceof UnauthorizedError) {
              requireRelogin(true);
              return;
            }
            // Keep user-scoped local cache if initial fetch fails due to transient error
            const fallback = loadWeddingPlan(user.id);
            if (fallback.onboarded) {
              skipNextSync.current = true;
              setPlan(fallback);
            }
          }
          if (!cancelled) {
            setServerReady(true);
          }
        } else if (sessionResult.status === 'unauthenticated') {
          const expiredUserId = getLastCachedUserId();
          if (expiredUserId || initialOnboardedRef.current) {
            // Backend is online and explicitly reports no active session while viewing a plan:
            // require re-login at the first view (Sign In page) instead of showing "Profile".
            requireRelogin(true);
          } else {
            setAuthUser(null);
            setServerReady(false);
          }
        }
        // When status === 'offline', initial state already runs in local PWA mode.
      })
      .finally(() => {
        if (!cancelled) {
          setIsBootstrapping(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Re-validate session when the user returns to an idle/backgrounded tab
  useEffect(() => {
    if (!authUser) return;
    let active = true;

    async function revalidateOnResume() {
      if (!active) return;
      if (document.visibilityState === 'hidden') return;
      if (Date.now() - lastSessionVerifyRef.current < 30_000) return;
      lastSessionVerifyRef.current = Date.now();
      const result = await checkSession();
      if (!active) return;
      if (result.status === 'unauthenticated') {
        requireRelogin(true);
      }
    }

    window.addEventListener('focus', revalidateOnResume);
    document.addEventListener('visibilitychange', revalidateOnResume);
    return () => {
      active = false;
      window.removeEventListener('focus', revalidateOnResume);
      document.removeEventListener('visibilitychange', revalidateOnResume);
    };
  }, [authUser]);

  useEffect(() => {
    if (plan.onboarded) {
      const cachedUserId = getLastCachedUserId();
      if (authUser?.id) {
        saveWeddingPlan(plan, authUser.id);
      } else if (!cachedUserId) {
        saveWeddingPlan(plan);
      }
    }
    if (!authUser || !serverReady || !plan.onboarded) return;
    if (skipNextSync.current) {
      skipNextSync.current = false;
      return;
    }
    if (syncTimer.current !== null) {
      window.clearTimeout(syncTimer.current);
    }
    pendingSyncPlanRef.current = plan;
    syncTimer.current = window.setTimeout(() => {
      syncTimer.current = null;
      const toSync = pendingSyncPlanRef.current;
      if (!toSync) return;
      setIsSyncing(true);
      saveServerPlan(toSync)
        .then(() => {
          if (pendingSyncPlanRef.current === toSync) {
            pendingSyncPlanRef.current = null;
          }
        })
        .catch((err) => {
          if (err instanceof UnauthorizedError) {
            pendingSyncPlanRef.current = null;
            requireRelogin(true);
          } else {
            showToast(
              L(
                'Saved locally — cloud sync will retry automatically.',
                'Tersimpan lokal — sinkronisasi cloud akan dicoba ulang otomatis.'
              )
            );
          }
        })
        .finally(() => {
          setIsSyncing(false);
        });
    }, 350);
  }, [plan, authUser, serverReady, isBootstrapping]);

  // Flush any pending cloud save immediately on tab close/reload or retry when back online
  useEffect(() => {
    if (!authUser || !serverReady) return;

    function flushPending(useKeepalive: boolean) {
      const pending = pendingSyncPlanRef.current;
      if (!pending || !pending.onboarded) return;
      if (syncTimer.current !== null) {
        window.clearTimeout(syncTimer.current);
        syncTimer.current = null;
      }
      saveServerPlan(pending, { keepalive: useKeepalive })
        .then(() => {
          if (pendingSyncPlanRef.current === pending) {
            pendingSyncPlanRef.current = null;
          }
        })
        .catch((err) => {
          if (err instanceof UnauthorizedError) {
            pendingSyncPlanRef.current = null;
            requireRelogin(true);
          }
        });
    }

    function handlePageHide() {
      flushPending(true);
    }
    function handleVisibilityChange() {
      if (document.visibilityState === 'hidden') {
        flushPending(true);
      } else if (pendingSyncPlanRef.current) {
        flushPending(false);
      }
    }
    function handleOnline() {
      if (pendingSyncPlanRef.current) {
        flushPending(false);
      }
    }

    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('online', handleOnline);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [authUser, serverReady]);

  useEffect(() => {
    return () => {
      if (toastTimer.current !== null) {
        window.clearTimeout(toastTimer.current);
      }
      if (syncTimer.current !== null) {
        window.clearTimeout(syncTimer.current);
      }
    };
  }, []);

  function showToast(message: string) {
    setToast(message);
    if (toastTimer.current !== null) {
      window.clearTimeout(toastTimer.current);
    }
    toastTimer.current = window.setTimeout(() => {
      setToast(null);
    }, 2400);
  }

  function openSettingsModal(initial: SettingsTab = 'wedding') {
    setSettingsTab(initial);
    setSettingsOpen(true);
  }

  function updateRoute(next: RouteState, mode: 'push' | 'replace' = 'push') {
    const safe = sanitizeRoute(next.tab, next.subTab);
    setRoute(safe);
    syncHashRoute(safe, mode);
  }

  async function handleAuthenticated(user: AuthUser) {
    setAuthUser(user);
    setLastCachedUserId(user.id);
    setReloginRequired(false);
    setLoginOpen(false);
    lastSessionVerifyRef.current = Date.now();
    setIsSyncing(true);
    try {
      const remotePlan = await fetchServerPlan();
      const safeRemote = remotePlan ? validateImportedPlan(remotePlan) : null;
      if (safeRemote) {
        skipNextSync.current = true;
        saveWeddingPlan(safeRemote, user.id);
        setPlan(safeRemote);
      } else {
        const cachedUserPlan = loadWeddingPlan(user.id);
        const guestPlan = loadGuestWeddingPlan();
        const candidate = cachedUserPlan.onboarded
          ? cachedUserPlan
          : guestPlan?.onboarded
            ? guestPlan
            : null;
        if (candidate) {
          skipNextSync.current = true;
          saveWeddingPlan(candidate, user.id);
          await saveServerPlan(candidate);
          if (guestPlan?.onboarded) {
            clearGuestWeddingPlan();
          }
          setPlan(candidate);
        } else {
          skipNextSync.current = true;
          setPlan(createEmptyWeddingState());
        }
      }
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        requireRelogin(true);
        return;
      }
      showToast(L('Signed in (local sync fallback)', 'Berhasil masuk (mode lokal)'));
    } finally {
      setIsSyncing(false);
    }
    setServerReady(true);
    showToast(L(`Signed in as ${user.name}`, `Masuk sebagai ${user.name}`));
  }

  async function handleLogout() {
    const previousUserId = authUser?.id ?? getLastCachedUserId();
    await logoutSession();
    clearWeddingPlan(previousUserId);
    clearGuestWeddingPlan();
    setLastCachedUserId(null);
    setAuthUser(null);
    setServerReady(false);
    setPlan(createEmptyWeddingState());
    updateRoute({ tab: 'home' }, 'replace');
    setSettingsOpen(false);
    setReloginRequired(false);
    setLoginOpen(true);
    showToast(L('Signed out', 'Berhasil keluar'));
  }

  function handleNavigate(dest: DirectoryDestination) {
    updateRoute({ tab: dest.tab, subTab: dest.subTab }, 'push');
    setNavPulse((n) => n + 1);
    scrollToTop();
  }

  function handleSelectBottomTab(tab: AppTab) {
    updateRoute({ tab }, 'push');
    setNavPulse((n) => n + 1);
    scrollToTop();
  }

  function handleSubTabChange(tab: AppTab, subTab: string) {
    updateRoute({ tab, subTab }, 'replace');
  }

  function handleCompleteOnboarding(nextPlan: WeddingPlanState) {
    saveWeddingPlan(nextPlan, authUser?.id);
    setPlan(nextPlan);
    updateRoute({ tab: 'home' }, 'replace');
    if (authUser && serverReady) {
      saveServerPlan(nextPlan).catch(() => {});
    }
    showToast(L('Welcome to Futura', 'Selamat datang di Futura'));
  }

  function handleSaveProfile(nextProfile: WeddingProfile) {
    setPlan((prev) => {
      const hasWeddingDayEvent = prev.events.some((evt) => evt.isWeddingDay);
      const nextLocation = nextProfile.venueName
        ? `${nextProfile.venueName}, ${nextProfile.location}`
        : nextProfile.location;
      const nextEvents = hasWeddingDayEvent
        ? prev.events.map((evt) =>
            evt.isWeddingDay
              ? {
                  ...evt,
                  date: nextProfile.weddingDate,
                  time: nextProfile.weddingTime,
                  location: nextLocation,
                }
              : evt
          )
        : [
            {
              id: 'event-wedding-day',
              title: 'D-Day',
              date: nextProfile.weddingDate,
              time: nextProfile.weddingTime,
              location: nextLocation,
              category: 'ceremony' as const,
              isWeddingDay: true,
            },
            ...prev.events,
          ];

      return {
        ...prev,
        profile: nextProfile,
        events: nextEvents,
      };
    });
  }

  function handleResetPlan() {
    clearWeddingPlan(authUser?.id);
    const empty = createEmptyWeddingState();
    setPlan(empty);
    updateRoute({ tab: 'home' }, 'replace');
    if (authUser && serverReady) {
      saveServerPlan(empty).catch(() => {});
    }
    showToast(L('Plan cleared — start fresh', 'Data dihapus — mulai dari awal'));
  }

  const loadingBadgeLabel = isBootstrapping
    ? L('Syncing your plan...', 'Menyinkronkan rencana...')
    : isSyncing
      ? L('Saving changes...', 'Menyimpan perubahan...')
      : null;

  if (!plan.onboarded) {
    return (
      <>
        {toast && (
          <div className="toast-banner" role="status" aria-live="polite">
            {toast}
          </div>
        )}
        {!toast && loadingBadgeLabel && (
          <div className="loading-badge floating-loading-badge" role="status" aria-live="polite">
            <span className="loading-badge-dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <span>{loadingBadgeLabel}</span>
          </div>
        )}
        <OnboardingWizard
          onComplete={handleCompleteOnboarding}
          onOpenAuth={() => setLoginOpen(true)}
        />
        <AuthGate
          open={loginOpen}
          authUser={authUser}
          reloginRequired={reloginRequired}
          onClose={() => {
            setLoginOpen(false);
            setReloginRequired(false);
          }}
          onAuthenticated={handleAuthenticated}
        />
      </>
    );
  }

  return (
    <div className="app-shell" data-theme={plan.profile.sceneTheme}>
      {toast && (
        <div className="toast-banner" role="status" aria-live="polite">
          {toast}
        </div>
      )}
      {!toast && loadingBadgeLabel && (
        <div className="loading-badge floating-loading-badge" role="status" aria-live="polite">
          <span className="loading-badge-dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span>{loadingBadgeLabel}</span>
        </div>
      )}

      <main className="app-container" key={activeTab}>
        {activeTab === 'home' && (
          <HomeView
            plan={plan}
            authUser={authUser}
            sessionLoading={isBootstrapping}
            onNavigate={handleNavigate}
            onOpenAccount={() => openSettingsModal('data')}
            onOpenMenu={() => setMenuOpen(true)}
          />
        )}

        {activeTab === 'checklist' && (
          <ChecklistView
            items={plan.checklist}
            requestedSubTab={requestedSubTab}
            onSubTabChange={(subTab) => handleSubTabChange('checklist', subTab)}
            onChange={(checklist) => setPlan((prev) => ({ ...prev, checklist }))}
            onNotify={showToast}
            onOpenMenu={() => setMenuOpen(true)}
          />
        )}

        {activeTab === 'calendar' && (
          <CalendarView
            weddingDate={plan.profile.weddingDate}
            coupleLabel={`${plan.profile.partner1Name} & ${plan.profile.partner2Name}`}
            events={plan.events}
            onChange={(events) => setPlan((prev) => ({ ...prev, events }))}
            onNotify={showToast}
            onOpenMenu={() => setMenuOpen(true)}
          />
        )}

        {activeTab === 'budget' && (
          <BudgetView
            plan={plan}
            requestedSubTab={requestedSubTab}
            onSubTabChange={(subTab) => handleSubTabChange('budget', subTab)}
            onUpdateExpenses={(expenses) => setPlan((prev) => ({ ...prev, expenses }))}
            onUpdateTotalBudget={(totalBudget) =>
              setPlan((prev) => ({
                ...prev,
                profile: { ...prev.profile, totalBudget },
              }))
            }
            onUpdateSavings={(patch) => setPlan((prev) => ({ ...prev, ...patch }))}
            onNotify={showToast}
            onOpenMenu={() => setMenuOpen(true)}
          />
        )}

        {activeTab === 'vendors' && (
          <VendorsView
            vendors={plan.vendors}
            directory={plan.vendorDirectory ?? []}
            currency={plan.profile.currency}
            requestedSubTab={requestedSubTab}
            onSubTabChange={(subTab) => handleSubTabChange('vendors', subTab)}
            onChange={(vendors) => setPlan((prev) => ({ ...prev, vendors }))}
            onChangeDirectory={(vendorDirectory) =>
              setPlan((prev) => ({ ...prev, vendorDirectory }))
            }
            onNotify={showToast}
            onOpenMenu={() => setMenuOpen(true)}
          />
        )}

        {activeTab === 'guests' && (
          <GuestsView
            guests={plan.guests ?? []}
            chatConfig={plan.chatConfig}
            requestedSubTab={requestedSubTab}
            showPhoneNumbers={showPhoneNumbers}
            onToggleShowPhoneNumbers={() => setShowPhoneNumbers((v) => !v)}
            onSubTabChange={(subTab) => handleSubTabChange('guests', subTab)}
            onUpdateGuests={(guests) => setPlan((prev) => ({ ...prev, guests }))}
            onUpdateChatConfig={(chatConfig) => setPlan((prev) => ({ ...prev, chatConfig }))}
            onNotify={showToast}
            onOpenMenu={() => setMenuOpen(true)}
          />
        )}

        {activeTab === 'honeymoon' && (
          <HoneymoonView
            honeymoon={plan.honeymoon}
            currency={plan.profile.currency}
            showPhoneNumbers={showPhoneNumbers}
            onToggleShowPhoneNumbers={() => setShowPhoneNumbers((v) => !v)}
            onChange={(honeymoon) => setPlan((prev) => ({ ...prev, honeymoon }))}
            onNotify={showToast}
            onOpenMenu={() => setMenuOpen(true)}
          />
        )}

        {activeTab === 'moodboard' && (
          <MoodboardView
            items={plan.moodboard ?? []}
            onChange={(moodboard) => setPlan((prev) => ({ ...prev, moodboard }))}
            onNotify={showToast}
            onOpenMenu={() => setMenuOpen(true)}
          />
        )}
      </main>

      <BottomNav
        activeTab={activeTab}
        appearance={plan.profile.appearance}
        sceneTheme={plan.profile.sceneTheme}
        navPulse={navPulse}
        onSelect={handleSelectBottomTab}
      />

      <PlannerMenuModal
        open={menuOpen}
        activeTab={activeTab}
        onClose={() => setMenuOpen(false)}
        onNavigate={handleNavigate}
        onOpenHowTo={() => setHowToOpen(true)}
        onOpenSettings={() => openSettingsModal('wedding')}
      />

      <HowToModal open={howToOpen} onClose={() => setHowToOpen(false)} />

      <AuthGate
        open={loginOpen}
        authUser={authUser}
        onClose={() => setLoginOpen(false)}
        onAuthenticated={handleAuthenticated}
      />

      {settingsOpen && (
        <SettingsModal
          open={settingsOpen}
          initialTab={settingsTab}
          plan={plan}
          authUser={authUser}
          onClose={() => setSettingsOpen(false)}
          onSaveProfile={handleSaveProfile}
          onImportPlan={(imported) => {
            saveWeddingPlan(imported, authUser?.id);
            setPlan(imported);
            updateRoute({ tab: 'home' }, 'replace');
            if (authUser && serverReady) {
              saveServerPlan(imported).catch(() => {});
            }
          }}
          onResetPlan={handleResetPlan}
          onOpenAuth={() => setLoginOpen(true)}
          onLogout={handleLogout}
          onNotify={showToast}
        />
      )}
    </div>
  );
}

export default App;
