import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CATERING_MENU_OPTIONS,
  COMPARE_CATEGORY_TABS,
  VENDOR_CATEGORY_LABELS,
  WO_SERVICE_OPTIONS,
} from '../data/presets';
import { useI18n } from '../i18n/I18nContext';
import { VENDOR_CAT_I18N, VENDOR_STATUS_I18N } from '../i18n/translations';
import type {
  CurrencyCode,
  VendorCategory,
  VendorDirectoryEntry,
  VendorItem,
  VendorStatus,
} from '../types/wedding';
import { createId, formatCurrency, maskContact } from '../utils/formatters';
import { sanitizeHttpUrl, sanitizeMultilineText, sanitizeText } from '../utils/validation';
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

interface VendorsViewProps {
  vendors: VendorItem[];
  directory: VendorDirectoryEntry[];
  currency: CurrencyCode;
  requestedSubTab?: string;
  onSubTabChange?: (subTab: VendorsSubTab) => void;
  onChange: (next: VendorItem[]) => void;
  onChangeDirectory: (next: VendorDirectoryEntry[]) => void;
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
  directory,
  currency,
  requestedSubTab,
  onSubTabChange,
  onChange,
  onChangeDirectory,
  onNotify,
  onOpenMenu,
}: VendorsViewProps) {
  const { lang, L } = useI18n();
  const vendorCatLabels = VENDOR_CAT_I18N[lang];
  const vendorStatusLabels = VENDOR_STATUS_I18N[lang];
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
  const [compareSource, setCompareSource] = useState<'vendors' | 'directory'>('vendors');
  const [compareCat, setCompareCat] = useState<VendorCategory>('venue');
  const [compareDirCat, setCompareDirCat] = useState<'all' | VendorCategory>('all');
  const [selectedCompareDirIds, setSelectedCompareDirIds] = useState<string[]>([]);

  // User's own custom directory filters & modal state
  const [dirRegion, setDirRegion] = useState('All');
  const [dirCategory, setDirCategory] = useState<'all' | VendorCategory>('all');
  const [dirSearch, setDirSearch] = useState('');
  const [dirPage, setDirPage] = useState(1);
  const [expandedRefIds, setExpandedRefIds] = useState<Record<string, boolean>>({});
  const [expandedVendorIds, setExpandedVendorIds] = useState<Record<string, boolean>>({});
  const refListTopRef = useRef<HTMLDivElement | null>(null);

  const [dirModalOpen, setDirModalOpen] = useState(false);
  const [editingDirId, setEditingDirId] = useState<string | null>(null);
  const [dirName, setDirName] = useState('');
  const [dirCatInput, setDirCatInput] = useState<VendorCategory>('venue');
  const [dirRegionInput, setDirRegionInput] = useState('');
  const [dirContact, setDirContact] = useState('');
  const [dirInstagram, setDirInstagram] = useState('');
  const [dirWebsite, setDirWebsite] = useState('');
  const [dirAddress, setDirAddress] = useState('');
  const [dirServices, setDirServices] = useState('');
  const [dirFormError, setDirFormError] = useState<string | null>(null);

  function toggleRefExpanded(id: string) {
    setExpandedRefIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function toggleVendorExpanded(id: string) {
    setExpandedVendorIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function openAddDirectoryModal() {
    setEditingDirId(null);
    setDirName('');
    setDirCatInput(dirCategory !== 'all' ? dirCategory : 'venue');
    setDirRegionInput(dirRegion !== 'All' ? dirRegion : '');
    setDirContact('');
    setDirInstagram('');
    setDirWebsite('');
    setDirAddress('');
    setDirServices('');
    setDirFormError(null);
    setDirModalOpen(true);
  }

  function openEditDirectoryModal(entry: VendorDirectoryEntry) {
    setEditingDirId(entry.id);
    setDirName(entry.name);
    setDirCatInput(entry.category);
    setDirRegionInput(entry.region);
    setDirContact(entry.contact ?? '');
    setDirInstagram(entry.instagram ?? '');
    setDirWebsite(entry.website ?? '');
    setDirAddress(entry.address ?? '');
    setDirServices(entry.services ?? '');
    setDirFormError(null);
    setDirModalOpen(true);
  }

  function handleSaveDirectoryEntry() {
    const cleanName = sanitizeText(dirName, 70);
    if (!cleanName) {
      setDirFormError('Please enter a vendor name.');
      return;
    }
    const cleanRegion = sanitizeText(dirRegionInput, 48) || 'General';
    const nextEntry: VendorDirectoryEntry = {
      id: editingDirId ?? createId('dir'),
      name: cleanName,
      category: dirCatInput,
      region: cleanRegion,
      services: sanitizeMultilineText(dirServices, 1500) || undefined,
      contact: sanitizeText(dirContact, 80) || undefined,
      instagram: sanitizeText(dirInstagram, 80) || undefined,
      website: sanitizeHttpUrl(dirWebsite) || undefined,
      address: sanitizeText(dirAddress, 160) || undefined,
    };

    if (editingDirId) {
      onChangeDirectory(directory.map((d) => (d.id === editingDirId ? nextEntry : d)));
      onNotify('Directory entry updated');
    } else {
      onChangeDirectory([nextEntry, ...directory]);
      onNotify('Added to your vendor directory');
    }
    setDirModalOpen(false);
  }

  function handleDeleteDirectoryEntry(id: string) {
    onChangeDirectory(directory.filter((d) => d.id !== id));
    onNotify('Removed from directory');
  }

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

  const directoryForCompareCat = useMemo(
    () =>
      compareDirCat === 'all'
        ? directory
        : directory.filter((entry) => entry.category === compareDirCat),
    [directory, compareDirCat]
  );

  const activeCompareDirIds = useMemo(() => {
    const validIds = new Set(directoryForCompareCat.map((entry) => entry.id));
    return selectedCompareDirIds.filter((id) => validIds.has(id));
  }, [directoryForCompareCat, selectedCompareDirIds]);

  const compareDirectoryEntries = useMemo(() => {
    if (activeCompareDirIds.length === 0) return directoryForCompareCat;
    const picked = new Set(activeCompareDirIds);
    return directoryForCompareCat.filter((entry) => picked.has(entry.id));
  }, [directoryForCompareCat, activeCompareDirIds]);

  function toggleCompareDirId(id: string) {
    setSelectedCompareDirIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  const dirRegions = useMemo(
    () => ['All', ...Array.from(new Set(directory.map((r) => r.region)))],
    [directory]
  );

  const filteredDir = useMemo(() => {
    const q = dirSearch.trim().toLowerCase();
    return directory
      .filter((r) => (dirRegion === 'All' ? true : r.region === dirRegion))
      .filter((r) => (dirCategory === 'all' ? true : r.category === dirCategory))
      .filter(
        (r) =>
          !q ||
          r.name.toLowerCase().includes(q) ||
          (r.services ?? '').toLowerCase().includes(q) ||
          (r.address ?? '').toLowerCase().includes(q) ||
          r.region.toLowerCase().includes(q)
      );
  }, [directory, dirRegion, dirCategory, dirSearch]);

  useEffect(() => {
    setDirPage(1);
  }, [dirRegion, dirCategory, dirSearch]);

  const totalDirPages = Math.max(1, Math.ceil(filteredDir.length / REF_PAGE_SIZE));
  const safeDirPage = Math.min(dirPage, totalDirPages);
  const dirStartIdx = (safeDirPage - 1) * REF_PAGE_SIZE;
  const dirEndIdx = Math.min(dirStartIdx + REF_PAGE_SIZE, filteredDir.length);
  const pagedDir = useMemo(
    () => filteredDir.slice(dirStartIdx, dirEndIdx),
    [filteredDir, dirStartIdx, dirEndIdx]
  );
  const paginationItems = useMemo(
    () => buildPaginationItems(safeDirPage, totalDirPages),
    [safeDirPage, totalDirPages]
  );

  function goToDirPage(nextPage: number) {
    const clamped = Math.max(1, Math.min(totalDirPages, nextPage));
    if (clamped === safeDirPage) return;
    setDirPage(clamped);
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
      prosNotes: sanitizeMultilineText(prosNotes, 1500) || undefined,
      notes: sanitizeMultilineText(notes, 1500) || undefined,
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

  function handleShortlistReference(ref: VendorDirectoryEntry) {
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
      contact: sanitizeText(ref.contact ?? '', 80) || undefined,
      website: sanitizeHttpUrl(ref.website) || undefined,
      instagram: sanitizeText(ref.instagram ?? '', 80) || undefined,
      notes: sanitizeMultilineText([ref.region, ref.services].filter(Boolean).join('\n'), 1500) || undefined,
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
        kicker={L('FUTURA · DIRECTORY & OPTIONS', 'FUTURA · DIREKTORI & OPSI')}
        title={L('Vendors', 'Vendor')}
        onOpenMenu={onOpenMenu}
        action={
          subTab === 'directory' || (subTab === 'compare' && compareSource === 'directory') ? (
            <button type="button" className="btn-primary" onClick={openAddDirectoryModal}>
              <PixelPlusIcon size={14} />
              {L('Add directory', 'Tambah direktori')}
            </button>
          ) : (
            <button
              type="button"
              className="btn-primary"
              onClick={() => openAddModal(subTab === 'compare' ? compareCat : 'photography')}
            >
              <PixelPlusIcon size={14} />
              {L('Add vendor', 'Tambah vendor')}
            </button>
          )
        }
      />

      <div className="page-content">
        <div className="segmented-tabs" role="tablist" aria-label={L('Vendor tools', 'Menu vendor')}>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'list'}
            className={`segmented-tab ${subTab === 'list' ? 'active' : ''}`}
            onClick={() => selectSubTab('list')}
          >
            {L('My vendors', 'Vendor saya')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'compare'}
            className={`segmented-tab ${subTab === 'compare' ? 'active' : ''}`}
            onClick={() => selectSubTab('compare')}
          >
            {L('Compare', 'Bandingkan')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'directory'}
            className={`segmented-tab ${subTab === 'directory' ? 'active' : ''}`}
            onClick={() => selectSubTab('directory')}
          >
            {L('Directory', 'Direktori')} ({directory.length})
          </button>
        </div>

        {subTab === 'list' && (
          <>
            <div className="filter-toolbar">
              <div className="filter-strip" role="tablist" aria-label={L('Filter vendors by status', 'Filter vendor berdasarkan status')}>
                {(
                  [
                    { id: 'all', label: `${L('All', 'Semua')} (${vendors.length})` },
                    { id: 'awaiting', label: `${vendorStatusLabels.awaiting} (${awaitingCount})` },
                    { id: 'shortlisted', label: vendorStatusLabels.shortlisted },
                    { id: 'booked', label: vendorStatusLabels.booked },
                    { id: 'paid', label: vendorStatusLabels.paid },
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
                aria-label={L('Filter vendors by category', 'Filter vendor berdasarkan kategori')}
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'all' | VendorCategory)}
              >
                <option value="all">{L('All categories', 'Semua kategori')}</option>
                {(Object.keys(VENDOR_CATEGORY_LABELS) as VendorCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {vendorCatLabels[cat]} ({vendors.filter((v) => v.category === cat).length})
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
                            {vendorCatLabels[vendor.category]}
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
                <h2 className="empty-state-title">{L('No vendors yet', 'Belum ada vendor')}</h2>
                <p className="empty-state-copy">
                  {L(
                    'Add vendors manually or shortlist from your personal Vendor Directory.',
                    'Tambahkan vendor secara manual atau pilih dari Direktori Vendor pribadi kalian.'
                  )}
                </p>
                <button type="button" className="btn-secondary" onClick={() => openAddModal()}>
                  <PixelPlusIcon size={14} />
                  {L('Add first vendor', 'Tambah vendor pertama')}
                </button>
              </div>
            )}
          </>
        )}

        {subTab === 'compare' && (
          <>
            <div className="compare-source-bar">
              <div
                className="segmented-tabs"
                role="tablist"
                aria-label={L('Compare source', 'Sumber perbandingan')}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={compareSource === 'vendors'}
                  className={`segmented-tab ${compareSource === 'vendors' ? 'active' : ''}`}
                  onClick={() => setCompareSource('vendors')}
                >
                  {L('My Vendors', 'Vendor Saya')} ({vendors.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={compareSource === 'directory'}
                  className={`segmented-tab ${compareSource === 'directory' ? 'active' : ''}`}
                  onClick={() => setCompareSource('directory')}
                >
                  {L('From Directory', 'Dari Direktori')} ({directory.length})
                </button>
              </div>
            </div>

            {compareSource === 'vendors' ? (
              <>
                <div className="filter-strip" role="tablist" aria-label={L('Comparison category', 'Kategori perbandingan')}>
                  {COMPARE_CATEGORY_TABS.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={compareCat === tab.id}
                      className={`filter-pill ${compareCat === tab.id ? 'active' : ''}`}
                      onClick={() => setCompareCat(tab.id)}
                    >
                      {vendorCatLabels[tab.id]}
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
                          <span className="badge badge-neutral">
                            {L('Option', 'Opsi')} {idx + 1}
                          </span>
                          <button
                            type="button"
                            className={`filter-pill ${v.selected ? 'active' : ''}`}
                            onClick={() => handleToggleSelected(v.id)}
                          >
                            {v.selected ? 'OK ✓' : L('Mark OK?', 'Tandai OK?')}
                          </button>
                        </div>
                        <h2 className="empty-state-title" style={{ textAlign: 'left', margin: 0 }}>
                          {v.name}
                        </h2>
                        <div className="stat-value">
                          {v.quoteAmount > 0 ? formatCurrency(v.quoteAmount, currency) : L('Quote TBD', 'Harga TBD')}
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
                        {v.prosNotes && (
                          <p className="field-hint multiline-notes" style={{ margin: 0 }}>
                            {v.prosNotes}
                          </p>
                        )}
                        {v.notes && (
                          <p className="field-hint multiline-notes" style={{ margin: 0 }}>
                            {v.notes}
                          </p>
                        )}
                        {v.website && (
                          <a
                            href={v.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="section-link"
                            style={{ padding: 0, alignSelf: 'flex-start' }}
                          >
                            {L('Visit website', 'Kunjungi website')}
                          </a>
                        )}
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => openEditModal(v)}
                        >
                          {L('Edit option', 'Ubah opsi')}
                        </button>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="pixel-card empty-state">
                    <h2 className="empty-state-title">
                      {lang === 'id'
                        ? `Belum ada opsi ${vendorCatLabels[compareCat]}`
                        : `No ${vendorCatLabels[compareCat]} options yet`}
                    </h2>
                    <p className="empty-state-copy">
                      {L(
                        'Add options to compare pricing, capacity, inclusions, and pros side-by-side—or compare vendors directly from your Directory.',
                        'Tambahkan opsi untuk membandingkan harga, kapasitas, paket, dan catatan secara berdampingan—atau bandingkan langsung dari Direktori.'
                      )}
                    </p>
                    <div className="compare-card-actions" style={{ justifyContent: 'center' }}>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => openAddModal(compareCat)}
                      >
                        <PixelPlusIcon size={14} />
                        {lang === 'id'
                          ? `Tambah opsi ${vendorCatLabels[compareCat]}`
                          : `Add ${vendorCatLabels[compareCat]} option`}
                      </button>
                      {directory.length > 0 && (
                        <button
                          type="button"
                          className="btn-primary"
                          onClick={() => {
                            setCompareSource('directory');
                            setCompareDirCat(
                              directory.some((d) => d.category === compareCat) ? compareCat : 'all'
                            );
                          }}
                        >
                          {L('Compare from Directory', 'Bandingkan dari Direktori')} ({directory.length})
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <>
                <div
                  className="filter-strip"
                  role="tablist"
                  aria-label={L('Directory comparison category', 'Kategori perbandingan direktori')}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={compareDirCat === 'all'}
                    className={`filter-pill ${compareDirCat === 'all' ? 'active' : ''}`}
                    onClick={() => setCompareDirCat('all')}
                  >
                    {L('All', 'Semua')} ({directory.length})
                  </button>
                  {(Object.keys(VENDOR_CATEGORY_LABELS) as VendorCategory[]).map((cat) => {
                    const count = directory.filter((d) => d.category === cat).length;
                    if (count === 0 && !COMPARE_CATEGORY_TABS.some((t) => t.id === cat)) return null;
                    return (
                      <button
                        key={cat}
                        type="button"
                        role="tab"
                        aria-selected={compareDirCat === cat}
                        className={`filter-pill ${compareDirCat === cat ? 'active' : ''}`}
                        onClick={() => setCompareDirCat(cat)}
                      >
                        {vendorCatLabels[cat]} ({count})
                      </button>
                    );
                  })}
                </div>

                {directoryForCompareCat.length > 0 ? (
                  <>
                    <div className="pixel-card compare-picker-card">
                      <div className="section-header">
                        <span className="field-label">
                          {activeCompareDirIds.length > 0
                            ? lang === 'id'
                              ? `Membandingkan ${activeCompareDirIds.length} vendor direktori dipilih`
                              : `Comparing ${activeCompareDirIds.length} selected directory vendors`
                            : L(
                                'Pick directory vendors to compare (or view all below)',
                                'Pilih vendor direktori untuk dibandingkan (atau lihat semua di bawah)'
                              )}
                        </span>
                        {activeCompareDirIds.length > 0 && (
                          <button
                            type="button"
                            className="section-link"
                            onClick={() => setSelectedCompareDirIds([])}
                          >
                            {L('Show all', 'Tampilkan semua')}
                          </button>
                        )}
                      </div>
                      <div className="filter-strip" role="group" aria-label={L('Select directory vendors to compare', 'Pilih vendor direktori untuk dibandingkan')}>
                        {directoryForCompareCat.map((entry) => {
                          const isPicked = activeCompareDirIds.includes(entry.id);
                          return (
                            <button
                              key={entry.id}
                              type="button"
                              aria-pressed={isPicked}
                              className={`filter-pill ${isPicked ? 'active' : ''}`}
                              onClick={() => toggleCompareDirId(entry.id)}
                            >
                              {isPicked ? '✓ ' : '+ '}
                              {entry.name}
                              {entry.region ? ` · ${entry.region}` : ''}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="compare-grid">
                      {compareDirectoryEntries.map((entry, idx) => {
                        const alreadyShortlisted = vendors.some(
                          (v) => v.name.toLowerCase() === entry.name.toLowerCase()
                        );
                        const safeWebsite = sanitizeHttpUrl(entry.website);
                        return (
                          <article
                            key={entry.id}
                            className={`pixel-card compare-card ${alreadyShortlisted ? 'is-selected' : ''}`}
                          >
                            <div className="section-header">
                              <span className="badge badge-neutral">
                                {L('Directory', 'Direktori')} #{idx + 1}
                              </span>
                              <span className={`badge cat-badge cat-${entry.category}`}>
                                {vendorCatLabels[entry.category]}
                              </span>
                            </div>

                            <h2 className="empty-state-title" style={{ textAlign: 'left', margin: 0 }}>
                              {entry.name}
                            </h2>

                            <div className="item-meta">
                              <span className="badge badge-plum">{entry.region}</span>
                              {entry.instagram && <span className="field-hint">{entry.instagram}</span>}
                              {entry.contact && <span className="field-hint">{entry.contact}</span>}
                            </div>

                            {entry.services && (
                              <p className="field-hint multiline-notes" style={{ margin: 0 }}>
                                {entry.services}
                              </p>
                            )}

                            {entry.address && (
                              <p className="field-hint" style={{ margin: 0 }}>
                                <PixelPinIcon size={12} /> {entry.address}
                              </p>
                            )}

                            {safeWebsite && (
                              <a
                                href={safeWebsite}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="section-link"
                                style={{ padding: 0, alignSelf: 'flex-start' }}
                              >
                                {L('Visit website', 'Kunjungi website')}
                              </a>
                            )}

                            <div className="compare-card-actions">
                              <button
                                type="button"
                                className={alreadyShortlisted ? 'btn-secondary' : 'btn-primary'}
                                disabled={alreadyShortlisted}
                                onClick={() => handleShortlistReference(entry)}
                              >
                                {alreadyShortlisted
                                  ? L('Shortlisted ✓', 'Sudah kandidat ✓')
                                  : L('+ Shortlist', '+ Jadikan kandidat')}
                              </button>
                              <button
                                type="button"
                                className="btn-secondary"
                                onClick={() => openEditDirectoryModal(entry)}
                              >
                                {L('Edit', 'Ubah')}
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <div className="pixel-card empty-state">
                    <h2 className="empty-state-title">
                      {directory.length === 0
                        ? L('No directory vendors yet', 'Belum ada vendor di direktori')
                        : L('No directory vendors in this category', 'Belum ada vendor direktori di kategori ini')}
                    </h2>
                    <p className="empty-state-copy">
                      {L(
                        'Add candidate vendors to your Directory first so you can compare their services, regions, and contacts side-by-side.',
                        'Tambahkan kandidat vendor ke Direktori terlebih dahulu agar kalian bisa membandingkan layanan, kota, dan kontaknya.'
                      )}
                    </p>
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={openAddDirectoryModal}
                    >
                      <PixelPlusIcon size={14} />
                      {L('Add directory vendor', 'Tambah vendor direktori')}
                    </button>
                  </div>
                )}
              </>
            )}
          </>
        )}

        {subTab === 'directory' && (
          <>
            <div ref={refListTopRef} className="pixel-card budget-hero-card">
              <div className="field-grid two-col">
                <label className="field">
                  <span className="field-label">Region / City</span>
                  <select
                    className="field-select"
                    value={dirRegion}
                    onChange={(e) => setDirRegion(e.target.value)}
                  >
                    {dirRegions.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span className="field-label">Category</span>
                  <select
                    className="field-select"
                    value={dirCategory}
                    onChange={(e) => setDirCategory(e.target.value as 'all' | VendorCategory)}
                  >
                    <option value="all">All categories</option>
                    {(Object.keys(VENDOR_CATEGORY_LABELS) as VendorCategory[]).map((k) => (
                      <option key={k} value={k}>
                        {VENDOR_CATEGORY_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="field">
                <span className="field-label">Search Your Directory</span>
                <input
                  className="field-input"
                  type="search"
                  placeholder="Search saved vendor name, city, or service..."
                  value={dirSearch}
                  onChange={(e) => setDirSearch(e.target.value)}
                />
              </label>
              <div className="directory-summary-bar">
                <div className="field-hint">
                  {filteredDir.length > 0
                    ? `Showing ${dirStartIdx + 1}–${dirEndIdx} of ${filteredDir.length} saved directory vendors`
                    : directory.length === 0
                      ? 'Your personal vendor directory is empty'
                      : 'No saved directory vendors match your filters'}
                </div>
                {totalDirPages > 1 && (
                  <div className="pagination-compact">
                    <button
                      type="button"
                      className="icon-btn pagination-mini-btn"
                      onClick={() => goToDirPage(safeDirPage - 1)}
                      disabled={safeDirPage <= 1}
                      aria-label="Previous directory page"
                    >
                      <PixelChevronLeft size={12} />
                    </button>
                    <span className="pagination-page-indicator">
                      {safeDirPage} / {totalDirPages}
                    </span>
                    <button
                      type="button"
                      className="icon-btn pagination-mini-btn"
                      onClick={() => goToDirPage(safeDirPage + 1)}
                      disabled={safeDirPage >= totalDirPages}
                      aria-label="Next directory page"
                    >
                      <PixelChevronRight size={12} />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {directory.length === 0 ? (
              <div className="pixel-card empty-state">
                <h2 className="empty-state-title">
                  {L('Build your own vendor directory', 'Buat direktori vendor pribadi kalian')}
                </h2>
                <p className="empty-state-copy">
                  {L(
                    'Save vendor contacts, Instagram handles, cities, and package notes you discover while researching—then shortlist your favorites with one tap.',
                    'Simpan kontak vendor, akun Instagram, kota, dan catatan paket hasil riset kalian—lalu jadikan kandidat dengan satu ketukan.'
                  )}
                </p>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={openAddDirectoryModal}
                >
                  <PixelPlusIcon size={14} />
                  {L('Add first directory vendor', 'Tambah vendor direktori pertama')}
                </button>
              </div>
            ) : filteredDir.length === 0 ? (
              <div className="pixel-card empty-state">
                <h2 className="empty-state-title">No matching directory entries</h2>
                <p className="empty-state-copy">
                  Try clearing your region, category, or search filter.
                </p>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setDirRegion('All');
                    setDirCategory('all');
                    setDirSearch('');
                  }}
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <>
                <div className="field-grid">
                  {pagedDir.map((entry) => {
                    const isExpanded = Boolean(expandedRefIds[entry.id]);
                    const rawServices = entry.services?.trim() ?? '';
                    const hasLongServices = rawServices.length > 160;
                    const hasAddress = Boolean(entry.address && entry.address.trim());
                    const safeWebsite = sanitizeHttpUrl(entry.website);
                    const canExpand = hasLongServices || hasAddress;

                    return (
                      <article
                        key={entry.id}
                        className={`item-card vendor-directory-card ${isExpanded ? 'is-expanded' : ''}`}
                      >
                        <div className="item-main">
                          <div className="item-title-row">
                            <span
                              className="item-title"
                              role="button"
                              tabIndex={0}
                              style={{ cursor: 'pointer' }}
                              onClick={() => openEditDirectoryModal(entry)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  openEditDirectoryModal(entry);
                                }
                              }}
                            >
                              {entry.name}
                            </span>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                              <button
                                type="button"
                                className="btn-secondary"
                                style={{ minHeight: 34, padding: '5px 10px' }}
                                onClick={() => handleShortlistReference(entry)}
                              >
                                + Shortlist
                              </button>
                              <button
                                type="button"
                                className="icon-btn danger"
                                onClick={() => handleDeleteDirectoryEntry(entry.id)}
                                aria-label={`Remove ${entry.name} from directory`}
                              >
                                <PixelTrashIcon size={14} />
                              </button>
                            </div>
                          </div>
                          <div className="item-meta">
                            <span className={`badge cat-badge cat-${entry.category}`}>
                              {VENDOR_CATEGORY_LABELS[entry.category]}
                            </span>
                            <span className="badge badge-neutral">{entry.region}</span>
                            {entry.instagram && <span className="field-hint">{entry.instagram}</span>}
                            {entry.contact && <span className="field-hint">{entry.contact}</span>}
                          </div>
                          {rawServices && (
                            <div className="field-hint vendor-services-copy">
                              {isExpanded || !hasLongServices
                                ? rawServices
                                : `${rawServices.slice(0, 160)}...`}
                            </div>
                          )}
                          {isExpanded && hasAddress && (
                            <div className="vendor-expanded-details">
                              <div className="vendor-address-line">
                                <PixelPinIcon size={13} />
                                <span>{entry.address!.replace(/\s*\n\s*/g, ', ')}</span>
                              </div>
                            </div>
                          )}
                          <div className="vendor-actions-row">
                            <button
                              type="button"
                              className="section-link"
                              style={{ padding: '4px 6px' }}
                              onClick={() => openEditDirectoryModal(entry)}
                            >
                              Edit
                            </button>
                            {canExpand && (
                              <button
                                type="button"
                                className="section-link"
                                style={{ padding: '4px 6px' }}
                                aria-expanded={isExpanded}
                                onClick={() => toggleRefExpanded(entry.id)}
                              >
                                {isExpanded ? 'Show less' : 'Show more'}
                              </button>
                            )}
                            {safeWebsite && (
                              <a
                                href={safeWebsite}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="section-link"
                                style={{ padding: '4px 6px' }}
                              >
                                Website
                              </a>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {totalDirPages > 1 && (
                  <nav className="pagination-bar" aria-label="Vendor directory pages">
                    <button
                      type="button"
                      className="btn-secondary pagination-nav-btn"
                      onClick={() => goToDirPage(safeDirPage - 1)}
                      disabled={safeDirPage <= 1}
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
                            className={`filter-pill pagination-page-btn ${item === safeDirPage ? 'active' : ''}`}
                            aria-current={item === safeDirPage ? 'page' : undefined}
                            aria-label={`Page ${item}`}
                            onClick={() => goToDirPage(item)}
                          >
                            {item}
                          </button>
                        )
                      )}
                    </div>

                    <button
                      type="button"
                      className="btn-secondary pagination-nav-btn"
                      onClick={() => goToDirPage(safeDirPage + 1)}
                      disabled={safeDirPage >= totalDirPages}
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
            rows={3}
            maxLength={1500}
            placeholder="Strengths, availability, or follow-up date..."
            value={prosNotes}
            onChange={(e) => setProsNotes(e.target.value)}
          />
        </label>

        <label className="field">
          <span className="field-label">Notes</span>
          <textarea
            className="field-textarea"
            rows={3}
            maxLength={1500}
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

      <Modal
        open={dirModalOpen}
        title={editingDirId ? 'Edit directory vendor' : 'Add to vendor directory'}
        subtitle="Save vendors you want to remember or shortlist later."
        onClose={() => setDirModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setDirModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="btn-primary" onClick={handleSaveDirectoryEntry}>
              {editingDirId ? 'Save entry' : 'Add to directory'}
            </button>
          </>
        }
      >
        <label className="field">
          <span className="field-label">Vendor Name *</span>
          <input
            className="field-input"
            type="text"
            maxLength={70}
            placeholder="e.g. Senja Floral Studio"
            value={dirName}
            onChange={(e) => {
              setDirName(e.target.value);
              setDirFormError(null);
            }}
          />
        </label>

        <div className="field-grid two-col">
          <label className="field">
            <span className="field-label">Category</span>
            <select
              className="field-select"
              value={dirCatInput}
              onChange={(e) => setDirCatInput(e.target.value as VendorCategory)}
            >
              {Object.entries(VENDOR_CATEGORY_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">Region / City</span>
            <input
              className="field-input"
              type="text"
              maxLength={48}
              placeholder="e.g. Jakarta, Bandung, Bali"
              value={dirRegionInput}
              onChange={(e) => setDirRegionInput(e.target.value)}
            />
          </label>
        </div>

        <div className="field-grid two-col">
          <label className="field">
            <span className="field-label">Phone / WhatsApp</span>
            <input
              className="field-input"
              type="text"
              maxLength={80}
              placeholder="+62 812..."
              value={dirContact}
              onChange={(e) => setDirContact(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="field-label">Instagram / Social</span>
            <input
              className="field-input"
              type="text"
              maxLength={80}
              placeholder="@vendorhandle"
              value={dirInstagram}
              onChange={(e) => setDirInstagram(e.target.value)}
            />
          </label>
        </div>

        <label className="field">
          <span className="field-label">Website (Optional)</span>
          <input
            className="field-input"
            type="url"
            maxLength={240}
            placeholder="https://..."
            value={dirWebsite}
            onChange={(e) => setDirWebsite(e.target.value)}
          />
        </label>

        <label className="field">
          <span className="field-label">Address (Optional)</span>
          <input
            className="field-input"
            type="text"
            maxLength={160}
            placeholder="Street or venue area..."
            value={dirAddress}
            onChange={(e) => setDirAddress(e.target.value)}
          />
        </label>

        <label className="field">
          <span className="field-label">Services / Package Notes</span>
          <textarea
            className="field-textarea"
            rows={3}
            maxLength={1500}
            placeholder="Packages, starting prices, or standout notes..."
            value={dirServices}
            onChange={(e) => setDirServices(e.target.value)}
          />
        </label>

        {dirFormError && (
          <p className="field-error" role="alert">
            {dirFormError}
          </p>
        )}
      </Modal>
    </>
  );
}
