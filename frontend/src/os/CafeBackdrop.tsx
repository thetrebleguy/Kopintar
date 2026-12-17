import React from 'react';
import type { CafeThemeId } from '../types';

const THEME1_WALLPAPER = '/assets/images/theme1.gif';

interface CafeBackdropProps {
  theme: CafeThemeId;
  showCafeScene: boolean;
  showAmbience: boolean;
}

const RAIN_DROPS = [
  { left: '10%', delay: '0s', duration: '1.5s' },
  { left: '24%', delay: '0.5s', duration: '1.7s' },
  { left: '41%', delay: '0.2s', duration: '1.4s' },
  { left: '58%', delay: '0.9s', duration: '1.6s' },
  { left: '76%', delay: '0.35s', duration: '1.55s' },
  { left: '90%', delay: '0.7s', duration: '1.65s' },
];

export const CafeBackdrop: React.FC<CafeBackdropProps> = ({
  theme,
  showCafeScene,
  showAmbience,
}) => {
  const isRainy = theme === 'rainy-matcha';
  const isMidnight = theme === 'midnight-espresso';

  const imageFilter = isMidnight
    ? 'brightness(0.48) contrast(1.06) saturate(0.85)'
    : isRainy
    ? 'saturate(0.82) hue-rotate(24deg) brightness(0.95)'
    : 'none';

  return (
    <div
      className="pointer-events-none fixed inset-0 overflow-hidden select-none z-0"
      aria-hidden="true"
    >
      {showCafeScene && (
        <img
          src={THEME1_WALLPAPER}
          alt=""
          className="w-full h-full object-cover"
          style={{
            imageRendering: 'pixelated',
            filter: imageFilter,
            transition: 'filter 300ms ease',
          }}
        />
      )}

      <div
        className="absolute inset-0 transition-colors duration-300"
        style={{
          background: isMidnight
            ? 'radial-gradient(circle at 50% 35%, rgba(224, 130, 67, 0.08) 0%, rgba(16, 11, 9, 0.52) 100%)'
            : isRainy
            ? 'linear-gradient(180deg, rgba(220, 230, 218, 0.24) 0%, rgba(74, 124, 89, 0.14) 100%)'
            : 'linear-gradient(180deg, rgba(244, 235, 217, 0.08) 0%, rgba(45, 36, 30, 0.12) 100%)',
        }}
      />

      {isRainy && showAmbience && (
        <div className="absolute inset-0 opacity-30">
          {RAIN_DROPS.map((drop, index) => (
            <span
              key={index}
              className="absolute top-0 w-[2px] h-5 animate-pixel-rain"
              style={{
                left: drop.left,
                backgroundColor: '#F6FAF4',
                animationDelay: drop.delay,
                animationDuration: drop.duration,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
};
