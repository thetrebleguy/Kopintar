import React, { useState } from 'react';
import { useSoundEffect } from '../../hooks';
import {
  PixelCoffeeIcon,
  PixelMatchaIcon,
  PixelUserIcon,
  RetroWindow,
} from '../../os';
import type { DrinkOption } from '../../types';

interface ProfileWindowProps {
  isOpen: boolean;
  isMinimized: boolean;
  isActive: boolean;
  zIndex: number;
  onFocus: () => void;
  onMinimize: () => void;
  onClose: () => void;
  favoriteDrink: DrinkOption;
  displayName?: string;
  supabaseConnected?: boolean;
  onUpdateDisplayName?: (name: string) => void;
  onLogout?: () => void;
  sessionsCompleted: number;
}

export const ProfileWindow: React.FC<ProfileWindowProps> = ({
  isOpen,
  isMinimized,
  isActive,
  zIndex,
  onFocus,
  onMinimize,
  onClose,
  favoriteDrink,
  displayName = 'Regular Guest',
  supabaseConnected = false,
  onUpdateDisplayName,
  onLogout,
  sessionsCompleted,
}) => {
  const [draftName, setDraftName] = useState<string | null>(null);
  const { play: playSound } = useSoundEffect();
  const guestName = draftName ?? displayName;

  const commitName = () => {
    if (draftName === null) return;
    const trimmed = draftName.trim();
    if (trimmed && trimmed !== displayName) {
      onUpdateDisplayName?.(trimmed);
    }
    setDraftName(null);
  };

  return (
    <RetroWindow
      title="Profile"
      badge="MEMBER"
      icon={<PixelUserIcon size={13} />}
      isOpen={isOpen}
      isMinimized={isMinimized}
      isActive={isActive}
      zIndex={zIndex}
      initialOffset={{ x: -50, y: -30 }}
      onFocus={onFocus}
      onMinimize={onMinimize}
      onClose={onClose}
      className="w-[90vw] max-w-[340px]"
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-[var(--cafe-divider)]">
          <div
            className="w-11 h-11 flex items-center justify-center border-2 shrink-0"
            style={{
              backgroundColor: 'var(--cafe-matcha-tint)',
              borderColor: 'var(--cafe-border)',
            }}
          >
            <PixelUserIcon size={22} />
          </div>
          <div className="min-w-0 flex-1">
            <label
              htmlFor="profile-guest-name"
              className="block text-[9px] font-bold uppercase"
              style={{
                fontFamily: 'var(--font-pixel)',
                color: 'var(--cafe-ink-muted)',
              }}
            >
              Cafe Seat Name
            </label>
            <input
              id="profile-guest-name"
              type="text"
              value={guestName}
              onChange={(e) => setDraftName(e.target.value)}
              onBlur={commitName}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.currentTarget.blur();
                }
              }}
              className="w-full mt-0.5 px-2 py-1 border border-[var(--cafe-border)] text-xs font-semibold focus:outline-none"
              style={{ backgroundColor: 'var(--cafe-surface-muted)' }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pb-3 border-b border-[var(--cafe-divider)]">
          <div>
            <p
              className="text-[9px] font-bold uppercase"
              style={{
                fontFamily: 'var(--font-pixel)',
                color: 'var(--cafe-ink-muted)',
              }}
            >
              Cups Brewed
            </p>
            <p
              className="text-2xl leading-tight font-bold"
              style={{ fontFamily: 'var(--font-vt)' }}
            >
              {sessionsCompleted}
            </p>
          </div>

          <div>
            <p
              className="text-[9px] font-bold uppercase"
              style={{
                fontFamily: 'var(--font-pixel)',
                color: 'var(--cafe-ink-muted)',
              }}
            >
              Current Order
            </p>
            <p className="inline-flex items-center gap-1 text-xs font-semibold mt-1">
              {favoriteDrink.hasCaffeine ? (
                <PixelCoffeeIcon size={12} />
              ) : (
                <PixelMatchaIcon size={12} />
              )}
              <span className="truncate">{favoriteDrink.name}</span>
            </p>
          </div>
        </div>

        <p
          className="text-[11px] leading-relaxed"
          style={{ color: 'var(--cafe-ink-muted)' }}
        >
          {supabaseConnected
            ? 'Your seat name, theme, and cups brewed sync automatically with your Supabase account.'
            : 'Saved locally in this browser. Connect Supabase to sync across devices.'}
        </p>

        {onLogout && (
          <div className="pt-2 border-t border-[var(--cafe-divider)]">
            <button
              type="button"
              onClick={() => {
                playSound('click', { volume: 0.35 });
                onLogout();
              }}
              className="retro-btn w-full py-2 font-sans text-xs font-bold tracking-wide uppercase cursor-pointer"
              style={{
                backgroundColor: 'var(--cafe-terracotta)',
                color: '#FFFDF8',
              }}
            >
              Log Out
            </button>
          </div>
        )}
      </div>
    </RetroWindow>
  );
};
