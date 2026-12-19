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

// cup: how full the pixel coffee cup is (0 = empty, 1 = half, 2 = full)
const FLOW_OPTIONS = [
  { id: 'struggled', label: 'Struggled', reward: 0.25, cup: 0 },
  { id: 'steady', label: 'Steady', reward: 0.65, cup: 1 },
  { id: 'flow', label: 'In the Flow', reward: 1.0, cup: 2 },
] as const;

type FlowId = (typeof FLOW_OPTIONS)[number]['id'];

function formatMinutesSpent(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  return `${Math.round(seconds / 60)} min`;
}

/** 12x12 pixel coffee cup that fills up with the flow rating. */
const PixelCup: React.FC<{ level: 0 | 1 | 2; size?: number }> = ({
  level,
  size = 30,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 12 12"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className="shrink-0"
  >
    {level > 0 && (
      <rect
        x="2"
        y={level === 2 ? 4 : 6}
        width="6"
        height={level === 2 ? 5 : 3}
        style={{ fill: 'var(--cafe-terracotta)' }}
      />
    )}
    <g fill="currentColor">
      <rect x="1" y="3" width="8" height="1" />
      <rect x="1" y="3" width="1" height="7" />
      <rect x="8" y="3" width="1" height="7" />
      <rect x="1" y="9" width="8" height="1" />
      <rect x="9" y="4" width="2" height="1" />
      <rect x="10" y="5" width="1" height="3" />
      <rect x="9" y="8" width="2" height="1" />
      <rect x="0" y="10" width="10" height="1" />
    </g>
    {level === 2 && (
      <g fill="currentColor" opacity="0.55">
        <rect x="3" y="1" width="1" height="1" />
        <rect x="5" y="0" width="1" height="2" />
      </g>
    )}
  </svg>
);

const SectionLabel: React.FC<{
  children: React.ReactNode;
  htmlFor?: string;
}> = ({ children, htmlFor }) => {
  const style = { fontFamily: 'var(--font-pixel)' };
  const className = 'block text-[10px] font-bold uppercase';
  return htmlFor ? (
    <label htmlFor={htmlFor} className={className} style={style}>
      {children}
    </label>
  ) : (
    <span className={className} style={style}>
      {children}
    </span>
  );
};

/** One line of the receipt: label ........ value */
const ReceiptRow: React.FC<{ label: string; value: string }> = ({
  label,
  value,
}) => (
  <div className="flex items-end gap-2 text-[11px]">
    <span style={{ color: 'var(--cafe-ink-muted)' }}>{label}</span>
    <span
      aria-hidden="true"
      className="flex-1 mb-1 border-b border-dotted"
      style={{ borderColor: 'var(--cafe-ink-muted)', opacity: 0.45 }}
    />
    <span
      className="text-base leading-none tabular-nums truncate max-w-[55%]"
      style={{ fontFamily: 'var(--font-vt)' }}
    >
      {value}
    </span>
  </div>
);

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
  const [flowRating, setFlowRating] = useState<FlowId>('steady');
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<number, number>
  >({});
  const [activeQ, setActiveQ] = useState(0);
  const [skippedQuiz, setSkippedQuiz] = useState(false);
  const [takeaway, setTakeaway] = useState('');
  const [savingFeedback, setSavingFeedback] = useState(false);
  const [saved, setSaved] = useState(false);
  const [status, setStatus] = useState<{ text: string; ok: boolean } | null>(
    null
  );
  const { play: playSound } = useSoundEffect();

  const completedSteps = steps.filter((s) => s.done).length;
  const { setupSnapshot, recommendation, source } = session;

  const answeredCount = Object.keys(selectedAnswers).length;
  const correctCount = quiz.reduce((acc, q, idx) => {
    return selectedAnswers[idx] === q.correct_index ? acc + 1 : acc;
  }, 0);
  const quizDone = quiz.length === 0 || answeredCount >= quiz.length || skippedQuiz;
  const safeIdx = Math.max(0, Math.min(activeQ, quiz.length - 1));
  const currentQ = quiz[safeIdx];
  const currentPick = selectedAnswers[safeIdx];
  const currentAnswered = currentPick !== undefined;

  const handleConfirmCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quizDone || saved || savingFeedback) return;
    playSound('confirm', { volume: 0.5 });
    const chosenFlow =
      FLOW_OPTIONS.find((opt) => opt.id === flowRating) ?? FLOW_OPTIONS[1];

    if (source !== 'backend') {
      setStatus({
        text: `Receipt saved locally (${chosenFlow.label}). Start the backend to let the AI learn from it.`,
        ok: true,
      });
      setSaved(true);
      onFeedbackSaved?.({
        reward: chosenFlow.reward,
        label: chosenFlow.label,
      });
      return;
    }

    setSavingFeedback(true);
    setStatus(null);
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

      setStatus({
        text: `LinUCB updated for Arm #${recommendation.arm_index}${deltaNote}`,
        ok: true,
      });
      setSaved(true);
      onFeedbackSaved?.({
        reward: chosenFlow.reward,
        label: chosenFlow.label,
        updatedUcb: res.updated_ucb,
        allUcbScores: res.all_ucb_scores,
      });
    } catch {
      setStatus({
        text: "Couldn't reach the server, so this wasn't saved. Try Save again in a moment.",
        ok: false,
      });
    } finally {
      setSavingFeedback(false);
    }
  };

  const footer = (
    <div className="flex flex-wrap items-center justify-between gap-2">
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
          form="checkout-form"
          disabled={savingFeedback || saved || !quizDone}
          className="retro-btn px-3 py-1.5 text-[10px] font-bold uppercase text-[#FFFDF8] cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
          style={{
            fontFamily: 'var(--font-pixel)',
            backgroundColor: 'var(--cafe-matcha)',
          }}
        >
          {savingFeedback ? 'Saving...' : saved ? 'Saved ✓' : 'Save'}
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
  );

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
      footer={footer}
      className="w-[92vw] max-w-[410px]"
    >
      <form
        id="checkout-form"
        onSubmit={handleConfirmCheckout}
        className="space-y-4"
      >
        {/* ---------- Receipt slip ---------- */}
        <div
          className="p-3 space-y-2.5 border border-dashed"
          style={{
            backgroundColor: 'var(--cafe-surface-muted)',
            borderColor: 'var(--cafe-ink-muted)',
          }}
        >
          <div className="flex items-start justify-between gap-2">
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
            </div>
            {setupSnapshot.drink.hasCaffeine ? (
              <PixelCoffeeIcon size={22} className="shrink-0" />
            ) : (
              <PixelMatchaIcon size={22} className="shrink-0" />
            )}
          </div>

          <div className="space-y-1">
            <ReceiptRow
              label="Focus time"
              value={formatMinutesSpent(focusedSeconds)}
            />
            <ReceiptRow
              label="Steps done"
              value={`${completedSteps}/${steps.length}`}
            />
            <ReceiptRow label="Your order" value={setupSnapshot.drink.name} />
          </div>
        </div>

        {/* ---------- Active recall quiz (one question at a time) ---------- */}
        {quiz.length > 0 && currentQ && (
          <section className="space-y-2.5" aria-label="Active recall check">
            <div className="flex items-center justify-between gap-2">
              <SectionLabel>Recall check</SectionLabel>
              <div className="flex items-center gap-2">
                {answeredCount > 0 && (
                  <span
                    className="text-base leading-none tabular-nums"
                    style={{
                      fontFamily: 'var(--font-vt)',
                      color: 'var(--cafe-matcha)',
                    }}
                  >
                    {correctCount}/{quiz.length} correct
                  </span>
                )}
                {!quizDone && (
                  <button
                    type="button"
                    onClick={() => setSkippedQuiz(true)}
                    className="text-[10px] underline cursor-pointer"
                    style={{ color: 'var(--cafe-ink-muted)' }}
                  >
                    Skip quiz
                  </button>
                )}
              </div>
            </div>

            {/* Question pills: show progress and let people jump around */}
            <div className="flex items-center gap-1.5">
              {quiz.map((q, idx) => {
                const picked = selectedAnswers[idx];
                const answered = picked !== undefined;
                const isRight = answered && picked === q.correct_index;
                const isCurrent = idx === safeIdx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      playSound('retro_button_normal', { volume: 0.3 });
                      setActiveQ(idx);
                    }}
                    aria-label={`Question ${idx + 1}${
                      answered ? (isRight ? ', correct' : ', incorrect') : ''
                    }`}
                    aria-current={isCurrent ? 'step' : undefined}
                    className="w-7 h-7 border-2 text-[11px] font-bold cursor-pointer"
                    style={{
                      fontFamily: 'var(--font-pixel)',
                      backgroundColor: !answered
                        ? 'var(--cafe-surface)'
                        : isRight
                          ? 'var(--cafe-matcha-tint)'
                          : 'var(--cafe-rose-tint)',
                      color: !answered
                        ? 'var(--cafe-ink)'
                        : isRight
                          ? 'var(--cafe-matcha)'
                          : 'var(--cafe-rose)',
                      borderColor: isCurrent
                        ? 'var(--cafe-border)'
                        : 'var(--cafe-divider)',
                      boxShadow: isCurrent
                        ? '2px 2px 0px var(--cafe-shadow-color)'
                        : 'none',
                    }}
                  >
                    {answered ? (isRight ? '✓' : '✗') : idx + 1}
                  </button>
                );
              })}
            </div>

            <p className="text-xs font-semibold leading-snug">
              {safeIdx + 1}. {currentQ.question}
            </p>

            <div className="grid grid-cols-1 gap-1.5">
              {currentQ.options.map((opt, optIdx) => {
                const isPicked = currentPick === optIdx;
                const isCorrect = optIdx === currentQ.correct_index;
                const showCorrect = currentAnswered && isCorrect;
                const showWrong = currentAnswered && isPicked && !isCorrect;

                return (
                  <button
                    key={optIdx}
                    type="button"
                    aria-disabled={currentAnswered}
                    onClick={() => {
                      if (currentAnswered) return;
                      playSound(isCorrect ? 'quiz_correct' : 'quiz_incorrect', {
                        volume: 0.5,
                      });
                      setSelectedAnswers((prev) => ({
                        ...prev,
                        [safeIdx]: optIdx,
                      }));
                    }}
                    className={`flex items-start gap-2 text-left px-2 py-1.5 border-2 text-[11px] leading-snug ${
                      currentAnswered
                        ? 'cursor-default'
                        : 'cursor-pointer hover:bg-[var(--cafe-surface-muted)]'
                    }`}
                    style={{
                      backgroundColor: showCorrect
                        ? 'var(--cafe-matcha-tint)'
                        : showWrong
                          ? 'var(--cafe-rose-tint)'
                          : 'var(--cafe-surface)',
                      color: showWrong
                        ? 'var(--cafe-rose)'
                        : 'var(--cafe-ink)',
                      borderColor:
                        showCorrect || showWrong
                          ? 'var(--cafe-border)'
                          : 'var(--cafe-divider)',
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="shrink-0 w-4 text-[9px] leading-[14px] text-center border"
                      style={{
                        fontFamily: 'var(--font-pixel)',
                        borderColor: 'var(--cafe-divider)',
                        backgroundColor: 'var(--cafe-surface-muted)',
                        color: 'var(--cafe-ink-muted)',
                      }}
                    >
                      {String.fromCharCode(65 + optIdx)}
                    </span>
                    <span className="flex-1">{opt}</span>
                    {showCorrect && (
                      <span aria-label="Correct answer" className="shrink-0">
                        ✓
                      </span>
                    )}
                    {showWrong && (
                      <span aria-label="Your answer" className="shrink-0">
                        ✗
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {currentAnswered && (
              <div className="flex items-start justify-between gap-2">
                {currentQ.explanation ? (
                  <p
                    className="text-[11px] leading-snug"
                    style={{ color: 'var(--cafe-ink-muted)' }}
                  >
                    {currentQ.explanation}
                  </p>
                ) : (
                  <span />
                )}
                {safeIdx < quiz.length - 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      playSound('retro_button_normal', { volume: 0.3 });
                      setActiveQ(safeIdx + 1);
                    }}
                    className="retro-btn shrink-0 px-2 py-1 text-[9px] font-bold uppercase cursor-pointer"
                    style={{
                      fontFamily: 'var(--font-pixel)',
                      backgroundColor: 'var(--cafe-surface)',
                      color: 'var(--cafe-ink)',
                    }}
                  >
                    Next →
                  </button>
                )}
              </div>
            )}
          </section>
        )}

                <hr className="border-0 border-t" style={{ borderColor: 'var(--cafe-divider)' }} />

        {!quizDone && (
          <p className="text-[11px]" style={{ color: 'var(--cafe-ink-muted)' }}>
            Finish the recall check to unlock this, or skip the quiz.
          </p>
        )}

        <fieldset
          disabled={!quizDone}
          className={`space-y-4 min-w-0 border-0 p-0 m-0 ${
            quizDone ? '' : 'opacity-50'
          }`}
        >
          {/* Flow rating: pixel coffee cups */}
          <div className="space-y-2">
            <SectionLabel>How did this session feel?</SectionLabel>
            <div className="grid grid-cols-3 gap-2" role="group" aria-label="Session feeling">
              {FLOW_OPTIONS.map((opt) => {
                const selected = flowRating === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      playSound('retro_button_normal', { volume: 0.35 });
                      setFlowRating(opt.id);
                      setSaved(false);
                      setStatus(null);
                    }}
                    className="retro-btn flex flex-col items-center gap-1 px-1 py-2 cursor-pointer"
                    style={{
                      backgroundColor: selected
                        ? 'var(--cafe-matcha-tint)'
                        : 'var(--cafe-surface)',
                      color: 'var(--cafe-ink)',
                      // selected = pressed in, like a Win95 toggle button
                      transform: selected ? 'translate(2px, 2px)' : undefined,
                      boxShadow: selected ? 'none' : undefined,
                    }}
                  >
                    <PixelCup level={opt.cup} />
                    <span
                      className={`text-[11px] leading-none ${
                        selected ? 'font-bold' : 'font-medium'
                      }`}
                      style={{
                        color: selected
                          ? 'var(--cafe-matcha)'
                          : 'var(--cafe-ink)',
                      }}
                    >
                      {opt.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Takeaway */}
          <div className="space-y-1.5">
            <SectionLabel htmlFor="checkout-takeaway">
              One key takeaway
            </SectionLabel>
            <input
              id="checkout-takeaway"
              type="text"
              value={takeaway}
              onChange={(e) => setTakeaway(e.target.value)}
              placeholder="What clicked, or what's next?"
              className="w-full px-3 py-2 border-2 text-xs focus:outline-none border-[color:var(--cafe-border)] focus:border-[color:var(--cafe-matcha)] focus:shadow-[2px_2px_0px_var(--cafe-matcha)] placeholder:text-[color:var(--cafe-ink-muted)]"
              style={{
                backgroundColor: 'var(--cafe-surface-muted)',
                color: 'var(--cafe-ink)',
              }}
            />
          </div>
        </fieldset>

        {status && (
          <p
            role="status"
            className="text-[11px] font-semibold leading-snug"
            style={{
              color: status.ok ? 'var(--cafe-matcha)' : 'var(--cafe-rose)',
            }}
          >
            {status.text}
          </p>
        )}
      </form>
    </RetroWindow>
  );
};