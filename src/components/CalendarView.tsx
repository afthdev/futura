import { useState } from 'react';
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

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const CATEGORY_LABELS: Record<CalendarEventCategory, string> = {
  ceremony: 'Ceremony',
  meeting: 'Vendor Meeting',
  fitting: 'Fitting & Trial',
  payment: 'Payment Due',
  milestone: 'Milestone',
};

const ALL_EVENT_CATEGORIES = Object.keys(CATEGORY_LABELS) as CalendarEventCategory[];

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
      `Category: ${CATEGORY_LABELS[evt.category]}`,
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
    lines.push(`SUMMARY:${escapeIcsText(`${evt.title} (${CATEGORY_LABELS[evt.category]})`)}`);
    if (evt.location) {
      lines.push(`LOCATION:${escapeIcsText(evt.location)}`);
    }
    if (evt.notes) {
      lines.push(`DESCRIPTION:${escapeIcsText(evt.notes)}`);
    }
    // Built-in 1-day and 1-hour reminders for Google / Apple Calendar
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
  const initialDate = parseLocalDate(getTodayIso()) ?? new Date();
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [selectedDate, setSelectedDate] = useState(getTodayIso());
  const [listMode, setListMode] = useState<'upcoming' | 'day'>('upcoming');
  const [categoryFilter, setCategoryFilter] = useState<'all' | CalendarEventCategory>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(getTodayIso());
  const [time, setTime] = useState('10:00');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState<CalendarEventCategory>('meeting');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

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
  }

  function jumpToWeddingDay() {
    const d = parseLocalDate(weddingDate);
    if (!d) return;
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
    setSelectedDate(weddingDate);
    setListMode('day');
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
      setFormError('Please enter an event title.');
      return;
    }
    if (!isValidIsoDate(date)) {
      setFormError('Please choose a valid date.');
      return;
    }
    if (!isValidTime24(time)) {
      setFormError('Please choose a valid time.');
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
      onNotify('Event updated');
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
      onNotify('Event scheduled');
    }
    setSelectedDate(date);
    setModalOpen(false);
  }

  function handleDelete(evt: CalendarEvent) {
    if (evt.isWeddingDay) {
      onNotify('Edit D-Day in Settings');
      return;
    }
    onChange(events.filter((item) => item.id !== evt.id));
    onNotify('Event removed');
  }

  function handleExportAllIcs() {
    if (events.length === 0) {
      onNotify('Add an event first to export');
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
    onNotify('Downloaded .ics with reminders — import into Google Calendar');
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
        kicker="FUTURA · SCHEDULE & REMINDERS"
        title="Calendar"
        onOpenMenu={onOpenMenu}
        action={
          <button type="button" className="btn-primary" onClick={() => openAddModal()}>
            <PixelPlusIcon size={14} />
            Add event
          </button>
        }
      />

      <div className="page-content">
        {/* Google Calendar Sync & Reminders Bar */}
        <div className="pixel-card gcal-banner">
          <div className="gcal-banner-copy">
            <span className="gcal-badge">Google Calendar</span>
            <p className="field-hint" style={{ margin: 0 }}>
              Add any event directly to Google Calendar for phone reminders, or export all events
              with built-in 1-day &amp; 1-hour alerts.
            </p>
          </div>
          <button type="button" className="btn-secondary gcal-export-btn" onClick={handleExportAllIcs}>
            <PixelCalendarIcon size={14} />
            Sync All (.ics)
          </button>
        </div>

        <div className="pixel-card">
          <div className="cal-header">
            <button
              type="button"
              className="icon-btn"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
            >
              <PixelChevronLeft size={14} />
            </button>

            <div className="cal-month-group">
              <span className="cal-month-label">
                {MONTH_NAMES[viewMonth]} {viewYear}
              </span>
              <button
                type="button"
                className="filter-pill"
                onClick={jumpToWeddingDay}
                style={{ padding: '4px 10px' }}
              >
                D-Day
              </button>
            </div>

            <button
              type="button"
              className="icon-btn"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
            >
              <PixelChevronRight size={14} />
            </button>
          </div>

          <div className="cal-weekdays" aria-hidden="true">
            {WEEKDAYS.map((day) => (
              <div key={day} className="cal-weekday">
                {day}
              </div>
            ))}
          </div>

          <div className="cal-days">
            {calendarCells.map((cell) => {
              const dayEvents = eventMap.get(cell.iso) ?? [];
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
                  aria-label={`${formatShortDate(cell.iso)}${
                    dayEvents.length ? `, ${dayEvents.length} events` : ''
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

        <div className="filter-toolbar">
          <div className="segmented-tabs" role="tablist" aria-label="Event view mode" style={{ flex: 1 }}>
            <button
              type="button"
              role="tab"
              aria-selected={listMode === 'upcoming'}
              className={`segmented-tab ${listMode === 'upcoming' ? 'active' : ''}`}
              onClick={() => setListMode('upcoming')}
            >
              All ({allUpcoming.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={listMode === 'day'}
              className={`segmented-tab ${listMode === 'day' ? 'active' : ''}`}
              onClick={() => setListMode('day')}
            >
              {formatShortDate(selectedDate)} ({selectedEvents.length})
            </button>
          </div>

          <select
            className="filter-select"
            aria-label="Filter events by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | CalendarEventCategory)}
          >
            <option value="all">All categories</option>
            {ALL_EVENT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_LABELS[cat]} ({events.filter((e) => e.category === cat).length})
              </option>
            ))}
          </select>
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
                  onClick={() => openEditModal(evt)}
                  style={{ cursor: 'pointer' }}
                >
                  <div className="item-title">{evt.title}</div>
                  <div className="item-meta">
                    <span className={`badge cat-badge cat-evt-${evt.category}`}>
                      {CATEGORY_LABELS[evt.category]}
                    </span>
                    <span>
                      {formatShortDate(evt.date)} · {formatTime12h(evt.time)}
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
                      + Remind in Google Calendar
                    </a>
                  </div>
                </div>
                {!evt.isWeddingDay && (
                  <button
                    type="button"
                    className="icon-btn danger"
                    onClick={() => handleDelete(evt)}
                    aria-label={`Delete ${evt.title}`}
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
              No events match this view on {formatShortDate(selectedDate)}.
            </p>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => openAddModal(selectedDate)}
            >
              <PixelPlusIcon size={14} />
              Add event on this day
            </button>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        title={editingId ? 'Edit event' : 'Add wedding event'}
        subtitle="Schedule tastings, venue visits, fittings, or payment milestones."
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="btn-primary" onClick={handleSave}>
              {editingId ? 'Save event' : 'Add event'}
            </button>
          </>
        }
      >
        <label className="field">
          <span className="field-label">Event Title *</span>
          <input
            className="field-input"
            type="text"
            maxLength={80}
            placeholder="e.g. Menu tasting with caterer"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setFormError(null);
            }}
          />
        </label>

        <div className="field-grid two-col">
          <label className="field">
            <span className="field-label">Date *</span>
            <input
              className="field-input"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="field-label">Time *</span>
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
            <span className="field-label">Category</span>
            <select
              className="field-select"
              value={category}
              onChange={(e) => setCategory(e.target.value as CalendarEventCategory)}
            >
              {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">Location (Optional)</span>
            <input
              className="field-input"
              type="text"
              maxLength={64}
              placeholder="e.g. Jakarta"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </label>
        </div>

        <label className="field">
          <span className="field-label">Notes</span>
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
