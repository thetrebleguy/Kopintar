import React from 'react';
import { useSoundEffect } from '../../hooks';
import { PixelCpuIcon, RetroWindow } from '../../os';
import type { AILogEntry, AudioStrategy } from '../../types';

interface AILogWindowProps {
  isOpen: boolean;
  isMinimized: boolean;
  isActive: boolean;
  zIndex: number;
  onFocus: () => void;
  onMinimize: () => void;
  onClose: () => void;
  logs: AILogEntry[];
  onClearLogs?: () => void;
}

const BANDIT_ARMS: {
  armIndex: number;
  id: AudioStrategy;
  shortLabel: string;
  bestFor: string;
}[] = [
  {
    armIndex: 0,
    id: 'deep_focus_ambient',
    shortLabel: 'deep_focus_ambient',
    bestFor: 'Best for analytical coding, math, and deep problem solving.',
  },
  {
    armIndex: 1,
    id: 'moderate_lofi',
    shortLabel: 'moderate_lofi',
    bestFor: 'Best for steady reading, notes, and balanced energy.',
  },
  {
    armIndex: 2,
    id: 'energetic_instrumental',
    shortLabel: 'energetic_instrumental',
    bestFor: 'Best for lifting low energy on creative or organizing work.',
  },
  {
    armIndex: 3,
    id: 'silence_mode',
    shortLabel: 'silence_mode',
    bestFor: 'Best for high tension when zero audio lowers cognitive load.',
  },
];

export const AILogWindow: React.FC<AILogWindowProps> = ({
  isOpen,
  isMinimized,
  isActive,
  zIndex,
  onFocus,
  onMinimize,
  onClose,
  logs,
  onClearLogs,
}) => {
  const { play: playSound } = useSoundEffect();
  const countsByArm = BANDIT_ARMS.reduce<Record<AudioStrategy, number>>(
    (acc, arm) => {
      acc[arm.id] = logs.filter((entry) => entry.audioStrategy === arm.id).length;
      return acc;
    },
    {
      deep_focus_ambient: 0,
      moderate_lofi: 0,
      energetic_instrumental: 0,
      silence_mode: 0,
    }
  );

  const totalSelections = logs.length;
  const latestLog = logs[0] ?? null;

  return (
    <RetroWindow
      title="AI Log"
      badge="LINUCB"
      icon={<PixelCpuIcon size={13} />}
      isOpen={isOpen}
      isMinimized={isMinimized}
      isActive={isActive}
      zIndex={zIndex}
      initialOffset={{ x: 65, y: 25 }}
      onFocus={onFocus}
      onMinimize={onMinimize}
      onClose={onClose}
      className="w-[92vw] max-w-[420px]"
    >
      <div className="space-y-3">
        {/* Compact 2x2 LinUCB Audio Bandit Grid */}
        <div className="space-y-2 pb-3 border-b border-[var(--cafe-divider)]">
          <div className="flex items-center justify-between gap-2">
            <span
              className="text-[9px] font-bold uppercase tracking-wider"
              style={{
                fontFamily: 'var(--font-pixel)',
                color: 'var(--cafe-matcha)',
              }}
            >
              Last Session Scores
            </span>
            <span
              className="font-sans text-[11px] font-medium"
              style={{ color: 'var(--cafe-ink-muted)' }}
            >
              {totalSelections === 0
                ? 'Hover arm for info'
                : `${totalSelections} session${totalSelections === 1 ? '' : 's'}`}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {BANDIT_ARMS.map((arm) => {
              const count = countsByArm[arm.id];
              const pct =
                totalSelections > 0
                  ? Math.round((count / totalSelections) * 100)
                  : 0;
              const isLatest = latestLog?.audioStrategy === arm.id;
              const armUcb =
                latestLog?.allUcbScores?.[arm.id] ??
                (isLatest
                  ? latestLog.updatedUcbScore ?? latestLog.ucbScore
                  : undefined);

              return (
                <div
                  key={arm.id}
                  title={`${arm.id} — ${arm.bestFor}`}
                  className="px-2 py-1.5 border cursor-help space-y-1"
                  style={{
                    backgroundColor: isLatest
                      ? 'var(--cafe-matcha-tint)'
                      : 'var(--cafe-surface-muted)',
                    borderColor: isLatest
                      ? 'var(--cafe-border)'
                      : 'var(--cafe-divider)',
                  }}
                >
                  {/* Line 1: Arm Name + Pick Count */}
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-semibold font-mono truncate">
                      {arm.shortLabel}
                    </span>
                    <span
                      className="font-sans text-[11px] font-bold tabular-nums shrink-0"
                      style={{
                        color:
                          count > 0
                            ? 'var(--cafe-matcha)'
                            : 'var(--cafe-ink-muted)',
                      }}
                    >
                      {count}×
                    </span>
                  </div>

                  {/* Line 2: Slim Progress Bar + Latest UCB Score */}
                  <div className="flex items-center gap-1.5">
                    <div
                      className="flex-1 h-1.5 min-w-0"
                      style={{ backgroundColor: 'var(--cafe-surface)' }}
                    >
                      <div
                        className="h-full transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: isLatest
                            ? 'var(--cafe-terracotta)'
                            : 'var(--cafe-matcha)',
                        }}
                      />
                    </div>
                    <span
                      className="font-sans text-[10px] font-semibold tabular-nums shrink-0"
                      style={{
                        color: isLatest
                          ? 'var(--cafe-ink)'
                          : 'var(--cafe-ink-muted)',
                      }}
                    >
                      {typeof armUcb === 'number' ? armUcb.toFixed(3) : '—'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Real Session History (immediately visible without scrolling) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span
              className="text-[10px] font-bold uppercase"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              Session History ({totalSelections})
            </span>
            {totalSelections > 0 && onClearLogs && (
              <button
                type="button"
                onClick={() => {
                  playSound('retro_button_normal', { volume: 0.35 });
                  onClearLogs();
                }}
                className="text-[11px] underline cursor-pointer"
                style={{ color: 'var(--cafe-rose)' }}
              >
                Clear
              </button>
            )}
          </div>

          {logs.length === 0 ? (
            <p
              className="text-xs leading-relaxed"
              style={{ color: 'var(--cafe-ink-muted)' }}
            >
              No sessions brewed yet. Brew a session plan in Check-In to record
              real LinUCB selections and UCB scores.
            </p>
          ) : (
            <div className="space-y-2">
              {logs.map((entry) => (
                <div
                  key={entry.id}
                  className="pb-2 border-b border-[var(--cafe-divider)] last:border-b-0 last:pb-0 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold truncate">
                      {entry.taskTitle}
                    </span>
                    <span
                      className="font-sans text-[11px] shrink-0"
                      style={{ color: 'var(--cafe-ink-muted)' }}
                    >
                      {entry.timestamp}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                    <span
                      className="px-1.5 py-0.5 border font-bold"
                      style={{
                        fontFamily: 'var(--font-pixel)',
                        backgroundColor: 'var(--cafe-terracotta-tint)',
                        borderColor: 'var(--cafe-border)',
                      }}
                    >
                      {entry.recommendedMinutes}m
                    </span>
                    <span
                      className="px-1.5 py-0.5 border font-mono"
                      style={{
                        backgroundColor: 'var(--cafe-matcha-tint)',
                        borderColor: 'var(--cafe-border)',
                      }}
                    >
                      #{entry.armIndex} {entry.audioStrategy}
                    </span>
                    <span
                      className="font-sans text-[11px] font-semibold tabular-nums"
                      style={{ color: 'var(--cafe-ink-muted)' }}
                    >
                      UCB {entry.ucbScore.toFixed(4)}
                      {typeof entry.updatedUcbScore === 'number'
                        ? ` → ${entry.updatedUcbScore.toFixed(4)}`
                        : ''}
                      {entry.source === 'preview' ? ' (local)' : ''}
                    </span>
                  </div>

                  <p
                    className="text-[11px]"
                    style={{ color: 'var(--cafe-ink-muted)' }}
                  >
                    {entry.reason}
                    {entry.feedbackLabel
                      ? ` · Feedback: ${entry.feedbackLabel} (${entry.feedbackReward})`
                      : ''}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </RetroWindow>
  );
};
