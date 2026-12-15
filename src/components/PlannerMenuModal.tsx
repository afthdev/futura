import { useI18n } from '../i18n/I18nContext';
import type { AppTab } from '../types/wedding';
import { Modal } from './Modal';
import {
  PixelBookIcon,
  PixelBudgetIcon,
  PixelCalendarIcon,
  PixelChatIcon,
  PixelChevronRight,
  PixelChecklistIcon,
  PixelGearIcon,
  PixelGuestsIcon,
  PixelHomeIcon,
  PixelImageIcon,
  PixelPlaneIcon,
  PixelSavingsIcon,
  PixelVendorIcon,
} from './PixelIcons';

export interface DirectoryDestination {
  tab: AppTab;
  subTab?: string;
}

interface PlannerMenuModalProps {
  open: boolean;
  activeTab: AppTab;
  onClose: () => void;
  onNavigate: (dest: DirectoryDestination) => void;
  onOpenHowTo: () => void;
  onOpenSettings?: () => void;
}

interface MenuEntry {
  id: string;
  labelEn: string;
  labelId: string;
  captionEn: string;
  captionId: string;
  group: 'overview' | 'planning' | 'vendors';
  dest?: DirectoryDestination;
  action?: 'howto' | 'settings';
}

const MENU_ENTRIES: MenuEntry[] = [
  {
    id: 'master',
    labelEn: 'Master Dashboard',
    labelId: 'Beranda Utama',
    captionEn: 'Countdown, alerts & summary',
    captionId: 'Hitung mundur, pengingat & ringkasan',
    group: 'overview',
    dest: { tab: 'home' },
  },
  {
    id: 'settings',
    labelEn: 'Settings & Pixel Studio',
    labelId: 'Pengaturan & Pixel Studio',
    captionEn: 'Wedding info, pixel character, language & account',
    captionId: 'Detail acara, karakter pixel, bahasa & akun',
    group: 'overview',
    action: 'settings',
  },
  {
    id: 'howto',
    labelEn: 'How-To Guide',
    labelId: 'Panduan Penggunaan',
    captionEn: 'Workflow & offline backup tips',
    captionId: 'Alur kerja & tips cadangan offline',
    group: 'overview',
    action: 'howto',
  },
  {
    id: 'timeline',
    labelEn: 'Timeline & Checklist',
    labelId: 'Linimasa & Daftar Tugas',
    captionEn: 'Phased tasks from 12+ months to D-Day',
    captionId: 'Tugas bertahap dari 12+ bulan hingga Hari-H',
    group: 'planning',
    dest: { tab: 'checklist' },
  },
  {
    id: 'calendar',
    labelEn: 'Calendar',
    labelId: 'Kalender',
    captionEn: 'Meetings, fittings & Google Calendar sync',
    captionId: 'Meeting, fitting & sinkron Google Calendar',
    group: 'planning',
    dest: { tab: 'calendar' },
  },
  {
    id: 'budget',
    labelEn: 'Budget Tracker',
    labelId: 'Pelacak Anggaran',
    captionEn: 'Paperworks, Seserahan, Vendors & Others',
    captionId: 'Administrasi, Seserahan, Vendor & Lainnya',
    group: 'planning',
    dest: { tab: 'budget', subTab: 'overview' },
  },
  {
    id: 'saving',
    labelEn: 'Saving Tracker',
    labelId: 'Pelacak Tabungan',
    captionEn: 'Target, contributors & deposit log',
    captionId: 'Target, kontributor & catatan tabungan',
    group: 'planning',
    dest: { tab: 'budget', subTab: 'saving' },
  },
  {
    id: 'vendors',
    labelEn: 'My Vendors & Compare',
    labelId: 'Vendor & Perbandingan',
    captionEn: 'Shortlist, WO/Venue/Catering options',
    captionId: 'Kandidat & bandingkan WO/Venue/Katering',
    group: 'vendors',
    dest: { tab: 'vendors', subTab: 'list' },
  },
  {
    id: 'directory',
    labelEn: 'My Vendor Directory',
    labelId: 'Direktori Vendor Pribadi',
    captionEn: 'Build & manage your own vendor list',
    captionId: 'Susun & kelola daftar vendor pribadi kalian',
    group: 'vendors',
    dest: { tab: 'vendors', subTab: 'directory' },
  },
  {
    id: 'guests',
    labelEn: 'Guest List',
    labelId: 'Daftar Tamu',
    captionEn: 'Tags, invitations, RSVP & gifts',
    captionId: 'Grup, undangan, RSVP & hadiah',
    group: 'vendors',
    dest: { tab: 'guests', subTab: 'list' },
  },
  {
    id: 'chat',
    labelEn: 'Personal Chat Generator',
    labelId: 'Generator Chat Undangan WA',
    captionEn: 'WhatsApp templates & invite links',
    captionId: 'Template WhatsApp & tautan undangan',
    group: 'vendors',
    dest: { tab: 'guests', subTab: 'chat' },
  },
  {
    id: 'honeymoon',
    labelEn: 'Honeymoon Planning',
    labelId: 'Rencana Bulan Madu',
    captionEn: 'Dates, itinerary, stays & budget',
    captionId: 'Tanggal, rencana perjalanan, hotel & biaya',
    group: 'vendors',
    dest: { tab: 'honeymoon' },
  },
  {
    id: 'moodboard',
    labelEn: 'Moodboard',
    labelId: 'Papan Inspirasi',
    captionEn: 'Save visual inspiration & notes',
    captionId: 'Simpan inspirasi visual & catatan',
    group: 'vendors',
    dest: { tab: 'moodboard' },
  },
];

function renderMenuIcon(id: string) {
  switch (id) {
    case 'master':
      return <PixelHomeIcon size={16} />;
    case 'settings':
      return <PixelGearIcon size={16} />;
    case 'howto':
      return <PixelBookIcon size={16} />;
    case 'timeline':
      return <PixelChecklistIcon size={16} />;
    case 'calendar':
      return <PixelCalendarIcon size={16} />;
    case 'budget':
      return <PixelBudgetIcon size={16} />;
    case 'saving':
      return <PixelSavingsIcon size={16} />;
    case 'vendors':
    case 'directory':
      return <PixelVendorIcon size={16} />;
    case 'guests':
      return <PixelGuestsIcon size={16} />;
    case 'chat':
      return <PixelChatIcon size={16} />;
    case 'honeymoon':
      return <PixelPlaneIcon size={16} />;
    default:
      return <PixelImageIcon size={16} />;
  }
}

export function PlannerMenuModal({
  open,
  activeTab,
  onClose,
  onNavigate,
  onOpenHowTo,
  onOpenSettings,
}: PlannerMenuModalProps) {
  const { lang, L } = useI18n();
  const groups: Array<{ id: MenuEntry['group']; label: string }> = [
    { id: 'overview', label: L('Overview & Guide', 'Ringkasan & Panduan') },
    { id: 'planning', label: L('Planning & Finances', 'Perencanaan & Keuangan') },
    { id: 'vendors', label: L('Vendors & Guests', 'Vendor & Tamu') },
  ];

  return (
    <Modal
      open={open}
      title={L('Planner Directory', 'Menu Perencana')}
      subtitle={L('Jump to any wedding planner section.', 'Buka bagian perencana pernikahan mana saja.')}
      onClose={onClose}
      footer={
        <button type="button" className="btn-secondary" onClick={onClose}>
          {L('Close', 'Tutup')}
        </button>
      }
    >
      {groups.map((group) => (
        <section key={group.id} className="menu-group">
          <div className="field-label">{group.label}</div>
          <div className="pixel-card attention-list">
            {MENU_ENTRIES.filter((entry) => entry.group === group.id).map((entry) => {
              const isCurrent = entry.dest?.tab === activeTab && !entry.dest?.subTab;
              return (
                <button
                  key={entry.id}
                  type="button"
                  className="attention-row"
                  onClick={() => {
                    onClose();
                    if (entry.action === 'howto') {
                      onOpenHowTo();
                    } else if (entry.action === 'settings') {
                      onOpenSettings?.();
                    } else if (entry.dest) {
                      onNavigate(entry.dest);
                    }
                  }}
                >
                  <span className={`row-icon-box ${isCurrent ? 'is-done' : ''}`}>
                    {renderMenuIcon(entry.id)}
                  </span>
                  <span className="row-body">
                    <div className="row-title">
                      {lang === 'id' ? entry.labelId : entry.labelEn}
                    </div>
                    <div className="row-subtitle">
                      {lang === 'id' ? entry.captionId : entry.captionEn}
                    </div>
                  </span>
                  <span className="row-chevron">
                    <PixelChevronRight size={14} />
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </Modal>
  );
}
