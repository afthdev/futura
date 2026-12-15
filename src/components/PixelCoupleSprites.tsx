import type {
  HairStyle,
  HairTone,
  OutfitStyle,
  PixelAccessory,
  SkinTone,
} from '../types/wedding';
import { HAIR_COLORS, OUTFIT_COLORS, SKIN_COLORS } from './pixelPalette';

export interface CharacterRenderProps {
  hair: HairTone;
  hairStyle: HairStyle;
  skin: SkinTone;
  outfit: OutfitStyle;
  accessory: PixelAccessory;
  /** 'left' = partner 1, 'right' = partner 2 */
  side: 'left' | 'right';
  expression?: 'normal' | 'blink' | 'happy' | 'blush' | 'awe';
  pose?: 'hold' | 'hug' | 'dance' | 'propose' | 'lantern' | 'toast' | 'pet';
  beat?: number;
}

/**
 * Pure 8-bit pixel art head (12x11 grid, integer <rect> pixels, crispEdges)
 * styled to match PixelCompanions (clean un-outlined 8-bit sprites with soft shading).
 */
export function Pixel8BitHead({
  hair,
  hairStyle,
  skin,
  outfit,
  accessory = 'none',
  expression = 'normal',
}: {
  hair: HairTone;
  hairStyle: HairStyle;
  skin: SkinTone;
  outfit?: OutfitStyle;
  accessory?: PixelAccessory;
  expression?: 'normal' | 'blink' | 'happy' | 'blush' | 'awe';
}) {
  const h = HAIR_COLORS[hair] ?? HAIR_COLORS.ebony;
  const s = SKIN_COLORS[skin] ?? SKIN_COLORS.warm;
  const o = OUTFIT_COLORS[outfit ?? 'pearl-gown'] ?? OUTFIT_COLORS['pearl-gown'];
  const isHijab = hairStyle === 'hijab';
  const hijabBase = o.kind === 'gown' ? o.primary : '#F5ECE2';
  const hijabShade = o.kind === 'gown' ? o.secondary : '#D9CCBE';
  const extraBlush = expression === 'blush' || expression === 'happy';

  return (
    <g shapeRendering="crispEdges">
      {/* === BACK LAYERS (Veil, Long Hair, Bob, Updo, Hijab back) === */}
      {accessory === 'veil' && (
        <>
          <rect x="1" y="4" width="1" height="11" fill={o.accent} opacity="0.82" />
          <rect x="10" y="4" width="1" height="11" fill={o.accent} opacity="0.82" />
          <rect x="2" y="3" width="8" height="1" fill={o.accent} opacity="0.72" />
        </>
      )}

      {hairStyle === 'long-flow' && (
        <>
          <rect x="2" y="4" width="1" height="8" fill={h.base} />
          <rect x="9" y="4" width="1" height="8" fill={h.base} />
          <rect x="1" y="6" width="1" height="6" fill={h.shade} />
          <rect x="10" y="6" width="1" height="6" fill={h.shade} />
        </>
      )}

      {hairStyle === 'bob' && (
        <>
          <rect x="2" y="4" width="1" height="5" fill={h.base} />
          <rect x="9" y="4" width="1" height="5" fill={h.base} />
          <rect x="1" y="5" width="1" height="3" fill={h.shade} />
          <rect x="10" y="5" width="1" height="3" fill={h.shade} />
        </>
      )}

      {hairStyle === 'updo' && (
        <>
          <rect x="4" y="0" width="4" height="2" fill={h.base} />
          <rect x="5" y="0" width="2" height="1" fill={h.highlight} />
          <rect x="2" y="4" width="1" height="4" fill={h.shade} />
          <rect x="9" y="4" width="1" height="4" fill={h.shade} />
        </>
      )}

      {isHijab && (
        <>
          <rect x="3" y="1" width="6" height="1" fill={hijabBase} />
          <rect x="2" y="2" width="8" height="8" fill={hijabBase} />
          <rect x="2" y="9" width="8" height="2" fill={hijabShade} />
          <rect x="1" y="4" width="1" height="6" fill={hijabShade} />
          <rect x="10" y="4" width="1" height="6" fill={hijabShade} />
        </>
      )}

      {/* === 8-BIT FACE (6x5, clean pixel shading — no thick dark border!) === */}
      <rect x="3" y="4" width="6" height="5" fill={s.base} />
      <rect x="4" y="8" width="4" height="1" fill={s.shade} />
      {/* Tiny 1px pixel ears when hair is short */}
      {!isHijab && hairStyle !== 'long-flow' && hairStyle !== 'bob' && (
        <>
          <rect x="2" y="6" width="1" height="1" fill={s.shade} />
          <rect x="9" y="6" width="1" height="1" fill={s.shade} />
        </>
      )}

      {/* === 8-BIT EYES & CHEEKS (matches 1px Pet eye charm) === */}
      {expression === 'blink' || expression === 'blush' || expression === 'happy' ? (
        <>
          <rect x="4" y="6" width="1" height="1" fill="#231922" />
          <rect x="7" y="6" width="1" height="1" fill="#231922" />
          <rect x="3" y="7" width="1" height="1" fill="#F27C94" />
          <rect x="8" y="7" width="1" height="1" fill="#F27C94" />
        </>
      ) : (
        <>
          <rect x="4" y="6" width="1" height="1" fill="#231922" />
          <rect x="7" y="6" width="1" height="1" fill="#231922" />
          <rect x="3" y="7" width="1" height="1" fill={extraBlush ? '#F27C94' : s.blush} />
          <rect x="8" y="7" width="1" height="1" fill={extraBlush ? '#F27C94' : s.blush} />
          {expression === 'awe' && <rect x="5" y="8" width="2" height="1" fill="#D16B7F" />}
        </>
      )}

      {/* === 8-BIT HAIR STYLES (Natural pixel bangs — NEVER looks like a hat!) === */}
      {hairStyle === 'textured' && (
        <>
          {/* Choppy textured 8-bit hair tufts with forehead peeking between strands */}
          <rect x="4" y="1" width="4" height="1" fill={h.base} />
          <rect x="3" y="2" width="6" height="2" fill={h.base} />
          <rect x="2" y="3" width="1" height="3" fill={h.shade} />
          <rect x="9" y="3" width="1" height="3" fill={h.shade} />
          {/* Natural uneven bangs over forehead */}
          <rect x="3" y="4" width="1" height="1" fill={h.base} />
          <rect x="5" y="4" width="2" height="1" fill={h.base} />
          <rect x="8" y="4" width="1" height="1" fill={h.shade} />
          {/* Soft 8-bit hair sheen */}
          <rect x="4" y="2" width="2" height="1" fill={h.highlight} />
          <rect x="7" y="2" width="1" height="1" fill={h.highlight} />
        </>
      )}

      {hairStyle === 'side-part' && (
        <>
          <rect x="3" y="2" width="6" height="2" fill={h.base} />
          <rect x="4" y="1" width="4" height="1" fill={h.base} />
          <rect x="2" y="3" width="1" height="3" fill={h.shade} />
          <rect x="9" y="3" width="1" height="3" fill={h.shade} />
          {/* Side swept bangs with visible part on left */}
          <rect x="5" y="4" width="4" height="1" fill={h.base} />
          <rect x="5" y="2" width="3" height="1" fill={h.highlight} />
        </>
      )}

      {hairStyle === 'curly' && (
        <>
          <rect x="3" y="1" width="2" height="1" fill={h.base} />
          <rect x="6" y="1" width="3" height="1" fill={h.base} />
          <rect x="2" y="2" width="8" height="2" fill={h.base} />
          <rect x="2" y="4" width="1" height="2" fill={h.shade} />
          <rect x="9" y="4" width="1" height="2" fill={h.shade} />
          <rect x="3" y="4" width="1" height="1" fill={h.base} />
          <rect x="5" y="4" width="1" height="1" fill={h.base} />
          <rect x="7" y="4" width="2" height="1" fill={h.base} />
          <rect x="4" y="2" width="1" height="1" fill={h.highlight} />
          <rect x="7" y="2" width="1" height="1" fill={h.highlight} />
        </>
      )}

      {hairStyle === 'slick' && (
        <>
          <rect x="4" y="1" width="5" height="1" fill={h.base} />
          <rect x="3" y="2" width="6" height="2" fill={h.base} />
          <rect x="2" y="3" width="1" height="2" fill={h.shade} />
          <rect x="9" y="3" width="1" height="2" fill={h.shade} />
          <rect x="4" y="1" width="3" height="1" fill={h.highlight} />
          <rect x="7" y="2" width="2" height="1" fill={h.highlight} />
        </>
      )}

      {(hairStyle === 'long-flow' || hairStyle === 'updo' || hairStyle === 'bob') && (
        <>
          <rect x="3" y="2" width="6" height="2" fill={h.base} />
          <rect x="2" y="3" width="8" height="1" fill={h.base} />
          {/* Soft center-parted bangs */}
          <rect x="3" y="4" width="2" height="1" fill={h.base} />
          <rect x="7" y="4" width="2" height="1" fill={h.base} />
          {/* Glossy pixel sheen */}
          <rect x="4" y="2" width="4" height="1" fill={h.highlight} />
        </>
      )}

      {isHijab && (
        <>
          <rect x="3" y="3" width="6" height="1" fill={hijabShade} />
          <rect x="3" y="9" width="6" height="1" fill={hijabBase} />
          <rect x="5" y="9" width="2" height="1" fill="#FFFDF9" />
        </>
      )}

      {/* === 8-BIT ACCESSORIES === */}
      {accessory === 'glasses' && (
        <>
          <rect x="3" y="5" width="3" height="1" fill="#3B2B36" />
          <rect x="6" y="6" width="1" height="1" fill="#3B2B36" />
          <rect x="7" y="5" width="3" height="1" fill="#3B2B36" />
          <rect x="3" y="6" width="1" height="1" fill="#3B2B36" />
          <rect x="9" y="6" width="1" height="1" fill="#3B2B36" />
        </>
      )}

      {accessory === 'tiara' && (
        <>
          <rect x="4" y="1" width="4" height="1" fill="#FFFDF9" />
          <rect x="5" y="0" width="2" height="1" fill="#FBE5AE" />
        </>
      )}

      {accessory === 'flower-crown' && (
        <>
          <rect x="3" y="2" width="6" height="1" fill="#5D8C58" />
          <rect x="3" y="2" width="1" height="1" fill="#F5A3B8" />
          <rect x="5" y="1" width="2" height="1" fill="#FFF3D4" />
          <rect x="8" y="2" width="1" height="1" fill="#F5A3B8" />
        </>
      )}

      {accessory === 'peci' && (
        <>
          <rect x="3" y="0" width="6" height="2" fill="#231E26" />
          <rect x="3" y="2" width="6" height="1" fill="#E8C56E" />
        </>
      )}

      {accessory === 'blangkon' && (
        <>
          <rect x="3" y="1" width="6" height="2" fill="#6E4427" />
          <rect x="4" y="1" width="4" height="1" fill="#8C5934" />
          <rect x="3" y="2" width="2" height="1" fill="#E7C173" />
          <rect x="7" y="2" width="2" height="1" fill="#E7C173" />
        </>
      )}
    </g>
  );
}

/**
 * Pure 8-bit wedding character (12x20 integer grid, crispEdges) matching the Pet sprite art style.
 */
export function Pixel8BitCharacter({
  hair,
  hairStyle,
  skin,
  outfit,
  accessory,
  side,
  expression = 'normal',
  pose = 'hold',
  beat = 0,
}: CharacterRenderProps) {
  const o = OUTFIT_COLORS[outfit] ?? OUTFIT_COLORS['slate-suit'];
  const s = SKIN_COLORS[skin] ?? SKIN_COLORS.warm;
  const isGown = o.kind === 'gown';
  const isLeft = side === 'left';
  const danceStep = pose === 'dance' && beat === 1;

  return (
    <g shapeRendering="crispEdges">
      {/* === 8-BIT BODY / OUTFIT === */}
      {isGown ? (
        <>
          {/* Neck */}
          <rect x="5" y="9" width="2" height="1" fill={s.shade} />
          {/* Gown bodice / kebaya */}
          <rect x="3" y="10" width="6" height="4" fill={o.primary} />
          <rect x="4" y="10" width="4" height="1" fill={o.accent} />
          <rect x="3" y="13" width="6" height="1" fill={o.secondary} />
          {/* Flared 8-bit skirt */}
          <rect x="2" y="14" width="8" height="2" fill={o.primary} />
          <rect x={danceStep ? 0 : 1} y="16" width="10" height="3" fill={o.primary} />
          {/* Vertical pixel skirt pleats & hem */}
          <rect x="3" y="15" width="1" height="4" fill={o.secondary} />
          <rect x="8" y="15" width="1" height="4" fill={o.secondary} />
          <rect x={danceStep ? 0 : 1} y="18" width="10" height="1" fill={o.secondary} />
          {/* Dainty shoes */}
          <rect x="3" y="19" width="2" height="1" fill={o.shoes} />
          <rect x="7" y="19" width="2" height="1" fill={o.shoes} />
        </>
      ) : (
        <>
          {/* Neck */}
          <rect x="5" y="9" width="2" height="1" fill={s.shade} />
          {/* Tailored suit jacket / beskap */}
          <rect x="3" y="10" width="6" height="6" fill={o.primary} />
          <rect x="3" y="10" width="1" height="5" fill={o.highlight} opacity="0.5" />
          {/* Crisp shirt & tie */}
          <rect x="5" y="10" width="2" height="3" fill={o.accent} />
          <rect x="5" y="11" width="2" height="1" fill={o.secondary} />
          {accessory === 'bowtie-rose' && (
            <>
              <rect x="7" y="11" width="1" height="1" fill="#E3546F" />
              <rect x="7" y="12" width="1" height="1" fill="#5A8C58" />
            </>
          )}
          {/* Trousers & shoes */}
          {danceStep ? (
            <>
              <rect x="2" y="16" width="2" height="3" fill={o.secondary} />
              <rect x="8" y="16" width="2" height="3" fill={o.secondary} />
              <rect x="4" y="16" width="4" height="1" fill={o.primary} />
              <rect x="1" y="19" width="3" height="1" fill={o.shoes} />
              <rect x="8" y="19" width="3" height="1" fill={o.shoes} />
            </>
          ) : (
            <>
              <rect x="3" y="16" width="2" height="3" fill={o.secondary} />
              <rect x="7" y="16" width="2" height="3" fill={o.secondary} />
              <rect x="5" y="16" width="2" height="1" fill={o.primary} />
              <rect x="3" y="19" width="2" height="1" fill={o.shoes} />
              <rect x="7" y="19" width="2" height="1" fill={o.shoes} />
            </>
          )}
        </>
      )}

      {/* === OUTER ARM & PROPS === */}
      {pose === 'lantern' ? (
        isLeft ? (
          <>
            <rect x="2" y="8" width="1" height="4" fill={isGown ? s.base : o.primary} />
            <rect x="1" y="7" width="1" height="2" fill={s.base} />
            <rect x="1" y="5" width="1" height="2" fill="#C8A984" />
            <rect x="0" y="2" width="3" height="3" fill={beat === 0 ? '#FFF2B2' : '#FFD36B'} />
            <rect x="1" y="3" width="1" height="1" fill="#FFFFFF" />
          </>
        ) : (
          <>
            <rect x="9" y="8" width="1" height="4" fill={isGown ? s.base : o.primary} />
            <rect x="10" y="7" width="1" height="2" fill={s.base} />
            <rect x="10" y="5" width="1" height="2" fill="#C8A984" />
            <rect x="9" y="2" width="3" height="3" fill={beat === 1 ? '#FFF2B2' : '#FFD36B'} />
            <rect x="10" y="3" width="1" height="1" fill="#FFFFFF" />
          </>
        )
      ) : pose === 'toast' ? (
        isLeft ? (
          <>
            <rect x="2" y="9" width="1" height="3" fill={isGown ? s.base : o.primary} />
            <rect x="1" y="9" width="1" height="1" fill={s.base} />
            <rect x="1" y="6" width="2" height="2" fill="#FFE9A3" />
            <rect x="1" y="8" width="1" height="1" fill="#F4E3B6" />
          </>
        ) : (
          <>
            <rect x="9" y="9" width="1" height="3" fill={isGown ? s.base : o.primary} />
            <rect x="10" y="9" width="1" height="1" fill={s.base} />
            <rect x="9" y="6" width="2" height="2" fill="#FFE9A3" />
            <rect x="10" y="8" width="1" height="1" fill="#F4E3B6" />
          </>
        )
      ) : isLeft ? (
        <>
          <rect x="2" y="10" width="1" height="4" fill={isGown ? s.base : o.secondary} />
          <rect x="2" y="14" width="1" height="1" fill={s.base} />
          {isGown && pose !== 'pet' && (
            <>
              <rect x="1" y="12" width="2" height="2" fill="#E8728B" />
              <rect x="1" y="14" width="2" height="1" fill="#638E5C" />
            </>
          )}
        </>
      ) : (
        <>
          <rect x="9" y="10" width="1" height="4" fill={isGown ? s.base : o.secondary} />
          <rect x="9" y="14" width="1" height="1" fill={s.base} />
          {isGown && pose !== 'pet' && (
            <>
              <rect x="9" y="12" width="2" height="2" fill="#E8728B" />
              <rect x="10" y="11" width="1" height="1" fill="#FFF3D4" />
              <rect x="9" y="14" width="2" height="1" fill="#638E5C" />
            </>
          )}
        </>
      )}

      {/* === INNER ARM === */}
      {pose === 'propose' && isLeft ? (
        <>
          <rect x="9" y="11" width="3" height="1" fill={o.primary} />
          <rect x="11" y="11" width="1" height="1" fill={s.base} />
          {/* 8-bit velvet ring box & diamond */}
          <rect x="11" y="9" width="2" height="2" fill="#6A1B32" />
          <rect x="11" y="8" width="2" height="1" fill="#FFE68C" />
          <rect x="12" y="8" width="1" height="1" fill="#FFFFFF" />
        </>
      ) : isLeft ? (
        <rect
          x="9"
          y={pose === 'dance' ? 10 : 11}
          width="2"
          height="1"
          fill={isGown ? s.base : o.primary}
        />
      ) : (
        <rect
          x="1"
          y={pose === 'dance' ? 10 : 11}
          width="2"
          height="1"
          fill={isGown ? s.base : o.primary}
        />
      )}

      {/* === 8-BIT HEAD === */}
      <Pixel8BitHead
        hair={hair}
        hairStyle={hairStyle}
        skin={skin}
        outfit={outfit}
        accessory={accessory}
        expression={expression}
      />
    </g>
  );
}
