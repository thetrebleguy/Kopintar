import React from 'react';

interface IconProps {
  size?: number;
  className?: string;
}

export const PixelCoffeeIcon: React.FC<IconProps> = ({
  size = 16,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    <rect x="4" y="2" width="1" height="2" fill="#D97736" />
    <rect x="7" y="1" width="1" height="3" fill="#D97736" />
    <rect x="10" y="2" width="1" height="2" fill="#D97736" />
    <rect x="2" y="5" width="10" height="8" fill="#FFFDF8" />
    <rect x="2" y="5" width="10" height="1" fill="#2D241E" />
    <rect x="1" y="6" width="1" height="6" fill="#2D241E" />
    <rect x="12" y="6" width="1" height="6" fill="#2D241E" />
    <rect x="3" y="6" width="8" height="2" fill="#7C4D30" />
    <rect x="13" y="7" width="2" height="4" fill="#2D241E" />
    <rect x="13" y="8" width="1" height="2" fill="#FFFDF8" />
    <rect x="2" y="13" width="10" height="1" fill="#2D241E" />
  </svg>
);

export const PixelMatchaIcon: React.FC<IconProps> = ({
  size = 16,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    <rect x="6" y="2" width="3" height="2" fill="#4A7C59" />
    <rect x="3" y="5" width="9" height="8" fill="#FFFDF8" />
    <rect x="4" y="6" width="7" height="3" fill="#639E73" />
    <rect x="3" y="5" width="9" height="1" fill="#2D241E" />
    <rect x="2" y="6" width="1" height="6" fill="#2D241E" />
    <rect x="12" y="6" width="1" height="6" fill="#2D241E" />
    <rect x="3" y="12" width="9" height="1" fill="#2D241E" />
    <rect x="13" y="7" width="2" height="3" fill="#2D241E" />
  </svg>
);

/**
 * Check-In Desktop Icon: Retro Win95 CRT Monitor displaying a steaming coffee cup
 */
export const PixelClipboardIcon: React.FC<IconProps> = ({
  size = 32,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    {/* Monitor outer dark frame */}
    <rect x="2" y="2" width="20" height="15" fill="#2D241E" />
    {/* Monitor beige body + highlight */}
    <rect x="3" y="3" width="18" height="13" fill="#DDD2BE" />
    <rect x="3" y="3" width="18" height="1" fill="#FBF5EA" />
    <rect x="3" y="3" width="1" height="13" fill="#FBF5EA" />
    <rect x="20" y="4" width="1" height="12" fill="#A99C87" />
    <rect x="4" y="15" width="17" height="1" fill="#A99C87" />
    {/* CRT screen */}
    <rect x="5" y="5" width="14" height="9" fill="#2D241E" />
    <rect x="6" y="6" width="12" height="7" fill="#2E544E" />
    {/* Steaming cup inside CRT */}
    <rect x="10" y="7" width="1" height="1" fill="#F5C74B" />
    <rect x="12" y="7" width="1" height="1" fill="#F5C74B" />
    <rect x="9" y="9" width="5" height="3" fill="#FFFDF8" />
    <rect x="14" y="10" width="1" height="1" fill="#FFFDF8" />
    <rect x="10" y="10" width="3" height="1" fill="#D97736" />
    {/* Power LED */}
    <rect x="17" y="14" width="2" height="1" fill="#4A7C59" />
    {/* Monitor neck & stand */}
    <rect x="9" y="17" width="6" height="2" fill="#2D241E" />
    <rect x="10" y="17" width="4" height="2" fill="#BFB29D" />
    <rect x="6" y="19" width="12" height="3" fill="#2D241E" />
    <rect x="7" y="20" width="10" height="1" fill="#DDD2BE" />
  </svg>
);

/**
 * Profile Desktop Icon: Win95 ID Badge with clip & portrait
 */
export const PixelUserIcon: React.FC<IconProps> = ({
  size = 32,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    {/* Lanyard clip */}
    <rect x="9" y="1" width="6" height="4" fill="#2D241E" />
    <rect x="10" y="2" width="4" height="2" fill="#C7CED6" />
    {/* Card outline */}
    <rect x="3" y="4" width="18" height="18" fill="#2D241E" />
    <rect x="4" y="5" width="16" height="16" fill="#FFFDF8" />
    {/* Teal ID banner */}
    <rect x="4" y="5" width="16" height="4" fill="#3D7B80" />
    <rect x="6" y="6" width="5" height="2" fill="#FFFDF8" />
    <rect x="15" y="6" width="3" height="2" fill="#F5C74B" />
    {/* Portrait frame */}
    <rect x="6" y="11" width="6" height="8" fill="#DCE9EC" />
    <rect x="8" y="12" width="2" height="3" fill="#D97736" />
    <rect x="7" y="15" width="4" height="4" fill="#4A7C59" />
    {/* ID lines */}
    <rect x="14" y="12" width="4" height="1" fill="#2D241E" />
    <rect x="14" y="14" width="4" height="1" fill="#8C7B6B" />
    <rect x="14" y="16" width="3" height="1" fill="#8C7B6B" />
    <rect x="14" y="18" width="4" height="1" fill="#D97736" />
  </svg>
);

/**
 * Notes Desktop Icon: Yellow Win95 Pixel Notepad with Pencil
 */
export const PixelNotesIcon: React.FC<IconProps> = ({
  size = 32,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    {/* Pad outline */}
    <rect x="3" y="2" width="15" height="20" fill="#2D241E" />
    {/* Yellow paper */}
    <rect x="4" y="3" width="13" height="18" fill="#FBE67B" />
    {/* Binding header */}
    <rect x="4" y="3" width="13" height="3" fill="#D97736" />
    <rect x="6" y="2" width="1" height="2" fill="#2D241E" />
    <rect x="10" y="2" width="1" height="2" fill="#2D241E" />
    <rect x="14" y="2" width="1" height="2" fill="#2D241E" />
    {/* Ruled lines */}
    <rect x="6" y="8" width="8" height="1" fill="#A68B46" />
    <rect x="6" y="11" width="7" height="1" fill="#A68B46" />
    <rect x="6" y="14" width="6" height="1" fill="#A68B46" />
    <rect x="6" y="17" width="7" height="1" fill="#4A7C59" />
    {/* Diagonal Pixel Pencil */}
    <rect x="19" y="5" width="3" height="3" fill="#2D241E" />
    <rect x="20" y="6" width="1" height="1" fill="#E67A73" />
    <rect x="17" y="7" width="3" height="3" fill="#2D241E" />
    <rect x="18" y="8" width="1" height="1" fill="#F5B82E" />
    <rect x="15" y="9" width="3" height="3" fill="#2D241E" />
    <rect x="16" y="10" width="1" height="1" fill="#F5B82E" />
    <rect x="13" y="11" width="3" height="3" fill="#2D241E" />
    <rect x="14" y="12" width="1" height="1" fill="#F5B82E" />
    <rect x="11" y="13" width="3" height="3" fill="#2D241E" />
    <rect x="12" y="14" width="1" height="1" fill="#E8D2AE" />
  </svg>
);

/**
 * Radio Desktop Icon: Retro Silver/Charcoal Cassette Boombox
 */
export const PixelRadioIcon: React.FC<IconProps> = ({
  size = 32,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    {/* Carry handle */}
    <rect x="7" y="3" width="10" height="3" fill="#2D241E" />
    <rect x="8" y="4" width="8" height="2" fill="#A9B1BA" />
    <rect x="9" y="5" width="6" height="2" fill="transparent" />
    {/* Boombox outer casing */}
    <rect x="2" y="7" width="20" height="14" fill="#2D241E" />
    <rect x="3" y="8" width="18" height="12" fill="#C7CDD4" />
    <rect x="3" y="8" width="18" height="1" fill="#F2F5F8" />
    {/* Top tuner strip */}
    <rect x="5" y="9" width="14" height="2" fill="#2D241E" />
    <rect x="6" y="9" width="8" height="1" fill="#63C784" />
    <rect x="15" y="9" width="3" height="1" fill="#D97736" />
    {/* Left speaker */}
    <rect x="4" y="12" width="5" height="6" fill="#2D241E" />
    <rect x="5" y="13" width="3" height="4" fill="#4B525A" />
    <rect x="6" y="14" width="1" height="2" fill="#8E96A0" />
    {/* Center cassette deck */}
    <rect x="10" y="12" width="4" height="5" fill="#2D241E" />
    <rect x="11" y="13" width="2" height="3" fill="#FFFDF8" />
    <rect x="11" y="14" width="1" height="1" fill="#D97736" />
    {/* Right speaker */}
    <rect x="15" y="12" width="5" height="6" fill="#2D241E" />
    <rect x="16" y="13" width="3" height="4" fill="#4B525A" />
    <rect x="17" y="14" width="1" height="2" fill="#8E96A0" />
  </svg>
);

/**
 * Theme Desktop Icon: Colorful Artist Palette with Brush
 */
export const PixelPaletteIcon: React.FC<IconProps> = ({
  size = 32,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    {/* Palette outline */}
    <rect x="5" y="3" width="13" height="2" fill="#2D241E" />
    <rect x="3" y="5" width="17" height="13" fill="#2D241E" />
    <rect x="5" y="18" width="12" height="2" fill="#2D241E" />
    {/* Warm wood palette fill */}
    <rect x="5" y="4" width="13" height="14" fill="#F2DEC0" />
    <rect x="4" y="6" width="15" height="11" fill="#F2DEC0" />
    {/* Thumb hole */}
    <rect x="14" y="14" width="3" height="2" fill="#2D241E" />
    {/* Colorful paint dabs */}
    <rect x="6" y="6" width="3" height="3" fill="#4A7C59" />
    <rect x="11" y="5" width="3" height="3" fill="#D97736" />
    <rect x="15" y="8" width="3" height="3" fill="#5294C4" />
    <rect x="5" y="11" width="3" height="3" fill="#F5C74B" />
    <rect x="9" y="14" width="3" height="3" fill="#C85A53" />
    {/* Pixel brush */}
    <rect x="19" y="2" width="3" height="3" fill="#2D241E" />
    <rect x="20" y="3" width="1" height="1" fill="#4A7C59" />
    <rect x="17" y="4" width="3" height="3" fill="#2D241E" />
    <rect x="18" y="5" width="1" height="1" fill="#8D5B3C" />
  </svg>
);

/**
 * AI Log Desktop Icon: Classic Win95 Blue 3.5" Floppy Disk with Bar Chart Label
 */
export const PixelCpuIcon: React.FC<IconProps> = ({
  size = 32,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    {/* Disk outline */}
    <rect x="3" y="2" width="16" height="1" fill="#2D241E" />
    <rect x="2" y="3" width="18" height="1" fill="#2D241E" />
    <rect x="2" y="4" width="20" height="18" fill="#2D241E" />
    {/* Royal blue disk body */}
    <rect x="3" y="3" width="16" height="18" fill="#3D78A8" />
    <rect x="19" y="5" width="2" height="16" fill="#3D78A8" />
    {/* Silver metal shutter */}
    <rect x="6" y="3" width="10" height="6" fill="#D8DFE6" />
    <rect x="12" y="4" width="2" height="4" fill="#2D241E" />
    {/* Cream label with mini AI bar chart */}
    <rect x="5" y="11" width="14" height="9" fill="#FFFDF8" />
    <rect x="5" y="11" width="14" height="2" fill="#D97736" />
    <rect x="7" y="16" width="2" height="3" fill="#4A7C59" />
    <rect x="11" y="14" width="2" height="5" fill="#D97736" />
    <rect x="15" y="15" width="2" height="4" fill="#3D78A8" />
  </svg>
);

/**
 * Timer Desktop Icon: Retro Terracotta Twin-Bell Clock
 */
export const PixelTimerIcon: React.FC<IconProps> = ({
  size = 32,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    <rect x="4" y="3" width="4" height="3" fill="#D97736" />
    <rect x="16" y="3" width="4" height="3" fill="#D97736" />
    <rect x="5" y="5" width="14" height="15" fill="#2D241E" />
    <rect x="4" y="7" width="16" height="11" fill="#2D241E" />
    <rect x="6" y="6" width="12" height="13" fill="#D97736" />
    <rect x="7" y="7" width="10" height="11" fill="#FFFDF8" />
    <rect x="11" y="9" width="2" height="4" fill="#2D241E" />
    <rect x="11" y="12" width="4" height="2" fill="#4A7C59" />
    <rect x="6" y="20" width="2" height="2" fill="#2D241E" />
    <rect x="16" y="20" width="2" height="2" fill="#2D241E" />
  </svg>
);

export const PixelReceiptIcon: React.FC<IconProps> = ({
  size = 28,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    <rect x="5" y="2" width="14" height="19" fill="#2D241E" />
    <rect x="6" y="3" width="12" height="17" fill="#FFFDF8" />
    <rect x="8" y="5" width="8" height="2" fill="#4A7C59" />
    <rect x="8" y="9" width="6" height="1" fill="#2D241E" />
    <rect x="8" y="12" width="8" height="1" fill="#2D241E" />
    <rect x="8" y="15" width="5" height="2" fill="#D97736" />
  </svg>
);

export const PixelSlidersIcon: React.FC<IconProps> = ({
  size = 16,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    <rect x="2" y="4" width="12" height="1" fill="currentColor" />
    <rect x="5" y="3" width="3" height="3" fill="#4A7C59" />
    <rect x="2" y="8" width="12" height="1" fill="currentColor" />
    <rect x="9" y="7" width="3" height="3" fill="#D97736" />
    <rect x="2" y="12" width="12" height="1" fill="currentColor" />
    <rect x="4" y="11" width="3" height="3" fill="#4A7C59" />
  </svg>
);

export const PixelFileIcon: React.FC<IconProps> = ({
  size = 14,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    <rect x="3" y="1" width="7" height="1" fill="currentColor" />
    <rect x="10" y="2" width="1" height="2" fill="currentColor" />
    <rect x="11" y="4" width="2" height="1" fill="currentColor" />
    <rect x="2" y="2" width="1" height="12" fill="currentColor" />
    <rect x="13" y="5" width="1" height="9" fill="currentColor" />
    <rect x="3" y="14" width="10" height="1" fill="currentColor" />
    <rect x="5" y="7" width="6" height="1" fill="#D97736" />
    <rect x="5" y="10" width="4" height="1" fill="#4A7C59" />
  </svg>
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
