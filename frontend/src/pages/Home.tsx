import React from 'react';
import { DesktopShell } from '../os';

interface HomeProps {
  themeId: string;
  displayName?: string;
  cupsBrewed?: number;
  supabaseConnected?: boolean;
  onChangeTheme?: (themeId: string) => void;
  onUpdateDisplayName?: (name: string) => void;
  onIncrementCupsBrewed?: () => void;
  onLogout?: () => void;
}

export const Home: React.FC<HomeProps> = ({
  themeId,
  displayName = 'Regular Guest',
  cupsBrewed = 0,
  supabaseConnected = false,
  onChangeTheme,
  onUpdateDisplayName,
  onIncrementCupsBrewed,
  onLogout,
}) => {
  const handleLogout = () => {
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
      <DesktopShell
        themeId={themeId}
        displayName={displayName}
        cupsBrewed={cupsBrewed}
        supabaseConnected={supabaseConnected}
        onChangeTheme={onChangeTheme}
        onUpdateDisplayName={onUpdateDisplayName}
        onIncrementCupsBrewed={onIncrementCupsBrewed}
        onLogout={handleLogout}
      />
    </div>
  );
};
