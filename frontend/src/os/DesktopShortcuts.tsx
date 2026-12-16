import React from 'react';
import type { DesktopMode, WindowId, WindowStatus } from '../types';

export interface DesktopShortcutItem {
  id: string;
  label: string;
  tooltip?: string;
  windowId?: WindowId;
  status?: WindowStatus;
  icon: React.ReactNode;
  focusSafe: boolean;
  onClick: () => void;
  isActive?: boolean;
}

interface DesktopShortcutsProps {
  mode: DesktopMode;
  shortcuts: DesktopShortcutItem[];
}

export const DesktopShortcuts: React.FC<DesktopShortcutsProps> = ({
  mode,
  shortcuts,
}) => {
  // In Focus Lock Mode, auto-hide distracting icons (Check-In, Profile, Theme, AI Log)
  const visibleShortcuts =
    mode === 'focus'
      ? shortcuts.filter((item) => item.focusSafe)
      : shortcuts;

  return (
    <aside
      aria-label="Desktop shortcuts"
      className="fixed top-4 left-4 flex sm:flex-col gap-3 z-40 select-none"
    >
      {visibleShortcuts.map((item) => {
        const isOpen = item.status?.isOpen ?? false;
        const isMinimized = item.status?.isMinimized ?? false;
        const hasIndicator = isOpen;

        return (
          <button
            key={item.id}
            type="button"
            onClick={item.onClick}
            title={
              item.tooltip ??
              (!item.windowId
                ? item.label
                : !isOpen
                ? `Open ${item.label}`
                : isMinimized
                ? `Restore ${item.label}`
                : item.isActive
                ? `Minimize ${item.label}`
                : `Focus ${item.label}`)
            }
            className="group relative flex flex-col items-center gap-1 w-14 cursor-pointer transition-transform hover:-translate-y-0.5 active:translate-y-0"
          >
            {/* Frameless 16-bit Pixel Art Icon sitting directly on desktop */}
            <span
              className="relative flex items-center justify-center transition-transform group-hover:scale-105"
              style={{
                filter: 'drop-shadow(2px 2px 0px rgba(45, 36, 30, 0.55))',
              }}
            >
              {item.icon}

              {/* Subtle Active / Minimized Indicator Dot */}
              {hasIndicator && (
                <span
                  aria-label={isMinimized ? 'Minimized' : 'Open'}
                  className="absolute -top-0.5 -right-1 w-2.5 h-2.5 border"
                  style={{
                    backgroundColor: isMinimized
                      ? 'var(--cafe-terracotta)'
                      : 'var(--cafe-matcha)',
                    borderColor: 'var(--cafe-border)',
                  }}
                />
              )}
            </span>

            <span
              className="text-[8px] font-bold uppercase leading-tight text-center px-1.5 py-0.5 border"
              style={{
                fontFamily: 'var(--font-pixel)',
                backgroundColor: item.isActive
                  ? 'var(--cafe-matcha)'
                  : 'var(--cafe-surface)',
                color: item.isActive ? '#FFFDF8' : 'var(--cafe-ink)',
                borderColor: 'var(--cafe-border)',
                boxShadow: '1px 1px 0px var(--cafe-shadow-color)',
              }}
            >
              {item.label}
            </span>
          </button>
        );
      })}
    </aside>
  );
};
