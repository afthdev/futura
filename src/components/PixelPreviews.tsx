import type {
  HairStyle,
  HairTone,
  OutfitStyle,
  PixelAccessory,
  PixelCompanion,
  SkinTone,
} from '../types/wedding';
import { PixelCompanionGroup } from './PixelCompanions';
import { SmoothCharacterHead } from './PixelCoupleSprites';
import { OUTFIT_COLORS, SKIN_COLORS } from './pixelPalette';

export function HairStylePreview({
  hair,
  hairStyle,
  skin = 'warm',
  isBride = false,
}: {
  hair: HairTone;
  hairStyle?: HairStyle;
  skin?: SkinTone;
  isBride?: boolean;
}) {
  const resolvedStyle: HairStyle = hairStyle ?? (isBride ? 'long-flow' : 'textured');

  return (
    <svg
      viewBox="0 0 16 15"
      width="34"
      height="32"
      shapeRendering="geometricPrecision"
      className="pixel-thumb-svg"
      aria-hidden="true"
    >
      <SmoothCharacterHead
        hair={hair}
        hairStyle={resolvedStyle}
        skin={skin}
        accessory={isBride ? 'tiara' : 'none'}
      />
    </svg>
  );
}

export function HairCutPreview({
  hairStyle,
  hair = 'ebony',
  skin = 'warm',
  outfit,
}: {
  hairStyle: HairStyle;
  hair?: HairTone;
  skin?: SkinTone;
  outfit?: OutfitStyle;
}) {
  return (
    <svg
      viewBox="0 0 16 15"
      width="34"
      height="32"
      shapeRendering="geometricPrecision"
      className="pixel-thumb-svg"
      aria-hidden="true"
    >
      <SmoothCharacterHead
        hair={hair}
        hairStyle={hairStyle}
        skin={skin}
        outfit={outfit}
        accessory="none"
      />
    </svg>
  );
}

export function AccessoryPreview({
  accessory,
  hair = 'ebony',
  hairStyle = 'textured',
  skin = 'warm',
  outfit,
}: {
  accessory: PixelAccessory;
  hair?: HairTone;
  hairStyle?: HairStyle;
  skin?: SkinTone;
  outfit?: OutfitStyle;
}) {
  if (accessory === 'none') {
    return (
      <svg
        viewBox="0 0 16 15"
        width="34"
        height="32"
        shapeRendering="geometricPrecision"
        className="pixel-thumb-svg"
        aria-hidden="true"
      >
        <rect x="4" y="6.8" width="8" height="1.6" rx="0.8" fill="currentColor" opacity="0.35" />
      </svg>
    );
  }

  if (accessory === 'bowtie-rose') {
    return (
      <svg
        viewBox="0 0 16 15"
        width="34"
        height="32"
        shapeRendering="geometricPrecision"
        className="pixel-thumb-svg"
        aria-hidden="true"
      >
        <circle cx="8" cy="6.2" r="2.6" fill="#E3546F" stroke="#8C263B" strokeWidth="0.45" />
        <circle cx="7.3" cy="5.4" r="0.85" fill="#FFA6B8" />
        <rect x="7.4" y="8.6" width="1.2" height="4.2" rx="0.5" fill="#5A8C58" />
        <ellipse cx="6.2" cy="10.4" rx="1.4" ry="0.7" fill="#6CA169" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 16 15"
      width="34"
      height="32"
      shapeRendering="geometricPrecision"
      className="pixel-thumb-svg"
      aria-hidden="true"
    >
      <SmoothCharacterHead
        hair={hair}
        hairStyle={hairStyle}
        skin={skin}
        outfit={outfit}
        accessory={accessory}
      />
    </svg>
  );
}

export function SkinTonePreview({
  skin,
  hair = 'ebony',
  hairStyle,
  isBride = false,
}: {
  skin: SkinTone;
  hair?: HairTone;
  hairStyle?: HairStyle;
  isBride?: boolean;
}) {
  return <HairStylePreview hair={hair} hairStyle={hairStyle} skin={skin} isBride={isBride} />;
}

export function OutfitStylePreview({
  outfit,
  skin = 'warm',
}: {
  outfit: OutfitStyle;
  skin?: SkinTone;
}) {
  const o = OUTFIT_COLORS[outfit] ?? OUTFIT_COLORS['slate-suit'];
  const s = SKIN_COLORS[skin] ?? SKIN_COLORS.warm;

  if (o.kind === 'gown') {
    return (
      <svg
        viewBox="0 0 16 17"
        width="34"
        height="36"
        shapeRendering="geometricPrecision"
        className="pixel-thumb-svg"
        aria-hidden="true"
      >
        <rect x="6.9" y="1" width="2.2" height="1.6" rx="0.5" fill={s.shade} />
        <path
          d="M5.0,6.0 L11.0,6.0 L13.4,14.6 Q8.0,15.5 2.6,14.6 Z"
          fill={o.primary}
          stroke={o.outline}
          strokeWidth="0.5"
          strokeLinejoin="round"
        />
        <path d="M6.4,6.6 L5.4,14.3 M9.6,6.6 L10.6,14.3" stroke={o.secondary} strokeWidth="0.6" />
        <path
          d="M5.2,2.5 C5.2,2.0 10.8,2.0 10.8,2.5 L11.1,6.4 L4.9,6.4 Z"
          fill={o.primary}
          stroke={o.outline}
          strokeWidth="0.5"
          strokeLinejoin="round"
        />
        <rect x="5.1" y="5.5" width="5.8" height="0.9" rx="0.4" fill={o.secondary} />
        <ellipse cx="6.2" cy="15.4" rx="1.15" ry="0.6" fill={o.shoes} />
        <ellipse cx="9.8" cy="15.4" rx="1.15" ry="0.6" fill={o.shoes} />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 16 17"
      width="34"
      height="36"
      shapeRendering="geometricPrecision"
      className="pixel-thumb-svg"
      aria-hidden="true"
    >
      <rect x="6.9" y="1" width="2.2" height="1.6" rx="0.5" fill={s.shade} />
      <rect x="4.8" y="8.8" width="2.9" height="5.2" rx="0.7" fill={o.secondary} stroke={o.outline} strokeWidth="0.5" />
      <rect x="8.3" y="8.8" width="2.9" height="5.2" rx="0.7" fill={o.secondary} stroke={o.outline} strokeWidth="0.5" />
      <path
        d="M4.3,2.8 C4.3,2.2 11.7,2.2 11.7,2.8 L11.5,9.3 L4.5,9.3 Z"
        fill={o.primary}
        stroke={o.outline}
        strokeWidth="0.5"
        strokeLinejoin="round"
      />
      <polygon points="6.4,2.4 9.6,2.4 8.0,6.0" fill={o.accent} />
      <path d="M8.0,2.7 L8.0,5.8" stroke={o.secondary} strokeWidth="0.85" strokeLinecap="round" />
      <circle cx="9.9" cy="4.4" r="0.65" fill="#E3546F" />
      <ellipse cx="6.1" cy="14.6" rx="1.5" ry="0.75" fill={o.shoes} />
      <ellipse cx="9.9" cy="14.6" rx="1.5" ry="0.75" fill={o.shoes} />
    </svg>
  );
}

export function CompanionPreview({ companion }: { companion: PixelCompanion }) {
  if (companion === 'none') {
    return (
      <svg
        viewBox="0 0 14 14"
        width="34"
        height="34"
        shapeRendering="geometricPrecision"
        className="pixel-thumb-svg"
        aria-hidden="true"
      >
        <rect x="3" y="6" width="8" height="2" rx="1" fill="currentColor" opacity="0.35" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 14 14"
      width="34"
      height="34"
      shapeRendering="crispEdges"
      className="pixel-thumb-svg"
      aria-hidden="true"
    >
      <PixelCompanionGroup companion={companion} x={1} y={1} stepFrame={0} showShadow={false} />
    </svg>
  );
}
