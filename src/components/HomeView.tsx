import type { AppTab, WeddingPlanState } from '../types/wedding';
import {
  computeAttentionItems,
  computeBudgetSummary,
  formatCurrency,
  formatNumber,
  formatShortDate,
  formatTime12h,
  getDaysUntil,
  getTodayIso,
} from '../utils/formatters';
import {
  PixelAlertIcon,
  PixelBudgetIcon,
  PixelCalendarIcon,
  PixelChecklistIcon,
  PixelCheckSolidIcon,
  PixelChevronRight,
  PixelGearIcon,
  PixelHeartIcon,
  PixelVendorIcon,
} from './PixelIcons';
import { PixelScene } from './PixelScene';

interface HomeViewProps {
  plan: WeddingPlanState;
  onNavigate: (tab: AppTab) => void;
  onOpenSettings: () => void;
}

export function HomeView({ plan, onNavigate, onOpenSettings }: HomeViewProps) {
  const { profile, checklist, events } = plan;
  const daysUntil = getDaysUntil(profile.weddingDate);
  const attentionItems = computeAttentionItems(plan);
  const budget = computeBudgetSummary(plan);

  const doneCount = checklist.filter((item) => item.done).length;
  const totalTasks = checklist.length;
  const taskRatio = totalTasks > 0 ? doneCount / totalTasks : 0;
  const filledTaskSegments = Math.round(taskRatio * 12);
  const filledBudgetSegments = Math.min(12, Math.round((budget.percentUsed / 100) * 12));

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
                className="hero-settings-btn"
                onClick={onOpenSettings}
                aria-label="Wedding settings"
              >
                <PixelGearIcon size={15} />
                <span>Settings</span>
              </button>
              <div
                className="hero-avatar-badge"
                aria-label={`${profile.partner1Name} and ${profile.partner2Name}`}
              >
                {profile.avatarDataUrl ? (
                  <img
                    src={profile.avatarDataUrl}
                    alt={`${profile.partner1Name} & ${profile.partner2Name}`}
                    className="hero-avatar-img"
                  />
                ) : (
                  <span className="hero-avatar-initials">{initials || 'FT'}</span>
                )}
              </div>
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

        <PixelScene theme={profile.sceneTheme} appearance={profile.appearance} animated />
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
                      onClick={() => onNavigate(item.targetTab)}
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
                onClick={() => onNavigate('checklist')}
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
                onClick={() => onNavigate('budget')}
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
                  onClick={() => onNavigate('calendar')}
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
                      onClick={() => onNavigate('calendar')}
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
                    onClick={() => onNavigate('calendar')}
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
          </div>
        </div>
      </div>
    </>
  );
}
