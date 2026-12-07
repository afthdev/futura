import type { AppTab } from '../types/wedding';
import {
  PixelBudgetIcon,
  PixelCalendarIcon,
  PixelHomeIcon,
  PixelListIcon,
  PixelVendorIcon,
} from './PixelIcons';

interface BottomNavProps {
  activeTab: AppTab;
  onSelect: (tab: AppTab) => void;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'checklist', label: 'Checklist' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'budget', label: 'Budget' },
  { id: 'vendors', label: 'Vendors' },
];

export function BottomNav({ activeTab, onSelect }: BottomNavProps) {
  return (
    <div className="bottom-nav-wrap">
      <nav className="bottom-nav" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${isActive ? 'active' : ''}`}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelect(item.id)}
            >
              {item.id === 'home' && <PixelHomeIcon size={18} />}
              {item.id === 'checklist' && <PixelListIcon size={18} />}
              {item.id === 'calendar' && <PixelCalendarIcon size={18} />}
              {item.id === 'budget' && <PixelBudgetIcon size={18} />}
              {item.id === 'vendors' && <PixelVendorIcon size={18} />}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
