import type { CoupleAppearance, HairTone, OutfitStyle, SceneTheme } from '../types/wedding';

interface PixelSceneProps {
  theme: SceneTheme;
  appearance: CoupleAppearance;
  compact?: boolean;
}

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

function PixelCharacter({
  x,
  y,
  hair,
  outfit,
  facing = 'right',
}: {
  x: number;
  y: number;
  hair: HairTone;
  outfit: OutfitStyle;
  facing?: 'left' | 'right';
}) {
  const h = HAIR_COLORS[hair] ?? HAIR_COLORS.ebony;
  const o = OUTFIT_COLORS[outfit] ?? OUTFIT_COLORS['slate-suit'];
  const skin = '#F2C7A6';
  const skinShade = '#D9A785';
  const blush = '#E2988E';

  if (o.kind === 'gown') {
    return (
      <g transform={`translate(${x}, ${y})`}>
        {/* Soft pixel ground shadow */}
        <rect x="-1" y="18" width="12" height="1" fill="#2A1622" opacity="0.28" />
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
        {/* Eyes & cheeks */}
        <rect x="3" y="4" width="1" height="1" fill="#231922" />
        <rect x="6" y="4" width="1" height="1" fill="#231922" />
        <rect x="2" y="5" width="1" height="1" fill={blush} />
        <rect x="7" y="5" width="1" height="1" fill={blush} />
        {/* Neck */}
        <rect x="4" y="7" width="2" height="1" fill={skinShade} />
        {/* Gown bodice & sleeves */}
        <rect x="2" y="8" width="6" height="3" fill={o.primary} />
        <rect x="1" y="8" width="1" height="3" fill={skin} />
        <rect x="8" y="8" width="1" height="3" fill={skin} />
        {/* Tiny pixel bouquet */}
        <rect x={facing === 'left' ? 1 : 7} y="10" width="2" height="2" fill="#D96E7E" />
        <rect x={facing === 'left' ? 2 : 8} y="9" width="1" height="1" fill="#FBE1B5" />
        <rect x={facing === 'left' ? 1 : 7} y="11" width="2" height="1" fill="#6F8C65" />
        {/* Flowing pixel skirt */}
        <rect x="2" y="11" width="6" height="2" fill={o.primary} />
        <rect x="1" y="13" width="8" height="3" fill={o.primary} />
        <rect x="0" y="16" width="10" height="2" fill={o.primary} />
        <rect x="2" y="13" width="1" height="5" fill={o.secondary} />
        <rect x="7" y="13" width="1" height="5" fill={o.secondary} />
        <rect x="0" y="17" width="10" height="1" fill={o.secondary} />
      </g>
    );
  }

  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Ground shadow */}
      <rect x="-1" y="18" width="12" height="1" fill="#2A1622" opacity="0.28" />
      {/* Hair */}
      <rect x="2" y="0" width="6" height="2" fill={h.base} />
      <rect x="1" y="1" width="8" height="2" fill={h.base} />
      <rect x="1" y="2" width="1" height="2" fill={h.shade} />
      <rect x="8" y="2" width="1" height="2" fill={h.shade} />
      {/* Face */}
      <rect x="2" y="2" width="6" height="5" fill={skin} />
      <rect x="2" y="6" width="6" height="1" fill={skinShade} />
      {/* Eyes & blush */}
      <rect x="3" y="4" width="1" height="1" fill="#231922" />
      <rect x="6" y="4" width="1" height="1" fill="#231922" />
      <rect x="2" y="5" width="1" height="1" fill={blush} />
      <rect x="7" y="5" width="1" height="1" fill={blush} />
      {/* Suit jacket */}
      <rect x="2" y="7" width="6" height="6" fill={o.primary} />
      <rect x="1" y="8" width="1" height="4" fill={o.secondary} />
      <rect x="8" y="8" width="1" height="4" fill={o.secondary} />
      {/* Shirt V & bowtie/bouttonniere */}
      <rect x="4" y="7" width="2" height="3" fill={o.accent} />
      <rect x="4" y="8" width="2" height="1" fill={o.secondary} />
      <rect x="6" y="9" width="1" height="1" fill="#E68B8E" />
      {/* Hands */}
      <rect x="1" y="12" width="1" height="1" fill={skin} />
      <rect x="8" y="12" width="1" height="1" fill={skin} />
      {/* Trousers */}
      <rect x="2" y="13" width="2" height="4" fill={o.secondary} />
      <rect x="6" y="13" width="2" height="4" fill={o.secondary} />
      <rect x="4" y="13" width="2" height="2" fill={o.primary} />
      {/* Shoes */}
      <rect x="1" y="17" width="3" height="1" fill={o.shoes} />
      <rect x="6" y="17" width="3" height="1" fill={o.shoes} />
    </g>
  );
}

export function PixelScene({ theme, appearance, compact = false }: PixelSceneProps) {
  return (
    <div className={compact ? 'pixel-scene-wrap pixel-scene-compact' : 'pixel-scene-wrap'}>
      <svg
        viewBox="0 0 160 52"
        preserveAspectRatio="xMidYMax slice"
        shapeRendering="crispEdges"
        className="pixel-scene-svg"
        role="img"
        aria-label="Pixel art wedding couple illustration"
      >
        {theme === 'sunset-beach' && (
          <>
            {/* Stepped dusk horizon bands */}
            <rect x="0" y="0" width="160" height="8" fill="#5D263E" opacity="0.25" />
            <rect x="0" y="8" width="160" height="7" fill="#82394E" opacity="0.5" />
            <rect x="0" y="15" width="160" height="7" fill="#B55B5F" opacity="0.72" />
            <rect x="0" y="22" width="160" height="7" fill="#D88374" />
            <rect x="0" y="29" width="160" height="4" fill="#EBB493" />

            {/* Subtle pixel birds */}
            <g fill="#EBCAC4" opacity="0.72">
              <rect x="66" y="5" width="2" height="1" />
              <rect x="68" y="6" width="2" height="1" />
              <rect x="70" y="5" width="2" height="1" />
              <rect x="76" y="2" width="2" height="1" />
              <rect x="78" y="3" width="2" height="1" />
              <rect x="80" y="2" width="2" height="1" />
              <rect x="85" y="7" width="2" height="1" />
              <rect x="87" y="8" width="1" height="1" />
              <rect x="88" y="7" width="2" height="1" />
            </g>

            {/* Setting pixel sun */}
            <rect x="108" y="19" width="12" height="2" fill="#FDE0B8" />
            <rect x="105" y="21" width="18" height="2" fill="#FCE6C3" />
            <rect x="103" y="23" width="22" height="3" fill="#FFF0D6" />
            <rect x="101" y="26" width="26" height="5" fill="#FBE0BA" />

            {/* Stepped twilight ocean */}
            <rect x="0" y="31" width="160" height="7" fill="#6D536D" />
            <rect x="0" y="33" width="160" height="2" fill="#8A657A" />
            <rect x="0" y="36" width="160" height="2" fill="#5A4561" />
            {/* Sun reflection shimmer on ocean */}
            <rect x="106" y="32" width="16" height="1" fill="#FBE5C4" opacity="0.9" />
            <rect x="109" y="34" width="12" height="1" fill="#F8D2AA" opacity="0.85" />
            <rect x="111" y="36" width="8" height="1" fill="#EFA98E" opacity="0.75" />
            {/* Tiny gentle ocean wave highlights */}
            <rect x="14" y="34" width="12" height="1" fill="#B58E9A" opacity="0.55" />
            <rect x="52" y="32" width="15" height="1" fill="#B58E9A" opacity="0.55" />
            <rect x="136" y="35" width="14" height="1" fill="#B58E9A" opacity="0.55" />

            {/* Shoreline foam */}
            <rect x="0" y="38" width="160" height="2" fill="#F2DEC9" />
            <rect x="18" y="39" width="20" height="1" fill="#FFF5E8" />
            <rect x="68" y="38" width="26" height="1" fill="#FFF5E8" />
            <rect x="118" y="39" width="22" height="1" fill="#FFF5E8" />

            {/* Warm sandy beach */}
            <rect x="0" y="40" width="160" height="5" fill="#DFB89B" />
            <rect x="0" y="45" width="160" height="7" fill="#CFA184" />
            {/* Subtle sand texture pixels */}
            <rect x="12" y="42" width="2" height="1" fill="#C49377" />
            <rect x="33" y="46" width="3" height="1" fill="#B9886C" />
            <rect x="86" y="43" width="2" height="1" fill="#C49377" />
            <rect x="130" y="47" width="3" height="1" fill="#B9886C" />
            <rect x="145" y="42" width="2" height="1" fill="#EBCAB0" />
          </>
        )}

        {theme === 'starlight-garden' && (
          <>
            <rect x="0" y="0" width="160" height="16" fill="#212340" opacity="0.35" />
            <rect x="0" y="16" width="160" height="15" fill="#3B3F6B" opacity="0.7" />
            <rect x="0" y="29" width="160" height="5" fill="#5D608C" />
            {/* Pixel stars & crescent */}
            <g fill="#FFF2D6">
              <rect x="18" y="6" width="1" height="1" />
              <rect x="44" y="11" width="2" height="2" opacity="0.8" />
              <rect x="78" y="5" width="1" height="1" />
              <rect x="102" y="9" width="1" height="1" />
              <rect x="138" y="6" width="2" height="2" opacity="0.85" />
              <rect x="120" y="14" width="1" height="1" />
            </g>
            {/* Garden hedge silhouettes */}
            <rect x="0" y="32" width="160" height="7" fill="#394E43" />
            <rect x="6" y="28" width="24" height="4" fill="#394E43" />
            <rect x="128" y="27" width="26" height="5" fill="#394E43" />
            {/* Fairy light string */}
            <rect x="0" y="20" width="160" height="1" fill="#2A2844" opacity="0.5" />
            {[16, 36, 56, 76, 96, 116, 136].map((lx) => (
              <g key={lx}>
                <rect x={lx} y="21" width="2" height="2" fill="#FDE09D" />
                <rect x={lx - 1} y="20" width="4" height="4" fill="#FDE09D" opacity="0.2" />
              </g>
            ))}
            {/* Stone garden path */}
            <rect x="0" y="39" width="160" height="13" fill="#647B63" />
            <rect x="30" y="40" width="100" height="12" fill="#D5CCB9" />
            <rect x="30" y="40" width="100" height="1" fill="#EBE3D3" />
            <rect x="48" y="45" width="12" height="2" fill="#C4B9A5" />
            <rect x="98" y="47" width="14" height="2" fill="#C4B9A5" />
          </>
        )}

        {theme === 'sakura-dusk' && (
          <>
            <rect x="0" y="0" width="160" height="12" fill="#5A2846" opacity="0.3" />
            <rect x="0" y="12" width="160" height="12" fill="#9A4D6D" opacity="0.65" />
            <rect x="0" y="24" width="160" height="10" fill="#E39BAE" />
            {/* Distant hills */}
            <rect x="0" y="30" width="60" height="6" fill="#7D4963" />
            <rect x="45" y="28" width="75" height="8" fill="#6A3B54" />
            <rect x="105" y="31" width="55" height="5" fill="#7D4963" />
            {/* Sakura branches left & right */}
            <rect x="0" y="10" width="22" height="6" fill="#F7C6D4" />
            <rect x="4" y="16" width="14" height="4" fill="#EBA6BA" />
            <rect x="136" y="8" width="24" height="7" fill="#F7C6D4" />
            <rect x="142" y="15" width="18" height="4" fill="#EBA6BA" />
            {/* Falling pixel petals */}
            <g fill="#FFE4EC">
              <rect x="28" y="18" width="2" height="1" />
              <rect x="64" y="14" width="2" height="1" />
              <rect x="92" y="22" width="2" height="1" />
              <rect x="122" y="17" width="2" height="1" />
              <rect x="78" y="34" width="2" height="1" />
            </g>
            {/* Blossom courtyard */}
            <rect x="0" y="36" width="160" height="4" fill="#B57B8A" />
            <rect x="0" y="40" width="160" height="12" fill="#E4D2CB" />
            <rect x="0" y="40" width="160" height="1" fill="#F7EAE4" />
            <rect x="24" y="44" width="3" height="1" fill="#F3B8C8" />
            <rect x="116" y="46" width="3" height="1" fill="#F3B8C8" />
          </>
        )}

        {theme === 'ivory-terrace' && (
          <>
            <rect x="0" y="0" width="160" height="14" fill="#5A2F35" opacity="0.28" />
            <rect x="0" y="14" width="160" height="12" fill="#9E5B52" opacity="0.65" />
            <rect x="0" y="26" width="160" height="8" fill="#DF9F74" />
            {/* Minimalist pixel wedding arch centered behind couple */}
            <rect x="62" y="17" width="36" height="2" fill="#F9EFE2" />
            <rect x="60" y="19" width="4" height="21" fill="#F9EFE2" />
            <rect x="96" y="19" width="4" height="21" fill="#F9EFE2" />
            <rect x="64" y="19" width="32" height="1" fill="#DFC9B1" />
            {/* Arch florals */}
            <rect x="59" y="17" width="6" height="4" fill="#7D9673" />
            <rect x="61" y="18" width="3" height="2" fill="#F4C7C3" />
            <rect x="95" y="17" width="6" height="4" fill="#7D9673" />
            <rect x="96" y="18" width="3" height="2" fill="#FBE5B8" />
            {/* Terrace balustrade */}
            <rect x="0" y="35" width="160" height="2" fill="#EDE1D2" />
            <rect x="0" y="37" width="160" height="3" fill="#C9B49F" />
            {/* Warm stone terrace floor */}
            <rect x="0" y="40" width="160" height="12" fill="#E8D8C6" />
            <rect x="0" y="45" width="160" height="1" fill="#D4C0AA" />
            <rect x="40" y="40" width="1" height="12" fill="#D4C0AA" />
            <rect x="80" y="40" width="1" height="12" fill="#D4C0AA" />
            <rect x="120" y="40" width="1" height="12" fill="#D4C0AA" />
          </>
        )}

        {/* Tiny floating pixel heart between the couple */}
        <g transform="translate(76, 22)" opacity="0.88">
          <rect x="1" y="0" width="2" height="1" fill="#FFE6E9" />
          <rect x="5" y="0" width="2" height="1" fill="#FFE6E9" />
          <rect x="0" y="1" width="8" height="2" fill="#FFE6E9" />
          <rect x="1" y="3" width="6" height="1" fill="#FFE6E9" />
          <rect x="2" y="4" width="4" height="1" fill="#FFE6E9" />
          <rect x="3" y="5" width="2" height="1" fill="#FFE6E9" />
        </g>

        {/* Partner 1 (left) & Partner 2 (right) standing on the foreground */}
        <PixelCharacter
          x={44}
          y={27}
          hair={appearance.partner1Hair}
          outfit={appearance.partner1Outfit}
          facing="right"
        />
        <PixelCharacter
          x={106}
          y={27}
          hair={appearance.partner2Hair}
          outfit={appearance.partner2Outfit}
          facing="left"
        />
      </svg>
    </div>
  );
}
