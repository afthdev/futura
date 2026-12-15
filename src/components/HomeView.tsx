import type { AuthUser } from '../api/client';
import type { WeddingPlanState } from '../types/wedding';
import {
  computeAttentionItems,
  computeBudgetSummary,
  computeGuestSummary,
  computeSavingSummary,
  formatCurrency,
  formatNumber,
  formatShortDate,
  formatTime12h,
  getDaysUntil,
  getTodayIso,
} from '../utils/formatters';
import {
  PixelAlertIcon,
  PixelBookIcon,
  PixelBudgetIcon,
  PixelCalendarIcon,
  PixelChecklistIcon,
  PixelCheckSolidIcon,
  PixelChevronRight,
  PixelDocumentIcon,
  PixelGearIcon,
  PixelGuestsIcon,
  PixelImageIcon,
  PixelMenuIcon,
  PixelPlaneIcon,
  PixelRingIcon,
  PixelSavingsIcon,
  PixelVendorIcon,
} from './PixelIcons';
import type { DirectoryDestination } from './PlannerMenuModal';
import { PixelScene } from './PixelScene';

interface HomeViewProps {
  plan: WeddingPlanState;
  authUser: AuthUser | null;
  sessionLoading?: boolean;
  onNavigate: (dest: DirectoryDestination) => void;
  onOpenSettings: () => void;
  onOpenStudio: () => void;
  onOpenAccount: () => void;
  onOpenAuth: () => void;
  onOpenMenu: () => void;
  onOpenHowTo: () => void;
}

export function HomeView({
  plan,
  authUser,
  sessionLoading = false,
  onNavigate,
  onOpenSettings,
  onOpenStudio,
  onOpenAccount,
  onOpenAuth,
  onOpenMenu,
  onOpenHowTo,
}: HomeViewProps) {
  const { profile, checklist, events } = plan;
  const daysUntil = getDaysUntil(profile.weddingDate);
  const attentionItems = computeAttentionItems(plan);
  const budget = computeBudgetSummary(plan);
  const saving = computeSavingSummary(plan);
  const guestSummary = computeGuestSummary(plan);

  const doneCount = checklist.filter((item) => item.done).length;
  const totalTasks = checklist.length;
  const taskRatio = totalTasks > 0 ? doneCount / totalTasks : 0;
  const checklistPercent = Math.round(taskRatio * 100);
  const docBundles = checklist.filter((item) => item.category === 'documents');
  const docSubItems = docBundles.flatMap((b) => b.subtasks ?? []);
  const docDoneCount =
    docSubItems.length > 0
      ? docSubItems.filter((s) => s.done).length
      : docBundles.filter((b) => b.done).length;
  const docTotalCount = docSubItems.length > 0 ? docSubItems.length : docBundles.length;

  const journeyProgress =
    totalTasks > 0
      ? Math.round((checklistPercent + saving.percentSaved) / 2)
      : saving.percentSaved;

  const filledTaskSegments = Math.round(taskRatio * 10);
  const filledBudgetSegments = Math.min(10, Math.round((budget.percentUsed / 100) * 10));
  const filledSavingSegments = Math.min(10, Math.round((saving.percentSaved / 100) * 10));

  const todayIso = getTodayIso();
  const upcomingEvents = [...events]
    .filter((evt) => evt.date >= todayIso)
    .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`))
    .slice(0, 2);

  // Strictly couple first initials (e.g. Anya & Bayu -> AB)
  const p1Initial = profile.partner1Name.trim().charAt(0).toUpperCase();
  const p2Initial = profile.partner2Name.trim().charAt(0).toUpperCase();
  const coupleInitials = `${p1Initial}${p2Initial}` || 'FT';

  let countdownNum = '—';
  let countdownSub = 'set a date';
  if (daysUntil !== null) {
    if (daysUntil > 0) {
      countdownNum = formatNumber(daysUntil, profile.currency);
      countdownSub = daysUntil === 1 ? 'day left' : 'days left';
    } else if (daysUntil === 0) {
      countdownNum = '0';
      countdownSub = 'wedding day!';
    } else {
      countdownNum = formatNumber(Math.abs(daysUntil), profile.currency);
      countdownSub = 'days married';
    }
  }

  return (
    <div className="home-editorial">
      {/* Clean Light Editorial Top Bar */}
      <header className="editorial-topbar">
        <span className="editorial-brand">
          <span className="editorial-brand-mark" aria-hidden="true">
            <PixelRingIcon size={18} colored />
          </span>
          <span className="editorial-brand-name">FUTURA</span>
        </span>

        <div className="editorial-actions">
          <button
            type="button"
            className="editorial-icon-btn"
            onClick={onOpenMenu}
            aria-label="Open planner menu"
            title="Planner menu"
          >
            <PixelMenuIcon size={16} />
          </button>
          <button
            type="button"
            className="editorial-icon-btn"
            onClick={onOpenSettings}
            aria-label="Wedding settings"
            title="Settings"
          >
            <PixelGearIcon size={16} />
          </button>
          <button
            type="button"
            className={`editorial-profile-btn ${sessionLoading && !authUser ? 'is-loading' : ''}`}
            onClick={authUser ? onOpenAccount : onOpenAuth}
            disabled={sessionLoading && !authUser}
            aria-label={
              sessionLoading && !authUser
                ? 'Checking account session'
                : authUser
                  ? `Profile and account ${authUser.name}`
                  : `Profile (${profile.partner1Name} and ${profile.partner2Name}) — Log in`
            }
            title={authUser ? `Signed in as ${authUser.name}` : 'Log in to sync'}
          >
            <span className="editorial-profile-avatar">
              {profile.avatarDataUrl ? (
                <img
                  src={profile.avatarDataUrl}
                  alt={`${profile.partner1Name} & ${profile.partner2Name}`}
                  className="hero-avatar-img"
                />
              ) : (
                <span className="editorial-avatar-initials">{coupleInitials}</span>
              )}
              {authUser && <span className="hero-profile-sync-dot" aria-hidden="true" />}
              {sessionLoading && !authUser && (
                <span className="hero-profile-sync-dot is-syncing" aria-hidden="true" />
              )}
            </span>
            <span className="editorial-profile-name">
              {sessionLoading && !authUser
                ? 'Syncing...'
                : authUser
                  ? authUser.name
                  : 'Log in'}
            </span>
          </button>
        </div>
      </header>

      <div className="page-content home-editorial-body">
        {/* Editorial Masthead + Tactile Countdown Stamp */}
        <section className="story-masthead" aria-label="Wedding overview">
          <div className="story-masthead-left">
            <span className="story-kicker">Your wedding</span>
            <h1 className="story-couple-title">
              {profile.partner1Name} &amp; {profile.partner2Name}
            </h1>
            <div className="story-meta-pills">
              <span className="story-meta-chip">{formatShortDate(profile.weddingDate)}</span>
              <span className="story-meta-chip">{profile.location}</span>
              {profile.venueName && <span className="story-meta-chip">{profile.venueName}</span>}
            </div>
          </div>

          <button
            type="button"
            className="countdown-stamp"
            onClick={() => onNavigate({ tab: 'calendar' })}
            aria-label={`${countdownNum} ${countdownSub} — Open calendar`}
          >
            <span className="countdown-stamp-tag">D-DAY</span>
            <span className="countdown-stamp-num">{countdownNum}</span>
            <span className="countdown-stamp-sub">{countdownSub}</span>
          </button>
        </section>

        {/* Framed Interactive Pixel Storybook Diorama */}
        <section className="diorama-card" data-theme={profile.sceneTheme} aria-label="Interactive couple diorama">
          <PixelScene
            theme={profile.sceneTheme}
            appearance={profile.appearance}
            progressPercent={journeyProgress}
            daysUntil={daysUntil}
            partner1Name={profile.partner1Name}
            partner2Name={profile.partner2Name}
            onCustomize={onOpenStudio}
            animated
          />
        </section>

        {/* Simplified 2-Column Editorial Dashboard */}
        <div className="home-desktop-grid">
          {/* Zone 1: Compact Planning Pulse Bento */}
          <div className="home-desktop-col">
            <section className="bento-pulse-grid" aria-label="Planning summary">
              <button
                type="button"
                className="bento-card"
                onClick={() => onNavigate({ tab: 'checklist' })}
              >
                <span className="bento-top">
                  <span className="bento-icon is-plum">
                    <PixelChecklistIcon size={15} />
                  </span>
                  <span className="bento-label">Checklist</span>
                </span>
                <span className="bento-value">
                  {formatNumber(doneCount, profile.currency)}/{formatNumber(totalTasks, profile.currency)}
                </span>
                <span className="bento-sub">
                  {docTotalCount > 0 ? `Docs ${docDoneCount}/${docTotalCount}` : `${checklistPercent}% ready`}
                </span>
                <div
                  className="pixel-progress-track"
                  role="progressbar"
                  aria-valuenow={checklistPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Checklist completion"
                >
                  {Array.from({ length: 10 }).map((_, idx) => (
                    <span
                      key={idx}
                      className={`pixel-progress-seg ${idx < filledTaskSegments ? 'filled' : ''}`}
                    />
                  ))}
                </div>
              </button>

              <button
                type="button"
                className="bento-card"
                onClick={() => onNavigate({ tab: 'budget' })}
              >
                <span className="bento-top">
                  <span className="bento-icon is-gold">
                    <PixelBudgetIcon size={15} />
                  </span>
                  <span className="bento-label">Budget</span>
                </span>
                <span className="bento-value">
                  {formatCurrency(budget.usedAmount, profile.currency)}
                </span>
                <span className="bento-sub">
                  of {formatCurrency(budget.totalBudget, profile.currency)}
                </span>
                <div
                  className="pixel-progress-track"
                  role="progressbar"
                  aria-valuenow={budget.percentUsed}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Budget used"
                >
                  {Array.from({ length: 10 }).map((_, idx) => (
                    <span
                      key={idx}
                      className={`pixel-progress-seg ${
                        idx < filledBudgetSegments
                          ? budget.isOverBudget
                            ? 'filled danger'
                            : 'filled plum'
                          : ''
                      }`}
                    />
                  ))}
                </div>
              </button>

              <button
                type="button"
                className="bento-card"
                onClick={() => onNavigate({ tab: 'budget', subTab: 'saving' })}
              >
                <span className="bento-top">
                  <span className="bento-icon is-sage">
                    <PixelSavingsIcon size={15} />
                  </span>
                  <span className="bento-label">Savings</span>
                </span>
                <span className="bento-value">{saving.percentSaved}%</span>
                <span className="bento-sub">
                  {formatCurrency(saving.currentSaved, profile.currency)}
                </span>
                <div
                  className="pixel-progress-track"
                  role="progressbar"
                  aria-valuenow={saving.percentSaved}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Wedding saving progress"
                >
                  {Array.from({ length: 10 }).map((_, idx) => (
                    <span
                      key={idx}
                      className={`pixel-progress-seg ${idx < filledSavingSegments ? 'filled' : ''}`}
                    />
                  ))}
                </div>
              </button>

              <button
                type="button"
                className="bento-card"
                onClick={() => onNavigate({ tab: 'guests', subTab: 'list' })}
              >
                <span className="bento-top">
                  <span className="bento-icon is-rose">
                    <PixelGuestsIcon size={15} />
                  </span>
                  <span className="bento-label">Guests</span>
                </span>
                <span className="bento-value">
                  {formatNumber(guestSummary.confirmed, profile.currency)} RSVP
                </span>
                <span className="bento-sub">
                  {formatNumber(guestSummary.inviteSent, profile.currency)} of{' '}
                  {formatNumber(guestSummary.total, profile.currency)} invited
                </span>
              </button>
            </section>
          </div>

          {/* Zone 2: Unified "Up Next" Focus + Compact Secondary Tools */}
          <div className="home-desktop-col">
            <section className="section-block" aria-labelledby="up-next-heading">
              <div className="section-header">
                <h2 id="up-next-heading" className="section-title">
                  Up next
                </h2>
                <button
                  type="button"
                  className="section-link"
                  onClick={() => onNavigate({ tab: 'calendar' })}
                >
                  Schedule
                  <PixelChevronRight size={13} />
                </button>
              </div>

              <div className="pixel-card attention-list">
                {attentionItems.slice(0, 2).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="attention-row"
                    onClick={() => onNavigate({ tab: item.targetTab })}
                  >
                    <span
                      className={`row-icon-box ${
                        item.urgent
                          ? 'is-urgent'
                          : item.kind === 'vendor-awaiting'
                            ? 'is-warn'
                            : ''
                      }`}
                    >
                      {item.kind === 'vendor-awaiting' && <PixelVendorIcon size={16} />}
                      {(item.kind === 'task-overdue' || item.kind === 'task-soon') && (
                        <PixelChecklistIcon size={16} />
                      )}
                      {item.kind === 'budget-alert' && <PixelAlertIcon size={16} />}
                    </span>
                    <span className="row-body">
                      <div className="row-title">{item.title}</div>
                      <div className={`row-subtitle ${item.urgent ? 'is-urgent' : ''}`}>
                        {item.subtitle}
                      </div>
                    </span>
                    <span className="row-chevron">
                      <PixelChevronRight size={14} />
                    </span>
                  </button>
                ))}

                {upcomingEvents.map((evt) => (
                  <button
                    key={evt.id}
                    type="button"
                    className="attention-row"
                    onClick={() => onNavigate({ tab: 'calendar' })}
                  >
                    <span className={`row-icon-box ${evt.isWeddingDay ? 'is-urgent' : ''}`}>
                      {evt.isWeddingDay ? (
                        <PixelRingIcon size={16} />
                      ) : (
                        <PixelCalendarIcon size={16} />
                      )}
                    </span>
                    <span className="row-body">
                      <div className="row-title">{evt.title}</div>
                      <div className="row-subtitle">
                        {formatShortDate(evt.date)} · {formatTime12h(evt.time)}
                      </div>
                    </span>
                    <span className="row-chevron">
                      <PixelChevronRight size={14} />
                    </span>
                  </button>
                ))}

                {attentionItems.length === 0 && upcomingEvents.length === 0 && (
                  <div className="attention-row" style={{ cursor: 'default' }}>
                    <span className="row-icon-box is-done">
                      <PixelCheckSolidIcon size={15} />
                    </span>
                    <span className="row-body">
                      <div className="row-title">All caught up</div>
                      <div className="row-subtitle">
                        No overdue tasks or upcoming events right now.
                      </div>
                    </span>
                  </div>
                )}
              </div>
            </section>

            {/* Compact Non-Navbar Quick Spaces (zero duplicate navbar links) */}
            <section className="section-block" aria-labelledby="more-tools-heading">
              <div className="section-header">
                <h2 id="more-tools-heading" className="section-title">
                  More spaces
                </h2>
                <button type="button" className="section-link" onClick={onOpenMenu}>
                  All
                  <PixelChevronRight size={13} />
                </button>
              </div>

              <div className="quick-spaces-row">
                <button
                  type="button"
                  className="quick-space-chip"
                  onClick={() => onNavigate({ tab: 'checklist', subTab: 'documents' })}
                >
                  <PixelDocumentIcon size={15} />
                  <span>Docs</span>
                </button>
                <button
                  type="button"
                  className="quick-space-chip"
                  onClick={() => onNavigate({ tab: 'guests', subTab: 'list' })}
                >
                  <PixelGuestsIcon size={15} />
                  <span>Guests</span>
                </button>
                <button
                  type="button"
                  className="quick-space-chip"
                  onClick={() => onNavigate({ tab: 'honeymoon' })}
                >
                  <PixelPlaneIcon size={15} />
                  <span>Honeymoon</span>
                </button>
                <button
                  type="button"
                  className="quick-space-chip"
                  onClick={() => onNavigate({ tab: 'moodboard' })}
                >
                  <PixelImageIcon size={15} />
                  <span>Moodboard</span>
                </button>
                <button type="button" className="quick-space-chip" onClick={onOpenHowTo}>
                  <PixelBookIcon size={15} />
                  <span>Guide</span>
                </button>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
