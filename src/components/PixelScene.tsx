import { useEffect, useRef, useState } from 'react';
import { COMPANION_I18N } from '../i18n/translations';
import { useI18n } from '../i18n/I18nContext';
import type { CoupleAppearance, SceneLighting, SceneTheme } from '../types/wedding';
import { PixelCompanionGroup } from './PixelCompanions';
import { SmoothWeddingCharacter } from './PixelCoupleSprites';
import { SKIN_COLORS } from './pixelPalette';

export type RomanticEmote =
  | 'blush'
  | 'hug'
  | 'dance'
  | 'propose'
  | 'lantern'
  | 'fireworks'
  | 'toast'
  | 'pet';

type RomanticMoment = 'gaze' | RomanticEmote;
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
const EMOTE_DURATION_MS = 4200;

function getDayPeriod(date: Date, lighting?: SceneLighting): DayPeriod {
  if (lighting === 'morning') return 'morning';
  if (lighting === 'sunset') return 'dusk';
  if (lighting === 'starry') return 'night';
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

function SmoothHeart({
  x,
  y,
  scale = 1,
  color = '#FF9EB5',
}: {
  x: number;
  y: number;
  scale?: number;
  color?: string;
}) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`} shapeRendering="geometricPrecision">
      <path
        d="M3.2,5.6 C3.2,5.6 0.4,3.7 0.4,1.9 C0.4,0.9 1.2,0.3 2.1,0.3 C2.7,0.3 3.1,0.7 3.2,1.1 C3.3,0.7 3.7,0.3 4.3,0.3 C5.2,0.3 6.0,0.9 6.0,1.9 C6.0,3.7 3.2,5.6 3.2,5.6 Z"
        fill={color}
        stroke="#FFFFFF"
        strokeOpacity="0.45"
        strokeWidth="0.35"
      />
    </g>
  );
}

function SmoothMusicNote({
  x,
  y,
  color = '#FFE9A8',
}: {
  x: number;
  y: number;
  color?: string;
}) {
  return (
    <g transform={`translate(${x}, ${y})`} shapeRendering="geometricPrecision">
      <path d="M2.4,0.5 L5.6,0 L5.6,1.1 L2.4,1.6 Z" fill={color} />
      <rect x="2.1" y="0.6" width="0.85" height="4.2" rx="0.3" fill={color} />
      <rect x="4.85" y="0.2" width="0.85" height="3.8" rx="0.3" fill={color} />
      <ellipse cx="1.6" cy="4.9" rx="1.2" ry="0.85" fill={color} />
      <ellipse cx="4.35" cy="4.2" rx="1.15" ry="0.8" fill={color} />
    </g>
  );
}

function SmoothSparkle({
  x,
  y,
  size = 2.6,
  color = '#FFF4BF',
}: {
  x: number;
  y: number;
  size?: number;
  color?: string;
}) {
  const half = size / 2;
  return (
    <path
      d={`M${x},${y - size} L${x + half * 0.45},${y - half * 0.45} L${x + size},${y} L${x + half * 0.45},${y + half * 0.45} L${x},${y + size} L${x - half * 0.45},${y + half * 0.45} L${x - size},${y} L${x - half * 0.45},${y - half * 0.45} Z`}
      fill={color}
      shapeRendering="geometricPrecision"
    />
  );
}

function SkyLantern({ x, y, glow }: { x: number; y: number; glow: boolean }) {
  return (
    <g transform={`translate(${x}, ${y})`} shapeRendering="geometricPrecision">
      <circle cx="2.5" cy="3.2" r="4.8" fill="#FFE08A" opacity={glow ? '0.24' : '0.13'} />
      <rect x="0.6" y="0.6" width="3.8" height="4.6" rx="1.2" fill="#FFBE63" stroke="#D97834" strokeWidth="0.35" />
      <rect x="1.4" y="1.7" width="2.2" height="2.6" rx="0.7" fill="#FFF3BD" />
      <rect x="1.5" y="5.1" width="2.0" height="0.7" rx="0.2" fill="#C96B2B" />
    </g>
  );
}

function SkyFirework({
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
  const phase = frame % 7;
  if (phase === 0) {
    return <circle cx={x} cy={y} r="1.4" fill="#FFF8DC" />;
  }
  if (phase <= 4) {
    const r = phase * 2.4;
    const opacity = phase === 4 ? 0.55 : 0.95;
    const angles = [0, 45, 90, 135, 180, 225, 270, 315];
    return (
      <g opacity={opacity} shapeRendering="geometricPrecision">
        {angles.map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const x1 = x + Math.cos(rad) * (r * 0.45);
          const y1 = y + Math.sin(rad) * (r * 0.45);
          const x2 = x + Math.cos(rad) * r;
          const y2 = y + Math.sin(rad) * r;
          return (
            <line
              key={deg}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={deg % 90 === 0 ? color : '#FFF5D6'}
              strokeWidth="0.95"
              strokeLinecap="round"
            />
          );
        })}
      </g>
    );
  }
  return (
    <g fill="#FFF5D6" opacity="0.45">
      <circle cx={x - 6} cy={y - 3} r="0.7" />
      <circle cx={x + 7} cy={y - 2} r="0.7" />
      <circle cx={x - 5} cy={y + 5} r="0.7" />
      <circle cx={x + 6} cy={y + 6} r="0.7" />
    </g>
  );
}

function TimeOfDayAmbience({ period, tick }: { period: DayPeriod; tick: number }) {
  const drift = Math.floor(tick / 4) % 24;

  if (period === 'night') {
    return (
      <g shapeRendering="geometricPrecision">
        <rect x="0" y="0" width="220" height="46" fill="#0F1029" opacity="0.24" />
        {/* Soft crescent moon */}
        <g transform="translate(22, 10)">
          <circle cx="4" cy="4" r="3.6" fill="#FFF3C8" />
          <circle cx="5.6" cy="3.1" r="3.1" fill="#1F2242" opacity="0.82" />
        </g>
        {/* Twinkling stars */}
        <g fill="#FFF7D6">
          <circle cx="48" cy="12" r="0.8" opacity={tick % 4 < 2 ? '0.95' : '0.35'} />
          <circle cx="78" cy="9" r="1.0" opacity={tick % 6 < 3 ? '0.9' : '0.3'} />
          <circle cx="144" cy="11" r="0.85" opacity={tick % 5 < 2 ? '0.95' : '0.4'} />
          <circle cx="176" cy="15" r="0.95" opacity={tick % 4 >= 2 ? '0.95' : '0.35'} />
          <circle cx="198" cy="9" r="0.8" opacity={tick % 6 >= 3 ? '0.9' : '0.3'} />
        </g>
      </g>
    );
  }

  if (period === 'morning') {
    return (
      <g shapeRendering="geometricPrecision">
        <rect x="0" y="0" width="220" height="32" fill="#FFE7C4" opacity="0.12" />
        <g stroke="#FFF4E6" strokeWidth="0.9" fill="none" opacity="0.72" transform={`translate(${drift}, 0)`}>
          <path d="M24,13 Q26,11 28,13 Q30,11 32,13" strokeLinecap="round" />
          <path d="M156,11 Q158,9 160,11 Q162,9 164,11" strokeLinecap="round" />
        </g>
      </g>
    );
  }

  if (period === 'afternoon') {
    return (
      <g fill="#FFFDF9" opacity="0.32" transform={`translate(${Math.floor(drift / 2)}, 0)`} shapeRendering="geometricPrecision">
        <rect x="24" y="12" width="18" height="3.2" rx="1.6" />
        <rect x="28" y="9.5" width="10" height="3.2" rx="1.6" />
        <rect x="160" y="14" width="20" height="3.2" rx="1.6" />
        <rect x="165" y="11.5" width="10" height="3.2" rx="1.6" />
      </g>
    );
  }

  return <rect x="0" y="16" width="220" height="30" fill="#FF9E7A" opacity="0.13" />;
}

function ProgressWorldDecor({
  tier,
  tick,
}: {
  tier: 1 | 2 | 3 | 4;
  tick: number;
}) {
  const glow = tick % 4 < 2;
  const petalDrop = tick % 20;

  return (
    <g shapeRendering="geometricPrecision">
      {/* Tier 1+: Soft fairy light garland */}
      <path
        d="M12,24 Q110,31 208,24"
        fill="none"
        stroke="#3D2030"
        strokeOpacity="0.28"
        strokeWidth="0.7"
      />
      {[28, 52, 76, 144, 168, 192].map((lx, idx) => {
        const ly = idx === 0 || idx === 5 ? 25.6 : idx === 1 || idx === 4 ? 27.2 : 28.4;
        return (
          <g key={lx}>
            <circle cx={lx} cy={ly} r="2.6" fill="#FFE8A3" opacity="0.18" />
            <circle
              cx={lx}
              cy={ly}
              r="1.1"
              fill={(idx + (glow ? 1 : 0)) % 2 === 0 ? '#FFE8A3' : '#FFD1A6'}
            />
          </g>
        );
      })}

      {/* Tier 2+: Romantic floral wedding arch framing the couple */}
      {tier >= 2 && (
        <g>
          <path
            d="M84,67 L84,39 C84,33 136,33 136,39 L136,67"
            fill="none"
            stroke="#F7ECE0"
            strokeOpacity="0.9"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M85.2,67 L85.2,39.5 C85.2,34.5 134.8,34.5 134.8,39.5 L134.8,67"
            fill="none"
            stroke="#DBC7B4"
            strokeOpacity="0.55"
            strokeWidth="0.8"
          />
          {/* Corner florals */}
          <ellipse cx="85" cy="37" rx="5.2" ry="3.2" fill="#5D8259" />
          <ellipse cx="135" cy="37" rx="5.2" ry="3.2" fill="#5D8259" />
          <ellipse cx="110" cy="34.5" rx="7.5" ry="2.6" fill="#5D8259" />
          <circle cx="83.5" cy="36.5" r="1.6" fill="#F4A8B8" />
          <circle cx="87.2" cy="38.2" r="1.3" fill="#FFE7B3" />
          <circle cx="136.5" cy="36.5" r="1.6" fill="#F4A8B8" />
          <circle cx="132.8" cy="38.2" r="1.3" fill="#FFE7B3" />
          <circle cx="110" cy="34.2" r="1.7" fill="#F9C5D1" />
          <circle cx="106.5" cy="34.8" r="1.2" fill="#FFF0C4" />
          <circle cx="113.5" cy="34.8" r="1.2" fill="#FFF0C4" />
        </g>
      )}

      {/* Tier 3+: Aisle candles & drifting petals */}
      {tier >= 3 && (
        <g>
          {[68, 75, 145, 152].map((cx, i) => (
            <g key={cx}>
              <rect x={cx - 1} y="62.5" width="2.2" height="4.5" rx="0.5" fill="#FFF5E8" />
              <circle cx={cx + 0.1} cy="61.5" r="2.2" fill="#FFD573" opacity="0.24" />
              <ellipse
                cx={cx + 0.1}
                cy={glow && i % 2 === 0 ? 61.1 : 61.5}
                rx="0.85"
                ry="1.1"
                fill="#FFE082"
              />
            </g>
          ))}
          <ellipse cx={46 + petalDrop} cy={34 + (petalDrop % 14)} rx="1.3" ry="0.7" fill="#FFD6E0" opacity="0.85" />
          <ellipse cx={174 - petalDrop} cy={32 + ((petalDrop + 6) % 14)} rx="1.3" ry="0.7" fill="#FFE9A3" opacity="0.85" />
        </g>
      )}

      {/* Tier 4: Celebratory sky fireworks */}
      {tier >= 4 && (
        <g>
          <SkyFirework x={46} y={20} frame={Math.floor(tick / 2)} color="#FFE08C" />
          <SkyFirework x={174} y={19} frame={Math.floor(tick / 2) + 3} color="#FFB8CC" />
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
  const s1 = SKIN_COLORS[appearance.partner1Skin ?? 'warm'] ?? SKIN_COLORS.warm;
  const s2 = SKIN_COLORS[appearance.partner2Skin ?? 'warm'] ?? SKIN_COLORS.warm;

  const beat = Math.floor(tick / 3) % 2;
  const isBlink = moment !== 'blush' && moment !== 'hug' && tick % 28 === 0;
  const danceSwayX = moment === 'dance' ? (tick % 8 < 4 ? -2.2 : 2.2) : 0;
  const danceBobY = moment === 'dance' && tick % 4 < 2 ? -1 : 0;

  const isHug = moment === 'hug';
  const isClose = moment === 'blush' || moment === 'dance' || isHug;
  const boyX = (isHug ? 95.8 : isClose ? 94.2 : 92.4) + danceSwayX;
  const girlX = (isHug ? 108.2 : isClose ? 109.8 : 111.6) + danceSwayX;
  const baseY = 43.2;

  const boyShiftY = moment === 'pet' ? 0.8 : moment === 'propose' ? 1.2 : danceBobY;
  const girlShiftY = moment === 'pet' ? 0.8 : danceBobY;

  const p1Expression =
    moment === 'blush' || moment === 'hug'
      ? 'blush'
      : moment === 'toast' || moment === 'dance'
        ? 'happy'
        : moment === 'fireworks'
          ? 'awe'
          : isBlink
            ? 'blink'
            : 'normal';

  const p2Expression =
    moment === 'blush' || moment === 'hug' || moment === 'propose'
      ? 'blush'
      : moment === 'toast' || moment === 'dance'
        ? 'happy'
        : moment === 'fireworks'
          ? 'awe'
          : isBlink
            ? 'blink'
            : 'normal';

  const p1Pose =
    moment === 'hug'
      ? 'hug'
      : moment === 'dance'
        ? 'dance'
        : moment === 'propose'
          ? 'propose'
          : moment === 'lantern'
            ? 'lantern'
            : moment === 'toast'
              ? 'toast'
              : moment === 'pet'
                ? 'pet'
                : 'hold';

  const p2Pose =
    moment === 'hug'
      ? 'hug'
      : moment === 'dance'
        ? 'dance'
        : moment === 'lantern'
          ? 'lantern'
          : moment === 'toast'
            ? 'toast'
            : moment === 'pet'
              ? 'pet'
              : 'hold';

  const confettiOffsets = [
    { dx: -14, dy: 0, color: '#FFE082' },
    { dx: -5, dy: 4, color: '#FF9EB5' },
    { dx: 6, dy: 2, color: '#A8E6CF' },
    { dx: 15, dy: 5, color: '#FFE082' },
    { dx: 0, dy: 7, color: '#FFB8CC' },
  ];

  return (
    <g shapeRendering="geometricPrecision">
      {/* Warm hug aura behind couple */}
      {isHug && (
        <ellipse
          cx="110"
          cy={baseY + 13}
          rx={19 + (beat === 0 ? 1.2 : 0)}
          ry={15 + (beat === 0 ? 1 : 0)}
          fill="#FFD4E2"
          opacity="0.28"
        />
      )}

      {/* Soft anti-aliased oval ground shadow */}
      <ellipse
        cx={(boyX + girlX + 16) / 2}
        cy={baseY + 24.7}
        rx="18"
        ry="2.2"
        fill="#241320"
        opacity="0.24"
      />

      {/* === PARTNER 1 (LEFT) === */}
      <g transform={`translate(${boyX}, ${baseY + boyShiftY})`}>
        <SmoothWeddingCharacter
          hair={appearance.partner1Hair}
          hairStyle={appearance.partner1HairStyle ?? 'textured'}
          skin={appearance.partner1Skin ?? 'warm'}
          outfit={appearance.partner1Outfit}
          accessory={appearance.partner1Accessory ?? 'bowtie-rose'}
          side="left"
          expression={p1Expression}
          pose={p1Pose}
          beat={beat}
        />
      </g>

      {/* === PARTNER 2 (RIGHT) === */}
      <g transform={`translate(${girlX}, ${baseY + girlShiftY})`}>
        <SmoothWeddingCharacter
          hair={appearance.partner2Hair}
          hairStyle={appearance.partner2HairStyle ?? 'long-flow'}
          skin={appearance.partner2Skin ?? 'warm'}
          outfit={appearance.partner2Outfit}
          accessory={appearance.partner2Accessory ?? 'tiara'}
          side="right"
          expression={p2Expression}
          pose={p2Pose}
          beat={beat}
        />
      </g>

      {/* === CLASPED HANDS + GOLDEN RING SPARKLE === */}
      {moment !== 'propose' && (
        <g>
          <circle
            cx={boyX + 14.4}
            cy={baseY + boyShiftY + (moment === 'dance' ? 12.2 : isHug ? 13.8 : 14.4)}
            r="1.05"
            fill={s1.base}
            stroke={s1.outline}
            strokeWidth="0.3"
          />
          <circle
            cx={girlX + 1.6}
            cy={baseY + girlShiftY + (moment === 'dance' ? 12.2 : isHug ? 13.8 : 14.4)}
            r="1.05"
            fill={s2.base}
            stroke={s2.outline}
            strokeWidth="0.3"
          />
          <circle
            cx={(boyX + 14.4 + girlX + 1.6) / 2}
            cy={baseY + boyShiftY + (moment === 'dance' ? 11.7 : 13.9)}
            r="0.65"
            fill="#FFE27A"
          />
        </g>
      )}

      {/* === MOMENT-SPECIFIC EXPRESSIVE EFFECTS (ALL COMFORTABLY IN y=18..41, NEVER CROPPED!) === */}
      {moment === 'gaze' && (
        <SmoothHeart x={106.8} y={35.5 - (tick % 6 < 3 ? 1.2 : 0)} scale={0.95} color="#FFE0EA" />
      )}

      {moment === 'blush' && (
        <>
          <SmoothHeart x={106.5} y={33 - (tick % 6) * 0.9} scale={1.15} color="#FF7D9C" />
          <SmoothHeart x={97} y={36.5 - ((tick + 2) % 6) * 0.8} scale={0.85} color="#FFC7D6" />
          <SmoothHeart x={116.5} y={35.5 - ((tick + 3) % 6) * 0.8} scale={0.9} color="#FF96B0" />
        </>
      )}

      {moment === 'hug' && (
        <>
          <SmoothHeart x={106.2} y={31.5 - (tick % 5) * 0.9} scale={1.25} color="#FF6F91" />
          <SmoothSparkle x={95} y={38 - (tick % 4)} size={2.2} color="#FFF0B8" />
          <SmoothSparkle x={125} y={37 - ((tick + 2) % 4)} size={2.2} color="#FFD4E2" />
        </>
      )}

      {moment === 'propose' && (
        <>
          <SmoothSparkle x={109.5} y={51.5 - (tick % 3) * 0.7} size={2.5} color="#FFF8D2" />
          <SmoothHeart x={107} y={33.5 - (tick % 5) * 0.8} scale={1.1} color="#FF88A4" />
          <SmoothSparkle x={118} y={37 - ((tick + 2) % 4)} size={2.0} color="#FFE599" />
        </>
      )}

      {moment === 'dance' && (
        <>
          <SmoothMusicNote x={92 + danceSwayX} y={33 - (tick % 5) * 0.8} color="#FFE9A8" />
          <SmoothMusicNote x={121 + danceSwayX} y={35.5 - ((tick + 2) % 5) * 0.8} color="#FFD6E4" />
        </>
      )}

      {moment === 'lantern' && (
        <>
          <SkyLantern x={56} y={33 - (tick % 16) * 0.9} glow={beat === 0} />
          <SkyLantern x={107} y={28 - ((tick + 6) % 16) * 0.8} glow={beat === 1} />
          <SkyLantern x={158} y={34 - ((tick + 11) % 16) * 0.9} glow={beat === 0} />
        </>
      )}

      {moment === 'fireworks' && (
        <>
          <SkyFirework x={56} y={23} frame={Math.floor(tick / 2)} color="#FFE08C" />
          <SkyFirework x={110} y={19} frame={Math.floor(tick / 2) + 2} color="#FF96B4" />
          <SkyFirework x={164} y={24} frame={Math.floor(tick / 2) + 4} color="#9FE6CE" />
        </>
      )}

      {moment === 'toast' && (
        <>
          <SmoothSparkle x={110} y={34 - (tick % 4) * 0.7} size={2.6} color="#FFF1B8" />
          {confettiOffsets.map((c, idx) => (
            <rect
              key={idx}
              x={110 + c.dx}
              y={26 + ((tick * 1.4 + c.dy * 2) % 18)}
              width="2.0"
              height="1.2"
              rx="0.4"
              fill={c.color}
              opacity="0.9"
            />
          ))}
        </>
      )}
    </g>
  );
}

const EMOTE_ACTIONS: Array<{
  id: RomanticEmote;
  icon: string;
  labelEn: string;
  labelId: string;
  bannerEn: string;
  bannerId: string;
}> = [
  {
    id: 'blush',
    icon: '♥',
    labelEn: 'Kiss',
    labelId: 'Cium',
    bannerEn: '♥ Sweet Moment ♥',
    bannerId: '♥ Momen Manis ♥',
  },
  {
    id: 'hug',
    icon: '♡',
    labelEn: 'Hug',
    labelId: 'Peluk',
    bannerEn: '♡ Warm Embrace ♡',
    bannerId: '♡ Pelukan Hangat ♡',
  },
  {
    id: 'dance',
    icon: '♪',
    labelEn: 'Dance',
    labelId: 'Dansa',
    bannerEn: '♪ First Dance ♪',
    bannerId: '♪ Dansa Pertama ♪',
  },
  {
    id: 'propose',
    icon: '◈',
    labelEn: 'Ring',
    labelId: 'Cincin',
    bannerEn: '◈ Forever Promise ◈',
    bannerId: '◈ Janji Selamanya ◈',
  },
  {
    id: 'lantern',
    icon: '✦',
    labelEn: 'Lanterns',
    labelId: 'Lentera',
    bannerEn: '✦ Make a Wish ✦',
    bannerId: '✦ Harapan & Doa ✦',
  },
  {
    id: 'fireworks',
    icon: '✹',
    labelEn: 'Fireworks',
    labelId: 'Kembang Api',
    bannerEn: '✹ Celebration Sky ✹',
    bannerId: '✹ Langit Perayaan ✹',
  },
  {
    id: 'toast',
    icon: '🥂',
    labelEn: 'Cheers',
    labelId: 'Bersulang',
    bannerEn: '✦ Cheers to Forever ✦',
    bannerId: '✦ Bersulang Untuk Selamanya ✦',
  },
  {
    id: 'pet',
    icon: '★',
    labelEn: 'Pet',
    labelId: 'Hewan',
    bannerEn: '♥ Happy Companion ♥',
    bannerId: '♥ Sahabat Bahagia ♥',
  },
];

export function PixelScene({
  theme,
  appearance,
  compact = false,
  animated = false,
  progressPercent = 0,
  daysUntil = null,
}: PixelSceneProps) {
  const { lang, L } = useI18n();
  const [tick, setTick] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [activeEmote, setActiveEmote] = useState<RomanticEmote | null>(null);
  const [dayPeriod, setDayPeriod] = useState<DayPeriod>(() =>
    getDayPeriod(new Date(), appearance.lighting)
  );
  const emoteTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setDayPeriod(getDayPeriod(new Date(), appearance.lighting));
  }, [appearance.lighting]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    if (!animated) return;
    const id = window.setInterval(() => {
      setDayPeriod(getDayPeriod(new Date(), appearance.lighting));
    }, 5 * 60_000);
    return () => window.clearInterval(id);
  }, [animated, appearance.lighting]);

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
    const cycle: RomanticEmote[] = [
      'blush',
      'hug',
      'dance',
      'propose',
      'lantern',
      'fireworks',
      'toast',
      'pet',
    ];
    const nextIdx = activeEmote ? (cycle.indexOf(activeEmote) + 1) % cycle.length : 0;
    triggerEmote(cycle[nextIdx]);
  }

  let moment: RomanticMoment = 'gaze';
  if (activeEmote) {
    moment = activeEmote;
  } else if (isRunning) {
    if (tick < 24) moment = 'gaze';
    else if (tick < 48) moment = 'propose';
    else if (tick < 72) moment = 'dance';
    else moment = 'lantern';
  }

  const clampedProgress = Math.max(0, Math.min(100, Math.round(progressPercent)));
  const worldTier = compact ? 1 : getWorldTier(clampedProgress, daysUntil);
  const companion = appearance.companion ?? 'none';
  const stepFrame = Math.floor(tick / 2) % 2;

  let bannerText: string | null = null;
  if (animated) {
    if (activeEmote) {
      const cfg = EMOTE_ACTIONS.find((a) => a.id === activeEmote);
      if (activeEmote === 'pet' && companion !== 'none') {
        const compLabel = COMPANION_I18N[lang][companion] ?? companion;
        bannerText =
          lang === 'id' ? `♥ ${compLabel} Bahagia ♥` : `♥ Happy ${compLabel} ♥`;
      } else if (cfg) {
        bannerText = lang === 'id' ? cfg.bannerId : cfg.bannerEn;
      }
    } else if (isRunning && tick >= 28 && tick < 46) {
      if (daysUntil === 0) {
        bannerText = L('✦ Happy Wedding Day! ✦', '✦ Selamat Hari Pernikahan! ✦');
      } else if (typeof daysUntil === 'number' && daysUntil > 0) {
        bannerText =
          lang === 'id'
            ? `♥ ${daysUntil} hari menuju selamanya ♥`
            : `♥ ${daysUntil} ${daysUntil === 1 ? 'day' : 'days'} to forever ♥`;
      } else {
        bannerText = L('♥ Forever Starts Here ♥', '♥ Selamanya Dimulai Di Sini ♥');
      }
    } else if (isRunning && tick >= 74 && tick < 92) {
      bannerText =
        worldTier === 4
          ? L('✦ Dream Wedding Ready! ✦', '✦ Pernikahan Impian Siap! ✦')
          : lang === 'id'
            ? `✦ ${clampedProgress}% Terencana · Lentera Doa ✦`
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
        title={animated ? L('Tap for a romantic reaction', 'Ketuk untuk reaksi romantis') : undefined}
      >
        <svg
          viewBox="0 0 220 76"
          preserveAspectRatio="xMidYMax slice"
          shapeRendering="geometricPrecision"
          className="pixel-scene-svg"
          role="img"
          aria-label={L(
            'Interactive romantic pixel art wedding couple scene',
            'Adegan pasangan pengantin pixel interaktif'
          )}
        >
          {/* === 1. SUNSET BEACH === */}
          {theme === 'sunset-beach' && (
            <>
              <rect x="0" y="0" width="220" height="16" fill="#5D263E" opacity="0.28" />
              <rect x="0" y="16" width="220" height="12" fill="#82394E" opacity="0.54" />
              <rect x="0" y="28" width="220" height="10" fill="#B55B5F" opacity="0.74" />
              <rect x="0" y="38" width="220" height="10" fill="#D88374" />
              <rect x="0" y="48" width="220" height="5" fill="#EBB493" />
              <circle cx="164" cy="46" r="14" fill="#FDE0B8" opacity="0.45" />
              <circle cx="164" cy="46" r="9.5" fill="#FFF0D6" />
              <rect x="0" y="51" width="220" height="8" fill="#6D536D" />
              <rect x="0" y="53" width="220" height="2" fill="#8A657A" />
              <rect x="0" y="56" width="220" height="2" fill="#5A4561" />
              <rect x="152" y="52.5" width="24" height="1.2" rx="0.6" fill="#FBE5C4" opacity="0.9" />
              <rect x="156" y="55" width="16" height="1.1" rx="0.5" fill="#F8D2AA" opacity="0.8" />
              <rect x="0" y="59" width="220" height="2.2" fill="#F2DEC9" />
              <rect x="24" y="60" width="28" height="1" rx="0.5" fill="#FFF5E8" />
              <rect x="92" y="59.4" width="36" height="1" rx="0.5" fill="#FFF5E8" />
              <rect x="164" y="60" width="28" height="1" rx="0.5" fill="#FFF5E8" />
              <rect x="0" y="61" width="220" height="6" fill="#DFB89B" />
              <rect x="0" y="67" width="220" height="9" fill="#CFA184" />
            </>
          )}

          {/* === 2. STARLIGHT GARDEN === */}
          {theme === 'starlight-garden' && (
            <>
              <rect x="0" y="0" width="220" height="26" fill="#212340" opacity="0.38" />
              <rect x="0" y="26" width="220" height="22" fill="#3B3F6B" opacity="0.72" />
              <rect x="0" y="47" width="220" height="6" fill="#5D608C" />
              <rect x="0" y="51" width="220" height="9" fill="#394E43" />
              <rect x="10" y="45" width="34" height="7" rx="3" fill="#394E43" />
              <rect x="174" y="44" width="36" height="8" rx="3" fill="#394E43" />
              <rect x="0" y="60" width="220" height="16" fill="#647B63" />
              <rect x="34" y="61" width="152" height="15" fill="#D5CCB9" />
              <rect x="34" y="61" width="152" height="1.4" fill="#EBE3D3" />
            </>
          )}

          {/* === 3. SAKURA DUSK === */}
          {theme === 'sakura-dusk' && (
            <>
              <rect x="0" y="0" width="220" height="22" fill="#5A2846" opacity="0.32" />
              <rect x="0" y="22" width="220" height="17" fill="#9A4D6D" opacity="0.68" />
              <rect x="0" y="39" width="220" height="14" fill="#E39BAE" />
              <rect x="0" y="48" width="84" height="8" rx="4" fill="#7D4963" />
              <rect x="64" y="45" width="98" height="11" rx="4" fill="#6A3B54" />
              <rect x="148" y="49" width="72" height="7" rx="4" fill="#7D4963" />
              {/* Cherry blossom boughs */}
              <ellipse cx="14" cy="24" rx="22" ry="8" fill="#F7C6D4" />
              <ellipse cx="18" cy="30" rx="14" ry="5" fill="#EBA6BA" />
              <ellipse cx="206" cy="22" rx="24" ry="9" fill="#F7C6D4" />
              <ellipse cx="202" cy="29" rx="15" ry="5" fill="#EBA6BA" />
              <rect x="0" y="55" width="220" height="5" fill="#B57B8A" />
              <rect x="0" y="60" width="220" height="16" fill="#E4D2CB" />
              <rect x="0" y="60" width="220" height="1.4" fill="#F7EAE4" />
            </>
          )}

          {/* === 4. IVORY TERRACE === */}
          {theme === 'ivory-terrace' && (
            <>
              <rect x="0" y="0" width="220" height="24" fill="#5A2F35" opacity="0.28" />
              <rect x="0" y="24" width="220" height="17" fill="#9E5B52" opacity="0.66" />
              <rect x="0" y="41" width="220" height="13" fill="#DF9F74" />
              <rect x="0" y="54" width="220" height="3" fill="#EDE1D2" />
              <rect x="0" y="57" width="220" height="3.5" fill="#C9B49F" />
              <rect x="0" y="60" width="220" height="16" fill="#E8D8C6" />
              <rect x="0" y="66" width="220" height="1" fill="#D4C0AA" />
              {[44, 88, 132, 176].map((lx) => (
                <rect key={lx} x={lx} y="60" width="1" height="16" fill="#D4C0AA" />
              ))}
            </>
          )}

          {/* === 5. MIDNIGHT BALLROOM === */}
          {theme === 'midnight-ballroom' && (
            <>
              <rect x="0" y="0" width="220" height="50" fill="#1A172D" />
              <rect x="0" y="50" width="220" height="10" fill="#292442" />
              {[22, 86, 150].map((wx) => (
                <g key={wx}>
                  <rect x={wx} y="14" width="46" height="36" rx="4" fill="#252B52" />
                  <rect x={wx + 2.5} y="16.5" width="41" height="31" rx="2.5" fill="#1C2244" />
                  <rect x={wx + 22} y="16.5" width="2" height="31" fill="#3D365C" />
                  <rect x={wx + 2.5} y="31" width="41" height="1.4" fill="#3D365C" />
                </g>
              ))}
              {[45, 110, 175].map((cx) => (
                <g key={cx}>
                  <rect x={cx - 1} y="0" width="2" height="8" fill="#D9B670" />
                  <rect x={cx - 8} y="8" width="16" height="2.4" rx="1" fill="#D9B670" />
                  <rect x={cx - 5.5} y="10.4" width="11" height="2.2" rx="1" fill="#F8E7B9" />
                </g>
              ))}
              <rect x="0" y="60" width="220" height="16" fill="#2B243D" />
              <rect x="38" y="61" width="144" height="15" fill="#5D243C" />
              <rect x="38" y="61" width="144" height="1.5" fill="#E8C67B" />
            </>
          )}

          {/* === 6. EMERALD FOREST === */}
          {theme === 'emerald-forest' && (
            <>
              <rect x="0" y="0" width="220" height="24" fill="#162E27" />
              <rect x="0" y="24" width="220" height="22" fill="#23473B" />
              <rect x="0" y="46" width="220" height="14" fill="#325F4D" />
              {[10, 34, 58, 152, 176, 200].map((tx) => (
                <g key={tx}>
                  <polygon points={`${tx + 5},24 ${tx - 3},53 ${tx + 13},53`} fill="#1A382E" />
                  <polygon points={`${tx + 5},34 ${tx - 5},56 ${tx + 15},56`} fill="#152E26" />
                  <rect x={tx + 3.5} y="55" width="3" height="6" fill="#3D2B22" />
                </g>
              ))}
              <rect x="0" y="60" width="220" height="16" fill="#2D523F" />
              <rect x="28" y="61" width="164" height="15" fill="#B99672" />
              <rect x="28" y="61" width="164" height="1.4" fill="#D9BC9A" />
              <rect x="28" y="66" width="164" height="1" fill="#9A7856" />
              <rect x="28" y="71" width="164" height="1" fill="#9A7856" />
            </>
          )}

          {/* === 7. AUTUMN VINEYARD === */}
          {theme === 'autumn-vineyard' && (
            <>
              <rect x="0" y="0" width="220" height="20" fill="#4D241E" opacity="0.4" />
              <rect x="0" y="20" width="220" height="17" fill="#8E412D" opacity="0.7" />
              <rect x="0" y="37" width="220" height="15" fill="#D88147" />
              <circle cx="164" cy="36" r="10" fill="#FDE1A6" opacity="0.88" />
              <circle cx="164" cy="36" r="6" fill="#FFF3D4" />
              <ellipse cx="44" cy="56" rx="64" ry="12" fill="#7C3C28" />
              <ellipse cx="114" cy="54" rx="62" ry="14" fill="#633223" />
              <ellipse cx="184" cy="56" rx="58" ry="12" fill="#7C3C28" />
              <ellipse cx="14" cy="26" rx="22" ry="9" fill="#C95A2E" />
              <ellipse cx="206" cy="24" rx="24" ry="10" fill="#B94B2A" />
              <rect x="0" y="60" width="220" height="16" fill="#D8BEA0" />
              <rect x="0" y="60" width="220" height="1.4" fill="#EFE0CC" />
            </>
          )}

          {/* === 8. COASTAL CLIFF === */}
          {theme === 'coastal-cliff' && (
            <>
              <rect x="0" y="0" width="220" height="20" fill="#2A5B8A" />
              <rect x="0" y="20" width="220" height="17" fill="#518BBA" />
              <rect x="0" y="37" width="220" height="13" fill="#96C6E0" />
              <rect x="0" y="48" width="220" height="9" fill="#2E749E" />
              <rect x="0" y="51" width="220" height="2.4" fill="#3E8AB5" />
              <rect x="30" y="50" width="16" height="1.2" rx="0.6" fill="#BCE4F5" />
              <rect x="172" y="50" width="18" height="1.2" rx="0.6" fill="#BCE4F5" />
              <rect x="0" y="56" width="220" height="2.4" fill="#FAF6F0" />
              <rect x="0" y="58.4" width="220" height="2" fill="#DCD3C8" />
              {[16, 40, 64, 156, 180, 204].map((px) => (
                <rect key={px} x={px} y="53" width="3.5" height="7.5" rx="0.8" fill="#FAF6F0" />
              ))}
              <rect x="0" y="60" width="220" height="16" fill="#EFE7DC" />
              <rect x="0" y="60" width="220" height="1.4" fill="#FFFFFF" />
            </>
          )}

          {/* === 9. SEROJA COURTYARD (MOSQUE) === */}
          {theme === 'masjid-seroja' && (
            <>
              <rect x="0" y="0" width="220" height="22" fill="#173A3A" />
              <rect x="0" y="22" width="220" height="18" fill="#255753" />
              <rect x="0" y="40" width="220" height="20" fill="#4A7E74" opacity="0.65" />
              {/* Distant serene mosque domes & minarets */}
              <g fill="#F4EFE6">
                <rect x="148" y="39" width="54" height="21" rx="1" />
                <rect x="142" y="25" width="7" height="35" rx="1" />
                <rect x="199" y="25" width="7" height="35" rx="1" />
              </g>
              {/* Emerald-teal domes with golden crescent tips */}
              <path d="M158,39 C158,24 192,24 192,39 Z" fill="#1E6C64" />
              <path d="M142,25 C142,20 149,20 149,25 Z" fill="#DFB66A" />
              <path d="M199,25 C199,20 206,20 206,25 Z" fill="#DFB66A" />
              <rect x="174.4" y="21" width="1.2" height="5" fill="#F2CF7E" />
              <circle cx="175" cy="20.5" r="1.4" fill="#F2CF7E" />
              {/* Warm glowing arched mosque doorway & windows */}
              <path d="M170,60 L170,48 C170,44 180,44 180,48 L180,60 Z" fill="#F5C97B" />
              <path d="M155,54 L155,47 C155,45 161,45 161,47 L161,54 Z" fill="#2C5E58" />
              <path d="M189,54 L189,47 C189,45 195,45 195,47 L195,54 Z" fill="#2C5E58" />
              {/* Left garden cypress trees */}
              <ellipse cx="26" cy="48" rx="6" ry="12" fill="#224C42" />
              <ellipse cx="44" cy="51" rx="5" ry="9" fill="#2D6153" />
              {/* Warm marble courtyard */}
              <rect x="0" y="60" width="220" height="16" fill="#EDE6DA" />
              <rect x="0" y="60" width="220" height="1.5" fill="#FFFBF5" />
              <rect x="0" y="67" width="220" height="1" fill="#D9CEBC" />
            </>
          )}

          {/* === 10. BALI OCEAN GATE === */}
          {theme === 'bali-cliff' && (
            <>
              <rect x="0" y="0" width="220" height="18" fill="#352445" />
              <rect x="0" y="18" width="220" height="16" fill="#7D3E4E" />
              <rect x="0" y="34" width="220" height="15" fill="#E39260" />
              <circle cx="110" cy="48" r="13" fill="#FFE4AF" opacity="0.85" />
              {/* Shimmering ocean */}
              <rect x="0" y="49" width="220" height="11" fill="#376275" />
              <rect x="94" y="51" width="32" height="1.4" rx="0.7" fill="#FFE0A6" opacity="0.85" />
              <rect x="100" y="54" width="20" height="1.1" rx="0.5" fill="#F8C88A" opacity="0.7" />
              {/* Balinese Candi Bentar split stone gates */}
              <g fill="#6E5A54" stroke="#4D3D38" strokeWidth="0.4">
                <polygon points="36,60 36,36 44,36 48,43 52,51 56,60" />
                <polygon points="184,60 184,36 176,36 172,43 168,51 164,60" />
              </g>
              {/* Swaying palm fronds */}
              <path d="M12,60 Q16,42 18,28" stroke="#4F372B" strokeWidth="2.4" fill="none" />
              <path d="M18,28 Q4,24 0,30 M18,28 Q28,22 36,28 M18,28 Q26,32 32,38" stroke="#366647" strokeWidth="2.2" strokeLinecap="round" fill="none" />
              <path d="M208,60 Q204,42 202,28" stroke="#4F372B" strokeWidth="2.4" fill="none" />
              <path d="M202,28 Q216,24 220,30 M202,28 Q192,22 184,28 M202,28 Q194,32 188,38" stroke="#366647" strokeWidth="2.2" strokeLinecap="round" fill="none" />
              {/* Warm volcanic stone terrace */}
              <rect x="0" y="60" width="220" height="16" fill="#D5C4B2" />
              <rect x="0" y="60" width="220" height="1.5" fill="#EFE4D6" />
            </>
          )}

          {/* === 11. KYOTO LANTERN BRIDGE === */}
          {theme === 'kyoto-lantern' && (
            <>
              <rect x="0" y="0" width="220" height="24" fill="#1C1732" />
              <rect x="0" y="24" width="220" height="22" fill="#3A294E" />
              <rect x="0" y="46" width="220" height="14" fill="#243054" />
              {/* Distant mountain & pagoda silhouette */}
              <path d="M0,48 Q44,32 88,48 Q144,30 220,48 Z" fill="#2A203E" />
              {/* Glowing river lantern reflections */}
              {[34, 80, 140, 186].map((rx) => (
                <ellipse key={rx} cx={rx} cy="54" rx="6" ry="1.4" fill="#F8D28A" opacity="0.45" />
              ))}
              {/* Vermilion wooden bridge railing */}
              <rect x="0" y="54" width="220" height="2.4" fill="#C44440" />
              <rect x="0" y="58" width="220" height="2" fill="#A13431" />
              {[20, 56, 164, 200].map((px) => (
                <g key={px}>
                  <rect x={px} y="51" width="3.2" height="9" fill="#B53B37" />
                  <rect x={px - 0.5} y="50" width="4.2" height="1.6" rx="0.5" fill="#E6C374" />
                  {/* Hanging glowing paper lantern */}
                  <rect x={px - 0.4} y="43" width="4" height="5.2" rx="1.6" fill="#FFE6A8" stroke="#D17A38" strokeWidth="0.4" />
                </g>
              ))}
              {/* Warm wooden bridge planks */}
              <rect x="0" y="60" width="220" height="16" fill="#7C5646" />
              <rect x="0" y="60" width="220" height="1.4" fill="#A17460" />
            </>
          )}

          {/* === 12. ALPINE MEADOW === */}
          {theme === 'alpine-meadow' && (
            <>
              <rect x="0" y="0" width="220" height="22" fill="#2B4E73" />
              <rect x="0" y="22" width="220" height="18" fill="#5D8BB8" />
              <rect x="0" y="40" width="220" height="14" fill="#9CC4DF" />
              {/* Snow-capped Alpine peaks */}
              <polygon points="0,54 36,24 72,54" fill="#59748F" />
              <polygon points="24,34 36,24 48,34 42,36 36,33 30,36" fill="#F4F8FC" />
              <polygon points="146,54 184,22 220,54" fill="#4E6985" />
              <polygon points="171,33 184,22 197,33 190,35 184,31 178,35" fill="#F4F8FC" />
              <polygon points="56,54 110,30 164,54" fill="#6B87A1" />
              <polygon points="96,36 110,30 124,36 116,38 110,35 104,38" fill="#EFF5FA" />
              {/* Lush wildflower meadow */}
              <rect x="0" y="54" width="220" height="6" fill="#5C8758" />
              <rect x="0" y="60" width="220" height="16" fill="#749E6C" />
              <rect x="34" y="61" width="152" height="15" rx="2" fill="#DFD5C2" />
              <rect x="34" y="61" width="152" height="1.4" fill="#F2EBD9" />
              {/* Scattered alpine flowers */}
              {[14, 24, 194, 206].map((fx, i) => (
                <circle
                  key={fx}
                  cx={fx}
                  cy={65 + (i % 2) * 4}
                  r="1.4"
                  fill={i % 2 === 0 ? '#FFE28A' : '#FFD0DE'}
                />
              ))}
            </>
          )}

          {/* Real-Time / Customized Sky Ambience Layer */}
          {!compact && <TimeOfDayAmbience period={dayPeriod} tick={tick} />}

          {/* Progress-Reactive Living Wedding World */}
          {!compact && <ProgressWorldDecor tier={worldTier} tick={tick} />}

          {/* Expressive Smooth Anti-Aliased Couple */}
          <RomanticCouple appearance={appearance} moment={moment} tick={tick} />

          {/* Companion beside the couple */}
          <PixelCompanionGroup
            companion={companion}
            x={132}
            y={companion === 'eagle' ? 44 : 55}
            stepFrame={stepFrame}
            walking={moment === 'pet' || moment === 'dance' || moment === 'lantern'}
            facingLeft
          />
          {moment === 'pet' && companion !== 'none' && (
            <SmoothHeart x={134.5} y={45 - (tick % 4)} scale={0.85} color="#FF96B0" />
          )}
        </svg>
      </div>

      {/* Tap-to-Trigger Romantic Studio Controls (Home main view only) */}
      {animated && !compact && (
        <div
          className="pixel-emote-bar"
          role="toolbar"
          aria-label={L('Couple reactions', 'Reaksi pasangan')}
        >
          {EMOTE_ACTIONS.map((action) => (
            <button
              key={action.id}
              type="button"
              className={`pixel-emote-btn ${activeEmote === action.id ? 'active' : ''}`}
              aria-pressed={activeEmote === action.id}
              onClick={() => triggerEmote(action.id)}
            >
              <span aria-hidden="true">{action.icon}</span>
              <span>{lang === 'id' ? action.labelId : action.labelEn}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
