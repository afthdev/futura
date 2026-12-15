import { useState } from 'react';
import { getDefaultHoneymoonPlan } from '../data/presets';
import { useI18n } from '../i18n/I18nContext';
import type {
  CurrencyCode,
  ExpenseStatus,
  HoneymoonAccommodation,
  HoneymoonItineraryItem,
  HoneymoonPlan,
} from '../types/wedding';
import {
  computeDateSpanDays,
  createId,
  formatCurrency,
  formatShortDate,
  formatTime12h,
  getTodayIso,
  maskContact,
} from '../utils/formatters';
import { isValidIsoDate, isValidTime24, sanitizeHttpUrl, sanitizeText } from '../utils/validation';
import { CurrencyInput } from './CurrencyInput';
import { Modal } from './Modal';
import { PixelPinIcon, PixelPlusIcon, PixelTrashIcon } from './PixelIcons';
import { SubpageHeader } from './SubpageHeader';

interface HoneymoonViewProps {
  honeymoon?: HoneymoonPlan;
  currency: CurrencyCode;
  showPhoneNumbers?: boolean;
  onToggleShowPhoneNumbers?: () => void;
  onChange: (next: HoneymoonPlan) => void;
  onNotify: (message: string) => void;
  onOpenMenu: () => void;
}

export function HoneymoonView({
  honeymoon,
  currency,
  showPhoneNumbers = false,
  onToggleShowPhoneNumbers,
  onChange,
  onNotify,
  onOpenMenu,
}: HoneymoonViewProps) {
  const { lang, L } = useI18n();
  const plan = honeymoon ?? getDefaultHoneymoonPlan();
  const [subTab, setSubTab] = useState<'itinerary' | 'accommodations'>('itinerary');

  // Plan settings modal
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [startDateDraft, setStartDateDraft] = useState(plan.startDate);
  const [endDateDraft, setEndDateDraft] = useState(plan.endDate);
  const [budgetDraft, setBudgetDraft] = useState(plan.budgetPlan);

  // Itinerary item modal
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [itemDate, setItemDate] = useState(plan.startDate || getTodayIso());
  const [itemTime, setItemTime] = useState('10:00');
  const [itemCategory, setItemCategory] = useState('Activity');
  const [itemLocation, setItemLocation] = useState('');
  const [itemDetails, setItemDetails] = useState('');
  const [itemEst, setItemEst] = useState(0);
  const [itemActual, setItemActual] = useState(0);
  const [itemStatus, setItemStatus] = useState<ExpenseStatus>('planned');
  const [itemError, setItemError] = useState<string | null>(null);

  // Accommodation modal
  const [accModalOpen, setAccModalOpen] = useState(false);
  const [accName, setAccName] = useState('');
  const [accPrice, setAccPrice] = useState(0);
  const [accBookingDate, setAccBookingDate] = useState(plan.startDate || getTodayIso());
  const [accDuration, setAccDuration] = useState('2 nights');
  const [accStatus, setAccStatus] = useState<'shortlisted' | 'booked' | 'paid'>('shortlisted');
  const [accWebsite, setAccWebsite] = useState('');
  const [accPhone, setAccPhone] = useState('');
  const [accRef, setAccRef] = useState('');
  const [accNotes, setAccNotes] = useState('');
  const [accError, setAccError] = useState<string | null>(null);

  const durationDays =
    plan.startDate && plan.endDate ? computeDateSpanDays(plan.startDate, plan.endDate) : null;
  const itineraryActual = plan.items.reduce((sum, i) => sum + i.actualCost, 0);
  const accActual = plan.accommodations
    .filter((a) => a.status === 'booked' || a.status === 'paid')
    .reduce((sum, a) => sum + a.priceTotal, 0);
  const totalActual = itineraryActual + accActual;
  const remaining = plan.budgetPlan - totalActual;

  function handleSavePlanMeta() {
    if (startDateDraft && !isValidIsoDate(startDateDraft)) {
      onNotify('Invalid start date');
      return;
    }
    if (endDateDraft && !isValidIsoDate(endDateDraft)) {
      onNotify('Invalid end date');
      return;
    }
    onChange({
      ...plan,
      startDate: startDateDraft,
      endDate: endDateDraft,
      budgetPlan: Math.max(0, budgetDraft),
    });
    setPlanModalOpen(false);
    onNotify('Honeymoon plan updated');
  }

  function handleSaveItem() {
    const cleanDetails = sanitizeText(itemDetails, 160);
    const cleanLoc = sanitizeText(itemLocation, 80);
    if (!cleanDetails && !cleanLoc) {
      setItemError('Please enter activity details or location.');
      return;
    }
    if (itemDate && !isValidIsoDate(itemDate)) {
      setItemError('Please enter a valid date.');
      return;
    }
    if (itemTime && !isValidTime24(itemTime)) {
      setItemError('Please enter a valid time.');
      return;
    }
    const nextItem: HoneymoonItineraryItem = {
      id: createId('hm'),
      date: itemDate,
      time: itemTime || '10:00',
      category: sanitizeText(itemCategory, 40) || 'Activity',
      location: cleanLoc,
      details: cleanDetails || cleanLoc,
      estimatedCost: Math.max(0, itemEst),
      actualCost: Math.max(0, itemActual),
      status: itemStatus,
    };
    onChange({
      ...plan,
      items: [nextItem, ...plan.items],
    });
    setItemModalOpen(false);
    onNotify('Itinerary item added');
  }

  function handleDeleteItem(id: string) {
    onChange({ ...plan, items: plan.items.filter((i) => i.id !== id) });
    onNotify('Itinerary item removed');
  }

  function handleSaveAccommodation() {
    const cleanName = sanitizeText(accName, 80);
    if (!cleanName) {
      setAccError('Please enter accommodation name.');
      return;
    }
    const safeWeb = sanitizeHttpUrl(accWebsite);
    if (accWebsite.trim() && !safeWeb) {
      setAccError('Website must start with https:// or http://');
      return;
    }
    const nextAcc: HoneymoonAccommodation = {
      id: createId('acc'),
      name: cleanName,
      priceTotal: Math.max(0, accPrice),
      bookingDate: isValidIsoDate(accBookingDate) ? accBookingDate : '',
      duration: sanitizeText(accDuration, 40),
      status: accStatus,
      website: safeWeb || undefined,
      phone: sanitizeText(accPhone, 32) || undefined,
      bookingRef: sanitizeText(accRef, 60) || undefined,
      notes: sanitizeText(accNotes, 200) || undefined,
    };
    onChange({
      ...plan,
      accommodations: [nextAcc, ...plan.accommodations],
    });
    setAccModalOpen(false);
    onNotify('Accommodation saved');
  }

  function handleDeleteAccommodation(id: string) {
    onChange({
      ...plan,
      accommodations: plan.accommodations.filter((a) => a.id !== id),
    });
    onNotify('Accommodation removed');
  }

  return (
    <>
      <SubpageHeader
        kicker={L('FUTURA · POST-WEDDING', 'FUTURA · PASCA PERNIKAHAN')}
        title={L('Honeymoon', 'Bulan Madu')}
        onOpenMenu={onOpenMenu}
        action={
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              if (subTab === 'accommodations') {
                setAccName('');
                setAccPrice(0);
                setAccBookingDate(plan.startDate || getTodayIso());
                setAccDuration('2 nights');
                setAccStatus('shortlisted');
                setAccWebsite('');
                setAccPhone('');
                setAccRef('');
                setAccNotes('');
                setAccError(null);
                setAccModalOpen(true);
              } else {
                setItemDate(plan.startDate || getTodayIso());
                setItemTime('10:00');
                setItemCategory('Activity');
                setItemLocation('');
                setItemDetails('');
                setItemEst(0);
                setItemActual(0);
                setItemStatus('planned');
                setItemError(null);
                setItemModalOpen(true);
              }
            }}
          >
            <PixelPlusIcon size={14} />
            {subTab === 'accommodations'
              ? L('Add stay', 'Tambah penginapan')
              : L('Add activity', 'Tambah aktivitas')}
          </button>
        }
      />

      <div className="page-content">
        <div className="pixel-card budget-hero-card">
          <div className="section-header">
            <div style={{ minWidth: 0 }}>
              <div className="budget-metric-label">
                {plan.startDate && plan.endDate
                  ? `${formatShortDate(plan.startDate, lang)} → ${formatShortDate(plan.endDate, lang)}${
                      durationDays ? ` (${durationDays} ${L('days', 'hari')})` : ''
                    }`
                  : L('Set honeymoon dates & budget', 'Atur tanggal & anggaran bulan madu')}
              </div>
              <div className="stat-value" style={{ fontSize: '1.22rem', marginTop: 4 }}>
                {formatCurrency(totalActual, currency)} {L('spent', 'terpakai')}
              </div>
              <div className="stat-footnote">
                {L('of', 'dari')} {formatCurrency(plan.budgetPlan, currency)}{' '}
                {L('budget plan', 'rencana anggaran')}
              </div>
            </div>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setStartDateDraft(plan.startDate);
                setEndDateDraft(plan.endDate);
                setBudgetDraft(plan.budgetPlan);
                setPlanModalOpen(true);
              }}
            >
              {L('Edit trip', 'Ubah jadwal')}
            </button>
          </div>

          <div className="budget-numbers-row">
            <div className="budget-metric">
              <div className="budget-metric-label">{L('Budget Left', 'Sisa Anggaran')}</div>
              <div
                className="budget-metric-value"
                style={{ color: remaining < 0 ? 'var(--danger)' : undefined }}
              >
                {formatCurrency(remaining, currency)}
              </div>
            </div>
            <div className="budget-metric">
              <div className="budget-metric-label">{L('Stays Booked', 'Penginapan')}</div>
              <div className="budget-metric-value">{plan.accommodations.length}</div>
            </div>
          </div>
        </div>

        <div className="segmented-tabs" role="tablist" aria-label={L('Honeymoon sections', 'Bagian bulan madu')}>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'itinerary'}
            className={`segmented-tab ${subTab === 'itinerary' ? 'active' : ''}`}
            onClick={() => setSubTab('itinerary')}
          >
            {L('Itinerary', 'Rencana Perjalanan')} ({plan.items.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'accommodations'}
            className={`segmented-tab ${subTab === 'accommodations' ? 'active' : ''}`}
            onClick={() => setSubTab('accommodations')}
          >
            {L('Accommodations', 'Penginapan')} ({plan.accommodations.length})
          </button>
        </div>

        {subTab === 'itinerary' ? (
          plan.items.length > 0 ? (
            <div className="field-grid">
              {plan.items.map((item) => (
                <article key={item.id} className="item-card">
                  <div className="item-main">
                    <div className="item-title-row">
                      <span className="item-title">{item.details}</span>
                      {(item.actualCost > 0 || item.estimatedCost > 0) && (
                        <span className="item-amount">
                          {formatCurrency(item.actualCost || item.estimatedCost, currency)}
                        </span>
                      )}
                    </div>
                    <div className="item-meta">
                      <span className="badge badge-plum">{item.category}</span>
                      <span className="badge badge-neutral">{item.status}</span>
                      {item.date && (
                        <span className="field-hint">
                          {formatShortDate(item.date)} · {formatTime12h(item.time)}
                        </span>
                      )}
                      {item.location && (
                        <span className="field-hint" style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                          <PixelPinIcon size={11} />
                          {item.location}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="icon-btn danger"
                    onClick={() => handleDeleteItem(item.id)}
                    aria-label={`Delete ${item.details}`}
                  >
                    <PixelTrashIcon size={15} />
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <div className="pixel-card empty-state">
              <h2 className="empty-state-title">{L('No itinerary items yet', 'Belum ada rencana perjalanan')}</h2>
              <p className="empty-state-copy">
                {L(
                  'Add flights, tours, dining spots, and day-by-day activities for your honeymoon.',
                  'Tambahkan penerbangan, tur, kuliner, dan aktivitas harian untuk bulan madu kalian.'
                )}
              </p>
            </div>
          )
        ) : plan.accommodations.length > 0 ? (
          <div className="field-grid">
            {onToggleShowPhoneNumbers && (
              <div className="directory-summary-bar">
                <span className="field-hint">
                  {plan.accommodations.length}{' '}
                  {plan.accommodations.length === 1 ? 'stay saved' : 'stays saved'}
                </span>
                <button
                  type="button"
                  className={`filter-pill ${showPhoneNumbers ? 'active' : ''}`}
                  aria-pressed={showPhoneNumbers}
                  onClick={onToggleShowPhoneNumbers}
                >
                  {showPhoneNumbers ? 'Hide phones' : 'Show phones'}
                </button>
              </div>
            )}
            {plan.accommodations.map((acc) => (
              <article key={acc.id} className="item-card">
                <div className="item-main">
                  <div className="item-title-row">
                    <span className="item-title">{acc.name}</span>
                    {acc.priceTotal > 0 && (
                      <span className="item-amount">
                        {formatCurrency(acc.priceTotal, currency)}
                      </span>
                    )}
                  </div>
                  <div className="item-meta">
                    <span
                      className={`badge ${
                        acc.status === 'paid'
                          ? 'badge-sage'
                          : acc.status === 'booked'
                            ? 'badge-plum'
                            : 'badge-neutral'
                      }`}
                    >
                      {acc.status}
                    </span>
                    {acc.duration && <span className="field-hint">{acc.duration}</span>}
                    {acc.bookingDate && (
                      <span className="field-hint">{formatShortDate(acc.bookingDate)}</span>
                    )}
                    {acc.phone && (
                      <span className="field-hint">
                        {showPhoneNumbers ? acc.phone : maskContact(acc.phone)}
                      </span>
                    )}
                  </div>
                  {acc.bookingRef && <div className="field-hint">Ref: {acc.bookingRef}</div>}
                  {acc.notes && <div className="field-hint">{acc.notes}</div>}
                  {acc.website && (
                    <a
                      href={acc.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="section-link"
                      style={{ padding: 0, alignSelf: 'flex-start' }}
                    >
                      Open booking link
                    </a>
                  )}
                </div>
                <button
                  type="button"
                  className="icon-btn danger"
                  onClick={() => handleDeleteAccommodation(acc.id)}
                  aria-label={`Delete ${acc.name}`}
                >
                  <PixelTrashIcon size={15} />
                </button>
              </article>
            ))}
          </div>
        ) : (
          <div className="pixel-card empty-state">
            <h2 className="empty-state-title">{L('No accommodations saved', 'Belum ada penginapan tersimpan')}</h2>
            <p className="empty-state-copy">
              {L(
                'Compare hotels, villas, or resorts with booking dates, duration, and references.',
                'Bandingkan hotel, vila, atau resor lengkap dengan tanggal, durasi, dan kode booking.'
              )}
            </p>
          </div>
        )}
      </div>

      {/* Trip Dates & Budget Modal */}
      <Modal
        open={planModalOpen}
        title="Honeymoon dates & budget"
        onClose={() => setPlanModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setPlanModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="btn-primary" onClick={handleSavePlanMeta}>
              Save trip
            </button>
          </>
        }
      >
        <div className="field-grid two-col">
          <label className="field">
            <span className="field-label">Start Date</span>
            <input
              className="field-input"
              type="date"
              value={startDateDraft}
              onChange={(e) => setStartDateDraft(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="field-label">End Date</span>
            <input
              className="field-input"
              type="date"
              value={endDateDraft}
              onChange={(e) => setEndDateDraft(e.target.value)}
            />
          </label>
        </div>
        <div className="field">
          <span className="field-label">Budget Plan</span>
          <CurrencyInput
            ariaLabel="Honeymoon budget plan"
            currency={currency}
            value={budgetDraft}
            onChange={setBudgetDraft}
          />
        </div>
      </Modal>

      {/* Itinerary Item Modal */}
      <Modal
        open={itemModalOpen}
        title="Add honeymoon activity"
        onClose={() => setItemModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setItemModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="btn-primary" onClick={handleSaveItem}>
              Add activity
            </button>
          </>
        }
      >
        <div className="field-grid two-col">
          <label className="field">
            <span className="field-label">Date</span>
            <input
              className="field-input"
              type="date"
              value={itemDate}
              onChange={(e) => setItemDate(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="field-label">Time</span>
            <input
              className="field-input"
              type="time"
              value={itemTime}
              onChange={(e) => setItemTime(e.target.value)}
            />
          </label>
        </div>
        <div className="field-grid two-col">
          <label className="field">
            <span className="field-label">Category</span>
            <select
              className="field-select"
              value={itemCategory}
              onChange={(e) => setItemCategory(e.target.value)}
            >
              <option value="Flights">Flights</option>
              <option value="Transport">Transport</option>
              <option value="Activity">Activity</option>
              <option value="Dining">Dining</option>
              <option value="Shopping">Shopping</option>
              <option value="Other">Other</option>
            </select>
          </label>
          <label className="field">
            <span className="field-label">Location</span>
            <input
              className="field-input"
              type="text"
              maxLength={80}
              placeholder="e.g. Ubud, Bali"
              value={itemLocation}
              onChange={(e) => setItemLocation(e.target.value)}
            />
          </label>
        </div>
        <label className="field">
          <span className="field-label">Activity Details *</span>
          <input
            className="field-input"
            type="text"
            maxLength={160}
            placeholder="e.g. Sunset dinner cruise"
            value={itemDetails}
            onChange={(e) => {
              setItemDetails(e.target.value);
              setItemError(null);
            }}
          />
        </label>
        <div className="field-grid two-col">
          <div className="field">
            <span className="field-label">Estimated Cost</span>
            <CurrencyInput
              ariaLabel="Estimated cost"
              currency={currency}
              value={itemEst}
              onChange={setItemEst}
            />
          </div>
          <div className="field">
            <span className="field-label">Actual Spent</span>
            <CurrencyInput
              ariaLabel="Actual spent"
              currency={currency}
              value={itemActual}
              onChange={setItemActual}
            />
          </div>
        </div>
        <label className="field">
          <span className="field-label">Status</span>
          <select
            className="field-select"
            value={itemStatus}
            onChange={(e) => setItemStatus(e.target.value as ExpenseStatus)}
          >
            <option value="planned">Planned</option>
            <option value="deposit">Deposit</option>
            <option value="paid">Paid</option>
          </select>
        </label>
        {itemError && (
          <p className="field-error" role="alert">
            {itemError}
          </p>
        )}
      </Modal>

      {/* Accommodation Modal */}
      <Modal
        open={accModalOpen}
        title="Add accommodation"
        onClose={() => setAccModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setAccModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="btn-primary" onClick={handleSaveAccommodation}>
              Save stay
            </button>
          </>
        }
      >
        <label className="field">
          <span className="field-label">Hotel / Villa Name *</span>
          <input
            className="field-input"
            type="text"
            maxLength={80}
            placeholder="e.g. Kayon Jungle Resort"
            value={accName}
            onChange={(e) => {
              setAccName(e.target.value);
              setAccError(null);
            }}
          />
        </label>
        <div className="field-grid two-col">
          <div className="field">
            <span className="field-label">Total Price</span>
            <CurrencyInput
              ariaLabel="Total price"
              currency={currency}
              value={accPrice}
              onChange={setAccPrice}
            />
          </div>
          <label className="field">
            <span className="field-label">Status</span>
            <select
              className="field-select"
              value={accStatus}
              onChange={(e) =>
                setAccStatus(e.target.value as 'shortlisted' | 'booked' | 'paid')
              }
            >
              <option value="shortlisted">Shortlisted</option>
              <option value="booked">Booked</option>
              <option value="paid">Paid</option>
            </select>
          </label>
        </div>
        <div className="field-grid two-col">
          <label className="field">
            <span className="field-label">Check-in Date</span>
            <input
              className="field-input"
              type="date"
              value={accBookingDate}
              onChange={(e) => setAccBookingDate(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="field-label">Duration</span>
            <input
              className="field-input"
              type="text"
              maxLength={40}
              placeholder="e.g. 3 nights"
              value={accDuration}
              onChange={(e) => setAccDuration(e.target.value)}
            />
          </label>
        </div>
        <div className="field-grid two-col">
          <label className="field">
            <span className="field-label">Website</span>
            <input
              className="field-input"
              type="url"
              maxLength={240}
              placeholder="https://..."
              value={accWebsite}
              onChange={(e) => setAccWebsite(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="field-label">Booking Ref</span>
            <input
              className="field-input"
              type="text"
              maxLength={60}
              placeholder="Confirmation #"
              value={accRef}
              onChange={(e) => setAccRef(e.target.value)}
            />
          </label>
        </div>
        <div className="field-grid two-col">
          <label className="field">
            <span className="field-label">Contact Phone</span>
            <input
              className="field-input"
              type="text"
              maxLength={32}
              value={accPhone}
              onChange={(e) => setAccPhone(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="field-label">Notes</span>
            <input
              className="field-input"
              type="text"
              maxLength={200}
              value={accNotes}
              onChange={(e) => setAccNotes(e.target.value)}
            />
          </label>
        </div>
        {accError && (
          <p className="field-error" role="alert">
            {accError}
          </p>
        )}
      </Modal>
    </>
  );
}
