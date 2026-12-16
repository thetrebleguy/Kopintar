import React from 'react';
import { PixelCpuIcon, RetroWindow } from '../../os';
import type { AILogEntry } from '../../types';

interface AILogWindowProps {
  isOpen: boolean;
  isMinimized: boolean;
  isActive: boolean;
  zIndex: number;
  onFocus: () => void;
  onMinimize: () => void;
  onClose: () => void;
  logs: AILogEntry[];
}

export const AILogWindow: React.FC<AILogWindowProps> = ({
  isOpen,
  isMinimized,
  isActive,
  zIndex,
  onFocus,
  onMinimize,
  onClose,
  logs,
}) => {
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
      className="w-[90vw] max-w-[380px]"
    >
      <div className="space-y-3.5">
        <div className="pb-2.5 border-b border-[var(--cafe-divider)]">
          <p
            className="text-[10px] font-bold uppercase"
            style={{
              fontFamily: 'var(--font-pixel)',
              color: 'var(--cafe-matcha)',
            }}
          >
            Barista Bandit Trace (Preview)
          </p>
          <p
            className="text-[11px] mt-0.5"
            style={{ color: 'var(--cafe-ink-muted)' }}
          >
            Recent duration &amp; audio strategy picks generated from your
            energy, tension, and drink context.
          </p>
        </div>

        <div className="space-y-2.5">
          {logs.map((entry) => (
            <div
              key={entry.id}
              className="pb-2.5 border-b border-[var(--cafe-divider)] last:border-b-0 last:pb-0 space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold truncate">
                  {entry.taskTitle}
                </span>
                <span
                  className="text-xs shrink-0"
                  style={{
                    fontFamily: 'var(--font-vt)',
                    color: 'var(--cafe-ink-muted)',
                  }}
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
                  className="px-1.5 py-0.5 border font-medium"
                  style={{
                    backgroundColor: 'var(--cafe-matcha-tint)',
                    borderColor: 'var(--cafe-border)',
                  }}
                >
                  Arm #{entry.armIndex} · {entry.audioStrategy}
                </span>
                <span style={{ color: 'var(--cafe-ink-muted)' }}>
                  {entry.confidenceLabel}
                </span>
              </div>

              <p
                className="text-[11px]"
                style={{ color: 'var(--cafe-ink-muted)' }}
              >
                {entry.reason}
              </p>
            </div>
          ))}
        </div>
      </div>
    </RetroWindow>
  );
};
