import { useEffect, useRef, useState } from 'react';
import { PIXEL_COMPANIONS } from '../data/presets';
import type { CoupleAppearance, SceneTheme } from '../types/wedding';
import { PixelCompanionGroup } from './PixelCompanions';
import { HAIR_COLORS, OUTFIT_COLORS, SKIN_COLORS } from './pixelPalette';

export type RomanticEmote = 'blush' | 'dance' | 'lantern' | 'pet';
type RomanticMoment = 'gaze' | 'vow' | 'dance' | 'lantern' | 'blush' | 'pet';
type DayPeriod = 'morning' | 'afternoon' | 'dusk' | 'night';

interface PixelSceneProps {
  theme: SceneTheme;
  appearance: CoupleAppearance;
  compact?: boolean;
  animated?: boolean;
  progressPercent?: number;
  daysUntil?: number | null;
}

const LOOP_TICKS = 96;
const TICK_MS = 140;
const EMOTE_DURATION_MS = 3800;

function getDayPeriod(date: Date): DayPeriod {
  const hour = date.getHours();
  if (hour >= 5 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 20) return 'dusk';
  return 'night';
}

function getWorldTier(progressPercent: number, daysUntil?: number | null): 1 | 2 | 3 | 4 {
  if (daysUntil === 0 || progressPercent >= 90) return 4;
  if (progressPercent >= 60) return 3;
  if (progressPercent >= 25) return 2;
  return 1;
}

function PixelHeart({ x, y, color = '#FFE0E8' }: { x: number; y: number; color?: string }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect x="1" y="0" width="1" height="1" fill={color} />
      <rect x="3" y="0" width="1" height="1" fill={color} />
      <rect x="0" y="1" width="5" height="1" fill={color} />
      <rect x="1" y="2" width="3" height="1" fill={color} />
      <rect x="2" y="3" width="1" height="1" fill={color} />
    </g>
  );
}

function PixelMusicNote({ x, y, color = '#FFE9A8' }: { x: number; y: number; color?: string }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect x="2" y="0" width="3" height="1" fill={color} />
      <rect x="2" y="1" width="1" height="4" fill={color} />
      <rect x="4" y="1" width="1" height="3" fill={color} />
      <rect x="0" y="4" width="3" height="2" fill={color} />
    </g>
  );
}

function PixelSkyLantern({ x, y, glow }: { x: number; y: number; glow: boolean }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect x="-1" y="-1" width="6" height="7" fill="#FFE08A" opacity={glow ? '0.24' : '0.14'} />
      <rect x="1" y="0" width="2" height="1" fill="#F29B4B" />
      <rect x="0" y="1" width="4" height="3" fill="#FFBE63" />
      <rect x="1" y="2" width="2" height="2" fill="#FFF2B8" />
      <rect x="1" y="4" width="2" height="1" fill="#D97834" />
    </g>
  );
}

function PixelFirework({
  x,
  y,
  frame,
  color,
}: {
  x: number;
  y: number;
  frame: number;
  color: string;
}) {
  const phase = frame % 6;
  if (phase === 0) {
    return <rect x={x} y={y} width="2" height="2" fill="#FFF8DC" />;
  }
  if (phase <= 3) {
    const r = phase * 2;
    return (
      <g fill={color} opacity={phase === 3 ? '0.65' : '0.95'}>
        <rect x={x} y={y - r} width="1" height="2" />
        <rect x={x} y={y + r} width="1" height="2" />
        <rect x={x - r} y={y} width="2" height="1" />
        <rect x={x + r} y={y} width="2" height="1" />
        <rect x={x - r + 1} y={y - r + 1} width="1" height="1" />
        <rect x={x + r - 1} y={y - r + 1} width="1" height="1" />
        <rect x={x - r + 1} y={y + r - 1} width="1" height="1" />
        <rect x={x + r - 1} y={y + r - 1} width="1" height="1" />
      </g>
    );
  }
  return (
    <g fill="#FFF5D6" opacity="0.45">
      <rect x={x - 5} y={y - 3} width="1" height="1" />
      <rect x={x + 6} y={y - 2} width="1" height="1" />
      <rect x={x - 4} y={y + 4} width="1" height="1" />
      <rect x={x + 5} y={y + 5} width="1" height="1" />
    </g>
  );
}

function TimeOfDayAmbience({ period, tick }: { period: DayPeriod; tick: number }) {
  const drift = Math.floor(tick / 4) % 16;

  if (period === 'night') {
    return (
      <g>
        <rect x="0" y="0" width="160" height="36" fill="#0F1029" opacity="0.26" />
        {/* Crescent pixel moon */}
        <g transform="translate(18, 5)">
          <rect x="2" y="0" width="4" height="1" fill="#FFF3C8" />
          <rect x="1" y="1" width="3" height="2" fill="#FFF3C8" />
          <rect x="1" y="3" width="2" height="2" fill="#FFF3C8" />
          <rect x="2" y="5" width="4" height="1" fill="#FFF3C8" />
          <rect x="4" y="1" width="2" height="4" fill="#1F2242" opacity="0.55" />
        </g>
        {/* Twinkling stars */}
        <g fill="#FFF7D6">
          <rect x="40" y="6" width="1" height="1" opacity={tick % 4 < 2 ? '0.95' : '0.35'} />
          <rect x="64" y="4" width="2" height="1" opacity={tick % 6 < 3 ? '0.85' : '0.3'} />
          <rect x="94" y="7" width="1" height="1" opacity={tick % 5 < 2 ? '0.95' : '0.4'} />
          <rect x="132" y="5" width="1" height="1" opacity={tick % 4 >= 2 ? '0.95' : '0.35'} />
          <rect x="148" y="12" width="1" height="1" opacity={tick % 6 >= 3 ? '0.9' : '0.3'} />
        </g>
      </g>
    );
  }

  if (period === 'morning') {
    return (
      <g>
        <rect x="0" y="0" width="160" height="24" fill="#FFE7C4" opacity="0.12" />
        {/* Gentle morning pixel birds */}
        <g fill="#FFF4E6" opacity="0.72" transform={`translate(${drift}, 0)`}>
          <rect x="20" y="7" width="2" height="1" />
          <rect x="22" y="8" width="2" height="1" />
          <rect x="24" y="7" width="2" height="1" />
          <rect x="112" y="5" width="2" height="1" />
          <rect x="114" y="6" width="1" height="1" />
          <rect x="115" y="5" width="2" height="1" />
        </g>
      </g>
    );
  }

  if (period === 'afternoon') {
    return (
      <g fill="#FFFDF9" opacity="0.34" transform={`translate(${Math.floor(drift / 2)}, 0)`}>
        <rect x="22" y="6" width="14" height="2" />
        <rect x="25" y="4" width="8" height="2" />
        <rect x="118" y="8" width="16" height="2" />
        <rect x="122" y="6" width="8" height="2" />
      </g>
    );
  }

  // Dusk / golden hour
  return <rect x="0" y="12" width="160" height="24" fill="#FF9E7A" opacity="0.12" />;
}

function ProgressWorldDecor({
  tier,
  tick,
}: {
  tier: 1 | 2 | 3 | 4;
  tick: number;
}) {
  const glow = tick % 4 < 2;
  const petalDrop = tick % 16;

  return (
    <g>
      {/* Tier 1+: Soft fairy light strand overhead */}
      <rect x="10" y="16" width="140" height="1" fill="#3D2030" opacity="0.28" />
      {[20, 38, 56, 104, 122, 140].map((lx, idx) => (
        <g key={lx}>
          <rect
            x={lx}
            y="17"
            width="2"
            height="2"
            fill={(idx + (glow ? 1 : 0)) % 2 === 0 ? '#FFE8A3' : '#FFD1A6'}
          />
          <rect x={lx - 1} y="16" width="4" height="4" fill="#FFE8A3" opacity="0.16" />
        </g>
      ))}

      {/* Tier 2+: Romantic blooming floral arch behind the couple */}
      {tier >= 2 && (
        <g>
          {/* Wooden / ivory arch frame */}
          <rect x="57" y="21" width="46" height="2" fill="#F7ECE0" opacity="0.92" />
          <rect x="55" y="23" width="3" height="27" fill="#F7ECE0" opacity="0.9" />
          <rect x="102" y="23" width="3" height="27" fill="#F7ECE0" opacity="0.9" />
          <rect x="58" y="23" width="44" height="1" fill="#DBC7B4" opacity="0.7" />
          {/* Lush corner florals & roses */}
          <rect x="53" y="20" width="8" height="5" fill="#5D8259" />
          <rect x="99" y="20" width="8" height="5" fill="#5D8259" />
          <rect x="74" y="19" width="12" height="4" fill="#5D8259" />
          <rect x="55" y="21" width="3" height="2" fill="#F4A8B8" />
          <rect x="58" y="23" width="2" height="2" fill="#FFE7B3" />
          <rect x="101" y="21" width="3" height="2" fill="#F4A8B8" />
          <rect x="100" y="23" width="2" height="2" fill="#FFE7B3" />
          <rect x="78" y="20" width="4" height="2" fill="#F9C5D1" />
          {/* Warm hanging arch lanterns */}
          <rect x="64" y="23" width="1" height="3" fill="#B89B7E" />
          <rect x="63" y="26" width="3" height="3" fill={glow ? '#FFE599' : '#FFD07A'} />
          <rect x="95" y="23" width="1" height="3" fill="#B89B7E" />
          <rect x="94" y="26" width="3" height="3" fill={glow ? '#FFD07A' : '#FFE599'} />
        </g>
      )}

      {/* Tier 3+: Aisle candles & drifting petals/fireflies */}
      {tier >= 3 && (
        <g>
          {/* Left & right warm aisle candles */}
          {[46, 51, 108, 113].map((cx, i) => (
            <g key={cx}>
              <rect x={cx} y="47" width="2" height="4" fill="#FFF5E8" />
              <rect
                x={cx}
                y={glow && i % 2 === 0 ? 45 : 46}
                width="2"
                height="1"
                fill="#FFE082"
              />
              <rect x={cx - 1} y="45" width="4" height="3" fill="#FFD573" opacity="0.22" />
            </g>
          ))}
          {/* Drifting blossoms / glowing fireflies */}
          <rect x={30 + petalDrop} y={24 + (petalDrop % 10)} width="2" height="1" fill="#FFD6E0" opacity="0.85" />
          <rect x={126 - petalDrop} y={22 + ((petalDrop + 5) % 10)} width="2" height="1" fill="#FFE9A3" opacity="0.85" />
          <rect x={68 + (petalDrop % 12)} y={26 + (petalDrop % 8)} width="1" height="1" fill="#FFF0B8" opacity="0.8" />
        </g>
      )}

      {/* Tier 4: Celebratory sky fireworks (90%+ progress or D-Day) */}
      {tier >= 4 && (
        <g>
          <PixelFirework x={34} y={12} frame={Math.floor(tick / 2)} color="#FFE08C" />
          <PixelFirework x={126} y={11} frame={Math.floor(tick / 2) + 3} color="#FFB8CC" />
        </g>
      )}
    </g>
  );
}

function RomanticCouple({
  appearance,
  moment,
  tick,
}: {
  appearance: CoupleAppearance;
  moment: RomanticMoment;
  tick: number;
}) {
  const h1 = HAIR_COLORS[appearance.partner1Hair] ?? HAIR_COLORS.ebony;
  const o1 = OUTFIT_COLORS[appearance.partner1Outfit] ?? OUTFIT_COLORS['slate-suit'];
  const s1 = SKIN_COLORS[appearance.partner1Skin ?? 'warm'] ?? SKIN_COLORS.warm;

  const h2 = HAIR_COLORS[appearance.partner2Hair] ?? HAIR_COLORS.chestnut;
  const o2 = OUTFIT_COLORS[appearance.partner2Outfit] ?? OUTFIT_COLORS['pearl-gown'];
  const s2 = SKIN_COLORS[appearance.partner2Skin ?? 'warm'] ?? SKIN_COLORS.warm;

  const outline = '#26141F';
  const beat = Math.floor(tick / 3) % 2;
  const isBlink = moment !== 'blush' && tick % 28 === 0;
  const danceSwayX = moment === 'dance' ? (tick % 8 < 4 ? -2 : 2) : 0;
  const danceBobY = moment === 'dance' && tick % 4 < 2 ? -1 : 0;
  const breatheY = moment === 'gaze' && tick % 12 < 6 ? 0 : 0;

  const isClose = moment === 'blush' || moment === 'dance';
  const boyX = (isClose ? 66 : 64) + danceSwayX;
  const girlX = (isClose ? 80 : 82) + danceSwayX;
  const baseY = 29;

  const boyShiftY = moment === 'pet' ? 1 : danceBobY + breatheY;
  const girlShiftY = moment === 'pet' ? 1 : danceBobY + breatheY;
  const extraBlush = moment === 'blush' || moment === 'vow';

  return (
    <g>
      {/* Shared warm Stardew-style oval ground shadow */}
      <rect x={boyX + 1} y={baseY + 23} width={girlX - boyX + 13} height="2" fill="#2A1622" opacity="0.28" />
      <rect x={boyX + 3} y={baseY + 24} width={girlX - boyX + 9} height="1" fill="#2A1622" opacity="0.2" />

      {/* === PARTNER 1 — STARDEW VALLEY STYLE GROOM (14x24) === */}
      <g transform={`translate(${boyX}, ${baseY + boyShiftY})`}>
        {/* Hair dark silhouette outline */}
        <rect x="3" y="0" width="8" height="1" fill={outline} />
        <rect x="2" y="1" width="10" height="1" fill={outline} />
        <rect x="1" y="2" width="12" height="5" fill={outline} />
        <rect x="2" y="7" width="10" height="3" fill={outline} />

        {/* Layered 3-tone Stardew spiky-soft hair */}
        <rect x="3" y="1" width="8" height="4" fill={h1.base} />
        <rect x="2" y="2" width="10" height="3" fill={h1.base} />
        {/* Glossy Stardew hair crown highlight */}
        <rect x="4" y="2" width="3" height="1" fill={h1.highlight} />
        <rect x="8" y="2" width="2" height="1" fill={h1.highlight} />
        {/* Hair fringe & side shading */}
        <rect x="2" y="4" width="2" height="2" fill={h1.shade} />
        <rect x="10" y="4" width="2" height="2" fill={h1.shade} />
        <rect x="5" y="4" width="2" height="1" fill={h1.shade} />

        {/* Stardew pixel ears */}
        <rect x="1" y="6" width="1" height="2" fill={outline} />
        <rect x="2" y="6" width="1" height="2" fill={s1.shade} />
        <rect x="12" y="6" width="1" height="2" fill={outline} />
        <rect x="11" y="6" width="1" height="2" fill={s1.shade} />

        {/* Face with Stardew hairline & chin shade */}
        <rect x="3" y="5" width="8" height="5" fill={s1.base} />
        <rect x="3" y="5" width="8" height="1" fill={s1.shade} opacity="0.65" />
        <rect x="4" y="9" width="6" height="1" fill={s1.shade} />
        <rect x="4" y="10" width="6" height="1" fill={outline} />

        {/* Expressive 2px-tall Stardew eyes with white sclera & cheeks */}
        {moment === 'blush' || isBlink ? (
          <>
            <rect x="4" y="7" width="2" height="1" fill={outline} />
            <rect x="8" y="7" width="2" height="1" fill={outline} />
            <rect x="3" y="8" width="2" height="1" fill="#F27C8E" />
            <rect x="9" y="8" width="2" height="1" fill="#F27C8E" />
          </>
        ) : (
          <>
            {/* Left eye (white sclera outer + 1x2 dark iris inner) */}
            <rect x="4" y="6" width="1" height="2" fill="#FFFDF9" />
            <rect x="5" y="6" width="1" height="2" fill={outline} />
            {/* Right eye */}
            <rect x="9" y="6" width="1" height="2" fill="#FFFDF9" />
            <rect x="8" y="6" width="1" height="2" fill={outline} />
            {/* Rosy Stardew cheeks */}
            <rect x="3" y="8" width="1" height="1" fill={extraBlush ? '#F27C8E' : s1.blush} />
            <rect x="10" y="8" width="1" height="1" fill={extraBlush ? '#F27C8E' : s1.blush} />
          </>
        )}

        {/* Suit / Beskap torso with Stardew dark outline & layered lapels */}
        <rect x="2" y="11" width="10" height="7" fill={outline} />
        <rect x="3" y="11" width="8" height="6" fill={o1.primary} />
        {/* Crisp shirt V + tie / beskap accent */}
        <rect x="5" y="11" width="4" height="3" fill={o1.accent} />
        <rect x="6" y="11" width="2" height="4" fill={o1.secondary} />
        <rect x="6" y="11" width="2" height="1" fill={o1.accent} />
        {/* Jacket lapel highlight & pocket square */}
        <rect x="3" y="12" width="1" height="4" fill={o1.secondary} />
        <rect x="10" y="12" width="1" height="4" fill={o1.secondary} />
        <rect x="8" y="13" width="1" height="1" fill="#F28E9A" />

        {/* Outer left arm (outlined) */}
        {moment === 'lantern' ? (
          <>
            <rect x="0" y="6" width="3" height="6" fill={outline} />
            <rect x="1" y="7" width="1" height="4" fill={o1.primary} />
            <rect x="1" y="6" width="1" height="1" fill={s1.base} />
            <rect x="1" y="3" width="1" height="3" fill="#B59B82" />
            <rect x="0" y="0" width="3" height="3" fill={beat === 0 ? '#FFF3B8' : '#FFD46B'} />
          </>
        ) : (
          <>
            <rect x="1" y="11" width="2" height="6" fill={outline} />
            <rect x="1" y="12" width="2" height="3" fill={o1.secondary} />
            <rect x="1" y="15" width="2" height="1" fill={s1.base} />
          </>
        )}

        {/* Inner right arm (reaching to hold hands or offer rose) */}
        {moment === 'vow' ? (
          <>
            <rect x="11" y="12" width="4" height="3" fill={outline} />
            <rect x="11" y="13" width="3" height="1" fill={o1.primary} />
            <rect x="14" y="13" width="1" height="1" fill={s1.base} />
            {/* Pixel red rose */}
            <rect x="14" y="10" width="2" height="2" fill="#E04E66" />
            <rect x="14" y="12" width="1" height="2" fill="#5D8C58" />
          </>
        ) : (
          <>
            <rect x="11" y={moment === 'dance' ? 11 : 12} width="3" height="3" fill={outline} />
            <rect x="11" y={moment === 'dance' ? 12 : 13} width="3" height="1" fill={o1.primary} />
          </>
        )}

        {/* Outlined trousers & shoes */}
        {moment === 'dance' && beat === 1 ? (
          <>
            <rect x="1" y="18" width="4" height="5" fill={outline} />
            <rect x="9" y="18" width="4" height="5" fill={outline} />
            <rect x="2" y="18" width="2" height="3" fill={o1.secondary} />
            <rect x="10" y="18" width="2" height="3" fill={o1.secondary} />
            <rect x="5" y="18" width="4" height="2" fill={o1.primary} />
            <rect x="1" y="21" width="3" height="2" fill={o1.shoes} />
            <rect x="10" y="21" width="3" height="2" fill={o1.shoes} />
          </>
        ) : (
          <>
            <rect x="2" y="18" width="10" height="5" fill={outline} />
            <rect x="3" y="18" width="3" height="3" fill={o1.secondary} />
            <rect x="8" y="18" width="3" height="3" fill={o1.secondary} />
            <rect x="6" y="18" width="2" height="1" fill={o1.primary} />
            <rect x="3" y="21" width="3" height="2" fill={o1.shoes} />
            <rect x="8" y="21" width="3" height="2" fill={o1.shoes} />
          </>
        )}
      </g>

      {/* === PARTNER 2 — STARDEW VALLEY STYLE BRIDE (14x24) === */}
      <g transform={`translate(${girlX}, ${baseY + girlShiftY})`}>
        {/* Flowing translucent wedding veil behind hair */}
        <rect x="0" y="4" width="2" height="13" fill={o2.accent} opacity="0.82" />
        <rect x="12" y="4" width="2" height="13" fill={o2.accent} opacity="0.82" />

        {/* Hair silhouette outline */}
        <rect x="3" y="0" width="8" height="1" fill={outline} />
        <rect x="2" y="1" width="10" height="2" fill={outline} />
        <rect x="1" y="3" width="12" height="9" fill={outline} />

        {/* Layered 3-tone Stardew bride hair + cascading side locks */}
        <rect x="3" y="1" width="8" height="4" fill={h2.base} />
        <rect x="2" y="2" width="10" height="4" fill={h2.base} />
        <rect x="2" y="6" width="2" height="5" fill={h2.base} />
        <rect x="10" y="6" width="2" height="5" fill={h2.base} />
        {/* Glossy Stardew hair crown highlight */}
        <rect x="4" y="2" width="6" height="1" fill={h2.highlight} />
        <rect x="3" y="3" width="2" height="1" fill={h2.highlight} />
        <rect x="9" y="3" width="2" height="1" fill={h2.highlight} />
        {/* Side lock depth shading */}
        <rect x="2" y="8" width="1" height="3" fill={h2.shade} />
        <rect x="11" y="8" width="1" height="3" fill={h2.shade} />

        {/* Delicate pixel pearl & gold tiara */}
        <rect x="4" y="0" width="6" height="1" fill="#FFFDF9" />
        <rect x="6" y="-1" width="2" height="1" fill="#FBE5B8" />

        {/* Face with Stardew soft hairline & chin shade */}
        <rect x="3" y="5" width="8" height="5" fill={s2.base} />
        <rect x="4" y="5" width="6" height="1" fill={s2.shade} opacity="0.55" />
        <rect x="4" y="9" width="6" height="1" fill={s2.shade} />
        <rect x="4" y="10" width="6" height="1" fill={outline} />

        {/* Expressive 2px-tall Stardew eyes with white sclera & blush */}
        {moment === 'blush' || isBlink ? (
          <>
            <rect x="4" y="7" width="2" height="1" fill={outline} />
            <rect x="8" y="7" width="2" height="1" fill={outline} />
            <rect x="3" y="8" width="2" height="1" fill="#F27C8E" />
            <rect x="9" y="8" width="2" height="1" fill="#F27C8E" />
          </>
        ) : (
          <>
            <rect x="4" y="6" width="1" height="2" fill="#FFFDF9" />
            <rect x="5" y="6" width="1" height="2" fill={outline} />
            <rect x="9" y="6" width="1" height="2" fill="#FFFDF9" />
            <rect x="8" y="6" width="1" height="2" fill={outline} />
            <rect x="3" y="8" width="1" height="1" fill={extraBlush ? '#F27C8E' : s2.blush} />
            <rect x="10" y="8" width="1" height="1" fill={extraBlush ? '#F27C8E' : s2.blush} />
          </>
        )}

        {/* Outlined gown bodice / kebaya */}
        <rect x="3" y="11" width="8" height="4" fill={outline} />
        <rect x="5" y="11" width="4" height="1" fill={s2.shade} />
        <rect x="4" y="12" width="6" height="3" fill={o2.primary} />
        <rect x="5" y="12" width="4" height="1" fill={o2.accent} />
        <rect x="4" y="14" width="6" height="1" fill={o2.secondary} />

        {/* Inner left arm reaching to hold hands */}
        <rect x="0" y={moment === 'dance' ? 11 : 12} width="3" height="3" fill={outline} />
        <rect x="0" y={moment === 'dance' ? 12 : 13} width="3" height="1" fill={s2.base} />

        {/* Outer right arm + bouquet / sparkler / pet */}
        {moment === 'lantern' ? (
          <>
            <rect x="11" y="6" width="3" height="6" fill={outline} />
            <rect x="12" y="7" width="1" height="4" fill={s2.base} />
            <rect x="12" y="3" width="1" height="4" fill="#B59B82" />
            <rect x="11" y="0" width="3" height="3" fill={beat === 1 ? '#FFF3B8' : '#FFD46B'} />
          </>
        ) : moment === 'pet' ? (
          <>
            <rect x="11" y="12" width="4" height="3" fill={outline} />
            <rect x="11" y="13" width="3" height="1" fill={s2.base} />
          </>
        ) : (
          <>
            <rect x="11" y="11" width="2" height="5" fill={outline} />
            <rect x="11" y="12" width="1" height="3" fill={s2.base} />
            {/* Stardew pixel flower bouquet */}
            <rect x="10" y="13" width="3" height="2" fill="#E36D82" />
            <rect x="11" y="12" width="1" height="1" fill="#FDE4B6" />
            <rect x="10" y="15" width="3" height="1" fill="#638C5C" />
          </>
        )}

        {/* Flared Stardew A-line gown skirt with outline & pleated shading */}
        <rect x="2" y="15" width="10" height="3" fill={outline} />
        <rect
          x={moment === 'dance' && beat === 1 ? 0 : 1}
          y="17"
          width="12"
          height="6"
          fill={outline}
        />
        <rect x="3" y="15" width="8" height="2" fill={o2.primary} />
        <rect
          x={moment === 'dance' && beat === 1 ? 1 : 2}
          y="17"
          width="10"
          height="5"
          fill={o2.primary}
        />
        {/* Vertical skirt pleat shadows + hem trim */}
        <rect x="4" y="17" width="1" height="5" fill={o2.secondary} />
        <rect x="9" y="17" width="1" height="5" fill={o2.secondary} />
        <rect
          x={moment === 'dance' && beat === 1 ? 1 : 2}
          y="21"
          width="10"
          height="1"
          fill={o2.secondary}
        />
        {/* Dainty shoes peeking at bottom */}
        <rect x="4" y="22" width="2" height="1" fill={o2.shoes} />
        <rect x="8" y="22" width="2" height="1" fill={o2.shoes} />
      </g>

      {/* === CLASPED HANDS + GOLDEN RING SPARKLE === */}
      {moment !== 'vow' && (
        <g>
          <rect
            x={boyX + 13}
            y={baseY + boyShiftY + (moment === 'dance' ? 11 : 12)}
            width="3"
            height="3"
            fill={outline}
          />
          <rect
            x={boyX + 13}
            y={baseY + boyShiftY + (moment === 'dance' ? 12 : 13)}
            width="2"
            height="1"
            fill={s1.base}
          />
          <rect
            x={boyX + 14}
            y={baseY + girlShiftY + (moment === 'dance' ? 12 : 13)}
            width="2"
            height="1"
            fill={s2.base}
          />
          <rect
            x={boyX + 14}
            y={baseY + boyShiftY + (moment === 'dance' ? 11 : 12)}
            width="1"
            height="1"
            fill="#FFE07A"
          />
        </g>
      )}

      {/* === MOMENT-SPECIFIC EXPRESSIVE EFFECTS === */}
      {moment === 'gaze' && (
        <PixelHeart x={77} y={24 - (tick % 6 < 3 ? 1 : 0)} color="#FFE6EE" />
      )}

      {moment === 'vow' && (
        <>
          <PixelHeart x={76} y={23 - (tick % 4)} color="#FF9EB5" />
          <PixelHeart x={84} y={26 - ((tick + 2) % 4)} color="#FFE0E8" />
        </>
      )}

      {moment === 'blush' && (
        <>
          <PixelHeart x={76} y={21 - (tick % 5)} color="#FF8FA8" />
          <PixelHeart x={68} y={25 - ((tick + 2) % 5)} color="#FFD1DC" />
          <PixelHeart x={85} y={24 - ((tick + 3) % 5)} color="#FF8FA8" />
        </>
      )}

      {moment === 'dance' && (
        <>
          <PixelMusicNote x={63 + danceSwayX} y={22 - (tick % 5)} />
          <PixelMusicNote x={90 + danceSwayX} y={25 - ((tick + 2) % 5)} color="#FFD6E4" />
        </>
      )}

      {moment === 'lantern' && (
        <>
          <PixelSkyLantern x={42} y={22 - (tick % 16)} glow={beat === 0} />
          <PixelSkyLantern x={78} y={18 - ((tick + 6) % 16)} glow={beat === 1} />
          <PixelSkyLantern x={114} y={24 - ((tick + 11) % 16)} glow={beat === 0} />
        </>
      )}
    </g>
  );
}

const EMOTE_ACTIONS: Array<{ id: RomanticEmote; icon: string; label: string; banner: string }> = [
  { id: 'blush', icon: '♥', label: 'Kiss', banner: '♥ Sweet Moment ♥' },
  { id: 'dance', icon: '♪', label: 'Dance', banner: '♪ First Dance ♪' },
  { id: 'lantern', icon: '✦', label: 'Lanterns', banner: '✦ Make a Wish ✦' },
  { id: 'pet', icon: '★', label: 'Pet', banner: '♥ Happy Companion ♥' },
];

export function PixelScene({
  theme,
  appearance,
  compact = false,
  animated = false,
  progressPercent = 0,
  daysUntil = null,
}: PixelSceneProps) {
  const [tick, setTick] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [activeEmote, setActiveEmote] = useState<RomanticEmote | null>(null);
  const [dayPeriod, setDayPeriod] = useState<DayPeriod>(() => getDayPeriod(new Date()));
  const emoteTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Refresh real-time time-of-day sky ambience periodically
  useEffect(() => {
    if (!animated) return;
    const id = window.setInterval(() => {
      setDayPeriod(getDayPeriod(new Date()));
    }, 5 * 60_000);
    return () => window.clearInterval(id);
  }, [animated]);

  const isRunning = animated && !reducedMotion;

  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setTick((prev) => (prev + 1) % LOOP_TICKS);
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [isRunning]);

  useEffect(() => {
    return () => {
      if (emoteTimerRef.current !== null) {
        window.clearTimeout(emoteTimerRef.current);
      }
    };
  }, []);

  function triggerEmote(emote: RomanticEmote) {
    setActiveEmote(emote);
    if (emoteTimerRef.current !== null) {
      window.clearTimeout(emoteTimerRef.current);
    }
    emoteTimerRef.current = window.setTimeout(() => {
      setActiveEmote(null);
    }, EMOTE_DURATION_MS);
  }

  function handleSceneTap() {
    if (!animated) return;
    const cycle: RomanticEmote[] = ['blush', 'dance', 'lantern', 'pet'];
    const nextIdx = activeEmote ? (cycle.indexOf(activeEmote) + 1) % cycle.length : 0;
    triggerEmote(cycle[nextIdx]);
  }

  // Determine current romantic moment (user emote overrides ambient cycle)
  let moment: RomanticMoment = 'gaze';
  if (activeEmote) {
    moment = activeEmote;
  } else if (isRunning) {
    if (tick < 24) moment = 'gaze';
    else if (tick < 48) moment = 'vow';
    else if (tick < 72) moment = 'dance';
    else moment = 'lantern';
  }

  const clampedProgress = Math.max(0, Math.min(100, Math.round(progressPercent)));
  const worldTier = compact ? 1 : getWorldTier(clampedProgress, daysUntil);
  const companion = appearance.companion ?? 'none';
  const stepFrame = Math.floor(tick / 2) % 2;

  // Contextual romantic banner pill (shown on emote or periodic ambient milestone)
  let bannerText: string | null = null;
  if (animated) {
    if (activeEmote) {
      const cfg = EMOTE_ACTIONS.find((a) => a.id === activeEmote);
      if (activeEmote === 'pet' && companion !== 'none') {
        const compLabel =
          PIXEL_COMPANIONS.find((c) => c.id === companion)?.label ??
          `${companion[0].toUpperCase()}${companion.slice(1)}`;
        bannerText = `♥ Happy ${compLabel} ♥`;
      } else {
        bannerText = cfg?.banner ?? null;
      }
    } else if (isRunning && tick >= 28 && tick < 46) {
      if (daysUntil === 0) {
        bannerText = '✦ Happy Wedding Day! ✦';
      } else if (typeof daysUntil === 'number' && daysUntil > 0) {
        bannerText = `♥ ${daysUntil} ${daysUntil === 1 ? 'day' : 'days'} to forever ♥`;
      } else {
        bannerText = '♥ Forever Starts Here ♥';
      }
    } else if (isRunning && tick >= 74 && tick < 92) {
      bannerText =
        worldTier === 4
          ? '✦ Dream Wedding Ready! ✦'
          : `✦ ${clampedProgress}% Planned · Wish Lanterns ✦`;
    }
  }

  return (
    <div
      className={compact ? 'pixel-scene-wrap pixel-scene-compact' : 'pixel-scene-wrap'}
      data-moment={moment}
      data-world-tier={worldTier}
      data-day-period={dayPeriod}
    >
      {bannerText && (
        <div className="pixel-loot-banner" role="status" aria-live="polite">
          <span>{bannerText}</span>
        </div>
      )}

      <div
        className="pixel-scene-stage"
        onClick={handleSceneTap}
        title={animated ? 'Tap for a romantic reaction' : undefined}
      >
        <svg
          viewBox="0 0 160 58"
          preserveAspectRatio="xMidYMax slice"
          shapeRendering="crispEdges"
          className="pixel-scene-svg"
          role="img"
          aria-label="Interactive romantic pixel art wedding couple scene"
        >
          {theme === 'sunset-beach' && (
            <>
              <rect x="0" y="0" width="160" height="10" fill="#5D263E" opacity="0.25" />
              <rect x="0" y="10" width="160" height="8" fill="#82394E" opacity="0.5" />
              <rect x="0" y="18" width="160" height="7" fill="#B55B5F" opacity="0.72" />
              <rect x="0" y="25" width="160" height="8" fill="#D88374" />
              <rect x="0" y="33" width="160" height="4" fill="#EBB493" />
              <rect x="110" y="23" width="12" height="2" fill="#FDE0B8" />
              <rect x="107" y="25" width="18" height="2" fill="#FCE6C3" />
              <rect x="105" y="27" width="22" height="3" fill="#FFF0D6" />
              <rect x="103" y="30" width="26" height="5" fill="#FBE0BA" />
              <rect x="0" y="35" width="160" height="7" fill="#6D536D" />
              <rect x="0" y="37" width="160" height="2" fill="#8A657A" />
              <rect x="0" y="40" width="160" height="2" fill="#5A4561" />
              <rect x="108" y="36" width="16" height="1" fill="#FBE5C4" opacity="0.9" />
              <rect x="111" y="38" width="12" height="1" fill="#F8D2AA" opacity="0.85" />
              <rect x="0" y="42" width="160" height="2" fill="#F2DEC9" />
              <rect x="18" y="43" width="20" height="1" fill="#FFF5E8" />
              <rect x="68" y="42" width="26" height="1" fill="#FFF5E8" />
              <rect x="118" y="43" width="22" height="1" fill="#FFF5E8" />
              <rect x="0" y="44" width="160" height="5" fill="#DFB89B" />
              <rect x="0" y="49" width="160" height="9" fill="#CFA184" />
            </>
          )}

          {theme === 'starlight-garden' && (
            <>
              <rect x="0" y="0" width="160" height="19" fill="#212340" opacity="0.35" />
              <rect x="0" y="19" width="160" height="16" fill="#3B3F6B" opacity="0.7" />
              <rect x="0" y="33" width="160" height="5" fill="#5D608C" />
              <rect x="0" y="36" width="160" height="8" fill="#394E43" />
              <rect x="6" y="32" width="24" height="4" fill="#394E43" />
              <rect x="128" y="31" width="26" height="5" fill="#394E43" />
              <rect x="0" y="44" width="160" height="14" fill="#647B63" />
              <rect x="22" y="45" width="116" height="13" fill="#D5CCB9" />
              <rect x="22" y="45" width="116" height="1" fill="#EBE3D3" />
            </>
          )}

          {theme === 'sakura-dusk' && (
            <>
              <rect x="0" y="0" width="160" height="15" fill="#5A2846" opacity="0.3" />
              <rect x="0" y="15" width="160" height="12" fill="#9A4D6D" opacity="0.65" />
              <rect x="0" y="27" width="160" height="11" fill="#E39BAE" />
              <rect x="0" y="34" width="60" height="6" fill="#7D4963" />
              <rect x="45" y="32" width="75" height="8" fill="#6A3B54" />
              <rect x="105" y="35" width="55" height="5" fill="#7D4963" />
              <rect x="0" y="12" width="22" height="6" fill="#F7C6D4" />
              <rect x="4" y="18" width="14" height="4" fill="#EBA6BA" />
              <rect x="136" y="10" width="24" height="7" fill="#F7C6D4" />
              <rect x="142" y="17" width="18" height="4" fill="#EBA6BA" />
              <rect x="0" y="40" width="160" height="4" fill="#B57B8A" />
              <rect x="0" y="44" width="160" height="14" fill="#E4D2CB" />
              <rect x="0" y="44" width="160" height="1" fill="#F7EAE4" />
            </>
          )}

          {theme === 'ivory-terrace' && (
            <>
              <rect x="0" y="0" width="160" height="17" fill="#5A2F35" opacity="0.28" />
              <rect x="0" y="17" width="160" height="12" fill="#9E5B52" opacity="0.65" />
              <rect x="0" y="29" width="160" height="9" fill="#DF9F74" />
              <rect x="0" y="39" width="160" height="2" fill="#EDE1D2" />
              <rect x="0" y="41" width="160" height="3" fill="#C9B49F" />
              <rect x="0" y="44" width="160" height="14" fill="#E8D8C6" />
              <rect x="0" y="49" width="160" height="1" fill="#D4C0AA" />
              <rect x="40" y="44" width="1" height="14" fill="#D4C0AA" />
              <rect x="80" y="44" width="1" height="14" fill="#D4C0AA" />
              <rect x="120" y="44" width="1" height="14" fill="#D4C0AA" />
            </>
          )}

          {theme === 'midnight-ballroom' && (
            <>
              <rect x="0" y="0" width="160" height="35" fill="#1A172D" />
              <rect x="0" y="35" width="160" height="9" fill="#292442" />
              {[16, 62, 108].map((wx) => (
                <g key={wx}>
                  <rect x={wx} y="7" width="36" height="28" fill="#252B52" />
                  <rect x={wx + 2} y="9" width="32" height="24" fill="#1C2244" />
                  <rect x={wx + 17} y="9" width="2" height="24" fill="#3D365C" />
                  <rect x={wx + 2} y="20" width="32" height="1" fill="#3D365C" />
                </g>
              ))}
              {[34, 80, 126].map((cx) => (
                <g key={cx}>
                  <rect x={cx} y="0" width="2" height="5" fill="#D9B670" />
                  <rect x={cx - 6} y="5" width="14" height="2" fill="#D9B670" />
                  <rect x={cx - 4} y="7" width="10" height="2" fill="#F8E7B9" />
                </g>
              ))}
              <rect x="0" y="44" width="160" height="14" fill="#2B243D" />
              <rect x="26" y="45" width="108" height="13" fill="#5D243C" />
              <rect x="26" y="45" width="108" height="1" fill="#E8C67B" />
            </>
          )}

          {theme === 'emerald-forest' && (
            <>
              <rect x="0" y="0" width="160" height="17" fill="#162E27" />
              <rect x="0" y="17" width="160" height="16" fill="#23473B" />
              <rect x="0" y="33" width="160" height="11" fill="#325F4D" />
              {[6, 26, 48, 108, 128, 146].map((tx) => (
                <g key={tx}>
                  <rect x={tx + 4} y="15" width="2" height="4" fill="#1A382E" />
                  <rect x={tx + 2} y="19" width="6" height="5" fill="#1A382E" />
                  <rect x={tx} y="24" width="10" height="7" fill="#1A382E" />
                  <rect x={tx - 1} y="31" width="12" height="8" fill="#152E26" />
                  <rect x={tx + 4} y="39" width="2" height="5" fill="#3D2B22" />
                </g>
              ))}
              <rect x="0" y="44" width="160" height="14" fill="#2D523F" />
              <rect x="18" y="45" width="124" height="13" fill="#B99672" />
              <rect x="18" y="45" width="124" height="1" fill="#D9BC9A" />
              <rect x="18" y="49" width="124" height="1" fill="#9A7856" />
              <rect x="18" y="53" width="124" height="1" fill="#9A7856" />
            </>
          )}

          {theme === 'autumn-vineyard' && (
            <>
              <rect x="0" y="0" width="160" height="13" fill="#4D241E" opacity="0.4" />
              <rect x="0" y="13" width="160" height="11" fill="#8E412D" opacity="0.7" />
              <rect x="0" y="24" width="160" height="12" fill="#D88147" />
              <rect x="116" y="19" width="14" height="14" fill="#FDE1A6" opacity="0.9" />
              <rect x="119" y="22" width="8" height="8" fill="#FFF3D4" />
              <rect x="0" y="32" width="66" height="12" fill="#7C3C28" />
              <rect x="44" y="30" width="76" height="14" fill="#633223" />
              <rect x="104" y="33" width="56" height="11" fill="#7C3C28" />
              <rect x="0" y="13" width="20" height="9" fill="#C95A2E" />
              <rect x="4" y="22" width="12" height="4" fill="#E39742" />
              <rect x="138" y="11" width="22" height="10" fill="#B94B2A" />
              <rect x="142" y="21" width="16" height="4" fill="#E59A43" />
              <rect x="0" y="44" width="160" height="14" fill="#D8BEA0" />
              <rect x="0" y="44" width="160" height="1" fill="#EFE0CC" />
            </>
          )}

          {theme === 'coastal-cliff' && (
            <>
              <rect x="0" y="0" width="160" height="13" fill="#2A5B8A" />
              <rect x="0" y="13" width="160" height="12" fill="#518BBA" />
              <rect x="0" y="25" width="160" height="9" fill="#96C6E0" />
              <rect x="0" y="34" width="160" height="7" fill="#2E749E" />
              <rect x="0" y="36" width="160" height="2" fill="#3E8AB5" />
              <rect x="24" y="35" width="10" height="1" fill="#BCE4F5" />
              <rect x="126" y="35" width="12" height="1" fill="#BCE4F5" />
              <rect x="0" y="40" width="160" height="2" fill="#FAF6F0" />
              <rect x="0" y="42" width="160" height="2" fill="#DCD3C8" />
              {[10, 30, 50, 110, 130, 150].map((px) => (
                <rect key={px} x={px} y="38" width="3" height="6" fill="#FAF6F0" />
              ))}
              <rect x="0" y="44" width="160" height="14" fill="#EFE7DC" />
              <rect x="0" y="44" width="160" height="1" fill="#FFFFFF" />
            </>
          )}

          {/* Real-Time Sky Ambience Layer */}
          {!compact && <TimeOfDayAmbience period={dayPeriod} tick={tick} />}

          {/* Progress-Reactive Living Wedding World */}
          {!compact && <ProgressWorldDecor tier={worldTier} tick={tick} />}

          {/* Expressive Romantic Couple Holding Hands & Performing Mini-Moments */}
          <RomanticCouple appearance={appearance} moment={moment} tick={tick} />

          {/* Bride Companion beside the couple (reacts happily to Pet & Dance!) */}
          <PixelCompanionGroup
            companion={companion}
            x={99}
            y={companion === 'eagle' ? 30 : 40}
            stepFrame={stepFrame}
            walking={moment === 'pet' || moment === 'dance' || moment === 'lantern'}
            facingLeft
          />
          {moment === 'pet' && (
            <PixelHeart x={102} y={31 - (tick % 4)} color="#FF96B0" />
          )}
        </svg>
      </div>

      {/* Tap-to-Trigger Romantic Studio Controls (Home main view only) */}
      {animated && !compact && (
        <div className="pixel-emote-bar" role="toolbar" aria-label="Couple reactions">
          {EMOTE_ACTIONS.map((action) => (
            <button
              key={action.id}
              type="button"
              className={`pixel-emote-btn ${activeEmote === action.id ? 'active' : ''}`}
              aria-pressed={activeEmote === action.id}
              onClick={() => triggerEmote(action.id)}
            >
              <span aria-hidden="true">{action.icon}</span>
              <span>{action.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
