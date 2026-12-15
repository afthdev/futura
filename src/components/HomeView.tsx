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
  PixelChatIcon,
  PixelChecklistIcon,
  PixelCheckSolidIcon,
  PixelChevronRight,
  PixelGearIcon,
  PixelGuestsIcon,
  PixelHeartIcon,
  PixelImageIcon,
  PixelMenuIcon,
  PixelPlaneIcon,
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
  const journeyProgress =
    totalTasks > 0
      ? Math.round((checklistPercent + saving.percentSaved) / 2)
      : saving.percentSaved;
  const filledTaskSegments = Math.round(taskRatio * 12);
  const filledBudgetSegments = Math.min(12, Math.round((budget.percentUsed / 100) * 12));
  const filledSavingSegments = Math.min(12, Math.round((saving.percentSaved / 100) * 12));

  const todayIso = getTodayIso();
  const upcomingEvents = [...events]
    .filter((evt) => evt.date >= todayIso)
    .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`))
    .slice(0, 3);

  const initials = `${profile.partner1Name.slice(0, 1)}${profile.partner2Name.slice(0, 1)}`.toUpperCase();

  let countdownNum = '—';
  let countdownSub = 'set a date';
  if (daysUntil !== null) {
    if (daysUntil > 0) {
      countdownNum = formatNumber(daysUntil, profile.currency);
      countdownSub = daysUntil === 1 ? 'day to go' : 'days to go';
    } else if (daysUntil === 0) {
      countdownNum = '0';
      countdownSub = 'wedding day!';
    } else {
      countdownNum = formatNumber(Math.abs(daysUntil), profile.currency);
      countdownSub = 'days married';
    }
  }

  return (
    <>
      <header className="hero-card" data-theme={profile.sceneTheme}>
        <div className="hero-inner">
          <div className="hero-topbar">
            <span className="brand-eyebrow">
              <PixelHeartIcon size={13} />
              FUTURA
            </span>
            <div className="hero-actions">
              <button
                type="button"
                className="hero-icon-btn"
                onClick={onOpenMenu}
                aria-label="Open planner menu"
                title="Planner menu"
              >
                <PixelMenuIcon size={16} />
              </button>
              <button
                type="button"
                className="hero-icon-btn"
                onClick={onOpenSettings}
                aria-label="Wedding settings"
                title="Settings"
              >
                <PixelGearIcon size={16} />
              </button>
              <button
                type="button"
                className={`hero-profile-btn ${sessionLoading && !authUser ? 'is-loading' : ''}`}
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
                <span className="hero-profile-avatar">
                  {profile.avatarDataUrl ? (
                    <img
                      src={profile.avatarDataUrl}
                      alt={`${profile.partner1Name} & ${profile.partner2Name}`}
                      className="hero-avatar-img"
                    />
                  ) : authUser?.image && authUser.image.startsWith('https://') ? (
                    <img
                      src={authUser.image}
                      alt={authUser.name}
                      referrerPolicy="no-referrer"
                      className="hero-avatar-img"
                    />
                  ) : (
                    <span className="hero-avatar-initials">{initials || 'FT'}</span>
                  )}
                  {authUser && <span className="hero-profile-sync-dot" aria-hidden="true" />}
                  {sessionLoading && !authUser && (
                    <span className="hero-profile-sync-dot is-syncing" aria-hidden="true" />
                  )}
                </span>
                <span className="hero-profile-name">
                  {sessionLoading && !authUser
                    ? 'Syncing...'
                    : authUser
                      ? authUser.name
                      : 'Log in'}
                </span>
              </button>
            </div>
          </div>

          <h1 className="hero-heading">Your wedding</h1>

          <div className="hero-meta-grid">
            <div className="hero-couple-col">
              <span className="hero-kicker">Wedding Day</span>
              <p className="hero-couple-names">
                {profile.partner1Name} &amp; {profile.partner2Name}
              </p>
              <div className="hero-subdetails">
                <span>{formatShortDate(profile.weddingDate)}</span>
                <span>·</span>
                <span>{profile.location}</span>
              </div>
            </div>

            <div className="hero-countdown" aria-label={`${countdownNum} ${countdownSub}`}>
              <div className="countdown-number">{countdownNum}</div>
              <div className="countdown-label">{countdownSub}</div>
            </div>
          </div>
        </div>

        <PixelScene
          theme={profile.sceneTheme}
          appearance={profile.appearance}
          progressPercent={journeyProgress}
          daysUntil={daysUntil}
          animated
        />
      </header>

      <div className="page-content">
        <div className="home-desktop-grid">
          <div className="home-desktop-col">
            <section className="section-block" aria-labelledby="needs-attention-heading">
              <div className="section-header">
                <h2 id="needs-attention-heading" className="section-title">
                  Needs your attention
                </h2>
              </div>

              <div className="pixel-card attention-list">
                {attentionItems.length > 0 ? (
                  attentionItems.map((item) => (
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
                        {item.kind === 'vendor-awaiting' && <PixelVendorIcon size={17} />}
                        {(item.kind === 'task-overdue' || item.kind === 'task-soon') && (
                          <PixelChecklistIcon size={17} />
                        )}
                        {item.kind === 'budget-alert' && <PixelAlertIcon size={17} />}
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
                  ))
                ) : (
                  <div className="attention-row" style={{ cursor: 'default' }}>
                    <span className="row-icon-box is-done">
                      <PixelCheckSolidIcon size={15} />
                    </span>
                    <span className="row-body">
                      <div className="row-title">All caught up</div>
                      <div className="row-subtitle">
                        No overdue tasks or pending vendor replies right now.
                      </div>
                    </span>
                  </div>
                )}
              </div>
            </section>

            <section className="stat-grid" aria-label="Planning summary">
              <button
                type="button"
                className="stat-card"
                onClick={() => onNavigate({ tab: 'checklist' })}
              >
                <span className="stat-label">
                  <PixelChecklistIcon size={16} />
                  Checklist
                </span>
                <span className="stat-value">
                  {formatNumber(doneCount, profile.currency)} of{' '}
                  {formatNumber(totalTasks, profile.currency)} done
                </span>
                <div
                  className="pixel-progress-track"
                  role="progressbar"
                  aria-valuenow={Math.round(taskRatio * 100)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Checklist completion"
                >
                  {Array.from({ length: 12 }).map((_, idx) => (
                    <span
                      key={idx}
                      className={`pixel-progress-seg ${idx < filledTaskSegments ? 'filled' : ''}`}
                    />
                  ))}
                </div>
              </button>

              <button
                type="button"
                className="stat-card"
                onClick={() => onNavigate({ tab: 'budget' })}
              >
                <span className="stat-label">
                  <PixelBudgetIcon size={16} />
                  Budget
                </span>
                <span className="stat-value">
                  {formatCurrency(budget.usedAmount, profile.currency)}
                </span>
                <span className="stat-footnote">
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
                  {Array.from({ length: 12 }).map((_, idx) => (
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
                className="stat-card"
                onClick={() => onNavigate({ tab: 'budget', subTab: 'saving' })}
              >
                <span className="stat-label">
                  <PixelSavingsIcon size={16} />
                  Savings
                </span>
                <span className="stat-value">{saving.percentSaved}% saved</span>
                <span className="stat-footnote">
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
                  {Array.from({ length: 12 }).map((_, idx) => (
                    <span
                      key={idx}
                      className={`pixel-progress-seg ${idx < filledSavingSegments ? 'filled' : ''}`}
                    />
                  ))}
                </div>
              </button>

              <button
                type="button"
                className="stat-card"
                onClick={() => onNavigate({ tab: 'guests', subTab: 'list' })}
              >
                <span className="stat-label">
                  <PixelGuestsIcon size={16} />
                  Guests
                </span>
                <span className="stat-value">
                  {formatNumber(guestSummary.confirmed, profile.currency)} confirmed
                </span>
                <span className="stat-footnote">
                  {formatNumber(guestSummary.inviteSent, profile.currency)} of{' '}
                  {formatNumber(guestSummary.total, profile.currency)} invited
                </span>
              </button>
            </section>
          </div>

          <div className="home-desktop-col">
            <section className="section-block" aria-labelledby="upcoming-events-heading">
              <div className="section-header">
                <h2 id="upcoming-events-heading" className="section-title">
                  Upcoming events
                </h2>
                <button
                  type="button"
                  className="section-link"
                  onClick={() => onNavigate({ tab: 'calendar' })}
                >
                  Calendar
                  <PixelChevronRight size={13} />
                </button>
              </div>

              <div className="pixel-card attention-list">
                {upcomingEvents.length > 0 ? (
                  upcomingEvents.map((evt) => (
                    <button
                      key={evt.id}
                      type="button"
                      className="attention-row"
                      onClick={() => onNavigate({ tab: 'calendar' })}
                    >
                      <span className={`row-icon-box ${evt.isWeddingDay ? 'is-urgent' : ''}`}>
                        {evt.isWeddingDay ? (
                          <PixelHeartIcon size={16} />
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
                  ))
                ) : (
                  <button
                    type="button"
                    className="attention-row"
                    onClick={() => onNavigate({ tab: 'calendar' })}
                  >
                    <span className="row-icon-box">
                      <PixelCalendarIcon size={16} />
                    </span>
                    <span className="row-body">
                      <div className="row-title">Schedule an event</div>
                      <div className="row-subtitle">Add venue tours, fittings, or tastings</div>
                    </span>
                    <span className="row-chevron">
                      <PixelChevronRight size={14} />
                    </span>
                  </button>
                )}
              </div>
            </section>

            <section className="section-block" aria-labelledby="directory-menu-heading">
              <div className="section-header">
                <h2 id="directory-menu-heading" className="section-title">
                  Planner menu
                </h2>
                <button type="button" className="section-link" onClick={onOpenMenu}>
                  All sections
                  <PixelChevronRight size={13} />
                </button>
              </div>

              <div className="directory-grid">
                <button
                  type="button"
                  className="directory-tile"
                  onClick={() => onNavigate({ tab: 'guests', subTab: 'list' })}
                >
                  <span className="row-icon-box">
                    <PixelGuestsIcon size={16} />
                  </span>
                  <span className="directory-tile-label">Guest List</span>
                </button>
                <button
                  type="button"
                  className="directory-tile"
                  onClick={() => onNavigate({ tab: 'guests', subTab: 'chat' })}
                >
                  <span className="row-icon-box">
                    <PixelChatIcon size={16} />
                  </span>
                  <span className="directory-tile-label">WA Chat Invite</span>
                </button>
                <button
                  type="button"
                  className="directory-tile"
                  onClick={() => onNavigate({ tab: 'vendors', subTab: 'compare' })}
                >
                  <span className="row-icon-box">
                    <PixelVendorIcon size={16} />
                  </span>
                  <span className="directory-tile-label">Compare Options</span>
                </button>
                <button
                  type="button"
                  className="directory-tile"
                  onClick={() => onNavigate({ tab: 'vendors', subTab: 'directory' })}
                >
                  <span className="row-icon-box">
                    <PixelBookIcon size={16} />
                  </span>
                  <span className="directory-tile-label">600+ Vendors</span>
                </button>
                <button
                  type="button"
                  className="directory-tile"
                  onClick={() => onNavigate({ tab: 'honeymoon' })}
                >
                  <span className="row-icon-box">
                    <PixelPlaneIcon size={16} />
                  </span>
                  <span className="directory-tile-label">Honeymoon</span>
                </button>
                <button
                  type="button"
                  className="directory-tile"
                  onClick={() => onNavigate({ tab: 'moodboard' })}
                >
                  <span className="row-icon-box">
                    <PixelImageIcon size={16} />
                  </span>
                  <span className="directory-tile-label">Moodboard</span>
                </button>
                <button
                  type="button"
                  className="directory-tile"
                  onClick={() => onNavigate({ tab: 'budget', subTab: 'sections' })}
                >
                  <span className="row-icon-box">
                    <PixelBudgetIcon size={16} />
                  </span>
                  <span className="directory-tile-label">Paperworks &amp; Seserahan</span>
                </button>
                <button type="button" className="directory-tile" onClick={onOpenHowTo}>
                  <span className="row-icon-box">
                    <PixelBookIcon size={16} />
                  </span>
                  <span className="directory-tile-label">How-To Guide</span>
                </button>
              </div>
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
