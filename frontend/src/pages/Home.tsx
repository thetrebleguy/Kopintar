import React from 'react';
import { DesktopShell } from '../os';

interface HomeProps {
  themeId: string;
  onChangeTheme?: (themeId: string) => void;
  onLogout?: () => void;
}

export const Home: React.FC<HomeProps> = ({
  themeId,
  onChangeTheme,
  onLogout,
}) => {
  const handleClick = () => {
    if (onLogout) {
      onLogout();
      return;
    }
    localStorage.removeItem('kopintar_session_v1');
    localStorage.removeItem('kopintar_user');
    window.location.reload();
  };

  return (
    <div className="relative h-full w-full">
      <DesktopShell themeId={themeId} onChangeTheme={onChangeTheme} />

      <button
        type="button"
        onClick={handleClick}
        className="fixed bottom-3 left-3 z-50 border-2 border-[#1f1b18] bg-[#c86428] px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-wider text-[#f7efe2] shadow-[2px_2px_0_#1f1b18] hover:brightness-110 active:translate-x-[1px] active:translate-y-[1px]"
      >
        Logout
      </button>
    </div>
  );
};
