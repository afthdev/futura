import { useEffect, useState } from 'react';
import {
  buildStarterChecklist,
  CURRENCIES,
  getDefaultProfile,
  SCENE_THEMES,
  STARTER_PACKS,
} from '../data/presets';
import { useI18n } from '../i18n/I18nContext';
import { SCENE_THEME_I18N, VENDOR_CAT_I18N } from '../i18n/translations';
import type {
  CurrencyCode,
  VendorCategory,
  WeddingPlanState,
  WeddingProfile,
} from '../types/wedding';
import {
  createId,
  formatNumber,
  formatShortDate,
  getDaysUntil,
  getTodayIso,
} from '../utils/formatters';
import {
  isValidIsoDate,
  isValidTime24,
  sanitizeText,
} from '../utils/validation';
import { CurrencyInput } from './CurrencyInput';
import {
  PixelCheckSolidIcon,
  PixelChevronLeft,
  PixelChevronRight,
  PixelRingIcon,
  PixelSparkleIcon,
} from './PixelIcons';
import { PixelScene } from './PixelScene';

interface OnboardingWizardProps {
  initialProfile?: WeddingProfile;
  onComplete: (plan: WeddingPlanState) => void;
  onOpenAuth?: () => void;
}

const TOTAL_STEPS = 3;

export function OnboardingWizard({
  initialProfile,
  onComplete,
  onOpenAuth,
}: OnboardingWizardProps) {
  const { lang, setLang, L } = useI18n();
  const [step, setStep] = useState(1);
  const [profile, setProfile] = useState<WeddingProfile>(
    () => initialProfile ?? getDefaultProfile()
  );

  const [selectedPacks, setSelectedPacks] = useState<string[]>([
    'essentials',
    'visuals',
    'hospitality',
    'final-week',
  ]);
  const [initialDepositAmount, setInitialDepositAmount] = useState(0);
  const [initialDepositTitle, setInitialDepositTitle] = useState('');
  const [firstVendorName, setFirstVendorName] = useState('');
  const [firstVendorCategory, setFirstVendorCategory] =
    useState<VendorCategory>('photography');

  const [error, setError] = useState<string | null>(null);

  const currencyCfg = CURRENCIES[profile.currency];
  const countdownDays = getDaysUntil(profile.weddingDate);

  useEffect(() => {
    document.documentElement.dataset.theme = profile.sceneTheme;
  }, [profile.sceneTheme]);

  function updateProfile<K extends keyof WeddingProfile>(key: K, value: WeddingProfile[K]) {
    setProfile((prev) => ({ ...prev, [key]: value }));
    setError(null);
  }

  function handleCurrencyChange(nextCurrency: CurrencyCode) {
    const nextCfg = CURRENCIES[nextCurrency];
    setProfile((prev) => ({
      ...prev,
      currency: nextCurrency,
      totalBudget: nextCfg.defaultBudget,
    }));
    setError(null);
  }

  function togglePack(packId: string) {
    setSelectedPacks((prev) =>
      prev.includes(packId) ? prev.filter((id) => id !== packId) : [...prev, packId]
    );
  }

  function validateStep(currentStep: number): boolean {
    if (currentStep === 1) {
      if (!sanitizeText(profile.partner1Name, 32) || !sanitizeText(profile.partner2Name, 32)) {
        setError(
          L(
            'Please enter both partner names to continue.',
            'Masukkan nama kedua pasangan untuk melanjutkan.'
          )
        );
        return false;
      }
    }
    if (currentStep === 2) {
      if (!isValidIsoDate(profile.weddingDate)) {
        setError(L('Please pick a valid wedding date.', 'Pilih tanggal pernikahan yang valid.'));
        return false;
      }
      if (!isValidTime24(profile.weddingTime)) {
        setError(L('Please pick a valid ceremony time.', 'Pilih waktu acara yang valid.'));
        return false;
      }
      if (!sanitizeText(profile.location, 48)) {
        setError(L('Please enter your wedding city or location.', 'Masukkan kota atau lokasi pernikahan.'));
        return false;
      }
      if (profile.totalBudget <= 0) {
        setError(L('Please enter a wedding budget greater than 0.', 'Masukkan anggaran pernikahan lebih dari 0.'));
        return false;
      }
    }
    setError(null);
    return true;
  }

  function handleNext() {
    if (!validateStep(step)) return;
    if (step < TOTAL_STEPS) {
      setStep((s) => s + 1);
      return;
    }
    handleFinish();
  }

  function handleFinish() {
    const cleanProfile: WeddingProfile = {
      ...profile,
      language: lang,
      partner1Name: sanitizeText(profile.partner1Name, 32),
      partner2Name: sanitizeText(profile.partner2Name, 32),
      location: sanitizeText(profile.location, 48),
      venueName: sanitizeText(profile.venueName, 64),
      totalBudget: Math.max(1, profile.totalBudget),
    };

    const checklist = buildStarterChecklist(cleanProfile.weddingDate, selectedPacks);

    const vendors = [];
    const cleanVendor = sanitizeText(firstVendorName, 70);
    if (cleanVendor) {
      vendors.push({
        id: createId('vendor'),
        name: cleanVendor,
        category: firstVendorCategory,
        status: 'awaiting' as const,
        quoteAmount: 0,
        paidAmount: 0,
        updatedAt: new Date().toISOString(),
      });
    }

    const expenses = [];
    if (initialDepositAmount > 0) {
      expenses.push({
        id: createId('exp'),
        title: sanitizeText(initialDepositTitle, 80) || 'Initial booking deposit',
        category: 'venue' as VendorCategory,
        amount: initialDepositAmount,
        status: 'deposit' as const,
        date: getTodayIso(),
      });
    }

    const events = [
      {
        id: 'event-wedding-day',
        title: 'D-Day',
        date: cleanProfile.weddingDate,
        time: cleanProfile.weddingTime,
        location: cleanProfile.location,
        category: 'ceremony' as const,
        isWeddingDay: true,
        notes: `${cleanProfile.partner1Name} & ${cleanProfile.partner2Name} Wedding Day`,
      },
    ];

    onComplete({
      version: 1,
      onboarded: true,
      profile: cleanProfile,
      checklist,
      vendors,
      expenses,
      events,
    });
  }

  const stepTitles = [
    L('Who is getting married?', 'Siapa yang akan menikah?'),
    L('Date, location & budget', 'Tanggal, lokasi & anggaran'),
    L('Kickstart your wedding plan', 'Mulai rencana pernikahan'),
  ];

  const stepLeads = [
    L(
      'Enter your names and choose a pixel backdrop before opening Futura.',
      'Masukkan nama kalian dan pilih latar pixel sebelum masuk ke Futura.'
    ),
    L(
      'Set your wedding day and target budget so countdown and spending stay clear.',
      'Atur tanggal pernikahan dan target anggaran agar hitung mundur dan biaya tetap terpantau.'
    ),
    L(
      'Choose starter checklist packs and optionally log your first deposit or vendor.',
      'Pilih paket daftar tugas awal dan catat DP atau vendor pertama secara opsional.'
    ),
  ];

  const vendorCatLabels = VENDOR_CAT_I18N[lang];

  return (
    <main className="onboarding-shell">
      <section className="onboarding-card" aria-label="Futura wedding setup">
        <div className="onboarding-banner" data-theme={profile.sceneTheme}>
          <div className="onboarding-banner-top">
            <span className="brand-eyebrow">
              <span className="brand-logo-badge" aria-hidden="true">
                <PixelRingIcon size={14} colored />
              </span>
              <span className="brand-wordmark">futura</span>
            </span>
            <div className="hero-actions">
              <button
                type="button"
                className="hero-settings-btn"
                style={{ height: 30, padding: '0 9px' }}
                onClick={() => setLang(lang === 'id' ? 'en' : 'id')}
                aria-label={L('Switch language to Bahasa Indonesia', 'Ganti bahasa ke English')}
                title={L('Switch language', 'Ganti bahasa')}
              >
                {lang === 'id' ? 'ID' : 'EN'}
              </button>
              {onOpenAuth && (
                <button
                  type="button"
                  className="hero-settings-btn"
                  style={{ height: 30, padding: '0 10px' }}
                  onClick={onOpenAuth}
                >
                  {L('Log in', 'Masuk')}
                </button>
              )}
              <div
                className="step-indicator"
                role="progressbar"
                aria-valuemin={1}
                aria-valuemax={TOTAL_STEPS}
                aria-valuenow={step}
                aria-label={L(`Step ${step} of ${TOTAL_STEPS}`, `Langkah ${step} dari ${TOTAL_STEPS}`)}
              >
                {[1, 2, 3].map((idx) => (
                  <span
                    key={idx}
                    aria-hidden="true"
                    className={`step-pip ${idx === step ? 'active' : idx < step ? 'done' : ''}`}
                  />
                ))}
              </div>
            </div>
          </div>

          <h1 className="onboarding-title">{stepTitles[step - 1]}</h1>
          <p className="onboarding-lead">{stepLeads[step - 1]}</p>

          <PixelScene theme={profile.sceneTheme} appearance={profile.appearance} compact />
        </div>

        <div className="onboarding-body">
          {step === 1 && (
            <>
              <div className="field-grid two-col">
                <label className="field">
                  <span className="field-label">{L('Partner 1 Name *', 'Nama Pasangan 1 *')}</span>
                  <input
                    className="field-input"
                    type="text"
                    maxLength={32}
                    placeholder={L('e.g. Iqie', 'cth. Iqie')}
                    value={profile.partner1Name}
                    onChange={(e) => updateProfile('partner1Name', e.target.value)}
                    autoFocus
                  />
                </label>
                <label className="field">
                  <span className="field-label">{L('Partner 2 Name *', 'Nama Pasangan 2 *')}</span>
                  <input
                    className="field-input"
                    type="text"
                    maxLength={32}
                    placeholder={L('e.g. Ica', 'cth. Ica')}
                    value={profile.partner2Name}
                    onChange={(e) => updateProfile('partner2Name', e.target.value)}
                  />
                </label>
              </div>

              <div className="field">
                <span className="field-label">{L('Pixel Backdrop', 'Latar Pemandangan Pixel')}</span>
                <div className="scene-picker-grid">
                  {SCENE_THEMES.map((scene) => {
                    const localized = SCENE_THEME_I18N[lang][scene.id];
                    return (
                      <button
                        key={scene.id}
                        type="button"
                        className={`scene-option ${profile.sceneTheme === scene.id ? 'selected' : ''}`}
                        onClick={() => updateProfile('sceneTheme', scene.id)}
                      >
                        <div className="swatch-bar" aria-hidden="true">
                          {scene.previewSwatches.map((hex) => (
                            <span key={hex} style={{ backgroundColor: hex }} />
                          ))}
                        </div>
                        <span className="scene-option-name">{localized?.name ?? scene.name}</span>
                        <span className="scene-option-caption">{localized?.caption ?? scene.caption}</span>
                      </button>
                    );
                  })}
                </div>
                <span className="field-hint">
                  {L(
                    'You can customize hair, outfits, accessories, and a couple photo anytime in Settings.',
                    'Kalian bisa ubah rambut, busana, aksesori, dan foto pasangan kapan saja di Pengaturan.'
                  )}
                </span>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="field-grid two-col">
                <label className="field">
                  <span className="field-label">{L('Wedding Date *', 'Tanggal Pernikahan *')}</span>
                  <input
                    className="field-input"
                    type="date"
                    value={profile.weddingDate}
                    onChange={(e) => updateProfile('weddingDate', e.target.value)}
                  />
                </label>
                <label className="field">
                  <span className="field-label">{L('Ceremony Time *', 'Waktu Acara *')}</span>
                  <input
                    className="field-input"
                    type="time"
                    value={profile.weddingTime}
                    onChange={(e) => updateProfile('weddingTime', e.target.value)}
                  />
                </label>
              </div>

              {countdownDays !== null && (
                <div className="countdown-preview-pill">
                  <PixelSparkleIcon size={15} />
                  {countdownDays > 0
                    ? lang === 'id'
                      ? `${formatNumber(countdownDays, profile.currency)} hari lagi · ${formatShortDate(profile.weddingDate, lang)}`
                      : `${formatNumber(countdownDays, profile.currency)} days to go · ${formatShortDate(profile.weddingDate, lang)}`
                    : countdownDays === 0
                      ? L('Today is your Wedding Day!', 'Hari ini Hari Pernikahan kalian!')
                      : lang === 'id'
                        ? `${formatNumber(Math.abs(countdownDays), profile.currency)} hari sejak ${formatShortDate(profile.weddingDate, lang)}`
                        : `${formatNumber(Math.abs(countdownDays), profile.currency)} days since ${formatShortDate(profile.weddingDate, lang)}`}
                </div>
              )}

              <div className="field-grid two-col">
                <label className="field">
                  <span className="field-label">{L('City / Location *', 'Kota / Lokasi *')}</span>
                  <input
                    className="field-input"
                    type="text"
                    maxLength={48}
                    placeholder={L('e.g. Jakarta', 'cth. Jakarta')}
                    value={profile.location}
                    onChange={(e) => updateProfile('location', e.target.value)}
                  />
                </label>
                <label className="field">
                  <span className="field-label">{L('Currency', 'Mata Uang')}</span>
                  <select
                    className="field-select"
                    value={profile.currency}
                    onChange={(e) => handleCurrencyChange(e.target.value as CurrencyCode)}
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
                <span className="field-label">{L('Total Wedding Budget *', 'Total Anggaran Pernikahan *')}</span>
                <CurrencyInput
                  ariaLabel={L('Total Wedding Budget', 'Total Anggaran Pernikahan')}
                  currency={profile.currency}
                  value={profile.totalBudget}
                  onChange={(val) => updateProfile('totalBudget', val)}
                  placeholder="150.000.000"
                />
                <div className="filter-strip" style={{ marginTop: 4 }}>
                  {currencyCfg.presets.map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      className={`filter-pill ${
                        profile.totalBudget === preset.value ? 'active' : ''
                      }`}
                      onClick={() => updateProfile('totalBudget', preset.value)}
                    >
                      {preset.shortLabel}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div className="field">
                <span className="field-label">{L('Starter Checklist Packs', 'Paket Daftar Tugas Awal')}</span>
                <div className="field-grid">
                  {STARTER_PACKS.map((pack) => {
                    const active = selectedPacks.includes(pack.id);
                    return (
                      <button
                        key={pack.id}
                        type="button"
                        className={`starter-pack-card ${active ? 'selected' : ''}`}
                        onClick={() => togglePack(pack.id)}
                        aria-pressed={active}
                      >
                        <span className={`pixel-checkbox ${active ? 'checked' : ''}`}>
                          {active && <PixelCheckSolidIcon size={12} />}
                        </span>
                        <span className="item-main">
                          <span className="item-title">
                            {pack.label}{' '}
                            <span className="badge badge-neutral" style={{ marginLeft: 4 }}>
                              {pack.items.length}
                            </span>
                          </span>
                          <span className="field-hint">{pack.description}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="field-grid two-col">
                <div className="field">
                  <span className="field-label">{L('Already Paid Deposit (Optional)', 'DP Sudah Dibayar (Opsional)')}</span>
                  <CurrencyInput
                    ariaLabel={L('Initial deposit amount', 'Jumlah DP awal')}
                    currency={profile.currency}
                    value={initialDepositAmount}
                    onChange={setInitialDepositAmount}
                    placeholder="0"
                  />
                </div>
                <label className="field">
                  <span className="field-label">{L('Deposit Label', 'Keterangan DP')}</span>
                  <input
                    className="field-input"
                    type="text"
                    maxLength={80}
                    placeholder={L('e.g. Venue booking DP', 'cth. DP booking gedung')}
                    value={initialDepositTitle}
                    onChange={(e) => setInitialDepositTitle(e.target.value)}
                  />
                </label>
              </div>

              <div className="field-grid two-col">
                <label className="field">
                  <span className="field-label">{L('Awaiting Vendor (Optional)', 'Vendor Ditunggu (Opsional)')}</span>
                  <input
                    className="field-input"
                    type="text"
                    maxLength={70}
                    placeholder={L('e.g. Bingkai Mutiara Studio', 'cth. Bingkai Mutiara Studio')}
                    value={firstVendorName}
                    onChange={(e) => setFirstVendorName(e.target.value)}
                  />
                </label>
                <label className="field">
                  <span className="field-label">{L('Vendor Category', 'Kategori Vendor')}</span>
                  <select
                    className="field-select"
                    value={firstVendorCategory}
                    onChange={(e) => setFirstVendorCategory(e.target.value as VendorCategory)}
                  >
                    {(Object.keys(vendorCatLabels) as VendorCategory[]).map((key) => (
                      <option key={key} value={key}>
                        {vendorCatLabels[key]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </>
          )}

          {error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}
        </div>

        <div className="onboarding-footer">
          {step > 1 ? (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setError(null);
                setStep((s) => s - 1);
              }}
            >
              <PixelChevronLeft size={13} />
              {L('Back', 'Kembali')}
            </button>
          ) : (
            <span className="field-hint">
              {L('Saved locally · Offline ready', 'Tersimpan lokal · Siap offline')}
            </span>
          )}

          <button type="button" className="btn-primary" onClick={handleNext}>
            {step < TOTAL_STEPS ? (
              <>
                {L('Continue', 'Lanjut')}
                <PixelChevronRight size={13} />
              </>
            ) : (
              <>
                {L('Enter Futura', 'Masuk Futura')}
                <PixelChevronRight size={13} />
              </>
            )}
          </button>
        </div>
      </section>
    </main>
  );
}
