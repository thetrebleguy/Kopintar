import React, { useCallback, useEffect } from 'react';
import { THEMES, getThemeOption } from '../data/themes';
import { useSoundEffect } from '../hooks';
import { PixelPaletteIcon } from './PixelIcons';

interface ThemePickerModalProps {
  isOpen: boolean;
  selectedThemeId: string;
  onSelectTheme: (themeId: string) => void;
  onClose: () => void;
}

export const ThemePickerModal: React.FC<ThemePickerModalProps> = ({
  isOpen,
  selectedThemeId,
  onSelectTheme,
  onClose,
}) => {
  const { play: playSound } = useSoundEffect();

  const handleClose = useCallback(() => {
    playSound('click', { volume: 0.35 });
    onClose();
  }, [onClose, playSound]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleClose]);

  if (!isOpen) return null;

  const activeTheme = getThemeOption(selectedThemeId);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Choose a theme"
      onClick={handleClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 font-sans"
      style={{
        backgroundColor: 'rgba(29, 22, 19, 0.55)',
        backdropFilter: 'blur(3px)',
      }}
    >
      <section
        onClick={(e) => e.stopPropagation()}
        className="retro-window-frame w-full max-w-sm overflow-hidden flex flex-col max-h-[72vh]"
      >
        {/* Modal Header */}
        <header
          className="flex items-center justify-between gap-3 px-4 py-3 border-b-2 shrink-0"
          style={{
            backgroundColor: 'var(--cafe-titlebar-active)',
            color: 'var(--cafe-titlebar-active-text)',
            borderColor: 'var(--cafe-border)',
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <PixelPaletteIcon size={16} />
            <h2
              className="text-[11px] font-bold uppercase tracking-wide truncate"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              Choose a Cafe Theme
            </h2>
            <span
              className="text-[8px] font-bold uppercase px-1.5 py-0.5 border shrink-0"
              style={{
                fontFamily: 'var(--font-pixel)',
                backgroundColor: 'rgba(255, 253, 248, 0.18)',
                color: 'var(--cafe-titlebar-active-text)',
                borderColor: 'var(--cafe-border)',
              }}
            >
              {THEMES.length} themes
            </span>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close theme picker"
            className="retro-btn px-2.5 py-0.5 text-xs font-semibold cursor-pointer shrink-0"
            style={{
              backgroundColor: 'var(--cafe-surface)',
              color: 'var(--cafe-ink)',
            }}
          >
            ✕
          </button>
        </header>

        {/* Visual Theme Gallery */}
        <div className="p-3 overflow-y-auto pixel-scroll grid grid-cols-2 gap-2.5">
          {THEMES.map((theme) => {
            const isSelected = theme.id === selectedThemeId;
            return (
              <button
                key={theme.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectTheme(theme.id)}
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
                  className="relative w-full aspect-video overflow-hidden border-b-2"
                  style={{ borderColor: 'var(--cafe-border)' }}
                >
                  <img
                    src={theme.gif}
                    alt={theme.label}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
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

        {/* Modal Footer */}
        <footer
          className="px-4 py-3 border-t-2 flex items-center justify-between gap-3 shrink-0"
          style={{
            backgroundColor: 'var(--cafe-surface-muted)',
            borderColor: 'var(--cafe-border)',
          }}
        >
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
            onClick={handleClose}
            className="retro-btn px-4 py-1.5 text-[10px] font-bold uppercase cursor-pointer shrink-0"
            style={{
              fontFamily: 'var(--font-pixel)',
              backgroundColor: 'var(--cafe-matcha)',
              color: '#FFFDF8',
            }}
          >
            Done
          </button>
        </footer>
      </section>
    </div>
  );
};
