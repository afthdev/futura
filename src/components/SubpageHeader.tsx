import type { ReactNode } from 'react';
import { useI18n } from '../i18n/I18nContext';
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
  const { L } = useI18n();

  const hasBrandPrefix = kicker.toUpperCase().startsWith('FUTURA');
  const brandPrefix = hasBrandPrefix ? kicker.slice(0, 6).toLowerCase() : '';
  const kickerRest = hasBrandPrefix ? kicker.slice(6) : kicker;

  return (
    <header className="subpage-header">
      <div>
        <div className="subpage-kicker">
          {hasBrandPrefix ? (
            <>
              <span className="brand-wordmark">{brandPrefix}</span>
              {kickerRest}
            </>
          ) : (
            kicker
          )}
        </div>
        <h1 className="subpage-title">{title}</h1>
      </div>
      <div className="subpage-actions">
        <button
          type="button"
          className="btn-secondary btn-icon-only"
          onClick={onOpenMenu}
          aria-label={L('Open planner menu', 'Buka menu perencana')}
          title={L('Planner menu', 'Menu perencana')}
        >
          <PixelMenuIcon size={16} />
        </button>
        {action}
      </div>
    </header>
  );
}
