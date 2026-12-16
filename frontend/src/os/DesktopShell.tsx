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
import { LobbyScreen } from '../screens/lobby';
import {
  CafeRadioWindow,
  FocusScreen,
  QuickNotesWindow,
} from '../screens/focus';
import { DRINK_MENU } from '../data/drinks';
import { CAFE_THEMES } from '../data/themes';
import type {
  AILogEntry,
  DesktopMode,
  DesktopPreferences,
  PreparedStudySession,
  RadioStation,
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

const INITIAL_AI_LOGS: AILogEntry[] = [
  {
    id: 'log-seed-1',
    timestamp: '08:45 PM',
    taskTitle: 'Algorithms Problem Set 3',
    recommendedMinutes: 40,
    audioStrategy: 'deep_focus_ambient',
    armIndex: 0,
    confidenceLabel: '0.88 UCB',
    reason: 'Analytical task + high energy + pour-over caffeine.',
  },
  {
    id: 'log-seed-2',
    timestamp: '06:15 PM',
    taskTitle: 'Literature Review Notes',
    recommendedMinutes: 25,
    audioStrategy: 'moderate_lofi',
    armIndex: 1,
    confidenceLabel: '0.81 UCB',
    reason: 'Reading mode + moderate tension paired with Oat Matcha.',
  },
];

const BASE_Z_INDEX = 20;

function playCheckoutChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, ctx.currentTime + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        ctx.currentTime + idx * 0.14 + 0.35
      );
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.14);
      osc.stop(ctx.currentTime + idx * 0.14 + 0.36);
    });
  } catch {
    // Ignore if audio context is blocked
  }
}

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

export const DesktopShell: React.FC = () => {
  const [mode, setMode] = useState<DesktopMode>('lobby');
  const [preferences, setPreferences] = useState<DesktopPreferences>({
    theme: 'morning-latte',
    showCafeScene: true,
    showAmbience: true,
    soundChime: true,
    durationOverrideMinutes: null,
  });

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
    drinkId: 'matcha_latte',
  });
  const [quickIntention, setQuickIntention] = useState('');
  const [preparedSession, setPreparedSession] =
    useState<PreparedStudySession | null>(null);

  const [totalSeconds, setTotalSeconds] = useState(25 * 60);
  const [remainingSeconds, setRemainingSeconds] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  const [steps, setSteps] = useState<StudyStep[]>([]);
  const [notes, setNotes] = useState('');
  const [stationId, setStationId] =
    useState<RadioStation['id']>('moderate_lofi');
  const [aiLogs, setAiLogs] = useState<AILogEntry[]>(INITIAL_AI_LOGS);
  const [sessionsCompleted, setSessionsCompleted] = useState(0);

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

  const handleCycleTheme = useCallback(() => {
    setPreferences((prev) => {
      const idx = CAFE_THEMES.findIndex((t) => t.id === prev.theme);
      const next = CAFE_THEMES[(idx + 1) % CAFE_THEMES.length];
      return { ...prev, theme: next.id };
    });
  }, []);

  const enterCheckoutMode = useCallback(() => {
    setTimerRunning(false);
    setSessionsCompleted((c) => c + 1);
    if (preferences.soundChime) {
      playCheckoutChime();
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
  }, [preferences.soundChime, bringToFront]);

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
    const { setupSnapshot, recommendation } = session;
    const entry: AILogEntry = {
      id: `log-${Date.now()}`,
      timestamp: formatCurrentTime(),
      taskTitle: setupSnapshot.taskTitle,
      recommendedMinutes: recommendation.recommended_minutes,
      audioStrategy: recommendation.audio_strategy,
      armIndex: recommendation.arm_index,
      confidenceLabel: '0.86 UCB',
      reason: `${setupSnapshot.taskCategory} · Energy ${Math.round(
        setupSnapshot.energyLevel * 100
      )}% · ${setupSnapshot.drink.name}`,
    };
    setAiLogs((prev) => [entry, ...prev.slice(0, 6)]);
  }, []);

  const handleEnterFocus = (
    session: PreparedStudySession,
    plannedSteps: StudyStep[],
    minutesOverride: number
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
    setStationId(updatedSession.recommendation.audio_strategy);
    setTotalSeconds(minutesOverride * 60);
    setRemainingSeconds(minutesOverride * 60);
    setTimerRunning(true);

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

  const handleReturnToLobby = () => {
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

  const currentThemeName =
    CAFE_THEMES.find((t) => t.id === preferences.theme)?.name ??
    'Morning Latte';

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
      tooltip: `Theme: ${currentThemeName} (click to switch)`,
      icon: <PixelPaletteIcon size={34} />,
      focusSafe: false,
      onClick: handleCycleTheme,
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
    lobbyShortcuts[4], // Theme
  ];

  const visibleShortcuts =
    mode === 'focus'
      ? focusShortcuts
      : mode === 'checkout'
      ? checkoutShortcuts
      : lobbyShortcuts;

  return (
    <div
      data-theme={preferences.theme}
      className="relative h-screen w-screen overflow-hidden"
      style={{
        backgroundColor: 'var(--cafe-bg)',
        color: 'var(--cafe-ink)',
      }}
    >
      <CafeBackdrop
        theme={preferences.theme}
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
          sessionsCompleted={sessionsCompleted}
          aiLogs={aiLogs}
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
          onToggleStep={(id) =>
            setSteps((prev) =>
              prev.map((s) => (s.id === id ? { ...s, done: !s.done } : s))
            )
          }
          onAddStep={(label) =>
            setSteps((prev) => [
              ...prev,
              { id: `step-${Date.now()}`, label, done: false },
            ])
          }
          onRemoveStep={(id) =>
            setSteps((prev) => prev.filter((s) => s.id !== id))
          }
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
        selectedStationId={stationId}
        onSelectStation={setStationId}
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
