import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useSoundEffect } from '../hooks';
import {
  PixelWindowCloseIcon,
  PixelWindowMinimizeIcon,
} from './PixelIcons';

export interface RetroWindowProps {
  title: string;
  icon?: React.ReactNode;
  isOpen?: boolean;
  isMinimized?: boolean;
  /** Hide instead of unmounting while minimized, e.g. to keep music playing */
  keepMounted?: boolean;
  isActive?: boolean;
  zIndex?: number;
  initialOffset?: { x: number; y: number };
  onFocus?: () => void;
  onMinimize?: () => void;
  onClose?: () => void;
  canMinimize?: boolean;
  canClose?: boolean;
  badge?: string;
  headerExtra?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}

const VIEWPORT_MARGIN = 12;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export const RetroWindow: React.FC<RetroWindowProps> = ({
  title,
  icon,
  isOpen = true,
  isMinimized = false,
  keepMounted = false,
  isActive = true,
  zIndex = 20,
  initialOffset = { x: 0, y: 0 },
  onFocus,
  onMinimize,
  onClose,
  canMinimize = true,
  canClose = true,
  badge,
  headerExtra,
  footer,
  className = 'w-[90vw] max-w-[400px]',
  bodyClassName = '',
  children,
}) => {
  const windowRef = useRef<HTMLElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    startPointerX: number;
    startPointerY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const { play: playSound } = useSoundEffect();

  const clampToViewport = useCallback((x: number, y: number) => {
    const el = windowRef.current;
    const width = el?.offsetWidth ?? 380;
    const height = el?.offsetHeight ?? 360;
    const maxX = Math.max(
      VIEWPORT_MARGIN,
      window.innerWidth - width - VIEWPORT_MARGIN
    );
    const maxY = Math.max(
      VIEWPORT_MARGIN,
      window.innerHeight - height - VIEWPORT_MARGIN
    );
    return {
      x: clamp(x, VIEWPORT_MARGIN, maxX),
      y: clamp(y, VIEWPORT_MARGIN, maxY),
    };
  }, []);

  useLayoutEffect(() => {
    if (!isOpen || isMinimized) return;

    setPosition((prev) => {
      if (prev) return clampToViewport(prev.x, prev.y);
      const el = windowRef.current;
      const width = el?.offsetWidth ?? 380;
      const height = el?.offsetHeight ?? 360;
      const centeredX = (window.innerWidth - width) / 2 + initialOffset.x;
      const centeredY = (window.innerHeight - height) / 2 + initialOffset.y;
      return clampToViewport(centeredX, centeredY);
    });
  }, [isOpen, isMinimized, initialOffset.x, initialOffset.y, clampToViewport]);

  useEffect(() => {
    if (!isOpen || isMinimized) return;

    const handleResize = () => {
      setPosition((prev) => (prev ? clampToViewport(prev.x, prev.y) : prev));
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isOpen, isMinimized, clampToViewport]);

  if (!isOpen || (isMinimized && !keepMounted)) return null;

  const handleTitlePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    onFocus?.();

    const rect = windowRef.current?.getBoundingClientRect();
    const originX = position?.x ?? rect?.left ?? VIEWPORT_MARGIN;
    const originY = position?.y ?? rect?.top ?? VIEWPORT_MARGIN;

    dragRef.current = {
      pointerId: e.pointerId,
      startPointerX: e.clientX,
      startPointerY: e.clientY,
      originX,
      originY,
    };
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleTitlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const deltaX = e.clientX - drag.startPointerX;
    const deltaY = e.clientY - drag.startPointerY;
    setPosition(clampToViewport(drag.originX + deltaX, drag.originY + deltaY));
  };

  const handleTitlePointerEnd = (e: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;
    setIsDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  return (
    <section
      ref={windowRef}
      onPointerDown={() => onFocus?.()}
      aria-label={title}
      className={`retro-window-frame fixed flex flex-col overflow-hidden ${className}`}
      style={{
        display: isMinimized ? 'none' : undefined,
        left: position ? `${position.x}px` : '50%',
        top: position ? `${position.y}px` : '50%',
        transform: position ? 'none' : 'translate(-50%, -50%)',
        zIndex,
        backgroundColor: 'var(--cafe-surface)',
        borderColor: 'var(--cafe-border)',
        boxShadow: isActive
          ? '4px 4px 0px var(--cafe-shadow-color)'
          : '2px 2px 0px var(--cafe-shadow-color)',
      }}
    >
      {/* Draggable Title Bar */}
      <header
        onPointerDown={handleTitlePointerDown}
        onPointerMove={handleTitlePointerMove}
        onPointerUp={handleTitlePointerEnd}
        onPointerCancel={handleTitlePointerEnd}
        className={`shrink-0 flex items-center justify-between gap-2 px-3 py-2 border-b-2 select-none touch-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        style={{
          backgroundColor: isActive
            ? 'var(--cafe-titlebar-active)'
            : 'var(--cafe-titlebar)',
          color: isActive
            ? 'var(--cafe-titlebar-active-text)'
            : 'var(--cafe-ink)',
          borderColor: 'var(--cafe-border)',
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          {icon && (
            <span
              className="shrink-0 flex items-center justify-center w-4 h-4"
              style={{
                color: isActive
                  ? 'var(--cafe-titlebar-active-text)'
                  : 'var(--cafe-ink)',
              }}
            >
              {icon}
            </span>
          )}
          <h2
            className="text-[11px] font-bold tracking-wide uppercase truncate"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            {title}
          </h2>
          {badge && (
            <span
              className="hidden sm:inline-block px-1.5 py-0.5 text-[8px] font-bold uppercase border leading-none"
              style={{
                fontFamily: 'var(--font-pixel)',
                backgroundColor: isActive
                  ? 'var(--cafe-terracotta)'
                  : 'var(--cafe-surface)',
                color: isActive ? '#FFFDF8' : 'var(--cafe-ink)',
                borderColor: 'var(--cafe-border)',
              }}
            >
              {badge}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {headerExtra}

          {canMinimize && onMinimize && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                playSound('click', { volume: 0.35 });
                onMinimize();
              }}
              aria-label={`Minimize ${title}`}
              title="Minimize"
              className="w-5 h-5 flex items-center justify-center border-2 cursor-pointer transition-transform active:translate-y-[1px]"
              style={{
                backgroundColor: 'var(--cafe-surface)',
                color: 'var(--cafe-ink)',
                borderColor: 'var(--cafe-border)',
                boxShadow: '1px 1px 0px var(--cafe-shadow-color)',
              }}
            >
              <PixelWindowMinimizeIcon size={9} />
            </button>
          )}

          {canClose && onClose && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                playSound('click', { volume: 0.35 });
                onClose();
              }}
              aria-label={`Close ${title}`}
              title="Close"
              className="w-5 h-5 flex items-center justify-center border-2 cursor-pointer transition-transform active:translate-y-[1px]"
              style={{
                backgroundColor: 'var(--cafe-terracotta)',
                color: '#FFFDF8',
                borderColor: 'var(--cafe-border)',
                boxShadow: '1px 1px 0px var(--cafe-shadow-color)',
              }}
            >
              <PixelWindowCloseIcon size={9} />
            </button>
          )}
        </div>
      </header>

      {/* Compact, Airy Window Body (~80% scale) */}
      <div
        className={`${
          footer ? 'max-h-[calc(100vh-146px)]' : 'max-h-[calc(100vh-88px)]'
        } overflow-y-auto pixel-scroll p-4 sm:p-5 ${bodyClassName}`}
      >
        {children}
      </div>

      {/* Optional Sticky Window Footer */}
      {footer && (
        <footer
          className="shrink-0 px-4 py-2.5 border-t border-[var(--cafe-divider)]"
          style={{ backgroundColor: 'var(--cafe-surface)' }}
        >
          {footer}
        </footer>
      )}
    </section>
  );
};
