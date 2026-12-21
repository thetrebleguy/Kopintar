import React from 'react';
import { AILogWindow } from './AILogWindow';
import { CheckInWindow } from './CheckInWindow';
import { ProfileWindow } from './ProfileWindow';
import { ThemeWindow } from './ThemeWindow';
import type {
  AILogEntry,
  DrinkOption,
  PreparedStudySession,
  QuizQuestion,
  StudySetupState,
  StudyStep,
  WindowId,
  WindowStatus,
} from '../../types';

interface LobbyScreenProps {
  windows: Record<WindowId, WindowStatus>;
  activeWindowId: WindowId | null;
  getZIndex: (id: WindowId) => number;
  onFocusWindow: (id: WindowId) => void;
  onMinimizeWindow: (id: WindowId) => void;
  onCloseWindow: (id: WindowId) => void;
  setup: StudySetupState;
  onChangeSetup: (updater: (prev: StudySetupState) => StudySetupState) => void;
  quickIntention: string;
  onChangeQuickIntention: (value: string) => void;
  onBrewPlan: (session: PreparedStudySession) => void;
  onEnterFocus: (
    session: PreparedStudySession,
    steps: StudyStep[],
    minutesOverride: number,
    quiz: QuizQuestion[]
  ) => void;
  favoriteDrink: DrinkOption;
  displayName?: string;
  supabaseConnected?: boolean;
  onUpdateDisplayName?: (name: string) => void;
  onLogout?: () => void;
  sessionsCompleted: number;
  selectedThemeId: string;
  onSelectTheme: (themeId: string) => void;
  aiLogs: AILogEntry[];
  onClearAiLogs: () => void;
}

export const LobbyScreen: React.FC<LobbyScreenProps> = ({
  windows,
  activeWindowId,
  getZIndex,
  onFocusWindow,
  onMinimizeWindow,
  onCloseWindow,
  setup,
  onChangeSetup,
  quickIntention,
  onChangeQuickIntention,
  onBrewPlan,
  onEnterFocus,
  favoriteDrink,
  displayName,
  supabaseConnected,
  onUpdateDisplayName,
  onLogout,
  sessionsCompleted,
  selectedThemeId,
  onSelectTheme,
  aiLogs,
  onClearAiLogs,
}) => {
  return (
    <>
      <CheckInWindow
        isOpen={windows.checkin.isOpen}
        isMinimized={windows.checkin.isMinimized}
        isActive={activeWindowId === 'checkin'}
        zIndex={getZIndex('checkin')}
        onFocus={() => onFocusWindow('checkin')}
        onMinimize={() => onMinimizeWindow('checkin')}
        onClose={() => onCloseWindow('checkin')}
        setup={setup}
        onChangeSetup={onChangeSetup}
        quickIntention={quickIntention}
        onChangeQuickIntention={onChangeQuickIntention}
        onBrewPlan={onBrewPlan}
        onEnterFocus={onEnterFocus}
      />

      <ProfileWindow
        isOpen={windows.profile.isOpen}
        isMinimized={windows.profile.isMinimized}
        isActive={activeWindowId === 'profile'}
        zIndex={getZIndex('profile')}
        onFocus={() => onFocusWindow('profile')}
        onMinimize={() => onMinimizeWindow('profile')}
        onClose={() => onCloseWindow('profile')}
        favoriteDrink={favoriteDrink}
        displayName={displayName}
        supabaseConnected={supabaseConnected}
        onUpdateDisplayName={onUpdateDisplayName}
        onLogout={onLogout}
        sessionsCompleted={sessionsCompleted}
      />

      <AILogWindow
        isOpen={windows.ailog.isOpen}
        isMinimized={windows.ailog.isMinimized}
        isActive={activeWindowId === 'ailog'}
        zIndex={getZIndex('ailog')}
        onFocus={() => onFocusWindow('ailog')}
        onMinimize={() => onMinimizeWindow('ailog')}
        onClose={() => onCloseWindow('ailog')}
        logs={aiLogs}
        onClearLogs={onClearAiLogs}
      />

      <ThemeWindow
        isOpen={windows.preferences.isOpen}
        isMinimized={windows.preferences.isMinimized}
        isActive={activeWindowId === 'preferences'}
        zIndex={getZIndex('preferences')}
        selectedThemeId={selectedThemeId}
        onSelectTheme={onSelectTheme}
        onFocus={() => onFocusWindow('preferences')}
        onMinimize={() => onMinimizeWindow('preferences')}
        onClose={() => onCloseWindow('preferences')}
      />
    </>
  );
};
