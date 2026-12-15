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
import { maskEmail } from '../utils/formatters';
import {
  isValidIsoDate,
  isValidTime24,
  processAvatarUpload,
  sanitizeText,
  validateImportedPlan,
} from '../utils/validation';
import { CurrencyInput } from './CurrencyInput';
import { Modal } from './Modal';
import { PixelMailIcon } from './PixelIcons';
import {
  CompanionPreview,
  HairStylePreview,
  OutfitStylePreview,
  SkinTonePreview,
} from './PixelPreviews';
import { PixelScene } from './PixelScene';

interface SettingsModalProps {
  open: boolean;
  initialTab?: SettingsTab;
  plan: WeddingPlanState;
  authUser: AuthUser | null;
  showPhoneNumbers?: boolean;
  onToggleShowPhoneNumbers?: () => void;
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
  showPhoneNumbers = false,
  onToggleShowPhoneNumbers,
  onClose,
  onSaveProfile,
  onImportPlan,
  onResetPlan,
  onOpenAuth,
  onLogout,
  onNotify,
}: SettingsModalProps) {
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [editingPartner, setEditingPartner] = useState<'p1' | 'p2'>('p1');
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
        <div className="settings-footer-bar">
          <span className="settings-watermark">Crafted by afthdev.ai</span>
          <div className="settings-footer-actions">
            {tab === 'data' ? (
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
            )}
          </div>
        </div>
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

          <div className="field">
            <span className="field-label">Customize Couple Style</span>
            <div className="segmented-tabs" role="tablist" aria-label="Select partner to style">
              <button
                type="button"
                role="tab"
                aria-selected={editingPartner === 'p1'}
                className={`segmented-tab ${editingPartner === 'p1' ? 'active' : ''}`}
                onClick={() => setEditingPartner('p1')}
              >
                {draft.partner1Name || 'Partner 1'}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={editingPartner === 'p2'}
                className={`segmented-tab ${editingPartner === 'p2' ? 'active' : ''}`}
                onClick={() => setEditingPartner('p2')}
              >
                {draft.partner2Name || 'Partner 2'}
              </button>
            </div>
          </div>

          {(() => {
            const isP1 = editingPartner === 'p1';
            const activeHair = isP1
              ? draft.appearance.partner1Hair
              : draft.appearance.partner2Hair;
            const activeOutfit = isP1
              ? draft.appearance.partner1Outfit
              : draft.appearance.partner2Outfit;
            const activeSkin =
              (isP1 ? draft.appearance.partner1Skin : draft.appearance.partner2Skin) ?? 'warm';
            const partnerLabel = isP1
              ? draft.partner1Name || 'Partner 1'
              : draft.partner2Name || 'Partner 2';

            return (
              <>
                <div className="field">
                  <span className="field-label">{partnerLabel} · Hair Tone</span>
                  <div className="pixel-option-grid" role="group" aria-label={`${partnerLabel} hair tone`}>
                    {HAIR_TONES.map((t) => {
                      const selected = activeHair === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          aria-pressed={selected}
                          className={`pixel-option-tile ${selected ? 'selected' : ''}`}
                          onClick={() =>
                            setDraft({
                              ...draft,
                              appearance: {
                                ...draft.appearance,
                                ...(isP1 ? { partner1Hair: t.id } : { partner2Hair: t.id }),
                              },
                            })
                          }
                        >
                          <span className="pixel-option-preview">
                            <HairStylePreview hair={t.id} skin={activeSkin} isBride={!isP1} />
                          </span>
                          <span className="pixel-option-label">{t.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="field">
                  <span className="field-label">{partnerLabel} · Outfit Style</span>
                  <div className="pixel-option-grid" role="group" aria-label={`${partnerLabel} outfit style`}>
                    {OUTFIT_STYLES.map((s) => {
                      const selected = activeOutfit === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          aria-pressed={selected}
                          className={`pixel-option-tile ${selected ? 'selected' : ''}`}
                          onClick={() =>
                            setDraft({
                              ...draft,
                              appearance: {
                                ...draft.appearance,
                                ...(isP1 ? { partner1Outfit: s.id } : { partner2Outfit: s.id }),
                              },
                            })
                          }
                        >
                          <span className="pixel-option-preview">
                            <OutfitStylePreview outfit={s.id} skin={activeSkin} />
                          </span>
                          <span className="pixel-option-label">{s.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="field">
                  <span className="field-label">{partnerLabel} · Skin Tone</span>
                  <div
                    className="pixel-option-grid pixel-option-grid-5"
                    role="group"
                    aria-label={`${partnerLabel} skin tone`}
                  >
                    {SKIN_TONES.map((tone) => {
                      const selected = activeSkin === tone.id;
                      return (
                        <button
                          key={tone.id}
                          type="button"
                          aria-pressed={selected}
                          className={`pixel-option-tile ${selected ? 'selected' : ''}`}
                          onClick={() =>
                            setDraft({
                              ...draft,
                              appearance: {
                                ...draft.appearance,
                                ...(isP1 ? { partner1Skin: tone.id } : { partner2Skin: tone.id }),
                              },
                            })
                          }
                        >
                          <span className="pixel-option-preview">
                            <SkinTonePreview skin={tone.id} hair={activeHair} isBride={!isP1} />
                          </span>
                          <span className="pixel-option-label">{tone.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            );
          })()}

          <div className="field">
            <span className="field-label">Bride Companion (Main View &amp; Navbar)</span>
            <div className="pixel-option-grid" role="group" aria-label="Bride companion">
              {PIXEL_COMPANIONS.map((item) => {
                const selected = (draft.appearance.companion ?? 'none') === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={selected}
                    className={`pixel-option-tile ${selected ? 'selected' : ''}`}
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
                    <span className="pixel-option-preview">
                      <CompanionPreview companion={item.id} />
                    </span>
                    <span className="pixel-option-label">{item.label}</span>
                  </button>
                );
              })}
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
              {authUser
                ? `Synced Account (${authUser.name} · ${maskEmail(authUser.email)})`
                : 'Account & Cloud Sync'}
            </span>
            <p className="field-hint" style={{ margin: 0 }}>
              {authUser
                ? 'Changes sync automatically to your Futura account.'
                : 'Sign in or create an account to sync your wedding plan across devices.'}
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

          <div className="field" style={{ borderBottom: '1px solid var(--divider-soft)', paddingBottom: 14 }}>
            <span className="field-label">Support, Bug Reports &amp; Contact</span>
            <p className="field-hint" style={{ margin: 0 }}>
              Found a bug, have a feature idea, or need help with Futura? Reach out straight to the
              creator at <strong>afth.dev@gmail.com</strong>.
            </p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
              <a
                href="mailto:afth.dev@gmail.com?subject=Futura%20Bug%20Report&body=Hi%20afthdev%2C%0A%0AI%20found%20an%20issue%20in%20Futura%3A%0A-%20Screen%3A%20%0A-%20What%20happened%3A%20%0A-%20Expected%3A%20"
                className="btn-primary"
              >
                <PixelMailIcon size={14} />
                Report a Bug
              </a>
              <a
                href="mailto:afth.dev@gmail.com?subject=Futura%20Feedback%20%26%20Inquiry&body=Hi%20afthdev%2C%0A%0A"
                className="btn-secondary"
              >
                <PixelMailIcon size={14} />
                Contact / Feedback
              </a>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  navigator.clipboard?.writeText('afth.dev@gmail.com').catch(() => {});
                  onNotify('Copied afth.dev@gmail.com');
                }}
              >
                Copy email
              </button>
            </div>
          </div>

          {onToggleShowPhoneNumbers && (
            <div className="field" style={{ borderBottom: '1px solid var(--divider-soft)', paddingBottom: 14 }}>
              <span className="field-label">Phone Number Privacy</span>
              <p className="field-hint" style={{ margin: 0 }}>
                {showPhoneNumbers
                  ? 'Guest & honeymoon phone numbers are currently visible. Vendor numbers are always shown.'
                  : 'Guest & honeymoon phone numbers are masked by default. Vendor numbers are always shown.'}
              </p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
                <button
                  type="button"
                  className={showPhoneNumbers ? 'btn-primary' : 'btn-secondary'}
                  aria-pressed={showPhoneNumbers}
                  onClick={onToggleShowPhoneNumbers}
                >
                  {showPhoneNumbers ? 'Hide phone numbers' : 'Show phone numbers'}
                </button>
              </div>
            </div>
          )}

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
