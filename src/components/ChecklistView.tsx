import { useEffect, useState } from 'react';
import {
  CHECKLIST_CATEGORY_LABELS,
  DOCUMENT_PACK_PRESETS,
  TASK_PIC_LABELS,
  TIMELINE_PHASES,
} from '../data/presets';
import { useI18n } from '../i18n/I18nContext';
import {
  CHECKLIST_CAT_I18N,
  TASK_PIC_I18N,
  TIMELINE_PHASE_I18N,
  TIMELINE_PHASE_LONG_I18N,
} from '../i18n/translations';
import type {
  ChecklistCategory,
  ChecklistItem,
  ChecklistSubItem,
  PriorityLevel,
  TaskAssignee,
  TimelinePhase,
} from '../types/wedding';
import { createId, formatShortDate, getDaysUntil, getTodayIso } from '../utils/formatters';
import { isValidIsoDate, sanitizeMultilineText, sanitizeText } from '../utils/validation';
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
  const { lang, L } = useI18n();
  const catLabels = CHECKLIST_CAT_I18N[lang];
  const picLabels = TASK_PIC_I18N[lang];
  const phaseLabels = TIMELINE_PHASE_I18N[lang];
  const phaseLongLabels = TIMELINE_PHASE_LONG_I18N[lang];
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
      onNotify(
        L(
          'All documents checked — marked finished in Checklist!',
          'Semua dokumen selesai — ditandai selesai di Daftar Tugas!'
        )
      );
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
    onNotify(
      L(`Added "${preset.title}" document bundle`, `Paket dokumen "${preset.title}" ditambahkan`)
    );
  }

  function handleCreateCustomBundle() {
    const cleanTitle = sanitizeText(bundleTitle, 90);
    if (!cleanTitle) {
      setBundleError(L('Please enter a document bundle title.', 'Masukkan judul paket dokumen.'));
      return;
    }
    const parsedLines = bundleItemsRaw
      .split('\n')
      .map((line) => sanitizeText(line, 90))
      .filter(Boolean);
    if (parsedLines.length === 0) {
      setBundleError(
        L(
          'Add at least one document item (one per line).',
          'Tambahkan minimal satu dokumen (satu per baris).'
        )
      );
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
      notes: sanitizeMultilineText(bundleNotes, 1500) || undefined,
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
    onNotify(L('Document bundle created', 'Paket dokumen dibuat'));
  }

  function handleDelete(id: string) {
    onChange(items.filter((item) => item.id !== id));
    onNotify(L('Task removed', 'Tugas dihapus'));
  }

  function handleSave() {
    const cleanTitle = sanitizeText(title, 90);
    if (!cleanTitle) {
      setFormError(L('Please enter a task title.', 'Masukkan judul tugas.'));
      return;
    }
    const cleanDueDate = dueDate.trim();
    if (cleanDueDate && !isValidIsoDate(cleanDueDate)) {
      setFormError(L('Please enter a valid due date.', 'Masukkan tanggal tenggat yang valid.'));
      return;
    }
    const cleanNotes = sanitizeMultilineText(notes, 1500);

    if (editingId) {
      onChange(
        items.map((item) =>
          item.id === editingId
            ? {
                ...item,
                title: cleanTitle,
                category,
                dueDate: cleanDueDate,
                priority,
                phase,
                pic,
                notes: cleanNotes || undefined,
              }
            : item
        )
      );
      onNotify(L('Task updated', 'Tugas diperbarui'));
    } else {
      onChange([
        {
          id: createId('task'),
          title: cleanTitle,
          category,
          dueDate: cleanDueDate,
          done: false,
          priority,
          phase,
          pic,
          notes: cleanNotes || undefined,
        },
        ...items,
      ]);
      onNotify(L('Task added', 'Tugas ditambahkan'));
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
          role="button"
          tabIndex={0}
          onClick={() => openEditModal(item)}
          onKeyDown={(e) => {
            if ((e.target as HTMLElement).closest('a, button, input, select')) return;
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openEditModal(item);
            }
          }}
          style={{ cursor: 'pointer' }}
        >
          <div className={`item-title ${item.done ? 'done' : ''}`}>{item.title}</div>
          <div className="item-meta">
            <span className={`badge cat-badge cat-${item.category}`}>
              {catLabels[item.category]}
            </span>
            {subTotal > 0 && (
              <button
                type="button"
                className={`badge ${subDone === subTotal ? 'badge-sage' : 'cat-badge cat-documents'}`}
                onClick={(e) => {
                  e.stopPropagation();
                  selectViewMode('documents');
                }}
                title={L('Open document checklist', 'Buka daftar dokumen')}
              >
                {subDone}/{subTotal} {L('docs', 'dokumen')}
              </button>
            )}
            {item.phase && (
              <span className="badge badge-neutral">{phaseLabels[item.phase]}</span>
            )}
            {item.pic && (
              <span className={`badge cat-badge pic-${item.pic}`}>
                PIC: {picLabels[item.pic]}
              </span>
            )}
            {item.priority === 'high' && !item.done && (
              <span className="badge badge-plum">{L('Priority', 'Prioritas')}</span>
            )}
            {item.dueDate && (
              <span className={isOverdue ? 'badge badge-danger' : 'field-hint'}>
                {isOverdue
                  ? `${L('Overdue', 'Terlewat')} · ${formatShortDate(item.dueDate, lang)}`
                  : `${L('Due', 'Tenggat')} ${formatShortDate(item.dueDate, lang)}`}
              </span>
            )}
          </div>
          {item.notes && <div className="field-hint multiline-notes">{item.notes}</div>}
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
        kicker={L('FUTURA · TIMELINE & DOCS', 'FUTURA · LINIMASA & DOKUMEN')}
        title={L('Checklist', 'Daftar Tugas')}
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
              {L('New doc pack', 'Paket dokumen baru')}
            </button>
          ) : (
            <button type="button" className="btn-primary" onClick={() => openAddModal()}>
              <PixelPlusIcon size={14} />
              {L('Add task', 'Tambah tugas')}
            </button>
          )
        }
      />

      <div className="page-content">
        <div className="pixel-card budget-hero-card">
          <div className="section-header">
            <span className="stat-value">
              {lang === 'id'
                ? `${doneCount} dari ${items.length} selesai`
                : `${doneCount} of ${items.length} done`}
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
            aria-label={L('Overall checklist progress', 'Progres daftar tugas')}
          >
            {Array.from({ length: 16 }).map((_, idx) => (
              <span
                key={idx}
                className={`pixel-progress-seg ${idx < filledSegments ? 'filled' : ''}`}
              />
            ))}
          </div>
        </div>

        <div className="segmented-tabs" role="tablist" aria-label={L('Checklist view mode', 'Mode tampilan daftar tugas')}>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'list'}
            className={`segmented-tab ${viewMode === 'list' ? 'active' : ''}`}
            onClick={() => selectViewMode('list')}
          >
            {L('Tasks', 'Tugas')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'documents'}
            className={`segmented-tab ${viewMode === 'documents' ? 'active' : ''}`}
            onClick={() => selectViewMode('documents')}
          >
            {L('Documents', 'Dokumen')}
            {totalDocChecks > 0 ? ` (${doneDocChecks}/${totalDocChecks})` : ''}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'timeline'}
            className={`segmented-tab ${viewMode === 'timeline' ? 'active' : ''}`}
            onClick={() => selectViewMode('timeline')}
          >
            {L('Timeline', 'Linimasa')}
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
                  <div className="row-title">{L('Document Checklists', 'Daftar Dokumen')}</div>
                  <div className="row-subtitle">
                    {L(
                      'Group legal & paperwork checklists here so your main task list stays clean. Checking every item automatically marks the parent task done.',
                      'Kelompokkan berkas administrasi di sini agar daftar tugas utama tetap rapi. Centang semua berkas untuk otomatis menandai tugas selesai.'
                    )}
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
                const tileCount = Math.max(1, subTotal);
                const filledTiles = subTotal > 0 ? subDone : bundle.done ? 1 : 0;

                return (
                  <section key={bundle.id} className="pixel-card doc-bundle-card">
                    <div className="section-header">
                      <div>
                        <div className="item-meta" style={{ marginBottom: 4 }}>
                          <span className="badge cat-badge cat-documents">{L('Documents', 'Dokumen')}</span>
                          <span className={`badge ${bundle.done ? 'badge-sage' : 'badge-warn'}`}>
                            {bundle.done
                              ? L('Complete ✓', 'Lengkap ✓')
                              : `${subDone}/${subTotal} ${L('ready', 'siap')}`}
                          </span>
                        </div>
                        <h2 className="doc-bundle-title">{bundle.title}</h2>
                        {bundle.notes && (
                          <p className="field-hint multiline-notes" style={{ margin: '2px 0 0' }}>
                            {bundle.notes}
                          </p>
                        )}
                      </div>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <button
                          type="button"
                          className="section-link"
                          onClick={() => openEditModal(bundle)}
                        >
                          {L('Edit', 'Ubah')}
                        </button>
                        <button
                          type="button"
                          className="icon-btn danger"
                          onClick={() => handleDelete(bundle.id)}
                          aria-label={`Delete ${bundle.title}`}
                        >
                          <PixelTrashIcon size={15} />
                        </button>
                      </div>
                    </div>

                    <div
                      className="pixel-progress-track"
                      role="progressbar"
                      aria-valuenow={pct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${bundle.title} completion`}
                    >
                      {Array.from({ length: tileCount }).map((_, idx) => (
                        <span
                          key={idx}
                          className={`pixel-progress-seg ${idx < filledTiles ? 'filled' : ''}`}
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
                        placeholder={L('Add document item (e.g. Surat N1)...', 'Tambah item dokumen (cth. Surat N1)...')}
                        value={docDrafts[bundle.id] ?? ''}
                        onChange={(e) =>
                          setDocDrafts((prev) => ({ ...prev, [bundle.id]: e.target.value }))
                        }
                      />
                      <button type="submit" className="btn-secondary doc-add-btn">
                        <PixelPlusIcon size={13} />
                        {L('Add', 'Tambah')}
                      </button>
                    </form>
                  </section>
                );
              })
            ) : (
              <div className="pixel-card empty-state">
                <h2 className="empty-state-title">
                  {L('No document checklists yet', 'Belum ada daftar dokumen')}
                </h2>
                <p className="empty-state-copy">
                  {L(
                    'Pick a starter pack above or create a custom document bundle. Every bundle appears as one tidy task in your main Checklist.',
                    'Pilih paket bawaan di atas atau buat paket dokumen sendiri. Setiap paket tampil rapi sebagai satu tugas di Daftar Tugas.'
                  )}
                </p>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setNewBundleOpen(true)}
                >
                  <PixelPlusIcon size={14} />
                  {L('Create document bundle', 'Buat paket dokumen')}
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="filter-toolbar">
              <div className="filter-strip" role="tablist" aria-label={L('Filter tasks by status', 'Filter tugas berdasarkan status')}>
                {(
                  [
                    { id: 'all', label: `${L('All', 'Semua')} (${items.length})` },
                    { id: 'todo', label: `${L('To do', 'Belum')} (${items.length - doneCount})` },
                    { id: 'overdue', label: `${L('Overdue', 'Terlewat')} (${overdueCount})` },
                    { id: 'done', label: `${L('Done', 'Selesai')} (${doneCount})` },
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
                  aria-label={L('Filter tasks by category', 'Filter tugas berdasarkan kategori')}
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as 'all' | ChecklistCategory)}
                >
                  <option value="all">{L('All categories', 'Semua kategori')}</option>
                  {ALL_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {catLabels[cat]} ({items.filter((i) => i.category === cat).length})
                    </option>
                  ))}
                </select>

                <select
                  className="filter-select"
                  aria-label={L('Filter tasks by PIC', 'Filter tugas berdasarkan PIC')}
                  value={picFilter}
                  onChange={(e) => setPicFilter(e.target.value as 'all' | TaskAssignee)}
                >
                  <option value="all">{L('All PIC', 'Semua PIC')}</option>
                  {(Object.keys(TASK_PIC_LABELS) as TaskAssignee[]).map((p) => (
                    <option key={p} value={p}>
                      PIC: {picLabels[p]} ({items.filter((i) => (i.pic ?? 'both') === p).length})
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
                            {phaseLongLabels[group.id]}
                          </h2>
                          <span className="badge badge-plum">
                            {leftTodo} {L('left', 'tersisa')}
                          </span>
                        </div>
                        <div className="field-grid">{phaseItems.map(renderTaskCard)}</div>
                      </section>
                    );
                  })}
                  {visibleItems.some((item) => !item.phase) && (
                    <section className="section-block">
                      <div className="section-header">
                        <h2 className="section-title" style={{ fontSize: '1.08rem' }}>
                          {L('General', 'Umum')}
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
                <h2 className="empty-state-title">
                  {L('No tasks in this view', 'Tidak ada tugas di tampilan ini')}
                </h2>
                <p className="empty-state-copy">
                  {L(
                    'Add a wedding milestone or switch filters to review your remaining items.',
                    'Tambahkan tugas pernikahan atau ubah filter untuk melihat sisa persiapan.'
                  )}
                </p>
                <button type="button" className="btn-secondary" onClick={() => openAddModal()}>
                  <PixelPlusIcon size={14} />
                  {L('Create task', 'Buat tugas')}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Add / Edit Single Task Modal */}
      <Modal
        open={modalOpen}
        title={editingId ? L('Edit task', 'Ubah tugas') : L('New checklist task', 'Tugas baru')}
        subtitle={L('Track milestones, bookings, and deadlines.', 'Catat target, booking, dan tenggat waktu.')}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>
              {L('Cancel', 'Batal')}
            </button>
            <button type="button" className="btn-primary" onClick={handleSave}>
              {editingId ? L('Save changes', 'Simpan perubahan') : L('Add task', 'Tambah tugas')}
            </button>
          </>
        }
      >
        <label className="field">
          <span className="field-label">{L('Task Title *', 'Judul Tugas *')}</span>
          <input
            className="field-input"
            type="text"
            maxLength={90}
            placeholder={L('e.g. Book photographer', 'cth. Booking fotografer')}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setFormError(null);
            }}
          />
        </label>

        <div className="field-grid two-col">
          <label className="field">
            <span className="field-label">{L('Category', 'Kategori')}</span>
            <select
              className="field-select"
              value={category}
              onChange={(e) => setCategory(e.target.value as ChecklistCategory)}
            >
              {ALL_CATEGORIES.map((k) => (
                <option key={k} value={k}>
                  {catLabels[k]}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">{L('Priority', 'Prioritas')}</span>
            <select
              className="field-select"
              value={priority}
              onChange={(e) => setPriority(e.target.value as PriorityLevel)}
            >
              <option value="low">{L('Low', 'Rendah')}</option>
              <option value="medium">{L('Medium', 'Sedang')}</option>
              <option value="high">{L('High', 'Tinggi')}</option>
            </select>
          </label>
        </div>

        <div className="field-grid two-col">
          <label className="field">
            <span className="field-label">{L('Timeline Phase', 'Tahap Linimasa')}</span>
            <select
              className="field-select"
              value={phase}
              onChange={(e) => setPhase(e.target.value as TimelinePhase)}
            >
              {TIMELINE_PHASES.map((p) => (
                <option key={p.id} value={p.id}>
                  {phaseLongLabels[p.id]}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">{L('Person in Charge', 'Penanggung Jawab (PIC)')}</span>
            <select
              className="field-select"
              value={pic}
              onChange={(e) => setPic(e.target.value as TaskAssignee)}
            >
              {(Object.keys(TASK_PIC_LABELS) as TaskAssignee[]).map((k) => (
                <option key={k} value={k}>
                  {picLabels[k]}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="field">
          <span className="field-label">{L('Due Date', 'Tanggal Tenggat')}</span>
          <input
            className="field-input"
            type="date"
            value={dueDate}
            onChange={(e) => {
              setDueDate(e.target.value);
              setFormError(null);
            }}
          />
        </label>

        <label className="field">
          <span className="field-label-row">
            <span className="field-label">
              {L('Description / Notes (Optional)', 'Deskripsi / Catatan (Opsional)')}
            </span>
            <span className="field-hint">{notes.length}/1500</span>
          </span>
          <textarea
            className="field-textarea"
            rows={4}
            maxLength={1500}
            placeholder={L(
              '- Confirm setup & timing\n- Bring checklist or contract\n- Follow up with vendor',
              '- Konfirmasi jadwal & detail\n- Bawa berkas atau kontrak\n- Follow up ke vendor'
            )}
            value={notes}
            onChange={(e) => {
              setNotes(e.target.value);
              setFormError(null);
            }}
          />
          <span className="field-hint">
            {L(
              'Line breaks and bullet points are preserved when saved.',
              'Baris baru dan poin-poin akan tetap tersimpan rapi.'
            )}
          </span>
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
        title={L('New document bundle', 'Paket dokumen baru')}
        subtitle={L(
          'Keep multiple documents grouped as a single checklist task.',
          'Kelompokkan beberapa dokumen dalam satu tugas daftar periksa.'
        )}
        onClose={() => setNewBundleOpen(false)}
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setNewBundleOpen(false)}>
              {L('Cancel', 'Batal')}
            </button>
            <button type="button" className="btn-primary" onClick={handleCreateCustomBundle}>
              {L('Create bundle', 'Buat paket')}
            </button>
          </>
        }
      >
        <label className="field">
          <span className="field-label">{L('Bundle Title *', 'Judul Paket *')}</span>
          <input
            className="field-input"
            type="text"
            maxLength={90}
            placeholder={L('e.g. KUA & Civil Paperwork', 'cth. Berkas KUA & Catatan Sipil')}
            value={bundleTitle}
            onChange={(e) => {
              setBundleTitle(e.target.value);
              setBundleError(null);
            }}
          />
        </label>

        <label className="field">
          <span className="field-label">{L('Documents (one per line) *', 'Daftar Dokumen (satu per baris) *')}</span>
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
          <span className="field-label">{L('Description / Notes (Optional)', 'Deskripsi / Catatan (Opsional)')}</span>
          <textarea
            className="field-textarea"
            rows={3}
            maxLength={1500}
            placeholder={L('Where to submit or deadline notes...', 'Tempat pengumpulan atau tenggat...')}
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
