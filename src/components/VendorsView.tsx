import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CATERING_MENU_OPTIONS,
  COMPARE_CATEGORY_TABS,
  VENDOR_CATEGORY_LABELS,
  WO_SERVICE_OPTIONS,
} from '../data/presets';
import type {
  CurrencyCode,
  VendorCategory,
  VendorItem,
  VendorStatus,
} from '../types/wedding';
import { createId, formatCurrency, maskContact } from '../utils/formatters';
import { sanitizeHttpUrl, sanitizeText } from '../utils/validation';
import { CurrencyInput } from './CurrencyInput';
import { Modal } from './Modal';
import {
  PixelCheckSolidIcon,
  PixelChevronLeft,
  PixelChevronRight,
  PixelPinIcon,
  PixelPlusIcon,
  PixelTrashIcon,
  PixelVendorIcon,
} from './PixelIcons';
import { SubpageHeader } from './SubpageHeader';

export type VendorsSubTab = 'list' | 'compare' | 'directory';

interface VendorReferenceEntry {
  id: string;
  region: string;
  typeLabel: string;
  category: VendorCategory;
  name: string;
  services: string;
  website: string;
  contact: string;
  address: string;
  social: string;
}

interface VendorsViewProps {
  vendors: VendorItem[];
  currency: CurrencyCode;
  requestedSubTab?: string;
  onSubTabChange?: (subTab: VendorsSubTab) => void;
  onChange: (next: VendorItem[]) => void;
  onNotify: (message: string) => void;
  onOpenMenu: () => void;
}

const REF_PAGE_SIZE = 40;

function buildPaginationItems(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 5) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const items: Array<number | 'ellipsis'> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) items.push('ellipsis');
  for (let p = start; p <= end; p++) {
    items.push(p);
  }
  if (end < total - 1) items.push('ellipsis');
  items.push(total);
  return items;
}

export function VendorsView({
  vendors,
  currency,
  requestedSubTab,
  onSubTabChange,
  onChange,
  onNotify,
  onOpenMenu,
}: VendorsViewProps) {
  const [subTab, setSubTab] = useState<VendorsSubTab>(() =>
    requestedSubTab === 'compare' || requestedSubTab === 'directory' ? requestedSubTab : 'list'
  );
  useEffect(() => {
    if (requestedSubTab === 'list' || requestedSubTab === 'compare' || requestedSubTab === 'directory') {
      setSubTab(requestedSubTab);
    }
  }, [requestedSubTab]);

  function selectSubTab(next: VendorsSubTab) {
    setSubTab(next);
    onSubTabChange?.(next);
  }

  const [filter, setFilter] = useState<'all' | VendorStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | VendorCategory>('all');
  const [compareCat, setCompareCat] = useState<VendorCategory>('venue');

  // Lazy-loaded 600+ reference directory
  const [refVendors, setRefVendors] = useState<VendorReferenceEntry[]>([]);
  const [refLoading, setRefLoading] = useState(false);
  const [refRegion, setRefRegion] = useState('All');
  const [refType, setRefType] = useState('All');
  const [refSearch, setRefSearch] = useState('');
  const [refPage, setRefPage] = useState(1);
  const [expandedRefIds, setExpandedRefIds] = useState<Record<string, boolean>>({});
  const [expandedVendorIds, setExpandedVendorIds] = useState<Record<string, boolean>>({});
  const refListTopRef = useRef<HTMLDivElement | null>(null);

  function toggleRefExpanded(id: string) {
    setExpandedRefIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function toggleVendorExpanded(id: string) {
    setExpandedVendorIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  useEffect(() => {
    if (subTab !== 'directory' || refVendors.length > 0) return;
    let cancelled = false;
    setRefLoading(true);
    import('../data/vendorReference.json')
      .then((mod) => {
        if (!cancelled) {
          setRefVendors((mod.default ?? []) as VendorReferenceEntry[]);
          setRefLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setRefLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [subTab, refVendors.length]);

  // Add/Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<VendorCategory>('photography');
  const [status, setStatus] = useState<VendorStatus>('awaiting');
  const [quoteAmount, setQuoteAmount] = useState(0);
  const [paidAmount, setPaidAmount] = useState(0);
  const [contact, setContact] = useState('');
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [instagram, setInstagram] = useState('');
  const [capacityPax, setCapacityPax] = useState('');
  const [selectedOk, setSelectedOk] = useState(false);
  const [inclusions, setInclusions] = useState<string[]>([]);
  const [prosNotes, setProsNotes] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const awaitingCount = vendors.filter((v) => v.status === 'awaiting').length;
  const visibleVendors = vendors
    .filter((v) => (filter === 'all' ? true : v.status === filter))
    .filter((v) => (categoryFilter === 'all' ? true : v.category === categoryFilter));
  const compareVendors = vendors.filter((v) => v.category === compareCat);

  const refRegions = useMemo(
    () => ['All', ...Array.from(new Set(refVendors.map((r) => r.region)))],
    [refVendors]
  );
  const refTypes = useMemo(
    () => ['All', ...Array.from(new Set(refVendors.map((r) => r.typeLabel)))],
    [refVendors]
  );

  const filteredRef = useMemo(() => {
    const q = refSearch.trim().toLowerCase();
    return refVendors
      .filter((r) => (refRegion === 'All' ? true : r.region === refRegion))
      .filter((r) => (refType === 'All' ? true : r.typeLabel === refType))
      .filter(
        (r) =>
          !q ||
          r.name.toLowerCase().includes(q) ||
          r.services.toLowerCase().includes(q) ||
          r.address.toLowerCase().includes(q)
      );
  }, [refVendors, refRegion, refType, refSearch]);

  useEffect(() => {
    setRefPage(1);
  }, [refRegion, refType, refSearch]);

  const totalRefPages = Math.max(1, Math.ceil(filteredRef.length / REF_PAGE_SIZE));
  const safeRefPage = Math.min(refPage, totalRefPages);
  const refStartIdx = (safeRefPage - 1) * REF_PAGE_SIZE;
  const refEndIdx = Math.min(refStartIdx + REF_PAGE_SIZE, filteredRef.length);
  const pagedRef = useMemo(
    () => filteredRef.slice(refStartIdx, refEndIdx),
    [filteredRef, refStartIdx, refEndIdx]
  );
  const paginationItems = useMemo(
    () => buildPaginationItems(safeRefPage, totalRefPages),
    [safeRefPage, totalRefPages]
  );

  function goToRefPage(nextPage: number) {
    const clamped = Math.max(1, Math.min(totalRefPages, nextPage));
    if (clamped === safeRefPage) return;
    setRefPage(clamped);
    if (refListTopRef.current && typeof refListTopRef.current.scrollIntoView === 'function') {
      refListTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function openAddModal(presetCategory: VendorCategory = 'photography') {
    setEditingId(null);
    setName('');
    setCategory(presetCategory);
    setStatus('awaiting');
    setQuoteAmount(0);
    setPaidAmount(0);
    setContact('');
    setEmail('');
    setWebsite('');
    setInstagram('');
    setCapacityPax('');
    setSelectedOk(false);
    setInclusions([]);
    setProsNotes('');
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
    setEmail(vendor.email ?? '');
    setWebsite(vendor.website ?? '');
    setInstagram(vendor.instagram ?? '');
    setCapacityPax(vendor.capacityPax ? String(vendor.capacityPax) : '');
    setSelectedOk(Boolean(vendor.selected));
    setInclusions(vendor.inclusions ?? []);
    setProsNotes(vendor.prosNotes ?? '');
    setNotes(vendor.notes ?? '');
    setFormError(null);
    setModalOpen(true);
  }

  function toggleInclusion(label: string) {
    setInclusions((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  }

  function handleSave() {
    const cleanName = sanitizeText(name, 70);
    if (!cleanName) {
      setFormError('Please enter a vendor or studio name.');
      return;
    }
    const safeWeb = sanitizeHttpUrl(website);
    if (website.trim() && !safeWeb) {
      setFormError('Website must start with https:// or http://');
      return;
    }

    const parsedPax = Number(capacityPax.replace(/\D/g, ''));
    const record: Omit<VendorItem, 'id'> = {
      name: cleanName,
      category,
      status,
      quoteAmount: Math.max(0, quoteAmount),
      paidAmount: Math.max(0, paidAmount),
      contact: sanitizeText(contact, 80) || undefined,
      email: sanitizeText(email, 80) || undefined,
      website: safeWeb || undefined,
      instagram: sanitizeText(instagram, 80) || undefined,
      capacityPax: Number.isFinite(parsedPax) && parsedPax > 0 ? Math.min(parsedPax, 50_000) : undefined,
      selected: selectedOk,
      inclusions: inclusions.length > 0 ? inclusions : undefined,
      prosNotes: sanitizeText(prosNotes, 220) || undefined,
      notes: sanitizeText(notes, 220) || undefined,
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

  function handleToggleSelected(id: string) {
    onChange(
      vendors.map((v) =>
        v.id === id ? { ...v, selected: !v.selected, updatedAt: new Date().toISOString() } : v
      )
    );
  }

  function handleShortlistReference(ref: VendorReferenceEntry) {
    const already = vendors.some((v) => v.name.toLowerCase() === ref.name.toLowerCase());
    if (already) {
      onNotify(`${ref.name} is already in My Vendors`);
      return;
    }
    const newVendor: VendorItem = {
      id: createId('vendor'),
      name: sanitizeText(ref.name, 70),
      category: ref.category,
      status: 'shortlisted',
      quoteAmount: 0,
      paidAmount: 0,
      contact: sanitizeText(ref.contact, 80) || undefined,
      website: sanitizeHttpUrl(ref.website) || undefined,
      instagram: sanitizeText(ref.social, 80) || undefined,
      notes: sanitizeText(`${ref.region} · ${ref.services}`, 220) || undefined,
      updatedAt: new Date().toISOString(),
    };
    onChange([newVendor, ...vendors]);
    onNotify(`Shortlisted ${ref.name}`);
  }

  function handleDelete(id: string) {
    onChange(vendors.filter((v) => v.id !== id));
    onNotify('Vendor removed');
  }

  const inclusionPresetList =
    category === 'planner'
      ? WO_SERVICE_OPTIONS
      : category === 'catering'
        ? CATERING_MENU_OPTIONS
        : [];

  return (
    <>
      <SubpageHeader
        kicker="FUTURA · DIRECTORY & OPTIONS"
        title="Vendors"
        onOpenMenu={onOpenMenu}
        action={
          <button
            type="button"
            className="btn-primary"
            onClick={() => openAddModal(subTab === 'compare' ? compareCat : 'photography')}
          >
            <PixelPlusIcon size={14} />
            Add vendor
          </button>
        }
      />

      <div className="page-content">
        <div className="segmented-tabs" role="tablist" aria-label="Vendor tools">
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'list'}
            className={`segmented-tab ${subTab === 'list' ? 'active' : ''}`}
            onClick={() => selectSubTab('list')}
          >
            My vendors
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'compare'}
            className={`segmented-tab ${subTab === 'compare' ? 'active' : ''}`}
            onClick={() => selectSubTab('compare')}
          >
            Compare
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'directory'}
            className={`segmented-tab ${subTab === 'directory' ? 'active' : ''}`}
            onClick={() => selectSubTab('directory')}
          >
            Directory (600+)
          </button>
        </div>

        {subTab === 'list' && (
          <>
            <div className="filter-toolbar">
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

              <select
                className="filter-select"
                aria-label="Filter vendors by category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'all' | VendorCategory)}
              >
                <option value="all">All categories</option>
                {(Object.keys(VENDOR_CATEGORY_LABELS) as VendorCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {VENDOR_CATEGORY_LABELS[cat]} (
                    {vendors.filter((v) => v.category === cat).length})
                  </option>
                ))}
              </select>
            </div>

            {visibleVendors.length > 0 ? (
              <div className="field-grid">
                {visibleVendors.map((vendor) => {
                  const isExpanded = Boolean(expandedVendorIds[vendor.id]);
                  const hasExtraDetails = Boolean(
                    (vendor.notes && vendor.notes.length > 100) ||
                      vendor.prosNotes ||
                      (vendor.inclusions && vendor.inclusions.length > 0) ||
                      vendor.website ||
                      vendor.instagram ||
                      vendor.email
                  );
                  return (
                    <article key={vendor.id} className="item-card">
                      <span
                        className={`row-icon-box ${
                          vendor.status === 'awaiting'
                            ? 'is-warn'
                            : vendor.status === 'paid' || vendor.selected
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
                          <span className={`badge cat-badge cat-${vendor.category}`}>
                            {VENDOR_CATEGORY_LABELS[vendor.category]}
                          </span>
                          {vendor.selected && <span className="badge badge-sage">OK · Selected</span>}
                          {vendor.capacityPax && (
                            <span className="badge badge-neutral">{vendor.capacityPax} pax</span>
                          )}
                          {vendor.paidAmount > 0 && (
                            <span className="field-hint">
                              Paid {formatCurrency(vendor.paidAmount, currency)}
                            </span>
                          )}
                          {vendor.contact && (
                            // TODO(security): Vendor business phone numbers are displayed unmasked per user request; personal guest/booking numbers remain masked by default.
                            <span className="field-hint">{vendor.contact}</span>
                          )}
                        </div>

                        {vendor.notes && (
                          <div className="field-hint" style={{ whiteSpace: 'pre-line' }}>
                            {isExpanded || vendor.notes.length <= 100
                              ? vendor.notes
                              : `${vendor.notes.slice(0, 100)}...`}
                          </div>
                        )}

                        {isExpanded && hasExtraDetails && (
                          <div className="vendor-expanded-details">
                            {vendor.inclusions && vendor.inclusions.length > 0 && (
                              <div className="filter-strip">
                                {vendor.inclusions.map((inc) => (
                                  <span key={inc} className="badge badge-sage">
                                    {inc}
                                  </span>
                                ))}
                              </div>
                            )}
                            {vendor.prosNotes && (
                              <div className="field-hint" style={{ whiteSpace: 'pre-line' }}>
                                <strong>Pros / Cons:</strong> {vendor.prosNotes}
                              </div>
                            )}
                            <div className="item-meta">
                              {vendor.instagram && (
                                <span className="field-hint">{vendor.instagram}</span>
                              )}
                              {vendor.email && (
                                <span className="field-hint">{maskContact(vendor.email)}</span>
                              )}
                              {vendor.website && (
                                <a
                                  href={vendor.website}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="section-link"
                                  style={{ padding: 0 }}
                                >
                                  Website
                                </a>
                              )}
                            </div>
                          </div>
                        )}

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
                          {hasExtraDetails && (
                            <button
                              type="button"
                              className="section-link"
                              aria-expanded={isExpanded}
                              onClick={() => toggleVendorExpanded(vendor.id)}
                            >
                              {isExpanded ? 'Show less' : 'Show more'}
                            </button>
                          )}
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
                  );
                })}
              </div>
            ) : (
              <div className="pixel-card empty-state">
                <h2 className="empty-state-title">No vendors yet</h2>
                <p className="empty-state-copy">
                  Add vendors manually or shortlist from the 600+ Reference Directory.
                </p>
                <button type="button" className="btn-secondary" onClick={() => openAddModal()}>
                  <PixelPlusIcon size={14} />
                  Add first vendor
                </button>
              </div>
            )}
          </>
        )}

        {subTab === 'compare' && (
          <>
            <div className="filter-strip" role="tablist" aria-label="Comparison category">
              {COMPARE_CATEGORY_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={compareCat === tab.id}
                  className={`filter-pill ${compareCat === tab.id ? 'active' : ''}`}
                  onClick={() => setCompareCat(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {compareVendors.length > 0 ? (
              <div className="compare-grid">
                {compareVendors.map((v, idx) => (
                  <article
                    key={v.id}
                    className={`pixel-card compare-card ${v.selected ? 'is-selected' : ''}`}
                  >
                    <div className="section-header">
                      <span className="badge badge-neutral">Option {idx + 1}</span>
                      <button
                        type="button"
                        className={`filter-pill ${v.selected ? 'active' : ''}`}
                        onClick={() => handleToggleSelected(v.id)}
                      >
                        {v.selected ? 'OK ✓' : 'Mark OK?'}
                      </button>
                    </div>
                    <h2 className="empty-state-title" style={{ textAlign: 'left', margin: 0 }}>
                      {v.name}
                    </h2>
                    <div className="stat-value">
                      {v.quoteAmount > 0 ? formatCurrency(v.quoteAmount, currency) : 'Quote TBD'}
                    </div>
                    <div className="item-meta">
                      {v.capacityPax && <span className="badge badge-plum">{v.capacityPax} pax</span>}
                      {v.instagram && <span className="field-hint">{v.instagram}</span>}
                      {v.contact && <span className="field-hint">{v.contact}</span>}
                    </div>
                    {v.inclusions && v.inclusions.length > 0 && (
                      <div className="filter-strip">
                        {v.inclusions.map((inc) => (
                          <span key={inc} className="badge badge-sage">
                            {inc}
                          </span>
                        ))}
                      </div>
                    )}
                    {v.prosNotes && <p className="field-hint" style={{ margin: 0 }}>{v.prosNotes}</p>}
                    {v.website && (
                      <a
                        href={v.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="section-link"
                        style={{ padding: 0, alignSelf: 'flex-start' }}
                      >
                        Visit website
                      </a>
                    )}
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => openEditModal(v)}
                    >
                      Edit option
                    </button>
                  </article>
                ))}
              </div>
            ) : (
              <div className="pixel-card empty-state">
                <h2 className="empty-state-title">No {VENDOR_CATEGORY_LABELS[compareCat]} options yet</h2>
                <p className="empty-state-copy">
                  Add up to 5 options to compare pricing, capacity, inclusions, and pros side-by-side.
                </p>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => openAddModal(compareCat)}
                >
                  <PixelPlusIcon size={14} />
                  Add {VENDOR_CATEGORY_LABELS[compareCat]} option
                </button>
              </div>
            )}
          </>
        )}

        {subTab === 'directory' && (
          <>
            <div ref={refListTopRef} className="pixel-card budget-hero-card">
              <div className="field-grid two-col">
                <label className="field">
                  <span className="field-label">Region (Wilayah)</span>
                  <select
                    className="field-select"
                    value={refRegion}
                    onChange={(e) => setRefRegion(e.target.value)}
                  >
                    {refRegions.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span className="field-label">Vendor Type</span>
                  <select
                    className="field-select"
                    value={refType}
                    onChange={(e) => setRefType(e.target.value)}
                  >
                    {refTypes.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="field">
                <span className="field-label">Search Reference Vendors</span>
                <input
                  className="field-input"
                  type="search"
                  placeholder="Search name, package, or city..."
                  value={refSearch}
                  onChange={(e) => setRefSearch(e.target.value)}
                />
              </label>
              <div className="directory-summary-bar">
                <div className="field-hint">
                  {refLoading
                    ? 'Loading vendor directory...'
                    : filteredRef.length > 0
                      ? `Showing ${refStartIdx + 1}–${refEndIdx} of ${filteredRef.length} reference vendors`
                      : 'No reference vendors match your filters'}
                </div>
                {!refLoading && totalRefPages > 1 && (
                  <div className="pagination-compact">
                    <button
                      type="button"
                      className="icon-btn pagination-mini-btn"
                      onClick={() => goToRefPage(safeRefPage - 1)}
                      disabled={safeRefPage <= 1}
                      aria-label="Previous directory page"
                    >
                      <PixelChevronLeft size={12} />
                    </button>
                    <span className="pagination-page-indicator">
                      {safeRefPage} / {totalRefPages}
                    </span>
                    <button
                      type="button"
                      className="icon-btn pagination-mini-btn"
                      onClick={() => goToRefPage(safeRefPage + 1)}
                      disabled={safeRefPage >= totalRefPages}
                      aria-label="Next directory page"
                    >
                      <PixelChevronRight size={12} />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {refLoading ? (
              <div className="field-grid">
                <div className="pixel-card empty-state" role="status" aria-live="polite">
                  <span className="loading-badge">
                    <span className="loading-badge-dots" aria-hidden="true">
                      <span />
                      <span />
                      <span />
                    </span>
                    <span>Loading 600+ reference vendors...</span>
                  </span>
                </div>
                {[0, 1, 2].map((skeleton) => (
                  <div key={skeleton} className="item-card skeleton-card" aria-hidden="true">
                    <div className="item-main">
                      <div className="skeleton-line skeleton-title" />
                      <div className="skeleton-line skeleton-meta" />
                      <div className="skeleton-line skeleton-copy" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredRef.length === 0 ? (
              <div className="pixel-card empty-state">
                <h2 className="empty-state-title">No matching vendors</h2>
                <p className="empty-state-copy">
                  Try widening your region, vendor type, or search query.
                </p>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setRefRegion('All');
                    setRefType('All');
                    setRefSearch('');
                  }}
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <>
                <div className="field-grid">
                  {pagedRef.map((ref) => {
                    const isExpanded = Boolean(expandedRefIds[ref.id]);
                    const rawServices = ref.services?.trim() ?? '';
                    const hasLongServices = rawServices.length > 180;
                    const isSourceExcerpt =
                      rawServices.length >= 418 && !/[.!?)]$/.test(rawServices);
                    const hasAddress = Boolean(ref.address && ref.address.trim());
                    const safeRefWebsite = sanitizeHttpUrl(ref.website);
                    const canExpand = hasLongServices || hasAddress;

                    return (
                      <article
                        key={ref.id}
                        className={`item-card vendor-directory-card ${isExpanded ? 'is-expanded' : ''}`}
                      >
                        <div className="item-main">
                          <div className="item-title-row">
                            <span className="item-title">{ref.name}</span>
                            <button
                              type="button"
                              className="btn-secondary"
                              style={{ minHeight: 34, padding: '5px 10px' }}
                              onClick={() => handleShortlistReference(ref)}
                            >
                              + Shortlist
                            </button>
                          </div>
                          <div className="item-meta">
                            <span className="badge badge-plum">{ref.typeLabel}</span>
                            <span className="badge badge-neutral">{ref.region}</span>
                            {ref.social && <span className="field-hint">{ref.social}</span>}
                            {ref.contact && <span className="field-hint">{ref.contact}</span>}
                          </div>
                          {rawServices && (
                            <div className="field-hint vendor-services-copy">
                              {isExpanded || !hasLongServices
                                ? isExpanded && isSourceExcerpt
                                  ? `${rawServices}…`
                                  : rawServices
                                : `${rawServices.slice(0, 180)}...`}
                            </div>
                          )}
                          {isExpanded && (hasAddress || isSourceExcerpt) && (
                            <div className="vendor-expanded-details">
                              {hasAddress && (
                                <div className="vendor-address-line">
                                  <PixelPinIcon size={13} />
                                  <span>{ref.address.replace(/\s*\n\s*/g, ', ')}</span>
                                </div>
                              )}
                              {isSourceExcerpt && (
                                <div className="field-hint">
                                  Directory excerpt — check vendor social or website for the full brochure.
                                </div>
                              )}
                            </div>
                          )}
                          {(canExpand || safeRefWebsite) && (
                            <div className="vendor-actions-row">
                              {canExpand && (
                                <button
                                  type="button"
                                  className="section-link"
                                  style={{ padding: '4px 6px' }}
                                  aria-expanded={isExpanded}
                                  onClick={() => toggleRefExpanded(ref.id)}
                                >
                                  {isExpanded ? 'Show less' : 'Show more'}
                                </button>
                              )}
                              {safeRefWebsite && (
                                <a
                                  href={safeRefWebsite}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="section-link"
                                  style={{ padding: '4px 6px' }}
                                >
                                  Website
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>

                {totalRefPages > 1 && (
                  <nav className="pagination-bar" aria-label="Vendor directory pages">
                    <button
                      type="button"
                      className="btn-secondary pagination-nav-btn"
                      onClick={() => goToRefPage(safeRefPage - 1)}
                      disabled={safeRefPage <= 1}
                    >
                      <PixelChevronLeft size={12} />
                      Prev
                    </button>

                    <div className="pagination-pages">
                      {paginationItems.map((item, idx) =>
                        item === 'ellipsis' ? (
                          <span key={`ellipsis-${idx}`} className="pagination-ellipsis" aria-hidden="true">
                            …
                          </span>
                        ) : (
                          <button
                            key={item}
                            type="button"
                            className={`filter-pill pagination-page-btn ${item === safeRefPage ? 'active' : ''}`}
                            aria-current={item === safeRefPage ? 'page' : undefined}
                            aria-label={`Page ${item}`}
                            onClick={() => goToRefPage(item)}
                          >
                            {item}
                          </button>
                        )
                      )}
                    </div>

                    <button
                      type="button"
                      className="btn-secondary pagination-nav-btn"
                      onClick={() => goToRefPage(safeRefPage + 1)}
                      disabled={safeRefPage >= totalRefPages}
                    >
                      Next
                      <PixelChevronRight size={12} />
                    </button>
                  </nav>
                )}
              </>
            )}
          </>
        )}
      </div>

      <Modal
        open={modalOpen}
        title={editingId ? 'Edit vendor' : 'Add wedding vendor'}
        subtitle="Track quotes, deposits, comparisons, and contact info."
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

        <div className="field-grid two-col">
          <label className="field">
            <span className="field-label">Contact (Phone or Email)</span>
            <input
              className="field-input"
              type="text"
              maxLength={80}
              placeholder="e.g. +62 812-3456-7890"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="field-label">Capacity / Pax (Optional)</span>
            <input
              className="field-input"
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="e.g. 500"
              value={capacityPax}
              onChange={(e) => setCapacityPax(e.target.value)}
            />
          </label>
        </div>

        <div className="field-grid two-col">
          <label className="field">
            <span className="field-label">Website (Optional)</span>
            <input
              className="field-input"
              type="url"
              maxLength={240}
              placeholder="https://..."
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="field-label">Instagram / Social</span>
            <input
              className="field-input"
              type="text"
              maxLength={80}
              placeholder="@studio"
              value={instagram}
              onChange={(e) => setInstagram(e.target.value)}
            />
          </label>
        </div>

        <button
          type="button"
          className={`starter-pack-card ${selectedOk ? 'selected' : ''}`}
          onClick={() => setSelectedOk((v) => !v)}
          aria-pressed={selectedOk}
        >
          <span className={`pixel-checkbox ${selectedOk ? 'checked' : ''}`}>
            {selectedOk && <PixelCheckSolidIcon size={12} />}
          </span>
          <span className="item-main">
            <span className="item-title">Mark as Selected Option (OK?)</span>
            <span className="field-hint">Highlight as top pick in Compare Options.</span>
          </span>
        </button>

        {inclusionPresetList.length > 0 && (
          <div className="field">
            <span className="field-label">
              {category === 'planner' ? 'Included Services' : 'Menu Courses'}
            </span>
            <div className="filter-strip">
              {inclusionPresetList.map((inc) => {
                const active = inclusions.includes(inc);
                return (
                  <button
                    key={inc}
                    type="button"
                    className={`filter-pill ${active ? 'active' : ''}`}
                    onClick={() => toggleInclusion(inc)}
                  >
                    {inc}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <label className="field">
          <span className="field-label">Pros / Comparison Notes</span>
          <textarea
            className="field-textarea"
            rows={2}
            maxLength={220}
            placeholder="Strengths, availability, or follow-up date..."
            value={prosNotes}
            onChange={(e) => setProsNotes(e.target.value)}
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
