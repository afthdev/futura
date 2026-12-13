import { useState } from 'react';
import {
  CHECKLIST_CATEGORY_LABELS,
  TASK_PIC_LABELS,
  TIMELINE_PHASE_LABELS,
  TIMELINE_PHASES,
} from '../data/presets';
import type {
  ChecklistCategory,
  ChecklistItem,
  PriorityLevel,
  TaskAssignee,
  TimelinePhase,
} from '../types/wedding';
import { createId, formatShortDate, getDaysUntil, getTodayIso } from '../utils/formatters';
import { isValidIsoDate, sanitizeText } from '../utils/validation';
import { Modal } from './Modal';
import {
  PixelCheckSolidIcon,
  PixelPlusIcon,
  PixelTrashIcon,
} from './PixelIcons';
import { SubpageHeader } from './SubpageHeader';

interface ChecklistViewProps {
  items: ChecklistItem[];
  onChange: (next: ChecklistItem[]) => void;
  onNotify: (message: string) => void;
  onOpenMenu: () => void;
}

type ChecklistFilter = 'all' | 'todo' | 'overdue' | 'done';

export function ChecklistView({ items, onChange, onNotify, onOpenMenu }: ChecklistViewProps) {
  const [viewMode, setViewMode] = useState<'list' | 'timeline'>('list');
  const [filter, setFilter] = useState<ChecklistFilter>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ChecklistCategory>('venue');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState<PriorityLevel>('medium');
  const [phase, setPhase] = useState<TimelinePhase>('6-12m');
  const [pic, setPic] = useState<TaskAssignee>('both');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const doneCount = items.filter((item) => item.done).length;
  const overdueCount = items.filter((item) => {
    if (item.done || !item.dueDate) return false;
    const days = getDaysUntil(item.dueDate);
    return days !== null && days < 0;
  }).length;

  const filledSegments =
    items.length > 0 ? Math.round((doneCount / items.length) * 16) : 0;

  const visibleItems = items
    .filter((item) => {
      if (filter === 'todo') return !item.done;
      if (filter === 'done') return item.done;
      if (filter === 'overdue') {
        if (item.done || !item.dueDate) return false;
        const d = getDaysUntil(item.dueDate);
        return d !== null && d < 0;
      }
      return true;
    })
    .sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
      if (a.dueDate) return -1;
      if (b.dueDate) return 1;
      return 0;
    });

  function openAddModal(presetPhase?: TimelinePhase) {
    setEditingId(null);
    setTitle('');
    setCategory('venue');
    setDueDate(getTodayIso());
    setPriority('medium');
    setPhase(presetPhase ?? '6-12m');
    setPic('both');
    setNotes('');
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(item: ChecklistItem) {
    setEditingId(item.id);
    setTitle(item.title);
    setCategory(item.category);
    setDueDate(item.dueDate);
    setPriority(item.priority);
    setPhase(item.phase ?? '6-12m');
    setPic(item.pic ?? 'both');
    setNotes(item.notes ?? '');
    setFormError(null);
    setModalOpen(true);
  }

  function handleToggle(id: string) {
    onChange(
      items.map((item) => (item.id === id ? { ...item, done: !item.done } : item))
    );
  }

  function handleDelete(id: string) {
    onChange(items.filter((item) => item.id !== id));
    onNotify('Task removed');
  }

  function handleSave() {
    const cleanTitle = sanitizeText(title, 90);
    if (!cleanTitle) {
      setFormError('Please enter a task title.');
      return;
    }
    if (dueDate && !isValidIsoDate(dueDate)) {
      setFormError('Please enter a valid due date.');
      return;
    }
    const cleanNotes = sanitizeText(notes, 200);

    if (editingId) {
      onChange(
        items.map((item) =>
          item.id === editingId
            ? {
                ...item,
                title: cleanTitle,
                category,
                dueDate,
                priority,
                phase,
                pic,
                notes: cleanNotes || undefined,
              }
            : item
        )
      );
      onNotify('Task updated');
    } else {
      onChange([
        {
          id: createId('task'),
          title: cleanTitle,
          category,
          dueDate,
          done: false,
          priority,
          phase,
          pic,
          notes: cleanNotes || undefined,
        },
        ...items,
      ]);
      onNotify('Task added');
    }
    setModalOpen(false);
  }

  function renderTaskCard(item: ChecklistItem) {
    const days = item.dueDate ? getDaysUntil(item.dueDate) : null;
    const isOverdue = !item.done && days !== null && days < 0;
    return (
      <article key={item.id} className="item-card">
        <button
          type="button"
          className={`pixel-checkbox ${item.done ? 'checked' : ''}`}
          onClick={() => handleToggle(item.id)}
          aria-label={item.done ? `Mark "${item.title}" incomplete` : `Complete "${item.title}"`}
          aria-pressed={item.done}
        >
          {item.done && <PixelCheckSolidIcon size={13} />}
        </button>

        <div
          className="item-main"
          onClick={() => openEditModal(item)}
          style={{ cursor: 'pointer' }}
        >
          <div className={`item-title ${item.done ? 'done' : ''}`}>{item.title}</div>
          <div className="item-meta">
            <span className="badge badge-neutral">
              {CHECKLIST_CATEGORY_LABELS[item.category]}
            </span>
            {item.phase && (
              <span className="badge badge-neutral">{TIMELINE_PHASE_LABELS[item.phase]}</span>
            )}
            {item.pic && <span className="badge badge-neutral">PIC: {TASK_PIC_LABELS[item.pic]}</span>}
            {item.priority === 'high' && !item.done && (
              <span className="badge badge-plum">Priority</span>
            )}
            {item.dueDate && (
              <span className={isOverdue ? 'badge badge-danger' : 'field-hint'}>
                {isOverdue
                  ? `Overdue · ${formatShortDate(item.dueDate)}`
                  : `Due ${formatShortDate(item.dueDate)}`}
              </span>
            )}
          </div>
          {item.notes && <div className="field-hint">{item.notes}</div>}
        </div>

        <button
          type="button"
          className="icon-btn danger"
          onClick={() => handleDelete(item.id)}
          aria-label={`Delete ${item.title}`}
        >
          <PixelTrashIcon size={15} />
        </button>
      </article>
    );
  }

  return (
    <>
      <SubpageHeader
        kicker="FUTURA · TIMELINE & TASKS"
        title="Checklist"
        onOpenMenu={onOpenMenu}
        action={
          <button type="button" className="btn-primary" onClick={() => openAddModal()}>
            <PixelPlusIcon size={14} />
            Add task
          </button>
        }
      />

      <div className="page-content">
        <div className="pixel-card budget-hero-card">
          <div className="section-header">
            <span className="stat-value">
              {doneCount} of {items.length} done
            </span>
            <span className="badge badge-sage">
              {items.length > 0 ? Math.round((doneCount / items.length) * 100) : 0}%
            </span>
          </div>
          <div
            className="pixel-progress-track"
            role="progressbar"
            aria-valuenow={items.length > 0 ? Math.round((doneCount / items.length) * 100) : 0}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Overall checklist progress"
          >
            {Array.from({ length: 16 }).map((_, idx) => (
              <span
                key={idx}
                className={`pixel-progress-seg ${idx < filledSegments ? 'filled' : ''}`}
              />
            ))}
          </div>
        </div>

        <div className="segmented-tabs" role="tablist" aria-label="Checklist view mode">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'list'}
            className={`segmented-tab ${viewMode === 'list' ? 'active' : ''}`}
            onClick={() => setViewMode('list')}
          >
            Status list
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'timeline'}
            className={`segmented-tab ${viewMode === 'timeline' ? 'active' : ''}`}
            onClick={() => setViewMode('timeline')}
          >
            Timeline phases
          </button>
        </div>

        <div className="filter-strip" role="tablist" aria-label="Filter tasks">
          {(
            [
              { id: 'all', label: `All (${items.length})` },
              { id: 'todo', label: `To do (${items.length - doneCount})` },
              { id: 'overdue', label: `Overdue (${overdueCount})` },
              { id: 'done', label: `Done (${doneCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              className={`filter-pill ${filter === tab.id ? 'active' : ''}`}
              onClick={() => setFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {visibleItems.length > 0 ? (
          viewMode === 'timeline' ? (
            <div className="field-grid">
              {TIMELINE_PHASES.map((group) => {
                const phaseItems = visibleItems.filter((item) => item.phase === group.id);
                const leftTodo = phaseItems.filter((item) => !item.done).length;
                if (phaseItems.length === 0) return null;
                return (
                  <section key={group.id} className="section-block">
                    <div className="section-header">
                      <h2 className="section-title" style={{ fontSize: '1.08rem' }}>
                        {group.label}
                      </h2>
                      <span className="badge badge-plum">{leftTodo} left</span>
                    </div>
                    <div className="field-grid">{phaseItems.map(renderTaskCard)}</div>
                  </section>
                );
              })}
              {visibleItems.some((item) => !item.phase) && (
                <section className="section-block">
                  <div className="section-header">
                    <h2 className="section-title" style={{ fontSize: '1.08rem' }}>
                      General
                    </h2>
                  </div>
                  <div className="field-grid">
                    {visibleItems.filter((item) => !item.phase).map(renderTaskCard)}
                  </div>
                </section>
              )}
            </div>
          ) : (
            <div className="field-grid">{visibleItems.map(renderTaskCard)}</div>
          )
        ) : (
          <div className="pixel-card empty-state">
            <h2 className="empty-state-title">No tasks in this view</h2>
            <p className="empty-state-copy">
              Add a wedding milestone or switch filters to review your remaining items.
            </p>
            <button type="button" className="btn-secondary" onClick={() => openAddModal()}>
              <PixelPlusIcon size={14} />
              Create task
            </button>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        title={editingId ? 'Edit task' : 'New checklist task'}
        subtitle="Track milestones, bookings, and deadlines."
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="btn-primary" onClick={handleSave}>
              {editingId ? 'Save changes' : 'Add task'}
            </button>
          </>
        }
      >
        <label className="field">
          <span className="field-label">Task Title *</span>
          <input
            className="field-input"
            type="text"
            maxLength={90}
            placeholder="e.g. Book photographer"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setFormError(null);
            }}
          />
        </label>

        <div className="field-grid two-col">
          <label className="field">
            <span className="field-label">Category</span>
            <select
              className="field-select"
              value={category}
              onChange={(e) => setCategory(e.target.value as ChecklistCategory)}
            >
              {Object.entries(CHECKLIST_CATEGORY_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">Priority</span>
            <select
              className="field-select"
              value={priority}
              onChange={(e) => setPriority(e.target.value as PriorityLevel)}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
        </div>

        <div className="field-grid two-col">
          <label className="field">
            <span className="field-label">Timeline Phase</span>
            <select
              className="field-select"
              value={phase}
              onChange={(e) => setPhase(e.target.value as TimelinePhase)}
            >
              {TIMELINE_PHASES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">Person in Charge</span>
            <select
              className="field-select"
              value={pic}
              onChange={(e) => setPic(e.target.value as TaskAssignee)}
            >
              {Object.entries(TASK_PIC_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="field">
          <span className="field-label">Due Date</span>
          <input
            className="field-input"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </label>

        <label className="field">
          <span className="field-label">Notes (Optional)</span>
          <textarea
            className="field-textarea"
            rows={2}
            maxLength={200}
            placeholder="Any reminders or details..."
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
