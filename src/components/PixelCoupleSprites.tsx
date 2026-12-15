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
  /** 'left' = partner 1 (faces slightly right toward partner 2), 'right' = partner 2 */
  side: 'left' | 'right';
  expression?: 'normal' | 'blink' | 'happy' | 'blush' | 'awe';
  pose?: 'hold' | 'hug' | 'dance' | 'propose' | 'lantern' | 'toast' | 'pet';
  beat?: number;
}

/**
 * Smooth, anti-aliased Stardew-inspired character head (usable in full scene & preview tiles).
 * Coordinate space: 16x13 (head centered around x=8, y=7.5).
 */
export function SmoothCharacterHead({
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
  const hijabBase = o.kind === 'gown' ? o.primary : '#F7EFE6';
  const hijabShade = o.kind === 'gown' ? o.secondary : '#DDD0C2';
  const hijabOutline = o.kind === 'gown' ? o.outline : '#8F8073';
  const extraBlush = expression === 'blush' || expression === 'happy';

  return (
    <g shapeRendering="geometricPrecision">
      {/* === BACK LAYERS (Veil, Long Hair, Updo Bun, Bob, Hijab back) === */}
      {accessory === 'veil' && (
        <path
          d="M3.2,4.5 C1.5,6.8 1.2,11.5 1.8,15.5 L14.2,15.5 C14.8,11.5 14.5,6.8 12.8,4.5 Z"
          fill={o.accent}
          fillOpacity="0.72"
          stroke={o.outline}
          strokeOpacity="0.35"
          strokeWidth="0.35"
        />
      )}

      {hairStyle === 'long-flow' && (
        <g>
          <path
            d="M3.0,5.0 C2.0,6.5 1.9,11.2 2.4,13.6 C3.4,14.2 4.6,13.8 5.0,12.8 L11.0,12.8 C11.4,13.8 12.6,14.2 13.6,13.6 C14.1,11.2 14.0,6.5 13.0,5.0 Z"
            fill={h.shade}
            stroke={h.outline}
            strokeWidth="0.45"
            strokeLinejoin="round"
          />
          <path
            d="M3.2,6.2 C2.7,8.2 2.7,11.0 3.2,12.8 L4.4,12.4 L4.2,6.4 Z"
            fill={h.base}
          />
          <path
            d="M12.8,6.2 C13.3,8.2 13.3,11.0 12.8,12.8 L11.6,12.4 L11.8,6.4 Z"
            fill={h.base}
          />
        </g>
      )}

      {hairStyle === 'bob' && (
        <path
          d="M3.0,5.2 C2.1,6.8 2.2,9.8 3.2,11.4 C4.1,11.9 4.8,11.4 5.0,10.6 L11.0,10.6 C11.2,11.4 11.9,11.9 12.8,11.4 C13.8,9.8 13.9,6.8 13.0,5.2 Z"
          fill={h.shade}
          stroke={h.outline}
          strokeWidth="0.45"
          strokeLinejoin="round"
        />
      )}

      {hairStyle === 'updo' && (
        <g>
          <ellipse
            cx="8"
            cy="2.1"
            rx="2.6"
            ry="1.7"
            fill={h.base}
            stroke={h.outline}
            strokeWidth="0.45"
          />
          <ellipse cx="7.4" cy="1.6" rx="1.1" ry="0.55" fill={h.highlight} opacity="0.8" />
        </g>
      )}

      {isHijab && (
        <path
          d="M2.6,5.8 C2.4,2.5 5.0,1.4 8.0,1.4 C11.0,1.4 13.6,2.5 13.4,5.8 L13.8,11.8 C13.8,13.0 11.5,14.2 8.0,14.2 C4.5,14.2 2.2,13.0 2.2,11.8 Z"
          fill={hijabBase}
          stroke={hijabOutline}
          strokeWidth="0.45"
          strokeLinejoin="round"
        />
      )}

      {/* === EARS (hidden under hijab/long hair) === */}
      {!isHijab && hairStyle !== 'long-flow' && hairStyle !== 'bob' && (
        <>
          <ellipse
            cx="3.3"
            cy="8.0"
            rx="0.75"
            ry="1.1"
            fill={s.base}
            stroke={s.outline}
            strokeWidth="0.4"
          />
          <ellipse
            cx="12.7"
            cy="8.0"
            rx="0.75"
            ry="1.1"
            fill={s.base}
            stroke={s.outline}
            strokeWidth="0.4"
          />
        </>
      )}

      {/* === FACE (Smooth rounded Stardew oval with thin skin-tinted outline) === */}
      <rect
        x="3.6"
        y="3.8"
        width="8.8"
        height="7.6"
        rx="3.0"
        fill={s.base}
        stroke={s.outline}
        strokeWidth="0.45"
      />
      {/* Subtle chin shadow & forehead soft warmth */}
      <path
        d="M5.2,10.4 Q8.0,11.3 10.8,10.4"
        fill="none"
        stroke={s.shade}
        strokeWidth="0.7"
        strokeLinecap="round"
        opacity="0.75"
      />

      {/* === EYES & EXPRESSION === */}
      {expression === 'blink' || expression === 'blush' || expression === 'happy' ? (
        <g>
          {/* Happy curved smiling eyes */}
          <path
            d="M5.1,7.8 Q6.0,6.9 6.9,7.8"
            fill="none"
            stroke="#2B1D26"
            strokeWidth="0.62"
            strokeLinecap="round"
          />
          <path
            d="M9.1,7.8 Q10.0,6.9 10.9,7.8"
            fill="none"
            stroke="#2B1D26"
            strokeWidth="0.62"
            strokeLinecap="round"
          />
          {/* Sweet tiny smile */}
          <path
            d="M7.3,9.5 Q8.0,10.1 8.7,9.5"
            fill="none"
            stroke={s.outline}
            strokeWidth="0.45"
            strokeLinecap="round"
          />
        </g>
      ) : (
        <g>
          {/* Left expressive Stardew eye: soft white sclera + dark iris + bright catchlight */}
          <rect x="5.1" y="6.6" width="1.75" height="2.0" rx="0.65" fill="#FFFDFB" />
          <rect x="5.65" y="6.7" width="1.15" height="1.85" rx="0.5" fill="#291D28" />
          <circle cx="6.0" cy="7.15" r="0.32" fill="#FFFFFF" />

          {/* Right expressive Stardew eye */}
          <rect x="9.15" y="6.6" width="1.75" height="2.0" rx="0.65" fill="#FFFDFB" />
          <rect x="9.2" y="6.7" width="1.15" height="1.85" rx="0.5" fill="#291D28" />
          <circle cx="9.6" cy="7.15" r="0.32" fill="#FFFFFF" />

          {expression === 'awe' ? (
            <ellipse cx="8.0" cy="9.6" rx="0.55" ry="0.48" fill="#C76B7A" />
          ) : (
            <path
              d="M7.4,9.5 Q8.0,9.95 8.6,9.5"
              fill="none"
              stroke={s.outline}
              strokeWidth="0.4"
              strokeLinecap="round"
              opacity="0.85"
            />
          )}
        </g>
      )}

      {/* Soft rosy anti-aliased cheeks */}
      <ellipse
        cx="4.85"
        cy="8.9"
        rx={extraBlush ? 0.95 : 0.72}
        ry={extraBlush ? 0.52 : 0.4}
        fill={extraBlush ? '#F47C94' : s.blush}
        opacity={extraBlush ? 0.72 : 0.52}
      />
      <ellipse
        cx="11.15"
        cy="8.9"
        rx={extraBlush ? 0.95 : 0.72}
        ry={extraBlush ? 0.52 : 0.4}
        fill={extraBlush ? '#F47C94' : s.blush}
        opacity={extraBlush ? 0.72 : 0.52}
      />

      {/* === FRONT HAIR LAYER (Natural layered strands, NO hat/helmet look!) === */}
      {hairStyle === 'textured' && (
        <g>
          {/* Main layered hair crown with textured organic bangs leaving forehead visible */}
          <path
            d="M3.1,6.9 C2.7,5.0 3.3,2.5 5.4,1.9 C6.1,1.3 7.4,1.3 8.4,1.7 C9.6,1.2 11.2,1.8 12.1,3.0 C13.0,4.2 13.1,5.7 12.8,6.9 L12.0,6.2 L11.7,4.9 L10.7,5.7 L9.8,4.6 L8.6,5.9 L7.4,4.7 L6.1,5.8 L5.1,4.8 L4.1,6.0 Z"
            fill={h.base}
            stroke={h.outline}
            strokeWidth="0.42"
            strokeLinejoin="round"
          />
          {/* Subtle darker temple depth & bang shadows */}
          <path
            d="M3.4,5.4 L4.0,6.4 L4.5,5.3 Z M12.5,5.4 L11.9,6.4 L11.4,5.3 Z"
            fill={h.shade}
          />
          {/* Smooth anti-aliased glossy crown highlights */}
          <path
            d="M5.2,3.1 Q6.6,2.4 7.9,3.0"
            fill="none"
            stroke={h.highlight}
            strokeWidth="0.7"
            strokeLinecap="round"
            opacity="0.82"
          />
          <path
            d="M9.2,3.0 Q10.3,2.6 11.1,3.4"
            fill="none"
            stroke={h.highlight}
            strokeWidth="0.6"
            strokeLinecap="round"
            opacity="0.75"
          />
        </g>
      )}

      {hairStyle === 'side-part' && (
        <g>
          <path
            d="M3.2,6.8 C2.9,4.6 3.7,2.1 6.0,1.7 C8.2,1.3 11.4,1.9 12.4,3.7 C13.0,4.8 13.0,6.0 12.7,6.8 L11.9,5.8 C11.4,4.5 9.8,4.2 8.2,4.8 L6.2,5.6 L5.4,4.4 L4.3,5.6 Z"
            fill={h.base}
            stroke={h.outline}
            strokeWidth="0.42"
            strokeLinejoin="round"
          />
          <path
            d="M6.4,2.9 Q8.6,2.2 10.8,3.2"
            fill="none"
            stroke={h.highlight}
            strokeWidth="0.7"
            strokeLinecap="round"
            opacity="0.8"
          />
        </g>
      )}

      {hairStyle === 'curly' && (
        <g>
          <path
            d="M3.0,6.8 C2.2,5.6 2.5,3.7 3.8,3.0 C4.0,1.7 5.8,1.2 7.2,1.7 C8.3,1.0 10.2,1.3 10.9,2.4 C12.4,2.6 13.4,4.2 13.0,5.8 L12.5,6.8 C11.8,5.9 11.3,5.2 10.5,5.5 C9.8,5.9 9.0,5.2 8.2,5.6 C7.3,6.0 6.5,5.2 5.6,5.6 C4.7,5.9 4.0,5.5 3.5,6.5 Z"
            fill={h.base}
            stroke={h.outline}
            strokeWidth="0.42"
            strokeLinejoin="round"
          />
          <circle cx="5.4" cy="3.1" r="0.65" fill={h.highlight} opacity="0.72" />
          <circle cx="8.2" cy="2.6" r="0.72" fill={h.highlight} opacity="0.78" />
          <circle cx="10.7" cy="3.3" r="0.6" fill={h.highlight} opacity="0.7" />
        </g>
      )}

      {hairStyle === 'slick' && (
        <g>
          <path
            d="M3.3,6.5 C3.1,4.8 3.6,2.6 5.2,1.8 C7.0,1.0 10.2,1.2 11.9,2.5 C12.8,3.4 13.0,5.0 12.6,6.5 L12.0,5.4 C11.6,4.0 10.1,3.5 8.0,3.6 C5.9,3.7 4.4,4.2 3.9,5.5 Z"
            fill={h.base}
            stroke={h.outline}
            strokeWidth="0.42"
            strokeLinejoin="round"
          />
          <path
            d="M5.4,2.5 Q8.2,1.8 10.9,2.8"
            fill="none"
            stroke={h.highlight}
            strokeWidth="0.75"
            strokeLinecap="round"
            opacity="0.85"
          />
        </g>
      )}

      {(hairStyle === 'long-flow' || hairStyle === 'updo' || hairStyle === 'bob') && (
        <g>
          {/* Soft romantic parted bangs + face-framing locks */}
          <path
            d="M3.0,7.2 C2.8,4.6 4.1,1.9 8.0,1.8 C11.9,1.9 13.2,4.6 13.0,7.2 C12.5,8.2 12.1,9.0 11.7,8.8 L11.5,5.5 C10.6,5.2 9.2,4.8 8.0,4.2 C6.8,4.8 5.4,5.2 4.5,5.5 L4.3,8.8 C3.9,9.0 3.5,8.2 3.0,7.2 Z"
            fill={h.base}
            stroke={h.outline}
            strokeWidth="0.42"
            strokeLinejoin="round"
          />
          {/* Glossy curved Stardew hair sheen */}
          <path
            d="M4.8,3.4 Q6.3,2.5 7.6,3.1"
            fill="none"
            stroke={h.highlight}
            strokeWidth="0.68"
            strokeLinecap="round"
            opacity="0.85"
          />
          <path
            d="M8.5,3.1 Q9.8,2.5 11.2,3.4"
            fill="none"
            stroke={h.highlight}
            strokeWidth="0.68"
            strokeLinecap="round"
            opacity="0.85"
          />
        </g>
      )}

      {isHijab && (
        <g>
          {/* Inner hijab underscarf & soft draped fold around chin */}
          <path
            d="M3.5,6.0 C3.6,3.4 5.5,2.4 8.0,2.4 C10.5,2.4 12.4,3.4 12.5,6.0 C12.0,4.2 10.3,3.5 8.0,3.5 C5.7,3.5 4.0,4.2 3.5,6.0 Z"
            fill={hijabShade}
          />
          <path
            d="M3.5,9.6 Q8.0,12.8 12.5,9.6 L13.1,12.2 Q8.0,14.2 2.9,12.2 Z"
            fill={hijabBase}
            stroke={hijabOutline}
            strokeWidth="0.38"
          />
          <path
            d="M5.0,11.6 Q8.0,12.8 11.0,11.6"
            fill="none"
            stroke={hijabShade}
            strokeWidth="0.45"
            strokeLinecap="round"
          />
          {/* Tiny pearl brooch under chin */}
          <circle cx="8.0" cy="11.6" r="0.5" fill="#FFFDF9" stroke="#D9B774" strokeWidth="0.25" />
        </g>
      )}

      {/* === HEAD & FACE ACCESSORIES === */}
      {accessory === 'glasses' && (
        <g fill="#E6F4FF" fillOpacity="0.28" stroke="#362734" strokeWidth="0.42">
          <rect x="4.6" y="6.35" width="2.7" height="2.35" rx="0.6" />
          <rect x="8.7" y="6.35" width="2.7" height="2.35" rx="0.6" />
          <line x1="7.3" y1="7.4" x2="8.7" y2="7.4" />
        </g>
      )}

      {accessory === 'tiara' && (
        <g>
          <path
            d="M5.0,2.4 L6.2,1.2 L8.0,0.6 L9.8,1.2 L11.0,2.4 Z"
            fill="#FBE5AE"
            stroke="#A8823B"
            strokeWidth="0.32"
            strokeLinejoin="round"
          />
          <circle cx="8.0" cy="1.15" r="0.45" fill="#FFFDF9" />
          <circle cx="6.2" cy="1.75" r="0.32" fill="#FFFDF9" />
          <circle cx="9.8" cy="1.75" r="0.32" fill="#FFFDF9" />
        </g>
      )}

      {accessory === 'flower-crown' && (
        <g>
          <path
            d="M3.8,3.6 Q8.0,2.1 12.2,3.6"
            fill="none"
            stroke="#598258"
            strokeWidth="0.9"
            strokeLinecap="round"
          />
          <circle cx="5.2" cy="3.1" r="0.72" fill="#F5A3B8" />
          <circle cx="8.0" cy="2.6" r="0.82" fill="#FFF6DE" />
          <circle cx="8.0" cy="2.6" r="0.32" fill="#F2B866" />
          <circle cx="10.8" cy="3.1" r="0.72" fill="#F5A3B8" />
          <circle cx="6.6" cy="2.8" r="0.52" fill="#FFD3DC" />
          <circle cx="9.4" cy="2.8" r="0.52" fill="#FFD3DC" />
        </g>
      )}

      {accessory === 'peci' && (
        <g>
          <path
            d="M4.0,3.6 L4.4,1.0 C4.6,0.6 11.4,0.6 11.6,1.0 L12.0,3.6 Q8.0,4.2 4.0,3.6 Z"
            fill="#242029"
            stroke="#131018"
            strokeWidth="0.38"
            strokeLinejoin="round"
          />
          <path
            d="M4.3,3.1 Q8.0,3.6 11.7,3.1"
            fill="none"
            stroke="#E4BF6B"
            strokeWidth="0.35"
            opacity="0.9"
          />
        </g>
      )}

      {accessory === 'blangkon' && (
        <g>
          <path
            d="M3.6,4.2 C3.7,1.8 5.5,1.0 8.0,1.0 C10.5,1.0 12.3,1.8 12.4,4.2 Q8.0,3.4 3.6,4.2 Z"
            fill="#6E4427"
            stroke="#3C2212"
            strokeWidth="0.38"
            strokeLinejoin="round"
          />
          <path
            d="M4.2,3.4 Q8.0,2.5 11.8,3.4"
            fill="none"
            stroke="#E7C173"
            strokeWidth="0.5"
            strokeDasharray="1.1 0.8"
          />
          <path
            d="M5.2,2.2 Q8.0,1.6 10.8,2.2"
            fill="none"
            stroke="#D9A85B"
            strokeWidth="0.35"
          />
        </g>
      )}
    </g>
  );
}

/**
 * Full-body smooth anti-aliased Stardew-inspired wedding character (16x26 coordinate space).
 */
export function SmoothWeddingCharacter({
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
  const danceShift = pose === 'dance' && beat === 1 ? 0.8 : 0;

  return (
    <g shapeRendering="geometricPrecision">
      {/* === BODY / OUTFIT === */}
      {isGown ? (
        <g>
          {/* Neck */}
          <rect x="6.9" y="10.8" width="2.2" height="1.6" rx="0.5" fill={s.shade} />

          {/* Flowing A-line bridal gown skirt / kebaya skirt */}
          <path
            d={`M5.0,15.5 L11.0,15.5 L${13.4 + danceShift},23.6 Q8.0,24.4 ${2.6 - danceShift},23.6 Z`}
            fill={o.primary}
            stroke={o.outline}
            strokeWidth="0.45"
            strokeLinejoin="round"
          />
          {/* Soft vertical skirt pleats */}
          <path
            d="M6.4,16.2 L5.3,23.4 M9.6,16.2 L10.7,23.4"
            stroke={o.secondary}
            strokeWidth="0.65"
            strokeLinecap="round"
            opacity="0.72"
          />
          <path
            d="M8.0,16.4 L8.0,23.6"
            stroke={o.highlight}
            strokeWidth="0.6"
            strokeLinecap="round"
            opacity="0.65"
          />
          {/* Gown bodice */}
          <path
            d="M5.2,12.1 C5.2,11.6 10.8,11.6 10.8,12.1 L11.2,16.0 L4.8,16.0 Z"
            fill={o.primary}
            stroke={o.outline}
            strokeWidth="0.45"
            strokeLinejoin="round"
          />
          {/* Sweetheart neckline / lace trim & waist sash */}
          <path
            d="M5.8,12.3 Q8.0,13.4 10.2,12.3"
            fill="none"
            stroke={o.accent}
            strokeWidth="0.8"
            strokeLinecap="round"
          />
          <rect x="5.0" y="15.1" width="6.0" height="0.95" rx="0.4" fill={o.secondary} />
          {/* Dainty shoes */}
          <ellipse cx="6.2" cy="24.2" rx="1.15" ry="0.65" fill={o.shoes} />
          <ellipse cx="9.8" cy="24.2" rx="1.15" ry="0.65" fill={o.shoes} />
        </g>
      ) : (
        <g>
          {/* Neck */}
          <rect x="6.9" y="10.8" width="2.2" height="1.6" rx="0.5" fill={s.shade} />

          {/* Trousers */}
          {pose === 'dance' && beat === 1 ? (
            <g>
              <path
                d="M4.8,18.2 L7.6,18.2 L6.7,23.2 L4.1,23.2 Z"
                fill={o.secondary}
                stroke={o.outline}
                strokeWidth="0.45"
                strokeLinejoin="round"
              />
              <path
                d="M8.4,18.2 L11.2,18.2 L11.9,23.2 L9.3,23.2 Z"
                fill={o.secondary}
                stroke={o.outline}
                strokeWidth="0.45"
                strokeLinejoin="round"
              />
              <ellipse cx="5.2" cy="23.9" rx="1.5" ry="0.8" fill={o.shoes} />
              <ellipse cx="10.8" cy="23.9" rx="1.5" ry="0.8" fill={o.shoes} />
            </g>
          ) : (
            <g>
              <rect
                x="4.8"
                y="18.2"
                width="2.9"
                height="5.2"
                rx="0.7"
                fill={o.secondary}
                stroke={o.outline}
                strokeWidth="0.45"
              />
              <rect
                x="8.3"
                y="18.2"
                width="2.9"
                height="5.2"
                rx="0.7"
                fill={o.secondary}
                stroke={o.outline}
                strokeWidth="0.45"
              />
              <ellipse cx="6.1" cy="23.9" rx="1.55" ry="0.8" fill={o.shoes} />
              <ellipse cx="9.9" cy="23.9" rx="1.55" ry="0.8" fill={o.shoes} />
            </g>
          )}

          {/* Tailored suit jacket / beskap */}
          <path
            d="M4.3,12.4 C4.3,11.7 11.7,11.7 11.7,12.4 L11.5,18.8 L4.5,18.8 Z"
            fill={o.primary}
            stroke={o.outline}
            strokeWidth="0.45"
            strokeLinejoin="round"
          />
          {/* Subtle jacket shoulder highlight */}
          <path
            d="M4.8,12.6 L6.0,12.6 M10.0,12.6 L11.2,12.6"
            stroke={o.highlight}
            strokeWidth="0.55"
            strokeLinecap="round"
            opacity="0.7"
          />
          {/* Shirt V + tie */}
          <polygon points="6.4,11.9 9.6,11.9 8.0,15.6" fill={o.accent} />
          <path
            d="M8.0,12.2 L8.0,15.4"
            stroke={o.secondary}
            strokeWidth="0.85"
            strokeLinecap="round"
          />
          {/* Bowtie / Rose boutonniere accent */}
          {accessory === 'bowtie-rose' && (
            <g>
              <circle cx="9.9" cy="14.0" r="0.65" fill="#E3546F" />
              <circle cx="9.7" cy="13.8" r="0.22" fill="#FF9EB0" />
              <rect x="9.6" y="14.5" width="0.5" height="0.8" rx="0.2" fill="#5A8C58" />
            </g>
          )}
        </g>
      )}

      {/* === ARMS & PROPS === */}
      {/* Outer arm */}
      {pose === 'lantern' ? (
        <g>
          <path
            d={isLeft ? 'M4.4,12.8 L2.2,8.4' : 'M11.6,12.8 L13.8,8.4'}
            stroke={isGown ? s.base : o.primary}
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <circle cx={isLeft ? 2.1 : 13.9} cy="8.2" r="0.85" fill={s.base} stroke={s.outline} strokeWidth="0.3" />
          {/* Warm glowing lantern hanging from raised hand */}
          <line x1={isLeft ? 2.1 : 13.9} y1="7.4" x2={isLeft ? 2.1 : 13.9} y2="4.6" stroke="#C8A984" strokeWidth="0.35" />
          <rect
            x={isLeft ? 0.8 : 12.6}
            y="2.1"
            width="2.6"
            height="2.7"
            rx="0.7"
            fill={beat === 0 ? '#FFF2B2' : '#FFD36B'}
            stroke="#C97D38"
            strokeWidth="0.35"
          />
        </g>
      ) : pose === 'toast' ? (
        <g>
          <path
            d={isLeft ? 'M4.4,13.0 L2.3,10.2' : 'M11.6,13.0 L13.7,10.2'}
            stroke={isGown ? s.base : o.primary}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle cx={isLeft ? 2.2 : 13.8} cy="10.0" r="0.8" fill={s.base} stroke={s.outline} strokeWidth="0.3" />
          {/* Sparkling champagne flute */}
          <path
            d={isLeft ? 'M1.4,7.4 L2.9,7.4 L2.5,9.5 L1.8,9.5 Z' : 'M13.1,7.4 L14.6,7.4 L14.2,9.5 L13.5,9.5 Z'}
            fill="#FFE9A3"
            stroke="#D6B15E"
            strokeWidth="0.3"
          />
          <line x1={isLeft ? 2.15 : 13.85} y1="9.5" x2={isLeft ? 2.15 : 13.85} y2="10.6" stroke="#F4E3B6" strokeWidth="0.35" />
        </g>
      ) : (
        <g>
          {/* Relaxed outer arm */}
          <path
            d={isLeft ? 'M4.4,12.8 L3.2,16.8' : 'M11.6,12.8 L12.8,16.6'}
            stroke={isGown ? s.base : o.secondary}
            strokeWidth="1.85"
            strokeLinecap="round"
          />
          <circle
            cx={isLeft ? 3.2 : 12.8}
            cy="17.0"
            r="0.8"
            fill={s.base}
            stroke={s.outline}
            strokeWidth="0.3"
          />
          {/* Bride carries a lush pastel bouquet on outer hand */}
          {isGown && pose !== 'pet' && (
            <g transform={isLeft ? 'translate(1.2, 14.5)' : 'translate(11.3, 14.5)'}>
              <ellipse cx="1.6" cy="2.6" rx="1.6" ry="0.9" fill="#638E5C" />
              <circle cx="0.9" cy="1.8" r="0.95" fill="#E8728B" />
              <circle cx="2.3" cy="1.8" r="0.9" fill="#F7A7BA" />
              <circle cx="1.6" cy="1.1" r="0.85" fill="#FFF3D4" />
            </g>
          )}
        </g>
      )}

      {/* Inner arm (reaching toward partner) */}
      {pose === 'propose' && isLeft ? (
        <g>
          <path d="M11.4,13.4 L15.2,13.2" stroke={o.primary} strokeWidth="1.85" strokeLinecap="round" />
          <circle cx="15.4" cy="13.2" r="0.8" fill={s.base} />
          {/* Velvet ring box & sparkling diamond */}
          <rect x="14.5" y="10.9" width="2.2" height="1.8" rx="0.4" fill="#6A1B32" stroke="#3B0D1C" strokeWidth="0.3" />
          <circle cx="15.6" cy="10.8" r="0.65" fill="#FFE68C" />
          <circle cx="15.6" cy="10.5" r="0.4" fill="#FFFFFF" />
        </g>
      ) : (
        <path
          d={
            isLeft
              ? `M11.4,13.2 L14.4,${pose === 'dance' ? 12.2 : pose === 'hug' ? 13.8 : 14.4}`
              : `M4.6,13.2 L1.6,${pose === 'dance' ? 12.2 : pose === 'hug' ? 13.8 : 14.4}`
          }
          stroke={isGown ? s.base : o.primary}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      )}

      {/* === HEAD === */}
      <g transform="translate(0, 0.2)">
        <SmoothCharacterHead
          hair={hair}
          hairStyle={hairStyle}
          skin={skin}
          outfit={outfit}
          accessory={accessory}
          expression={expression}
        />
      </g>
    </g>
  );
}
