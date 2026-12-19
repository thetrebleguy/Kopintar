import React, { useState } from 'react';
import { useSoundEffect } from '../../hooks';
import {
  PixelCoffeeIcon,
  PixelMatchaIcon,
  PixelReceiptIcon,
  RetroWindow,
} from '../../os';
import { submitSessionFeedback } from '../../services/api';
import type {
  AudioStrategy,
  PreparedStudySession,
  QuizQuestion,
  StudyStep,
} from '../../types';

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
  quiz: QuizQuestion[];
  onFeedbackSaved?: (feedback: {
    reward: number;
    label: string;
    updatedUcb?: number;
    allUcbScores?: Record<AudioStrategy, number>;
  }) => void;
  onReturnToLobby: () => void;
  onStartAnotherSprint: () => void;
}

const FLOW_OPTIONS = [
  { id: 'struggled', label: 'Struggled', reward: 0.25 },
  { id: 'steady', label: 'Steady', reward: 0.65 },
  { id: 'flow', label: 'In the Flow', reward: 1.0 },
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
  quiz,
  onFeedbackSaved,
  onReturnToLobby,
  onStartAnotherSprint,
}) => {
  const [flowRating, setFlowRating] = useState<'struggled' | 'steady' | 'flow'>('steady');
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [takeaway, setTakeaway] = useState('');
  const [savingFeedback, setSavingFeedback] = useState(false);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const { play: playSound } = useSoundEffect();

  const completedSteps = steps.filter((s) => s.done).length;
  const { setupSnapshot, recommendation, source } = session;

  const answeredCount = Object.keys(selectedAnswers).length;
  const correctCount = quiz.reduce((acc, q, idx) => {
    return selectedAnswers[idx] === q.correct_index ? acc + 1 : acc;
  }, 0);

  const handleConfirmCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    playSound('confirm', { volume: 0.5 });
    const chosenFlow =
      FLOW_OPTIONS.find((opt) => opt.id === flowRating) ?? FLOW_OPTIONS[1];

    if (source !== 'backend') {
      setSavedMessage(
        `Receipt saved locally (${chosenFlow.label}, reward ${chosenFlow.reward}). Start backend for live LinUCB updates.`
      );
      onFeedbackSaved?.({
        reward: chosenFlow.reward,
        label: chosenFlow.label,
      });
      return;
    }

    setSavingFeedback(true);
    setSavedMessage(null);
    try {
      const res = await submitSessionFeedback({
        context_vector: recommendation.context_vector,
        arm_index: recommendation.arm_index,
        reward: chosenFlow.reward,
      });

      const deltaNote =
        typeof res.previous_ucb === 'number' &&
        typeof res.updated_ucb === 'number'
          ? ` (UCB ${res.previous_ucb.toFixed(4)} → ${res.updated_ucb.toFixed(4)})`
          : '';

      setSavedMessage(
        `LinUCB updated for Arm #${recommendation.arm_index}${deltaNote}`
      );
      onFeedbackSaved?.({
        reward: chosenFlow.reward,
        label: chosenFlow.label,
        updatedUcb: res.updated_ucb,
        allUcbScores: res.all_ucb_scores,
      });
    } catch {
      setSavedMessage(
        'Saved locally—could not reach /api/session/feedback right now.'
      );
    } finally {
      setSavingFeedback(false);
    }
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
      className="w-[92vw] max-w-[430px]"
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

        {/* Active Recall Quiz from RAG / Decompose */}
        {quiz.length > 0 && (
          <div className="space-y-3 pb-3 border-b border-[var(--cafe-divider)]">
            <div className="flex items-center justify-between gap-2">
              <span
                className="text-[10px] font-bold uppercase"
                style={{ fontFamily: 'var(--font-pixel)' }}
              >
                Active Recall Check ({quiz.length} Qs)
              </span>
              {answeredCount > 0 && (
                <span
                  className="text-sm font-bold tabular-nums"
                  style={{
                    fontFamily: 'var(--font-vt)',
                    color: 'var(--cafe-matcha)',
                  }}
                >
                  {correctCount}/{quiz.length} correct
                </span>
              )}
            </div>

            <div className="space-y-3">
              {quiz.map((item, qIdx) => {
                const chosen = selectedAnswers[qIdx];
                const hasAnswered = chosen !== undefined;

                return (
                  <div key={qIdx} className="space-y-1.5">
                    <p className="text-xs font-semibold leading-snug">
                      {qIdx + 1}. {item.question}
                    </p>
                    <div className="grid grid-cols-1 gap-1">
                      {item.options.map((opt, optIdx) => {
                        const isPicked = chosen === optIdx;
                        const isCorrect = optIdx === item.correct_index;

                        let bg = 'var(--cafe-surface)';
                        let textColor = 'var(--cafe-ink)';

                        if (hasAnswered) {
                          if (isCorrect) {
                            bg = 'var(--cafe-matcha-tint)';
                          } else if (isPicked) {
                            bg = 'var(--cafe-rose-tint)';
                            textColor = 'var(--cafe-rose)';
                          }
                        }

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() => {
                              playSound(
                                optIdx === item.correct_index
                                  ? 'quiz_correct'
                                  : 'quiz_incorrect',
                                { volume: 0.5 }
                              );
                              setSelectedAnswers((prev) => ({
                                ...prev,
                                [qIdx]: optIdx,
                              }));
                              setSavedMessage(null);
                            }}
                            className="text-left px-2.5 py-1.5 border text-[11px] leading-snug cursor-pointer transition-colors"
                            style={{
                              backgroundColor: bg,
                              color: textColor,
                              borderColor:
                                hasAnswered && (isCorrect || isPicked)
                                  ? 'var(--cafe-border)'
                                  : 'var(--cafe-divider)',
                            }}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>

                    {hasAnswered && item.explanation && (
                      <p
                        className="text-[11px] leading-snug pt-0.5"
                        style={{ color: 'var(--cafe-ink-muted)' }}
                      >
                        {chosen === item.correct_index ? '✓ ' : '• '}
                        {item.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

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
                    playSound('retro_button_normal', { volume: 0.35 });
                    setFlowRating(opt.id);
                    setSavedMessage(null);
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
              setSavedMessage(null);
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

        {savedMessage && (
          <p
            className="text-[11px] font-semibold"
            style={{ color: 'var(--cafe-matcha)' }}
          >
            {savedMessage}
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
              disabled={savingFeedback}
              className="retro-btn px-3 py-1.5 text-[10px] font-bold uppercase text-[#FFFDF8] cursor-pointer disabled:opacity-60"
              style={{
                fontFamily: 'var(--font-pixel)',
                backgroundColor: 'var(--cafe-matcha)',
              }}
            >
              {savingFeedback ? 'Saving...' : 'Save'}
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
