import React from 'react';
import { TimerStepsWindow } from './TimerStepsWindow';
import { QuizCheckoutWindow } from './QuizCheckoutWindow';
import type {
  AudioStrategy,
  DesktopMode,
  PreparedStudySession,
  QuizQuestion,
  StudyStep,
  WindowId,
  WindowStatus,
} from '../../types';

interface FocusScreenProps {
  mode: DesktopMode;
  windows: Record<WindowId, WindowStatus>;
  activeWindowId: WindowId | null;
  getZIndex: (id: WindowId) => number;
  onFocusWindow: (id: WindowId) => void;
  onMinimizeWindow: (id: WindowId) => void;
  onCloseWindow: (id: WindowId) => void;
  session: PreparedStudySession;
  remainingSeconds: number;
  totalSeconds: number;
  timerRunning: boolean;
  onToggleRun: () => void;
  onReset: () => void;
  onAddMinutes: (minutes: number) => void;
  onCompleteSession: () => void;
  onReturnToLobby: () => void;
  onStartAnotherSprint: () => void;
  steps: StudyStep[];
  quiz: QuizQuestion[];
  onFeedbackSaved?: (feedback: {
    reward: number;
    label: string;
    updatedUcb?: number;
    allUcbScores?: Record<AudioStrategy, number>;
  }) => void;
  onToggleStep: (id: string) => void;
  onAddStep: (label: string) => void;
  onRemoveStep: (id: string) => void;
}

export const FocusScreen: React.FC<FocusScreenProps> = ({
  mode,
  windows,
  activeWindowId,
  getZIndex,
  onFocusWindow,
  onMinimizeWindow,
  onCloseWindow,
  session,
  remainingSeconds,
  totalSeconds,
  timerRunning,
  onToggleRun,
  onReset,
  onAddMinutes,
  onCompleteSession,
  onReturnToLobby,
  onStartAnotherSprint,
  steps,
  quiz,
  onFeedbackSaved,
  onToggleStep,
  onAddStep,
  onRemoveStep,
}) => {
  const focusedSeconds = Math.max(0, totalSeconds - remainingSeconds);

  return (
    <>
      {mode === 'focus' && (
        <TimerStepsWindow
          isOpen={windows.timer.isOpen}
          isMinimized={windows.timer.isMinimized}
          isActive={activeWindowId === 'timer'}
          zIndex={getZIndex('timer')}
          onFocus={() => onFocusWindow('timer')}
          onMinimize={() => onMinimizeWindow('timer')}
          onClose={() => onCloseWindow('timer')}
          session={session}
          remainingSeconds={remainingSeconds}
          totalSeconds={totalSeconds}
          isRunning={timerRunning}
          onToggleRun={onToggleRun}
          onReset={onReset}
          onAddMinutes={onAddMinutes}
          onCompleteSession={onCompleteSession}
          onBackToLobby={onReturnToLobby}
          steps={steps}
          onToggleStep={onToggleStep}
          onAddStep={onAddStep}
          onRemoveStep={onRemoveStep}
        />
      )}

      {mode === 'checkout' && (
        <QuizCheckoutWindow
          isOpen={windows.checkout.isOpen}
          isMinimized={windows.checkout.isMinimized}
          isActive={activeWindowId === 'checkout'}
          zIndex={getZIndex('checkout')}
          onFocus={() => onFocusWindow('checkout')}
          onMinimize={() => onMinimizeWindow('checkout')}
          onClose={onReturnToLobby}
          session={session}
          focusedSeconds={focusedSeconds}
          steps={steps}
          quiz={quiz}
          onFeedbackSaved={onFeedbackSaved}
          onReturnToLobby={onReturnToLobby}
          onStartAnotherSprint={onStartAnotherSprint}
        />
      )}
    </>
  );
};
