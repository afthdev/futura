import { useState, type ChangeEvent } from 'react';
import { MOODBOARD_CATEGORY_LABELS } from '../data/presets';
import type { MoodboardCategory, MoodboardItem } from '../types/wedding';
import { createId } from '../utils/formatters';
import { processSafeImageUpload, sanitizeText } from '../utils/validation';
import { Modal } from './Modal';
import { PixelPlusIcon, PixelTrashIcon } from './PixelIcons';
import { SubpageHeader } from './SubpageHeader';

interface MoodboardViewProps {
  items: MoodboardItem[];
  onChange: (next: MoodboardItem[]) => void;
  onNotify: (message: string) => void;
  onOpenMenu: () => void;
}

export function MoodboardView({ items, onChange, onNotify, onOpenMenu }: MoodboardViewProps) {
  const [filter, setFilter] = useState<'all' | MoodboardCategory>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<MoodboardCategory>('decor');
  const [notes, setNotes] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | null>(null);

  const visibleItems = items.filter((item) =>
    filter === 'all' ? true : item.category === filter
  );

  async function handleImageUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFormError(null);
    try {
      const safeUrl = await processSafeImageUpload(file, {
        maxDimension: 420,
        cropSquare: false,
      });
      setImageDataUrl(safeUrl);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not process image.');
    }
  }

  function handleSave() {
    const cleanTitle = sanitizeText(title, 70);
    if (!cleanTitle && !imageDataUrl) {
      setFormError('Please enter a title or upload an inspiration image.');
      return;
    }
    const nextItem: MoodboardItem = {
      id: createId('mood'),
      title: cleanTitle || MOODBOARD_CATEGORY_LABELS[category],
      category,
      notes: sanitizeText(notes, 180) || undefined,
      imageDataUrl,
    };
    onChange([nextItem, ...items]);
    setModalOpen(false);
    onNotify('Moodboard item added');
  }

  function handleDelete(id: string) {
    onChange(items.filter((i) => i.id !== id));
    onNotify('Moodboard item removed');
  }

  return (
    <>
      <SubpageHeader
        kicker="FUTURA · VISUAL CONCEPT"
        title="Moodboard"
        onOpenMenu={onOpenMenu}
        action={
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setTitle('');
              setCategory('decor');
              setNotes('');
              setImageDataUrl(undefined);
              setFormError(null);
              setModalOpen(true);
            }}
          >
            <PixelPlusIcon size={14} />
            Add pin
          </button>
        }
      />

      <div className="page-content">
        <div className="filter-strip" role="tablist" aria-label="Filter moodboard">
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'all'}
            className={`filter-pill ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            All ({items.length})
          </button>
          {Object.entries(MOODBOARD_CATEGORY_LABELS).map(([k, label]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={filter === k}
              className={`filter-pill ${filter === k ? 'active' : ''}`}
              onClick={() => setFilter(k as MoodboardCategory)}
            >
              {label}
            </button>
          ))}
        </div>

        {visibleItems.length > 0 ? (
          <div className="moodboard-grid">
            {visibleItems.map((item) => (
              <article key={item.id} className="pixel-card moodboard-card">
                {item.imageDataUrl && (
                  <img
                    src={item.imageDataUrl}
                    alt={item.title}
                    className="moodboard-img"
                  />
                )}
                <div className="moodboard-body">
                  <div className="item-title-row">
                    <span className="item-title">{item.title}</span>
                    <button
                      type="button"
                      className="icon-btn danger"
                      onClick={() => handleDelete(item.id)}
                      aria-label={`Delete ${item.title}`}
                    >
                      <PixelTrashIcon size={14} />
                    </button>
                  </div>
                  <div className="item-meta">
                    <span className={`badge cat-badge cat-${item.category}`}>
                      {MOODBOARD_CATEGORY_LABELS[item.category]}
                    </span>
                  </div>
                  {item.notes && <div className="field-hint">{item.notes}</div>}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="pixel-card empty-state">
            <h2 className="empty-state-title">Your wedding moodboard</h2>
            <p className="empty-state-copy">
              Pin venue photos, attire silhouettes, floral palettes, and makeup references offline.
            </p>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        title="Add moodboard pin"
        subtitle="Images are compressed locally and stay private on your device."
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="btn-primary" onClick={handleSave}>
              Save pin
            </button>
          </>
        }
      >
        <label className="field">
          <span className="field-label">Title *</span>
          <input
            className="field-input"
            type="text"
            maxLength={70}
            placeholder="e.g. Garden arch florals"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setFormError(null);
            }}
          />
        </label>
        <label className="field">
          <span className="field-label">Category</span>
          <select
            className="field-select"
            value={category}
            onChange={(e) => setCategory(e.target.value as MoodboardCategory)}
          >
            {Object.entries(MOODBOARD_CATEGORY_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <div className="field">
          <span className="field-label">Photo (Optional)</span>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <label className="btn-secondary" style={{ cursor: 'pointer' }}>
              {imageDataUrl ? 'Change image' : 'Upload image'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={handleImageUpload}
              />
            </label>
            {imageDataUrl && (
              <button
                type="button"
                className="btn-danger"
                onClick={() => setImageDataUrl(undefined)}
              >
                Remove
              </button>
            )}
          </div>
        </div>
        <label className="field">
          <span className="field-label">Palette / Notes</span>
          <textarea
            className="field-textarea"
            rows={2}
            maxLength={180}
            placeholder="Color tones, fabric notes, or vendor ideas..."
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
