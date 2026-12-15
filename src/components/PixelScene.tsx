import { useEffect, useRef, useState } from 'react';
import { COMPANION_I18N } from '../i18n/translations';
import { useI18n } from '../i18n/I18nContext';
import type { CoupleAppearance, SceneLighting, SceneTheme } from '../types/wedding';
import { PixelCompanionGroup } from './PixelCompanions';
import { Pixel8BitCharacter } from './PixelCoupleSprites';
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

function PixelHeart({ x, y, color = '#FF9EB5' }: { x: number; y: number; color?: string }) {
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

function PixelSparkle({ x, y, color = '#FFF4BF' }: { x: number; y: number; color?: string }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect x="1" y="0" width="1" height="3" fill={color} />
      <rect x="0" y="1" width="3" height="1" fill={color} />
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
  const drift = Math.floor(tick / 4) % 24;

  if (period === 'night') {
    return (
      <g>
        <rect x="0" y="0" width="220" height="38" fill="#0F1029" opacity="0.24" />
        {/* 8-bit crescent moon */}
        <g transform="translate(22, 8)">
          <rect x="2" y="0" width="4" height="1" fill="#FFF3C8" />
          <rect x="1" y="1" width="3" height="2" fill="#FFF3C8" />
          <rect x="1" y="3" width="2" height="2" fill="#FFF3C8" />
          <rect x="2" y="5" width="4" height="1" fill="#FFF3C8" />
          <rect x="4" y="1" width="2" height="4" fill="#1F2242" opacity="0.55" />
        </g>
        {/* 8-bit twinkling stars */}
        <g fill="#FFF7D6">
          <rect x="48" y="10" width="1" height="1" opacity={tick % 4 < 2 ? '0.95' : '0.35'} />
          <rect x="78" y="8" width="2" height="1" opacity={tick % 6 < 3 ? '0.85' : '0.3'} />
          <rect x="144" y="10" width="1" height="1" opacity={tick % 5 < 2 ? '0.95' : '0.4'} />
          <rect x="176" y="13" width="1" height="1" opacity={tick % 4 >= 2 ? '0.95' : '0.35'} />
          <rect x="198" y="9" width="1" height="1" opacity={tick % 6 >= 3 ? '0.9' : '0.3'} />
        </g>
      </g>
    );
  }

  if (period === 'morning') {
    return (
      <g>
        <rect x="0" y="0" width="220" height="28" fill="#FFE7C4" opacity="0.12" />
        <g fill="#FFF4E6" opacity="0.72" transform={`translate(${drift}, 0)`}>
          <rect x="24" y="10" width="2" height="1" />
          <rect x="26" y="11" width="2" height="1" />
          <rect x="28" y="10" width="2" height="1" />
          <rect x="156" y="9" width="2" height="1" />
          <rect x="158" y="10" width="1" height="1" />
          <rect x="159" y="9" width="2" height="1" />
        </g>
      </g>
    );
  }

  if (period === 'afternoon') {
    return (
      <g fill="#FFFDF9" opacity="0.34" transform={`translate(${Math.floor(drift / 2)}, 0)`}>
        <rect x="24" y="10" width="16" height="2" />
        <rect x="27" y="8" width="9" height="2" />
        <rect x="162" y="12" width="18" height="2" />
        <rect x="166" y="10" width="9" height="2" />
      </g>
    );
  }

  return <rect x="0" y="14" width="220" height="26" fill="#FF9E7A" opacity="0.12" />;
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
    <g>
      {/* Tier 1+: 8-bit fairy light strand */}
      <rect x="14" y="21" width="192" height="1" fill="#3D2030" opacity="0.26" />
      {[28, 52, 76, 144, 168, 192].map((lx, idx) => (
        <g key={lx}>
          <rect
            x={lx}
            y="22"
            width="2"
            height="2"
            fill={(idx + (glow ? 1 : 0)) % 2 === 0 ? '#FFE8A3' : '#FFD1A6'}
          />
          <rect x={lx - 1} y="21" width="4" height="4" fill="#FFE8A3" opacity="0.16" />
        </g>
      ))}

      {/* Tier 2+: 8-bit floral wedding arch */}
      {tier >= 2 && (
        <g>
          <rect x="86" y="29" width="48" height="2" fill="#F7ECE0" opacity="0.92" />
          <rect x="84" y="31" width="3" height="26" fill="#F7ECE0" opacity="0.9" />
          <rect x="133" y="31" width="3" height="26" fill="#F7ECE0" opacity="0.9" />
          <rect x="87" y="31" width="46" height="1" fill="#DBC7B4" opacity="0.7" />
          <rect x="82" y="28" width="8" height="4" fill="#5D8259" />
          <rect x="130" y="28" width="8" height="4" fill="#5D8259" />
          <rect x="104" y="27" width="12" height="4" fill="#5D8259" />
          <rect x="84" y="29" width="3" height="2" fill="#F4A8B8" />
          <rect x="87" y="31" width="2" height="1" fill="#FFE7B3" />
          <rect x="133" y="29" width="3" height="2" fill="#F4A8B8" />
          <rect x="131" y="31" width="2" height="1" fill="#FFE7B3" />
          <rect x="108" y="28" width="4" height="2" fill="#F9C5D1" />
        </g>
      )}

      {/* Tier 3+: 8-bit aisle candles & drifting petals */}
      {tier >= 3 && (
        <g>
          {[70, 76, 144, 150].map((cx, i) => (
            <g key={cx}>
              <rect x={cx} y="53" width="2" height="4" fill="#FFF5E8" />
              <rect
                x={cx}
                y={glow && i % 2 === 0 ? 51 : 52}
                width="2"
                height="1"
                fill="#FFE082"
              />
              <rect x={cx - 1} y="51" width="4" height="3" fill="#FFD573" opacity="0.22" />
            </g>
          ))}
          <rect x={44 + petalDrop} y={30 + (petalDrop % 10)} width="2" height="1" fill="#FFD6E0" opacity="0.85" />
          <rect x={174 - petalDrop} y={28 + ((petalDrop + 5) % 10)} width="2" height="1" fill="#FFE9A3" opacity="0.85" />
        </g>
      )}

      {/* Tier 4: 8-bit sky fireworks */}
      {tier >= 4 && (
        <g>
          <PixelFirework x={46} y={17} frame={Math.floor(tick / 2)} color="#FFE08C" />
          <PixelFirework x={174} y={16} frame={Math.floor(tick / 2) + 3} color="#FFB8CC" />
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
  const danceSwayX = moment === 'dance' ? (tick % 8 < 4 ? -2 : 2) : 0;
  const danceBobY = moment === 'dance' && tick % 4 < 2 ? -1 : 0;

  const isHug = moment === 'hug';
  const isClose = moment === 'blush' || moment === 'dance' || isHug;
  const boyX = (isHug ? 99 : isClose ? 98 : 97) + danceSwayX;
  const girlX = (isHug ? 109 : isClose ? 110 : 111) + danceSwayX;
  const baseY = 37;

  const boyShiftY = moment === 'pet' ? 1 : moment === 'propose' ? 1 : danceBobY;
  const girlShiftY = moment === 'pet' ? 1 : danceBobY;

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
    { dx: -5, dy: 3, color: '#FF9EB5' },
    { dx: 6, dy: 1, color: '#A8E6CF' },
    { dx: 15, dy: 4, color: '#FFE082' },
    { dx: 0, dy: 6, color: '#FFB8CC' },
  ];

  return (
    <g>
      {/* 8-bit warm hug glow behind couple */}
      {isHug && (
        <rect
          x={94 - beat}
          y={baseY + 2}
          width={32 + beat * 2}
          height="18"
          fill="#FFD4E2"
          opacity="0.22"
        />
      )}

      {/* 8-bit flat ground shadow matching PixelCompanions */}
      <rect x={boyX + 2} y={baseY + 20} width={girlX - boyX + 8} height="1" fill="#2A1622" opacity="0.26" />

      {/* === PARTNER 1 (8-BIT GROOM, 12x20) === */}
      <g transform={`translate(${boyX}, ${baseY + boyShiftY})`}>
        <Pixel8BitCharacter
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

      {/* === PARTNER 2 (8-BIT BRIDE, 12x20) === */}
      <g transform={`translate(${girlX}, ${baseY + girlShiftY})`}>
        <Pixel8BitCharacter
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

      {/* === CLASPED 8-BIT HANDS + RING GLINT === */}
      {moment !== 'propose' && (
        <g>
          <rect
            x={boyX + 11}
            y={baseY + boyShiftY + (moment === 'dance' ? 10 : 11)}
            width="1"
            height="1"
            fill={s1.base}
          />
          <rect
            x={girlX}
            y={baseY + girlShiftY + (moment === 'dance' ? 10 : 11)}
            width="1"
            height="1"
            fill={s2.base}
          />
          <rect
            x={boyX + 11}
            y={baseY + boyShiftY + (moment === 'dance' ? 9 : 10)}
            width="1"
            height="1"
            fill="#FFE27A"
          />
        </g>
      )}

      {/* === 8-BIT EXPRESSIVE EFFECTS (positioned cleanly in y=16..34 — NEVER cropped!) === */}
      {moment === 'gaze' && (
        <PixelHeart x={107} y={30 - (tick % 6 < 3 ? 1 : 0)} color="#FFE0EA" />
      )}

      {moment === 'blush' && (
        <>
          <PixelHeart x={107} y={28 - (tick % 5)} color="#FF7D9C" />
          <PixelHeart x={98} y={31 - ((tick + 2) % 5)} color="#FFC7D6" />
          <PixelHeart x={116} y={30 - ((tick + 3) % 5)} color="#FF96B0" />
        </>
      )}

      {moment === 'hug' && (
        <>
          <PixelHeart x={107} y={27 - (tick % 5)} color="#FF6F91" />
          <PixelSparkle x={95} y={32 - (tick % 4)} color="#FFF0B8" />
          <PixelSparkle x={122} y={31 - ((tick + 2) % 4)} color="#FFD4E2" />
        </>
      )}

      {moment === 'propose' && (
        <>
          <PixelSparkle x={109} y={42 - (tick % 3)} color="#FFF8D2" />
          <PixelHeart x={107} y={28 - (tick % 5)} color="#FF88A4" />
          <PixelSparkle x={117} y={31 - ((tick + 2) % 4)} color="#FFE599" />
        </>
      )}

      {moment === 'dance' && (
        <>
          <PixelMusicNote x={92 + danceSwayX} y={28 - (tick % 5)} color="#FFE9A8" />
          <PixelMusicNote x={121 + danceSwayX} y={30 - ((tick + 2) % 5)} color="#FFD6E4" />
        </>
      )}

      {moment === 'lantern' && (
        <>
          <PixelSkyLantern x={56} y={28 - (tick % 14)} glow={beat === 0} />
          <PixelSkyLantern x={107} y={24 - ((tick + 6) % 14)} glow={beat === 1} />
          <PixelSkyLantern x={158} y={29 - ((tick + 11) % 14)} glow={beat === 0} />
        </>
      )}

      {moment === 'fireworks' && (
        <>
          <PixelFirework x={56} y={19} frame={Math.floor(tick / 2)} color="#FFE08C" />
          <PixelFirework x={110} y={16} frame={Math.floor(tick / 2) + 2} color="#FF96B4" />
          <PixelFirework x={164} y={20} frame={Math.floor(tick / 2) + 4} color="#9FE6CE" />
        </>
      )}

      {moment === 'toast' && (
        <>
          <PixelSparkle x={109} y={29 - (tick % 4)} color="#FFF1B8" />
          {confettiOffsets.map((c, idx) => (
            <rect
              key={idx}
              x={110 + c.dx}
              y={22 + ((tick + c.dy * 2) % 14)}
              width="2"
              height="1"
              fill={c.color}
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
          viewBox="0 0 220 64"
          preserveAspectRatio="xMidYMax slice"
          shapeRendering="crispEdges"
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
              <rect x="0" y="0" width="220" height="12" fill="#5D263E" opacity="0.28" />
              <rect x="0" y="12" width="220" height="10" fill="#82394E" opacity="0.54" />
              <rect x="0" y="22" width="220" height="9" fill="#B55B5F" opacity="0.74" />
              <rect x="0" y="31" width="220" height="8" fill="#D88374" />
              <rect x="0" y="39" width="220" height="4" fill="#EBB493" />
              {/* 8-bit sun */}
              <rect x="156" y="30" width="14" height="2" fill="#FDE0B8" />
              <rect x="153" y="32" width="20" height="2" fill="#FCE6C3" />
              <rect x="151" y="34" width="24" height="3" fill="#FFF0D6" />
              <rect x="149" y="37" width="28" height="5" fill="#FBE0BA" />
              {/* 8-bit sea & shore */}
              <rect x="0" y="42" width="220" height="7" fill="#6D536D" />
              <rect x="0" y="44" width="220" height="2" fill="#8A657A" />
              <rect x="0" y="47" width="220" height="2" fill="#5A4561" />
              <rect x="154" y="43" width="18" height="1" fill="#FBE5C4" opacity="0.9" />
              <rect x="157" y="45" width="12" height="1" fill="#F8D2AA" opacity="0.85" />
              <rect x="0" y="49" width="220" height="2" fill="#F2DEC9" />
              <rect x="24" y="50" width="26" height="1" fill="#FFF5E8" />
              <rect x="92" y="49" width="36" height="1" fill="#FFF5E8" />
              <rect x="164" y="50" width="26" height="1" fill="#FFF5E8" />
              <rect x="0" y="51" width="220" height="5" fill="#DFB89B" />
              <rect x="0" y="56" width="220" height="8" fill="#CFA184" />
            </>
          )}

          {/* === 2. STARLIGHT GARDEN === */}
          {theme === 'starlight-garden' && (
            <>
              <rect x="0" y="0" width="220" height="22" fill="#212340" opacity="0.38" />
              <rect x="0" y="22" width="220" height="18" fill="#3B3F6B" opacity="0.72" />
              <rect x="0" y="39" width="220" height="5" fill="#5D608C" />
              <rect x="0" y="43" width="220" height="8" fill="#394E43" />
              <rect x="10" y="38" width="32" height="5" fill="#394E43" />
              <rect x="176" y="37" width="34" height="6" fill="#394E43" />
              <rect x="0" y="51" width="220" height="13" fill="#647B63" />
              <rect x="34" y="52" width="152" height="12" fill="#D5CCB9" />
              <rect x="34" y="52" width="152" height="1" fill="#EBE3D3" />
            </>
          )}

          {/* === 3. SAKURA DUSK === */}
          {theme === 'sakura-dusk' && (
            <>
              <rect x="0" y="0" width="220" height="18" fill="#5A2846" opacity="0.32" />
              <rect x="0" y="18" width="220" height="14" fill="#9A4D6D" opacity="0.68" />
              <rect x="0" y="32" width="220" height="12" fill="#E39BAE" />
              <rect x="0" y="40" width="84" height="6" fill="#7D4963" />
              <rect x="64" y="38" width="98" height="8" fill="#6A3B54" />
              <rect x="148" y="41" width="72" height="5" fill="#7D4963" />
              <rect x="0" y="16" width="26" height="6" fill="#F7C6D4" />
              <rect x="4" y="22" width="16" height="4" fill="#EBA6BA" />
              <rect x="192" y="14" width="28" height="7" fill="#F7C6D4" />
              <rect x="198" y="21" width="22" height="4" fill="#EBA6BA" />
              <rect x="0" y="46" width="220" height="5" fill="#B57B8A" />
              <rect x="0" y="51" width="220" height="13" fill="#E4D2CB" />
              <rect x="0" y="51" width="220" height="1" fill="#F7EAE4" />
            </>
          )}

          {/* === 4. IVORY TERRACE === */}
          {theme === 'ivory-terrace' && (
            <>
              <rect x="0" y="0" width="220" height="20" fill="#5A2F35" opacity="0.28" />
              <rect x="0" y="20" width="220" height="14" fill="#9E5B52" opacity="0.66" />
              <rect x="0" y="34" width="220" height="11" fill="#DF9F74" />
              <rect x="0" y="45" width="220" height="3" fill="#EDE1D2" />
              <rect x="0" y="48" width="220" height="3" fill="#C9B49F" />
              <rect x="0" y="51" width="220" height="13" fill="#E8D8C6" />
              <rect x="0" y="56" width="220" height="1" fill="#D4C0AA" />
              {[44, 88, 132, 176].map((lx) => (
                <rect key={lx} x={lx} y="51" width="1" height="13" fill="#D4C0AA" />
              ))}
            </>
          )}

          {/* === 5. MIDNIGHT BALLROOM === */}
          {theme === 'midnight-ballroom' && (
            <>
              <rect x="0" y="0" width="220" height="42" fill="#1A172D" />
              <rect x="0" y="42" width="220" height="9" fill="#292442" />
              {[22, 86, 150].map((wx) => (
                <g key={wx}>
                  <rect x={wx} y="10" width="46" height="32" fill="#252B52" />
                  <rect x={wx + 2} y="12" width="42" height="28" fill="#1C2244" />
                  <rect x={wx + 22} y="12" width="2" height="28" fill="#3D365C" />
                  <rect x={wx + 2} y="25" width="42" height="1" fill="#3D365C" />
                </g>
              ))}
              {[45, 110, 175].map((cx) => (
                <g key={cx}>
                  <rect x={cx - 1} y="0" width="2" height="6" fill="#D9B670" />
                  <rect x={cx - 7} y="6" width="14" height="2" fill="#D9B670" />
                  <rect x={cx - 5} y="8" width="10" height="2" fill="#F8E7B9" />
                </g>
              ))}
              <rect x="0" y="51" width="220" height="13" fill="#2B243D" />
              <rect x="38" y="52" width="144" height="12" fill="#5D243C" />
              <rect x="38" y="52" width="144" height="1" fill="#E8C67B" />
            </>
          )}

          {/* === 6. EMERALD FOREST === */}
          {theme === 'emerald-forest' && (
            <>
              <rect x="0" y="0" width="220" height="20" fill="#162E27" />
              <rect x="0" y="20" width="220" height="18" fill="#23473B" />
              <rect x="0" y="38" width="220" height="13" fill="#325F4D" />
              {[10, 34, 58, 152, 176, 200].map((tx) => (
                <g key={tx}>
                  <rect x={tx + 4} y="20" width="2" height="4" fill="#1A382E" />
                  <rect x={tx + 2} y="24" width="6" height="5" fill="#1A382E" />
                  <rect x={tx} y="29" width="10" height="7" fill="#1A382E" />
                  <rect x={tx - 1} y="36" width="12" height="10" fill="#152E26" />
                  <rect x={tx + 4} y="46" width="2" height="5" fill="#3D2B22" />
                </g>
              ))}
              <rect x="0" y="51" width="220" height="13" fill="#2D523F" />
              <rect x="28" y="52" width="164" height="12" fill="#B99672" />
              <rect x="28" y="52" width="164" height="1" fill="#D9BC9A" />
              <rect x="28" y="56" width="164" height="1" fill="#9A7856" />
              <rect x="28" y="60" width="164" height="1" fill="#9A7856" />
            </>
          )}

          {/* === 7. AUTUMN VINEYARD === */}
          {theme === 'autumn-vineyard' && (
            <>
              <rect x="0" y="0" width="220" height="16" fill="#4D241E" opacity="0.4" />
              <rect x="0" y="16" width="220" height="14" fill="#8E412D" opacity="0.7" />
              <rect x="0" y="30" width="220" height="13" fill="#D88147" />
              <rect x="156" y="24" width="14" height="14" fill="#FDE1A6" opacity="0.9" />
              <rect x="159" y="27" width="8" height="8" fill="#FFF3D4" />
              <rect x="0" y="39" width="84" height="12" fill="#7C3C28" />
              <rect x="64" y="37" width="96" height="14" fill="#633223" />
              <rect x="142" y="40" width="78" height="11" fill="#7C3C28" />
              <rect x="0" y="16" width="24" height="8" fill="#C95A2E" />
              <rect x="4" y="24" width="14" height="4" fill="#E39742" />
              <rect x="194" y="14" width="26" height="9" fill="#B94B2A" />
              <rect x="198" y="23" width="18" height="4" fill="#E59A43" />
              <rect x="0" y="51" width="220" height="13" fill="#D8BEA0" />
              <rect x="0" y="51" width="220" height="1" fill="#EFE0CC" />
            </>
          )}

          {/* === 8. COASTAL CLIFF === */}
          {theme === 'coastal-cliff' && (
            <>
              <rect x="0" y="0" width="220" height="16" fill="#2A5B8A" />
              <rect x="0" y="16" width="220" height="14" fill="#518BBA" />
              <rect x="0" y="30" width="220" height="11" fill="#96C6E0" />
              <rect x="0" y="40" width="220" height="8" fill="#2E749E" />
              <rect x="0" y="43" width="220" height="2" fill="#3E8AB5" />
              <rect x="30" y="42" width="14" height="1" fill="#BCE4F5" />
              <rect x="172" y="42" width="16" height="1" fill="#BCE4F5" />
              <rect x="0" y="47" width="220" height="2" fill="#FAF6F0" />
              <rect x="0" y="49" width="220" height="2" fill="#DCD3C8" />
              {[16, 40, 64, 156, 180, 204].map((px) => (
                <rect key={px} x={px} y="45" width="3" height="6" fill="#FAF6F0" />
              ))}
              <rect x="0" y="51" width="220" height="13" fill="#EFE7DC" />
              <rect x="0" y="51" width="220" height="1" fill="#FFFFFF" />
            </>
          )}

          {/* === 9. SEROJA COURTYARD (8-BIT MOSQUE) === */}
          {theme === 'masjid-seroja' && (
            <>
              <rect x="0" y="0" width="220" height="18" fill="#173A3A" />
              <rect x="0" y="18" width="220" height="16" fill="#255753" />
              <rect x="0" y="34" width="220" height="17" fill="#4A7E74" opacity="0.65" />
              {/* 8-bit mosque silhouette */}
              <rect x="150" y="33" width="52" height="18" fill="#F4EFE6" />
              <rect x="144" y="21" width="6" height="30" fill="#F4EFE6" />
              <rect x="200" y="21" width="6" height="30" fill="#F4EFE6" />
              {/* 8-bit stepped emerald dome & golden tips */}
              <rect x="160" y="29" width="32" height="4" fill="#1E6C64" />
              <rect x="164" y="25" width="24" height="4" fill="#1E6C64" />
              <rect x="169" y="22" width="14" height="3" fill="#1E6C64" />
              <rect x="175" y="18" width="2" height="4" fill="#F2CF7E" />
              <rect x="145" y="18" width="4" height="3" fill="#DFB66A" />
              <rect x="201" y="18" width="4" height="3" fill="#DFB66A" />
              {/* Warm glowing arched door & windows */}
              <rect x="171" y="39" width="10" height="12" fill="#F5C97B" />
              <rect x="156" y="40" width="6" height="7" fill="#2C5E58" />
              <rect x="190" y="40" width="6" height="7" fill="#2C5E58" />
              {/* 8-bit garden trees */}
              <rect x="22" y="35" width="8" height="16" fill="#224C42" />
              <rect x="24" y="31" width="4" height="4" fill="#224C42" />
              <rect x="38" y="39" width="6" height="12" fill="#2D6153" />
              {/* Marble courtyard */}
              <rect x="0" y="51" width="220" height="13" fill="#EDE6DA" />
              <rect x="0" y="51" width="220" height="1" fill="#FFFBF5" />
              <rect x="0" y="57" width="220" height="1" fill="#D9CEBC" />
            </>
          )}

          {/* === 10. BALI OCEAN GATE (8-BIT) === */}
          {theme === 'bali-cliff' && (
            <>
              <rect x="0" y="0" width="220" height="15" fill="#352445" />
              <rect x="0" y="15" width="220" height="13" fill="#7D3E4E" />
              <rect x="0" y="28" width="220" height="13" fill="#E39260" />
              {/* 8-bit sunset disc */}
              <rect x="102" y="31" width="16" height="10" fill="#FFE4AF" opacity="0.85" />
              <rect x="105" y="29" width="10" height="2" fill="#FFE4AF" opacity="0.85" />
              {/* Ocean */}
              <rect x="0" y="41" width="220" height="10" fill="#376275" />
              <rect x="96" y="43" width="28" height="1" fill="#FFE0A6" />
              <rect x="102" y="46" width="16" height="1" fill="#F8C88A" />
              {/* 8-bit stepped Candi Bentar split gate */}
              <rect x="36" y="31" width="8" height="20" fill="#6E5A54" />
              <rect x="44" y="37" width="4" height="14" fill="#5D4B46" />
              <rect x="48" y="43" width="4" height="8" fill="#6E5A54" />
              <rect x="176" y="31" width="8" height="20" fill="#6E5A54" />
              <rect x="172" y="37" width="4" height="14" fill="#5D4B46" />
              <rect x="168" y="43" width="4" height="8" fill="#6E5A54" />
              {/* 8-bit palms */}
              <rect x="14" y="27" width="3" height="24" fill="#4F372B" />
              <rect x="4" y="24" width="22" height="3" fill="#366647" />
              <rect x="8" y="22" width="14" height="2" fill="#477D59" />
              <rect x="203" y="27" width="3" height="24" fill="#4F372B" />
              <rect x="194" y="24" width="22" height="3" fill="#366647" />
              <rect x="198" y="22" width="14" height="2" fill="#477D59" />
              {/* Terrace */}
              <rect x="0" y="51" width="220" height="13" fill="#D5C4B2" />
              <rect x="0" y="51" width="220" height="1" fill="#EFE4D6" />
            </>
          )}

          {/* === 11. KYOTO LANTERN BRIDGE (8-BIT) === */}
          {theme === 'kyoto-lantern' && (
            <>
              <rect x="0" y="0" width="220" height="20" fill="#1C1732" />
              <rect x="0" y="20" width="220" height="18" fill="#3A294E" />
              <rect x="0" y="38" width="220" height="13" fill="#243054" />
              {[34, 80, 140, 186].map((rx) => (
                <rect key={rx} x={rx - 5} y="45" width="10" height="2" fill="#F8D28A" opacity="0.45" />
              ))}
              <rect x="0" y="45" width="220" height="2" fill="#C44440" />
              <rect x="0" y="49" width="220" height="2" fill="#A13431" />
              {[20, 56, 164, 200].map((px) => (
                <g key={px}>
                  <rect x={px} y="43" width="3" height="8" fill="#B53B37" />
                  <rect x={px - 1} y="42" width="5" height="1" fill="#E6C374" />
                  <rect x={px} y="36" width="3" height="4" fill="#FFE6A8" />
                </g>
              ))}
              <rect x="0" y="51" width="220" height="13" fill="#7C5646" />
              <rect x="0" y="51" width="220" height="1" fill="#A17460" />
            </>
          )}

          {/* === 12. ALPINE MEADOW (8-BIT) === */}
          {theme === 'alpine-meadow' && (
            <>
              <rect x="0" y="0" width="220" height="18" fill="#2B4E73" />
              <rect x="0" y="18" width="220" height="16" fill="#5D8BB8" />
              <rect x="0" y="34" width="220" height="13" fill="#9CC4DF" />
              {/* Stepped 8-bit snow-capped peaks */}
              <rect x="8" y="37" width="44" height="10" fill="#59748F" />
              <rect x="16" y="31" width="28" height="6" fill="#59748F" />
              <rect x="24" y="26" width="12" height="5" fill="#F4F8FC" />
              <rect x="164" y="36" width="46" height="11" fill="#4E6985" />
              <rect x="172" y="30" width="30" height="6" fill="#4E6985" />
              <rect x="180" y="25" width="14" height="5" fill="#F4F8FC" />
              {/* Meadow & stone path */}
              <rect x="0" y="46" width="220" height="5" fill="#5C8758" />
              <rect x="0" y="51" width="220" height="13" fill="#749E6C" />
              <rect x="34" y="52" width="152" height="12" fill="#DFD5C2" />
              <rect x="34" y="52" width="152" height="1" fill="#F2EBD9" />
              {[14, 24, 194, 206].map((fx, i) => (
                <rect
                  key={fx}
                  x={fx}
                  y={55 + (i % 2) * 3}
                  width="2"
                  height="2"
                  fill={i % 2 === 0 ? '#FFE28A' : '#FFD0DE'}
                />
              ))}
            </>
          )}

          {/* Real-Time / Customized Sky Ambience Layer */}
          {!compact && <TimeOfDayAmbience period={dayPeriod} tick={tick} />}

          {/* Progress-Reactive Living Wedding World */}
          {!compact && <ProgressWorldDecor tier={worldTier} tick={tick} />}

          {/* Expressive 8-Bit Couple matching the Pet style */}
          <RomanticCouple appearance={appearance} moment={moment} tick={tick} />

          {/* Companion Pet right beside the couple (aligned at y=57 ground!) */}
          <PixelCompanionGroup
            companion={companion}
            x={127}
            y={companion === 'eagle' ? 35 : 46}
            stepFrame={stepFrame}
            walking={moment === 'pet' || moment === 'dance' || moment === 'lantern'}
            facingLeft
          />
          {moment === 'pet' && companion !== 'none' && (
            <PixelHeart x={130} y={37 - (tick % 4)} color="#FF96B0" />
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
