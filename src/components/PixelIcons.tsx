import type { SVGProps } from 'react';

interface IconProps extends SVGProps<SVGSVGElement> {
  size?: number;
}

const baseProps = (size: number): SVGProps<SVGSVGElement> => ({
  width: size,
  height: size,
  viewBox: '0 0 16 16',
  fill: 'currentColor',
  shapeRendering: 'crispEdges',
  'aria-hidden': true,
});

export function PixelHomeIcon({ size = 18, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size)} {...rest}>
      <rect x="7" y="2" width="2" height="1" />
      <rect x="5" y="3" width="6" height="1" />
      <rect x="3" y="4" width="10" height="1" />
      <rect x="2" y="5" width="12" height="2" />
      <rect x="1" y="7" width="14" height="1" />
      <rect x="3" y="8" width="10" height="6" />
      <rect x="6" y="10" width="4" height="4" fill="var(--icon-cutout, #FFFFFF)" />
    </svg>
  );
}

export function PixelChecklistIcon({ size = 18, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size)} {...rest}>
      <rect x="2" y="2" width="12" height="1" />
      <rect x="2" y="13" width="12" height="1" />
      <rect x="2" y="3" width="1" height="10" />
      <rect x="13" y="3" width="1" height="10" />
      {/* Checkmark */}
      <rect x="5" y="8" width="1" height="1" />
      <rect x="6" y="9" width="1" height="1" />
      <rect x="7" y="10" width="1" height="1" />
      <rect x="8" y="9" width="1" height="1" />
      <rect x="9" y="8" width="1" height="1" />
      <rect x="10" y="7" width="1" height="1" />
      <rect x="11" y="6" width="1" height="1" />
    </svg>
  );
}

export function PixelListIcon({ size = 18, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size)} {...rest}>
      <rect x="2" y="3" width="3" height="3" />
      <rect x="7" y="4" width="7" height="1" />
      <rect x="2" y="7" width="3" height="3" />
      <rect x="7" y="8" width="7" height="1" />
      <rect x="2" y="11" width="3" height="3" />
      <rect x="7" y="12" width="5" height="1" />
    </svg>
  );
}

export function PixelCalendarIcon({ size = 18, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size)} {...rest}>
      <rect x="4" y="1" width="2" height="2" />
      <rect x="10" y="1" width="2" height="2" />
      <rect x="2" y="3" width="12" height="3" />
      <rect x="2" y="6" width="1" height="8" />
      <rect x="13" y="6" width="1" height="8" />
      <rect x="2" y="13" width="12" height="1" />
      <rect x="4" y="8" width="2" height="2" />
      <rect x="7" y="8" width="2" height="2" />
      <rect x="10" y="8" width="2" height="2" />
      <rect x="4" y="11" width="2" height="1" />
      <rect x="7" y="11" width="2" height="1" />
    </svg>
  );
}

export function PixelBudgetIcon({ size = 18, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size)} {...rest}>
      <rect x="2" y="3" width="12" height="1" />
      <rect x="2" y="12" width="12" height="1" />
      <rect x="1" y="4" width="1" height="8" />
      <rect x="14" y="4" width="1" height="8" />
      <rect x="2" y="6" width="12" height="2" />
      <rect x="10" y="9" width="3" height="2" />
      <rect x="3" y="10" width="4" height="1" />
    </svg>
  );
}

export function PixelVendorIcon({ size = 18, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size)} {...rest}>
      <rect x="2" y="2" width="12" height="2" />
      <rect x="1" y="4" width="14" height="2" />
      <rect x="2" y="6" width="2" height="1" />
      <rect x="5" y="6" width="2" height="1" />
      <rect x="9" y="6" width="2" height="1" />
      <rect x="12" y="6" width="2" height="1" />
      <rect x="2" y="7" width="1" height="7" />
      <rect x="13" y="7" width="1" height="7" />
      <rect x="2" y="13" width="12" height="1" />
      <rect x="6" y="9" width="4" height="4" />
    </svg>
  );
}

export function PixelGearIcon({ size = 18, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size)} {...rest}>
      <rect x="7" y="1" width="2" height="2" />
      <rect x="7" y="13" width="2" height="2" />
      <rect x="1" y="7" width="2" height="2" />
      <rect x="13" y="7" width="2" height="2" />
      <rect x="3" y="3" width="2" height="2" />
      <rect x="11" y="3" width="2" height="2" />
      <rect x="3" y="11" width="2" height="2" />
      <rect x="11" y="11" width="2" height="2" />
      <rect x="5" y="4" width="6" height="8" />
      <rect x="4" y="5" width="8" height="6" />
      <rect x="6" y="6" width="4" height="4" fill="var(--icon-cutout, #FFFFFF)" />
    </svg>
  );
}

export function PixelHeartIcon({ size = 16, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size)} {...rest}>
      <rect x="3" y="3" width="3" height="1" />
      <rect x="10" y="3" width="3" height="1" />
      <rect x="2" y="4" width="5" height="2" />
      <rect x="9" y="4" width="5" height="2" />
      <rect x="2" y="6" width="12" height="2" />
      <rect x="3" y="8" width="10" height="2" />
      <rect x="5" y="10" width="6" height="2" />
      <rect x="7" y="12" width="2" height="2" />
    </svg>
  );
}

export function PixelRingIcon({
  size = 18,
  colored = false,
  ...rest
}: IconProps & { colored?: boolean }) {
  const diamond = colored ? '#FFFDF9' : 'currentColor';
  const diamondShade = colored ? '#BDE3FF' : 'currentColor';
  const sparkle = colored ? '#FFE694' : 'currentColor';
  const gold = colored ? '#E8B863' : 'currentColor';
  const goldShade = colored ? '#C48A3B' : 'currentColor';

  return (
    <svg {...baseProps(size)} {...rest}>
      {/* Romantic sparkle pixel */}
      <rect x="3" y="2" width="1" height="1" fill={sparkle} />
      <rect x="12" y="1" width="1" height="1" fill={sparkle} />
      {/* Pixel diamond */}
      <rect x="6" y="1" width="4" height="1" fill={diamond} />
      <rect x="5" y="2" width="6" height="1" fill={diamond} />
      <rect x="6" y="3" width="4" height="1" fill={diamondShade} />
      <rect x="7" y="4" width="2" height="1" fill={diamond} />
      {/* Gold band */}
      <rect x="5" y="5" width="6" height="1" fill={gold} />
      <rect x="4" y="6" width="2" height="1" fill={gold} />
      <rect x="10" y="6" width="2" height="1" fill={gold} />
      <rect x="3" y="7" width="2" height="4" fill={gold} />
      <rect x="11" y="7" width="2" height="4" fill={goldShade} />
      <rect x="4" y="11" width="2" height="1" fill={gold} />
      <rect x="10" y="11" width="2" height="1" fill={goldShade} />
      <rect x="5" y="12" width="6" height="2" fill={goldShade} />
      <rect x="6" y="12" width="4" height="1" fill={gold} />
    </svg>
  );
}

export function PixelDocumentIcon({ size = 16, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size)} {...rest}>
      <rect x="3" y="1" width="7" height="1" />
      <rect x="10" y="2" width="1" height="1" />
      <rect x="11" y="3" width="1" height="1" />
      <rect x="3" y="2" width="1" height="12" />
      <rect x="12" y="4" width="1" height="10" />
      <rect x="3" y="14" width="10" height="1" />
      <rect x="9" y="2" width="1" height="3" />
      <rect x="10" y="4" width="2" height="1" />
      <rect x="5" y="7" width="6" height="1" />
      <rect x="5" y="9" width="6" height="1" />
      <rect x="5" y="11" width="4" height="1" />
    </svg>
  );
}

export function PixelMailIcon({ size = 16, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size)} {...rest}>
      <rect x="1" y="3" width="14" height="1" />
      <rect x="1" y="12" width="14" height="1" />
      <rect x="1" y="4" width="1" height="8" />
      <rect x="14" y="4" width="1" height="8" />
      <rect x="2" y="5" width="2" height="1" />
      <rect x="4" y="6" width="2" height="1" />
      <rect x="6" y="7" width="4" height="1" />
      <rect x="10" y="6" width="2" height="1" />
      <rect x="12" y="5" width="2" height="1" />
    </svg>
  );
}

export function PixelChevronRight({ size = 14, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size)} {...rest}>
      <rect x="5" y="3" width="2" height="2" />
      <rect x="7" y="5" width="2" height="2" />
      <rect x="9" y="7" width="2" height="2" />
      <rect x="7" y="9" width="2" height="2" />
      <rect x="5" y="11" width="2" height="2" />
    </svg>
  );
}

export function PixelChevronLeft({ size = 14, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size)} {...rest}>
      <rect x="9" y="3" width="2" height="2" />
      <rect x="7" y="5" width="2" height="2" />
      <rect x="5" y="7" width="2" height="2" />
      <rect x="7" y="9" width="2" height="2" />
      <rect x="9" y="11" width="2" height="2" />
    </svg>
  );
}

export function PixelChevronDown({ size = 14, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size)} {...rest}>
      <rect x="3" y="5" width="2" height="2" />
      <rect x="5" y="7" width="2" height="2" />
      <rect x="7" y="9" width="2" height="2" />
      <rect x="9" y="7" width="2" height="2" />
      <rect x="11" y="5" width="2" height="2" />
    </svg>
  );
}

export function PixelPlusIcon({ size = 16, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size)} {...rest}>
      <rect x="7" y="3" width="2" height="10" />
      <rect x="3" y="7" width="10" height="2" />
    </svg>
  );
}

export function PixelCloseIcon({ size = 16, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size)} {...rest}>
      <rect x="3" y="3" width="2" height="2" />
      <rect x="5" y="5" width="2" height="2" />
      <rect x="7" y="7" width="2" height="2" />
      <rect x="9" y="9" width="2" height="2" />
      <rect x="11" y="11" width="2" height="2" />
      <rect x="11" y="3" width="2" height="2" />
      <rect x="9" y="5" width="2" height="2" />
      <rect x="5" y="9" width="2" height="2" />
      <rect x="3" y="11" width="2" height="2" />
    </svg>
  );
}

export function PixelTrashIcon({ size = 16, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size)} {...rest}>
      <rect x="5" y="2" width="6" height="1" />
      <rect x="2" y="4" width="12" height="1" />
      <rect x="3" y="5" width="1" height="9" />
      <rect x="12" y="5" width="1" height="9" />
      <rect x="3" y="13" width="10" height="1" />
      <rect x="6" y="7" width="1" height="5" />
      <rect x="9" y="7" width="1" height="5" />
    </svg>
  );
}

export function PixelSparkleIcon({ size = 16, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size)} {...rest}>
      <rect x="7" y="2" width="2" height="3" />
      <rect x="7" y="11" width="2" height="3" />
      <rect x="2" y="7" width="3" height="2" />
      <rect x="11" y="7" width="3" height="2" />
      <rect x="6" y="6" width="4" height="4" />
    </svg>
  );
}

export function PixelCheckSolidIcon({ size = 14, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size)} {...rest}>
      <rect x="3" y="8" width="2" height="2" />
      <rect x="5" y="10" width="2" height="2" />
      <rect x="7" y="8" width="2" height="2" />
      <rect x="9" y="6" width="2" height="2" />
      <rect x="11" y="4" width="2" height="2" />
    </svg>
  );
}

export function PixelPinIcon({ size = 14, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size)} {...rest}>
      <rect x="5" y="2" width="6" height="2" />
      <rect x="4" y="4" width="8" height="4" />
      <rect x="5" y="8" width="6" height="2" />
      <rect x="6" y="10" width="4" height="2" />
      <rect x="7" y="12" width="2" height="2" />
      <rect x="7" y="5" width="2" height="2" fill="var(--icon-cutout, #FFFFFF)" />
    </svg>
  );
}

export function PixelAlertIcon({ size = 16, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size)} {...rest}>
      <rect x="7" y="2" width="2" height="2" />
      <rect x="6" y="4" width="4" height="2" />
      <rect x="4" y="6" width="8" height="3" />
      <rect x="2" y="9" width="12" height="4" />
      <rect x="7" y="6" width="2" height="4" fill="var(--icon-cutout, #FFFFFF)" />
      <rect x="7" y="11" width="2" height="1" fill="var(--icon-cutout, #FFFFFF)" />
    </svg>
  );
}

export function PixelMenuIcon({ size = 16, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size)} {...rest}>
      <rect x="2" y="3" width="12" height="2" />
      <rect x="2" y="7" width="12" height="2" />
      <rect x="2" y="11" width="12" height="2" />
    </svg>
  );
}

export function PixelGuestsIcon({ size = 16, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size)} {...rest}>
      <rect x="4" y="3" width="3" height="3" />
      <rect x="2" y="7" width="7" height="2" />
      <rect x="2" y="9" width="7" height="4" />
      <rect x="10" y="4" width="3" height="3" />
      <rect x="10" y="8" width="4" height="5" />
    </svg>
  );
}

export function PixelPlaneIcon({ size = 16, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size)} {...rest}>
      <rect x="7" y="1" width="2" height="14" />
      <rect x="5" y="4" width="6" height="2" />
      <rect x="2" y="6" width="12" height="2" />
      <rect x="5" y="12" width="6" height="2" />
    </svg>
  );
}

export function PixelImageIcon({ size = 16, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size)} {...rest}>
      <rect x="2" y="2" width="12" height="1" />
      <rect x="2" y="13" width="12" height="1" />
      <rect x="2" y="3" width="1" height="10" />
      <rect x="13" y="3" width="1" height="10" />
      <rect x="5" y="5" width="2" height="2" />
      <rect x="4" y="10" width="3" height="2" />
      <rect x="7" y="8" width="5" height="4" />
    </svg>
  );
}

export function PixelSavingsIcon({ size = 16, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size)} {...rest}>
      <rect x="5" y="2" width="6" height="2" />
      <rect x="3" y="4" width="10" height="8" />
      <rect x="6" y="6" width="4" height="1" fill="var(--icon-cutout, #FFFFFF)" />
      <rect x="4" y="12" width="2" height="2" />
      <rect x="10" y="12" width="2" height="2" />
    </svg>
  );
}

export function PixelBookIcon({ size = 16, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size)} {...rest}>
      <rect x="2" y="2" width="5" height="12" />
      <rect x="9" y="2" width="5" height="12" />
      <rect x="7" y="3" width="2" height="10" />
      <rect x="4" y="5" width="2" height="1" fill="var(--icon-cutout, #FFFFFF)" />
      <rect x="10" y="5" width="2" height="1" fill="var(--icon-cutout, #FFFFFF)" />
    </svg>
  );
}

export function PixelChatIcon({ size = 16, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size)} {...rest}>
      <rect x="2" y="2" width="12" height="9" />
      <rect x="4" y="5" width="8" height="1" fill="var(--icon-cutout, #FFFFFF)" />
      <rect x="4" y="7" width="5" height="1" fill="var(--icon-cutout, #FFFFFF)" />
      <rect x="3" y="11" width="3" height="3" />
    </svg>
  );
}
