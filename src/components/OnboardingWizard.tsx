import { useState, type ChangeEvent } from 'react';
import {
  buildStarterChecklist,
  CURRENCIES,
  getDefaultProfile,
  HAIR_TONES,
  OUTFIT_STYLES,
  SCENE_THEMES,
  STARTER_PACKS,
  VENDOR_CATEGORY_LABELS,
} from '../data/presets';
import type {
  CurrencyCode,
  VendorCategory,
  VendorStatus,
  WeddingPlanState,
  WeddingProfile,
} from '../types/wedding';
import {
  createId,
  formatCurrency,
  formatShortDate,
  getDaysUntil,
  getTodayIso,
} from '../utils/formatters';
import {
  isValidIsoDate,
  isValidTime24,
  processAvatarUpload,
  sanitizeAmount,
  sanitizeText,
} from '../utils/validation';
import {
  PixelCheckSolidIcon,
  PixelChevronLeft,
  PixelChevronRight,
  PixelHeartIcon,
  PixelSparkleIcon,
} from './PixelIcons';
import { PixelScene } from './PixelScene';

interface OnboardingWizardProps {
  initialProfile?: WeddingProfile;
  onComplete: (plan: WeddingPlanState) => void;
}

const TOTAL_STEPS = 4;

export function OnboardingWizard({ initialProfile, onComplete }: OnboardingWizardProps) {
  const [step, setStep] = useState(1);
  const [profile, setProfile] = useState<WeddingProfile>(
    () => initialProfile ?? getDefaultProfile()
  );
  const [budgetInput, setBudgetInput] = useState(
    String((initialProfile ?? getDefaultProfile()).totalBudget)
  );
  const [initialDepositTitle, setInitialDepositTitle] = useState('');
  const [initialDepositAmount, setInitialDepositAmount] = useState('');

  const [selectedPacks, setSelectedPacks] = useState<string[]>([
    'essentials',
    'visuals',
    'hospitality',
    'final-week',
  ]);
  const [firstVendorName, setFirstVendorName] = useState('');
  const [firstVendorCategory, setFirstVendorCategory] =
    useState<VendorCategory>('photography');
  const [firstVendorStatus, setFirstVendorStatus] = useState<VendorStatus>('awaiting');
  const [firstTaskTitle, setFirstTaskTitle] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [avatarBusy, setAvatarBusy] = useState(false);

  const currencyCfg = CURRENCIES[profile.currency];
  const countdownDays = getDaysUntil(profile.weddingDate);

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
    setBudgetInput(String(nextCfg.defaultBudget));
    setError(null);
  }

  async function handleAvatarChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAvatarBusy(true);
    setError(null);
    try {
      const safeDataUrl = await processAvatarUpload(file);
      updateProfile('avatarDataUrl', safeDataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process image.');
    } finally {
      setAvatarBusy(false);
    }
  }

  function togglePack(packId: string) {
    setSelectedPacks((prev) =>
      prev.includes(packId) ? prev.filter((id) => id !== packId) : [...prev, packId]
    );
  }

  function validateStep(currentStep: number): boolean {
    if (currentStep === 1) {
      if (!sanitizeText(profile.partner1Name, 32) || !sanitizeText(profile.partner2Name, 32)) {
        setError('Please enter both partner names to personalize Futura.');
        return false;
      }
    }
    if (currentStep === 2) {
      if (!isValidIsoDate(profile.weddingDate)) {
        setError('Please pick a valid wedding date.');
        return false;
      }
      if (!isValidTime24(profile.weddingTime)) {
        setError('Please enter a valid ceremony time.');
        return false;
      }
      if (!sanitizeText(profile.location, 48)) {
        setError('Please enter your wedding city or location.');
        return false;
      }
    }
    if (currentStep === 3) {
      const parsedBudget = sanitizeAmount(budgetInput);
      if (parsedBudget <= 0) {
        setError('Please enter a wedding budget greater than 0.');
        return false;
      }
      updateProfile('totalBudget', parsedBudget);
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
      totalBudget: sanitizeAmount(budgetInput),
    };

    const checklist = buildStarterChecklist(cleanProfile.weddingDate, selectedPacks);
    const cleanTask = sanitizeText(firstTaskTitle, 90);
    if (cleanTask) {
      checklist.unshift({
        id: createId('task'),
        title: cleanTask,
        category: 'other',
        dueDate: getTodayIso(),
        done: false,
        priority: 'high',
      });
    }

    const vendors = [];
    const cleanVendor = sanitizeText(firstVendorName, 70);
    if (cleanVendor) {
      vendors.push({
        id: createId('vendor'),
        name: cleanVendor,
        category: firstVendorCategory,
        status: firstVendorStatus,
        quoteAmount: 0,
        paidAmount: 0,
        updatedAt: new Date().toISOString(),
      });
    }

    const expenses = [];
    const cleanDepositAmt = sanitizeAmount(initialDepositAmount);
    if (cleanDepositAmt > 0) {
      expenses.push({
        id: createId('exp'),
        title: sanitizeText(initialDepositTitle, 80) || 'Initial booking deposit',
        category: 'venue' as VendorCategory,
        amount: cleanDepositAmt,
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
        location: cleanProfile.venueName
          ? `${cleanProfile.venueName}, ${cleanProfile.location}`
          : cleanProfile.location,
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

  const displayCouple =
    profile.partner1Name.trim() || profile.partner2Name.trim()
      ? `${profile.partner1Name.trim() || 'Partner 1'} & ${profile.partner2Name.trim() || 'Partner 2'}`
      : 'Set up your wedding';

  const stepTitles = [
    'Who is getting married?',
    'When & where is the big day?',
    'Set your wedding budget',
    'Tailor your starting plan',
  ];

  const stepLeads = [
    'Personalize your names and pixel couple scene before opening your dashboard.',
    'We will calculate your live countdown and pin D-Day to your calendar.',
    'Choose your currency and target budget so every deposit stays crystal clear.',
    'Pick starter checklist packs or add your first vendor so Futura starts ready.',
  ];

  return (
    <main className="onboarding-shell">
      <section className="onboarding-card" aria-label="Futura wedding setup">
        <div className="onboarding-banner" data-theme={profile.sceneTheme}>
          <div className="onboarding-banner-top">
            <span className="brand-eyebrow">
              <PixelHeartIcon size={13} />
              FUTURA · STEP {step} OF {TOTAL_STEPS}
            </span>
            <div className="step-indicator" aria-hidden="true">
              {[1, 2, 3, 4].map((idx) => (
                <span
                  key={idx}
                  className={`step-pip ${idx === step ? 'active' : idx < step ? 'done' : ''}`}
                />
              ))}
            </div>
          </div>

          <h1 className="onboarding-title">{stepTitles[step - 1]}</h1>
          <p className="onboarding-lead">
            {step === 1 ? `${displayCouple} — ${stepLeads[0]}` : stepLeads[step - 1]}
          </p>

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
                <span className="field-label">Pixel Backdrop Scene</span>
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
              </div>

              <div className="field-grid two-col">
                <div className="field">
                  <span className="field-label">
                    {profile.partner1Name.trim() || 'Partner 1'} Style
                  </span>
                  <div className="swatch-row">
                    {HAIR_TONES.map((tone) => (
                      <button
                        key={tone.id}
                        type="button"
                        className={`color-chip ${
                          profile.appearance.partner1Hair === tone.id ? 'selected' : ''
                        }`}
                        onClick={() =>
                          updateProfile('appearance', {
                            ...profile.appearance,
                            partner1Hair: tone.id,
                          })
                        }
                      >
                        <span className="color-dot" style={{ backgroundColor: tone.hex }} />
                        {tone.label}
                      </button>
                    ))}
                  </div>
                  <select
                    className="field-select"
                    aria-label="Partner 1 outfit"
                    value={profile.appearance.partner1Outfit}
                    onChange={(e) =>
                      updateProfile('appearance', {
                        ...profile.appearance,
                        partner1Outfit: e.target.value as WeddingProfile['appearance']['partner1Outfit'],
                      })
                    }
                  >
                    {OUTFIT_STYLES.map((style) => (
                      <option key={style.id} value={style.id}>
                        {style.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <span className="field-label">
                    {profile.partner2Name.trim() || 'Partner 2'} Style
                  </span>
                  <div className="swatch-row">
                    {HAIR_TONES.map((tone) => (
                      <button
                        key={tone.id}
                        type="button"
                        className={`color-chip ${
                          profile.appearance.partner2Hair === tone.id ? 'selected' : ''
                        }`}
                        onClick={() =>
                          updateProfile('appearance', {
                            ...profile.appearance,
                            partner2Hair: tone.id,
                          })
                        }
                      >
                        <span className="color-dot" style={{ backgroundColor: tone.hex }} />
                        {tone.label}
                      </button>
                    ))}
                  </div>
                  <select
                    className="field-select"
                    aria-label="Partner 2 outfit"
                    value={profile.appearance.partner2Outfit}
                    onChange={(e) =>
                      updateProfile('appearance', {
                        ...profile.appearance,
                        partner2Outfit: e.target.value as WeddingProfile['appearance']['partner2Outfit'],
                      })
                    }
                  >
                    {OUTFIT_STYLES.map((style) => (
                      <option key={style.id} value={style.id}>
                        {style.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="field">
                <span className="field-label">Couple Badge Photo (Optional)</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <label className="btn-secondary" style={{ cursor: 'pointer' }}>
                    {avatarBusy ? 'Processing…' : profile.avatarDataUrl ? 'Change photo' : 'Upload photo'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      onChange={handleAvatarChange}
                    />
                  </label>
                  {profile.avatarDataUrl && (
                    <button
                      type="button"
                      className="btn-danger"
                      onClick={() => updateProfile('avatarDataUrl', undefined)}
                    >
                      Remove
                    </button>
                  )}
                  <span className="field-hint">Stored locally only. Max 3 MB.</span>
                </div>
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
                    ? `${countdownDays.toLocaleString()} days to go · ${formatShortDate(profile.weddingDate)}`
                    : countdownDays === 0
                      ? 'Today is your Wedding Day!'
                      : `${Math.abs(countdownDays).toLocaleString()} days since ${formatShortDate(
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
                    placeholder="e.g. Penang"
                    value={profile.location}
                    onChange={(e) => updateProfile('location', e.target.value)}
                  />
                </label>
                <label className="field">
                  <span className="field-label">Venue Name (Optional)</span>
                  <input
                    className="field-input"
                    type="text"
                    maxLength={64}
                    placeholder="e.g. Eastern & Oriental Hotel"
                    value={profile.venueName}
                    onChange={(e) => updateProfile('venueName', e.target.value)}
                  />
                </label>
              </div>
            </>
          )}

          {step === 3 && (
            <>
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

              <div className="field">
                <span className="field-label">Total Wedding Budget ({currencyCfg.symbol}) *</span>
                <input
                  className="field-input"
                  type="number"
                  min={1}
                  step="any"
                  inputMode="decimal"
                  value={budgetInput}
                  onChange={(e) => {
                    setBudgetInput(e.target.value);
                    setError(null);
                  }}
                />
                <div className="filter-strip" style={{ marginTop: 4 }}>
                  {currencyCfg.presets.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className={`filter-pill ${
                        Number(budgetInput) === preset ? 'active' : ''
                      }`}
                      onClick={() => setBudgetInput(String(preset))}
                    >
                      {formatCurrency(preset, profile.currency)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field-grid two-col">
                <label className="field">
                  <span className="field-label">Already Spent / Deposit (Optional)</span>
                  <input
                    className="field-input"
                    type="number"
                    min={0}
                    step="any"
                    inputMode="decimal"
                    placeholder="0"
                    value={initialDepositAmount}
                    onChange={(e) => setInitialDepositAmount(e.target.value)}
                  />
                </label>
                <label className="field">
                  <span className="field-label">What Was It For?</span>
                  <input
                    className="field-input"
                    type="text"
                    maxLength={80}
                    placeholder="e.g. Venue booking deposit"
                    value={initialDepositTitle}
                    onChange={(e) => setInitialDepositTitle(e.target.value)}
                  />
                </label>
              </div>
            </>
          )}

          {step === 4 && (
            <>
              <div className="field">
                <span className="field-label">Starter Checklist Packs (Optional)</span>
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
                            <span className="badge badge-neutral" style={{ marginLeft: 6 }}>
                              {pack.items.length} tasks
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
                <label className="field">
                  <span className="field-label">First Vendor to Track (Optional)</span>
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
                  <span className="field-label">Vendor Category & Status</span>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <select
                      className="field-select"
                      aria-label="Vendor category"
                      value={firstVendorCategory}
                      onChange={(e) => setFirstVendorCategory(e.target.value as VendorCategory)}
                    >
                      {Object.entries(VENDOR_CATEGORY_LABELS).map(([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      ))}
                    </select>
                    <select
                      className="field-select"
                      aria-label="Vendor status"
                      value={firstVendorStatus}
                      onChange={(e) => setFirstVendorStatus(e.target.value as VendorStatus)}
                    >
                      <option value="awaiting">Awaiting reply</option>
                      <option value="shortlisted">Shortlisted</option>
                      <option value="booked">Booked</option>
                      <option value="paid">Paid</option>
                    </select>
                  </div>
                </label>
              </div>

              <label className="field">
                <span className="field-label">Add a Priority Task Right Now (Optional)</span>
                <input
                  className="field-input"
                  type="text"
                  maxLength={90}
                  placeholder="e.g. Confirm family dinner date"
                  value={firstTaskTitle}
                  onChange={(e) => setFirstTaskTitle(e.target.value)}
                />
              </label>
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
            <span className="field-hint">100% offline · Saved on your device</span>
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
