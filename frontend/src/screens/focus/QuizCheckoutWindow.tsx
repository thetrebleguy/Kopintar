import React, { useState } from 'react';
import {
  PixelCoffeeIcon,
  PixelMatchaIcon,
  PixelReceiptIcon,
  RetroWindow,
} from '../../os';
import type { PreparedStudySession, StudyStep } from '../../types';

interface QuizCheckoutWindowProps {
  isOpen: boolean;
  isMinimized: boolean;
  isActive: boolean;
  zIndex: number;
  onFocus: () => void;
  onMinimize: () => void;
  onClose: () => void;
  session: PreparedStudySession;
  focusedSeconds: number;
  steps: StudyStep[];
  onReturnToLobby: () => void;
  onStartAnotherSprint: () => void;
}

const FLOW_OPTIONS = [
  { id: 'struggled', label: 'Struggled' },
  { id: 'steady', label: 'Steady' },
  { id: 'flow', label: 'In the Flow' },
] as const;

const RECALL_OPTIONS = [
  { id: 'foggy', label: 'Still Foggy' },
  { id: 'clear', label: 'Mostly Clear' },
  { id: 'teach', label: 'Ready to Teach' },
] as const;

function formatMinutesSpent(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  return `${Math.round(seconds / 60)} min`;
}

export const QuizCheckoutWindow: React.FC<QuizCheckoutWindowProps> = ({
  isOpen,
  isMinimized,
  isActive,
  zIndex,
  onFocus,
  onMinimize,
  onClose,
  session,
  focusedSeconds,
  steps,
  onReturnToLobby,
  onStartAnotherSprint,
}) => {
  const [flowRating, setFlowRating] = useState<'struggled' | 'steady' | 'flow'>('steady');
  const [recallLevel, setRecallLevel] = useState<'foggy' | 'clear' | 'teach'>('clear');
  const [takeaway, setTakeaway] = useState('');
  const [savedReceipt, setSavedReceipt] = useState(false);

  const completedSteps = steps.filter((s) => s.done).length;
  const { setupSnapshot } = session;

  const handleConfirmCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedReceipt(true);
  };

  return (
    <RetroWindow
      title="Session Checkout"
      icon={<PixelReceiptIcon size={13} />}
      isOpen={isOpen}
      isMinimized={isMinimized}
      isActive={isActive}
      zIndex={zIndex}
      onFocus={onFocus}
      onMinimize={onMinimize}
      onClose={onClose}
      className="w-[90vw] max-w-[400px]"
    >
      <form onSubmit={handleConfirmCheckout} className="space-y-4">
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-dashed border-[var(--cafe-border)]">
          <div className="min-w-0">
            <p
              className="text-[9px] font-bold uppercase"
              style={{
                fontFamily: 'var(--font-pixel)',
                color: 'var(--cafe-matcha)',
              }}
            >
              Cafe Receipt · Complete
            </p>
            <h3 className="text-sm font-bold truncate mt-0.5">
              {setupSnapshot.taskTitle}
            </h3>
            <p
              className="text-[11px] mt-0.5"
              style={{ color: 'var(--cafe-ink-muted)' }}
            >
              {formatMinutesSpent(focusedSeconds)} · {completedSteps}/
              {steps.length} steps · {setupSnapshot.drink.name}
            </p>
          </div>
          {setupSnapshot.drink.hasCaffeine ? (
            <PixelCoffeeIcon size={20} className="shrink-0" />
          ) : (
            <PixelMatchaIcon size={20} className="shrink-0" />
          )}
        </div>

        <div className="space-y-1.5">
          <span
            className="block text-[10px] font-bold uppercase"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            How did this session feel?
          </span>
          <div className="flex flex-wrap gap-1.5">
            {FLOW_OPTIONS.map((opt) => {
              const selected = flowRating === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setFlowRating(opt.id);
                    setSavedReceipt(false);
                  }}
                  className="px-2.5 py-1 border-2 text-[11px] font-medium cursor-pointer"
                  style={{
                    backgroundColor: selected
                      ? 'var(--cafe-matcha)'
                      : 'var(--cafe-surface)',
                    color: selected ? '#FFFDF8' : 'var(--cafe-ink)',
                    borderColor: 'var(--cafe-border)',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5 pb-3 border-b border-[var(--cafe-divider)]">
          <span
            className="block text-[10px] font-bold uppercase"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            Topic Recall Check
          </span>
          <div className="flex flex-wrap gap-1.5">
            {RECALL_OPTIONS.map((opt) => {
              const selected = recallLevel === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setRecallLevel(opt.id);
                    setSavedReceipt(false);
                  }}
                  className="px-2.5 py-1 border-2 text-[11px] font-medium cursor-pointer"
                  style={{
                    backgroundColor: selected
                      ? 'var(--cafe-terracotta)'
                      : 'var(--cafe-surface)',
                    color: selected ? '#FFFDF8' : 'var(--cafe-ink)',
                    borderColor: 'var(--cafe-border)',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="checkout-takeaway"
            className="block text-[10px] font-bold uppercase"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            One Key Takeaway
          </label>
          <input
            id="checkout-takeaway"
            type="text"
            value={takeaway}
            onChange={(e) => {
              setTakeaway(e.target.value);
              setSavedReceipt(false);
            }}
            placeholder="What clicked, or what's next?"
            className="w-full px-3 py-1.5 border-2 text-xs focus:outline-none"
            style={{
              backgroundColor: 'var(--cafe-surface-muted)',
              borderColor: 'var(--cafe-border)',
              color: 'var(--cafe-ink)',
            }}
          />
        </div>

        {savedReceipt && (
          <p
            className="text-[11px] font-semibold"
            style={{ color: 'var(--cafe-matcha)' }}
          >
            Receipt stamped! Enjoy your break.
          </p>
        )}

        <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onReturnToLobby}
            className="retro-btn px-3 py-1.5 text-[10px] font-bold uppercase cursor-pointer"
            style={{
              fontFamily: 'var(--font-pixel)',
              backgroundColor: 'var(--cafe-surface)',
              color: 'var(--cafe-ink)',
            }}
          >
            ← Lobby
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="submit"
              className="retro-btn px-3 py-1.5 text-[10px] font-bold uppercase text-[#FFFDF8] cursor-pointer"
              style={{
                fontFamily: 'var(--font-pixel)',
                backgroundColor: 'var(--cafe-matcha)',
              }}
            >
              Save
            </button>
            <button
              type="button"
              onClick={onStartAnotherSprint}
              className="retro-btn px-3 py-1.5 text-[10px] font-bold uppercase text-[#FFFDF8] cursor-pointer"
              style={{
                fontFamily: 'var(--font-pixel)',
                backgroundColor: 'var(--cafe-terracotta)',
              }}
            >
              New Sprint →
            </button>
          </div>
        </div>
      </form>
    </RetroWindow>
  );
};
