import { useState, type ChangeEvent } from 'react';
import { useI18n } from '../i18n/I18nContext';
import { MOODBOARD_CAT_I18N } from '../i18n/translations';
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

const ALL_MOOD_CATS: MoodboardCategory[] = [
  'venue',
  'attire',
  'decor',
  'makeup',
  'photo',
  'other',
];

export function MoodboardView({ items, onChange, onNotify, onOpenMenu }: MoodboardViewProps) {
  const { lang, L } = useI18n();
  const catLabels = MOODBOARD_CAT_I18N[lang];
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
      setFormError(
        err instanceof Error ? err.message : L('Could not process image.', 'Tidak dapat memproses gambar.')
      );
    }
  }

  function handleSave() {
    const cleanTitle = sanitizeText(title, 70);
    if (!cleanTitle && !imageDataUrl) {
      setFormError(
        L(
          'Please enter a title or upload an inspiration image.',
          'Masukkan judul atau unggah gambar inspirasi.'
        )
      );
      return;
    }
    const nextItem: MoodboardItem = {
      id: createId('mood'),
      title: cleanTitle || catLabels[category],
      category,
      notes: sanitizeText(notes, 180) || undefined,
      imageDataUrl,
    };
    onChange([nextItem, ...items]);
    setModalOpen(false);
    onNotify(L('Moodboard item added', 'Inspirasi ditambahkan'));
  }

  function handleDelete(id: string) {
    onChange(items.filter((i) => i.id !== id));
    onNotify(L('Moodboard item removed', 'Inspirasi dihapus'));
  }

  return (
    <>
      <SubpageHeader
        kicker={L('FUTURA · VISUAL CONCEPT', 'FUTURA · KONSEP VISUAL')}
        title={L('Moodboard', 'Papan Inspirasi')}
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
            {L('Add pin', 'Tambah pin')}
          </button>
        }
      />

      <div className="page-content">
        <div className="filter-strip" role="tablist" aria-label={L('Filter moodboard', 'Filter papan inspirasi')}>
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'all'}
            className={`filter-pill ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            {L('All', 'Semua')} ({items.length})
          </button>
          {ALL_MOOD_CATS.map((k) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={filter === k}
              className={`filter-pill ${filter === k ? 'active' : ''}`}
              onClick={() => setFilter(k)}
            >
              {catLabels[k]}
            </button>
          ))}
        </div>

        {visibleItems.length > 0 ? (
          <div className="moodboard-grid">
            {visibleItems.map((item) => (
              <article key={item.id} className="pixel-card moodboard-card">
                {item.imageDataUrl && (
                  <img src={item.imageDataUrl} alt={item.title} className="moodboard-img" />
                )}
                <div className="moodboard-body">
                  <div className="item-title-row">
                    <span className="item-title">{item.title}</span>
                    <button
                      type="button"
                      className="icon-btn danger"
                      onClick={() => handleDelete(item.id)}
                      aria-label={L(`Delete ${item.title}`, `Hapus ${item.title}`)}
                    >
                      <PixelTrashIcon size={14} />
                    </button>
                  </div>
                  <div className="item-meta">
                    <span className={`badge cat-badge cat-${item.category}`}>
                      {catLabels[item.category]}
                    </span>
                  </div>
                  {item.notes && <div className="field-hint">{item.notes}</div>}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="pixel-card empty-state">
            <h2 className="empty-state-title">
              {L('Your wedding moodboard', 'Papan inspirasi pernikahan')}
            </h2>
            <p className="empty-state-copy">
              {L(
                'Pin venue photos, attire silhouettes, floral palettes, and makeup references offline.',
                'Simpan foto venue, inspirasi busana, palet bunga, dan referensi makeup secara offline.'
              )}
            </p>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        title={L('Add moodboard pin', 'Tambah pin inspirasi')}
        subtitle={L(
          'Images are compressed locally and stay private on your device.',
          'Gambar dikompresi secara lokal dan tetap privat di perangkat kalian.'
        )}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>
              {L('Cancel', 'Batal')}
            </button>
            <button type="button" className="btn-primary" onClick={handleSave}>
              {L('Save pin', 'Simpan pin')}
            </button>
          </>
        }
      >
        <label className="field">
          <span className="field-label">{L('Title *', 'Judul *')}</span>
          <input
            className="field-input"
            type="text"
            maxLength={70}
            placeholder={L('e.g. Garden arch florals', 'cth. Dekorasi bunga taman')}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setFormError(null);
            }}
          />
        </label>
        <label className="field">
          <span className="field-label">{L('Category', 'Kategori')}</span>
          <select
            className="field-select"
            value={category}
            onChange={(e) => setCategory(e.target.value as MoodboardCategory)}
          >
            {ALL_MOOD_CATS.map((k) => (
              <option key={k} value={k}>
                {catLabels[k]}
              </option>
            ))}
          </select>
        </label>
        <div className="field">
          <span className="field-label">{L('Photo (Optional)', 'Foto (Opsional)')}</span>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <label className="btn-secondary" style={{ cursor: 'pointer' }}>
              {imageDataUrl
                ? L('Change image', 'Ganti gambar')
                : L('Upload image', 'Unggah gambar')}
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
                {L('Remove', 'Hapus')}
              </button>
            )}
          </div>
        </div>
        <label className="field">
          <span className="field-label">{L('Palette / Notes', 'Palet Warna / Catatan')}</span>
          <textarea
            className="field-textarea"
            rows={2}
            maxLength={180}
            placeholder={L(
              'Color tones, fabric notes, or vendor ideas...',
              'Nuansa warna, bahan kain, atau ide vendor...'
            )}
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
