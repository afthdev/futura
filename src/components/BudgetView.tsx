import { useEffect, useState } from 'react';
import {
  BUDGET_SECTION_STARTERS,
  VENDOR_CATEGORY_LABELS,
} from '../data/presets';
import { useI18n } from '../i18n/I18nContext';
import { BUDGET_SECTION_I18N, VENDOR_CAT_I18N } from '../i18n/translations';
import type {
  BudgetExpense,
  BudgetSection,
  ExpenseStatus,
  FundContributor,
  SavingEntry,
  VendorCategory,
  WeddingPlanState,
} from '../types/wedding';
import {
  computeBudgetSummary,
  computeSavingSummary,
  createId,
  formatCurrency,
  formatShortDate,
  getTodayIso,
} from '../utils/formatters';
import { isValidIsoDate, sanitizeHttpUrl, sanitizeText } from '../utils/validation';
import { CurrencyInput } from './CurrencyInput';
import { Modal } from './Modal';
import { PixelPlusIcon, PixelTrashIcon } from './PixelIcons';
import { SubpageHeader } from './SubpageHeader';

export type BudgetSubTab = 'overview' | 'sections' | 'saving';

interface BudgetViewProps {
  plan: WeddingPlanState;
  requestedSubTab?: string;
  onSubTabChange?: (subTab: BudgetSubTab) => void;
  onUpdateExpenses: (next: BudgetExpense[]) => void;
  onUpdateTotalBudget: (nextTotal: number) => void;
  onUpdateSavings: (patch: {
    savingTarget?: number;
    savingStartingBalance?: number;
    savings?: SavingEntry[];
    fundContributors?: FundContributor[];
  }) => void;
  onNotify: (message: string) => void;
  onOpenMenu: () => void;
}

const SECTIONS: BudgetSection[] = ['paperworks', 'seserahan', 'vendors', 'others'];

export function BudgetView({
  plan,
  requestedSubTab,
  onSubTabChange,
  onUpdateExpenses,
  onUpdateTotalBudget,
  onUpdateSavings,
  onNotify,
  onOpenMenu,
}: BudgetViewProps) {
  const { lang, L } = useI18n();
  const sectionLabels = BUDGET_SECTION_I18N[lang];
  const vendorCatLabels = VENDOR_CAT_I18N[lang];
  const statusLabels: Record<ExpenseStatus, string> = {
    paid: L('Paid', 'Lunas'),
    deposit: L('Deposit', 'DP'),
    planned: L('Planned', 'Rencana'),
  };
  const { expenses, profile } = plan;
  const summary = computeBudgetSummary(plan);
  const savingSummary = computeSavingSummary(plan);

  const [subTab, setSubTab] = useState<BudgetSubTab>(() =>
    requestedSubTab === 'sections' || requestedSubTab === 'saving' ? requestedSubTab : 'overview'
  );
  useEffect(() => {
    if (requestedSubTab === 'overview' || requestedSubTab === 'sections' || requestedSubTab === 'saving') {
      setSubTab(requestedSubTab);
    }
  }, [requestedSubTab]);

  function selectSubTab(next: BudgetSubTab) {
    setSubTab(next);
    onSubTabChange?.(next);
  }

  const [filter, setFilter] = useState<'all' | ExpenseStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | VendorCategory>('all');

  // Expense modal state
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState(0);
  const [remainingAmount, setRemainingAmount] = useState(0);
  const [category, setCategory] = useState<VendorCategory>('venue');
  const [section, setSection] = useState<BudgetSection>('vendors');
  const [status, setStatus] = useState<ExpenseStatus>('deposit');
  const [date, setDate] = useState(getTodayIso());
  const [vendorName, setVendorName] = useState('');
  const [link, setLink] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Budget cap modal
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [totalBudgetDraft, setTotalBudgetDraft] = useState(profile.totalBudget);

  // Saving entry modal
  const [savingModalOpen, setSavingModalOpen] = useState(false);
  const [savingKind, setSavingKind] = useState<'deposit' | 'withdraw'>('deposit');
  const [savingContributor, setSavingContributor] = useState('Couple');
  const [savingAmount, setSavingAmount] = useState(0);
  const [savingDate, setSavingDate] = useState(getTodayIso());
  const [savingNotes, setSavingNotes] = useState('');
  const [savingError, setSavingError] = useState<string | null>(null);

  // Saving target modal
  const [savingTargetModalOpen, setSavingTargetModalOpen] = useState(false);
  const [targetDraft, setTargetDraft] = useState(savingSummary.target);
  const [startingDraft, setStartingDraft] = useState(savingSummary.starting);

  // Fund contributor modal
  const [contribModalOpen, setContribModalOpen] = useState(false);
  const [contribName, setContribName] = useState('');
  const [contribAmount, setContribAmount] = useState(0);

  const filledSegments = Math.min(16, Math.round((summary.percentUsed / 100) * 16));
  const filledSavingSegments = Math.min(16, Math.round((savingSummary.percentSaved / 100) * 16));

  const visibleExpenses = expenses
    .filter((item) => (filter === 'all' ? true : item.status === filter))
    .filter((item) => (categoryFilter === 'all' ? true : item.category === categoryFilter))
    .sort((a, b) => b.date.localeCompare(a.date));

  const savingEntries = [...(plan.savings ?? [])].sort((a, b) => b.date.localeCompare(a.date));
  const fundContributors = plan.fundContributors ?? [];
  const totalFund = fundContributors.reduce((sum, c) => sum + c.amount, 0);

  function openAddModal(presetSection: BudgetSection = 'vendors') {
    setEditingId(null);
    setTitle('');
    setAmount(0);
    setRemainingAmount(0);
    setCategory(presetSection === 'vendors' ? 'venue' : 'other');
    setSection(presetSection);
    setStatus('deposit');
    setDate(getTodayIso());
    setVendorName('');
    setLink('');
    setFormError(null);
    setExpenseModalOpen(true);
  }

  function openEditModal(exp: BudgetExpense) {
    setEditingId(exp.id);
    setTitle(exp.title);
    setAmount(exp.amount);
    setRemainingAmount(exp.remainingAmount ?? 0);
    setCategory(exp.category);
    setSection(exp.section ?? 'vendors');
    setStatus(exp.status);
    setDate(exp.date);
    setVendorName(exp.vendorName ?? '');
    setLink(exp.link ?? '');
    setFormError(null);
    setExpenseModalOpen(true);
  }

  function handleSaveExpense() {
    const cleanTitle = sanitizeText(title, 80);
    if (!cleanTitle) {
      setFormError('Please enter an expense description.');
      return;
    }
    if (amount <= 0) {
      setFormError('Please enter an amount greater than 0.');
      return;
    }
    if (!isValidIsoDate(date)) {
      setFormError('Please enter a valid date.');
      return;
    }
    const cleanVendor = sanitizeText(vendorName, 70);
    const safeLink = sanitizeHttpUrl(link);
    if (link.trim() && !safeLink) {
      setFormError('Reference link must start with https:// or http://');
      return;
    }

    const nextRecord: Omit<BudgetExpense, 'id'> = {
      title: cleanTitle,
      amount,
      remainingAmount: remainingAmount > 0 ? remainingAmount : undefined,
      category,
      section,
      status,
      date,
      vendorName: cleanVendor || undefined,
      link: safeLink || undefined,
    };

    if (editingId) {
      onUpdateExpenses(
        expenses.map((item) => (item.id === editingId ? { id: editingId, ...nextRecord } : item))
      );
      onNotify('Expense updated');
    } else {
      onUpdateExpenses([{ id: createId('exp'), ...nextRecord }, ...expenses]);
      onNotify('Expense logged');
    }
    setExpenseModalOpen(false);
  }

  function handleDeleteExpense(id: string) {
    onUpdateExpenses(expenses.filter((e) => e.id !== id));
    onNotify('Expense deleted');
  }

  function handleAddSectionStarter(sec: BudgetSection) {
    const starters = BUDGET_SECTION_STARTERS[sec];
    const existingTitles = new Set(expenses.map((e) => e.title.toLowerCase()));
    const toAdd: BudgetExpense[] = starters
      .filter((s) => !existingTitles.has(s.title.toLowerCase()))
      .map((s) => ({
        id: createId('exp'),
        title: s.title,
        category: s.category,
        section: sec,
        amount: s.amount,
        status: 'planned',
        date: getTodayIso(),
      }));
    if (toAdd.length === 0) {
      onNotify(
        L(
          `Starter items already added for ${sectionLabels[sec]}`,
          `Item awal untuk ${sectionLabels[sec]} sudah ditambahkan`
        )
      );
      return;
    }
    onUpdateExpenses([...toAdd, ...expenses]);
    onNotify(
      L(
        `Added ${toAdd.length} ${sectionLabels[sec]} items`,
        `${toAdd.length} item ${sectionLabels[sec]} ditambahkan`
      )
    );
  }

  function handleSaveTotalBudget() {
    if (totalBudgetDraft <= 0) return;
    onUpdateTotalBudget(totalBudgetDraft);
    setBudgetModalOpen(false);
    onNotify('Budget cap updated');
  }

  function handleSaveSavingEntry() {
    const cleanContrib = sanitizeText(savingContributor, 40) || 'Couple';
    if (savingAmount <= 0) {
      setSavingError('Please enter an amount greater than 0.');
      return;
    }
    if (!isValidIsoDate(savingDate)) {
      setSavingError('Please enter a valid date.');
      return;
    }
    const nextEntry: SavingEntry = {
      id: createId('sav'),
      date: savingDate,
      contributor: cleanContrib,
      amount: savingAmount,
      kind: savingKind,
      notes: sanitizeText(savingNotes, 160) || undefined,
    };
    onUpdateSavings({ savings: [nextEntry, ...(plan.savings ?? [])] });
    setSavingModalOpen(false);
    onNotify(savingKind === 'deposit' ? 'Saving deposit added' : 'Withdrawal recorded');
  }

  function handleDeleteSavingEntry(id: string) {
    onUpdateSavings({ savings: (plan.savings ?? []).filter((entry) => entry.id !== id) });
    onNotify('Saving entry deleted');
  }

  function handleSaveSavingTarget() {
    if (targetDraft <= 0) return;
    onUpdateSavings({
      savingTarget: targetDraft,
      savingStartingBalance: Math.max(0, startingDraft),
    });
    setSavingTargetModalOpen(false);
    onNotify('Saving goal updated');
  }

  function handleSaveContributor() {
    const cleanName = sanitizeText(contribName, 48);
    if (!cleanName || contribAmount <= 0) return;
    onUpdateSavings({
      fundContributors: [
        ...fundContributors,
        { id: createId('fund'), name: cleanName, amount: contribAmount },
      ],
    });
    setContribModalOpen(false);
    onNotify('Fund contributor added');
  }

  function handleDeleteContributor(id: string) {
    onUpdateSavings({
      fundContributors: fundContributors.filter((c) => c.id !== id),
    });
  }

  return (
    <>
      <SubpageHeader
        kicker={L('FUTURA · FINANCES', 'FUTURA · KEUANGAN')}
        title={L('Budget', 'Anggaran')}
        onOpenMenu={onOpenMenu}
        action={
          subTab === 'saving' ? (
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                setSavingKind('deposit');
                setSavingContributor('Couple');
                setSavingAmount(0);
                setSavingDate(getTodayIso());
                setSavingNotes('');
                setSavingError(null);
                setSavingModalOpen(true);
              }}
            >
              <PixelPlusIcon size={14} />
              {L('Log saving', 'Catat tabungan')}
            </button>
          ) : (
            <button type="button" className="btn-primary" onClick={() => openAddModal()}>
              <PixelPlusIcon size={14} />
              {L('Add expense', 'Tambah biaya')}
            </button>
          )
        }
      />

      <div className="page-content">
        <div className="segmented-tabs" role="tablist" aria-label={L('Budget sections', 'Bagian anggaran')}>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'overview'}
            className={`segmented-tab ${subTab === 'overview' ? 'active' : ''}`}
            onClick={() => selectSubTab('overview')}
          >
            {L('Overview', 'Ringkasan')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'sections'}
            className={`segmented-tab ${subTab === 'sections' ? 'active' : ''}`}
            onClick={() => selectSubTab('sections')}
          >
            {L('By section', 'Per bagian')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'saving'}
            className={`segmented-tab ${subTab === 'saving' ? 'active' : ''}`}
            onClick={() => selectSubTab('saving')}
          >
            {L('Saving Tracker', 'Pelacak Tabungan')}
          </button>
        </div>

        {subTab === 'overview' && (
          <>
            <div className="pixel-card budget-hero-card">
              <div className="section-header">
                <div style={{ minWidth: 0 }}>
                  <div className="budget-metric-label">
                    {L('Used', 'Terpakai')} ({summary.percentUsed}%)
                  </div>
                  <div className="stat-value" style={{ fontSize: '1.28rem', marginTop: 2 }}>
                    {formatCurrency(summary.usedAmount, profile.currency)}
                  </div>
                  <div className="stat-footnote">
                    {L('of', 'dari')} {formatCurrency(summary.totalBudget, profile.currency)}{' '}
                    {L('total cap', 'batas total')}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setTotalBudgetDraft(profile.totalBudget);
                    setBudgetModalOpen(true);
                  }}
                >
                  {L('Edit cap', 'Ubah batas')}
                </button>
              </div>

              <div
                className="pixel-progress-track"
                role="progressbar"
                aria-valuenow={summary.percentUsed}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={L('Budget utilization', 'Penggunaan anggaran')}
              >
                {Array.from({ length: 16 }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`pixel-progress-seg ${
                      idx < filledSegments
                        ? summary.isOverBudget
                          ? 'filled danger'
                          : 'filled plum'
                        : ''
                    }`}
                  />
                ))}
              </div>

              <div className="budget-numbers-row">
                <div className="budget-metric">
                  <div className="budget-metric-label">{L('Remaining', 'Tersisa')}</div>
                  <div
                    className="budget-metric-value"
                    style={{ color: summary.isOverBudget ? 'var(--danger)' : undefined }}
                  >
                    {formatCurrency(summary.remainingAmount, profile.currency)}
                  </div>
                </div>
                <div className="budget-metric">
                  <div className="budget-metric-label">{L('Planned', 'Direncanakan')}</div>
                  <div className="budget-metric-value">
                    {formatCurrency(summary.plannedAmount, profile.currency)}
                  </div>
                </div>
              </div>
            </div>

            <div className="filter-toolbar">
              <div className="filter-strip" role="tablist" aria-label={L('Filter expenses', 'Filter pengeluaran')}>
                {(
                  [
                    { id: 'all', label: `${L('All', 'Semua')} (${expenses.length})` },
                    { id: 'paid', label: statusLabels.paid },
                    { id: 'deposit', label: statusLabels.deposit },
                    { id: 'planned', label: statusLabels.planned },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={filter === tab.id}
                    className={`filter-pill ${filter === tab.id ? 'active' : ''}`}
                    onClick={() => setFilter(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <select
                className="filter-select"
                aria-label={L('Filter expenses by category', 'Filter biaya berdasarkan kategori')}
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'all' | VendorCategory)}
              >
                <option value="all">{L('All categories', 'Semua kategori')}</option>
                {(Object.keys(VENDOR_CATEGORY_LABELS) as VendorCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {vendorCatLabels[cat]} ({expenses.filter((e) => e.category === cat).length})
                  </option>
                ))}
              </select>
            </div>

            {visibleExpenses.length > 0 ? (
              <div className="field-grid">
                {visibleExpenses.map((exp) => (
                  <article key={exp.id} className="item-card">
                    <div
                      className="item-main"
                      role="button"
                      tabIndex={0}
                      onClick={() => openEditModal(exp)}
                      onKeyDown={(e) => {
                        if ((e.target as HTMLElement).closest('a, button, input, select')) return;
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          openEditModal(exp);
                        }
                      }}
                      style={{ cursor: 'pointer' }}
                    >
                      <div className="item-title-row">
                        <span className="item-title">{exp.title}</span>
                        <span className="item-amount">
                          {formatCurrency(exp.amount, profile.currency)}
                        </span>
                      </div>
                      <div className="item-meta">
                        <span
                          className={`badge ${
                            exp.status === 'paid'
                              ? 'badge-sage'
                              : exp.status === 'deposit'
                                ? 'badge-warn'
                                : 'badge-neutral'
                          }`}
                        >
                          {statusLabels[exp.status]}
                        </span>
                        {exp.section && (
                          <span className="badge badge-plum">
                            {sectionLabels[exp.section]}
                          </span>
                        )}
                        <span className={`badge cat-badge cat-${exp.category}`}>
                          {vendorCatLabels[exp.category]}
                        </span>
                        <span className="field-hint">{formatShortDate(exp.date, lang)}</span>
                        {exp.vendorName && <span className="field-hint">· {exp.vendorName}</span>}
                      </div>
                      {exp.remainingAmount && exp.remainingAmount > 0 && (
                        <div className="field-hint">
                          Remaining due: {formatCurrency(exp.remainingAmount, profile.currency)}
                        </div>
                      )}
                      {exp.link && (
                        <a
                          href={exp.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="section-link"
                          style={{ padding: 0 }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          Open buy/reference link
                        </a>
                      )}
                    </div>
                    <button
                      type="button"
                      className="icon-btn danger"
                      onClick={() => handleDeleteExpense(exp.id)}
                      aria-label={`Delete ${exp.title}`}
                    >
                      <PixelTrashIcon size={15} />
                    </button>
                  </article>
                ))}
              </div>
            ) : (
              <div className="pixel-card empty-state">
                <h2 className="empty-state-title">{L('No expenses recorded', 'Belum ada pengeluaran')}</h2>
                <p className="empty-state-copy">
                  {L(
                    'Log deposits, payments, or estimates to track your wedding spend clearly.',
                    'Catat DP, pelunasan, atau estimasi agar pengeluaran pernikahan tetap terkendali.'
                  )}
                </p>
                <button type="button" className="btn-secondary" onClick={() => openAddModal()}>
                  <PixelPlusIcon size={14} />
                  {L('Log first expense', 'Catat biaya pertama')}
                </button>
              </div>
            )}
          </>
        )}

        {subTab === 'sections' && (
          <div className="field-grid">
            {SECTIONS.map((sec) => {
              const secItems = expenses.filter((e) => (e.section ?? 'vendors') === sec);
              const spent = secItems
                .filter((e) => e.status === 'paid' || e.status === 'deposit')
                .reduce((s, e) => s + e.amount, 0);
              const planned = secItems
                .filter((e) => e.status === 'planned')
                .reduce((s, e) => s + e.amount, 0);
              const remaining = secItems.reduce((s, e) => s + (e.remainingAmount ?? 0), 0);

              return (
                <section key={sec} className="pixel-card budget-hero-card">
                  <div className="section-header">
                    <div>
                      <h2 className="section-title">{sectionLabels[sec]}</h2>
                      <div className="field-hint">
                        {secItems.length} item{secItems.length === 1 ? '' : 's'}
                      </div>
                    </div>
                    <div className="subpage-actions">
                      <button
                        type="button"
                        className="section-link"
                        onClick={() => handleAddSectionStarter(sec)}
                      >
                        + Starters
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => openAddModal(sec)}
                      >
                        <PixelPlusIcon size={13} />
                        Add
                      </button>
                    </div>
                  </div>

                  <div className="budget-numbers-row">
                    <div className="budget-metric">
                      <div className="budget-metric-label">Paid / DP</div>
                      <div className="budget-metric-value">
                        {formatCurrency(spent, profile.currency)}
                      </div>
                    </div>
                    <div className="budget-metric">
                      <div className="budget-metric-label">Planned / Due</div>
                      <div className="budget-metric-value">
                        {formatCurrency(planned + remaining, profile.currency)}
                      </div>
                    </div>
                  </div>

                  {secItems.length > 0 && (
                    <div className="attention-list" style={{ borderTop: '1px solid var(--divider-soft)' }}>
                      {secItems.map((exp) => (
                        <button
                          key={exp.id}
                          type="button"
                          className="attention-row"
                          onClick={() => openEditModal(exp)}
                        >
                          <span className="row-body">
                            <div className="row-title">{exp.title}</div>
                            <div className="row-subtitle">
                              {statusLabels[exp.status]} · {formatShortDate(exp.date, lang)}
                            </div>
                          </span>
                          <span className="item-amount">
                            {formatCurrency(exp.amount, profile.currency)}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}

        {subTab === 'saving' && (
          <>
            <div className="pixel-card budget-hero-card">
              <div className="section-header">
                <div style={{ minWidth: 0 }}>
                    <div className="budget-metric-label">
                      {L('Wedding Saving', 'Tabungan Pernikahan')} ({savingSummary.percentSaved}%)
                    </div>
                  <div className="stat-value" style={{ fontSize: '1.28rem', marginTop: 2 }}>
                    {formatCurrency(savingSummary.currentSaved, profile.currency)}
                  </div>
                  <div className="stat-footnote">
                    of {formatCurrency(savingSummary.target, profile.currency)} target
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setTargetDraft(savingSummary.target);
                    setStartingDraft(savingSummary.starting);
                    setSavingTargetModalOpen(true);
                  }}
                >
                  Edit goal
                </button>
              </div>

              <div
                className="pixel-progress-track"
                role="progressbar"
                aria-valuenow={savingSummary.percentSaved}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Wedding saving progress"
              >
                {Array.from({ length: 16 }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`pixel-progress-seg ${idx < filledSavingSegments ? 'filled' : ''}`}
                  />
                ))}
              </div>

              <div className="budget-numbers-row">
                <div className="budget-metric">
                  <div className="budget-metric-label">Starting + Saved</div>
                  <div className="budget-metric-value">
                    {formatCurrency(
                      savingSummary.starting + savingSummary.totalDeposited,
                      profile.currency
                    )}
                  </div>
                </div>
                <div className="budget-metric">
                  <div className="budget-metric-label">
                    {savingSummary.remaining <= 0 ? 'Surplus' : 'Left to save'}
                  </div>
                  <div className="budget-metric-value">
                    {formatCurrency(Math.abs(savingSummary.remaining), profile.currency)}
                  </div>
                </div>
              </div>
            </div>

            <section className="section-block">
              <div className="section-header">
                <h2 className="section-title">{L('Fund contributors', 'Kontributor dana')}</h2>
                <button
                  type="button"
                  className="section-link"
                  onClick={() => {
                    setContribName('');
                    setContribAmount(0);
                    setContribModalOpen(true);
                  }}
                >
                  + Contributor
                </button>
              </div>
              <div className="pixel-card attention-list">
                {fundContributors.length > 0 ? (
                  <>
                    {fundContributors.map((c) => (
                      <div key={c.id} className="attention-row" style={{ cursor: 'default' }}>
                        <span className="row-body">
                          <div className="row-title">{c.name}</div>
                        </span>
                        <span className="item-amount">
                          {formatCurrency(c.amount, profile.currency)}
                        </span>
                        <button
                          type="button"
                          className="icon-btn danger"
                          onClick={() => handleDeleteContributor(c.id)}
                          aria-label={`Remove ${c.name}`}
                        >
                          <PixelTrashIcon size={14} />
                        </button>
                      </div>
                    ))}
                    <div className="attention-row" style={{ cursor: 'default' }}>
                      <span className="row-body">
                        <div className="row-title">Total committed fund</div>
                      </span>
                      <span className="item-amount">
                        {formatCurrency(totalFund, profile.currency)}
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="attention-row" style={{ cursor: 'default' }}>
                    <span className="row-body">
                      <div className="row-title">No fund contributors added</div>
                      <div className="row-subtitle">
                        Track combined sources like Couple Saving, Parents, or Family.
                      </div>
                    </span>
                  </div>
                )}
              </div>
            </section>

            <section className="section-block">
              <div className="section-header">
                <h2 className="section-title">{L('Saving ledger', 'Catatan tabungan')}</h2>
              </div>
              {savingEntries.length > 0 ? (
                <div className="field-grid">
                  {savingEntries.map((entry) => (
                    <article key={entry.id} className="item-card">
                      <div className="item-main">
                        <div className="item-title-row">
                          <span className="item-title">{entry.contributor}</span>
                          <span
                            className="item-amount"
                            style={{
                              color:
                                entry.kind === 'withdraw' ? 'var(--danger)' : 'var(--sage)',
                            }}
                          >
                            {entry.kind === 'withdraw' ? '-' : '+'}
                            {formatCurrency(entry.amount, profile.currency)}
                          </span>
                        </div>
                        <div className="item-meta">
                          <span
                            className={`badge ${
                              entry.kind === 'withdraw' ? 'badge-danger' : 'badge-sage'
                            }`}
                          >
                            {entry.kind === 'withdraw' ? 'Withdraw' : 'Saving'}
                          </span>
                          <span className="field-hint">{formatShortDate(entry.date)}</span>
                        </div>
                        {entry.notes && <div className="field-hint">{entry.notes}</div>}
                      </div>
                      <button
                        type="button"
                        className="icon-btn danger"
                        onClick={() => handleDeleteSavingEntry(entry.id)}
                        aria-label={`Delete entry from ${entry.contributor}`}
                      >
                        <PixelTrashIcon size={15} />
                      </button>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="pixel-card empty-state">
                  <h2 className="empty-state-title">No saving entries yet</h2>
                  <p className="empty-state-copy">
                    Log monthly deposits or vendor withdrawals to track your wedding fund.
                  </p>
                </div>
              )}
            </section>
          </>
        )}
      </div>

      {/* Add / Edit Expense Modal */}
      <Modal
        open={expenseModalOpen}
        title={editingId ? 'Edit expense' : 'Log wedding expense'}
        subtitle="Paid and Deposit items count toward your used budget."
        onClose={() => setExpenseModalOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setExpenseModalOpen(false)}
            >
              Cancel
            </button>
            <button type="button" className="btn-primary" onClick={handleSaveExpense}>
              {editingId ? 'Save changes' : 'Add expense'}
            </button>
          </>
        }
      >
        <label className="field">
          <span className="field-label">Description *</span>
          <input
            className="field-input"
            type="text"
            maxLength={80}
            placeholder="e.g. Photographer deposit"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setFormError(null);
            }}
          />
        </label>

        <div className="field-grid two-col">
          <div className="field">
            <span className="field-label">Amount *</span>
            <CurrencyInput
              ariaLabel="Expense amount"
              currency={profile.currency}
              value={amount}
              onChange={(val) => {
                setAmount(val);
                setFormError(null);
              }}
              placeholder="0"
            />
          </div>
          <div className="field">
            <span className="field-label">Remaining Due (Optional)</span>
            <CurrencyInput
              ariaLabel="Remaining payment amount"
              currency={profile.currency}
              value={remainingAmount}
              onChange={setRemainingAmount}
              placeholder="0"
            />
          </div>
        </div>

        <div className="field-grid two-col">
          <label className="field">
            <span className="field-label">Section</span>
            <select
              className="field-select"
              value={section}
              onChange={(e) => setSection(e.target.value as BudgetSection)}
            >
              {SECTIONS.map((sec) => (
                <option key={sec} value={sec}>
                  {sectionLabels[sec]}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">Status</span>
            <select
              className="field-select"
              value={status}
              onChange={(e) => setStatus(e.target.value as ExpenseStatus)}
            >
              <option value="deposit">Deposit (Used)</option>
              <option value="paid">Paid (Used)</option>
              <option value="planned">Planned (Estimate)</option>
            </select>
          </label>
        </div>

        <div className="field-grid two-col">
          <label className="field">
            <span className="field-label">Category</span>
            <select
              className="field-select"
              value={category}
              onChange={(e) => setCategory(e.target.value as VendorCategory)}
            >
              {Object.entries(VENDOR_CATEGORY_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">Date</span>
            <input
              className="field-input"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
        </div>

        <div className="field-grid two-col">
          <label className="field">
            <span className="field-label">Vendor (Optional)</span>
            <input
              className="field-input"
              type="text"
              maxLength={70}
              placeholder="e.g. Bingkai Mutiara Studio"
              value={vendorName}
              onChange={(e) => setVendorName(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="field-label">Buy / Reference Link</span>
            <input
              className="field-input"
              type="url"
              maxLength={240}
              placeholder="https://..."
              value={link}
              onChange={(e) => setLink(e.target.value)}
            />
          </label>
        </div>

        {formError && (
          <p className="field-error" role="alert">
            {formError}
          </p>
        )}
      </Modal>

      {/* Edit Total Budget Cap Modal */}
      <Modal
        open={budgetModalOpen}
        title="Edit budget cap"
        subtitle="Update your total target spending limit."
        onClose={() => setBudgetModalOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setBudgetModalOpen(false)}
            >
              Cancel
            </button>
            <button type="button" className="btn-primary" onClick={handleSaveTotalBudget}>
              Save cap
            </button>
          </>
        }
      >
        <div className="field">
          <span className="field-label">Total Budget</span>
          <CurrencyInput
            ariaLabel="Total wedding budget"
            currency={profile.currency}
            value={totalBudgetDraft}
            onChange={setTotalBudgetDraft}
            placeholder="150.000.000"
            autoFocus
          />
        </div>
      </Modal>

      {/* Log Saving Deposit / Withdrawal Modal */}
      <Modal
        open={savingModalOpen}
        title="Log saving entry"
        subtitle="Record a deposit from Groom, Bride, or family."
        onClose={() => setSavingModalOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setSavingModalOpen(false)}
            >
              Cancel
            </button>
            <button type="button" className="btn-primary" onClick={handleSaveSavingEntry}>
              Save entry
            </button>
          </>
        }
      >
        <div className="field-grid two-col">
          <label className="field">
            <span className="field-label">Type</span>
            <select
              className="field-select"
              value={savingKind}
              onChange={(e) => setSavingKind(e.target.value as 'deposit' | 'withdraw')}
            >
              <option value="deposit">Saving deposit (+)</option>
              <option value="withdraw">Withdraw (-)</option>
            </select>
          </label>
          <label className="field">
            <span className="field-label">Contributor</span>
            <input
              className="field-input"
              type="text"
              maxLength={40}
              placeholder="e.g. Groom, Bride"
              value={savingContributor}
              onChange={(e) => setSavingContributor(e.target.value)}
            />
          </label>
        </div>

        <div className="field-grid two-col">
          <div className="field">
            <span className="field-label">Amount *</span>
            <CurrencyInput
              ariaLabel="Saving amount"
              currency={profile.currency}
              value={savingAmount}
              onChange={(val) => {
                setSavingAmount(val);
                setSavingError(null);
              }}
              placeholder="0"
            />
          </div>
          <label className="field">
            <span className="field-label">Date</span>
            <input
              className="field-input"
              type="date"
              value={savingDate}
              onChange={(e) => setSavingDate(e.target.value)}
            />
          </label>
        </div>

        <label className="field">
          <span className="field-label">Notes</span>
          <input
            className="field-input"
            type="text"
            maxLength={160}
            placeholder="e.g. Monthly transfer"
            value={savingNotes}
            onChange={(e) => setSavingNotes(e.target.value)}
          />
        </label>

        {savingError && (
          <p className="field-error" role="alert">
            {savingError}
          </p>
        )}
      </Modal>

      {/* Edit Saving Target Modal */}
      <Modal
        open={savingTargetModalOpen}
        title="Saving goal"
        subtitle="Set your saving target and starting balance."
        onClose={() => setSavingTargetModalOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setSavingTargetModalOpen(false)}
            >
              Cancel
            </button>
            <button type="button" className="btn-primary" onClick={handleSaveSavingTarget}>
              Save goal
            </button>
          </>
        }
      >
        <div className="field">
          <span className="field-label">Wedding Saving Target</span>
          <CurrencyInput
            ariaLabel="Saving target"
            currency={profile.currency}
            value={targetDraft}
            onChange={setTargetDraft}
          />
        </div>
        <div className="field">
          <span className="field-label">Starting Balance</span>
          <CurrencyInput
            ariaLabel="Starting balance"
            currency={profile.currency}
            value={startingDraft}
            onChange={setStartingDraft}
          />
        </div>
      </Modal>

      {/* Add Fund Contributor Modal */}
      <Modal
        open={contribModalOpen}
        title="Add fund contributor"
        subtitle="e.g. Saving, Parents, Family support."
        onClose={() => setContribModalOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setContribModalOpen(false)}
            >
              Cancel
            </button>
            <button type="button" className="btn-primary" onClick={handleSaveContributor}>
              Add
            </button>
          </>
        }
      >
        <label className="field">
          <span className="field-label">Contributor Name *</span>
          <input
            className="field-input"
            type="text"
            maxLength={48}
            placeholder="e.g. Parents"
            value={contribName}
            onChange={(e) => setContribName(e.target.value)}
          />
        </label>
        <div className="field">
          <span className="field-label">Committed Amount *</span>
          <CurrencyInput
            ariaLabel="Committed fund amount"
            currency={profile.currency}
            value={contribAmount}
            onChange={setContribAmount}
          />
        </div>
      </Modal>
    </>
  );
}
