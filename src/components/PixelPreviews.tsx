import type {
  HairStyle,
  HairTone,
  OutfitStyle,
  PixelAccessory,
  PixelCompanion,
  SkinTone,
} from '../types/wedding';
import { PixelCompanionGroup } from './PixelCompanions';
import { Pixel8BitHead } from './PixelCoupleSprites';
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
      viewBox="0 0 12 12"
      width="32"
      height="32"
      shapeRendering="crispEdges"
      className="pixel-thumb-svg"
      aria-hidden="true"
    >
      <Pixel8BitHead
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
      viewBox="0 0 12 12"
      width="32"
      height="32"
      shapeRendering="crispEdges"
      className="pixel-thumb-svg"
      aria-hidden="true"
    >
      <Pixel8BitHead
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
        viewBox="0 0 12 12"
        width="32"
        height="32"
        shapeRendering="crispEdges"
        className="pixel-thumb-svg"
        aria-hidden="true"
      >
        <rect x="3" y="5" width="6" height="2" fill="currentColor" opacity="0.35" />
      </svg>
    );
  }

  if (accessory === 'bowtie-rose') {
    return (
      <svg
        viewBox="0 0 12 12"
        width="32"
        height="32"
        shapeRendering="crispEdges"
        className="pixel-thumb-svg"
        aria-hidden="true"
      >
        <rect x="4" y="2" width="4" height="4" fill="#E3546F" />
        <rect x="5" y="3" width="2" height="1" fill="#FFA6B8" />
        <rect x="5" y="6" width="2" height="4" fill="#5A8C58" />
        <rect x="3" y="7" width="2" height="1" fill="#6CA169" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 12 12"
      width="32"
      height="32"
      shapeRendering="crispEdges"
      className="pixel-thumb-svg"
      aria-hidden="true"
    >
      <Pixel8BitHead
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
        viewBox="0 0 12 15"
        width="32"
        height="40"
        shapeRendering="crispEdges"
        className="pixel-thumb-svg"
        aria-hidden="true"
      >
        <rect x="5" y="1" width="2" height="1" fill={s.shade} />
        <rect x="2" y="2" width="1" height="3" fill={s.base} />
        <rect x="9" y="2" width="1" height="3" fill={s.base} />
        <rect x="1" y="1" width="1" height="7" fill={o.accent} opacity="0.88" />
        <rect x="10" y="1" width="1" height="7" fill={o.accent} opacity="0.88" />
        <rect x="3" y="2" width="6" height="4" fill={o.primary} />
        <rect x="4" y="2" width="4" height="1" fill={o.accent} />
        <rect x="2" y="6" width="8" height="3" fill={o.primary} />
        <rect x="1" y="9" width="10" height="4" fill={o.primary} />
        <rect x="3" y="6" width="1" height="7" fill={o.secondary} />
        <rect x="8" y="6" width="1" height="7" fill={o.secondary} />
        <rect x="1" y="12" width="10" height="1" fill={o.secondary} />
        <rect x="3" y="13" width="2" height="1" fill={o.shoes} />
        <rect x="7" y="13" width="2" height="1" fill={o.shoes} />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 12 15"
      width="32"
      height="40"
      shapeRendering="crispEdges"
      className="pixel-thumb-svg"
      aria-hidden="true"
    >
      <rect x="5" y="1" width="2" height="1" fill={s.shade} />
      <rect x="3" y="2" width="6" height="6" fill={o.primary} />
      <rect x="5" y="2" width="2" height="3" fill={o.accent} />
      <rect x="5" y="3" width="2" height="1" fill={o.secondary} />
      <rect x="7" y="4" width="1" height="1" fill="#E68B8E" />
      <rect x="2" y="3" width="1" height="4" fill={o.secondary} />
      <rect x="2" y="7" width="1" height="1" fill={s.base} />
      <rect x="9" y="3" width="1" height="4" fill={o.secondary} />
      <rect x="9" y="7" width="1" height="1" fill={s.base} />
      <rect x="3" y="8" width="2" height="4" fill={o.secondary} />
      <rect x="7" y="8" width="2" height="4" fill={o.secondary} />
      <rect x="5" y="8" width="2" height="2" fill={o.primary} />
      <rect x="2" y="12" width="3" height="1" fill={o.shoes} />
      <rect x="7" y="12" width="3" height="1" fill={o.shoes} />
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
        shapeRendering="crispEdges"
        className="pixel-thumb-svg"
        aria-hidden="true"
      >
        <rect x="3" y="6" width="8" height="2" fill="currentColor" opacity="0.35" />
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
