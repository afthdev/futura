import type { PixelCompanion } from '../types/wedding';

interface CompanionSpriteProps {
  companion: PixelCompanion;
  x?: number;
  y?: number;
  stepFrame?: number;
  walking?: boolean;
  facingLeft?: boolean;
  showShadow?: boolean;
}

/**
 * Crisp 12x12 pixel companion sprites (facing right by default; pass facingLeft to flip).
 * Designed to be embedded inside both PixelScene (main view) and BottomNav (walking dock),
 * as well as standalone thumbnail previews in Settings.
 */
export function PixelCompanionGroup({
  companion,
  x = 0,
  y = 0,
  stepFrame = 0,
  walking = false,
  facingLeft = false,
  showShadow = true,
}: CompanionSpriteProps) {
  if (companion === 'none') return null;

  const isStep = walking && stepFrame % 2 === 1;
  const idleBob = !walking && stepFrame % 2 === 1 ? -1 : 0;
  const flipTransform = facingLeft ? 'translate(12, 0) scale(-1, 1)' : undefined;

  if (companion === 'eagle') {
    const flapUp = stepFrame % 2 === 0;
    const hoverY = flapUp ? -2 : 0;
    return (
      <g transform={`translate(${x}, ${y})`}>
        {showShadow && <rect x="2" y="11" width="8" height="1" fill="#2A1622" opacity="0.2" />}
        <g transform={flipTransform}>
          <g transform={`translate(0, ${hoverY})`}>
            {/* Flapping wings */}
            {flapUp ? (
              <>
                <rect x="1" y="0" width="3" height="2" fill="#5A3925" />
                <rect x="2" y="2" width="4" height="2" fill="#704830" />
                <rect x="5" y="1" width="3" height="2" fill="#462B1B" />
              </>
            ) : (
              <>
                <rect x="1" y="5" width="4" height="2" fill="#5A3925" />
                <rect x="2" y="7" width="3" height="1" fill="#462B1B" />
              </>
            )}
            {/* Tail feathers */}
            <rect x="0" y="5" width="2" height="2" fill="#F8F4EC" />
            {/* Brown torso */}
            <rect x="2" y="4" width="6" height="3" fill="#6B442C" />
            <rect x="3" y="6" width="4" height="1" fill="#4D2F1E" />
            {/* White bald-eagle head */}
            <rect x="7" y="2" width="3" height="3" fill="#FFFDF9" />
            <rect x="9" y="3" width="1" height="1" fill="#1F181D" />
            {/* Golden hooked beak */}
            <rect x="10" y="3" width="2" height="1" fill="#F2BE42" />
            <rect x="11" y="4" width="1" height="1" fill="#D99B26" />
            {/* Golden talons */}
            <rect x="5" y="7" width="1" height="2" fill="#F2BE42" />
            <rect x="7" y="7" width="1" height="2" fill="#F2BE42" />
          </g>
        </g>
      </g>
    );
  }

  if (companion === 'rabbit') {
    const hopY = isStep ? -2 : idleBob;
    return (
      <g transform={`translate(${x}, ${y})`}>
        {showShadow && <rect x="2" y="11" width="8" height="1" fill="#2A1622" opacity="0.26" />}
        <g transform={flipTransform}>
          <g transform={`translate(0, ${hopY})`}>
            {/* Tall bunny ears with soft pink inner */}
            <rect x="6" y="0" width="1" height="4" fill="#FFFDF9" />
            <rect x="8" y="0" width="2" height="4" fill="#FFFDF9" />
            <rect x="8" y="1" width="1" height="2" fill="#F5B8C4" />
            {/* Fluffy cotton tail */}
            <rect x="1" y="7" width="2" height="2" fill="#FFFFFF" />
            {/* Plump snowy body & head */}
            <rect x="2" y="6" width="6" height="4" fill="#F8F3EE" />
            <rect x="6" y="4" width="4" height="4" fill="#FFFDF9" />
            {/* Eye & pink nose */}
            <rect x="8" y="5" width="1" height="1" fill="#261B22" />
            <rect x="10" y="6" width="1" height="1" fill="#EC96A8" />
            {/* Paws */}
            <rect x={isStep ? 2 : 3} y="10" width="2" height="1" fill="#E6DDD5" />
            <rect x={isStep ? 7 : 6} y="10" width="2" height="1" fill="#E6DDD5" />
          </g>
        </g>
      </g>
    );
  }

  if (companion === 'cow') {
    const stepY = isStep ? -1 : 0;
    return (
      <g transform={`translate(${x}, ${y})`}>
        {showShadow && <rect x="1" y="11" width="10" height="1" fill="#2A1622" opacity="0.28" />}
        <g transform={flipTransform}>
          <g transform={`translate(0, ${stepY})`}>
            {/* Tiny horns */}
            <rect x="7" y="1" width="1" height="1" fill="#E8D3B0" />
            <rect x="10" y="1" width="1" height="1" fill="#E8D3B0" />
            {/* Tail */}
            <rect x="0" y="5" width="1" height="3" fill="#2B242B" />
            <rect x="0" y={isStep ? 7 : 8} width="1" height="1" fill="#2B242B" />
            {/* Spotted body */}
            <rect x="1" y="4" width="7" height="5" fill="#FCFBF8" />
            <rect x="2" y="5" width="2" height="2" fill="#2B242B" />
            <rect x="5" y="4" width="2" height="2" fill="#2B242B" />
            <rect x="4" y="7" width="2" height="1" fill="#2B242B" />
            {/* Head & pink snout */}
            <rect x="7" y="2" width="4" height="4" fill="#FCFBF8" />
            <rect x="7" y="2" width="2" height="2" fill="#2B242B" />
            <rect x="9" y="3" width="1" height="1" fill="#1E181E" />
            <rect x="8" y="5" width="4" height="2" fill="#F2B8C2" />
            <rect x="9" y="6" width="1" height="1" fill="#C97E8D" />
            <rect x="11" y="6" width="1" height="1" fill="#C97E8D" />
            {/* Tiny golden bell */}
            <rect x="7" y="6" width="1" height="1" fill="#F2C14E" />
            {/* Legs & hooves */}
            <rect x={isStep ? 1 : 2} y="9" width="1" height="2" fill="#2B242B" />
            <rect x={isStep ? 6 : 5} y="9" width="1" height="2" fill="#2B242B" />
            <rect x={isStep ? 3 : 3} y="9" width="1" height="2" fill="#D9D2CB" />
            <rect x={isStep ? 7 : 6} y="9" width="1" height="2" fill="#D9D2CB" />
          </g>
        </g>
      </g>
    );
  }

  if (companion === 'goat') {
    const stepY = isStep ? -1 : 0;
    return (
      <g transform={`translate(${x}, ${y})`}>
        {showShadow && <rect x="1" y="11" width="10" height="1" fill="#2A1622" opacity="0.26" />}
        <g transform={flipTransform}>
          <g transform={`translate(0, ${stepY})`}>
            {/* Curved horns */}
            <rect x="6" y="1" width="2" height="1" fill="#9E8774" />
            <rect x="7" y="2" width="1" height="1" fill="#B8A18D" />
            {/* Perky stubby tail */}
            <rect x="1" y="4" width="1" height="2" fill="#F5EDE1" />
            {/* Woolly cream body */}
            <rect x="2" y="5" width="6" height="4" fill="#F5EDE1" />
            <rect x="3" y="6" width="4" height="2" fill="#E6DAC9" />
            {/* Head, ear, eye & cute little goatee */}
            <rect x="7" y="3" width="4" height="3" fill="#FAF4EB" />
            <rect x="6" y="3" width="1" height="1" fill="#D4C2AE" />
            <rect x="9" y="4" width="1" height="1" fill="#241C24" />
            <rect x="11" y="4" width="1" height="2" fill="#EFE4D6" />
            <rect x="10" y="6" width="1" height="2" fill="#D4C2AE" />
            {/* Slender hooves */}
            <rect x={isStep ? 2 : 3} y="9" width="1" height="2" fill="#6E5A4C" />
            <rect x={isStep ? 7 : 6} y="9" width="1" height="2" fill="#6E5A4C" />
          </g>
        </g>
      </g>
    );
  }

  if (companion === 'dog') {
    // Golden Retriever: warm honey-gold coat, feathered chest/tail, floppy golden ears & happy pink tongue
    const stepY = isStep ? -1 : 0;
    return (
      <g transform={`translate(${x}, ${y})`}>
        {showShadow && <rect x="1" y="11" width="10" height="1" fill="#2A1622" opacity="0.26" />}
        <g transform={flipTransform}>
          <g transform={`translate(0, ${stepY})`}>
            {/* Fluffy feathered golden tail wagging happily */}
            <rect x="0" y={stepFrame % 2 === 0 ? 3 : 4} width="2" height="2" fill="#F4CE7C" />
            <rect x="1" y="5" width="1" height="2" fill="#E3AB4E" />
            {/* Honey-gold body & lighter feathered chest */}
            <rect x="2" y="5" width="6" height="4" fill="#E5AF56" />
            <rect x="3" y="6" width="4" height="2" fill="#F2C978" />
            <rect x="6" y="7" width="2" height="2" fill="#F6D792" />
            {/* Red collar with tiny gold charm */}
            <rect x="7" y="5" width="1" height="3" fill="#D64F60" />
            <rect x="8" y="7" width="1" height="1" fill="#FFE082" />
            {/* Golden Retriever head, floppy amber ear, friendly muzzle & happy pink tongue */}
            <rect x="7" y="2" width="4" height="4" fill="#EAC06B" />
            <rect x="6" y="3" width="2" height="3" fill="#C48534" />
            <rect x="9" y="3" width="1" height="1" fill="#231922" />
            <rect x="10" y="4" width="2" height="2" fill="#F2C978" />
            <rect x="11" y="4" width="1" height="1" fill="#2E1E16" />
            <rect x="10" y="6" width="1" height="1" fill="#E88392" />
            {/* Feathered golden paws */}
            <rect x={isStep ? 2 : 3} y="9" width="1" height="2" fill="#D49B42" />
            <rect x={isStep ? 7 : 6} y="9" width="1" height="2" fill="#D49B42" />
            <rect x={isStep ? 2 : 3} y="10" width="2" height="1" fill="#F2C978" />
            <rect x={isStep ? 7 : 6} y="10" width="2" height="1" fill="#F2C978" />
          </g>
        </g>
      </g>
    );
  }

  // Siamese Cat (default): warm ivory coat with dark chocolate seal points, sapphire-blue eyes & dark paws/tail
  const stepY = isStep ? -1 : 0;
  return (
    <g transform={`translate(${x}, ${y})`}>
      {showShadow && <rect x="1" y="11" width="10" height="1" fill="#2A1622" opacity="0.26" />}
      <g transform={flipTransform}>
        <g transform={`translate(0, ${stepY})`}>
          {/* Slender dark-chocolate seal-point tail */}
          <rect x="1" y="3" width="1" height="4" fill="#4A352C" />
          <rect x={stepFrame % 2 === 0 ? 0 : 1} y="2" width="1" height="1" fill="#38261F" />
          {/* Sleek warm cream-ivory body */}
          <rect x="2" y="6" width="6" height="3" fill="#F5ECE0" />
          <rect x="3" y="6" width="4" height="1" fill="#FFF9F0" />
          {/* Soft rose collar */}
          <rect x="7" y="6" width="1" height="2" fill="#D9788A" />
          {/* Pointed dark-chocolate Siamese ears */}
          <rect x="7" y="1" width="1" height="2" fill="#4A352C" />
          <rect x="10" y="1" width="1" height="2" fill="#4A352C" />
          {/* Cream head with signature dark chocolate face mask & sapphire blue eyes */}
          <rect x="7" y="3" width="4" height="3" fill="#F5ECE0" />
          <rect x="8" y="4" width="3" height="2" fill="#4A352C" />
          <rect x="8" y="4" width="1" height="1" fill="#5CA9E6" />
          <rect x="10" y="4" width="1" height="1" fill="#5CA9E6" />
          <rect x="9" y="5" width="1" height="1" fill="#2E1E19" />
          {/* Dark chocolate seal-point paws */}
          <rect x={isStep ? 2 : 3} y="9" width="1" height="2" fill="#4A352C" />
          <rect x={isStep ? 7 : 6} y="9" width="1" height="2" fill="#4A352C" />
        </g>
      </g>
    </g>
  );
}
