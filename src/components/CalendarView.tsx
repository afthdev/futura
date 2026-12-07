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
  PixelHeartIcon,
  PixelPinIcon,
  PixelPlusIcon,
  PixelTrashIcon,
} from './PixelIcons';

interface CalendarViewProps {
  weddingDate: string;
  events: CalendarEvent[];
  onChange: (next: CalendarEvent[]) => void;
  onNotify: (message: string) => void;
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

function toIso(y: number, m: number, d: number): string {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export function CalendarView({
  weddingDate,
  events,
  onChange,
  onNotify,
}: CalendarViewProps) {
  const initialDate = parseLocalDate(getTodayIso()) ?? new Date();
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [selectedDate, setSelectedDate] = useState(getTodayIso());

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(getTodayIso());
  const [time, setTime] = useState('12:00');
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
  }

  function openAddModal(presetDate?: string) {
    setEditingId(null);
    setTitle('');
    setDate(presetDate ?? selectedDate);
    setTime('12:00');
    setLocation('');
    setCategory('meeting');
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
      onNotify('Edit D-Day in Wedding Settings');
      return;
    }
    onChange(events.filter((item) => item.id !== evt.id));
    onNotify('Event removed');
  }

  const selectedEvents = (eventMap.get(selectedDate) ?? []).sort((a, b) =>
    a.time.localeCompare(b.time)
  );
  const allUpcoming = [...events].sort((a, b) =>
    `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`)
  );

  return (
    <>
      <header className="subpage-header">
        <div>
          <div className="subpage-kicker">FUTURA · SCHEDULE</div>
          <h1 className="subpage-title">Calendar</h1>
        </div>
        <button type="button" className="btn-primary" onClick={() => openAddModal()}>
          <PixelPlusIcon size={14} />
          Add event
        </button>
      </header>

      <div className="page-content">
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

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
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
                  onClick={() => setSelectedDate(cell.iso)}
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

        <section className="section-block">
          <div className="section-header">
            <h2 className="section-title">{formatShortDate(selectedDate)}</h2>
            <button
              type="button"
              className="section-link"
              onClick={() => openAddModal(selectedDate)}
            >
              + Add on this day
            </button>
          </div>

          {selectedEvents.length > 0 ? (
            <div className="field-grid">
              {selectedEvents.map((evt) => (
                <article key={evt.id} className="item-card">
                  <span className={`row-icon-box ${evt.isWeddingDay ? 'is-urgent' : ''}`}>
                    {evt.isWeddingDay ? (
                      <PixelHeartIcon size={16} />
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
                      <span className="badge badge-plum">{CATEGORY_LABELS[evt.category]}</span>
                      <span>{formatTime12h(evt.time)}</span>
                      {evt.location && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <PixelPinIcon size={12} />
                          {evt.location}
                        </span>
                      )}
                    </div>
                    {evt.notes && <div className="field-hint">{evt.notes}</div>}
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
            <div className="pixel-card empty-state" style={{ padding: '20px' }}>
              <p className="empty-state-copy">No events scheduled on this date yet.</p>
            </div>
          )}
        </section>

        <section className="section-block">
          <div className="section-header">
            <h2 className="section-title">All timeline events</h2>
          </div>
          <div className="pixel-card attention-list">
            {allUpcoming.map((evt) => (
              <button
                key={evt.id}
                type="button"
                className="attention-row"
                onClick={() => {
                  const parsed = parseLocalDate(evt.date);
                  if (parsed) {
                    setViewYear(parsed.getFullYear());
                    setViewMonth(parsed.getMonth());
                  }
                  setSelectedDate(evt.date);
                }}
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
                    {evt.location ? ` · ${evt.location}` : ''}
                  </div>
                </span>
                <span className="badge badge-neutral">{CATEGORY_LABELS[evt.category]}</span>
              </button>
            ))}
          </div>
        </section>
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
              placeholder="e.g. Penang"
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
