import { useEffect, useRef, useState } from 'react';
import type { AppTab, CoupleAppearance, SceneTheme } from '../types/wedding';
import { PixelCompanionGroup } from './PixelCompanions';
import {
  PixelBudgetIcon,
  PixelCalendarIcon,
  PixelHomeIcon,
  PixelListIcon,
  PixelVendorIcon,
} from './PixelIcons';
import { HAIR_COLORS, OUTFIT_COLORS, SKIN_COLORS } from './pixelPalette';

interface BottomNavProps {
  activeTab: AppTab;
  appearance: CoupleAppearance;
  sceneTheme?: SceneTheme;
  navPulse?: number;
  onSelect: (tab: AppTab) => void;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'checklist', label: 'Checklist' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'budget', label: 'Budget' },
  { id: 'vendors', label: 'Vendors' },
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
  const h1 = HAIR_COLORS[appearance.partner1Hair] ?? HAIR_COLORS.ebony;
  const o1 = OUTFIT_COLORS[appearance.partner1Outfit] ?? OUTFIT_COLORS['slate-suit'];
  const s1 = SKIN_COLORS[appearance.partner1Skin ?? 'warm'] ?? SKIN_COLORS.warm;

  const h2 = HAIR_COLORS[appearance.partner2Hair] ?? HAIR_COLORS.chestnut;
  const o2 = OUTFIT_COLORS[appearance.partner2Outfit] ?? OUTFIT_COLORS['pearl-gown'];
  const s2 = SKIN_COLORS[appearance.partner2Skin ?? 'warm'] ?? SKIN_COLORS.warm;

  const outline = '#26141F';
  const bob = walking && stepFrame === 1 ? -1 : 0;
  const handY = walking && stepFrame === 1 ? 11 : 12;
  const companion = appearance.companion ?? 'none';
  const hasCompanion = companion !== 'none';
  const coupleOffsetX = hasCompanion ? 12 : 0;

  return (
    <svg
      viewBox={hasCompanion ? '0 0 38 24' : '0 0 26 24'}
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
          y={companion === 'eagle' ? 5 : 10}
          stepFrame={stepFrame}
          walking={walking}
        />
      )}

      <g transform={`translate(${coupleOffsetX}, 0)`}>
        {/* Shared soft ground shadow */}
        <rect x="2" y="22" width="22" height="1" fill="#1E0B15" opacity="0.42" />

        {/* Tiny pixel dust puffs trailing behind while walking */}
        {walking && (
          <g fill="#F8DFD6" opacity={stepFrame === 0 ? '0.68' : '0.45'}>
            <rect x={stepFrame === 0 ? 0 : 1} y="20" width="1" height="1" />
            <rect x={stepFrame === 0 ? 1 : 0} y="21" width="1" height="1" />
          </g>
        )}

        {/* Subtle floating pixel heart when arrived & standing together */}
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

        <g transform={`translate(0, ${bob})`}>
          {/* === STARDEW PARTNER 1 (LEFT) === */}
          <g transform="translate(1, 3)">
            {/* Outlined Stardew hair & head */}
            <rect x="2" y="0" width="7" height="1" fill={outline} />
            <rect x="1" y="1" width="9" height="7" fill={outline} />
            <rect x="2" y="1" width="7" height="3" fill={h1.base} />
            <rect x="3" y="1" width="3" height="1" fill={h1.highlight} />
            <rect x="2" y="3" width="1" height="2" fill={h1.shade} />
            <rect x="8" y="3" width="1" height="2" fill={h1.shade} />
            {/* Face & 2px Stardew eyes */}
            <rect x="2" y="4" width="7" height="4" fill={s1.base} />
            <rect x="3" y="7" width="5" height="1" fill={s1.shade} />
            <rect x="4" y="4" width="1" height="2" fill="#FFFDF9" />
            <rect x="5" y="4" width="1" height="2" fill={outline} />
            <rect x="7" y="4" width="1" height="2" fill={outline} />
            <rect x="3" y="6" width="1" height="1" fill={s1.blush} />
            {/* Outlined Suit / Beskap */}
            <rect x="1" y="8" width="9" height="6" fill={outline} />
            <rect x="2" y="9" width="7" height="5" fill={o1.primary} />
            <rect x="4" y="9" width="3" height="3" fill={o1.accent} />
            <rect x="5" y="9" width="1" height="3" fill={o1.secondary} />
            {/* Outer arm */}
            <rect x="1" y={walking && stepFrame === 1 ? 9 : 10} width="1" height="3" fill={o1.secondary} />
            <rect x="1" y={walking && stepFrame === 1 ? 12 : 13} width="1" height="1" fill={s1.base} />
            {/* Inner arm reaching out */}
            <rect x="9" y="9" width="2" height="2" fill={o1.primary} />
            {/* Legs */}
            {walking && stepFrame === 1 ? (
              <>
                <rect x="1" y="14" width="3" height="5" fill={outline} />
                <rect x="7" y="14" width="3" height="5" fill={outline} />
                <rect x="2" y="14" width="2" height="3" fill={o1.secondary} />
                <rect x="7" y="14" width="2" height="3" fill={o1.secondary} />
                <rect x="1" y="17" width="3" height="2" fill={o1.shoes} />
                <rect x="7" y="17" width="3" height="2" fill={o1.shoes} />
              </>
            ) : (
              <>
                <rect x="2" y="14" width="7" height="5" fill={outline} />
                <rect x="3" y="14" width="2" height="3" fill={o1.secondary} />
                <rect x="6" y="14" width="2" height="3" fill={o1.secondary} />
                <rect x="2" y="17" width="3" height="2" fill={o1.shoes} />
                <rect x="6" y="17" width="3" height="2" fill={o1.shoes} />
              </>
            )}
          </g>

          {/* === STARDEW PARTNER 2 (RIGHT) === */}
          <g transform="translate(14, 3)">
            {/* Veil behind hair */}
            <rect x="0" y="3" width="1" height="10" fill={o2.accent} opacity="0.85" />
            <rect x="10" y="3" width="1" height="10" fill={o2.accent} opacity="0.85" />
            {/* Outlined Stardew hair & tiara */}
            <rect x="2" y="0" width="7" height="1" fill={outline} />
            <rect x="1" y="1" width="9" height="8" fill={outline} />
            <rect x="2" y="1" width="7" height="3" fill={h2.base} />
            <rect x="3" y="1" width="5" height="1" fill={h2.highlight} />
            <rect x="2" y="4" width="1" height="4" fill={h2.shade} />
            <rect x="8" y="4" width="1" height="4" fill={h2.shade} />
            <rect x="3" y="0" width="5" height="1" fill="#FFFDF9" />
            <rect x="5" y="-1" width="1" height="1" fill="#FBE5B8" />
            {/* Face & 2px Stardew eyes */}
            <rect x="3" y="4" width="5" height="4" fill={s2.base} />
            <rect x="3" y="7" width="5" height="1" fill={s2.shade} />
            <rect x="3" y="4" width="1" height="2" fill="#FFFDF9" />
            <rect x="4" y="4" width="1" height="2" fill={outline} />
            <rect x="6" y="4" width="1" height="2" fill={outline} />
            <rect x="7" y="4" width="1" height="2" fill="#FFFDF9" />
            <rect x="3" y="6" width="1" height="1" fill={s2.blush} />
            <rect x="7" y="6" width="1" height="1" fill={s2.blush} />
            {/* Outlined Gown / Kebaya */}
            <rect x="2" y="8" width="7" height="4" fill={outline} />
            <rect x="3" y="9" width="5" height="3" fill={o2.primary} />
            <rect x="0" y="9" width="2" height="2" fill={s2.base} />
            {/* Mini bouquet */}
            <rect x="9" y="9" width="1" height="2" fill={s2.base} />
            <rect x="8" y="10" width="2" height="2" fill="#E36D82" />
            <rect x="8" y="12" width="2" height="1" fill="#638C5C" />
            {/* Outlined flared pixel skirt */}
            <rect x="1" y="12" width="9" height="7" fill={outline} />
            <rect
              x={walking && stepFrame === 1 ? 1 : 2}
              y="12"
              width="7"
              height="6"
              fill={o2.primary}
            />
            <rect x="3" y="13" width="1" height="5" fill={o2.secondary} />
            <rect x="7" y="13" width="1" height="5" fill={o2.secondary} />
            <rect x="2" y="17" width="7" height="1" fill={o2.secondary} />
            <rect x="3" y="18" width="2" height="1" fill={o2.shoes} />
            <rect x="6" y="18" width="2" height="1" fill={o2.shoes} />
          </g>

          {/* === CLASPED HANDS + GOLDEN RING SPARKLE === */}
          <rect x="11" y={handY} width="3" height="2" fill={outline} />
          <rect x="11" y={handY} width="2" height="2" fill={s1.base} />
          <rect x="13" y={handY} width="1" height="2" fill={s2.base} />
          <rect x="12" y={handY - 1} width="1" height="1" fill="#FFE07A" />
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
      // Trigger a cheerful holding-hands step even when re-tapping active tab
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

        <nav className="bottom-nav" aria-label="Main navigation">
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
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
