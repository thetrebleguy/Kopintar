import React from 'react';
import { PixelCoffeeIcon, RetroWindow } from '../../os';

interface RegisterScreenProps {
  onContinueToLobby?: () => void;
}

/**
 * Placeholder screen reserved for the future Register / Cafe Guestbook flow.
 */
export const RegisterScreen: React.FC<RegisterScreenProps> = ({
  onContinueToLobby,
}) => {
  return (
    <RetroWindow
      title="Guestbook"
      icon={<PixelCoffeeIcon size={13} />}
      isOpen
      isActive
      canClose={false}
      canMinimize={false}
      className="w-[90vw] max-w-[360px]"
    >
      <div className="space-y-3 text-xs">
        <p className="font-semibold">Cafe Guestbook (Coming Soon)</p>
        <p style={{ color: 'var(--cafe-ink-muted)' }}>
          Register screen placeholder ready for profile and auth setup.
        </p>
        {onContinueToLobby && (
          <button
            type="button"
            onClick={onContinueToLobby}
            className="retro-btn px-3 py-1.5 text-[10px] font-bold uppercase text-[#FFFDF8] cursor-pointer"
            style={{
              fontFamily: 'var(--font-pixel)',
              backgroundColor: 'var(--cafe-matcha)',
            }}
          >
            Enter Lobby →
          </button>
        )}
      </div>
    </RetroWindow>
  );
};
