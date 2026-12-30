import { useEffect, useState } from 'react';
import { getDefaultChatConfig, GUEST_TAGS } from '../data/presets';
import { useI18n } from '../i18n/I18nContext';
import type {
  ChatTemplateConfig,
  ChatTemplateType,
  GuestItem,
  GuestRsvpStatus,
} from '../types/wedding';
import {
  buildPersonalInviteLink,
  buildWhatsAppUrl,
  createId,
  maskContact,
} from '../utils/formatters';
import { sanitizeHttpUrl, sanitizeText } from '../utils/validation';
import { Modal } from './Modal';
import { PixelCheckSolidIcon, PixelPlusIcon, PixelTrashIcon } from './PixelIcons';
import { SubpageHeader } from './SubpageHeader';

export type GuestsSubTab = 'list' | 'chat';

interface GuestsViewProps {
  guests: GuestItem[];
  chatConfig?: ChatTemplateConfig;
  requestedSubTab?: string;
  showPhoneNumbers?: boolean;
  onToggleShowPhoneNumbers?: () => void;
  onSubTabChange?: (subTab: GuestsSubTab) => void;
  onUpdateGuests: (next: GuestItem[]) => void;
  onUpdateChatConfig: (next: ChatTemplateConfig) => void;
  onNotify: (message: string) => void;
  onOpenMenu: () => void;
}

export function GuestsView({
  guests,
  chatConfig,
  requestedSubTab,
  showPhoneNumbers = false,
  onToggleShowPhoneNumbers,
  onSubTabChange,
  onUpdateGuests,
  onUpdateChatConfig,
  onNotify,
  onOpenMenu,
}: GuestsViewProps) {
  const { L } = useI18n();
  const rsvpLabels: Record<GuestRsvpStatus, string> = {
    attending: L('Attending', 'Hadir'),
    pending: L('Pending', 'Menunggu'),
    declined: L('Declined', 'Berhalangan'),
  };
  const templateLabels: Record<ChatTemplateType, string> = {
    friends: L('For Friends', 'Untuk Teman'),
    family: L('For Family', 'Untuk Keluarga'),
    others: L('For Others', 'Untuk Lainnya'),
  };
  const activeChatConfig = chatConfig ?? getDefaultChatConfig();
  const [subTab, setSubTab] = useState<GuestsSubTab>(() =>
    requestedSubTab === 'chat' ? 'chat' : 'list'
  );
  useEffect(() => {
    if (requestedSubTab === 'list' || requestedSubTab === 'chat') {
      setSubTab(requestedSubTab);
    }
  }, [requestedSubTab]);

  function selectSubTab(next: GuestsSubTab) {
    setSubTab(next);
    onSubTabChange?.(next);
  }

  const [rsvpFilter, setRsvpFilter] = useState<'all' | 'attending' | 'pending' | 'unsent'>('all');
  const [tagFilter, setTagFilter] = useState('All');

  // Guest Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [tag, setTag] = useState(GUEST_TAGS[0]);
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [rsvp, setRsvp] = useState<GuestRsvpStatus>('pending');
  const [templateType, setTemplateType] = useState<ChatTemplateType>('friends');
  const [saveTheDateSent, setSaveTheDateSent] = useState(false);
  const [inviteSent, setInviteSent] = useState(false);
  const [accommodations, setAccommodations] = useState('');
  const [giftSent, setGiftSent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Chat template draft state
  const [editingTemplateType, setEditingTemplateType] = useState<ChatTemplateType>('friends');
  const [masterUrlDraft, setMasterUrlDraft] = useState(activeChatConfig.masterInviteUrl);
  const [templateDraft, setTemplateDraft] = useState(
    activeChatConfig.templates[editingTemplateType]
  );

  useEffect(() => {
    setMasterUrlDraft(activeChatConfig.masterInviteUrl);
  }, [activeChatConfig.masterInviteUrl]);

  useEffect(() => {
    setTemplateDraft(activeChatConfig.templates[editingTemplateType]);
  }, [activeChatConfig.templates, editingTemplateType]);

  const totalCount = guests.length;
  const sentCount = guests.filter((g) => g.inviteSent).length;
  const confirmedCount = guests.filter((g) => g.rsvp === 'attending').length;

  const visibleGuests = guests.filter((g) => {
    if (tagFilter !== 'All' && g.tag !== tagFilter) return false;
    if (rsvpFilter === 'attending') return g.rsvp === 'attending';
    if (rsvpFilter === 'pending') return g.rsvp === 'pending';
    if (rsvpFilter === 'unsent') return !g.inviteSent;
    return true;
  });

  function openAddModal() {
    setEditingId(null);
    setName('');
    setInviteName('');
    setTag(GUEST_TAGS[0]);
    setPhone('');
    setAddress('');
    setRsvp('pending');
    setTemplateType('friends');
    setSaveTheDateSent(false);
    setInviteSent(false);
    setAccommodations('');
    setGiftSent(false);
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(guest: GuestItem) {
    setEditingId(guest.id);
    setName(guest.name);
    setInviteName(guest.inviteName);
    setTag(guest.tag);
    setPhone(guest.phone ?? '');
    setAddress(guest.address ?? '');
    setRsvp(guest.rsvp);
    setTemplateType(guest.templateType);
    setSaveTheDateSent(guest.saveTheDateSent);
    setInviteSent(guest.inviteSent);
    setAccommodations(guest.accommodations ?? '');
    setGiftSent(Boolean(guest.giftSent));
    setFormError(null);
    setModalOpen(true);
  }

  function handleSaveGuest() {
    const cleanName = sanitizeText(name, 70);
    if (!cleanName) {
      setFormError('Please enter guest name.');
      return;
    }
    const cleanInviteName = sanitizeText(inviteName, 80) || cleanName;
    const record: Omit<GuestItem, 'id'> = {
      name: cleanName,
      inviteName: cleanInviteName,
      tag: sanitizeText(tag, 40) || 'Other',
      phone: sanitizeText(phone, 32) || undefined,
      address: sanitizeText(address, 160) || undefined,
      rsvp,
      templateType,
      saveTheDateSent,
      inviteSent,
      accommodations: sanitizeText(accommodations, 80) || undefined,
      giftSent,
    };

    if (editingId) {
      onUpdateGuests(guests.map((g) => (g.id === editingId ? { id: editingId, ...record } : g)));
      onNotify('Guest updated');
    } else {
      onUpdateGuests([{ id: createId('guest'), ...record }, ...guests]);
      onNotify('Guest added');
    }
    setModalOpen(false);
  }

  function handleDeleteGuest(id: string) {
    onUpdateGuests(guests.filter((g) => g.id !== id));
    onNotify('Guest removed');
  }

  function handleToggleInviteSent(id: string) {
    onUpdateGuests(
      guests.map((g) => (g.id === id ? { ...g, inviteSent: !g.inviteSent } : g))
    );
  }

  function handleSaveChatSettings() {
    const safeUrl = sanitizeHttpUrl(masterUrlDraft);
    if (masterUrlDraft.trim() && !safeUrl) {
      onNotify('Master link must start with https:// or http://');
      return;
    }
    onUpdateChatConfig({
      masterInviteUrl: safeUrl,
      templates: {
        ...activeChatConfig.templates,
        [editingTemplateType]: sanitizeText(templateDraft, 500) || activeChatConfig.templates[editingTemplateType],
      },
    });
    onNotify('Chat template saved');
  }

  function renderPersonalMessage(guest: GuestItem): { message: string; inviteLink: string } {
    const inviteLink = buildPersonalInviteLink(activeChatConfig.masterInviteUrl, guest.inviteName);
    const rawTpl = activeChatConfig.templates[guest.templateType] ?? activeChatConfig.templates.friends;
    const message = rawTpl
      .replaceAll('{{Name for the Invitation}}', guest.inviteName || guest.name)
      .replaceAll('{{Invitation Link}}', inviteLink || '[Set Master Invitation Link]');
    return { message, inviteLink };
  }

  async function handleCopyMessage(text: string) {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        onNotify('Message copied');
      } else {
        onNotify('Clipboard unavailable in this browser');
      }
    } catch {
      onNotify('Could not copy message');
    }
  }

  return (
    <>
      <SubpageHeader
        kicker={L('FUTURA · GUESTS & INVITES', 'FUTURA · TAMU & UNDANGAN')}
        title={L('Guests', 'Tamu')}
        onOpenMenu={onOpenMenu}
        action={
          <button type="button" className="btn-primary" onClick={openAddModal}>
            <PixelPlusIcon size={14} />
            {L('Add guest', 'Tambah tamu')}
          </button>
        }
      />

      <div className="page-content">
        <div className="pixel-card budget-hero-card">
          <div className="budget-numbers-row" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
            <div className="budget-metric">
              <div className="budget-metric-label">{L('Total', 'Total')}</div>
              <div className="budget-metric-value">{totalCount}</div>
            </div>
            <div className="budget-metric">
              <div className="budget-metric-label">{L('Sent', 'Terkirim')}</div>
              <div className="budget-metric-value">{sentCount}</div>
            </div>
            <div className="budget-metric">
              <div className="budget-metric-label">{L('Confirmed', 'Hadir')}</div>
              <div className="budget-metric-value">{confirmedCount}</div>
            </div>
          </div>
        </div>

        <div className="segmented-tabs" role="tablist" aria-label={L('Guest tools', 'Menu tamu')}>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'list'}
            className={`segmented-tab ${subTab === 'list' ? 'active' : ''}`}
            onClick={() => selectSubTab('list')}
          >
            {L('Guest List', 'Daftar Tamu')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'chat'}
            className={`segmented-tab ${subTab === 'chat' ? 'active' : ''}`}
            onClick={() => selectSubTab('chat')}
          >
            {L('Personal Chat Generator', 'Generator Chat Undangan')}
          </button>
        </div>

        {subTab === 'list' && (
          <>
            <div className="directory-summary-bar">
              <div className="filter-strip" role="tablist" aria-label={L('Filter guests', 'Filter tamu')}>
                {(
                  [
                    { id: 'all', label: `${L('All', 'Semua')} (${totalCount})` },
                    { id: 'attending', label: `${L('Confirmed', 'Hadir')} (${confirmedCount})` },
                    { id: 'pending', label: L('Pending RSVP', 'Menunggu RSVP') },
                    { id: 'unsent', label: L('Not Sent', 'Belum Dikirim') },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={rsvpFilter === tab.id}
                    className={`filter-pill ${rsvpFilter === tab.id ? 'active' : ''}`}
                    onClick={() => setRsvpFilter(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              {onToggleShowPhoneNumbers && (
                <button
                  type="button"
                  className={`filter-pill ${showPhoneNumbers ? 'active' : ''}`}
                  aria-pressed={showPhoneNumbers}
                  onClick={onToggleShowPhoneNumbers}
                >
                  {showPhoneNumbers ? L('Hide phones', 'Sembunyikan no.') : L('Show phones', 'Tampilkan no.')}
                </button>
              )}
            </div>

            <label className="field">
              <span className="field-label">{L('Filter by Guest Tag', 'Filter Grup Tamu')}</span>
              <select
                className="field-select"
                value={tagFilter}
                onChange={(e) => setTagFilter(e.target.value)}
              >
                <option value="All">{L('All tags', 'Semua grup')}</option>
                {GUEST_TAGS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>

            {visibleGuests.length > 0 ? (
              <div className="field-grid">
                {visibleGuests.map((guest) => (
                  <article key={guest.id} className="item-card">
                    <button
                      type="button"
                      className={`pixel-checkbox ${guest.inviteSent ? 'checked' : ''}`}
                      onClick={() => handleToggleInviteSent(guest.id)}
                      aria-label={
                        guest.inviteSent
                          ? `Mark invite not sent for ${guest.name}`
                          : `Mark invite sent for ${guest.name}`
                      }
                      aria-pressed={guest.inviteSent}
                    >
                      {guest.inviteSent && <PixelCheckSolidIcon size={13} />}
                    </button>

                    <div
                      className="item-main"
                      role="button"
                      tabIndex={0}
                      onClick={() => openEditModal(guest)}
                      onKeyDown={(e) => {
                        if ((e.target as HTMLElement).closest('a, button, input, select')) return;
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          openEditModal(guest);
                        }
                      }}
                      style={{ cursor: 'pointer' }}
                    >
                      <div className="item-title-row">
                        <span className="item-title">{guest.name}</span>
                        <span
                          className={`badge ${
                            guest.rsvp === 'attending'
                              ? 'badge-sage'
                              : guest.rsvp === 'declined'
                                ? 'badge-danger'
                                : 'badge-warn'
                          }`}
                        >
                          {rsvpLabels[guest.rsvp]}
                        </span>
                      </div>
                      <div className="item-meta">
                        <span className="badge badge-neutral">{guest.tag}</span>
                        <span className="badge badge-plum">
                          {guest.inviteSent ? L('Invite Sent', 'Terkirim') : L('Not Sent', 'Belum Dikirim')}
                        </span>
                        {guest.giftSent && <span className="badge badge-sage">Gift</span>}
                        {guest.phone && (
                          <span className="field-hint">
                            {showPhoneNumbers ? guest.phone : maskContact(guest.phone)}
                          </span>
                        )}
                      </div>
                      {guest.inviteName !== guest.name && (
                        <div className="field-hint">Invite as: {guest.inviteName}</div>
                      )}
                    </div>

                    <button
                      type="button"
                      className="icon-btn danger"
                      onClick={() => handleDeleteGuest(guest.id)}
                      aria-label={`Delete ${guest.name}`}
                    >
                      <PixelTrashIcon size={15} />
                    </button>
                  </article>
                ))}
              </div>
            ) : (
              <div className="pixel-card empty-state">
                <h2 className="empty-state-title">{L('No guests yet', 'Belum ada daftar tamu')}</h2>
                <p className="empty-state-copy">
                  {L(
                    'Add guests with tags, track RSVPs, and send personalized WhatsApp invitations.',
                    'Tambahkan tamu berdasarkan grup, pantau RSVP, dan kirim undangan WhatsApp personal.'
                  )}
                </p>
                <button type="button" className="btn-secondary" onClick={openAddModal}>
                  <PixelPlusIcon size={14} />
                  {L('Add first guest', 'Tambah tamu pertama')}
                </button>
              </div>
            )}
          </>
        )}

        {subTab === 'chat' && (
          <>
            <div className="pixel-card budget-hero-card">
              <label className="field">
                <span className="field-label">Master Invitation Link</span>
                <input
                  className="field-input"
                  type="url"
                  maxLength={240}
                  placeholder="https://your-wedding-site.example/"
                  value={masterUrlDraft}
                  onChange={(e) => setMasterUrlDraft(e.target.value)}
                />
                <span className="field-hint">
                  Automatically appends ?to=GuestName for personalized digital invites.
                </span>
              </label>

              <div className="filter-strip">
                {(['friends', 'family', 'others'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={`filter-pill ${editingTemplateType === t ? 'active' : ''}`}
                    onClick={() => setEditingTemplateType(t)}
                  >
                    {templateLabels[t]}
                  </button>
                ))}
              </div>

              <label className="field">
                <span className="field-label">
                  {L('WhatsApp Template', 'Template WhatsApp')} ({templateLabels[editingTemplateType]})
                </span>
                <textarea
                  className="field-textarea"
                  rows={3}
                  maxLength={500}
                  value={templateDraft}
                  onChange={(e) => setTemplateDraft(e.target.value)}
                />
                <span className="field-hint">
                  Use {'{{Name for the Invitation}}'} and {'{{Invitation Link}}'}.
                </span>
              </label>

              <button type="button" className="btn-primary" onClick={handleSaveChatSettings}>
                Save link &amp; template
              </button>
            </div>

            {guests.length > 0 ? (
              <div className="field-grid">
                {guests.map((guest) => {
                  const { message, inviteLink } = renderPersonalMessage(guest);
                  const waUrl = guest.phone ? buildWhatsAppUrl(guest.phone, message) : '';
                  return (
                    <article key={guest.id} className="pixel-card budget-hero-card">
                      <div className="section-header">
                        <div>
                          <div className="item-title">{guest.inviteName || guest.name}</div>
                          <div className="item-meta" style={{ marginTop: 4 }}>
                            <span className="badge badge-neutral">{guest.tag}</span>
                            <span className="badge badge-plum">
                              {templateLabels[guest.templateType]}
                            </span>
                            {guest.inviteSent && <span className="badge badge-sage">Sent</span>}
                          </div>
                        </div>
                      </div>
                      {inviteLink && (
                        <div className="field-hint" style={{ wordBreak: 'break-all' }}>
                          Link: {inviteLink}
                        </div>
                      )}
                      <div className="chat-preview-box">{message}</div>
                      <div className="vendor-actions-row">
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => handleCopyMessage(message)}
                        >
                          Copy text
                        </button>
                        {waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-primary"
                            style={{ textDecoration: 'none' }}
                          >
                            Send WA
                          </a>
                        )}
                        <button
                          type="button"
                          className="section-link"
                          onClick={() => handleToggleInviteSent(guest.id)}
                        >
                          {guest.inviteSent ? 'Mark unsent' : 'Mark sent'}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="pixel-card empty-state">
                <h2 className="empty-state-title">Add guests to generate messages</h2>
                <p className="empty-state-copy">
                  Guests added to your Guest List appear here with personalized links and WhatsApp buttons.
                </p>
              </div>
            )}
          </>
        )}
      </div>

      <Modal
        open={modalOpen}
        title={editingId ? 'Edit guest' : 'Add wedding guest'}
        subtitle="Track guest tags, invites, RSVP, and accommodations."
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="btn-primary" onClick={handleSaveGuest}>
              {editingId ? 'Save changes' : 'Add guest'}
            </button>
          </>
        }
      >
        <div className="field-grid two-col">
          <label className="field">
            <span className="field-label">Guest Name *</span>
            <input
              className="field-input"
              type="text"
              maxLength={70}
              placeholder="e.g. Bima"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setFormError(null);
              }}
            />
          </label>
          <label className="field">
            <span className="field-label">Name on Invitation</span>
            <input
              className="field-input"
              type="text"
              maxLength={80}
              placeholder="e.g. Bima & Partner"
              value={inviteName}
              onChange={(e) => setInviteName(e.target.value)}
            />
          </label>
        </div>

        <div className="field-grid two-col">
          <label className="field">
            <span className="field-label">Guest Tag</span>
            <select
              className="field-select"
              value={tag}
              onChange={(e) => setTag(e.target.value)}
            >
              {GUEST_TAGS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">RSVP Status</span>
            <select
              className="field-select"
              value={rsvp}
              onChange={(e) => setRsvp(e.target.value as GuestRsvpStatus)}
            >
              <option value="pending">Pending</option>
              <option value="attending">Attending</option>
              <option value="declined">Declined</option>
            </select>
          </label>
        </div>

        <div className="field-grid two-col">
          <label className="field">
            <span className="field-label">WhatsApp / Phone</span>
            <input
              className="field-input"
              type="tel"
              maxLength={32}
              placeholder="e.g. 081234567890"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="field-label">WA Template Type</span>
            <select
              className="field-select"
              value={templateType}
              onChange={(e) => setTemplateType(e.target.value as ChatTemplateType)}
            >
              <option value="friends">For Friends</option>
              <option value="family">For Family</option>
              <option value="others">For Others</option>
            </select>
          </label>
        </div>

        <div className="field-grid two-col">
          <label className="field">
            <span className="field-label">Accommodations</span>
            <input
              className="field-input"
              type="text"
              maxLength={80}
              placeholder="Hotel / room note"
              value={accommodations}
              onChange={(e) => setAccommodations(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="field-label">Address (Optional)</span>
            <input
              className="field-input"
              type="text"
              maxLength={160}
              placeholder="City or mailing address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </label>
        </div>

        <div className="filter-strip">
          <button
            type="button"
            className={`filter-pill ${saveTheDateSent ? 'active' : ''}`}
            onClick={() => setSaveTheDateSent((v) => !v)}
          >
            {saveTheDateSent ? '✓ Save the Date Sent' : 'Save the Date'}
          </button>
          <button
            type="button"
            className={`filter-pill ${inviteSent ? 'active' : ''}`}
            onClick={() => setInviteSent((v) => !v)}
          >
            {inviteSent ? '✓ Invite Sent' : 'Invite Sent'}
          </button>
          <button
            type="button"
            className={`filter-pill ${giftSent ? 'active' : ''}`}
            onClick={() => setGiftSent((v) => !v)}
          >
            {giftSent ? '✓ Gift Received' : 'Gift Received'}
          </button>
        </div>

        {formError && (
          <p className="field-error" role="alert">
            {formError}
          </p>
        )}
      </Modal>
    </>
  );
}
