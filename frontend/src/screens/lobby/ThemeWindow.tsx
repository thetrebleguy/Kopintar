import React from 'react';
import { useSoundEffect } from '../../hooks';
import { PixelPaletteIcon, RetroWindow } from '../../os';
import { THEMES, getThemeOption } from '../../data/themes';

interface ThemeWindowProps {
  isOpen: boolean;
  isMinimized: boolean;
  isActive: boolean;
  zIndex: number;
  selectedThemeId: string;
  onSelectTheme: (themeId: string) => void;
  onFocus: () => void;
  onMinimize: () => void;
  onClose: () => void;
  canMinimize?: boolean;
  initialOffset?: { x: number; y: number };
}

export const ThemeWindow: React.FC<ThemeWindowProps> = ({
  isOpen,
  isMinimized,
  isActive,
  zIndex,
  selectedThemeId,
  onSelectTheme,
  onFocus,
  onMinimize,
  onClose,
  canMinimize = true,
  initialOffset = { x: 40, y: -10 },
}) => {
  const { play: playSound } = useSoundEffect();
  const activeTheme = getThemeOption(selectedThemeId);

  return (
    <RetroWindow
      title="Theme"
      badge={`${THEMES.length} SCENES`}
      icon={<PixelPaletteIcon size={13} />}
      isOpen={isOpen}
      isMinimized={isMinimized}
      isActive={isActive}
      zIndex={zIndex}
      initialOffset={initialOffset}
      canMinimize={canMinimize}
      onFocus={onFocus}
      onMinimize={onMinimize}
      onClose={onClose}
      className="w-[90vw] max-w-[360px]"
      bodyClassName="max-h-[48vh] p-3!"
      footer={
        <div className="flex items-center justify-between gap-3 font-sans">
          <p
            className="text-xs font-medium truncate"
            style={{ color: 'var(--cafe-ink-muted)' }}
          >
            Active:{' '}
            <span
              className="font-semibold"
              style={{ color: 'var(--cafe-ink)' }}
            >
              {activeTheme.label}
            </span>
          </p>

          <button
            type="button"
            onClick={() => {
              playSound('click', { volume: 0.35 });
              onClose();
            }}
            className="retro-btn px-3.5 py-1 text-[10px] font-bold uppercase cursor-pointer shrink-0"
            style={{
              fontFamily: 'var(--font-pixel)',
              backgroundColor: 'var(--cafe-matcha)',
              color: '#FFFDF8',
            }}
          >
            Done
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-2 gap-2.5 auto-rows-max font-sans">
        {THEMES.map((theme, idx) => {
          const isSelected = theme.id === selectedThemeId;
          return (
            <button
              key={theme.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => {
                playSound('switch', { volume: 0.4 });
                onSelectTheme(theme.id);
              }}
              className="group text-left overflow-hidden border-2 transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer flex flex-col"
              style={{
                backgroundColor: isSelected
                  ? 'var(--cafe-matcha-tint)'
                  : 'var(--cafe-surface-muted)',
                borderColor: isSelected
                  ? 'var(--cafe-matcha)'
                  : 'var(--cafe-border)',
                boxShadow: isSelected
                  ? '0 0 0 2px var(--cafe-matcha), 3px 3px 0px var(--cafe-shadow-color)'
                  : '2px 2px 0px var(--cafe-shadow-color)',
              }}
            >
              <div
                className="relative w-full h-24 shrink-0 overflow-hidden border-b-2"
                style={{ borderColor: 'var(--cafe-border)' }}
              >
                <img
                  src={theme.gif}
                  alt={theme.label}
                  loading={idx < 6 ? 'eager' : 'lazy'}
                  className="block w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  style={{ imageRendering: 'pixelated' }}
                />
                {isSelected && (
                  <span
                    className="absolute top-1 right-1 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wide border"
                    style={{
                      fontFamily: 'var(--font-pixel)',
                      backgroundColor: 'var(--cafe-matcha)',
                      color: '#FFFDF8',
                      borderColor: 'var(--cafe-border)',
                    }}
                  >
                    Selected
                  </span>
                )}
              </div>

              <div className="px-2 py-1.5 flex items-center justify-between gap-1">
                <span
                  className="font-sans text-[11px] font-semibold truncate"
                  style={{ color: 'var(--cafe-ink)' }}
                >
                  {theme.label}
                </span>
                <span
                  className="text-[9px] font-medium uppercase shrink-0"
                  style={{ color: 'var(--cafe-ink-muted)' }}
                >
                  {theme.scheme}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </RetroWindow>
  );
};
