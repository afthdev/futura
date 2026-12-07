import { useState } from 'react';
import { VENDOR_CATEGORY_LABELS } from '../data/presets';
import type {
  BudgetExpense,
  ExpenseStatus,
  VendorCategory,
  WeddingPlanState,
} from '../types/wedding';
import {
  computeBudgetSummary,
  createId,
  formatCurrency,
  formatShortDate,
  getTodayIso,
} from '../utils/formatters';
import { isValidIsoDate, sanitizeAmount, sanitizeText } from '../utils/validation';
import { Modal } from './Modal';
import { PixelPlusIcon, PixelTrashIcon } from './PixelIcons';

interface BudgetViewProps {
  plan: WeddingPlanState;
  onUpdateExpenses: (next: BudgetExpense[]) => void;
  onUpdateTotalBudget: (nextTotal: number) => void;
  onNotify: (message: string) => void;
}

const STATUS_LABELS: Record<ExpenseStatus, string> = {
  paid: 'Paid',
  deposit: 'Deposit',
  planned: 'Planned',
};

export function BudgetView({
  plan,
  onUpdateExpenses,
  onUpdateTotalBudget,
  onNotify,
}: BudgetViewProps) {
  const { expenses, profile } = plan;
  const summary = computeBudgetSummary(plan);
  const [filter, setFilter] = useState<'all' | ExpenseStatus>('all');

  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<VendorCategory>('venue');
  const [status, setStatus] = useState<ExpenseStatus>('deposit');
  const [date, setDate] = useState(getTodayIso());
  const [vendorName, setVendorName] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [totalBudgetDraft, setTotalBudgetDraft] = useState(String(profile.totalBudget));

  const filledSegments = Math.min(16, Math.round((summary.percentUsed / 100) * 16));

  const visibleExpenses = expenses
    .filter((item) => (filter === 'all' ? true : item.status === filter))
    .sort((a, b) => b.date.localeCompare(a.date));

  function openAddModal() {
    setEditingId(null);
    setTitle('');
    setAmount('');
    setCategory('venue');
    setStatus('deposit');
    setDate(getTodayIso());
    setVendorName('');
    setFormError(null);
    setExpenseModalOpen(true);
  }

  function openEditModal(exp: BudgetExpense) {
    setEditingId(exp.id);
    setTitle(exp.title);
    setAmount(String(exp.amount));
    setCategory(exp.category);
    setStatus(exp.status);
    setDate(exp.date);
    setVendorName(exp.vendorName ?? '');
    setFormError(null);
    setExpenseModalOpen(true);
  }

  function handleSaveExpense() {
    const cleanTitle = sanitizeText(title, 80);
    const cleanAmount = sanitizeAmount(amount);
    if (!cleanTitle) {
      setFormError('Please enter an expense description.');
      return;
    }
    if (cleanAmount <= 0) {
      setFormError('Please enter an amount greater than 0.');
      return;
    }
    if (!isValidIsoDate(date)) {
      setFormError('Please enter a valid date.');
      return;
    }
    const cleanVendor = sanitizeText(vendorName, 70);

    if (editingId) {
      onUpdateExpenses(
        expenses.map((item) =>
          item.id === editingId
            ? {
                ...item,
                title: cleanTitle,
                amount: cleanAmount,
                category,
                status,
                date,
                vendorName: cleanVendor || undefined,
              }
            : item
        )
      );
      onNotify('Expense updated');
    } else {
      onUpdateExpenses([
        {
          id: createId('exp'),
          title: cleanTitle,
          amount: cleanAmount,
          category,
          status,
          date,
          vendorName: cleanVendor || undefined,
        },
        ...expenses,
      ]);
      onNotify('Expense logged');
    }
    setExpenseModalOpen(false);
  }

  function handleDeleteExpense(id: string) {
    onUpdateExpenses(expenses.filter((e) => e.id !== id));
    onNotify('Expense deleted');
  }

  function handleSaveTotalBudget() {
    const parsed = sanitizeAmount(totalBudgetDraft);
    if (parsed <= 0) return;
    onUpdateTotalBudget(parsed);
    setBudgetModalOpen(false);
    onNotify('Total budget updated');
  }

  return (
    <>
      <header className="subpage-header">
        <div>
          <div className="subpage-kicker">FUTURA · FINANCES</div>
          <h1 className="subpage-title">Budget</h1>
        </div>
        <button type="button" className="btn-primary" onClick={openAddModal}>
          <PixelPlusIcon size={14} />
          Add expense
        </button>
      </header>

      <div className="page-content">
        <div className="pixel-card budget-hero-card">
          <div className="section-header">
            <div>
              <div className="budget-metric-label">Used so far</div>
              <div className="stat-value" style={{ fontSize: '1.45rem', marginTop: 2 }}>
                {formatCurrency(summary.usedAmount, profile.currency)}
              </div>
              <div className="stat-footnote">
                of {formatCurrency(summary.totalBudget, profile.currency)} total budget
              </div>
            </div>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setTotalBudgetDraft(String(profile.totalBudget));
                setBudgetModalOpen(true);
              }}
            >
              Adjust cap
            </button>
          </div>

          <div
            className="pixel-progress-track"
            role="progressbar"
            aria-valuenow={summary.percentUsed}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Budget utilization"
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
              <div className="budget-metric-label">Remaining</div>
              <div
                className="budget-metric-value"
                style={{ color: summary.isOverBudget ? 'var(--danger)' : undefined }}
              >
                {formatCurrency(summary.remainingAmount, profile.currency)}
              </div>
            </div>
            <div className="budget-metric">
              <div className="budget-metric-label">Planned</div>
              <div className="budget-metric-value">
                {formatCurrency(summary.plannedAmount, profile.currency)}
              </div>
            </div>
            <div className="budget-metric">
              <div className="budget-metric-label">Utilization</div>
              <div className="budget-metric-value">{summary.percentUsed}%</div>
            </div>
          </div>
        </div>

        <div className="filter-strip" role="tablist" aria-label="Filter expenses">
          {(
            [
              { id: 'all', label: `All (${expenses.length})` },
              { id: 'paid', label: 'Paid' },
              { id: 'deposit', label: 'Deposit' },
              { id: 'planned', label: 'Planned' },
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

        {visibleExpenses.length > 0 ? (
          <div className="field-grid">
            {visibleExpenses.map((exp) => (
              <article key={exp.id} className="item-card">
                <div
                  className="item-main"
                  onClick={() => openEditModal(exp)}
                  style={{ cursor: 'pointer' }}
                >
                  <div className="section-header">
                    <span className="item-title">{exp.title}</span>
                    <span className="stat-value" style={{ fontSize: '0.96rem' }}>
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
                      {STATUS_LABELS[exp.status]}
                    </span>
                    <span className="badge badge-neutral">
                      {VENDOR_CATEGORY_LABELS[exp.category]}
                    </span>
                    <span className="field-hint">{formatShortDate(exp.date)}</span>
                    {exp.vendorName && <span className="field-hint">· {exp.vendorName}</span>}
                  </div>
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
            <h2 className="empty-state-title">No expenses recorded</h2>
            <p className="empty-state-copy">
              Log deposits, final vendor payments, or upcoming estimates to track your wedding
              spend cleanly.
            </p>
            <button type="button" className="btn-secondary" onClick={openAddModal}>
              <PixelPlusIcon size={14} />
              Log first expense
            </button>
          </div>
        )}
      </div>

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
          <label className="field">
            <span className="field-label">Amount ({profile.currency}) *</span>
            <input
              className="field-input"
              type="number"
              min={1}
              step="any"
              inputMode="decimal"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                setFormError(null);
              }}
            />
          </label>
          <label className="field">
            <span className="field-label">Status</span>
            <select
              className="field-select"
              value={status}
              onChange={(e) => setStatus(e.target.value as ExpenseStatus)}
            >
              <option value="deposit">Deposit (Counts as used)</option>
              <option value="paid">Paid (Counts as used)</option>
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

        {formError && (
          <p className="field-error" role="alert">
            {formError}
          </p>
        )}
      </Modal>

      <Modal
        open={budgetModalOpen}
        title="Adjust total budget"
        subtitle="Update your target spending cap at any time."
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
              Update budget
            </button>
          </>
        }
      >
        <label className="field">
          <span className="field-label">Target Total Budget ({profile.currency})</span>
          <input
            className="field-input"
            type="number"
            min={1}
            step="any"
            inputMode="decimal"
            value={totalBudgetDraft}
            onChange={(e) => setTotalBudgetDraft(e.target.value)}
          />
        </label>
      </Modal>
    </>
  );
}
