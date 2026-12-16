import React, { useEffect, useState } from 'react';
import type { DesktopMode } from '../types';

interface StatusPillProps {
  mode: DesktopMode;
  countdownLabel?: string;
  timerRunning?: boolean;
}

function formatClock(date: Date): string {
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

const MODE_LABELS: Record<DesktopMode, string> = {
  lobby: 'LOBBY',
  focus: 'FOCUS',
  checkout: 'CHECKOUT',
};

export const StatusPill: React.FC<StatusPillProps> = ({
  mode,
  countdownLabel,
  timerRunning = false,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div
      className="fixed top-4 right-4 z-40 flex items-center gap-2 px-2.5 py-1.5 border-2 select-none"
      style={{
        backgroundColor: 'var(--cafe-surface)',
        borderColor: 'var(--cafe-border)',
        boxShadow: '2px 2px 0px var(--cafe-shadow-color)',
        color: 'var(--cafe-ink)',
      }}
      aria-label="Session status and clock"
    >
      <span
        className="w-2 h-2 shrink-0"
        style={{
          backgroundColor:
            mode === 'focus'
              ? 'var(--cafe-terracotta)'
              : 'var(--cafe-matcha)',
          animation: timerRunning ? 'pulse 1.5s infinite' : 'none',
        }}
      />

      <span
        className="text-[9px] font-bold uppercase tracking-wider"
        style={{ fontFamily: 'var(--font-pixel)' }}
      >
        {MODE_LABELS[mode]}
      </span>

      {mode === 'focus' && countdownLabel && (
        <span
          className="text-base leading-none font-bold tabular-nums pl-1.5 border-l border-[var(--cafe-divider)]"
          style={{
            fontFamily: 'var(--font-vt)',
            color: 'var(--cafe-terracotta)',
          }}
        >
          {countdownLabel}
        </span>
      )}

      <span
        className="text-base leading-none tabular-nums pl-1.5 border-l border-[var(--cafe-divider)]"
        style={{ fontFamily: 'var(--font-vt)' }}
      >
        {formatClock(now)}
      </span>
    </div>
  );
};
