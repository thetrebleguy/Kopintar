import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CafeBackdrop } from './CafeBackdrop';
import { DesktopShortcuts, type DesktopShortcutItem } from './DesktopShortcuts';
import {
  PixelClipboardIcon,
  PixelCpuIcon,
  PixelNotesIcon,
  PixelPaletteIcon,
  PixelRadioIcon,
  PixelReceiptIcon,
  PixelTimerIcon,
  PixelUserIcon,
} from './PixelIcons';
import { StatusPill } from './StatusPill';
import { useSoundEffect } from '../hooks';
import { LobbyScreen } from '../screens/lobby';
import {
  CafeRadioWindow,
  FocusScreen,
  QuickNotesWindow,
} from '../screens/focus';
import { DRINK_MENU } from '../data/drinks';
import {
  THEMES,
  getThemeOption,
  getUiPaletteForTheme,
} from '../data/themes';
import type {
  AILogEntry,
  AudioStrategy,
  DesktopMode,
  DesktopPreferences,
  PreparedStudySession,
  QuizQuestion,
  StudySetupState,
  StudyStep,
  WindowId,
  WindowStatus,
} from '../types';

const LOBBY_WINDOWS: Record<WindowId, WindowStatus> = {
  checkin: { isOpen: true, isMinimized: false },
  preferences: { isOpen: false, isMinimized: false },
  profile: { isOpen: false, isMinimized: false },
  ailog: { isOpen: false, isMinimized: false },
  timer: { isOpen: false, isMinimized: false },
  radio: { isOpen: false, isMinimized: false },
  notes: { isOpen: false, isMinimized: false },
  checkout: { isOpen: false, isMinimized: false },
};

const AI_LOGS_STORAGE_KEY = 'kopintar_ai_logs_v1';

function loadStoredAiLogs(): AILogEntry[] {
  try {
    const raw = window.localStorage.getItem(AI_LOGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is AILogEntry =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.audioStrategy === 'string' &&
        typeof item.ucbScore === 'number'
    );
  } catch {
    return [];
  }
}

const BASE_Z_INDEX = 20;

function formatClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatCurrentTime(): string {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

interface DesktopShellProps {
  themeId: string;
  displayName?: string;
  cupsBrewed?: number;
  supabaseConnected?: boolean;
  onChangeTheme?: (themeId: string) => void;
  onUpdateDisplayName?: (name: string) => void;
  onIncrementCupsBrewed?: () => void;
  onLogout?: () => void;
}

export const DesktopShell: React.FC<DesktopShellProps> = ({
  themeId,
  displayName = 'Regular Guest',
  cupsBrewed,
  supabaseConnected = false,
  onChangeTheme,
  onUpdateDisplayName,
  onIncrementCupsBrewed,
  onLogout,
}) => {
  const [mode, setMode] = useState<DesktopMode>('lobby');
  const [localThemeId, setLocalThemeId] = useState<string>(themeId);
  const [preferences] = useState<DesktopPreferences>({
    theme: getUiPaletteForTheme(themeId),
    showCafeScene: true,
    showAmbience: true,
    soundChime: true,
    durationOverrideMinutes: null,
  });

  const activeThemeId = onChangeTheme ? themeId : localThemeId;
  const uiPalette = getUiPaletteForTheme(activeThemeId);

  const [windows, setWindows] =
    useState<Record<WindowId, WindowStatus>>(LOBBY_WINDOWS);
  const [windowOrder, setWindowOrder] = useState<WindowId[]>([
    'checkin',
    'profile',
    'ailog',
    'preferences',
    'timer',
    'radio',
    'notes',
    'checkout',
  ]);
  const [activeWindowId, setActiveWindowId] = useState<WindowId | null>(
    'checkin'
  );

  const [setup, setSetup] = useState<StudySetupState>({
    taskTitle: '',
    taskCategory: 'reading',
    assignmentFile: null,
    energyLevel: 0.65,
    stressLevel: 0.3,
    drinkId: 'matcha',
  });
  const [quickIntention, setQuickIntention] = useState('');
  const [preparedSession, setPreparedSession] =
    useState<PreparedStudySession | null>(null);

  const [totalSeconds, setTotalSeconds] = useState(25 * 60);
  const [remainingSeconds, setRemainingSeconds] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  const [steps, setSteps] = useState<StudyStep[]>([]);
  const [sessionQuiz, setSessionQuiz] = useState<QuizQuestion[]>([]);
  const [notes, setNotes] = useState('');
  const [sessionTracks, setSessionTracks] = useState<string[]>([]);
  const [aiLogs, setAiLogs] = useState<AILogEntry[]>(() => loadStoredAiLogs());
  const [localSessionsCompleted, setLocalSessionsCompleted] = useState(0);
  const { play: playSound } = useSoundEffect();
  const sessionsCompleted =
    typeof cupsBrewed === 'number' ? cupsBrewed : localSessionsCompleted;

  const selectedDrink = useMemo(
    () => DRINK_MENU.find((d) => d.id === setup.drinkId) ?? DRINK_MENU[0],
    [setup.drinkId]
  );

  const bringToFront = useCallback((id: WindowId) => {
    setActiveWindowId(id);
    setWindowOrder((prev) => [...prev.filter((w) => w !== id), id]);
  }, []);

  const getZIndex = (id: WindowId) => {
    const idx = windowOrder.indexOf(id);
    return BASE_Z_INDEX + (idx === -1 ? 0 : idx);
  };

  const handleSelectTheme = useCallback(
    (nextThemeId: string) => {
      if (onChangeTheme) {
        onChangeTheme(nextThemeId);
      } else {
        setLocalThemeId(nextThemeId);
      }
    },
    [onChangeTheme]
  );

  const handleCycleTheme = useCallback(() => {
    playSound('switch', { volume: 0.4 });
    const idx = THEMES.findIndex((t) => t.id === activeThemeId);
    const next = THEMES[(idx + 1) % THEMES.length];
    handleSelectTheme(next.id);
  }, [activeThemeId, handleSelectTheme, playSound]);

  const enterCheckoutMode = useCallback(() => {
    setTimerRunning(false);
    if (onIncrementCupsBrewed) {
      onIncrementCupsBrewed();
    } else {
      setLocalSessionsCompleted((c) => c + 1);
    }
    if (preferences.soundChime) {
      playSound('bell', { volume: 0.7 });
    }
    setMode('checkout');
    setWindows({
      checkin: { isOpen: false, isMinimized: false },
      preferences: { isOpen: false, isMinimized: false },
      profile: { isOpen: false, isMinimized: false },
      ailog: { isOpen: false, isMinimized: false },
      timer: { isOpen: false, isMinimized: false },
      radio: { isOpen: false, isMinimized: false },
      notes: { isOpen: true, isMinimized: true },
      checkout: { isOpen: true, isMinimized: false },
    });
    bringToFront('checkout');
  }, [
    onIncrementCupsBrewed,
    preferences.soundChime,
    playSound,
    bringToFront,
  ]);

  useEffect(() => {
    if (mode !== 'focus' || !timerRunning) return;

    const interval = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.setTimeout(() => {
            enterCheckoutMode();
          }, 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [mode, timerRunning, enterCheckoutMode]);

  const handleBrewPlan = useCallback((session: PreparedStudySession) => {
    const { setupSnapshot, recommendation, source } = session;
    const ucbScore =
      typeof recommendation.ucb_score === 'number'
        ? recommendation.ucb_score
        : 0;
    const entry: AILogEntry = {
      id: `log-${Date.now()}`,
      timestamp: formatCurrentTime(),
      taskTitle: setupSnapshot.taskTitle,
      recommendedMinutes: recommendation.recommended_minutes,
      audioStrategy: recommendation.audio_strategy,
      armIndex: recommendation.arm_index,
      ucbScore,
      allUcbScores: recommendation.all_ucb_scores,
      source,
      reason: `${setupSnapshot.taskCategory} · Energy ${Math.round(
        setupSnapshot.energyLevel * 100
      )}% · ${setupSnapshot.drink.name}`,
    };
    setAiLogs((prev) => {
      const next = [entry, ...prev].slice(0, 20);
      try {
        window.localStorage.setItem(AI_LOGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota issues
      }
      return next;
    });
  }, []);

  const handleEnterFocus = (
    session: PreparedStudySession,
    plannedSteps: StudyStep[],
    minutesOverride: number,
    quiz: QuizQuestion[]
  ) => {
    const updatedSession: PreparedStudySession = {
      ...session,
      recommendation: {
        ...session.recommendation,
        recommended_minutes: minutesOverride,
      },
    };

    setPreparedSession(updatedSession);
    setSteps(plannedSteps);
    setSessionQuiz(quiz);
    setSessionTracks(updatedSession.recommendation.spotify_tracks);
    setTotalSeconds(minutesOverride * 60);
    setRemainingSeconds(minutesOverride * 60);
    setTimerRunning(true);
    playSound('confirm', { volume: 0.5 });

    if (quickIntention.trim()) {
      setNotes((prev) =>
        prev.includes(quickIntention.trim())
          ? prev
          : prev.trim()
          ? `${prev}\n${quickIntention.trim()}`
          : quickIntention.trim()
      );
    }

    setMode('focus');
    setWindows({
      checkin: { isOpen: false, isMinimized: false },
      preferences: { isOpen: false, isMinimized: false },
      profile: { isOpen: false, isMinimized: false },
      ailog: { isOpen: false, isMinimized: false },
      timer: { isOpen: true, isMinimized: false },
      radio: { isOpen: true, isMinimized: true },
      notes: { isOpen: true, isMinimized: true },
      checkout: { isOpen: false, isMinimized: false },
    });
    bringToFront('timer');
  };

  const handleFeedbackSaved = useCallback(
    (feedback: {
      reward: number;
      label: string;
      updatedUcb?: number;
      allUcbScores?: Record<AudioStrategy, number>;
    }) => {
      setAiLogs((prev) => {
        if (prev.length === 0) return prev;
        const [latest, ...rest] = prev;
        const updatedLatest: AILogEntry = {
          ...latest,
          feedbackLabel: feedback.label,
          feedbackReward: feedback.reward,
          updatedUcbScore: feedback.updatedUcb,
          allUcbScores: feedback.allUcbScores ?? latest.allUcbScores,
        };
        const next = [updatedLatest, ...rest];
        try {
          window.localStorage.setItem(
            AI_LOGS_STORAGE_KEY,
            JSON.stringify(next)
          );
        } catch {
          // Ignore storage quota issues
        }
        return next;
      });
    },
    []
  );

  const handleReturnToLobby = () => {
    playSound('page', { volume: 0.4 });
    setTimerRunning(false);
    setMode('lobby');
    setWindows(LOBBY_WINDOWS);
    bringToFront('checkin');
  };

  const handleStartAnotherSprint = () => {
    if (!preparedSession) {
      handleReturnToLobby();
      return;
    }
    playSound('confirm', { volume: 0.5 });
    const seconds = preparedSession.recommendation.recommended_minutes * 60;
    setTotalSeconds(seconds);
    setRemainingSeconds(seconds);
    setTimerRunning(true);
    setMode('focus');
    setWindows({
      checkin: { isOpen: false, isMinimized: false },
      preferences: { isOpen: false, isMinimized: false },
      profile: { isOpen: false, isMinimized: false },
      ailog: { isOpen: false, isMinimized: false },
      timer: { isOpen: true, isMinimized: false },
      radio: { isOpen: true, isMinimized: true },
      notes: { isOpen: true, isMinimized: true },
      checkout: { isOpen: false, isMinimized: false },
    });
    bringToFront('timer');
  };

  const minimizeWindow = (id: WindowId) => {
    setWindows((prev) => ({
      ...prev,
      [id]: { ...prev[id], isMinimized: true },
    }));
    if (activeWindowId === id) setActiveWindowId(null);
  };

  const closeWindow = (id: WindowId) => {
    setWindows((prev) => ({
      ...prev,
      [id]: { isOpen: false, isMinimized: false },
    }));
    if (activeWindowId === id) setActiveWindowId(null);
  };

  const toggleOrFocusWindow = (id: WindowId) => {
    playSound('click', { volume: 0.35 });
    const win = windows[id];
    if (!win.isOpen || win.isMinimized) {
      setWindows((prev) => ({
        ...prev,
        [id]: { isOpen: true, isMinimized: false },
      }));
      bringToFront(id);
      return;
    }
    if (activeWindowId === id) {
      minimizeWindow(id);
    } else {
      bringToFront(id);
    }
  };

  const currentThemeOption = getThemeOption(activeThemeId);
  const currentThemeName = currentThemeOption.label;

  // Exact 6 left desktop icons in Lobby: Check-In, Profile, Notes, Radio, Theme, AI Log
  const lobbyShortcuts: DesktopShortcutItem[] = [
    {
      id: 'shortcut-checkin',
      label: 'Check-In',
      windowId: 'checkin',
      status: windows.checkin,
      icon: <PixelClipboardIcon size={34} />,
      focusSafe: false,
      isActive:
        windows.checkin.isOpen &&
        !windows.checkin.isMinimized &&
        activeWindowId === 'checkin',
      onClick: () => toggleOrFocusWindow('checkin'),
    },
    {
      id: 'shortcut-profile',
      label: 'Profile',
      windowId: 'profile',
      status: windows.profile,
      icon: <PixelUserIcon size={34} />,
      focusSafe: false,
      isActive:
        windows.profile.isOpen &&
        !windows.profile.isMinimized &&
        activeWindowId === 'profile',
      onClick: () => toggleOrFocusWindow('profile'),
    },
    {
      id: 'shortcut-notes',
      label: 'Notes',
      windowId: 'notes',
      status: windows.notes,
      icon: <PixelNotesIcon size={34} />,
      focusSafe: true,
      isActive:
        windows.notes.isOpen &&
        !windows.notes.isMinimized &&
        activeWindowId === 'notes',
      onClick: () => toggleOrFocusWindow('notes'),
    },
    {
      id: 'shortcut-radio',
      label: 'Radio',
      windowId: 'radio',
      status: windows.radio,
      icon: <PixelRadioIcon size={34} />,
      focusSafe: true,
      isActive:
        windows.radio.isOpen &&
        !windows.radio.isMinimized &&
        activeWindowId === 'radio',
      onClick: () => toggleOrFocusWindow('radio'),
    },
    {
      id: 'shortcut-theme',
      label: 'Theme',
      windowId: 'preferences',
      status: windows.preferences,
      tooltip: `Theme: ${currentThemeName}`,
      icon: <PixelPaletteIcon size={34} />,
      focusSafe: false,
      isActive:
        windows.preferences.isOpen &&
        !windows.preferences.isMinimized &&
        activeWindowId === 'preferences',
      onClick: () => toggleOrFocusWindow('preferences'),
    },
    {
      id: 'shortcut-ailog',
      label: 'AI Log',
      windowId: 'ailog',
      status: windows.ailog,
      icon: <PixelCpuIcon size={34} />,
      focusSafe: false,
      isActive:
        windows.ailog.isOpen &&
        !windows.ailog.isMinimized &&
        activeWindowId === 'ailog',
      onClick: () => toggleOrFocusWindow('ailog'),
    },
  ];

  const focusShortcuts: DesktopShortcutItem[] = [
    {
      id: 'shortcut-timer',
      label: 'Timer',
      windowId: 'timer',
      status: windows.timer,
      icon: <PixelTimerIcon size={34} />,
      focusSafe: true,
      isActive:
        windows.timer.isOpen &&
        !windows.timer.isMinimized &&
        activeWindowId === 'timer',
      onClick: () => toggleOrFocusWindow('timer'),
    },
    lobbyShortcuts[3], // Radio
    lobbyShortcuts[2], // Notes
  ];

  const checkoutShortcuts: DesktopShortcutItem[] = [
    {
      id: 'shortcut-checkout',
      label: 'Receipt',
      windowId: 'checkout',
      status: windows.checkout,
      icon: <PixelReceiptIcon size={34} />,
      focusSafe: false,
      isActive:
        windows.checkout.isOpen &&
        !windows.checkout.isMinimized &&
        activeWindowId === 'checkout',
      onClick: () => toggleOrFocusWindow('checkout'),
    },
    lobbyShortcuts[2], // Notes
    {
      id: 'shortcut-checkout-theme',
      label: 'Theme',
      tooltip: `Theme: ${currentThemeName} (click to switch)`,
      icon: <PixelPaletteIcon size={34} />,
      focusSafe: false,
      onClick: handleCycleTheme,
    },
  ];

  const visibleShortcuts =
    mode === 'focus'
      ? focusShortcuts
      : mode === 'checkout'
      ? checkoutShortcuts
      : lobbyShortcuts;

  return (
    <div
      data-theme={uiPalette}
      data-theme-id={activeThemeId}
      className="relative h-screen w-screen overflow-hidden"
      style={{
        backgroundColor: 'var(--cafe-bg)',
        color: 'var(--cafe-ink)',
      }}
    >
      <CafeBackdrop
        themeId={activeThemeId}
        showCafeScene={preferences.showCafeScene}
        showAmbience={preferences.showAmbience}
      />

      {/* Left-Side Desktop Icons */}
      <DesktopShortcuts mode={mode} shortcuts={visibleShortcuts} />

      {/* Top-Right Minimal Floating Status Pill */}
      <StatusPill
        mode={mode}
        countdownLabel={formatClock(remainingSeconds)}
        timerRunning={timerRunning}
      />

      {/* Lobby Screen Windows */}
      {mode === 'lobby' && (
        <LobbyScreen
          windows={windows}
          activeWindowId={activeWindowId}
          getZIndex={getZIndex}
          onFocusWindow={bringToFront}
          onMinimizeWindow={minimizeWindow}
          onCloseWindow={closeWindow}
          setup={setup}
          onChangeSetup={setSetup}
          quickIntention={quickIntention}
          onChangeQuickIntention={setQuickIntention}
          onBrewPlan={handleBrewPlan}
          onEnterFocus={handleEnterFocus}
          favoriteDrink={selectedDrink}
          displayName={displayName}
          supabaseConnected={supabaseConnected}
          onUpdateDisplayName={onUpdateDisplayName}
          onLogout={onLogout}
          sessionsCompleted={sessionsCompleted}
          selectedThemeId={activeThemeId}
          onSelectTheme={handleSelectTheme}
          aiLogs={aiLogs}
          onClearAiLogs={() => {
            setAiLogs([]);
            try {
              window.localStorage.removeItem(AI_LOGS_STORAGE_KEY);
            } catch {
              // Ignore storage errors
            }
          }}
        />
      )}

      {/* Focus & Checkout Screen Windows */}
      {mode !== 'lobby' && preparedSession && (
        <FocusScreen
          mode={mode}
          windows={windows}
          activeWindowId={activeWindowId}
          getZIndex={getZIndex}
          onFocusWindow={bringToFront}
          onMinimizeWindow={minimizeWindow}
          onCloseWindow={closeWindow}
          session={preparedSession}
          remainingSeconds={remainingSeconds}
          totalSeconds={totalSeconds}
          timerRunning={timerRunning}
          onToggleRun={() => {
            if (remainingSeconds === 0) {
              setRemainingSeconds(totalSeconds);
              setTimerRunning(true);
            } else {
              setTimerRunning((r) => !r);
            }
          }}
          onReset={() => {
            setTimerRunning(false);
            setRemainingSeconds(totalSeconds);
          }}
          onAddMinutes={(mins) => {
            setTotalSeconds((t) => t + mins * 60);
            setRemainingSeconds((r) => r + mins * 60);
          }}
          onCompleteSession={enterCheckoutMode}
          onReturnToLobby={handleReturnToLobby}
          onStartAnotherSprint={handleStartAnotherSprint}
          steps={steps}
          quiz={sessionQuiz}
          onFeedbackSaved={handleFeedbackSaved}
          onToggleStep={(id) => {
            playSound('switch', { volume: 0.35 });
            setSteps((prev) =>
              prev.map((s) => (s.id === id ? { ...s, done: !s.done } : s))
            );
          }}
          onAddStep={(label) => {
            playSound('retro_button_normal', { volume: 0.35 });
            setSteps((prev) => [
              ...prev,
              { id: `step-${Date.now()}`, label, done: false },
            ]);
          }}
          onRemoveStep={(id) => {
            playSound('page', { volume: 0.35 });
            setSteps((prev) => prev.filter((s) => s.id !== id));
          }}
        />
      )}

      {/* Shared Utility Windows */}
      <CafeRadioWindow
        isOpen={windows.radio.isOpen}
        isMinimized={windows.radio.isMinimized}
        isActive={activeWindowId === 'radio'}
        zIndex={getZIndex('radio')}
        onFocus={() => bringToFront('radio')}
        onMinimize={() => minimizeWindow('radio')}
        onClose={() => closeWindow('radio')}
        strategy={
          preparedSession?.recommendation.audio_strategy ?? 'moderate_lofi'
        }
        tracks={sessionTracks}
        onAddTrack={(uri) => {
          playSound('confirm', { volume: 0.35 });
          setSessionTracks((prev) =>
            prev.includes(uri) ? prev : [...prev, uri]
          );
        }}
        onRemoveTrack={(uri) => {
          playSound('page', { volume: 0.35 });
          setSessionTracks((prev) => prev.filter((t) => t !== uri));
        }}
      />

      <QuickNotesWindow
        isOpen={windows.notes.isOpen}
        isMinimized={windows.notes.isMinimized}
        isActive={activeWindowId === 'notes'}
        zIndex={getZIndex('notes')}
        onFocus={() => bringToFront('notes')}
        onMinimize={() => minimizeWindow('notes')}
        onClose={() => closeWindow('notes')}
        notes={notes}
        onChangeNotes={setNotes}
        attachmentName={
          preparedSession?.setupSnapshot.assignmentFileName ??
          setup.assignmentFile?.name ??
          null
        }
      />
    </div>
  );
};
