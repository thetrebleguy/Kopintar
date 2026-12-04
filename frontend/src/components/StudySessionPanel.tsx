import React, { useEffect, useState } from 'react';
import { Card } from './Card';
import { CoffeeSteamBadge } from './CafeDecor';
import { submitSessionFeedback } from '../services/api';
import type { AudioStrategy, PreparedStudySession } from '../types';

interface StudySessionPanelProps {
  session: PreparedStudySession;
  onEditSetup: () => void;
}

const AUDIO_STRATEGY_META: Record<
  AudioStrategy,
  {
    label: string;
    description: string;
    badgeClass: string;
  }
> = {
  deep_focus_ambient: {
    label: 'Deep Focus Ambient',
    description: 'Low-distraction ambient textures tuned for analytical work.',
    badgeClass: 'bg-[#EBF3F7] border-[#B8D4E3] text-[#3B6E8C]',
  },
  moderate_lofi: {
    label: 'Warm Cafe Lo-Fi',
    description: 'Gentle instrumental beats with soft, unhurried warmth.',
    badgeClass: 'bg-[#EDF5EF] border-[#B7D6C0] text-[#4A7C59]',
  },
  energetic_instrumental: {
    label: 'Bright Instrumental',
    description: 'Uplifting wordless rhythms to gently lift lower energy.',
    badgeClass: 'bg-[#FCF4E8] border-[#E8CFA8] text-[#B46528]',
  },
  silence_mode: {
    label: 'Quiet Window Silence',
    description: 'Zero-audio calm to lower cognitive load and ease tension.',
    badgeClass: 'bg-[#FDF0EF] border-[#EBC2BF] text-[#C85A53]',
  },
};

const FEEDBACK_OPTIONS = [
  { label: 'Struggled', reward: 0.25 },
  { label: 'Steady', reward: 0.65 },
  { label: 'In the Flow', reward: 1.0 },
];

function formatTimer(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function parseSpotifyTrackUrl(uri: string): { id: string; url: string } | null {
  const match = uri.match(/spotify:track:([A-Za-z0-9]+)/);
  if (!match) return null;
  return {
    id: match[1],
    url: `https://open.spotify.com/track/${match[1]}`,
  };
}

export const StudySessionPanel: React.FC<StudySessionPanelProps> = ({
  session,
  onEditSetup,
}) => {
  const { recommendation, setupSnapshot, source } = session;
  const totalSeconds = recommendation.recommended_minutes * 60;

  const [remainingSeconds, setRemainingSeconds] = useState(totalSeconds);
  const [isRunning, setIsRunning] = useState(false);
  const [feedbackState, setFeedbackState] = useState<
    'idle' | 'submitting' | 'sent' | 'error'
  >('idle');
  const [feedbackNote, setFeedbackNote] = useState<string | null>(null);

  useEffect(() => {
    if (!isRunning) return;

    const timerId = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [isRunning]);

  const handleToggleTimer = () => {
    if (remainingSeconds === 0) {
      setRemainingSeconds(totalSeconds);
      setIsRunning(true);
      return;
    }
    setIsRunning((prev) => !prev);
  };

  const progress =
    totalSeconds > 0 ? (totalSeconds - remainingSeconds) / totalSeconds : 0;
  const radius = 78;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const strategyMeta =
    AUDIO_STRATEGY_META[recommendation.audio_strategy] ??
    AUDIO_STRATEGY_META.moderate_lofi;

  const handleFeedback = async (reward: number) => {
    if (source !== 'backend') {
      setFeedbackState('sent');
      setFeedbackNote(
        'Saved in preview. Connect FastAPI on :8000 to update the LinUCB model.'
      );
      return;
    }

    setFeedbackState('submitting');
    setFeedbackNote(null);
    try {
      await submitSessionFeedback({
        context_vector: recommendation.context_vector,
        arm_index: recommendation.arm_index,
        reward,
      });
      setFeedbackState('sent');
      setFeedbackNote('Preferences updated for your next cafe session.');
    } catch {
      setFeedbackState('error');
      setFeedbackNote('Could not reach /api/session/feedback right now.');
    }
  };

  return (
    <Card
      compact
      stepBadge={
        source === 'backend'
          ? 'Your Corner Table · Live Recommendation'
          : 'Your Corner Table · Local Preview'
      }
      title={setupSnapshot.taskTitle}
      headerRight={
        <div className="flex items-center gap-2">
          <CoffeeSteamBadge
            active={setupSnapshot.drink.hasCaffeine}
            label={setupSnapshot.drink.name}
          />
          <button
            type="button"
            onClick={onEditSetup}
            className="px-3 py-1.5 rounded-xl border border-[#D6C7B2] bg-[#F9F5EB] hover:bg-[#EFE8D8] text-xs font-medium text-[#2C241E] transition-colors cursor-pointer"
          >
            ← Edit Setup
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {source === 'preview' && (
          <div className="px-3.5 py-2 rounded-xl bg-[#FCF4E8] border border-[#E8CFA8] text-xs text-[#B46528]">
            Local preview mode—start FastAPI on{' '}
            <span className="font-mono">localhost:8000</span> for live LinUCB
            soundscapes and Spotify picks.
          </div>
        )}

        {/* Balanced Single-Viewport Study Desk */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          {/* Left: Breathing Timer Ring & Controls */}
          <div className="md:col-span-5 flex flex-col items-center">
            <div className="relative w-44 h-44 flex items-center justify-center">
              <div
                className={`absolute inset-2 rounded-full border border-[#D97736]/30 bg-[#FCF4E8]/40 transition-opacity duration-500 ${
                  isRunning ? 'opacity-100 animate-cafe-breathe' : 'opacity-0'
                }`}
                aria-hidden="true"
              />

              <svg
                className="w-44 h-44 -rotate-90"
                viewBox="0 0 184 184"
                aria-hidden="true"
              >
                <circle
                  cx="92"
                  cy="92"
                  r={radius}
                  fill="#FFFDF8"
                  stroke="#EFE8D8"
                  strokeWidth="9"
                />
                <circle
                  cx="92"
                  cy="92"
                  r={radius}
                  fill="none"
                  stroke={isRunning ? '#D97736' : '#4A7C59'}
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="transition-[stroke-dashoffset,stroke] duration-500 ease-out"
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span
                  className={`text-[10px] font-semibold uppercase tracking-[0.14em] mb-0.5 ${
                    isRunning ? 'text-[#D97736]' : 'text-[#6B5B4E]'
                  }`}
                >
                  {remainingSeconds === 0
                    ? 'Complete'
                    : isRunning
                    ? 'Focusing'
                    : 'Ready'}
                </span>
                <span className="font-mono tabular-nums text-3xl font-semibold text-[#2C241E] tracking-tight">
                  {formatTimer(remainingSeconds)}
                </span>
                <span className="font-mono tabular-nums text-[11px] text-[#6B5B4E] mt-0.5">
                  {recommendation.recommended_minutes} min block
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 mt-4">
              <button
                type="button"
                onClick={handleToggleTimer}
                className="bg-[#4A7C59] hover:bg-[#3B6347] text-[#FFFDF8] text-sm font-medium rounded-xl px-5 py-2.5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
              >
                {remainingSeconds === 0
                  ? 'Start Again'
                  : isRunning
                  ? 'Pause'
                  : 'Begin Focus'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsRunning(false);
                  setRemainingSeconds(totalSeconds);
                }}
                className="px-3.5 py-2.5 rounded-xl border-[1.5px] border-[#D6C7B2] bg-[#F9F5EB] hover:bg-[#EFE8D8] text-[#2C241E] text-xs font-medium transition-colors cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>

          {/* Right: Soundscape, Hydration, Context Chips & Tracks */}
          <div className="md:col-span-7 space-y-3">
            {/* Soundscape */}
            <div className="rounded-2xl bg-[#F9F5EB]/75 border border-[#D6C7B2] p-3.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B5B4E]">
                  Soundscape
                </span>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${strategyMeta.badgeClass}`}
                >
                  {strategyMeta.label}
                </span>
              </div>
              <p className="text-xs text-[#6B5B4E] leading-relaxed">
                {strategyMeta.description}
              </p>
            </div>

            {/* Hydration & Context */}
            <div className="rounded-2xl bg-[#F9F5EB]/75 border border-[#D6C7B2] p-3.5 space-y-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B5B4E]">
                Barista Hydration Note
              </span>
              <p className="text-xs text-[#2C241E] leading-relaxed">
                {recommendation.hydration_tip}
              </p>
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px] text-[#6B5B4E]">
                <span className="px-2 py-0.5 rounded-full bg-[#FFFDF8] border border-[#D6C7B2] font-mono tabular-nums">
                  Energy {Math.round(setupSnapshot.energyLevel * 100)}%
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#FFFDF8] border border-[#D6C7B2] font-mono tabular-nums">
                  Stress {Math.round(setupSnapshot.stressLevel * 100)}%
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#FFFDF8] border border-[#D6C7B2] capitalize">
                  {setupSnapshot.taskCategory}
                </span>
                {setupSnapshot.assignmentFileName && (
                  <span className="px-2 py-0.5 rounded-full bg-[#EDF5EF] border border-[#B7D6C0] text-[#4A7C59] truncate max-w-[180px]">
                    PDF: {setupSnapshot.assignmentFileName}
                  </span>
                )}
              </div>
            </div>

            {/* Spotify Tracks */}
            {recommendation.spotify_tracks.length > 0 && (
              <div className="rounded-2xl bg-[#EDF5EF]/60 border border-[#B7D6C0] p-3 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold text-[#4A7C59] mr-1">
                  Spotify:
                </span>
                {recommendation.spotify_tracks.map((uri, index) => {
                  const parsed = parseSpotifyTrackUrl(uri);
                  if (!parsed) return null;
                  return (
                    <a
                      key={uri}
                      href={parsed.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FFFDF8] border border-[#B7D6C0] text-[11px] font-medium text-[#2C241E] hover:border-[#4A7C59] hover:text-[#4A7C59] transition-colors"
                    >
                      <span className="font-mono text-[#4A7C59]">
                        0{index + 1}
                      </span>
                      <span>Track</span>
                    </a>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Post-Session Reflection Bar */}
        <div className="pt-3 border-t border-[#EFE8D8] flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#2C241E]">
              How did this focus pairing feel?
            </p>
            {feedbackNote && (
              <p
                className={`text-[11px] mt-0.5 font-medium ${
                  feedbackState === 'error' ? 'text-[#C85A53]' : 'text-[#4A7C59]'
                }`}
              >
                {feedbackNote}
              </p>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            {FEEDBACK_OPTIONS.map((option) => (
              <button
                key={option.label}
                type="button"
                disabled={feedbackState === 'submitting'}
                onClick={() => handleFeedback(option.reward)}
                className="px-3 py-1.5 rounded-xl text-xs font-medium bg-[#F9F5EB] border border-[#D6C7B2] text-[#2C241E] hover:bg-[#EDF5EF] hover:border-[#B7D6C0] hover:text-[#4A7C59] transition-colors disabled:opacity-50 cursor-pointer"
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
};
