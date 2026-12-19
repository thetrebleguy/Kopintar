import React, { useState } from 'react';
import { useSoundEffect } from '../../hooks';
import { PixelNotesIcon, RetroWindow } from '../../os';

interface QuickNotesWindowProps {
  isOpen: boolean;
  isMinimized: boolean;
  isActive: boolean;
  zIndex: number;
  onFocus: () => void;
  onMinimize: () => void;
  onClose: () => void;
  notes: string;
  onChangeNotes: (value: string) => void;
  attachmentName?: string | null;
}

const QUICK_TAGS = ['[Idea]', '[Question]', '[Review]'];

export const QuickNotesWindow: React.FC<QuickNotesWindowProps> = ({
  isOpen,
  isMinimized,
  isActive,
  zIndex,
  onFocus,
  onMinimize,
  onClose,
  notes,
  onChangeNotes,
  attachmentName,
}) => {
  const [copied, setCopied] = useState(false);
  const { play: playSound } = useSoundEffect();
  const wordCount = notes.trim() ? notes.trim().split(/\s+/).length : 0;

  const handleInsertTag = (tag: string) => {
    playSound('page', { volume: 0.35 });
    const prefix =
      notes.trim().length > 0 && !notes.endsWith('\n') ? '\n' : '';
    onChangeNotes(`${notes}${prefix}${tag} `);
  };

  const handleCopy = async () => {
    if (!notes.trim()) return;
    playSound('retro_button_normal', { volume: 0.35 });
    try {
      await navigator.clipboard.writeText(notes);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <RetroWindow
      title="Quick Notes"
      badge={`${wordCount}w`}
      icon={<PixelNotesIcon size={13} />}
      isOpen={isOpen}
      isMinimized={isMinimized}
      isActive={isActive}
      zIndex={zIndex}
      initialOffset={{ x: 200, y: 20 }}
      onFocus={onFocus}
      onMinimize={onMinimize}
      onClose={onClose}
      className="w-[90vw] max-w-[320px]"
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--cafe-divider)]">
          <div className="flex items-center gap-1">
            {QUICK_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => handleInsertTag(tag)}
                className="text-[11px] font-medium px-1.5 py-0.5 border border-[var(--cafe-border)] cursor-pointer"
                style={{ backgroundColor: 'var(--cafe-surface-muted)' }}
              >
                {tag}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2.5 text-[11px]">
            <button
              type="button"
              onClick={handleCopy}
              disabled={!notes.trim()}
              className="font-medium underline cursor-pointer disabled:opacity-40"
              style={{ color: 'var(--cafe-matcha)' }}
            >
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              onClick={() => {
                playSound('page', { volume: 0.35 });
                onChangeNotes('');
              }}
              disabled={!notes}
              className="font-medium underline cursor-pointer disabled:opacity-40"
              style={{ color: 'var(--cafe-rose)' }}
            >
              Clear
            </button>
          </div>
        </div>

        {attachmentName && (
          <p
            className="text-[11px] truncate"
            style={{ color: 'var(--cafe-ink-muted)' }}
          >
            PDF: <span className="font-semibold">{attachmentName}</span>
          </p>
        )}

        <textarea
          value={notes}
          onChange={(e) => onChangeNotes(e.target.value)}
          placeholder="Jot down quick thoughts or questions..."
          rows={6}
          className="w-full p-3 border-2 text-xs leading-relaxed resize-y focus:outline-none"
          style={{
            backgroundColor: 'var(--cafe-surface-muted)',
            borderColor: 'var(--cafe-border)',
            color: 'var(--cafe-ink)',
          }}
        />
      </div>
    </RetroWindow>
  );
};
