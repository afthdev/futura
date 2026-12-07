import { useState, type ChangeEvent } from 'react';
import { CURRENCIES, HAIR_TONES, OUTFIT_STYLES, SCENE_THEMES } from '../data/presets';
import type { CurrencyCode, WeddingPlanState, WeddingProfile } from '../types/wedding';
import {
  isValidIsoDate,
  isValidTime24,
  processAvatarUpload,
  sanitizeAmount,
  sanitizeText,
  validateImportedPlan,
} from '../utils/validation';
import { Modal } from './Modal';
import { PixelScene } from './PixelScene';

interface SettingsModalProps {
  open: boolean;
  plan: WeddingPlanState;
  onClose: () => void;
  onSaveProfile: (profile: WeddingProfile) => void;
  onImportPlan: (imported: WeddingPlanState) => void;
  onResetPlan: () => void;
  onNotify: (message: string) => void;
}

export function SettingsModal({
  open,
  plan,
  onClose,
  onSaveProfile,
  onImportPlan,
  onResetPlan,
  onNotify,
}: SettingsModalProps) {
  const [draft, setDraft] = useState<WeddingProfile>(plan.profile);
  const [budgetText, setBudgetText] = useState(String(plan.profile.totalBudget));
  const [error, setError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Sync draft when modal opens with fresh plan
  function syncFromPlan() {
    setDraft(plan.profile);
    setBudgetText(String(plan.profile.totalBudget));
    setError(null);
    setConfirmReset(false);
  }

  function handleSave() {
    const p1 = sanitizeText(draft.partner1Name, 32);
    const p2 = sanitizeText(draft.partner2Name, 32);
    const loc = sanitizeText(draft.location, 48);
    const venue = sanitizeText(draft.venueName, 64);
    const budget = sanitizeAmount(budgetText);

    if (!p1 || !p2) {
      setError('Both partner names are required.');
      return;
    }
    if (!isValidIsoDate(draft.weddingDate)) {
      setError('Please enter a valid wedding date.');
      return;
    }
    if (!isValidTime24(draft.weddingTime)) {
      setError('Please enter a valid ceremony time.');
      return;
    }
    if (!loc) {
      setError('Please enter your wedding location.');
      return;
    }
    if (budget <= 0) {
      setError('Total budget must be greater than 0.');
      return;
    }

    onSaveProfile({
      ...draft,
      partner1Name: p1,
      partner2Name: p2,
      location: loc,
      venueName: venue,
      totalBudget: budget,
    });
    onNotify('Wedding settings saved');
    onClose();
  }

  async function handleAvatarUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    try {
      const safeUrl = await processAvatarUpload(file);
      setDraft((prev) => ({ ...prev, avatarDataUrl: safeUrl }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process image.');
    }
  }

  function handleExportBackup() {
    const blob = new Blob([JSON.stringify(plan, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `futura-wedding-backup-${plan.profile.weddingDate || 'plan'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Backup exported');
  }

  async function handleImportBackup(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError('Backup file must be under 2 MB.');
      return;
    }
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const valid = validateImportedPlan(parsed);
      if (!valid) {
        setError('Invalid Futura backup file.');
        return;
      }
      onImportPlan(valid);
      onNotify('Backup restored');
      onClose();
    } catch {
      setError('Could not read JSON backup file.');
    }
  }

  return (
    <Modal
      open={open}
      title="Wedding settings"
      subtitle="Update couple details, pixel backdrop, or manage local backups."
      onClose={() => {
        syncFromPlan();
        onClose();
      }}
      footer={
        <>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              syncFromPlan();
              onClose();
            }}
          >
            Cancel
          </button>
          <button type="button" className="btn-primary" onClick={handleSave}>
            Save changes
          </button>
        </>
      }
    >
      <div
        className="hero-card"
        data-theme={draft.sceneTheme}
        style={{ borderRadius: 14, boxShadow: 'none' }}
      >
        <PixelScene theme={draft.sceneTheme} appearance={draft.appearance} compact />
      </div>

      <div className="field-grid two-col">
        <label className="field">
          <span className="field-label">Partner 1</span>
          <input
            className="field-input"
            type="text"
            maxLength={32}
            value={draft.partner1Name}
            onChange={(e) => setDraft({ ...draft, partner1Name: e.target.value })}
          />
        </label>
        <label className="field">
          <span className="field-label">Partner 2</span>
          <input
            className="field-input"
            type="text"
            maxLength={32}
            value={draft.partner2Name}
            onChange={(e) => setDraft({ ...draft, partner2Name: e.target.value })}
          />
        </label>
      </div>

      <div className="field-grid two-col">
        <label className="field">
          <span className="field-label">Wedding Date</span>
          <input
            className="field-input"
            type="date"
            value={draft.weddingDate}
            onChange={(e) => setDraft({ ...draft, weddingDate: e.target.value })}
          />
        </label>
        <label className="field">
          <span className="field-label">Ceremony Time</span>
          <input
            className="field-input"
            type="time"
            value={draft.weddingTime}
            onChange={(e) => setDraft({ ...draft, weddingTime: e.target.value })}
          />
        </label>
      </div>

      <div className="field-grid two-col">
        <label className="field">
          <span className="field-label">Location</span>
          <input
            className="field-input"
            type="text"
            maxLength={48}
            value={draft.location}
            onChange={(e) => setDraft({ ...draft, location: e.target.value })}
          />
        </label>
        <label className="field">
          <span className="field-label">Venue Name</span>
          <input
            className="field-input"
            type="text"
            maxLength={64}
            value={draft.venueName}
            onChange={(e) => setDraft({ ...draft, venueName: e.target.value })}
          />
        </label>
      </div>

      <div className="field-grid two-col">
        <label className="field">
          <span className="field-label">Currency</span>
          <select
            className="field-select"
            value={draft.currency}
            onChange={(e) => setDraft({ ...draft, currency: e.target.value as CurrencyCode })}
          >
            {Object.values(CURRENCIES).map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field-label">Total Budget</span>
          <input
            className="field-input"
            type="number"
            min={1}
            step="any"
            value={budgetText}
            onChange={(e) => setBudgetText(e.target.value)}
          />
        </label>
      </div>

      <div className="field">
        <span className="field-label">Scene Backdrop</span>
        <div className="filter-strip">
          {SCENE_THEMES.map((scene) => (
            <button
              key={scene.id}
              type="button"
              className={`filter-pill ${draft.sceneTheme === scene.id ? 'active' : ''}`}
              onClick={() => setDraft({ ...draft, sceneTheme: scene.id })}
            >
              {scene.name}
            </button>
          ))}
        </div>
      </div>

      <div className="field-grid two-col">
        <label className="field">
          <span className="field-label">Partner 1 Hair / Attire</span>
          <select
            className="field-select"
            value={draft.appearance.partner1Hair}
            onChange={(e) =>
              setDraft({
                ...draft,
                appearance: {
                  ...draft.appearance,
                  partner1Hair: e.target.value as WeddingProfile['appearance']['partner1Hair'],
                },
              })
            }
          >
            {HAIR_TONES.map((t) => (
              <option key={t.id} value={t.id}>
                Hair: {t.label}
              </option>
            ))}
          </select>
          <select
            className="field-select"
            value={draft.appearance.partner1Outfit}
            onChange={(e) =>
              setDraft({
                ...draft,
                appearance: {
                  ...draft.appearance,
                  partner1Outfit: e.target.value as WeddingProfile['appearance']['partner1Outfit'],
                },
              })
            }
          >
            {OUTFIT_STYLES.map((s) => (
              <option key={s.id} value={s.id}>
                Outfit: {s.label}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span className="field-label">Partner 2 Hair / Attire</span>
          <select
            className="field-select"
            value={draft.appearance.partner2Hair}
            onChange={(e) =>
              setDraft({
                ...draft,
                appearance: {
                  ...draft.appearance,
                  partner2Hair: e.target.value as WeddingProfile['appearance']['partner2Hair'],
                },
              })
            }
          >
            {HAIR_TONES.map((t) => (
              <option key={t.id} value={t.id}>
                Hair: {t.label}
              </option>
            ))}
          </select>
          <select
            className="field-select"
            value={draft.appearance.partner2Outfit}
            onChange={(e) =>
              setDraft({
                ...draft,
                appearance: {
                  ...draft.appearance,
                  partner2Outfit: e.target.value as WeddingProfile['appearance']['partner2Outfit'],
                },
              })
            }
          >
            {OUTFIT_STYLES.map((s) => (
              <option key={s.id} value={s.id}>
                Outfit: {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="field">
        <span className="field-label">Couple Badge Photo</span>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <label className="btn-secondary" style={{ cursor: 'pointer' }}>
            Upload photo
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              onChange={handleAvatarUpload}
            />
          </label>
          {draft.avatarDataUrl && (
            <button
              type="button"
              className="btn-danger"
              onClick={() => setDraft({ ...draft, avatarDataUrl: undefined })}
            >
              Remove photo
            </button>
          )}
        </div>
      </div>

      <div className="field" style={{ borderTop: '1px solid #f0e4de', paddingTop: 14 }}>
        <span className="field-label">Data Backup &amp; Reset</span>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn-secondary" onClick={handleExportBackup}>
            Export JSON
          </button>
          <label className="btn-secondary" style={{ cursor: 'pointer' }}>
            Import JSON
            <input
              type="file"
              accept="application/json"
              className="sr-only"
              onChange={handleImportBackup}
            />
          </label>
          {!confirmReset ? (
            <button
              type="button"
              className="btn-danger"
              onClick={() => setConfirmReset(true)}
            >
              Reset &amp; restart setup
            </button>
          ) : (
            <button
              type="button"
              className="btn-danger"
              onClick={() => {
                onResetPlan();
                onClose();
              }}
            >
              Confirm clear all data
            </button>
          )}
        </div>
      </div>

      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </Modal>
  );
}
