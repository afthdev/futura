import type { ReactNode } from 'react';
import { PixelMenuIcon } from './PixelIcons';

interface SubpageHeaderProps {
  kicker: string;
  title: string;
  onOpenMenu: () => void;
  action?: ReactNode;
}

export function SubpageHeader({
  kicker,
  title,
  onOpenMenu,
  action,
}: SubpageHeaderProps) {
  return (
    <header className="subpage-header">
      <div>
        <div className="subpage-kicker">{kicker}</div>
        <h1 className="subpage-title">{title}</h1>
      </div>
      <div className="subpage-actions">
        <button
          type="button"
          className="btn-secondary"
          onClick={onOpenMenu}
          aria-label="Open planner menu"
        >
          <PixelMenuIcon size={14} />
          Menu
        </button>
        {action}
      </div>
    </header>
  );
}
