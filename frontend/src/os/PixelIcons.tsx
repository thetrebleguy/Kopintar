import React from 'react';

interface IconProps {
  size?: number;
  className?: string;
}

interface PixelImageIconProps extends IconProps {
  src: string;
}

const PixelImageIcon: React.FC<PixelImageIconProps> = ({
  src,
  size = 16,
  className = '',
}) => (
  <img
    src={src}
    alt=""
    width={size}
    height={size}
    draggable={false}
    aria-hidden="true"
    className={`inline-block shrink-0 select-none ${className}`}
    style={{
      width: size,
      height: size,
      imageRendering: 'pixelated',
    }}
  />
);

export const PixelCoffeeIcon: React.FC<IconProps> = ({
  size = 16,
  className = '',
}) => (
  <PixelImageIcon
    src="/assets/images/coffee-icon.svg"
    size={size}
    className={className}
  />
);

export const PixelMatchaIcon: React.FC<IconProps> = ({
  size = 16,
  className = '',
}) => (
  <PixelImageIcon
    src="/assets/images/matcha-icon.svg"
    size={size}
    className={className}
  />
);

/**
 * Check-In Desktop Icon: Retro Win95 CRT Monitor displaying a steaming coffee cup
 */
export const PixelClipboardIcon: React.FC<IconProps> = ({
  size = 32,
  className = '',
}) => (
  <PixelImageIcon
    src="/assets/images/checkin-icon.svg"
    size={size}
    className={className}
  />
);

/**
 * Profile Desktop Icon: Win95 ID Badge with clip & portrait
 */
export const PixelUserIcon: React.FC<IconProps> = ({
  size = 32,
  className = '',
}) => (
  <PixelImageIcon
    src="/assets/images/profile-icon.svg"
    size={size}
    className={className}
  />
);

/**
 * Notes Desktop Icon: Yellow Win95 Pixel Notepad with Pencil
 */
export const PixelNotesIcon: React.FC<IconProps> = ({
  size = 32,
  className = '',
}) => (
  <PixelImageIcon
    src="/assets/images/notes-icon.svg"
    size={size}
    className={className}
  />
);

/**
 * Radio Desktop Icon: Retro Silver/Charcoal Cassette Boombox
 */
export const PixelRadioIcon: React.FC<IconProps> = ({
  size = 32,
  className = '',
}) => (
  <PixelImageIcon
    src="/assets/images/radio-icon.svg"
    size={size}
    className={className}
  />
);

/**
 * Theme Desktop Icon: Colorful Artist Palette with Brush
 */
export const PixelPaletteIcon: React.FC<IconProps> = ({
  size = 32,
  className = '',
}) => (
  <PixelImageIcon
    src="/assets/images/theme-icon.svg"
    size={size}
    className={className}
  />
);

/**
 * AI Log Desktop Icon: Classic Win95 Blue 3.5" Floppy Disk with Bar Chart Label
 */
export const PixelCpuIcon: React.FC<IconProps> = ({
  size = 32,
  className = '',
}) => (
  <PixelImageIcon
    src="/assets/images/ailog-icon.svg"
    size={size}
    className={className}
  />
);

/**
 * Timer Desktop Icon: Retro Terracotta Twin-Bell Clock
 */
export const PixelTimerIcon: React.FC<IconProps> = ({
  size = 32,
  className = '',
}) => (
  <PixelImageIcon
    src="/assets/images/timer-icon.svg"
    size={size}
    className={className}
  />
);

export const PixelReceiptIcon: React.FC<IconProps> = ({
  size = 28,
  className = '',
}) => (
  <PixelImageIcon
    src="/assets/images/receipt-icon.svg"
    size={size}
    className={className}
  />
);

export const PixelSlidersIcon: React.FC<IconProps> = ({
  size = 16,
  className = '',
}) => (
  <PixelImageIcon
    src="/assets/images/sliders-icon.svg"
    size={size}
    className={className}
  />
);

export const PixelFileIcon: React.FC<IconProps> = ({
  size = 14,
  className = '',
}) => (
  <PixelImageIcon
    src="/assets/images/file-icon.svg"
    size={size}
    className={className}
  />
);

export const PixelCheckIcon: React.FC<IconProps> = ({
  size = 12,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 12 12"
    fill="none"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    <rect x="9" y="2" width="2" height="2" fill="currentColor" />
    <rect x="7" y="4" width="2" height="2" fill="currentColor" />
    <rect x="5" y="6" width="2" height="2" fill="currentColor" />
    <rect x="3" y="8" width="2" height="2" fill="currentColor" />
    <rect x="1" y="6" width="2" height="2" fill="currentColor" />
  </svg>
);

export const PixelFlagIcon: React.FC<IconProps> = ({
  size = 12,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 12 12"
    fill="none"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    <rect x="2" y="1" width="2" height="10" fill="currentColor" />
    <rect x="4" y="1" width="6" height="2" fill="#D97736" />
    <rect x="4" y="3" width="5" height="2" fill="#D97736" />
    <rect x="4" y="5" width="6" height="1" fill="#D97736" />
  </svg>
);

export const PixelWindowMinimizeIcon: React.FC<IconProps> = ({
  size = 10,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 12 12"
    fill="none"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    <rect x="2" y="8" width="8" height="2" fill="currentColor" />
  </svg>
);

export const PixelWindowCloseIcon: React.FC<IconProps> = ({
  size = 10,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 12 12"
    fill="none"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    <rect x="2" y="2" width="2" height="2" fill="currentColor" />
    <rect x="4" y="4" width="4" height="4" fill="currentColor" />
    <rect x="8" y="2" width="2" height="2" fill="currentColor" />
    <rect x="2" y="8" width="2" height="2" fill="currentColor" />
    <rect x="8" y="8" width="2" height="2" fill="currentColor" />
  </svg>
);
