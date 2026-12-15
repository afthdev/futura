import type { AuthUser } from '../api/client';
import { useI18n } from '../i18n/I18nContext';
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
  PixelGuestsIcon,
  PixelHeartIcon,
  PixelImageIcon,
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
  onOpenAccount: () => void;
  onOpenMenu: () => void;
  onOpenHowTo: () => void;
}

export function HomeView({
  plan,
  authUser,
  sessionLoading = false,
  onNavigate,
  onOpenAccount,
  onOpenMenu,
  onOpenHowTo,
}: HomeViewProps) {
  const { lang, L } = useI18n();
  const { profile, checklist, events } = plan;
  const daysUntil = getDaysUntil(profile.weddingDate);
  const attentionItems = computeAttentionItems(plan, new Date(), lang);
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

  const initials = `${profile.partner1Name.trim().charAt(0)}${profile.partner2Name.trim().charAt(0)}`.toUpperCase();

  let countdownNum = '—';
  let countdownSub = L('set a date', 'atur tanggal');
  if (daysUntil !== null) {
    if (daysUntil > 0) {
      countdownNum = formatNumber(daysUntil, profile.currency);
      countdownSub =
        lang === 'id'
          ? 'hari lagi'
          : daysUntil === 1
            ? 'day to go'
            : 'days to go';
    } else if (daysUntil === 0) {
      countdownNum = '0';
      countdownSub = L('wedding day!', 'hari pernikahan!');
    } else {
      countdownNum = formatNumber(Math.abs(daysUntil), profile.currency);
      countdownSub = L('days married', 'hari menikah');
    }
  }

  return (
    <>
      <header className="hero-card hero-card-compact" data-theme={profile.sceneTheme}>
        <div className="hero-inner">
          <div className="hero-topbar">
            <span className="brand-eyebrow">
              <span className="brand-logo-badge" aria-hidden="true">
                <PixelRingIcon size={14} colored />
              </span>
              FUTURA
            </span>
            <div className="hero-actions">
              <button
                type="button"
                className={`hero-profile-btn ${sessionLoading && !authUser ? 'is-loading' : ''}`}
                onClick={onOpenAccount}
                disabled={sessionLoading && !authUser}
                aria-label={
                  sessionLoading && !authUser
                    ? L('Checking account session', 'Memeriksa sesi akun')
                    : authUser
                      ? L(`Profile and account ${authUser.name}`, `Profil dan akun ${authUser.name}`)
                      : L(
                          `Profile (${profile.partner1Name} and ${profile.partner2Name}) — Settings & Account`,
                          `Profil (${profile.partner1Name} dan ${profile.partner2Name}) — Pengaturan & Akun`
                        )
                }
                title={
                  authUser
                    ? L(`Signed in as ${authUser.name}`, `Masuk sebagai ${authUser.name}`)
                    : L('Profile, Settings & Account', 'Profil, Pengaturan & Akun')
                }
              >
                <span className="hero-profile-avatar">
                  {profile.avatarDataUrl ? (
                    <img
                      src={profile.avatarDataUrl}
                      alt={`${profile.partner1Name} & ${profile.partner2Name}`}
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
                    ? L('Syncing...', 'Menyinkronkan...')
                    : authUser
                      ? authUser.name
                      : L('Profile', 'Profil')}
                </span>
              </button>
            </div>
          </div>

          <div className="hero-meta-grid">
            <div className="hero-couple-col">
              <h1 className="hero-heading hero-heading-minimal">
                {L('Your wedding', 'Pernikahan kalian')}
              </h1>
              <p className="hero-couple-names">
                {profile.partner1Name} &amp; {profile.partner2Name}
              </p>
              <div className="hero-subdetails">
                <span>{formatShortDate(profile.weddingDate, lang)}</span>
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

      <div className="page-content home-page-content">
        <div className="home-minimal-grid">
          {/* LEFT COLUMN: Needs your attention + 2x2 minimalist stats */}
          <div className="home-minimal-col">
            <section className="section-block" aria-labelledby="needs-attention-heading">
              <div className="section-header">
                <h2 id="needs-attention-heading" className="section-title">
                  {L('Needs your attention', 'Perlu perhatian')}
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
                        {item.kind === 'vendor-awaiting' && <PixelVendorIcon size={15} />}
                        {(item.kind === 'task-overdue' || item.kind === 'task-soon') && (
                          <PixelChecklistIcon size={15} />
                        )}
                        {item.kind === 'budget-alert' && <PixelAlertIcon size={15} />}
                      </span>
                      <span className="row-body">
                        <div className="row-title">{item.title}</div>
                        <div className={`row-subtitle ${item.urgent ? 'is-urgent' : ''}`}>
                          {item.subtitle}
                        </div>
                      </span>
                      <span className="row-chevron">
                        <PixelChevronRight size={13} />
                      </span>
                    </button>
                  ))
                ) : (
                  <div className="attention-row" style={{ cursor: 'default' }}>
                    <span className="row-icon-box is-done">
                      <PixelCheckSolidIcon size={14} />
                    </span>
                    <span className="row-body">
                      <div className="row-title">{L('All caught up', 'Semua beres')}</div>
                      <div className="row-subtitle">
                        {L(
                          'No overdue tasks or pending vendor replies right now.',
                          'Tidak ada tugas terlewat atau balasan vendor tertunda saat ini.'
                        )}
                      </div>
                    </span>
                  </div>
                )}
              </div>
            </section>

            <section className="stat-grid home-stat-grid-2x2" aria-label={L('Planning summary', 'Ringkasan rencana')}>
              <button
                type="button"
                className="stat-card"
                onClick={() => onNavigate({ tab: 'checklist' })}
              >
                <span className="stat-label">
                  <PixelChecklistIcon size={14} />
                  {L('Checklist', 'Daftar Tugas')}
                </span>
                <span className="stat-value">
                  {lang === 'id'
                    ? `${formatNumber(doneCount, profile.currency)} dari ${formatNumber(totalTasks, profile.currency)} selesai`
                    : `${formatNumber(doneCount, profile.currency)} of ${formatNumber(totalTasks, profile.currency)} done`}
                </span>
                <div
                  className="pixel-progress-track"
                  role="progressbar"
                  aria-valuenow={Math.round(taskRatio * 100)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={L('Checklist completion', 'Penyelesaian daftar tugas')}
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
                  <PixelBudgetIcon size={14} />
                  {L('Budget', 'Anggaran')}
                </span>
                <span className="stat-value">
                  {formatCurrency(budget.usedAmount, profile.currency)}
                </span>
                <span className="stat-footnote">
                  {L('of', 'dari')} {formatCurrency(budget.totalBudget, profile.currency)}
                </span>
                <div
                  className="pixel-progress-track"
                  role="progressbar"
                  aria-valuenow={budget.percentUsed}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={L('Budget used', 'Anggaran terpakai')}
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
                  <PixelSavingsIcon size={14} />
                  {L('Savings', 'Tabungan')}
                </span>
                <span className="stat-value">
                  {lang === 'id' ? `${saving.percentSaved}% terkumpul` : `${saving.percentSaved}% saved`}
                </span>
                <span className="stat-footnote">
                  {formatCurrency(saving.currentSaved, profile.currency)}
                </span>
                <div
                  className="pixel-progress-track"
                  role="progressbar"
                  aria-valuenow={saving.percentSaved}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={L('Wedding saving progress', 'Progres tabungan pernikahan')}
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
                  <PixelGuestsIcon size={14} />
                  {L('Guests', 'Tamu')}
                </span>
                <span className="stat-value">
                  {lang === 'id'
                    ? `${formatNumber(guestSummary.confirmed, profile.currency)} hadir`
                    : `${formatNumber(guestSummary.confirmed, profile.currency)} confirmed`}
                </span>
                <span className="stat-footnote">
                  {lang === 'id'
                    ? `${formatNumber(guestSummary.inviteSent, profile.currency)} dari ${formatNumber(guestSummary.total, profile.currency)} diundang`
                    : `${formatNumber(guestSummary.inviteSent, profile.currency)} of ${formatNumber(guestSummary.total, profile.currency)} invited`}
                </span>
              </button>
            </section>
          </div>

          {/* RIGHT COLUMN: Upcoming events + Structured minimalist Planner menu */}
          <div className="home-minimal-col">
            <section className="section-block" aria-labelledby="upcoming-events-heading">
              <div className="section-header">
                <h2 id="upcoming-events-heading" className="section-title">
                  {L('Upcoming events', 'Agenda terdekat')}
                </h2>
                <button
                  type="button"
                  className="section-link"
                  onClick={() => onNavigate({ tab: 'calendar' })}
                >
                  {L('Calendar', 'Kalender')}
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
                          <PixelHeartIcon size={15} />
                        ) : (
                          <PixelCalendarIcon size={15} />
                        )}
                      </span>
                      <span className="row-body">
                        <div className="row-title">{evt.title}</div>
                        <div className="row-subtitle">
                          {formatShortDate(evt.date, lang)} · {formatTime12h(evt.time, lang)}
                        </div>
                      </span>
                      <span className="row-chevron">
                        <PixelChevronRight size={13} />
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
                      <PixelCalendarIcon size={15} />
                    </span>
                    <span className="row-body">
                      <div className="row-title">{L('Schedule an event', 'Jadwalkan acara')}</div>
                      <div className="row-subtitle">
                        {L('Add venue tours, fittings, or tastings', 'Tambah survei venue, fitting, atau tes makanan')}
                      </div>
                    </span>
                    <span className="row-chevron">
                      <PixelChevronRight size={13} />
                    </span>
                  </button>
                )}
              </div>
            </section>

            <section className="section-block home-menu-section" aria-labelledby="directory-menu-heading">
              <div className="section-header">
                <h2 id="directory-menu-heading" className="section-title">
                  {L('Planner menu', 'Menu perencana')}
                </h2>
                <button type="button" className="section-link" onClick={onOpenMenu}>
                  {L('All sections', 'Semua bagian')}
                  <PixelChevronRight size={13} />
                </button>
              </div>

              <div className="directory-grid home-directory-compact">
                <button
                  type="button"
                  className="directory-tile"
                  onClick={() => onNavigate({ tab: 'guests', subTab: 'list' })}
                >
                  <span className="row-icon-box">
                    <PixelGuestsIcon size={15} />
                  </span>
                  <span className="directory-tile-label">{L('Guest List', 'Daftar Tamu')}</span>
                </button>
                <button
                  type="button"
                  className="directory-tile"
                  onClick={() => onNavigate({ tab: 'guests', subTab: 'chat' })}
                >
                  <span className="row-icon-box">
                    <PixelChatIcon size={15} />
                  </span>
                  <span className="directory-tile-label">{L('WA Chat Invite', 'Undangan Chat WA')}</span>
                </button>
                <button
                  type="button"
                  className="directory-tile"
                  onClick={() => onNavigate({ tab: 'vendors', subTab: 'compare' })}
                >
                  <span className="row-icon-box">
                    <PixelVendorIcon size={15} />
                  </span>
                  <span className="directory-tile-label">{L('Compare Options', 'Bandingkan Vendor')}</span>
                </button>
                <button
                  type="button"
                  className="directory-tile"
                  onClick={() => onNavigate({ tab: 'vendors', subTab: 'directory' })}
                >
                  <span className="row-icon-box">
                    <PixelBookIcon size={15} />
                  </span>
                  <span className="directory-tile-label">{L('Vendor Directory', 'Direktori Vendor')}</span>
                </button>
                <button
                  type="button"
                  className="directory-tile"
                  onClick={() => onNavigate({ tab: 'honeymoon' })}
                >
                  <span className="row-icon-box">
                    <PixelPlaneIcon size={15} />
                  </span>
                  <span className="directory-tile-label">{L('Honeymoon', 'Bulan Madu')}</span>
                </button>
                <button
                  type="button"
                  className="directory-tile"
                  onClick={() => onNavigate({ tab: 'moodboard' })}
                >
                  <span className="row-icon-box">
                    <PixelImageIcon size={15} />
                  </span>
                  <span className="directory-tile-label">{L('Moodboard', 'Papan Inspirasi')}</span>
                </button>
                <button
                  type="button"
                  className="directory-tile"
                  onClick={() => onNavigate({ tab: 'budget', subTab: 'sections' })}
                >
                  <span className="row-icon-box">
                    <PixelBudgetIcon size={15} />
                  </span>
                  <span className="directory-tile-label">
                    {L('Paperworks & Seserahan', 'Administrasi & Seserahan')}
                  </span>
                </button>
                <button type="button" className="directory-tile" onClick={onOpenHowTo}>
                  <span className="row-icon-box">
                    <PixelBookIcon size={15} />
                  </span>
                  <span className="directory-tile-label">{L('How-To Guide', 'Panduan')}</span>
                </button>
              </div>
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
