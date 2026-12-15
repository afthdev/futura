import { useEffect, useState } from 'react';
import {
  CHECKLIST_CATEGORY_LABELS,
  DOCUMENT_PACK_PRESETS,
  TASK_PIC_LABELS,
  TIMELINE_PHASE_LABELS,
  TIMELINE_PHASES,
} from '../data/presets';
import type {
  ChecklistCategory,
  ChecklistItem,
  ChecklistSubItem,
  PriorityLevel,
  TaskAssignee,
  TimelinePhase,
} from '../types/wedding';
import { createId, formatShortDate, getDaysUntil, getTodayIso } from '../utils/formatters';
import { isValidIsoDate, sanitizeText } from '../utils/validation';
import { Modal } from './Modal';
import {
  PixelCheckSolidIcon,
  PixelDocumentIcon,
  PixelPlusIcon,
  PixelTrashIcon,
} from './PixelIcons';
import { SubpageHeader } from './SubpageHeader';

export type ChecklistSubTab = 'list' | 'documents' | 'timeline';

interface ChecklistViewProps {
  items: ChecklistItem[];
  requestedSubTab?: string;
  onSubTabChange?: (subTab: ChecklistSubTab) => void;
  onChange: (next: ChecklistItem[]) => void;
  onNotify: (message: string) => void;
  onOpenMenu: () => void;
}

type ChecklistFilter = 'all' | 'todo' | 'overdue' | 'done';

const ALL_CATEGORIES = Object.keys(CHECKLIST_CATEGORY_LABELS) as ChecklistCategory[];

export function ChecklistView({
  items,
  requestedSubTab,
  onSubTabChange,
  onChange,
  onNotify,
  onOpenMenu,
}: ChecklistViewProps) {
  const [viewMode, setViewMode] = useState<ChecklistSubTab>(() =>
    requestedSubTab === 'documents' || requestedSubTab === 'timeline' ? requestedSubTab : 'list'
  );
  useEffect(() => {
    if (requestedSubTab === 'list' || requestedSubTab === 'documents' || requestedSubTab === 'timeline') {
      setViewMode(requestedSubTab);
    }
  }, [requestedSubTab]);

  function selectViewMode(next: ChecklistSubTab) {
    setViewMode(next);
    onSubTabChange?.(next);
  }

  const [filter, setFilter] = useState<ChecklistFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ChecklistCategory>('all');
  const [picFilter, setPicFilter] = useState<'all' | TaskAssignee>('all');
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

  // Quick-add document input per document bundle
  const [docDrafts, setDocDrafts] = useState<Record<string, string>>({});
  const [newBundleOpen, setNewBundleOpen] = useState(false);
  const [bundleTitle, setBundleTitle] = useState('');
  const [bundleNotes, setBundleNotes] = useState('');
  const [bundleItemsRaw, setBundleItemsRaw] = useState('');
  const [bundleError, setBundleError] = useState<string | null>(null);

  const doneCount = items.filter((item) => item.done).length;
  const overdueCount = items.filter((item) => {
    if (item.done || !item.dueDate) return false;
    const days = getDaysUntil(item.dueDate);
    return days !== null && days < 0;
  }).length;

  const documentBundles = items.filter(
    (item) => item.category === 'documents' || (item.subtasks && item.subtasks.length > 0)
  );
  const totalDocChecks = documentBundles.reduce(
    (sum, b) => sum + (b.subtasks?.length ?? 0),
    0
  );
  const doneDocChecks = documentBundles.reduce(
    (sum, b) => sum + (b.subtasks?.filter((s) => s.done).length ?? 0),
    0
  );

  const filledSegments =
    items.length > 0 ? Math.round((doneCount / items.length) * 16) : 0;

  const visibleItems = items
    .filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (picFilter !== 'all' && (item.pic ?? 'both') !== picFilter) return false;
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
    setCategory(categoryFilter !== 'all' ? categoryFilter : 'venue');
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
      items.map((item) => {
        if (item.id !== id) return item;
        const nextDone = !item.done;
        if (item.subtasks && item.subtasks.length > 0) {
          return {
            ...item,
            done: nextDone,
            subtasks: item.subtasks.map((s) => ({ ...s, done: nextDone })),
          };
        }
        return { ...item, done: nextDone };
      })
    );
  }

  function handleToggleSubtask(taskId: string, subId: string) {
    let completedWholeBundle = false;
    const next = items.map((item) => {
      if (item.id !== taskId) return item;
      const updatedSubs = (item.subtasks ?? []).map((sub) =>
        sub.id === subId ? { ...sub, done: !sub.done } : sub
      );
      const allDone = updatedSubs.length > 0 && updatedSubs.every((s) => s.done);
      if (allDone && !item.done) {
        completedWholeBundle = true;
      }
      return {
        ...item,
        subtasks: updatedSubs,
        done: allDone,
      };
    });
    onChange(next);
    if (completedWholeBundle) {
      onNotify('All documents checked — marked finished in Checklist!');
    }
  }

  function handleAddDocSubItem(taskId: string) {
    const raw = docDrafts[taskId] ?? '';
    const clean = sanitizeText(raw, 90);
    if (!clean) return;
    const newSub: ChecklistSubItem = {
      id: createId('doc'),
      title: clean,
      done: false,
    };
    onChange(
      items.map((item) => {
        if (item.id !== taskId) return item;
        const nextSubs = [...(item.subtasks ?? []), newSub];
        return {
          ...item,
          subtasks: nextSubs,
          done: false,
        };
      })
    );
    setDocDrafts((prev) => ({ ...prev, [taskId]: '' }));
  }

  function handleDeleteDocSubItem(taskId: string, subId: string) {
    onChange(
      items.map((item) => {
        if (item.id !== taskId) return item;
        const nextSubs = (item.subtasks ?? []).filter((s) => s.id !== subId);
        return {
          ...item,
          subtasks: nextSubs,
          done: nextSubs.length > 0 ? nextSubs.every((s) => s.done) : item.done,
        };
      })
    );
  }

  function handleAddPresetBundle(presetId: string) {
    const preset = DOCUMENT_PACK_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    const bundle: ChecklistItem = {
      id: createId('docpack'),
      title: preset.title,
      category: 'documents',
      dueDate: '',
      done: false,
      priority: 'high',
      phase: preset.phase,
      pic: 'both',
      notes: preset.notes,
      subtasks: preset.items.map((docName) => ({
        id: createId('doc'),
        title: docName,
        done: false,
      })),
    };
    onChange([bundle, ...items]);
    onNotify(`Added "${preset.title}" document bundle`);
  }

  function handleCreateCustomBundle() {
    const cleanTitle = sanitizeText(bundleTitle, 90);
    if (!cleanTitle) {
      setBundleError('Please enter a document bundle title.');
      return;
    }
    const parsedLines = bundleItemsRaw
      .split('\n')
      .map((line) => sanitizeText(line, 90))
      .filter(Boolean);
    if (parsedLines.length === 0) {
      setBundleError('Add at least one document item (one per line).');
      return;
    }
    const bundle: ChecklistItem = {
      id: createId('docpack'),
      title: cleanTitle,
      category: 'documents',
      dueDate: '',
      done: false,
      priority: 'medium',
      phase: '1-3m',
      pic: 'both',
      notes: sanitizeText(bundleNotes, 200) || undefined,
      subtasks: parsedLines.map((docName) => ({
        id: createId('doc'),
        title: docName,
        done: false,
      })),
    };
    onChange([bundle, ...items]);
    setNewBundleOpen(false);
    setBundleTitle('');
    setBundleNotes('');
    setBundleItemsRaw('');
    setBundleError(null);
    onNotify('Document bundle created');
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
    const subTotal = item.subtasks?.length ?? 0;
    const subDone = item.subtasks?.filter((s) => s.done).length ?? 0;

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
            <span className={`badge cat-badge cat-${item.category}`}>
              {CHECKLIST_CATEGORY_LABELS[item.category]}
            </span>
            {subTotal > 0 && (
              <button
                type="button"
                className={`badge ${subDone === subTotal ? 'badge-sage' : 'cat-badge cat-documents'}`}
                onClick={(e) => {
                  e.stopPropagation();
                  selectViewMode('documents');
                }}
                title="Open document checklist"
              >
                {subDone}/{subTotal} docs
              </button>
            )}
            {item.phase && (
              <span className="badge badge-neutral">{TIMELINE_PHASE_LABELS[item.phase]}</span>
            )}
            {item.pic && (
              <span className={`badge cat-badge pic-${item.pic}`}>
                PIC: {TASK_PIC_LABELS[item.pic]}
              </span>
            )}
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
        kicker="FUTURA · TIMELINE & DOCS"
        title="Checklist"
        onOpenMenu={onOpenMenu}
        action={
          viewMode === 'documents' ? (
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                setBundleTitle('');
                setBundleNotes('');
                setBundleItemsRaw('');
                setBundleError(null);
                setNewBundleOpen(true);
              }}
            >
              <PixelPlusIcon size={14} />
              New doc pack
            </button>
          ) : (
            <button type="button" className="btn-primary" onClick={() => openAddModal()}>
              <PixelPlusIcon size={14} />
              Add task
            </button>
          )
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
            onClick={() => selectViewMode('list')}
          >
            Tasks
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'documents'}
            className={`segmented-tab ${viewMode === 'documents' ? 'active' : ''}`}
            onClick={() => selectViewMode('documents')}
          >
            Documents{totalDocChecks > 0 ? ` (${doneDocChecks}/${totalDocChecks})` : ''}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'timeline'}
            className={`segmented-tab ${viewMode === 'timeline' ? 'active' : ''}`}
            onClick={() => selectViewMode('timeline')}
          >
            Timeline
          </button>
        </div>

        {viewMode === 'documents' ? (
          <div className="field-grid">
            <div className="pixel-card doc-intro-card">
              <div className="doc-intro-row">
                <span className="row-icon-box cat-documents">
                  <PixelDocumentIcon size={16} />
                </span>
                <div className="row-body">
                  <div className="row-title">Document Checklists</div>
                  <div className="row-subtitle">
                    Group legal &amp; paperwork checklists here so your main task list stays clean.
                    Checking every item automatically marks the parent task done.
                  </div>
                </div>
              </div>
              <div className="filter-strip">
                {DOCUMENT_PACK_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className="filter-pill"
                    onClick={() => handleAddPresetBundle(preset.id)}
                  >
                    + {preset.title}
                  </button>
                ))}
              </div>
            </div>

            {documentBundles.length > 0 ? (
              documentBundles.map((bundle) => {
                const subs = bundle.subtasks ?? [];
                const subDone = subs.filter((s) => s.done).length;
                const subTotal = subs.length;
                const pct = subTotal > 0 ? Math.round((subDone / subTotal) * 100) : bundle.done ? 100 : 0;
                const segs = Math.round((pct / 100) * 10);

                return (
                  <section key={bundle.id} className="pixel-card doc-bundle-card">
                    <div className="section-header">
                      <div>
                        <div className="item-meta" style={{ marginBottom: 4 }}>
                          <span className="badge cat-badge cat-documents">Documents</span>
                          <span className={`badge ${bundle.done ? 'badge-sage' : 'badge-warn'}`}>
                            {bundle.done ? 'Complete ✓' : `${subDone}/${subTotal} ready`}
                          </span>
                        </div>
                        <h2 className="doc-bundle-title">{bundle.title}</h2>
                        {bundle.notes && <p className="field-hint" style={{ margin: '2px 0 0' }}>{bundle.notes}</p>}
                      </div>
                      <button
                        type="button"
                        className="icon-btn danger"
                        onClick={() => handleDelete(bundle.id)}
                        aria-label={`Delete ${bundle.title}`}
                      >
                        <PixelTrashIcon size={15} />
                      </button>
                    </div>

                    <div
                      className="pixel-progress-track"
                      role="progressbar"
                      aria-valuenow={pct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${bundle.title} completion`}
                    >
                      {Array.from({ length: 10 }).map((_, idx) => (
                        <span
                          key={idx}
                          className={`pixel-progress-seg ${idx < segs ? 'filled' : ''}`}
                        />
                      ))}
                    </div>

                    <div className="doc-sublist">
                      {subs.map((sub) => (
                        <div key={sub.id} className="doc-subrow">
                          <button
                            type="button"
                            className={`pixel-checkbox doc-checkbox ${sub.done ? 'checked' : ''}`}
                            onClick={() => handleToggleSubtask(bundle.id, sub.id)}
                            aria-label={sub.done ? `Uncheck "${sub.title}"` : `Check "${sub.title}"`}
                            aria-pressed={sub.done}
                          >
                            {sub.done && <PixelCheckSolidIcon size={12} />}
                          </button>
                          <span className={`doc-sub-title ${sub.done ? 'done' : ''}`}>
                            {sub.title}
                          </span>
                          <button
                            type="button"
                            className="icon-btn danger doc-sub-del"
                            onClick={() => handleDeleteDocSubItem(bundle.id, sub.id)}
                            aria-label={`Remove ${sub.title}`}
                          >
                            <PixelTrashIcon size={13} />
                          </button>
                        </div>
                      ))}
                    </div>

                    <form
                      className="doc-add-form"
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleAddDocSubItem(bundle.id);
                      }}
                    >
                      <input
                        className="field-input doc-add-input"
                        type="text"
                        maxLength={90}
                        placeholder="Add document item (e.g. Surat N1)..."
                        value={docDrafts[bundle.id] ?? ''}
                        onChange={(e) =>
                          setDocDrafts((prev) => ({ ...prev, [bundle.id]: e.target.value }))
                        }
                      />
                      <button type="submit" className="btn-secondary doc-add-btn">
                        <PixelPlusIcon size={13} />
                        Add
                      </button>
                    </form>
                  </section>
                );
              })
            ) : (
              <div className="pixel-card empty-state">
                <h2 className="empty-state-title">No document checklists yet</h2>
                <p className="empty-state-copy">
                  Pick a starter pack above or create a custom document bundle. Every bundle appears
                  as one tidy task in your main Checklist.
                </p>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setNewBundleOpen(true)}
                >
                  <PixelPlusIcon size={14} />
                  Create document bundle
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="filter-toolbar">
              <div className="filter-strip" role="tablist" aria-label="Filter tasks by status">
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

              <div className="filter-select-group">
                <select
                  className="filter-select"
                  aria-label="Filter tasks by category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as 'all' | ChecklistCategory)}
                >
                  <option value="all">All categories</option>
                  {ALL_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {CHECKLIST_CATEGORY_LABELS[cat]} (
                      {items.filter((i) => i.category === cat).length})
                    </option>
                  ))}
                </select>

                <select
                  className="filter-select"
                  aria-label="Filter tasks by PIC"
                  value={picFilter}
                  onChange={(e) => setPicFilter(e.target.value as 'all' | TaskAssignee)}
                >
                  <option value="all">All PIC</option>
                  {(Object.keys(TASK_PIC_LABELS) as TaskAssignee[]).map((p) => (
                    <option key={p} value={p}>
                      PIC: {TASK_PIC_LABELS[p]} (
                      {items.filter((i) => (i.pic ?? 'both') === p).length})
                    </option>
                  ))}
                </select>
              </div>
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
          </>
        )}
      </div>

      {/* Add / Edit Single Task Modal */}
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

      {/* New Document Bundle Modal */}
      <Modal
        open={newBundleOpen}
        title="New document bundle"
        subtitle="Keep multiple documents grouped as a single checklist task."
        onClose={() => setNewBundleOpen(false)}
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setNewBundleOpen(false)}>
              Cancel
            </button>
            <button type="button" className="btn-primary" onClick={handleCreateCustomBundle}>
              Create bundle
            </button>
          </>
        }
      >
        <label className="field">
          <span className="field-label">Bundle Title *</span>
          <input
            className="field-input"
            type="text"
            maxLength={90}
            placeholder="e.g. KUA & Civil Paperwork"
            value={bundleTitle}
            onChange={(e) => {
              setBundleTitle(e.target.value);
              setBundleError(null);
            }}
          />
        </label>

        <label className="field">
          <span className="field-label">Documents (one per line) *</span>
          <textarea
            className="field-textarea"
            rows={5}
            maxLength={1200}
            placeholder={'KTP Bride & Groom\nFamily Card (KK)\nBirth Certificate\nSurat Pengantar RT/RW'}
            value={bundleItemsRaw}
            onChange={(e) => {
              setBundleItemsRaw(e.target.value);
              setBundleError(null);
            }}
          />
        </label>

        <label className="field">
          <span className="field-label">Notes (Optional)</span>
          <input
            className="field-input"
            type="text"
            maxLength={200}
            placeholder="Where to submit or deadline notes..."
            value={bundleNotes}
            onChange={(e) => setBundleNotes(e.target.value)}
          />
        </label>

        {bundleError && (
          <p className="field-error" role="alert">
            {bundleError}
          </p>
        )}
      </Modal>
    </>
  );
}
