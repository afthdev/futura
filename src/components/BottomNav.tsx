import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n/I18nContext';
import type { AppTab, CoupleAppearance, SceneTheme } from '../types/wedding';
import { PixelCompanionGroup } from './PixelCompanions';
import { Pixel8BitCharacter } from './PixelCoupleSprites';
import {
  PixelBudgetIcon,
  PixelCalendarIcon,
  PixelHomeIcon,
  PixelListIcon,
  PixelVendorIcon,
} from './PixelIcons';
import { SKIN_COLORS } from './pixelPalette';

interface BottomNavProps {
  activeTab: AppTab;
  appearance: CoupleAppearance;
  sceneTheme?: SceneTheme;
  navPulse?: number;
  onSelect: (tab: AppTab) => void;
}

const NAV_ITEMS: Array<{ id: AppTab; labelEn: string; labelId: string }> = [
  { id: 'home', labelEn: 'Home', labelId: 'Beranda' },
  { id: 'checklist', labelEn: 'Checklist', labelId: 'Daftar' },
  { id: 'calendar', labelEn: 'Calendar', labelId: 'Kalender' },
  { id: 'budget', labelEn: 'Budget', labelId: 'Anggaran' },
  { id: 'vendors', labelEn: 'Vendors', labelId: 'Vendor' },
];

function PixelCoupleWalker({
  appearance,
  walking,
  stepFrame,
  facing,
}: {
  appearance: CoupleAppearance;
  walking: boolean;
  stepFrame: number;
  facing: 'right' | 'left';
}) {
  const s1 = SKIN_COLORS[appearance.partner1Skin ?? 'warm'] ?? SKIN_COLORS.warm;
  const s2 = SKIN_COLORS[appearance.partner2Skin ?? 'warm'] ?? SKIN_COLORS.warm;

  const bob = walking && stepFrame === 1 ? -1 : 0;
  const companion = appearance.companion ?? 'none';
  const hasCompanion = companion !== 'none';
  const coupleOffsetX = hasCompanion ? 12 : 0;

  return (
    <svg
      viewBox={hasCompanion ? '0 0 38 25' : '0 0 26 25'}
      shapeRendering="crispEdges"
      className={`nav-couple-svg ${hasCompanion ? 'has-companion' : ''} ${facing === 'left' ? 'facing-left' : ''}`}
      role="img"
      aria-label={
        hasCompanion
          ? `Pixel couple holding hands with ${companion} companion`
          : 'Pixel couple holding hands'
      }
    >
      {/* Companion trailing happily behind the walking couple */}
      {hasCompanion && (
        <PixelCompanionGroup
          companion={companion}
          x={0}
          y={companion === 'eagle' ? 6 : 12}
          stepFrame={stepFrame}
          walking={walking}
        />
      )}

      <g transform={`translate(${coupleOffsetX}, 0)`}>
        {/* Shared soft ground shadow */}
        <rect x="2" y="23" width="22" height="1" fill="#1E0B15" opacity="0.38" />

        {/* Tiny 8-bit dust puffs while walking */}
        {walking && (
          <g fill="#F8DFD6" opacity={stepFrame === 0 ? '0.68' : '0.45'}>
            <rect x={stepFrame === 0 ? 0 : 1} y="21" width="1" height="1" />
            <rect x={stepFrame === 0 ? 1 : 0} y="22" width="1" height="1" />
          </g>
        )}

        {/* Subtle 8-bit floating heart when arrived */}
        {!walking && (
          <g transform="translate(10, 0)">
            <g className="nav-couple-heart">
              <rect x="1" y="0" width="1" height="1" fill="#FFD1DC" />
              <rect x="3" y="0" width="1" height="1" fill="#FFD1DC" />
              <rect x="0" y="1" width="5" height="1" fill="#FFD1DC" />
              <rect x="1" y="2" width="3" height="1" fill="#FFD1DC" />
              <rect x="2" y="3" width="1" height="1" fill="#FFD1DC" />
            </g>
          </g>
        )}

        <g transform={`translate(0, ${3 + bob})`}>
          {/* 8-bit Partner 1 */}
          <g transform="translate(1, 0)">
            <Pixel8BitCharacter
              hair={appearance.partner1Hair}
              hairStyle={appearance.partner1HairStyle ?? 'textured'}
              skin={appearance.partner1Skin ?? 'warm'}
              outfit={appearance.partner1Outfit}
              accessory={appearance.partner1Accessory ?? 'bowtie-rose'}
              side="left"
              expression={walking ? 'happy' : 'normal'}
              pose={walking ? 'dance' : 'hold'}
              beat={stepFrame}
            />
          </g>

          {/* 8-bit Partner 2 */}
          <g transform="translate(13, 0)">
            <Pixel8BitCharacter
              hair={appearance.partner2Hair}
              hairStyle={appearance.partner2HairStyle ?? 'long-flow'}
              skin={appearance.partner2Skin ?? 'warm'}
              outfit={appearance.partner2Outfit}
              accessory={appearance.partner2Accessory ?? 'tiara'}
              side="right"
              expression={walking ? 'happy' : 'normal'}
              pose={walking ? 'dance' : 'hold'}
              beat={stepFrame}
            />
          </g>

          {/* Clasped 8-bit hands + tiny gold ring */}
          <rect x="12" y={walking ? 10 : 11} width="1" height="1" fill={s1.base} />
          <rect x="13" y={walking ? 10 : 11} width="1" height="1" fill={s2.base} />
          <rect x="12" y={walking ? 9 : 10} width="1" height="1" fill="#FFE27A" />
        </g>
      </g>
    </svg>
  );
}

export function BottomNav({
  activeTab,
  appearance,
  sceneTheme = 'sunset-beach',
  navPulse = 0,
  onSelect,
}: BottomNavProps) {
  const { lang, L } = useI18n();
  const mappedIndex = NAV_ITEMS.findIndex((item) => item.id === activeTab);
  const [slotIndex, setSlotIndex] = useState<number>(() => (mappedIndex >= 0 ? mappedIndex : 0));
  const [facing, setFacing] = useState<'right' | 'left'>('right');
  const [isWalking, setIsWalking] = useState(false);
  const [walkDurationMs, setWalkDurationMs] = useState(420);
  const [stepFrame, setStepFrame] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  const prevSlotRef = useRef(slotIndex);
  const walkStopTimerRef = useRef<number | null>(null);
  const isFirstRenderRef = useRef(true);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  function triggerWalkTo(targetSlot: number) {
    const prevSlot = prevSlotRef.current;
    const distance = Math.abs(targetSlot - prevSlot);

    if (targetSlot > prevSlot) {
      setFacing('right');
    } else if (targetSlot < prevSlot) {
      setFacing('left');
    }

    prevSlotRef.current = targetSlot;
    setSlotIndex(targetSlot);

    if (reducedMotion) {
      setIsWalking(false);
      return;
    }

    const duration = distance > 0 ? Math.max(420, distance * 210) : 360;
    setWalkDurationMs(duration);
    setIsWalking(true);

    if (walkStopTimerRef.current !== null) {
      window.clearTimeout(walkStopTimerRef.current);
    }
    walkStopTimerRef.current = window.setTimeout(() => {
      setIsWalking(false);
    }, duration);
  }

  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      if (mappedIndex >= 0) {
        prevSlotRef.current = mappedIndex;
        setSlotIndex(mappedIndex);
      }
      return;
    }

    const nextSlot = mappedIndex >= 0 ? mappedIndex : prevSlotRef.current;
    triggerWalkTo(nextSlot);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, navPulse]);

  useEffect(() => {
    if (!isWalking || reducedMotion) {
      setStepFrame(0);
      return;
    }
    const id = window.setInterval(() => {
      setStepFrame((prev) => (prev === 0 ? 1 : 0));
    }, 110);
    return () => window.clearInterval(id);
  }, [isWalking, reducedMotion]);

  useEffect(() => {
    return () => {
      if (walkStopTimerRef.current !== null) {
        window.clearTimeout(walkStopTimerRef.current);
      }
    };
  }, []);

  function handleNavClick(tab: AppTab, idx: number) {
    if (tab === activeTab) {
      triggerWalkTo(idx);
    }
    onSelect(tab);
  }

  return (
    <div className="bottom-nav-wrap">
      <div className="bottom-nav-dock" data-theme={sceneTheme}>
        <div className="nav-pixel-promenade" aria-hidden="true">
          <div className="nav-walkway-dots">
            {NAV_ITEMS.map((item, idx) => (
              <span
                key={item.id}
                className={`nav-walkway-stop ${idx === slotIndex ? 'active' : ''}`}
              />
            ))}
          </div>
          <div
            className={`nav-couple-carrier ${isWalking ? 'is-walking' : ''}`}
            data-walking={isWalking ? 'true' : 'false'}
            data-facing={facing}
            data-slot={slotIndex}
            style={{
              transform: `translateX(${slotIndex * 100}%)`,
              transitionDuration: reducedMotion ? '0ms' : `${walkDurationMs}ms`,
            }}
          >
            <PixelCoupleWalker
              appearance={appearance}
              walking={isWalking}
              stepFrame={stepFrame}
              facing={facing}
            />
          </div>
        </div>

        <nav className="bottom-nav" aria-label={L('Main navigation', 'Navigasi utama')}>
          {NAV_ITEMS.map((item, idx) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${isActive ? 'active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => handleNavClick(item.id, idx)}
              >
                {item.id === 'home' && <PixelHomeIcon size={18} />}
                {item.id === 'checklist' && <PixelListIcon size={18} />}
                {item.id === 'calendar' && <PixelCalendarIcon size={18} />}
                {item.id === 'budget' && <PixelBudgetIcon size={18} />}
                {item.id === 'vendors' && <PixelVendorIcon size={18} />}
                <span>{lang === 'id' ? item.labelId : item.labelEn}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
