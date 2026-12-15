import { useEffect, useState } from 'react';
import {
  buildStarterChecklist,
  CURRENCIES,
  getDefaultProfile,
  SCENE_THEMES,
  STARTER_PACKS,
  VENDOR_CATEGORY_LABELS,
} from '../data/presets';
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
        setError('Please enter both partner names to continue.');
        return false;
      }
    }
    if (currentStep === 2) {
      if (!isValidIsoDate(profile.weddingDate)) {
        setError('Please pick a valid wedding date.');
        return false;
      }
      if (!isValidTime24(profile.weddingTime)) {
        setError('Please pick a valid ceremony time.');
        return false;
      }
      if (!sanitizeText(profile.location, 48)) {
        setError('Please enter your wedding city or location.');
        return false;
      }
      if (profile.totalBudget <= 0) {
        setError('Please enter a wedding budget greater than 0.');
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
    'Who is getting married?',
    'Date, location & budget',
    'Kickstart your wedding plan',
  ];

  const stepLeads = [
    'Enter your names and choose a pixel backdrop before opening Futura.',
    'Set your wedding day and target budget so countdown and spending stay clear.',
    'Choose starter checklist packs and optionally log your first deposit or vendor.',
  ];

  return (
    <main className="onboarding-shell">
      <section className="onboarding-card" aria-label="Futura wedding setup">
        <div className="onboarding-banner" data-theme={profile.sceneTheme}>
          <div className="onboarding-banner-top">
            <span className="brand-eyebrow">
              <PixelRingIcon size={15} colored />
              FUTURA · {step} / {TOTAL_STEPS}
            </span>
            <div className="hero-actions">
              {onOpenAuth && (
                <button
                  type="button"
                  className="hero-settings-btn"
                  style={{ height: 30, padding: '0 10px' }}
                  onClick={onOpenAuth}
                >
                  Log in
                </button>
              )}
              <div className="step-indicator" aria-hidden="true">
                {[1, 2, 3].map((idx) => (
                  <span
                    key={idx}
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
                  <span className="field-label">Partner 1 Name *</span>
                  <input
                    className="field-input"
                    type="text"
                    maxLength={32}
                    placeholder="e.g. Iqie"
                    value={profile.partner1Name}
                    onChange={(e) => updateProfile('partner1Name', e.target.value)}
                    autoFocus
                  />
                </label>
                <label className="field">
                  <span className="field-label">Partner 2 Name *</span>
                  <input
                    className="field-input"
                    type="text"
                    maxLength={32}
                    placeholder="e.g. Ica"
                    value={profile.partner2Name}
                    onChange={(e) => updateProfile('partner2Name', e.target.value)}
                  />
                </label>
              </div>

              <div className="field">
                <span className="field-label">Pixel Backdrop</span>
                <div className="scene-picker-grid">
                  {SCENE_THEMES.map((scene) => (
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
                      <span className="scene-option-name">{scene.name}</span>
                      <span className="scene-option-caption">{scene.caption}</span>
                    </button>
                  ))}
                </div>
                <span className="field-hint">
                  You can customize hair, outfits, and a couple photo anytime in Settings.
                </span>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="field-grid two-col">
                <label className="field">
                  <span className="field-label">Wedding Date *</span>
                  <input
                    className="field-input"
                    type="date"
                    value={profile.weddingDate}
                    onChange={(e) => updateProfile('weddingDate', e.target.value)}
                  />
                </label>
                <label className="field">
                  <span className="field-label">Ceremony Time *</span>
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
                    ? `${formatNumber(countdownDays, profile.currency)} days to go · ${formatShortDate(profile.weddingDate)}`
                    : countdownDays === 0
                      ? 'Today is your Wedding Day!'
                      : `${formatNumber(Math.abs(countdownDays), profile.currency)} days since ${formatShortDate(
                          profile.weddingDate
                        )}`}
                </div>
              )}

              <div className="field-grid two-col">
                <label className="field">
                  <span className="field-label">City / Location *</span>
                  <input
                    className="field-input"
                    type="text"
                    maxLength={48}
                    placeholder="e.g. Jakarta"
                    value={profile.location}
                    onChange={(e) => updateProfile('location', e.target.value)}
                  />
                </label>
                <label className="field">
                  <span className="field-label">Currency</span>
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
                <span className="field-label">Total Wedding Budget *</span>
                <CurrencyInput
                  ariaLabel="Total Wedding Budget"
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
                <span className="field-label">Starter Checklist Packs</span>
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
                  <span className="field-label">Already Paid Deposit (Optional)</span>
                  <CurrencyInput
                    ariaLabel="Initial deposit amount"
                    currency={profile.currency}
                    value={initialDepositAmount}
                    onChange={setInitialDepositAmount}
                    placeholder="0"
                  />
                </div>
                <label className="field">
                  <span className="field-label">Deposit Label</span>
                  <input
                    className="field-input"
                    type="text"
                    maxLength={80}
                    placeholder="e.g. Venue booking DP"
                    value={initialDepositTitle}
                    onChange={(e) => setInitialDepositTitle(e.target.value)}
                  />
                </label>
              </div>

              <div className="field-grid two-col">
                <label className="field">
                  <span className="field-label">Awaiting Vendor (Optional)</span>
                  <input
                    className="field-input"
                    type="text"
                    maxLength={70}
                    placeholder="e.g. Bingkai Mutiara Studio"
                    value={firstVendorName}
                    onChange={(e) => setFirstVendorName(e.target.value)}
                  />
                </label>
                <label className="field">
                  <span className="field-label">Vendor Category</span>
                  <select
                    className="field-select"
                    value={firstVendorCategory}
                    onChange={(e) => setFirstVendorCategory(e.target.value as VendorCategory)}
                  >
                    {Object.entries(VENDOR_CATEGORY_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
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
              Back
            </button>
          ) : (
            <span className="field-hint">Saved locally · Offline ready</span>
          )}

          <button type="button" className="btn-primary" onClick={handleNext}>
            {step < TOTAL_STEPS ? (
              <>
                Continue
                <PixelChevronRight size={13} />
              </>
            ) : (
              <>
                Enter Futura
                <PixelChevronRight size={13} />
              </>
            )}
          </button>
        </div>
      </section>
    </main>
  );
}
