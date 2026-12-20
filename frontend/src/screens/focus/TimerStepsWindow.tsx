import React, { useState } from 'react';
import { useSoundEffect } from '../../hooks';
import {
  PixelCoffeeIcon,
  PixelMatchaIcon,
  PixelTimerIcon,
  RetroWindow,
} from '../../os';
import type { PreparedStudySession, StudyStep } from '../../types';

interface TimerStepsWindowProps {
  isOpen: boolean;
  isMinimized: boolean;
  isActive: boolean;
  zIndex: number;
  onFocus: () => void;
  onMinimize: () => void;
  onClose: () => void;
  session: PreparedStudySession;
  remainingSeconds: number;
  totalSeconds: number;
  isRunning: boolean;
  onToggleRun: () => void;
  onReset: () => void;
  onAddMinutes: (minutes: number) => void;
  onCompleteSession: () => void;
  onBackToLobby: () => void;
  steps: StudyStep[];
  onToggleStep: (id: string) => void;
  onAddStep: (label: string) => void;
  onRemoveStep: (id: string) => void;
}

function formatClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const TimerStepsWindow: React.FC<TimerStepsWindowProps> = ({
  isOpen,
  isMinimized,
  isActive,
  zIndex,
  onFocus,
  onMinimize,
  onClose,
  session,
  remainingSeconds,
  totalSeconds,
  isRunning,
  onToggleRun,
  onReset,
  onAddMinutes,
  onCompleteSession,
  onBackToLobby,
  steps,
  onToggleStep,
  onAddStep,
  onRemoveStep,
}) => {
  const [newStepText, setNewStepText] = useState('');
  const { play: playSound } = useSoundEffect();

  const { setupSnapshot, recommendation } = session;
  const progress =
    totalSeconds > 0
      ? Math.min(
          100,
          Math.round(((totalSeconds - remainingSeconds) / totalSeconds) * 100)
        )
      : 0;
  const completedCount = steps.filter((s) => s.done).length;

  const handleAddStep = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newStepText.trim();
    if (!trimmed) return;
    onAddStep(trimmed);
    setNewStepText('');
  };

  return (
    <RetroWindow
      title="Timer & Steps"
      badge={isRunning ? 'FOCUSING' : 'PAUSED'}
      icon={<PixelTimerIcon size={13} />}
      isOpen={isOpen}
      isMinimized={isMinimized}
      isActive={isActive}
      zIndex={zIndex}
      onFocus={onFocus}
      onMinimize={onMinimize}
      onClose={onClose}
      canClose={false}
      headerExtra={
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={onBackToLobby}
          className="px-1.5 py-0.5 border-2 text-[9px] font-bold uppercase cursor-pointer"
          style={{
            fontFamily: 'var(--font-pixel)',
            backgroundColor: 'var(--cafe-surface)',
            color: 'var(--cafe-ink)',
            borderColor: 'var(--cafe-border)',
          }}
        >
          ← Lobby
        </button>
      }
      className="w-[90vw] max-w-[400px]"
    >
      <div className="space-y-4">
        {/* Session Title & Drink */}
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-[var(--cafe-divider)]">
          <div className="min-w-0">
            <p
              className="text-[9px] font-bold uppercase tracking-wider"
              style={{
                fontFamily: 'var(--font-pixel)',
                color: 'var(--cafe-ink-muted)',
              }}
            >
              {setupSnapshot.taskCategory}
            </p>
            <h3 className="text-sm font-bold truncate mt-0.5">
              {setupSnapshot.taskTitle}
            </h3>
          </div>

          <span
            className="inline-flex items-center gap-1 text-[11px] font-medium shrink-0"
            style={{ color: 'var(--cafe-ink-muted)' }}
          >
            {setupSnapshot.drink.hasCaffeine ? (
              <PixelCoffeeIcon size={13} />
            ) : (
              <PixelMatchaIcon size={13} />
            )}
            <span>{setupSnapshot.drink.name}</span>
          </span>
        </div>

        {/* Countdown Display */}
        <div className="space-y-3 pb-3 border-b border-[var(--cafe-divider)] text-center">
          <div
            className="text-6xl leading-none tracking-wider font-bold tabular-nums"
            style={{ fontFamily: 'var(--font-vt)' }}
          >
            {formatClock(remainingSeconds)}
          </div>

          <div
            className="w-full h-2.5 border-2"
            style={{
              backgroundColor: 'var(--cafe-surface-muted)',
              borderColor: 'var(--cafe-border)',
            }}
          >
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${progress}%`,
                backgroundColor: isRunning
                  ? 'var(--cafe-terracotta)'
                  : 'var(--cafe-matcha)',
              }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                playSound('retro_button_normal', { volume: 0.4 });
                onToggleRun();
              }}
              className="retro-btn px-4 py-1.5 text-[10px] font-bold uppercase text-[#FFFDF8] cursor-pointer"
              style={{
                fontFamily: 'var(--font-pixel)',
                backgroundColor: isRunning
                  ? 'var(--cafe-terracotta)'
                  : 'var(--cafe-matcha)',
              }}
            >
              {remainingSeconds === 0
                ? 'Restart'
                : isRunning
                ? 'Pause'
                : 'Resume'}
            </button>

            <button
              type="button"
              onClick={() => {
                playSound('retro_button_normal', { volume: 0.4 });
                onReset();
              }}
              className="retro-btn px-2.5 py-1.5 text-[10px] font-bold uppercase cursor-pointer"
              style={{
                fontFamily: 'var(--font-pixel)',
                backgroundColor: 'var(--cafe-surface)',
                color: 'var(--cafe-ink)',
              }}
            >
              Reset
            </button>

            <button
              type="button"
              onClick={() => {
                playSound('retro_button_normal', { volume: 0.4 });
                onAddMinutes(5);
              }}
              className="retro-btn px-2.5 py-1.5 text-[10px] font-bold uppercase cursor-pointer"
              style={{
                fontFamily: 'var(--font-pixel)',
                backgroundColor: 'var(--cafe-surface)',
                color: 'var(--cafe-ink)',
              }}
            >
              +5m
            </button>

            <button
              type="button"
              onClick={onCompleteSession}
              className="px-2 py-1.5 text-[10px] font-bold uppercase underline underline-offset-4 cursor-pointer"
              style={{
                fontFamily: 'var(--font-pixel)',
                color: 'var(--cafe-terracotta)',
              }}
            >
              Checkout →
            </button>
          </div>
        </div>

        {/* Checklist */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h4
              className="text-[10px] font-bold uppercase"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              Study Steps
            </h4>
            <span
              className="text-sm font-bold tabular-nums"
              style={{
                fontFamily: 'var(--font-vt)',
                color: 'var(--cafe-ink-muted)',
              }}
            >
              {completedCount}/{steps.length} done
            </span>
          </div>

          <ul className="space-y-1.5 max-h-[190px] overflow-y-auto pixel-scroll pr-1">
            {steps.map((step) => (
              <li
                key={step.id}
                className="flex items-start justify-between gap-2 py-0.5"
              >
                <label className="flex items-start gap-2 min-w-0 cursor-pointer flex-1">
                  <input
                    type="checkbox"
                    checked={step.done}
                    onChange={() => onToggleStep(step.id)}
                    className="mt-0.5 w-3.5 h-3.5 accent-[var(--cafe-matcha)] cursor-pointer shrink-0"
                  />
                  <span
                    className={`text-xs leading-snug break-words ${
                      step.done ? 'line-through opacity-55' : ''
                    }`}
                  >
                    {step.label}
                  </span>
                </label>

                {typeof step.durationMinutes === 'number' && (
                  <span
                    className="text-[11px] font-bold tabular-nums shrink-0"
                    style={{
                      fontFamily: 'var(--font-vt)',
                      color: 'var(--cafe-ink-muted)',
                    }}
                  >
                    {step.durationMinutes}m
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => onRemoveStep(step.id)}
                  aria-label={`Remove step ${step.label}`}
                  className="text-xs px-1 opacity-50 hover:opacity-100 cursor-pointer"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>

          <form onSubmit={handleAddStep} className="flex gap-1.5 pt-0.5">
            <input
              type="text"
              value={newStepText}
              onChange={(e) => setNewStepText(e.target.value)}
              placeholder="Add a micro-step..."
              className="flex-1 min-w-0 px-2.5 py-1.5 border-2 text-xs focus:outline-none"
              style={{
                backgroundColor: 'var(--cafe-surface-muted)',
                borderColor: 'var(--cafe-border)',
                color: 'var(--cafe-ink)',
              }}
            />
            <button
              type="submit"
              className="retro-btn px-2.5 py-1.5 text-[10px] font-bold uppercase text-[#FFFDF8] cursor-pointer"
              style={{
                fontFamily: 'var(--font-pixel)',
                backgroundColor: 'var(--cafe-matcha)',
              }}
            >
              + Add
            </button>
          </form>

          <p
            className="text-[11px] pt-2 border-t border-[var(--cafe-divider)]"
            style={{ color: 'var(--cafe-ink-muted)' }}
          >
            {recommendation.hydration_tip}
          </p>
        </div>
      </div>
    </RetroWindow>
  );
};
