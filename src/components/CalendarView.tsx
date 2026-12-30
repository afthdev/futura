import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n/I18nContext';
import { EVENT_CAT_I18N, MONTHS_LONG, WEEKDAYS_SHORT } from '../i18n/translations';
import type { CalendarEvent, CalendarEventCategory } from '../types/wedding';
import {
  createId,
  formatShortDate,
  formatTime12h,
  getTodayIso,
  parseLocalDate,
} from '../utils/formatters';
import { isValidIsoDate, isValidTime24, sanitizeText } from '../utils/validation';
import { Modal } from './Modal';
import {
  PixelCalendarIcon,
  PixelChevronDown,
  PixelChevronLeft,
  PixelChevronRight,
  PixelPinIcon,
  PixelPlusIcon,
  PixelRingIcon,
  PixelTrashIcon,
} from './PixelIcons';
import { SubpageHeader } from './SubpageHeader';

interface CalendarViewProps {
  weddingDate: string;
  coupleLabel?: string;
  events: CalendarEvent[];
  onChange: (next: CalendarEvent[]) => void;
  onNotify: (message: string) => void;
  onOpenMenu: () => void;
}

const ALL_EVENT_CATEGORIES: CalendarEventCategory[] = [
  'ceremony',
  'meeting',
  'fitting',
  'payment',
  'milestone',
];

function toIso(y: number, m: number, d: number): string {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function formatGoogleDatePair(isoDate: string, time24: string, durationHours: number): string {
  const cleanDate = isoDate.replace(/-/g, '');
  const [hhRaw = '10', mmRaw = '00'] = time24.split(':');
  const startH = Math.min(23, Math.max(0, Number(hhRaw) || 10));
  const startM = Math.min(59, Math.max(0, Number(mmRaw) || 0));
  const endH = Math.min(23, startH + durationHours);
  const endM = startH + durationHours > 23 ? 59 : startM;
  const startStr = `${cleanDate}T${String(startH).padStart(2, '0')}${String(startM).padStart(2, '0')}00`;
  const endStr = `${cleanDate}T${String(endH).padStart(2, '0')}${String(endM).padStart(2, '0')}00`;
  return `${startStr}/${endStr}`;
}

export function buildGoogleCalendarUrl(evt: CalendarEvent, coupleLabel = 'Futura Wedding'): string {
  const durationHours = evt.isWeddingDay || evt.category === 'ceremony' ? 3 : 1;
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${evt.title} — ${coupleLabel}`,
    dates: formatGoogleDatePair(evt.date, evt.time || '10:00', durationHours),
    details: [
      `Category: ${EVENT_CAT_I18N.en[evt.category]}`,
      evt.notes ? evt.notes : '',
      'Scheduled with Futura Wedding Planner',
    ]
      .filter(Boolean)
      .join('\n\n'),
  });
  if (evt.location) {
    params.set('location', evt.location);
  }
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function escapeIcsText(raw: string): string {
  return raw
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function buildCalendarIcsContent(events: CalendarEvent[], coupleLabel = 'Futura Wedding'): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Futura//Wedding Planner//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(`${coupleLabel} — Wedding Schedule`)}`,
  ];

  for (const evt of events) {
    const durationHours = evt.isWeddingDay || evt.category === 'ceremony' ? 3 : 1;
    const [dtStart, dtEnd] = formatGoogleDatePair(evt.date, evt.time || '10:00', durationHours).split('/');
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${evt.id}@futura.app`);
    lines.push(`DTSTAMP:${stamp}`);
    lines.push(`DTSTART:${dtStart}`);
    lines.push(`DTEND:${dtEnd}`);
    lines.push(`SUMMARY:${escapeIcsText(`${evt.title} (${EVENT_CAT_I18N.en[evt.category]})`)}`);
    if (evt.location) {
      lines.push(`LOCATION:${escapeIcsText(evt.location)}`);
    }
    if (evt.notes) {
      lines.push(`DESCRIPTION:${escapeIcsText(evt.notes)}`);
    }
    lines.push('BEGIN:VALARM');
    lines.push('TRIGGER:-P1D');
    lines.push('ACTION:DISPLAY');
    lines.push(`DESCRIPTION:${escapeIcsText(`Tomorrow: ${evt.title}`)}`);
    lines.push('END:VALARM');
    lines.push('BEGIN:VALARM');
    lines.push('TRIGGER:-PT1H');
    lines.push('ACTION:DISPLAY');
    lines.push(`DESCRIPTION:${escapeIcsText(`In 1 hour: ${evt.title}`)}`);
    lines.push('END:VALARM');
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return `${lines.join('\r\n')}\r\n`;
}

export function CalendarView({
  weddingDate,
  coupleLabel = 'Futura Wedding',
  events,
  onChange,
  onNotify,
  onOpenMenu,
}: CalendarViewProps) {
  const { lang, L } = useI18n();
  const initialDate = parseLocalDate(getTodayIso()) ?? new Date();
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [yearPickerOpen, setYearPickerOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(getTodayIso());
  const [listMode, setListMode] = useState<'upcoming' | 'day'>('upcoming');
  const [categoryFilter, setCategoryFilter] = useState<'all' | CalendarEventCategory>('all');
  const yearPickerRef = useRef<HTMLDivElement | null>(null);
  const yearTriggerRef = useRef<HTMLButtonElement | null>(null);
  const activeYearOptionRef = useRef<HTMLButtonElement | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(getTodayIso());
  const [time, setTime] = useState('10:00');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState<CalendarEventCategory>('meeting');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const monthNames = MONTHS_LONG[lang];
  const weekdays = WEEKDAYS_SHORT[lang];
  const categoryLabels = EVENT_CAT_I18N[lang];

  const todayYear = initialDate.getFullYear();
  const weddingYear = parseLocalDate(weddingDate)?.getFullYear();
  const clampYear = (y: number) => Math.min(2100, Math.max(1970, y));

  let minYear = clampYear(todayYear - 5);
  let maxYear = clampYear(todayYear + 15);
  if (weddingYear !== undefined) {
    minYear = Math.min(minYear, clampYear(weddingYear - 2));
    maxYear = Math.max(maxYear, clampYear(weddingYear + 3));
  }
  for (const evt of events) {
    const evtYear = parseLocalDate(evt.date)?.getFullYear();
    if (evtYear !== undefined) {
      minYear = Math.min(minYear, clampYear(evtYear - 1));
      maxYear = Math.max(maxYear, clampYear(evtYear + 1));
    }
  }
  minYear = Math.min(minYear, clampYear(viewYear - 2));
  maxYear = Math.max(maxYear, clampYear(viewYear + 2));

  const yearOptions: number[] = [];
  for (let y = minYear; y <= maxYear; y += 1) {
    yearOptions.push(y);
  }

  useEffect(() => {
    if (!yearPickerOpen) return;

    activeYearOptionRef.current?.scrollIntoView?.({ block: 'nearest' });

    function handleOutsidePointer(event: MouseEvent) {
      if (yearPickerRef.current && !yearPickerRef.current.contains(event.target as Node)) {
        setYearPickerOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setYearPickerOpen(false);
        yearTriggerRef.current?.focus();
      }
    }

    document.addEventListener('mousedown', handleOutsidePointer);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsidePointer);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [yearPickerOpen]);

  const eventMap = new Map<string, CalendarEvent[]>();
  for (const evt of events) {
    const existing = eventMap.get(evt.date) ?? [];
    existing.push(evt);
    eventMap.set(evt.date, existing);
  }

  const firstOfMonth = new Date(viewYear, viewMonth, 1);
  const startOffset = firstOfMonth.getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

  const calendarCells: Array<{ iso: string; day: number; isCurrentMonth: boolean }> = [];
  for (let i = startOffset - 1; i >= 0; i -= 1) {
    const d = prevMonthDays - i;
    const prevDate = new Date(viewYear, viewMonth - 1, d);
    calendarCells.push({
      iso: toIso(prevDate.getFullYear(), prevDate.getMonth(), prevDate.getDate()),
      day: d,
      isCurrentMonth: false,
    });
  }
  for (let d = 1; d <= daysInMonth; d += 1) {
    calendarCells.push({
      iso: toIso(viewYear, viewMonth, d),
      day: d,
      isCurrentMonth: true,
    });
  }
  while (calendarCells.length % 7 !== 0) {
    const nextDay = calendarCells.length - (startOffset + daysInMonth) + 1;
    const nextDate = new Date(viewYear, viewMonth + 1, nextDay);
    calendarCells.push({
      iso: toIso(nextDate.getFullYear(), nextDate.getMonth(), nextDate.getDate()),
      day: nextDay,
      isCurrentMonth: false,
    });
  }

  function shiftMonth(delta: number) {
    const shifted = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(shifted.getFullYear());
    setViewMonth(shifted.getMonth());
    setYearPickerOpen(false);
  }

  function handleSelectYear(nextYear: number) {
    setViewYear(nextYear);
    setYearPickerOpen(false);
    yearTriggerRef.current?.focus();
  }

  function openAddModal(presetDate?: string) {
    setEditingId(null);
    setTitle('');
    setDate(presetDate ?? selectedDate);
    setTime('10:00');
    setLocation('');
    setCategory(categoryFilter !== 'all' ? categoryFilter : 'meeting');
    setNotes('');
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(evt: CalendarEvent) {
    setEditingId(evt.id);
    setTitle(evt.title);
    setDate(evt.date);
    setTime(evt.time);
    setLocation(evt.location ?? '');
    setCategory(evt.category);
    setNotes(evt.notes ?? '');
    setFormError(null);
    setModalOpen(true);
  }

  function handleSave() {
    const cleanTitle = sanitizeText(title, 80);
    if (!cleanTitle) {
      setFormError(L('Please enter an event title.', 'Masukkan judul acara.'));
      return;
    }
    if (!isValidIsoDate(date)) {
      setFormError(L('Please choose a valid date.', 'Pilih tanggal yang valid.'));
      return;
    }
    if (!isValidTime24(time)) {
      setFormError(L('Please choose a valid time.', 'Pilih waktu yang valid.'));
      return;
    }
    const cleanLoc = sanitizeText(location, 64);
    const cleanNotes = sanitizeText(notes, 200);

    if (editingId) {
      onChange(
        events.map((evt) =>
          evt.id === editingId
            ? {
                ...evt,
                title: cleanTitle,
                date,
                time,
                location: cleanLoc || undefined,
                category,
                notes: cleanNotes || undefined,
              }
            : evt
        )
      );
      onNotify(L('Event updated', 'Acara diperbarui'));
    } else {
      onChange([
        ...events,
        {
          id: createId('evt'),
          title: cleanTitle,
          date,
          time,
          location: cleanLoc || undefined,
          category,
          notes: cleanNotes || undefined,
        },
      ]);
      onNotify(L('Event scheduled', 'Acara dijadwalkan'));
    }
    setSelectedDate(date);
    setModalOpen(false);
  }

  function handleDelete(evt: CalendarEvent) {
    if (evt.isWeddingDay) {
      onNotify(L('Edit D-Day in Settings', 'Ubah Hari-H di Pengaturan'));
      return;
    }
    onChange(events.filter((item) => item.id !== evt.id));
    onNotify(L('Event removed', 'Acara dihapus'));
  }

  function handleExportAllIcs() {
    if (events.length === 0) {
      onNotify(L('Add an event first to export', 'Tambahkan acara terlebih dahulu'));
      return;
    }
    const ics = buildCalendarIcsContent(events, coupleLabel);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `futura-wedding-calendar-${getTodayIso()}.ics`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(
      L(
        'Calendar file downloaded — import into Google Calendar',
        'File kalender diunduh — impor ke Google Calendar'
      )
    );
  }

  const matchesCategory = (evt: CalendarEvent) =>
    categoryFilter === 'all' || evt.category === categoryFilter;

  const selectedEvents = (eventMap.get(selectedDate) ?? [])
    .filter(matchesCategory)
    .sort((a, b) => a.time.localeCompare(b.time));
  const allUpcoming = [...events]
    .filter(matchesCategory)
    .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`));

  const displayedEvents = listMode === 'day' ? selectedEvents : allUpcoming;

  return (
    <>
      <SubpageHeader
        kicker={L('FUTURA · SCHEDULE & REMINDERS', 'FUTURA · JADWAL & PENGINGAT')}
        title={L('Calendar', 'Kalender')}
        onOpenMenu={onOpenMenu}
        action={
          <button type="button" className="btn-primary" onClick={() => openAddModal()}>
            <PixelPlusIcon size={14} />
            {L('Add event', 'Tambah acara')}
          </button>
        }
      />

      <div className="page-content">
        {/* Structured Top Row: Google Calendar Sync (left) + Categories Filter (right) */}
        <div className="calendar-top-row">
          <div className="pixel-card gcal-banner">
            <div className="gcal-banner-copy">
              <span className="gcal-badge">Google Calendar</span>
              <p className="field-hint" style={{ margin: 0 }}>
                {L(
                  'Add events to Google Calendar for reminders, or sync your full schedule with 1-day & 1-hour alerts.',
                  'Tambahkan acara ke Google Calendar untuk pengingat, atau sinkronkan semua jadwal dengan pengingat H-1 & 1 jam sebelumnya.'
                )}
              </p>
            </div>
            <button type="button" className="btn-secondary gcal-export-btn" onClick={handleExportAllIcs}>
              <PixelCalendarIcon size={14} />
              {L('Sync All', 'Sinkron Semua')}
            </button>
          </div>

          <div className="pixel-card calendar-category-card">
            <label htmlFor="calendar-category-filter" className="field-label">
              {L('Categories', 'Kategori')}
            </label>
            <select
              id="calendar-category-filter"
              className="filter-select"
              aria-label={L('Filter events by category', 'Filter acara berdasarkan kategori')}
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'all' | CalendarEventCategory)}
            >
              <option value="all">{L('All categories', 'Semua kategori')}</option>
              {ALL_EVENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {categoryLabels[cat]} ({events.filter((e) => e.category === cat).length})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="pixel-card calendar-card">
          <div className="cal-header">
            <button
              type="button"
              className="icon-btn"
              onClick={() => shiftMonth(-1)}
              aria-label={L('Previous month', 'Bulan sebelumnya')}
            >
              <PixelChevronLeft size={14} />
            </button>

            <div className="cal-year-picker" ref={yearPickerRef}>
              <button
                ref={yearTriggerRef}
                type="button"
                className={`cal-month-trigger ${yearPickerOpen ? 'is-open' : ''}`}
                onClick={() => setYearPickerOpen((open) => !open)}
                aria-haspopup="listbox"
                aria-expanded={yearPickerOpen}
                aria-controls="cal-year-dropdown"
                aria-label={L(
                  `Select year, ${monthNames[viewMonth]} ${viewYear}`,
                  `Pilih tahun, ${monthNames[viewMonth]} ${viewYear}`
                )}
              >
                <span className="cal-month-label">
                  {monthNames[viewMonth]} {viewYear}
                </span>
                <span className="cal-year-chevron" aria-hidden="true">
                  <PixelChevronDown size={13} />
                </span>
              </button>

              {yearPickerOpen && (
                <div
                  id="cal-year-dropdown"
                  className="cal-year-dropdown"
                  role="listbox"
                  aria-label={L('Select year', 'Pilih tahun')}
                >
                  {yearOptions.map((year) => {
                    const isActive = year === viewYear;
                    const isWeddingYear = year === weddingYear;
                    return (
                      <button
                        key={year}
                        ref={isActive ? activeYearOptionRef : undefined}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        className={`cal-year-option ${isActive ? 'is-active' : ''} ${
                          isWeddingYear ? 'is-wedding-year' : ''
                        }`}
                        onClick={() => handleSelectYear(year)}
                      >
                        <span>{year}</span>
                        {isWeddingYear && (
                          <span
                            className="cal-year-badge"
                            title={L('Wedding year', 'Tahun pernikahan')}
                            aria-hidden="true"
                          >
                            <PixelRingIcon size={11} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              className="icon-btn"
              onClick={() => shiftMonth(1)}
              aria-label={L('Next month', 'Bulan berikutnya')}
            >
              <PixelChevronRight size={14} />
            </button>
          </div>

          <div className="cal-weekdays" aria-hidden="true">
            {weekdays.map((day) => (
              <div key={day} className="cal-weekday">
                {day}
              </div>
            ))}
          </div>

          <div className="cal-days">
            {calendarCells.map((cell) => {
              const dayEvents = (eventMap.get(cell.iso) ?? []).filter(matchesCategory);
              const isWedding = cell.iso === weddingDate;
              const isSelected = cell.iso === selectedDate;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  className={`cal-day-btn ${!cell.isCurrentMonth ? 'is-other' : ''} ${
                    isWedding ? 'is-wedding' : ''
                  } ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => {
                    setSelectedDate(cell.iso);
                    setListMode('day');
                  }}
                  aria-label={`${formatShortDate(cell.iso, lang)}${
                    dayEvents.length
                      ? `, ${dayEvents.length} ${L('events', 'acara')}`
                      : ''
                  }`}
                >
                  <span>{cell.day}</span>
                  <span className="cal-dots" aria-hidden="true">
                    {dayEvents.slice(0, 3).map((e) => (
                      <span key={e.id} className="cal-dot" />
                    ))}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="segmented-tabs" role="tablist" aria-label={L('Event view mode', 'Mode tampilan acara')}>
          <button
            type="button"
            role="tab"
            aria-selected={listMode === 'upcoming'}
            className={`segmented-tab ${listMode === 'upcoming' ? 'active' : ''}`}
            onClick={() => setListMode('upcoming')}
          >
            {L('All', 'Semua')} ({allUpcoming.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={listMode === 'day'}
            className={`segmented-tab ${listMode === 'day' ? 'active' : ''}`}
            onClick={() => setListMode('day')}
          >
            {formatShortDate(selectedDate, lang)} ({selectedEvents.length})
          </button>
        </div>

        {displayedEvents.length > 0 ? (
          <div className="field-grid">
            {displayedEvents.map((evt) => (
              <article key={evt.id} className="item-card">
                <span className={`row-icon-box ${evt.isWeddingDay ? 'is-urgent' : ''}`}>
                  {evt.isWeddingDay ? (
                    <PixelRingIcon size={16} />
                  ) : (
                    <PixelCalendarIcon size={16} />
                  )}
                </span>
                <div
                  className="item-main"
                  role="button"
                  tabIndex={0}
                  onClick={() => openEditModal(evt)}
                  onKeyDown={(e) => {
                    if ((e.target as HTMLElement).closest('a, button, input, select')) return;
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openEditModal(evt);
                    }
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  <div className="item-title">{evt.title}</div>
                  <div className="item-meta">
                    <span className={`badge cat-badge cat-evt-${evt.category}`}>
                      {categoryLabels[evt.category]}
                    </span>
                    <span>
                      {formatShortDate(evt.date, lang)} · {formatTime12h(evt.time, lang)}
                    </span>
                    {evt.location && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <PixelPinIcon size={12} />
                        {evt.location}
                      </span>
                    )}
                  </div>
                  {evt.notes && <div className="field-hint">{evt.notes}</div>}
                  <div style={{ marginTop: 6 }}>
                    <a
                      href={buildGoogleCalendarUrl(evt, coupleLabel)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="gcal-inline-link"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {L('+ Remind in Google Calendar', '+ Ingatkan di Google Calendar')}
                    </a>
                  </div>
                </div>
                {!evt.isWeddingDay && (
                  <button
                    type="button"
                    className="icon-btn danger"
                    onClick={() => handleDelete(evt)}
                    aria-label={L(`Delete ${evt.title}`, `Hapus ${evt.title}`)}
                  >
                    <PixelTrashIcon size={15} />
                  </button>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="pixel-card empty-state" style={{ padding: '22px' }}>
            <p className="empty-state-copy">
              {L(
                `No events match this view on ${formatShortDate(selectedDate, lang)}.`,
                `Tidak ada acara pada ${formatShortDate(selectedDate, lang)}.`
              )}
            </p>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => openAddModal(selectedDate)}
            >
              <PixelPlusIcon size={14} />
              {L('Add event on this day', 'Tambah acara di hari ini')}
            </button>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        title={
          editingId
            ? L('Edit event', 'Ubah acara')
            : L('Add wedding event', 'Tambah acara pernikahan')
        }
        subtitle={L(
          'Schedule tastings, venue visits, fittings, or payment milestones.',
          'Jadwalkan tes makanan, survei venue, fitting, atau tenggat pembayaran.'
        )}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>
              {L('Cancel', 'Batal')}
            </button>
            <button type="button" className="btn-primary" onClick={handleSave}>
              {editingId ? L('Save event', 'Simpan acara') : L('Add event', 'Tambah acara')}
            </button>
          </>
        }
      >
        <label className="field">
          <span className="field-label">{L('Event Title *', 'Judul Acara *')}</span>
          <input
            className="field-input"
            type="text"
            maxLength={80}
            placeholder={L('e.g. Menu tasting with caterer', 'cth. Tes menu katering')}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setFormError(null);
            }}
          />
        </label>

        <div className="field-grid two-col">
          <label className="field">
            <span className="field-label">{L('Date *', 'Tanggal *')}</span>
            <input
              className="field-input"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="field-label">{L('Time *', 'Waktu *')}</span>
            <input
              className="field-input"
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
            />
          </label>
        </div>

        <div className="field-grid two-col">
          <label className="field">
            <span className="field-label">{L('Category', 'Kategori')}</span>
            <select
              className="field-select"
              value={category}
              onChange={(e) => setCategory(e.target.value as CalendarEventCategory)}
            >
              {ALL_EVENT_CATEGORIES.map((k) => (
                <option key={k} value={k}>
                  {categoryLabels[k]}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">{L('Location (Optional)', 'Lokasi (Opsional)')}</span>
            <input
              className="field-input"
              type="text"
              maxLength={64}
              placeholder={L('e.g. Jakarta', 'cth. Jakarta')}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </label>
        </div>

        <label className="field">
          <span className="field-label">{L('Notes', 'Catatan')}</span>
          <textarea
            className="field-textarea"
            rows={2}
            maxLength={200}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </label>

        {formError && (
          <p className="field-error" role="alert">
            {formError}
          </p>
        )}
      </Modal>
    </>
  );
}
