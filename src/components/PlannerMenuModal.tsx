import type { AppTab } from '../types/wedding';
import { Modal } from './Modal';
import {
  PixelBookIcon,
  PixelBudgetIcon,
  PixelCalendarIcon,
  PixelChatIcon,
  PixelChevronRight,
  PixelChecklistIcon,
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
}

interface MenuEntry {
  id: string;
  label: string;
  caption: string;
  group: 'Overview & Guide' | 'Planning & Finances' | 'Vendors & Guests';
  dest?: DirectoryDestination;
  action?: 'howto';
}

const MENU_ENTRIES: MenuEntry[] = [
  {
    id: 'master',
    label: 'Master Dashboard',
    caption: 'Countdown, alerts & summary',
    group: 'Overview & Guide',
    dest: { tab: 'home' },
  },
  {
    id: 'howto',
    label: 'How-To Guide',
    caption: 'Workflow & offline backup tips',
    group: 'Overview & Guide',
    action: 'howto',
  },
  {
    id: 'timeline',
    label: 'Timeline & Checklist',
    caption: 'Phased tasks from 12+ months to D-Day',
    group: 'Planning & Finances',
    dest: { tab: 'checklist' },
  },
  {
    id: 'calendar',
    label: 'Calendar',
    caption: 'Meetings, fittings & D-Day schedule',
    group: 'Planning & Finances',
    dest: { tab: 'calendar' },
  },
  {
    id: 'budget',
    label: 'Budget Tracker',
    caption: 'Paperworks, Seserahan, Vendors & Others',
    group: 'Planning & Finances',
    dest: { tab: 'budget', subTab: 'overview' },
  },
  {
    id: 'saving',
    label: 'Saving Tracker',
    caption: 'Target, contributors & deposit log',
    group: 'Planning & Finances',
    dest: { tab: 'budget', subTab: 'saving' },
  },
  {
    id: 'vendors',
    label: 'My Vendors & Compare',
    caption: 'Shortlist, WO/Venue/Catering options',
    group: 'Vendors & Guests',
    dest: { tab: 'vendors', subTab: 'list' },
  },
  {
    id: 'directory',
    label: 'Vendor List (600+)',
    caption: 'Reference directory across Indonesia',
    group: 'Vendors & Guests',
    dest: { tab: 'vendors', subTab: 'directory' },
  },
  {
    id: 'guests',
    label: 'Guest List',
    caption: 'Tags, invitations, RSVP & gifts',
    group: 'Vendors & Guests',
    dest: { tab: 'guests', subTab: 'list' },
  },
  {
    id: 'chat',
    label: 'Personal Chat Generator',
    caption: 'WhatsApp templates & invite links',
    group: 'Vendors & Guests',
    dest: { tab: 'guests', subTab: 'chat' },
  },
  {
    id: 'honeymoon',
    label: 'Honeymoon Planning',
    caption: 'Dates, itinerary, stays & budget',
    group: 'Vendors & Guests',
    dest: { tab: 'honeymoon' },
  },
  {
    id: 'moodboard',
    label: 'Moodboard',
    caption: 'Save visual inspiration & notes',
    group: 'Vendors & Guests',
    dest: { tab: 'moodboard' },
  },
];

function renderMenuIcon(id: string) {
  switch (id) {
    case 'master':
      return <PixelHomeIcon size={16} />;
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
}: PlannerMenuModalProps) {
  const groups: Array<MenuEntry['group']> = [
    'Overview & Guide',
    'Planning & Finances',
    'Vendors & Guests',
  ];

  return (
    <Modal
      open={open}
      title="Planner Directory"
      subtitle="Jump to any wedding planner section."
      onClose={onClose}
      footer={
        <button type="button" className="btn-secondary" onClick={onClose}>
          Close
        </button>
      }
    >
      {groups.map((group) => (
        <section key={group} className="menu-group">
          <div className="field-label">{group}</div>
          <div className="pixel-card attention-list">
            {MENU_ENTRIES.filter((entry) => entry.group === group).map((entry) => {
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
                    } else if (entry.dest) {
                      onNavigate(entry.dest);
                    }
                  }}
                >
                  <span className={`row-icon-box ${isCurrent ? 'is-done' : ''}`}>
                    {renderMenuIcon(entry.id)}
                  </span>
                  <span className="row-body">
                    <div className="row-title">{entry.label}</div>
                    <div className="row-subtitle">{entry.caption}</div>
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
