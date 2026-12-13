import { useState, type ChangeEvent } from 'react';
import type { AuthUser } from '../api/client';
import {
  CURRENCIES,
  HAIR_TONES,
  OUTFIT_STYLES,
  PIXEL_COMPANIONS,
  SCENE_THEMES,
  SKIN_TONES,
} from '../data/presets';
import type { CurrencyCode, WeddingPlanState, WeddingProfile } from '../types/wedding';
import {
  isValidIsoDate,
  isValidTime24,
  processAvatarUpload,
  sanitizeText,
  validateImportedPlan,
} from '../utils/validation';
import { CurrencyInput } from './CurrencyInput';
import { Modal } from './Modal';
import { PixelScene } from './PixelScene';

interface SettingsModalProps {
  open: boolean;
  initialTab?: SettingsTab;
  plan: WeddingPlanState;
  authUser: AuthUser | null;
  onClose: () => void;
  onSaveProfile: (profile: WeddingProfile) => void;
  onImportPlan: (imported: WeddingPlanState) => void;
  onResetPlan: () => void;
  onOpenAuth: () => void;
  onLogout: () => void;
  onNotify: (message: string) => void;
}

export type SettingsTab = 'wedding' | 'pixel' | 'data';

export function SettingsModal({
  open,
  initialTab = 'wedding',
  plan,
  authUser,
  onClose,
  onSaveProfile,
  onImportPlan,
  onResetPlan,
  onOpenAuth,
  onLogout,
  onNotify,
}: SettingsModalProps) {
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [draft, setDraft] = useState<WeddingProfile>(plan.profile);
  const [error, setError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  function handleSave() {
    const p1 = sanitizeText(draft.partner1Name, 32);
    const p2 = sanitizeText(draft.partner2Name, 32);
    const loc = sanitizeText(draft.location, 48);
    const venue = sanitizeText(draft.venueName, 64);

    if (!p1 || !p2) {
      setTab('wedding');
      setError('Both partner names are required.');
      return;
    }
    if (!isValidIsoDate(draft.weddingDate)) {
      setTab('wedding');
      setError('Please enter a valid wedding date.');
      return;
    }
    if (!isValidTime24(draft.weddingTime)) {
      setTab('wedding');
      setError('Please enter a valid ceremony time.');
      return;
    }
    if (!loc) {
      setTab('wedding');
      setError('Please enter your wedding location.');
      return;
    }
    if (draft.totalBudget <= 0) {
      setTab('wedding');
      setError('Total budget must be greater than 0.');
      return;
    }

    onSaveProfile({
      ...draft,
      partner1Name: p1,
      partner2Name: p2,
      location: loc,
      venueName: venue,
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
      title="Settings"
      subtitle="Manage your wedding details, pixel art scene, and backups."
      onClose={onClose}
      footer={
        tab === 'data' ? (
          <button type="button" className="btn-secondary" onClick={onClose}>
            Done
          </button>
        ) : (
          <>
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="btn-primary" onClick={handleSave}>
              Save changes
            </button>
          </>
        )
      }
    >
      <div className="segmented-tabs" role="tablist" aria-label="Settings sections">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'wedding'}
          className={`segmented-tab ${tab === 'wedding' ? 'active' : ''}`}
          onClick={() => setTab('wedding')}
        >
          Wedding
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'pixel'}
          className={`segmented-tab ${tab === 'pixel' ? 'active' : ''}`}
          onClick={() => setTab('pixel')}
        >
          Pixel Art
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'data'}
          className={`segmented-tab ${tab === 'data' ? 'active' : ''}`}
          onClick={() => setTab('data')}
        >
          Account
        </button>
      </div>

      {tab === 'wedding' && (
        <>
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
              <span className="field-label">City / Location</span>
              <input
                className="field-input"
                type="text"
                maxLength={48}
                value={draft.location}
                onChange={(e) => setDraft({ ...draft, location: e.target.value })}
              />
            </label>
            <label className="field">
              <span className="field-label">Currency</span>
              <select
                className="field-select"
                value={draft.currency}
                onChange={(e) =>
                  setDraft({ ...draft, currency: e.target.value as CurrencyCode })
                }
              >
                {Object.values(CURRENCIES).map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="field">
            <span className="field-label">Total Wedding Budget</span>
            <CurrencyInput
              ariaLabel="Total Wedding Budget"
              currency={draft.currency}
              value={draft.totalBudget}
              onChange={(val) => setDraft({ ...draft, totalBudget: val })}
              placeholder="150.000.000"
            />
          </div>
        </>
      )}

      {tab === 'pixel' && (
        <>
          <div
            className="hero-card"
            data-theme={draft.sceneTheme}
            style={{ borderRadius: 14, boxShadow: 'none' }}
          >
            <PixelScene theme={draft.sceneTheme} appearance={draft.appearance} compact />
          </div>

          <div className="field">
            <span className="field-label">Scene Backdrop ({SCENE_THEMES.length} themes)</span>
            <div className="scene-picker-grid">
              {SCENE_THEMES.map((scene) => (
                <button
                  key={scene.id}
                  type="button"
                  className={`scene-option ${draft.sceneTheme === scene.id ? 'selected' : ''}`}
                  onClick={() => setDraft({ ...draft, sceneTheme: scene.id })}
                >
                  <span className="swatch-bar" aria-hidden="true">
                    {scene.previewSwatches.map((hex) => (
                      <span key={hex} style={{ background: hex }} />
                    ))}
                  </span>
                  <span className="scene-option-name">{scene.name}</span>
                  <span className="scene-option-caption">{scene.caption}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="field-grid two-col">
            <div className="field">
              <span className="field-label">{draft.partner1Name || 'Partner 1'} Style</span>
              <select
                className="field-select"
                aria-label="Partner 1 hair"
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
                aria-label="Partner 1 outfit"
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
              <select
                className="field-select"
                aria-label="Partner 1 skin tone"
                value={draft.appearance.partner1Skin ?? 'warm'}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    appearance: {
                      ...draft.appearance,
                      partner1Skin: e.target.value as WeddingProfile['appearance']['partner1Skin'],
                    },
                  })
                }
              >
                {SKIN_TONES.map((tone) => (
                  <option key={tone.id} value={tone.id}>
                    Skin: {tone.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <span className="field-label">{draft.partner2Name || 'Partner 2'} Style</span>
              <select
                className="field-select"
                aria-label="Partner 2 hair"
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
                aria-label="Partner 2 outfit"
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
              <select
                className="field-select"
                aria-label="Partner 2 skin tone"
                value={draft.appearance.partner2Skin ?? 'warm'}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    appearance: {
                      ...draft.appearance,
                      partner2Skin: e.target.value as WeddingProfile['appearance']['partner2Skin'],
                    },
                  })
                }
              >
                {SKIN_TONES.map((tone) => (
                  <option key={tone.id} value={tone.id}>
                    Skin: {tone.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <span className="field-label">Scene Companion</span>
            <div className="filter-strip">
              {PIXEL_COMPANIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`filter-pill ${(draft.appearance.companion ?? 'none') === item.id ? 'active' : ''}`}
                  onClick={() =>
                    setDraft({
                      ...draft,
                      appearance: {
                        ...draft.appearance,
                        companion: item.id,
                      },
                    })
                  }
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <span className="field-label">Couple Badge Photo</span>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <label className="btn-secondary" style={{ cursor: 'pointer' }}>
                {draft.avatarDataUrl ? 'Change photo' : 'Upload photo'}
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
                  Remove
                </button>
              )}
            </div>
          </div>
        </>
      )}

      {tab === 'data' && (
        <>
          <div className="field" style={{ borderBottom: '1px solid #f0e4de', paddingBottom: 14 }}>
            <span className="field-label">
              {authUser ? `Synced Account (${authUser.username})` : 'Account & Cloud Sync'}
            </span>
            <p className="field-hint" style={{ margin: 0 }}>
              {authUser
                ? 'Changes sync automatically to your Futura backend.'
                : 'Sign in to sync your wedding plan across devices.'}
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
              {authUser ? (
                <button type="button" className="btn-danger" onClick={onLogout}>
                  Sign out
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => {
                    onClose();
                    onOpenAuth();
                  }}
                >
                  Sign in
                </button>
              )}
            </div>
          </div>

          <div className="field">
            <span className="field-label">Local Backup</span>
            <p className="field-hint" style={{ margin: 0 }}>
              Futura stores your wedding plan offline on this device. Export a JSON backup anytime
              to move devices safely.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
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
            </div>
          </div>

          <div className="field" style={{ borderTop: '1px solid #f0e4de', paddingTop: 14 }}>
            <span className="field-label">Start Over</span>
            <p className="field-hint" style={{ margin: 0 }}>
              Clears all local wedding data and returns to the initial setup screen.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
              {!confirmReset ? (
                <button
                  type="button"
                  className="btn-danger"
                  onClick={() => setConfirmReset(true)}
                >
                  Reset &amp; restart setup
                </button>
              ) : (
                <>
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
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setConfirmReset(false)}
                  >
                    Keep data
                  </button>
                </>
              )}
            </div>
          </div>
        </>
      )}

      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </Modal>
  );
}
