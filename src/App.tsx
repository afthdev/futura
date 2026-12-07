import { useEffect, useRef, useState } from 'react';
import { BottomNav } from './components/BottomNav';
import { BudgetView } from './components/BudgetView';
import { CalendarView } from './components/CalendarView';
import { ChecklistView } from './components/ChecklistView';
import { HomeView } from './components/HomeView';
import { OnboardingWizard } from './components/OnboardingWizard';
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
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  useEffect(() => {
    if (plan.onboarded) {
      saveWeddingPlan(plan);
    }
  }, [plan]);

  useEffect(() => {
    return () => {
      if (toastTimer.current !== null) {
        window.clearTimeout(toastTimer.current);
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

  function handleCompleteOnboarding(nextPlan: WeddingPlanState) {
    saveWeddingPlan(nextPlan);
    setPlan(nextPlan);
    setActiveTab('home');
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
    setPlan(createEmptyWeddingState());
    setActiveTab('home');
    showToast('Plan cleared — start fresh');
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
            onNavigate={setActiveTab}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        {activeTab === 'checklist' && (
          <ChecklistView
            items={plan.checklist}
            onChange={(checklist) => setPlan((prev) => ({ ...prev, checklist }))}
            onNotify={showToast}
          />
        )}

        {activeTab === 'calendar' && (
          <CalendarView
            weddingDate={plan.profile.weddingDate}
            events={plan.events}
            onChange={(events) => setPlan((prev) => ({ ...prev, events }))}
            onNotify={showToast}
          />
        )}

        {activeTab === 'budget' && (
          <BudgetView
            plan={plan}
            onUpdateExpenses={(expenses) => setPlan((prev) => ({ ...prev, expenses }))}
            onUpdateTotalBudget={(totalBudget) =>
              setPlan((prev) => ({
                ...prev,
                profile: { ...prev.profile, totalBudget },
              }))
            }
            onNotify={showToast}
          />
        )}

        {activeTab === 'vendors' && (
          <VendorsView
            vendors={plan.vendors}
            currency={plan.profile.currency}
            onChange={(vendors) => setPlan((prev) => ({ ...prev, vendors }))}
            onNotify={showToast}
          />
        )}
      </main>

      <BottomNav activeTab={activeTab} onSelect={setActiveTab} />

      {settingsOpen && (
        <SettingsModal
          open={settingsOpen}
          plan={plan}
          onClose={() => setSettingsOpen(false)}
          onSaveProfile={handleSaveProfile}
          onImportPlan={(imported) => {
            saveWeddingPlan(imported);
            setPlan(imported);
            setActiveTab('home');
          }}
          onResetPlan={handleResetPlan}
          onNotify={showToast}
        />
      )}
    </div>
  );
}

export default App;
