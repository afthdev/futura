import { useEffect, useState } from 'react';
import type { CoupleAppearance, HairTone, OutfitStyle, SceneTheme } from '../types/wedding';

interface PixelSceneProps {
  theme: SceneTheme;
  appearance: CoupleAppearance;
  compact?: boolean;
  animated?: boolean;
}

type StoryPhase = 'walk' | 'propose' | 'item-get' | 'together';

const TOTAL_TICKS = 82;
const TICK_MS = 120;

const HAIR_COLORS: Record<HairTone, { base: string; shade: string }> = {
  ebony: { base: '#241C24', shade: '#161117' },
  espresso: { base: '#4C3026', shade: '#331E18' },
  chestnut: { base: '#965F3E', shade: '#6E4228' },
  honey: { base: '#D4A55B', shade: '#AC7E3B' },
  silver: { base: '#C5C0C9', shade: '#95909B' },
};

const OUTFIT_COLORS: Record<
  OutfitStyle,
  { kind: 'suit' | 'gown'; primary: string; secondary: string; accent: string; shoes: string }
> = {
  'slate-suit': {
    kind: 'suit',
    primary: '#4E5668',
    secondary: '#373E4D',
    accent: '#F5EFE9',
    shoes: '#25262E',
  },
  'navy-suit': {
    kind: 'suit',
    primary: '#2A395B',
    secondary: '#1B253E',
    accent: '#FAF5EE',
    shoes: '#1F1B1E',
  },
  'ivory-tux': {
    kind: 'suit',
    primary: '#EFE8DC',
    secondary: '#D2C6B5',
    accent: '#3F2733',
    shoes: '#3B2F2F',
  },
  'pearl-gown': {
    kind: 'gown',
    primary: '#FCF9F5',
    secondary: '#E7DDD3',
    accent: '#F4DFD5',
    shoes: '#D2C4B8',
  },
  'blush-gown': {
    kind: 'gown',
    primary: '#F6DCE2',
    secondary: '#DEBAC4',
    accent: '#FFF4F6',
    shoes: '#C89EA9',
  },
  'champagne-gown': {
    kind: 'gown',
    primary: '#F3E5C8',
    secondary: '#D9C59F',
    accent: '#FFF8EB',
    shoes: '#C2AE88',
  },
};

function PixelRingSprite({ x, y, sparkleFrame }: { x: number; y: number; sparkleFrame: number }) {
  const diamondFill = sparkleFrame % 2 === 0 ? '#E8FCFF' : '#FFFFFF';
  const glintFill = sparkleFrame % 2 === 0 ? '#FFE694' : '#FFFDF2';

  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Soft glow aura */}
      <rect x="-1" y="-1" width="10" height="10" fill="#FFE8A3" opacity="0.22" />
      {/* Diamond gem on top */}
      <rect x="3" y="0" width="2" height="1" fill={diamondFill} />
      <rect x="2" y="1" width="4" height="2" fill="#9EE8FF" />
      <rect x="3" y="1" width="2" height="1" fill="#FFFFFF" />
      {/* Gold ring band */}
      <rect x="2" y="3" width="4" height="1" fill="#F2C14E" />
      <rect x="1" y="4" width="1" height="3" fill="#F2C14E" />
      <rect x="6" y="4" width="1" height="3" fill="#D99B29" />
      <rect x="2" y="7" width="4" height="1" fill="#D99B29" />
      {/* Inner highlight */}
      <rect x="2" y="4" width="1" height="1" fill="#FFF0B3" />
      {/* Animated twinkling pixel sparkles */}
      {sparkleFrame % 2 === 0 ? (
        <>
          <rect x="-2" y="1" width="1" height="1" fill={glintFill} />
          <rect x="9" y="0" width="1" height="1" fill={glintFill} />
          <rect x="8" y="6" width="1" height="1" fill={glintFill} />
          <rect x="-1" y="6" width="1" height="1" fill={glintFill} />
        </>
      ) : (
        <>
          <rect x="-3" y="3" width="2" height="1" fill={glintFill} />
          <rect x="9" y="3" width="2" height="1" fill={glintFill} />
          <rect x="3" y="-3" width="2" height="1" fill={glintFill} />
        </>
      )}
    </g>
  );
}

function PixelBoy({
  x,
  y,
  hair,
  outfit,
  stepFrame,
  pose,
}: {
  x: number;
  y: number;
  hair: HairTone;
  outfit: OutfitStyle;
  stepFrame: number;
  pose: 'walk' | 'kneel' | 'idle';
}) {
  const h = HAIR_COLORS[hair] ?? HAIR_COLORS.ebony;
  const o = OUTFIT_COLORS[outfit] ?? OUTFIT_COLORS['slate-suit'];
  const skin = '#F2C7A6';
  const skinShade = '#D9A785';
  const blush = '#E2988E';

  const isKneeling = pose === 'kneel';
  const walkBob = pose === 'walk' && stepFrame === 1 ? -1 : 0;
  const bodyShiftY = isKneeling ? 2 : walkBob;

  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Ground shadow stays anchored on the floor */}
      <rect x="-1" y="18" width="12" height="1" fill="#2A1622" opacity="0.28" />

      <g transform={`translate(0, ${bodyShiftY})`}>
        {/* Hair */}
        <rect x="2" y="0" width="6" height="2" fill={h.base} />
        <rect x="1" y="1" width="8" height="2" fill={h.base} />
        <rect x="1" y="2" width="1" height="2" fill={h.shade} />
        <rect x="8" y="2" width="1" height="2" fill={h.shade} />
        {/* Face */}
        <rect x="2" y="2" width="6" height="5" fill={skin} />
        <rect x="2" y="6" width="6" height="1" fill={skinShade} />
        {/* Eyes & blush (looking right toward partner) */}
        <rect x="4" y="4" width="1" height="1" fill="#231922" />
        <rect x="7" y="4" width="1" height="1" fill="#231922" />
        <rect x="3" y="5" width="1" height="1" fill={blush} />
        <rect x="7" y="5" width="1" height="1" fill={blush} />
        {/* Suit jacket */}
        <rect x="2" y="7" width="6" height="6" fill={o.primary} />
        <rect x="4" y="7" width="2" height="3" fill={o.accent} />
        <rect x="4" y="8" width="2" height="1" fill={o.secondary} />
        <rect x="6" y="9" width="1" height="1" fill="#E68B8E" />

        {/* Arms */}
        {isKneeling ? (
          <>
            {/* Back arm */}
            <rect x="1" y="8" width="1" height="4" fill={o.secondary} />
            <rect x="1" y="12" width="1" height="1" fill={skin} />
            {/* Extended arm presenting the ring box */}
            <rect x="8" y="8" width="3" height="2" fill={o.primary} />
            <rect x="11" y="8" width="1" height="2" fill={skin} />
            {/* Tiny velvet ring box */}
            <rect x="11" y="6" width="3" height="2" fill="#4B192E" />
            <rect x="12" y="5" width="1" height="1" fill="#F2C14E" />
          </>
        ) : (
          <>
            <rect
              x="1"
              y={pose === 'walk' && stepFrame === 1 ? 7 : 8}
              width="1"
              height="4"
              fill={o.secondary}
            />
            <rect
              x="1"
              y={pose === 'walk' && stepFrame === 1 ? 11 : 12}
              width="1"
              height="1"
              fill={skin}
            />
            <rect
              x="8"
              y={pose === 'walk' && stepFrame === 0 ? 7 : 8}
              width="1"
              height="4"
              fill={o.secondary}
            />
            <rect
              x="8"
              y={pose === 'walk' && stepFrame === 0 ? 11 : 12}
              width="1"
              height="1"
              fill={skin}
            />
          </>
        )}

        {/* Legs / Trousers */}
        {isKneeling ? (
          <>
            {/* One knee down, one knee bent forward */}
            <rect x="2" y="13" width="3" height="3" fill={o.secondary} />
            <rect x="5" y="13" width="4" height="2" fill={o.primary} />
            <rect x="7" y="14" width="2" height="2" fill={o.secondary} />
            <rect x="1" y="15" width="3" height="1" fill={o.shoes} />
            <rect x="7" y="15" width="3" height="1" fill={o.shoes} />
          </>
        ) : pose === 'walk' && stepFrame === 1 ? (
          <>
            {/* Stride frame */}
            <rect x="1" y="13" width="2" height="4" fill={o.secondary} />
            <rect x="7" y="13" width="2" height="4" fill={o.secondary} />
            <rect x="3" y="13" width="4" height="2" fill={o.primary} />
            <rect x="0" y="17" width="3" height="1" fill={o.shoes} />
            <rect x="7" y="17" width="3" height="1" fill={o.shoes} />
          </>
        ) : (
          <>
            {/* Neutral standing / alternate walk frame */}
            <rect x="2" y="13" width="2" height="4" fill={o.secondary} />
            <rect x="6" y="13" width="2" height="4" fill={o.secondary} />
            <rect x="4" y="13" width="2" height="2" fill={o.primary} />
            <rect x="1" y="17" width="3" height="1" fill={o.shoes} />
            <rect x="6" y="17" width="3" height="1" fill={o.shoes} />
          </>
        )}
      </g>
    </g>
  );
}

function PixelGirl({
  x,
  y,
  hair,
  outfit,
  stepFrame,
  pose,
  hasRing,
}: {
  x: number;
  y: number;
  hair: HairTone;
  outfit: OutfitStyle;
  stepFrame: number;
  pose: 'walk' | 'surprised' | 'item-get' | 'idle';
  hasRing: boolean;
}) {
  const h = HAIR_COLORS[hair] ?? HAIR_COLORS.chestnut;
  const o = OUTFIT_COLORS[outfit] ?? OUTFIT_COLORS['pearl-gown'];
  const skin = '#F2C7A6';
  const skinShade = '#D9A785';
  const blush = '#E2988E';

  const hopY =
    pose === 'item-get'
      ? stepFrame === 0
        ? -2
        : 0
      : pose === 'walk' && stepFrame === 1
        ? -1
        : 0;

  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Anchored ground shadow */}
      <rect x="-1" y="18" width="12" height="1" fill="#2A1622" opacity="0.28" />

      <g transform={`translate(0, ${hopY})`}>
        {/* Veil behind hair */}
        <rect x="0" y="2" width="2" height="11" fill={o.accent} opacity="0.86" />
        <rect x="8" y="2" width="2" height="11" fill={o.accent} opacity="0.86" />
        {/* Hair & tiny pearl tiara */}
        <rect x="2" y="0" width="6" height="2" fill={h.base} />
        <rect x="1" y="1" width="8" height="2" fill={h.base} />
        <rect x="1" y="3" width="1" height="5" fill={h.shade} />
        <rect x="8" y="3" width="1" height="5" fill={h.shade} />
        <rect x="3" y="0" width="4" height="1" fill="#FFFDF9" />
        <rect x="4" y="-1" width="2" height="1" fill="#FBE5B8" />
        {/* Face */}
        <rect x="2" y="2" width="6" height="5" fill={skin} />
        <rect x="2" y="6" width="6" height="1" fill={skinShade} />
        {/* Eyes & cheeks (looking left toward partner, or joyful front during item-get) */}
        {pose === 'item-get' ? (
          <>
            <rect x="3" y="4" width="1" height="1" fill="#231922" />
            <rect x="6" y="4" width="1" height="1" fill="#231922" />
            <rect x="2" y="5" width="1" height="1" fill="#E87A82" />
            <rect x="7" y="5" width="1" height="1" fill="#E87A82" />
            {/* Joyful tiny smile pixel */}
            <rect x="4" y="5" width="2" height="1" fill="#B55B65" />
          </>
        ) : (
          <>
            <rect x="2" y="4" width="1" height="1" fill="#231922" />
            <rect x="5" y="4" width="1" height="1" fill="#231922" />
            <rect x="2" y="5" width="1" height="1" fill={blush} />
            <rect x="6" y="5" width="1" height="1" fill={blush} />
          </>
        )}
        {/* Neck */}
        <rect x="4" y="7" width="2" height="1" fill={skinShade} />
        {/* Gown bodice */}
        <rect x="2" y="8" width="6" height="3" fill={o.primary} />

        {/* Arms: raised high in classic RPG item-get pose! */}
        {pose === 'item-get' ? (
          <>
            <rect x="1" y="4" width="1" height="5" fill={skin} />
            <rect x="8" y="4" width="1" height="5" fill={skin} />
            <rect x="1" y="8" width="1" height="2" fill={o.primary} />
            <rect x="8" y="8" width="1" height="2" fill={o.primary} />
          </>
        ) : (
          <>
            <rect x="1" y="8" width="1" height="3" fill={skin} />
            <rect x="8" y="8" width="1" height="3" fill={skin} />
            {/* Tiny golden ring sparkle on her hand once received */}
            {hasRing && <rect x="0" y="10" width="1" height="1" fill="#FFE07A" />}
            {/* Bouquet */}
            <rect x="7" y="10" width="2" height="2" fill="#D96E7E" />
            <rect x="8" y="9" width="1" height="1" fill="#FBE1B5" />
            <rect x="7" y="11" width="2" height="1" fill="#6F8C65" />
          </>
        )}

        {/* Flowing pixel skirt (subtle sway while walking) */}
        <rect x="2" y="11" width="6" height="2" fill={o.primary} />
        <rect
          x={pose === 'walk' && stepFrame === 1 ? 0 : 1}
          y="13"
          width="8"
          height="3"
          fill={o.primary}
        />
        <rect x="0" y="16" width="10" height="2" fill={o.primary} />
        <rect x="2" y="13" width="1" height="5" fill={o.secondary} />
        <rect x="7" y="13" width="1" height="5" fill={o.secondary} />
        <rect x="0" y="17" width="10" height="1" fill={o.secondary} />
      </g>
    </g>
  );
}

export function PixelScene({
  theme,
  appearance,
  compact = false,
  animated = false,
}: PixelSceneProps) {
  const [tick, setTick] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const isRunning = animated && !reducedMotion;

  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setTick((prev) => (prev + 1) % TOTAL_TICKS);
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [isRunning]);

  // Determine story phase & positions
  let phase: StoryPhase = 'together';
  let boyX = 67;
  let girlX = 83;
  const baseY = 31;
  const stepFrame = Math.floor(tick / 2) % 2;

  if (isRunning) {
    if (tick < 26) {
      phase = 'walk';
      const progress = tick / 25;
      boyX = Math.round(18 + progress * (65 - 18));
      girlX = Math.round(132 - progress * (132 - 85));
    } else if (tick < 44) {
      phase = 'propose';
      boyX = 65;
      girlX = 85;
    } else if (tick < 66) {
      phase = 'item-get';
      boyX = 65;
      girlX = 85;
    } else {
      phase = 'together';
      boyX = 68;
      girlX = 82;
    }
  } else {
    phase = 'together';
    boyX = 67;
    girlX = 83;
  }

  const boyPose: 'walk' | 'kneel' | 'idle' =
    phase === 'walk' ? 'walk' : phase === 'propose' ? 'kneel' : 'idle';
  const girlPose: 'walk' | 'surprised' | 'item-get' | 'idle' =
    phase === 'walk'
      ? 'walk'
      : phase === 'propose'
        ? 'surprised'
        : phase === 'item-get'
          ? 'item-get'
          : 'idle';

  // Ring transition during end of propose -> floating above girl in item-get
  const showFloatingProposalRing = phase === 'propose' && tick >= 31;
  const proposalLift = phase === 'propose' ? Math.max(0, Math.round((tick - 34) * 1.1)) : 0;
  const itemGetBob = phase === 'item-get' ? (tick % 4 < 2 ? -1 : 0) : 0;

  return (
    <div
      className={compact ? 'pixel-scene-wrap pixel-scene-compact' : 'pixel-scene-wrap'}
      onClick={() => {
        if (isRunning) setTick(0);
      }}
      title={isRunning ? 'Tap to replay pixel story' : undefined}
    >
      {/* Classic RPG Item-Get banner when she receives the Ring */}
      {isRunning && phase === 'item-get' && (
        <div className="pixel-loot-banner" aria-live="polite">
          <span className="pixel-loot-star" aria-hidden="true">
            ★
          </span>
          <span>NEW ITEM · THE RING</span>
          <span className="pixel-loot-star" aria-hidden="true">
            ★
          </span>
        </div>
      )}

      <svg
        viewBox="0 0 160 56"
        preserveAspectRatio="xMidYMax slice"
        shapeRendering="crispEdges"
        className="pixel-scene-svg"
        role="img"
        aria-label="Animated pixel art wedding couple exchanging a ring"
      >
        {theme === 'sunset-beach' && (
          <>
            <rect x="0" y="0" width="160" height="9" fill="#5D263E" opacity="0.25" />
            <rect x="0" y="9" width="160" height="8" fill="#82394E" opacity="0.5" />
            <rect x="0" y="17" width="160" height="7" fill="#B55B5F" opacity="0.72" />
            <rect x="0" y="24" width="160" height="8" fill="#D88374" />
            <rect x="0" y="32" width="160" height="4" fill="#EBB493" />

            {/* Subtle pixel birds */}
            <g fill="#EBCAC4" opacity="0.72">
              <rect x="26" y="6" width="2" height="1" />
              <rect x="28" y="7" width="2" height="1" />
              <rect x="30" y="6" width="2" height="1" />
              <rect x="38" y="3" width="2" height="1" />
              <rect x="40" y="4" width="2" height="1" />
              <rect x="42" y="3" width="2" height="1" />
              <rect x="128" y="7" width="2" height="1" />
              <rect x="130" y="8" width="1" height="1" />
              <rect x="131" y="7" width="2" height="1" />
            </g>

            {/* Setting pixel sun */}
            <rect x="110" y="22" width="12" height="2" fill="#FDE0B8" />
            <rect x="107" y="24" width="18" height="2" fill="#FCE6C3" />
            <rect x="105" y="26" width="22" height="3" fill="#FFF0D6" />
            <rect x="103" y="29" width="26" height="5" fill="#FBE0BA" />

            {/* Stepped twilight ocean */}
            <rect x="0" y="34" width="160" height="7" fill="#6D536D" />
            <rect x="0" y="36" width="160" height="2" fill="#8A657A" />
            <rect x="0" y="39" width="160" height="2" fill="#5A4561" />
            <rect x="108" y="35" width="16" height="1" fill="#FBE5C4" opacity="0.9" />
            <rect x="111" y="37" width="12" height="1" fill="#F8D2AA" opacity="0.85" />
            <rect x="113" y="39" width="8" height="1" fill="#EFA98E" opacity="0.75" />
            <rect x="14" y="37" width="12" height="1" fill="#B58E9A" opacity="0.55" />
            <rect x="52" y="35" width="15" height="1" fill="#B58E9A" opacity="0.55" />
            <rect x="136" y="38" width="14" height="1" fill="#B58E9A" opacity="0.55" />

            {/* Shoreline foam */}
            <rect x="0" y="41" width="160" height="2" fill="#F2DEC9" />
            <rect x="18" y="42" width="20" height="1" fill="#FFF5E8" />
            <rect x="68" y="41" width="26" height="1" fill="#FFF5E8" />
            <rect x="118" y="42" width="22" height="1" fill="#FFF5E8" />

            {/* Warm sandy beach */}
            <rect x="0" y="43" width="160" height="5" fill="#DFB89B" />
            <rect x="0" y="48" width="160" height="8" fill="#CFA184" />
            <rect x="12" y="45" width="2" height="1" fill="#C49377" />
            <rect x="33" y="50" width="3" height="1" fill="#B9886C" />
            <rect x="86" y="46" width="2" height="1" fill="#C49377" />
            <rect x="130" y="51" width="3" height="1" fill="#B9886C" />
            <rect x="145" y="45" width="2" height="1" fill="#EBCAB0" />
          </>
        )}

        {theme === 'starlight-garden' && (
          <>
            <rect x="0" y="0" width="160" height="18" fill="#212340" opacity="0.35" />
            <rect x="0" y="18" width="160" height="16" fill="#3B3F6B" opacity="0.7" />
            <rect x="0" y="32" width="160" height="5" fill="#5D608C" />
            <g fill="#FFF2D6">
              <rect x="18" y="6" width="1" height="1" />
              <rect x="44" y="11" width="2" height="2" opacity="0.8" />
              <rect x="102" y="9" width="1" height="1" />
              <rect x="138" y="6" width="2" height="2" opacity="0.85" />
              <rect x="120" y="15" width="1" height="1" />
            </g>
            <rect x="0" y="35" width="160" height="8" fill="#394E43" />
            <rect x="6" y="31" width="24" height="4" fill="#394E43" />
            <rect x="128" y="30" width="26" height="5" fill="#394E43" />
            <rect x="0" y="23" width="160" height="1" fill="#2A2844" opacity="0.5" />
            {[16, 36, 56, 104, 124, 144].map((lx) => (
              <g key={lx}>
                <rect x={lx} y="24" width="2" height="2" fill="#FDE09D" />
                <rect x={lx - 1} y="23" width="4" height="4" fill="#FDE09D" opacity="0.2" />
              </g>
            ))}
            <rect x="0" y="43" width="160" height="13" fill="#647B63" />
            <rect x="22" y="44" width="116" height="12" fill="#D5CCB9" />
            <rect x="22" y="44" width="116" height="1" fill="#EBE3D3" />
            <rect x="48" y="49" width="12" height="2" fill="#C4B9A5" />
            <rect x="98" y="51" width="14" height="2" fill="#C4B9A5" />
          </>
        )}

        {theme === 'sakura-dusk' && (
          <>
            <rect x="0" y="0" width="160" height="14" fill="#5A2846" opacity="0.3" />
            <rect x="0" y="14" width="160" height="12" fill="#9A4D6D" opacity="0.65" />
            <rect x="0" y="26" width="160" height="11" fill="#E39BAE" />
            <rect x="0" y="33" width="60" height="6" fill="#7D4963" />
            <rect x="45" y="31" width="75" height="8" fill="#6A3B54" />
            <rect x="105" y="34" width="55" height="5" fill="#7D4963" />
            <rect x="0" y="11" width="22" height="6" fill="#F7C6D4" />
            <rect x="4" y="17" width="14" height="4" fill="#EBA6BA" />
            <rect x="136" y="9" width="24" height="7" fill="#F7C6D4" />
            <rect x="142" y="16" width="18" height="4" fill="#EBA6BA" />
            <g fill="#FFE4EC">
              <rect x="28" y="20" width="2" height="1" />
              <rect x="122" y="19" width="2" height="1" />
              <rect x="44" y="37" width="2" height="1" />
            </g>
            <rect x="0" y="39" width="160" height="4" fill="#B57B8A" />
            <rect x="0" y="43" width="160" height="13" fill="#E4D2CB" />
            <rect x="0" y="43" width="160" height="1" fill="#F7EAE4" />
            <rect x="24" y="48" width="3" height="1" fill="#F3B8C8" />
            <rect x="116" y="50" width="3" height="1" fill="#F3B8C8" />
          </>
        )}

        {theme === 'ivory-terrace' && (
          <>
            <rect x="0" y="0" width="160" height="16" fill="#5A2F35" opacity="0.28" />
            <rect x="0" y="16" width="160" height="12" fill="#9E5B52" opacity="0.65" />
            <rect x="0" y="28" width="160" height="9" fill="#DF9F74" />
            <rect x="58" y="19" width="44" height="2" fill="#F9EFE2" />
            <rect x="56" y="21" width="4" height="22" fill="#F9EFE2" />
            <rect x="100" y="21" width="4" height="22" fill="#F9EFE2" />
            <rect x="60" y="21" width="40" height="1" fill="#DFC9B1" />
            <rect x="55" y="19" width="6" height="4" fill="#7D9673" />
            <rect x="57" y="20" width="3" height="2" fill="#F4C7C3" />
            <rect x="99" y="19" width="6" height="4" fill="#7D9673" />
            <rect x="100" y="20" width="3" height="2" fill="#FBE5B8" />
            <rect x="0" y="38" width="160" height="2" fill="#EDE1D2" />
            <rect x="0" y="40" width="160" height="3" fill="#C9B49F" />
            <rect x="0" y="43" width="160" height="13" fill="#E8D8C6" />
            <rect x="0" y="48" width="160" height="1" fill="#D4C0AA" />
            <rect x="40" y="43" width="1" height="13" fill="#D4C0AA" />
            <rect x="80" y="43" width="1" height="13" fill="#D4C0AA" />
            <rect x="120" y="43" width="1" height="13" fill="#D4C0AA" />
          </>
        )}

        {/* Animated Pixel Couple */}
        <PixelBoy
          x={boyX}
          y={baseY}
          hair={appearance.partner1Hair}
          outfit={appearance.partner1Outfit}
          stepFrame={stepFrame}
          pose={boyPose}
        />
        <PixelGirl
          x={girlX}
          y={baseY}
          hair={appearance.partner2Hair}
          outfit={appearance.partner2Outfit}
          stepFrame={stepFrame}
          pose={girlPose}
          hasRing={phase === 'item-get' || phase === 'together'}
        />

        {/* Proposal exclamation glint over the girl */}
        {phase === 'propose' && (
          <g transform={`translate(${girlX + 4}, ${baseY - 7})`}>
            <rect x="0" y="0" width="2" height="3" fill="#FFF7D6" />
            <rect x="0" y="4" width="2" height="1" fill="#FFF7D6" />
          </g>
        )}

        {/* Proposal rising ring between boy and girl */}
        {showFloatingProposalRing && (
          <PixelRingSprite
            x={76}
            y={31 - proposalLift}
            sparkleFrame={tick}
          />
        )}

        {/* Classic RPG "Got a New Item: The Ring!" floating above her raised hands */}
        {phase === 'item-get' && (
          <>
            {/* Radiant golden sunbeams behind the ring */}
            <g fill="#FFE8A3" opacity={tick % 2 === 0 ? '0.5' : '0.28'}>
              <rect x={girlX + 4} y={baseY - 17} width="2" height="3" />
              <rect x={girlX - 4} y={baseY - 12} width="3" height="2" />
              <rect x={girlX + 11} y={baseY - 12} width="3" height="2" />
              <rect x={girlX - 2} y={baseY - 16} width="2" height="2" />
              <rect x={girlX + 10} y={baseY - 16} width="2" height="2" />
            </g>
            <PixelRingSprite
              x={girlX + 1}
              y={baseY - 13 + itemGetBob}
              sparkleFrame={tick}
            />
          </>
        )}

        {/* Floating pixel heart once together */}
        {phase === 'together' && (
          <g
            transform={`translate(76, ${21 - (isRunning ? (tick - 66) % 4 : 0)})`}
            opacity="0.92"
          >
            <rect x="1" y="0" width="2" height="1" fill="#FFE6E9" />
            <rect x="5" y="0" width="2" height="1" fill="#FFE6E9" />
            <rect x="0" y="1" width="8" height="2" fill="#FFE6E9" />
            <rect x="1" y="3" width="6" height="1" fill="#FFE6E9" />
            <rect x="2" y="4" width="4" height="1" fill="#FFE6E9" />
            <rect x="3" y="5" width="2" height="1" fill="#FFE6E9" />
          </g>
        )}
      </svg>
    </div>
  );
}
