import React from 'react';
import { useSoundEffect } from '../../hooks';
import { PixelSlidersIcon, RetroWindow } from '../../os';
import { CAFE_THEMES } from '../../data/themes';
import type { CafeThemeId, DesktopPreferences } from '../../types';

interface PreferencesWindowProps {
  isOpen: boolean;
  isMinimized: boolean;
  isActive: boolean;
  zIndex: number;
  onFocus: () => void;
  onMinimize: () => void;
  onClose: () => void;
  preferences: DesktopPreferences;
  onUpdatePreferences: (
    updater: (prev: DesktopPreferences) => DesktopPreferences
  ) => void;
}

const DURATION_OPTIONS: { label: string; value: number | null }[] = [
  { label: 'Auto', value: null },
  { label: '15m', value: 15 },
  { label: '25m', value: 25 },
  { label: '45m', value: 45 },
];

export const PreferencesWindow: React.FC<PreferencesWindowProps> = ({
  isOpen,
  isMinimized,
  isActive,
  zIndex,
  onFocus,
  onMinimize,
  onClose,
  preferences,
  onUpdatePreferences,
}) => {
  const { play: playSound } = useSoundEffect();

  const setTheme = (theme: CafeThemeId) => {
    playSound('switch', { volume: 0.35 });
    onUpdatePreferences((prev) => ({ ...prev, theme }));
  };

  return (
    <RetroWindow
      title="Preferences"
      icon={<PixelSlidersIcon size={13} />}
      isOpen={isOpen}
      isMinimized={isMinimized}
      isActive={isActive}
      zIndex={zIndex}
      initialOffset={{ x: 40, y: -20 }}
      onFocus={onFocus}
      onMinimize={onMinimize}
      onClose={onClose}
      className="w-[90vw] max-w-[340px]"
    >
      <div className="space-y-4">
        {/* Theme Picker */}
        <div className="space-y-2 pb-3 border-b border-[var(--cafe-divider)]">
          <h3
            className="text-[10px] font-bold uppercase"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            Theme
          </h3>

          <div className="space-y-1.5">
            {CAFE_THEMES.map((themeItem) => {
              const selected = preferences.theme === themeItem.id;
              return (
                <button
                  key={themeItem.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setTheme(themeItem.id)}
                  className="w-full text-left px-2.5 py-2 border-2 cursor-pointer flex items-center justify-between gap-2 transition-colors"
                  style={{
                    backgroundColor: selected
                      ? 'var(--cafe-matcha-tint)'
                      : 'var(--cafe-surface-muted)',
                    borderColor: 'var(--cafe-border)',
                  }}
                >
                  <div className="min-w-0">
                    <p
                      className="text-[10px] font-bold uppercase"
                      style={{ fontFamily: 'var(--font-pixel)' }}
                    >
                      {themeItem.name}
                    </p>
                    <p
                      className="text-[11px] mt-0.5 truncate"
                      style={{ color: 'var(--cafe-ink-muted)' }}
                    >
                      {themeItem.tagline}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {themeItem.swatches.map((hex, i) => (
                      <span
                        key={i}
                        className="w-3 h-3 border"
                        style={{
                          backgroundColor: hex,
                          borderColor: 'var(--cafe-border)',
                        }}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Focus Duration Preset */}
        <div className="space-y-2 pb-3 border-b border-[var(--cafe-divider)]">
          <span
            className="block text-[10px] font-bold uppercase"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            Session Length
          </span>
          <div className="grid grid-cols-4 gap-1.5">
            {DURATION_OPTIONS.map((opt) => {
              const selected = preferences.durationOverrideMinutes === opt.value;
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => {
                    playSound('retro_button_normal', { volume: 0.35 });
                    onUpdatePreferences((prev) => ({
                      ...prev,
                      durationOverrideMinutes: opt.value,
                    }));
                  }}
                  className="py-1 border-2 text-[10px] font-bold uppercase cursor-pointer"
                  style={{
                    fontFamily: 'var(--font-pixel)',
                    backgroundColor: selected
                      ? 'var(--cafe-terracotta)'
                      : 'var(--cafe-surface)',
                    color: selected ? '#FFFDF8' : 'var(--cafe-ink)',
                    borderColor: 'var(--cafe-border)',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Comfort Toggles */}
        <div className="space-y-2.5">
          {(
            [
              { key: 'showCafeScene', label: 'Pixel Cafe Wallpaper' },
              { key: 'showAmbience', label: 'Gentle Rain Ambience' },
              { key: 'soundChime', label: 'Checkout Chime' },
            ] as const
          ).map((toggle) => {
            const enabled = preferences[toggle.key];
            return (
              <div
                key={toggle.key}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <span className="font-medium">{toggle.label}</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() => {
                    playSound('switch', { volume: 0.35 });
                    onUpdatePreferences((prev) => ({
                      ...prev,
                      [toggle.key]: !prev[toggle.key],
                    }));
                  }}
                  className="px-2 py-0.5 border-2 text-[9px] font-bold uppercase cursor-pointer"
                  style={{
                    fontFamily: 'var(--font-pixel)',
                    backgroundColor: enabled
                      ? 'var(--cafe-matcha)'
                      : 'var(--cafe-surface)',
                    color: enabled ? '#FFFDF8' : 'var(--cafe-ink)',
                    borderColor: 'var(--cafe-border)',
                  }}
                >
                  {enabled ? 'ON' : 'OFF'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </RetroWindow>
  );
};
