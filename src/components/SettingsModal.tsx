import { useState, type ChangeEvent } from 'react';
import type { AuthUser } from '../api/client';
import {
  CURRENCIES,
  HAIR_STYLES,
  HAIR_TONES,
  OUTFIT_STYLES,
  PIXEL_ACCESSORIES,
  PIXEL_COMPANIONS,
  SCENE_LIGHTING_MODES,
  SCENE_THEMES,
  SKIN_TONES,
} from '../data/presets';
import { useI18n } from '../i18n/I18nContext';
import {
  ACCESSORY_I18N,
  COMPANION_I18N,
  HAIR_STYLE_I18N,
  HAIR_TONE_I18N,
  LIGHTING_I18N,
  OUTFIT_I18N,
  SCENE_THEME_I18N,
  SKIN_TONE_I18N,
} from '../i18n/translations';
import type {
  CurrencyCode,
  LanguageCode,
  WeddingPlanState,
  WeddingProfile,
} from '../types/wedding';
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
  AccessoryPreview,
  CompanionPreview,
  HairCutPreview,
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
  const { lang, setLang, L } = useI18n();
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [editingPartner, setEditingPartner] = useState<'p1' | 'p2'>('p1');
  const [draft, setDraft] = useState<WeddingProfile>(plan.profile);
  const [error, setError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  function handleLanguageSwitch(nextLang: LanguageCode) {
    setLang(nextLang);
    setDraft((prev) => ({ ...prev, language: nextLang }));
    onSaveProfile({ ...plan.profile, ...draft, language: nextLang });
  }

  function handleSave() {
    const p1 = sanitizeText(draft.partner1Name, 32);
    const p2 = sanitizeText(draft.partner2Name, 32);
    const loc = sanitizeText(draft.location, 48);
    const venue = sanitizeText(draft.venueName, 64);

    if (!p1 || !p2) {
      setTab('wedding');
      setError(L('Both partner names are required.', 'Nama kedua pasangan wajib diisi.'));
      return;
    }
    if (!isValidIsoDate(draft.weddingDate)) {
      setTab('wedding');
      setError(L('Please enter a valid wedding date.', 'Masukkan tanggal pernikahan yang valid.'));
      return;
    }
    if (!isValidTime24(draft.weddingTime)) {
      setTab('wedding');
      setError(L('Please enter a valid ceremony time.', 'Masukkan waktu acara yang valid.'));
      return;
    }
    if (!loc) {
      setTab('wedding');
      setError(L('Please enter your wedding location.', 'Masukkan lokasi pernikahan kalian.'));
      return;
    }
    if (draft.totalBudget <= 0) {
      setTab('wedding');
      setError(L('Total budget must be greater than 0.', 'Total anggaran harus lebih dari 0.'));
      return;
    }

    onSaveProfile({
      ...draft,
      language: lang,
      partner1Name: p1,
      partner2Name: p2,
      location: loc,
      venueName: venue,
    });
    onNotify(L('Wedding settings saved', 'Pengaturan pernikahan tersimpan'));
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
      setError(
        err instanceof Error
          ? err.message
          : L('Unable to process image.', 'Tidak dapat memproses gambar.')
      );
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
    onNotify(L('Backup exported', 'Cadangan berhasil diekspor'));
  }

  async function handleImportBackup(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError(L('Backup file must be under 2 MB.', 'Ukuran file cadangan maksimal 2 MB.'));
      return;
    }
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const valid = validateImportedPlan(parsed);
      if (!valid) {
        setError(L('Invalid Futura backup file.', 'File cadangan Futura tidak valid.'));
        return;
      }
      onImportPlan(valid);
      onNotify(L('Backup restored', 'Cadangan berhasil dipulihkan'));
      onClose();
    } catch {
      setError(L('Could not read JSON backup file.', 'Tidak dapat membaca file cadangan JSON.'));
    }
  }

  return (
    <Modal
      open={open}
      title={L('Settings', 'Pengaturan')}
      subtitle={L(
        'Manage your wedding details, pixel art scene, and account.',
        'Kelola detail pernikahan, adegan pixel art, dan akun kalian.'
      )}
      onClose={onClose}
      footer={
        tab === 'data' ? (
          <button type="button" className="btn-secondary" onClick={onClose}>
            {L('Done', 'Selesai')}
          </button>
        ) : (
          <>
            <button type="button" className="btn-secondary" onClick={onClose}>
              {L('Cancel', 'Batal')}
            </button>
            <button type="button" className="btn-primary" onClick={handleSave}>
              {L('Save changes', 'Simpan perubahan')}
            </button>
          </>
        )
      }
    >
      <div
        className="segmented-tabs"
        role="tablist"
        aria-label={L('Settings sections', 'Bagian pengaturan')}
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'wedding'}
          className={`segmented-tab ${tab === 'wedding' ? 'active' : ''}`}
          onClick={() => setTab('wedding')}
        >
          {L('Wedding', 'Pernikahan')}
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
          {L('Account', 'Akun')}
        </button>
      </div>

      {tab === 'wedding' && (
        <>
          <div className="field-grid two-col">
            <label className="field">
              <span className="field-label">{L('Partner 1', 'Pasangan 1')}</span>
              <input
                className="field-input"
                type="text"
                maxLength={32}
                value={draft.partner1Name}
                onChange={(e) => setDraft({ ...draft, partner1Name: e.target.value })}
              />
            </label>
            <label className="field">
              <span className="field-label">{L('Partner 2', 'Pasangan 2')}</span>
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
              <span className="field-label">{L('Wedding Date', 'Tanggal Pernikahan')}</span>
              <input
                className="field-input"
                type="date"
                value={draft.weddingDate}
                onChange={(e) => setDraft({ ...draft, weddingDate: e.target.value })}
              />
            </label>
            <label className="field">
              <span className="field-label">{L('Ceremony Time', 'Waktu Acara')}</span>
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
              <span className="field-label">{L('City / Location', 'Kota / Lokasi')}</span>
              <input
                className="field-input"
                type="text"
                maxLength={48}
                value={draft.location}
                onChange={(e) => setDraft({ ...draft, location: e.target.value })}
              />
            </label>
            <label className="field">
              <span className="field-label">{L('Currency', 'Mata Uang')}</span>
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

          <div className="field-grid two-col">
            <div className="field">
              <span className="field-label">{L('Total Wedding Budget', 'Total Anggaran')}</span>
              <CurrencyInput
                ariaLabel={L('Total Wedding Budget', 'Total Anggaran')}
                currency={draft.currency}
                value={draft.totalBudget}
                onChange={(val) => setDraft({ ...draft, totalBudget: val })}
                placeholder="150.000.000"
              />
            </div>

            <label className="field">
              <span className="field-label">{L('Language / Bahasa', 'Bahasa / Language')}</span>
              <select
                className="field-select"
                aria-label={L('App language', 'Bahasa aplikasi')}
                value={lang}
                onChange={(e) => handleLanguageSwitch(e.target.value as LanguageCode)}
              >
                <option value="en">English</option>
                <option value="id">Bahasa Indonesia</option>
              </select>
            </label>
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
            <span className="field-label">
              {L(
                `Scene Backdrop (${SCENE_THEMES.length} themes)`,
                `Latar Pemandangan (${SCENE_THEMES.length} tema)`
              )}
            </span>
            <div className="scene-picker-grid">
              {SCENE_THEMES.map((scene) => {
                const localized = SCENE_THEME_I18N[lang][scene.id];
                return (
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
                    <span className="scene-option-name">{localized?.name ?? scene.name}</span>
                    <span className="scene-option-caption">{localized?.caption ?? scene.caption}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="field">
            <span className="field-label">{L('Sky & Lighting Mood', 'Suasana Langit & Cahaya')}</span>
            <div className="filter-pills" role="group" aria-label={L('Sky lighting', 'Suasana langit')}>
              {SCENE_LIGHTING_MODES.map((mode) => {
                const active = (draft.appearance.lighting ?? 'auto') === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    className={`filter-pill ${active ? 'active' : ''}`}
                    aria-pressed={active}
                    onClick={() =>
                      setDraft({
                        ...draft,
                        appearance: { ...draft.appearance, lighting: mode.id },
                      })
                    }
                  >
                    {LIGHTING_I18N[lang][mode.id]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="field">
            <span className="field-label">{L('Customize Couple Style', 'Kustomisasi Karakter Pasangan')}</span>
            <div
              className="segmented-tabs"
              role="tablist"
              aria-label={L('Select partner to style', 'Pilih pasangan untuk diatur')}
            >
              <button
                type="button"
                role="tab"
                aria-selected={editingPartner === 'p1'}
                className={`segmented-tab ${editingPartner === 'p1' ? 'active' : ''}`}
                onClick={() => setEditingPartner('p1')}
              >
                {draft.partner1Name || L('Partner 1', 'Pasangan 1')}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={editingPartner === 'p2'}
                className={`segmented-tab ${editingPartner === 'p2' ? 'active' : ''}`}
                onClick={() => setEditingPartner('p2')}
              >
                {draft.partner2Name || L('Partner 2', 'Pasangan 2')}
              </button>
            </div>
          </div>

          {(() => {
            const isP1 = editingPartner === 'p1';
            const activeHair = isP1
              ? draft.appearance.partner1Hair
              : draft.appearance.partner2Hair;
            const activeHairStyle =
              (isP1 ? draft.appearance.partner1HairStyle : draft.appearance.partner2HairStyle) ??
              (isP1 ? 'textured' : 'long-flow');
            const activeOutfit = isP1
              ? draft.appearance.partner1Outfit
              : draft.appearance.partner2Outfit;
            const activeAccessory =
              (isP1 ? draft.appearance.partner1Accessory : draft.appearance.partner2Accessory) ??
              (isP1 ? 'bowtie-rose' : 'tiara');
            const activeSkin =
              (isP1 ? draft.appearance.partner1Skin : draft.appearance.partner2Skin) ?? 'warm';
            const partnerLabel = isP1
              ? draft.partner1Name || L('Partner 1', 'Pasangan 1')
              : draft.partner2Name || L('Partner 2', 'Pasangan 2');

            return (
              <>
                <div className="field">
                  <span className="field-label">
                    {partnerLabel} · {L('Hair Style', 'Gaya Rambut')}
                  </span>
                  <div className="pixel-option-grid" role="group" aria-label={`${partnerLabel} hair style`}>
                    {HAIR_STYLES.map((hs) => {
                      const selected = activeHairStyle === hs.id;
                      return (
                        <button
                          key={hs.id}
                          type="button"
                          aria-pressed={selected}
                          className={`pixel-option-tile ${selected ? 'selected' : ''}`}
                          onClick={() =>
                            setDraft({
                              ...draft,
                              appearance: {
                                ...draft.appearance,
                                ...(isP1
                                  ? { partner1HairStyle: hs.id }
                                  : { partner2HairStyle: hs.id }),
                              },
                            })
                          }
                        >
                          <span className="pixel-option-preview">
                            <HairCutPreview
                              hairStyle={hs.id}
                              hair={activeHair}
                              skin={activeSkin}
                              outfit={activeOutfit}
                            />
                          </span>
                          <span className="pixel-option-label">{HAIR_STYLE_I18N[lang][hs.id]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="field">
                  <span className="field-label">
                    {partnerLabel} · {L('Hair Tone', 'Warna Rambut')}
                  </span>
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
                            <HairStylePreview
                              hair={t.id}
                              hairStyle={activeHairStyle}
                              skin={activeSkin}
                              isBride={!isP1}
                            />
                          </span>
                          <span className="pixel-option-label">{HAIR_TONE_I18N[lang][t.id]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="field">
                  <span className="field-label">
                    {partnerLabel} · {L('Accessory', 'Aksesori')}
                  </span>
                  <div className="pixel-option-grid" role="group" aria-label={`${partnerLabel} accessory`}>
                    {PIXEL_ACCESSORIES.map((acc) => {
                      const selected = activeAccessory === acc.id;
                      return (
                        <button
                          key={acc.id}
                          type="button"
                          aria-pressed={selected}
                          className={`pixel-option-tile ${selected ? 'selected' : ''}`}
                          onClick={() =>
                            setDraft({
                              ...draft,
                              appearance: {
                                ...draft.appearance,
                                ...(isP1
                                  ? { partner1Accessory: acc.id }
                                  : { partner2Accessory: acc.id }),
                              },
                            })
                          }
                        >
                          <span className="pixel-option-preview">
                            <AccessoryPreview
                              accessory={acc.id}
                              hair={activeHair}
                              hairStyle={activeHairStyle}
                              skin={activeSkin}
                              outfit={activeOutfit}
                            />
                          </span>
                          <span className="pixel-option-label">{ACCESSORY_I18N[lang][acc.id]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="field">
                  <span className="field-label">
                    {partnerLabel} · {L('Outfit Style', 'Busana Pengantin')}
                  </span>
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
                          <span className="pixel-option-label">{OUTFIT_I18N[lang][s.id]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="field">
                  <span className="field-label">
                    {partnerLabel} · {L('Skin Tone', 'Warna Kulit')}
                  </span>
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
                            <SkinTonePreview
                              skin={tone.id}
                              hair={activeHair}
                              hairStyle={activeHairStyle}
                              isBride={!isP1}
                            />
                          </span>
                          <span className="pixel-option-label">{SKIN_TONE_I18N[lang][tone.id]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            );
          })()}

          <div className="field">
            <span className="field-label">
              {L('Companion Pet (Main View & Navbar)', 'Hewan Peliharaan (Beranda & Navbar)')}
            </span>
            <div className="pixel-option-grid" role="group" aria-label={L('Bride companion', 'Hewan pendamping')}>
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
                    <span className="pixel-option-label">{COMPANION_I18N[lang][item.id]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="field">
            <span className="field-label">{L('Couple Badge Photo', 'Foto Profil Pasangan')}</span>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <label className="btn-secondary" style={{ cursor: 'pointer' }}>
                {draft.avatarDataUrl
                  ? L('Change photo', 'Ganti foto')
                  : L('Upload photo', 'Unggah foto')}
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
                  {L('Remove', 'Hapus')}
                </button>
              )}
            </div>
          </div>
        </>
      )}

      {tab === 'data' && (
        <>
          <div className="field" style={{ borderBottom: '1px solid var(--divider-soft)', paddingBottom: 14 }}>
            <span className="field-label">
              {authUser
                ? `${L('Synced Account', 'Akun Tersinkron')} (${authUser.name} · ${maskEmail(authUser.email)})`
                : L('Account & Cloud Sync', 'Akun & Sinkronisasi Cloud')}
            </span>
            <p className="field-hint" style={{ margin: 0 }}>
              {authUser
                ? L(
                    'Changes sync automatically to your Futura account.',
                    'Semua perubahan tersinkron otomatis ke akun Futura kalian.'
                  )
                : L(
                    'Sign in or create an account to sync your wedding plan across devices.',
                    'Masuk atau buat akun untuk menyinkronkan rencana pernikahan di semua perangkat.'
                  )}
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
              {authUser ? (
                <button type="button" className="btn-danger" onClick={onLogout}>
                  {L('Sign out', 'Keluar')}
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
                  {L('Sign in', 'Masuk')}
                </button>
              )}
            </div>
          </div>

          <div className="field" style={{ borderBottom: '1px solid var(--divider-soft)', paddingBottom: 14 }}>
            <span className="field-label">{L('Language / Bahasa', 'Bahasa / Language')}</span>
            <div className="filter-pills" role="group" aria-label={L('Select language', 'Pilih bahasa')}>
              <button
                type="button"
                className={`filter-pill ${lang === 'en' ? 'active' : ''}`}
                aria-pressed={lang === 'en'}
                onClick={() => handleLanguageSwitch('en')}
              >
                English
              </button>
              <button
                type="button"
                className={`filter-pill ${lang === 'id' ? 'active' : ''}`}
                aria-pressed={lang === 'id'}
                onClick={() => handleLanguageSwitch('id')}
              >
                Bahasa Indonesia
              </button>
            </div>
          </div>

          <div className="field" style={{ borderBottom: '1px solid var(--divider-soft)', paddingBottom: 14 }}>
            <span className="field-label">
              {L('Support, Bug Reports & Contact', 'Bantuan, Laporan Bug & Kontak')}
            </span>
            <p className="field-hint" style={{ margin: 0 }}>
              {L(
                'Found a bug, have a feature idea, or need help with Futura? Reach out straight to the creator at ',
                'Menemukan bug, punya ide fitur, atau butuh bantuan dengan Futura? Hubungi langsung pembuatnya di '
              )}
              <strong>afth.dev@gmail.com</strong>.
            </p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
              <a
                href="mailto:afth.dev@gmail.com?subject=Futura%20Bug%20Report&body=Hi%20afthdev%2C%0A%0AI%20found%20an%20issue%20in%20Futura%3A%0A-%20Screen%3A%20%0A-%20What%20happened%3A%20%0A-%20Expected%3A%20"
                className="btn-primary"
              >
                <PixelMailIcon size={14} />
                {L('Report a Bug', 'Laporkan Bug')}
              </a>
              <a
                href="mailto:afth.dev@gmail.com?subject=Futura%20Feedback%20%26%20Inquiry&body=Hi%20afthdev%2C%0A%0A"
                className="btn-secondary"
              >
                <PixelMailIcon size={14} />
                {L('Contact / Feedback', 'Kontak / Masukan')}
              </a>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  navigator.clipboard?.writeText('afth.dev@gmail.com').catch(() => {});
                  onNotify(L('Copied afth.dev@gmail.com', 'Email afth.dev@gmail.com disalin'));
                }}
              >
                {L('Copy email', 'Salin email')}
              </button>
            </div>
          </div>

          {onToggleShowPhoneNumbers && (
            <div className="field" style={{ borderBottom: '1px solid var(--divider-soft)', paddingBottom: 14 }}>
              <span className="field-label">{L('Phone Number Privacy', 'Privasi Nomor Telepon')}</span>
              <p className="field-hint" style={{ margin: 0 }}>
                {showPhoneNumbers
                  ? L(
                      'Guest & honeymoon phone numbers are currently visible. Vendor numbers are always shown.',
                      'Nomor telepon tamu & bulan madu sedang ditampilkan. Nomor vendor selalu terlihat.'
                    )
                  : L(
                      'Guest & honeymoon phone numbers are masked by default. Vendor numbers are always shown.',
                      'Nomor telepon tamu & bulan madu disamarkan secara default. Nomor vendor selalu terlihat.'
                    )}
              </p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
                <button
                  type="button"
                  className={showPhoneNumbers ? 'btn-primary' : 'btn-secondary'}
                  aria-pressed={showPhoneNumbers}
                  onClick={onToggleShowPhoneNumbers}
                >
                  {showPhoneNumbers
                    ? L('Hide phone numbers', 'Sembunyikan nomor telepon')
                    : L('Show phone numbers', 'Tampilkan nomor telepon')}
                </button>
              </div>
            </div>
          )}

          <div className="field">
            <span className="field-label">{L('Local Backup', 'Cadangan Lokal')}</span>
            <p className="field-hint" style={{ margin: 0 }}>
              {L(
                'Futura stores your wedding plan offline on this device. Export a JSON backup anytime to move devices safely.',
                'Futura menyimpan rencana pernikahan secara offline di perangkat ini. Ekspor cadangan JSON kapan saja.'
              )}
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
              <button type="button" className="btn-secondary" onClick={handleExportBackup}>
                {L('Export JSON', 'Ekspor JSON')}
              </button>
              <label className="btn-secondary" style={{ cursor: 'pointer' }}>
                {L('Import JSON', 'Impor JSON')}
                <input
                  type="file"
                  accept="application/json"
                  className="sr-only"
                  onChange={handleImportBackup}
                />
              </label>
            </div>
          </div>

          <div className="field" style={{ borderTop: '1px solid var(--divider-soft)', paddingTop: 14 }}>
            <span className="field-label">{L('Start Over', 'Mulai Ulang')}</span>
            <p className="field-hint" style={{ margin: 0 }}>
              {L(
                'Clears all local wedding data and returns to the initial setup screen.',
                'Menghapus semua data pernikahan lokal dan kembali ke layar pengaturan awal.'
              )}
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
              {!confirmReset ? (
                <button
                  type="button"
                  className="btn-danger"
                  onClick={() => setConfirmReset(true)}
                >
                  {L('Reset & restart setup', 'Reset & mulai ulang')}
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
                    {L('Confirm clear all data', 'Konfirmasi hapus semua data')}
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setConfirmReset(false)}
                  >
                    {L('Keep data', 'Pertahankan data')}
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="account-credit-row">
            <span className="settings-watermark">Crafted by afthdev.ai</span>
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
