import { useEffect, useRef, useState } from 'react';
import {
  checkSession,
  fetchServerPlan,
  logoutSession,
  saveServerPlan,
  type AuthUser,
} from './api/client';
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
import { SettingsModal } from './components/SettingsModal';
import { VendorsView } from './components/VendorsView';
import {
  clearWeddingPlan,
  createEmptyWeddingState,
  loadWeddingPlan,
  saveWeddingPlan,
} from './storage/weddingStorage';
import type { AppTab, WeddingPlanState, WeddingProfile } from './types/wedding';

export function App() {
  const [plan, setPlan] = useState<WeddingPlanState>(() => loadWeddingPlan());
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authRequired, setAuthRequired] = useState(false);
  const [hasUsers, setHasUsers] = useState(true);
  const [serverReady, setServerReady] = useState(false);

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [requestedSubTab, setRequestedSubTab] = useState<string | undefined>(undefined);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [howToOpen, setHowToOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);
  const syncTimer = useRef<number | null>(null);
  const skipNextSync = useRef(false);

  useEffect(() => {
    let cancelled = false;
    checkSession().then(async (sessionResult) => {
      if (cancelled) return;
      if (sessionResult.status === 'authenticated') {
        setAuthUser(sessionResult.user);
        setAuthRequired(false);
        try {
          const remotePlan = await fetchServerPlan();
          if (cancelled) return;
          if (remotePlan) {
            skipNextSync.current = true;
            saveWeddingPlan(remotePlan);
            setPlan(remotePlan);
          } else {
            const local = loadWeddingPlan();
            if (local.onboarded) {
              await saveServerPlan(local);
            }
          }
        } catch {
          // Keep local cache if initial fetch fails
        }
        setServerReady(true);
      } else if (sessionResult.status === 'unauthenticated') {
        setAuthUser(null);
        setHasUsers(sessionResult.hasUsers);
        setAuthRequired(true);
        setServerReady(false);
      }
      // When status === 'offline', initial state already runs in local PWA mode.
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (plan.onboarded) {
      saveWeddingPlan(plan);
    }
    if (!authUser || !serverReady || !plan.onboarded) return;
    if (skipNextSync.current) {
      skipNextSync.current = false;
      return;
    }
    if (syncTimer.current !== null) {
      window.clearTimeout(syncTimer.current);
    }
    syncTimer.current = window.setTimeout(() => {
      saveServerPlan(plan).catch(() => {
        // Keep local cache; next edit retries sync
      });
    }, 350);
  }, [plan, authUser, serverReady]);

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

  async function handleAuthenticated(user: AuthUser) {
    setAuthUser(user);
    setAuthRequired(false);
    try {
      const remotePlan = await fetchServerPlan();
      if (remotePlan) {
        skipNextSync.current = true;
        saveWeddingPlan(remotePlan);
        setPlan(remotePlan);
      } else {
        const local = loadWeddingPlan();
        if (local.onboarded) {
          await saveServerPlan(local);
          setPlan(local);
        } else {
          setPlan(createEmptyWeddingState());
        }
      }
    } catch {
      showToast('Signed in (local sync fallback)');
    }
    setServerReady(true);
    showToast(`Signed in as ${user.username}`);
  }

  async function handleLogout() {
    await logoutSession();
    clearWeddingPlan();
    setAuthUser(null);
    setServerReady(false);
    setPlan(createEmptyWeddingState());
    setSettingsOpen(false);
    setAuthRequired(true);
    setHasUsers(true);
    if (typeof window !== 'undefined' && typeof window.location?.reload === 'function') {
      try {
        window.location.assign('/');
      } catch {
        // Ignore in test environments
      }
    }
  }

  function handleNavigate(dest: DirectoryDestination) {
    setActiveTab(dest.tab);
    setRequestedSubTab(dest.subTab);
  }

  function handleSelectBottomTab(tab: AppTab) {
    setActiveTab(tab);
    setRequestedSubTab(undefined);
  }

  function handleCompleteOnboarding(nextPlan: WeddingPlanState) {
    saveWeddingPlan(nextPlan);
    setPlan(nextPlan);
    setActiveTab('home');
    setRequestedSubTab(undefined);
    if (authUser && serverReady) {
      saveServerPlan(nextPlan).catch(() => {});
    }
    showToast('Welcome to Futura');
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
    clearWeddingPlan();
    const empty = createEmptyWeddingState();
    setPlan(empty);
    setActiveTab('home');
    setRequestedSubTab(undefined);
    if (authUser && serverReady) {
      saveServerPlan(empty).catch(() => {});
    }
    showToast('Plan cleared — start fresh');
  }

  if (authRequired) {
    return (
      <>
        {toast && (
          <div className="toast-banner" role="status" aria-live="polite">
            {toast}
          </div>
        )}
        <AuthGate hasUsers={hasUsers} onAuthenticated={handleAuthenticated} />
      </>
    );
  }

  if (!plan.onboarded) {
    return (
      <>
        {toast && (
          <div className="toast-banner" role="status" aria-live="polite">
            {toast}
          </div>
        )}
        <OnboardingWizard onComplete={handleCompleteOnboarding} />
      </>
    );
  }

  return (
    <div className="app-shell">
      {toast && (
        <div className="toast-banner" role="status" aria-live="polite">
          {toast}
        </div>
      )}

      <main className="app-container">
        {activeTab === 'home' && (
          <HomeView
            plan={plan}
            onNavigate={handleNavigate}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenMenu={() => setMenuOpen(true)}
            onOpenHowTo={() => setHowToOpen(true)}
          />
        )}

        {activeTab === 'checklist' && (
          <ChecklistView
            items={plan.checklist}
            onChange={(checklist) => setPlan((prev) => ({ ...prev, checklist }))}
            onNotify={showToast}
            onOpenMenu={() => setMenuOpen(true)}
          />
        )}

        {activeTab === 'calendar' && (
          <CalendarView
            weddingDate={plan.profile.weddingDate}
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
            currency={plan.profile.currency}
            requestedSubTab={requestedSubTab}
            onChange={(vendors) => setPlan((prev) => ({ ...prev, vendors }))}
            onNotify={showToast}
            onOpenMenu={() => setMenuOpen(true)}
          />
        )}

        {activeTab === 'guests' && (
          <GuestsView
            guests={plan.guests ?? []}
            chatConfig={plan.chatConfig}
            requestedSubTab={requestedSubTab}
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

      <BottomNav activeTab={activeTab} onSelect={handleSelectBottomTab} />

      <PlannerMenuModal
        open={menuOpen}
        activeTab={activeTab}
        onClose={() => setMenuOpen(false)}
        onNavigate={handleNavigate}
        onOpenHowTo={() => setHowToOpen(true)}
      />

      <HowToModal open={howToOpen} onClose={() => setHowToOpen(false)} />

      {settingsOpen && (
        <SettingsModal
          open={settingsOpen}
          plan={plan}
          authUser={authUser}
          onClose={() => setSettingsOpen(false)}
          onSaveProfile={handleSaveProfile}
          onImportPlan={(imported) => {
            saveWeddingPlan(imported);
            setPlan(imported);
            setActiveTab('home');
            setRequestedSubTab(undefined);
            if (authUser && serverReady) {
              saveServerPlan(imported).catch(() => {});
            }
          }}
          onResetPlan={handleResetPlan}
          onLogout={handleLogout}
          onNotify={showToast}
        />
      )}
    </div>
  );
}

export default App;
