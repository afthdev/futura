import { useState } from 'react';
import { VENDOR_CATEGORY_LABELS } from '../data/presets';
import type {
  CurrencyCode,
  VendorCategory,
  VendorItem,
  VendorStatus,
} from '../types/wedding';
import { createId, formatCurrency, maskContact } from '../utils/formatters';
import { sanitizeText } from '../utils/validation';
import { CurrencyInput } from './CurrencyInput';
import { Modal } from './Modal';
import { PixelPlusIcon, PixelTrashIcon, PixelVendorIcon } from './PixelIcons';

interface VendorsViewProps {
  vendors: VendorItem[];
  currency: CurrencyCode;
  onChange: (next: VendorItem[]) => void;
  onNotify: (message: string) => void;
}

export function VendorsView({
  vendors,
  currency,
  onChange,
  onNotify,
}: VendorsViewProps) {
  const [filter, setFilter] = useState<'all' | VendorStatus>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<VendorCategory>('photography');
  const [status, setStatus] = useState<VendorStatus>('awaiting');
  const [quoteAmount, setQuoteAmount] = useState(0);
  const [paidAmount, setPaidAmount] = useState(0);
  const [contact, setContact] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const awaitingCount = vendors.filter((v) => v.status === 'awaiting').length;
  const visibleVendors = vendors.filter((v) => (filter === 'all' ? true : v.status === filter));

  function openAddModal() {
    setEditingId(null);
    setName('');
    setCategory('photography');
    setStatus('awaiting');
    setQuoteAmount(0);
    setPaidAmount(0);
    setContact('');
    setNotes('');
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(vendor: VendorItem) {
    setEditingId(vendor.id);
    setName(vendor.name);
    setCategory(vendor.category);
    setStatus(vendor.status);
    setQuoteAmount(vendor.quoteAmount);
    setPaidAmount(vendor.paidAmount);
    setContact(vendor.contact ?? '');
    setNotes(vendor.notes ?? '');
    setFormError(null);
    setModalOpen(true);
  }

  function handleSave() {
    const cleanName = sanitizeText(name, 70);
    if (!cleanName) {
      setFormError('Please enter a vendor or studio name.');
      return;
    }
    const cleanContact = sanitizeText(contact, 80);
    const cleanNotes = sanitizeText(notes, 220);

    const record: Omit<VendorItem, 'id'> = {
      name: cleanName,
      category,
      status,
      quoteAmount: Math.max(0, quoteAmount),
      paidAmount: Math.max(0, paidAmount),
      contact: cleanContact || undefined,
      notes: cleanNotes || undefined,
      updatedAt: new Date().toISOString(),
    };

    if (editingId) {
      onChange(vendors.map((v) => (v.id === editingId ? { id: editingId, ...record } : v)));
      onNotify('Vendor updated');
    } else {
      onChange([{ id: createId('vendor'), ...record }, ...vendors]);
      onNotify('Vendor added');
    }
    setModalOpen(false);
  }

  function handleStatusQuickChange(id: string, nextStatus: VendorStatus) {
    onChange(
      vendors.map((v) =>
        v.id === id ? { ...v, status: nextStatus, updatedAt: new Date().toISOString() } : v
      )
    );
  }

  function handleDelete(id: string) {
    onChange(vendors.filter((v) => v.id !== id));
    onNotify('Vendor removed');
  }

  return (
    <>
      <header className="subpage-header">
        <div>
          <div className="subpage-kicker">FUTURA · DIRECTORY</div>
          <h1 className="subpage-title">Vendors</h1>
        </div>
        <button type="button" className="btn-primary" onClick={openAddModal}>
          <PixelPlusIcon size={14} />
          Add vendor
        </button>
      </header>

      <div className="page-content">
        <div className="filter-strip" role="tablist" aria-label="Filter vendors by status">
          {(
            [
              { id: 'all', label: `All (${vendors.length})` },
              { id: 'awaiting', label: `Awaiting (${awaitingCount})` },
              { id: 'shortlisted', label: 'Shortlisted' },
              { id: 'booked', label: 'Booked' },
              { id: 'paid', label: 'Paid' },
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

        {visibleVendors.length > 0 ? (
          <div className="field-grid">
            {visibleVendors.map((vendor) => (
              <article key={vendor.id} className="item-card">
                <span
                  className={`row-icon-box ${
                    vendor.status === 'awaiting'
                      ? 'is-warn'
                      : vendor.status === 'paid'
                        ? 'is-done'
                        : ''
                  }`}
                >
                  <PixelVendorIcon size={17} />
                </span>

                <div className="item-main">
                  <div className="item-title-row">
                    <span className="item-title">{vendor.name}</span>
                    {vendor.quoteAmount > 0 && (
                      <span className="item-amount">
                        {formatCurrency(vendor.quoteAmount, currency)}
                      </span>
                    )}
                  </div>

                  <div className="item-meta">
                    <span className="badge badge-neutral">
                      {VENDOR_CATEGORY_LABELS[vendor.category]}
                    </span>
                    {vendor.paidAmount > 0 && (
                      <span className="field-hint">
                        Paid {formatCurrency(vendor.paidAmount, currency)}
                      </span>
                    )}
                    {vendor.contact && (
                      <span className="field-hint">{maskContact(vendor.contact)}</span>
                    )}
                  </div>

                  {vendor.notes && <div className="field-hint">{vendor.notes}</div>}

                  <div className="vendor-actions-row">
                    <select
                      className="field-select vendor-status-select"
                      aria-label={`Change status for ${vendor.name}`}
                      value={vendor.status}
                      onChange={(e) =>
                        handleStatusQuickChange(vendor.id, e.target.value as VendorStatus)
                      }
                    >
                      <option value="awaiting">Awaiting response</option>
                      <option value="shortlisted">Shortlisted</option>
                      <option value="booked">Booked</option>
                      <option value="paid">Paid in full</option>
                    </select>
                    <button
                      type="button"
                      className="section-link"
                      onClick={() => openEditModal(vendor)}
                    >
                      Edit
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  className="icon-btn danger"
                  onClick={() => handleDelete(vendor.id)}
                  aria-label={`Delete ${vendor.name}`}
                >
                  <PixelTrashIcon size={15} />
                </button>
              </article>
            ))}
          </div>
        ) : (
          <div className="pixel-card empty-state">
            <h2 className="empty-state-title">No vendors yet</h2>
            <p className="empty-state-copy">
              Vendors marked &ldquo;Awaiting response&rdquo; automatically show up under Home →
              Needs your attention.
            </p>
            <button type="button" className="btn-secondary" onClick={openAddModal}>
              <PixelPlusIcon size={14} />
              Add first vendor
            </button>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        title={editingId ? 'Edit vendor' : 'Add wedding vendor'}
        subtitle="Track quotes, deposits, and pending replies."
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="btn-primary" onClick={handleSave}>
              {editingId ? 'Save changes' : 'Add vendor'}
            </button>
          </>
        }
      >
        <label className="field">
          <span className="field-label">Vendor / Studio Name *</span>
          <input
            className="field-input"
            type="text"
            maxLength={70}
            placeholder="e.g. Bingkai Mutiara Studio"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setFormError(null);
            }}
          />
        </label>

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
            <span className="field-label">Status</span>
            <select
              className="field-select"
              value={status}
              onChange={(e) => setStatus(e.target.value as VendorStatus)}
            >
              <option value="awaiting">Awaiting response</option>
              <option value="shortlisted">Shortlisted</option>
              <option value="booked">Booked</option>
              <option value="paid">Paid in full</option>
            </select>
          </label>
        </div>

        <div className="field-grid two-col">
          <div className="field">
            <span className="field-label">Quote</span>
            <CurrencyInput
              ariaLabel="Vendor quote"
              currency={currency}
              value={quoteAmount}
              onChange={setQuoteAmount}
              placeholder="0"
            />
          </div>
          <div className="field">
            <span className="field-label">Paid So Far</span>
            <CurrencyInput
              ariaLabel="Amount paid so far"
              currency={currency}
              value={paidAmount}
              onChange={setPaidAmount}
              placeholder="0"
            />
          </div>
        </div>

        <label className="field">
          <span className="field-label">Contact (Phone or Email)</span>
          <input
            className="field-input"
            type="text"
            maxLength={80}
            placeholder="Masked automatically in list view"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
          />
        </label>

        <label className="field">
          <span className="field-label">Notes</span>
          <textarea
            className="field-textarea"
            rows={2}
            maxLength={220}
            placeholder="Package inclusions, follow-up date..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </label>

        {formError && (
          <p className="field-error" role="alert">
            {formError}
          </p>
        )}
      </Modal>
    </>
  );
}
