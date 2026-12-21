import React, { useRef, useState } from 'react';
import { useSoundEffect } from '../../hooks';
import {
  PixelCheckIcon,
  PixelClipboardIcon,
  PixelCoffeeIcon,
  PixelFileIcon,
  PixelFlagIcon,
  PixelMatchaIcon,
  RetroWindow,
} from '../../os';
import { DRINK_MENU } from '../../data/drinks';
import {
  buildLocalDecomposePreview,
  buildLocalSessionPreview,
  requestSessionDecompose,
  requestSessionRecommendation,
} from '../../services/api';
import type {
  AudioStrategy,
  PreparedStudySession,
  QuizQuestion,
  StudySetupState,
  StudyStep,
  TaskCategory,
  UploadedAssignmentFile,
} from '../../types';

interface CheckInWindowProps {
  isOpen: boolean;
  isMinimized: boolean;
  isActive: boolean;
  zIndex: number;
  onFocus: () => void;
  onMinimize: () => void;
  onClose: () => void;
  setup: StudySetupState;
  onChangeSetup: (updater: (prev: StudySetupState) => StudySetupState) => void;
  quickIntention: string;
  onChangeQuickIntention: (value: string) => void;
  onBrewPlan?: (session: PreparedStudySession) => void;
  onEnterFocus: (
    session: PreparedStudySession,
    steps: StudyStep[],
    minutesOverride: number,
    quiz: QuizQuestion[]
  ) => void;
}

const TASK_CATEGORIES: { id: TaskCategory; label: string }[] = [
  { id: 'analytical', label: 'Analytical' },
  { id: 'reading', label: 'Reading' },
  { id: 'creative', label: 'Creative' },
  { id: 'administrative', label: 'Organizing' },
];

const AUDIO_STRATEGY_LABELS: Record<AudioStrategy, string> = {
  deep_focus_ambient: 'Deep Focus Ambient',
  moderate_lofi: 'Warm Cafe Lo-Fi',
  energetic_instrumental: 'Bright Instrumental',
  silence_mode: 'Quiet Corner Silence',
};

const MAX_PDF_BYTES = 25 * 1024 * 1024;
const MIN_SESSION_MINUTES = 5;
const MAX_SESSION_MINUTES = 120;

function clampSessionMinutes(value: number): number {
  return Math.max(MIN_SESSION_MINUTES, Math.min(MAX_SESSION_MINUTES, Math.round(value)));
}

function rescaleStepMinutes(steps: StudyStep[], targetTotal: number): StudyStep[] {
  if (steps.length === 0) return steps;
  const safeTotal = Math.max(steps.length, Math.round(targetTotal));
  const weights = steps.map((s) => Math.max(1, s.durationMinutes ?? 5));
  const weightSum = weights.reduce((acc, w) => acc + w, 0);

  const scaled = weights.map((w) =>
    Math.max(1, Math.round((w * safeTotal) / Math.max(1, weightSum)))
  );
  let diff = safeTotal - scaled.reduce((acc, d) => acc + d, 0);
  let idx = 0;
  let guard = 0;
  while (diff !== 0 && guard < 200) {
    const pos = idx % scaled.length;
    if (diff > 0) {
      scaled[pos] += 1;
      diff -= 1;
    } else if (scaled[pos] > 1) {
      scaled[pos] -= 1;
      diff += 1;
    }
    idx += 1;
    guard += 1;
  }

  return steps.map((step, i) => ({ ...step, durationMinutes: scaled[i] }));
}

function cleanFileNameToTitle(fileName: string): string {
  return fileName
    .replace(/\.pdf$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

function generateSmartSteps(
  taskTitle: string,
  category: TaskCategory,
  pdfName: string | null
): StudyStep[] {
  const shortTitle =
    taskTitle.length > 28 ? `${taskTitle.slice(0, 28).trim()}...` : taskTitle;

  if (pdfName) {
    const cleanPdf = cleanFileNameToTitle(pdfName);
    const shortPdf =
      cleanPdf.length > 24 ? `${cleanPdf.slice(0, 24).trim()}...` : cleanPdf;
    return [
      {
        id: 'step-1',
        label: `Skim headings & scope in "${shortPdf}"`,
        done: false,
      },
      {
        id: 'step-2',
        label:
          category === 'analytical'
            ? 'Attempt core exercises before checking notes'
            : 'Highlight key concepts & open questions',
        done: false,
      },
      {
        id: 'step-3',
        label: 'Write 2-line recall summary in Notes',
        done: false,
      },
      {
        id: 'step-4',
        label: 'Mark next checkpoint before checkout',
        done: false,
      },
    ];
  }

  const middleStepByCategory: Record<TaskCategory, string[]> = {
    analytical: [
      'Break problem into smaller test cases',
      'Solve core set without peeking at solutions',
    ],
    reading: [
      'Read actively and jot margin questions',
      'Connect main ideas to prior lecture notes',
    ],
    creative: [
      'Sketch rough outline or wireframe first',
      'Draft full section without self-editing',
    ],
    administrative: [
      'Tackle top-priority item first (10m)',
      'Clear remaining checklist in batches',
    ],
  };

  return [
    { id: 'step-1', label: `Set clear finish line for "${shortTitle}"`, done: false },
    { id: 'step-2', label: middleStepByCategory[category][0], done: false },
    { id: 'step-3', label: middleStepByCategory[category][1], done: false },
    { id: 'step-4', label: 'Summarize 1 takeaway before checkout', done: false },
  ];
}

export const CheckInWindow: React.FC<CheckInWindowProps> = ({
  isOpen,
  isMinimized,
  isActive,
  zIndex,
  onFocus,
  onMinimize,
  onClose,
  setup,
  onChangeSetup,
  quickIntention,
  onChangeQuickIntention,
  onBrewPlan,
  onEnterFocus,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [stepView, setStepView] = useState<'checkin' | 'recipe'>('checkin');
  const [isBrewing, setIsBrewing] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [draftSession, setDraftSession] = useState<PreparedStudySession | null>(
    null
  );
  const [plannedMinutes, setPlannedMinutes] = useState<number>(25);
  const [durationDraft, setDurationDraft] = useState<string>('25');
  const [showStepMinutes, setShowStepMinutes] = useState<boolean>(false);
  const [recipeSteps, setRecipeSteps] = useState<StudyStep[]>([]);
  const [draftQuiz, setDraftQuiz] = useState<QuizQuestion[]>([]);
  const [decomposeSource, setDecomposeSource] = useState<'groq' | 'fallback'>(
    'fallback'
  );
  const [newStepText, setNewStepText] = useState('');
  const { play: playSound } = useSoundEffect();

  const selectedDrink =
    DRINK_MENU.find((d) => d.id === setup.drinkId) ?? DRINK_MENU[0];

  const handleSelectedFile = (file: File | undefined) => {
    if (!file) return;
    setFileError(null);

    const isPdf =
      file.type === 'application/pdf' ||
      file.name.toLowerCase().endsWith('.pdf');

    if (!isPdf) {
      setFileError('Please select a .pdf file.');
      return;
    }

    if (file.size > MAX_PDF_BYTES) {
      setFileError('PDF must be under 25 MB.');
      return;
    }

    const uploaded: UploadedAssignmentFile = {
      file,
      name: file.name,
      sizeBytes: file.size,
      lastModified: file.lastModified,
    };

    onChangeSetup((prev) => ({
      ...prev,
      assignmentFile: uploaded,
      taskTitle: prev.taskTitle.trim()
        ? prev.taskTitle
        : cleanFileNameToTitle(file.name),
    }));
    playSound('page', { volume: 0.4 });
  };

  const handleBrewSessionPlan = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const resolvedTitle =
      setup.taskTitle.trim() ||
      (setup.assignmentFile
        ? cleanFileNameToTitle(setup.assignmentFile.name)
        : '');

    if (!resolvedTitle) {
      setFormError('Enter a task title or attach a PDF to brew your plan.');
      return;
    }

    const recommendPayload = {
      task_title: resolvedTitle,
      task_category: setup.taskCategory,
      energy_level: setup.energyLevel,
      stress_level: setup.stressLevel,
      has_caffeine: selectedDrink.hasCaffeine,
      caffeine_mg: selectedDrink.caffeineMg,
    };

    setIsBrewing(true);
    playSound('brew', { volume: 0.55 });
    try {
      let recommendation;
      let source: 'backend' | 'preview' = 'backend';

      try {
        recommendation = await requestSessionRecommendation(recommendPayload);
      } catch {
        recommendation = buildLocalSessionPreview(recommendPayload);
        source = 'preview';
      }

      let decomposed;
      try {
        decomposed = await requestSessionDecompose({
          recommendedMinutes: recommendation.recommended_minutes,
          taskTitle: resolvedTitle,
          taskCategory: setup.taskCategory,
          rawText: quickIntention,
          file: setup.assignmentFile?.file ?? null,
        });
      } catch {
        decomposed = buildLocalDecomposePreview(
          recommendation.recommended_minutes,
          resolvedTitle
        );
      }

      const session: PreparedStudySession = {
        recommendation,
        source,
        setupSnapshot: {
          taskTitle: resolvedTitle,
          taskCategory: setup.taskCategory,
          assignmentFileName: setup.assignmentFile?.name ?? null,
          energyLevel: setup.energyLevel,
          stressLevel: setup.stressLevel,
          drink: selectedDrink,
        },
      };

      const mappedSteps: StudyStep[] =
        decomposed.micro_steps.length > 0
          ? decomposed.micro_steps.map((step, idx) => ({
              id: `step-${step.step_number}-${idx}`,
              label: step.title,
              done: false,
              durationMinutes: step.duration_minutes,
              summary: step.summary,
            }))
          : generateSmartSteps(
              resolvedTitle,
              setup.taskCategory,
              setup.assignmentFile?.name ?? null
            );

      setDraftSession(session);
      setPlannedMinutes(recommendation.recommended_minutes);
      setDurationDraft(String(recommendation.recommended_minutes));
      setRecipeSteps(mappedSteps);
      setDraftQuiz(decomposed.quiz ?? []);
      setDecomposeSource(decomposed.source ?? 'fallback');
      onBrewPlan?.(session);
      setStepView('recipe');
    } finally {
      setIsBrewing(false);
    }
  };

  const applyPlannedMinutes = (nextMinutes: number) => {
    const clamped = clampSessionMinutes(nextMinutes);
    setPlannedMinutes(clamped);
    setDurationDraft(String(clamped));
    setRecipeSteps((prev) => rescaleStepMinutes(prev, clamped));
  };

  const commitDurationDraft = () => {
    const parsed = Number(durationDraft);
    if (!Number.isFinite(parsed) || durationDraft.trim() === '') {
      setDurationDraft(String(plannedMinutes));
      return;
    }
    applyPlannedMinutes(parsed);
  };

  const handleStepMinutesChange = (stepId: string, rawValue: string) => {
    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed)) return;
    const clampedStep = Math.max(1, Math.min(90, Math.round(parsed)));
    setRecipeSteps((prev) => {
      const next = prev.map((s) =>
        s.id === stepId ? { ...s, durationMinutes: clampedStep } : s
      );
      const sum = next.reduce((acc, s) => acc + Math.max(1, s.durationMinutes ?? 5), 0);
      const totalClamped = clampSessionMinutes(sum);
      setPlannedMinutes(totalClamped);
      setDurationDraft(String(totalClamped));
      return next;
    });
  };

  const handleToggleStepMinutes = () => {
    playSound('switch', { volume: 0.35 });
    setShowStepMinutes((prev) => {
      const next = !prev;
      if (next) {
        setRecipeSteps((steps) => rescaleStepMinutes(steps, plannedMinutes));
      }
      return next;
    });
  };

  const handleAddRecipeStep = () => {
    const trimmed = newStepText.trim();
    if (!trimmed) return;
    playSound('retro_button_normal', { volume: 0.35 });
    setRecipeSteps((prev) => {
      const next = [
        ...prev,
        { id: `step-${Date.now()}`, label: trimmed, done: false, durationMinutes: 5 },
      ];
      if (showStepMinutes) {
        const sum = next.reduce((acc, s) => acc + Math.max(1, s.durationMinutes ?? 5), 0);
        const totalClamped = clampSessionMinutes(sum);
        setPlannedMinutes(totalClamped);
        setDurationDraft(String(totalClamped));
      }
      return next;
    });
    setNewStepText('');
  };

  const handleMoveStep = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= recipeSteps.length) return;
    playSound('switch', { volume: 0.3 });
    setRecipeSteps((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
  };

  const energyPct = Math.round(setup.energyLevel * 100);
  const stressPct = Math.round(setup.stressLevel * 100);

  const stickyFooter =
    stepView === 'checkin' ? (
      <div className="flex items-center justify-between gap-2">
        <span
          className="text-[11px] truncate"
          style={{ color: 'var(--cafe-ink-muted)' }}
        >
          {selectedDrink.name} ·{' '}
          {selectedDrink.hasCaffeine ? `${selectedDrink.caffeineMg}mg` : '0mg'}
        </span>
        <button
          type="submit"
          form="checkin-step1-form"
          disabled={isBrewing}
          className="retro-btn px-4 py-2 text-[11px] font-bold uppercase text-[#FFFDF8] cursor-pointer disabled:opacity-65 shrink-0"
          style={{
            fontFamily: 'var(--font-pixel)',
            backgroundColor: 'var(--cafe-matcha)',
          }}
        >
          {isBrewing ? 'Brewing Plan...' : 'Brew Session Plan →'}
        </button>
      </div>
    ) : (
      draftSession && (
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              playSound('page', { volume: 0.4 });
              setStepView('checkin');
            }}
            className="retro-btn px-3 py-2 text-[10px] font-bold uppercase cursor-pointer"
            style={{
              fontFamily: 'var(--font-pixel)',
              backgroundColor: 'var(--cafe-surface)',
            }}
          >
            ← Back
          </button>

          <button
            type="button"
            onClick={() => {
              const preparedSteps = recipeSteps
                .filter((s) => s.label.trim().length > 0)
                .map((s) =>
                  showStepMinutes
                    ? { ...s, durationMinutes: Math.max(1, s.durationMinutes ?? 5) }
                    : { ...s, durationMinutes: undefined }
                );
              onEnterFocus(
                draftSession,
                preparedSteps,
                plannedMinutes,
                draftQuiz
              );
            }}
            className="retro-btn px-4 py-2 text-[10px] font-bold uppercase text-[#FFFDF8] cursor-pointer"
            style={{
              fontFamily: 'var(--font-pixel)',
              backgroundColor: 'var(--cafe-terracotta)',
            }}
          >
            Enter Focus Session →
          </button>
        </div>
      )
    );

  return (
    <RetroWindow
      title={stepView === 'checkin' ? 'Check-In' : 'Session Recipe'}
      icon={<PixelClipboardIcon size={13} />}
      isOpen={isOpen}
      isMinimized={isMinimized}
      isActive={isActive}
      zIndex={zIndex}
      onFocus={onFocus}
      onMinimize={onMinimize}
      onClose={onClose}
      footer={stickyFooter}
      className="w-[92vw] max-w-[430px]"
    >
      {/* Connected 2-Stage Milestone Header */}
      <div
        className="flex items-center gap-2 pb-2.5 mb-3 border-b border-[var(--cafe-divider)] text-[10px] font-bold uppercase"
        style={{ fontFamily: 'var(--font-pixel)' }}
      >
        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className="w-5 h-5 flex items-center justify-center border-2"
            style={{
              backgroundColor: 'var(--cafe-matcha)',
              color: '#FFFDF8',
              borderColor: 'var(--cafe-border)',
            }}
          >
            {stepView === 'recipe' ? <PixelCheckIcon size={10} /> : '1'}
          </span>
          <span
            style={{
              color:
                stepView === 'checkin'
                  ? 'var(--cafe-ink)'
                  : 'var(--cafe-matcha)',
            }}
          >
            Check-In
          </span>
        </div>

        <div
          className="flex-1 h-[2px]"
          style={{
            backgroundColor:
              stepView === 'recipe'
                ? 'var(--cafe-matcha)'
                : 'var(--cafe-divider)',
          }}
          aria-hidden="true"
        />

        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className="w-5 h-5 flex items-center justify-center border-2"
            style={{
              backgroundColor:
                stepView === 'recipe'
                  ? 'var(--cafe-terracotta)'
                  : 'var(--cafe-surface-muted)',
              color:
                stepView === 'recipe' ? '#FFFDF8' : 'var(--cafe-ink-muted)',
              borderColor: 'var(--cafe-border)',
            }}
          >
            {stepView === 'recipe' ? <PixelFlagIcon size={10} /> : '2'}
          </span>
          <span
            style={{
              color:
                stepView === 'recipe'
                  ? 'var(--cafe-ink)'
                  : 'var(--cafe-ink-muted)',
            }}
          >
            Recipe
          </span>
        </div>
      </div>

      {stepView === 'checkin' ? (
        <form
          id="checkin-step1-form"
          onSubmit={handleBrewSessionPlan}
          className="space-y-3"
        >
          {/* Task Title + Attach PDF */}
          <div className="space-y-1.5 pb-2.5 border-b border-[var(--cafe-divider)]">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="os-task-title"
                className="text-[10px] font-bold uppercase"
                style={{ fontFamily: 'var(--font-pixel)' }}
              >
                Task Title
              </label>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-[11px] font-semibold underline underline-offset-2 cursor-pointer"
                style={{ color: 'var(--cafe-matcha)' }}
              >
                {setup.assignmentFile ? 'Change PDF' : '+ Attach PDF'}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(e) => {
                  handleSelectedFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </div>

            <input
              id="os-task-title"
              type="text"
              value={setup.taskTitle}
              onChange={(e) =>
                onChangeSetup((prev) => ({ ...prev, taskTitle: e.target.value }))
              }
              placeholder="e.g., Operating Systems Ch. 4..."
              className="w-full px-3 py-2 border-2 text-xs focus:outline-none"
              style={{
                backgroundColor: 'var(--cafe-surface-muted)',
                borderColor: 'var(--cafe-border)',
                color: 'var(--cafe-ink)',
              }}
            />

            {/* Clean Removable PDF File Chip right below input */}
            {setup.assignmentFile && (
              <div className="pt-0.5">
                <div
                  className="inline-flex items-center gap-2 max-w-full px-2.5 py-1 border-2 text-[11px]"
                  style={{
                    backgroundColor: 'var(--cafe-matcha-tint)',
                    borderColor: 'var(--cafe-border)',
                  }}
                >
                  <PixelFileIcon size={12} className="shrink-0" />
                  <span className="font-semibold truncate max-w-[190px]">
                    {setup.assignmentFile.name}
                  </span>
                  <span
                    className="text-[10px] shrink-0"
                    style={{ color: 'var(--cafe-ink-muted)' }}
                  >
                    ({formatFileSize(setup.assignmentFile.sizeBytes)})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('page', { volume: 0.35 });
                      onChangeSetup((prev) => ({ ...prev, assignmentFile: null }));
                    }}
                    aria-label="Remove attached PDF"
                    className="ml-0.5 px-1 font-bold leading-none cursor-pointer hover:opacity-75"
                    style={{ color: 'var(--cafe-rose)' }}
                  >
                    ×
                  </button>
                </div>
              </div>
            )}

            {fileError && (
              <p
                className="text-[11px] font-medium"
                style={{ color: 'var(--cafe-rose)' }}
              >
                {fileError}
              </p>
            )}

            {/* Optional Quick Notes Input */}
            <input
              type="text"
              value={quickIntention}
              onChange={(e) => onChangeQuickIntention(e.target.value)}
              placeholder="Optional quick note (e.g., focus on page 12–18)..."
              className="w-full px-3 py-1.5 border border-[var(--cafe-border)] text-[11px] focus:outline-none"
              style={{
                backgroundColor: 'var(--cafe-surface)',
                color: 'var(--cafe-ink)',
              }}
            />

            {/* Category Pills */}
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {TASK_CATEGORIES.map((cat) => {
                const selected = setup.taskCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      playSound('retro_button_normal', { volume: 0.35 });
                      onChangeSetup((prev) => ({
                        ...prev,
                        taskCategory: cat.id,
                      }));
                    }}
                    className="px-2.5 py-1 border-2 text-[11px] font-medium cursor-pointer transition-colors"
                    style={{
                      backgroundColor: selected
                        ? 'var(--cafe-matcha)'
                        : 'var(--cafe-surface)',
                      color: selected ? '#FFFDF8' : 'var(--cafe-ink)',
                      borderColor: 'var(--cafe-border)',
                    }}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Energy & Tension Sliders */}
          <div className="grid grid-cols-2 gap-3 pb-2.5 border-b border-[var(--cafe-divider)]">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="os-energy"
                  className="text-[10px] font-bold uppercase"
                  style={{ fontFamily: 'var(--font-pixel)' }}
                >
                  Energy
                </label>
                <span
                  className="text-base leading-none font-bold tabular-nums"
                  style={{
                    fontFamily: 'var(--font-vt)',
                    color: 'var(--cafe-matcha)',
                  }}
                >
                  {energyPct}%
                </span>
              </div>
              <input
                id="os-energy"
                type="range"
                min={0}
                max={100}
                step={5}
                value={energyPct}
                onChange={(e) =>
                  onChangeSetup((prev) => ({
                    ...prev,
                    energyLevel: Number(e.target.value) / 100,
                  }))
                }
                className="pixel-slider pixel-slider-matcha"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="os-stress"
                  className="text-[10px] font-bold uppercase"
                  style={{ fontFamily: 'var(--font-pixel)' }}
                >
                  Tension
                </label>
                <span
                  className="text-base leading-none font-bold tabular-nums"
                  style={{
                    fontFamily: 'var(--font-vt)',
                    color: 'var(--cafe-terracotta)',
                  }}
                >
                  {stressPct}%
                </span>
              </div>
              <input
                id="os-stress"
                type="range"
                min={0}
                max={100}
                step={5}
                value={stressPct}
                onChange={(e) =>
                  onChangeSetup((prev) => ({
                    ...prev,
                    stressLevel: Number(e.target.value) / 100,
                  }))
                }
                className="pixel-slider pixel-slider-terracotta"
              />
            </div>
          </div>

          {/* Drink Selector */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span
                className="text-[10px] font-bold uppercase"
                style={{ fontFamily: 'var(--font-pixel)' }}
              >
                Drink
              </span>
              <span
                className="text-[11px]"
                style={{ color: 'var(--cafe-ink-muted)' }}
              >
                {selectedDrink.hasCaffeine
                  ? `${selectedDrink.caffeineMg} mg`
                  : '0 mg'}
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {DRINK_MENU.map((drink) => {
                const selected = drink.id === setup.drinkId;
                return (
                  <button
                    key={drink.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      playSound('retro_button_normal', { volume: 0.35 });
                      onChangeSetup((prev) => ({ ...prev, drinkId: drink.id }));
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 border-2 text-[11px] font-medium cursor-pointer transition-colors"
                    style={{
                      backgroundColor: selected
                        ? drink.hasCaffeine
                          ? 'var(--cafe-terracotta-tint)'
                          : 'var(--cafe-matcha-tint)'
                        : 'var(--cafe-surface)',
                      borderColor: 'var(--cafe-border)',
                    }}
                  >
                    {drink.hasCaffeine ? (
                      <PixelCoffeeIcon size={12} />
                    ) : (
                      <PixelMatchaIcon size={12} />
                    )}
                    <span>{drink.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {formError && (
            <p
              className="text-[11px] font-semibold"
              style={{ color: 'var(--cafe-rose)' }}
            >
              {formError}
            </p>
          )}
        </form>
      ) : (
        /* Step 2: Session Recipe Preview */
        draftSession && (
          <div className="space-y-4">
            {/* LinUCB Recommendation Banner */}
            <div
              className="p-3 border-2 space-y-2"
              style={{
                backgroundColor: 'var(--cafe-matcha-tint)',
                borderColor: 'var(--cafe-border)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-[9px] font-bold uppercase tracking-wider"
                  style={{
                    fontFamily: 'var(--font-pixel)',
                    color: 'var(--cafe-matcha)',
                  }}
                >
                  LinUCB + {decomposeSource === 'groq' ? 'Groq RAG' : 'Local'} Recipe
                </span>
                <span
                  className="px-2 py-0.5 border text-[10px] font-semibold"
                  style={{
                    backgroundColor: 'var(--cafe-surface)',
                    borderColor: 'var(--cafe-border)',
                  }}
                >
                  {AUDIO_STRATEGY_LABELS[draftSession.recommendation.audio_strategy]}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-baseline gap-1.5">
                  <div className="inline-flex items-baseline gap-0.5">
                    <input
                      type="number"
                      min={MIN_SESSION_MINUTES}
                      max={MAX_SESSION_MINUTES}
                      aria-label="Focus block minutes"
                      value={durationDraft}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setDurationDraft(raw);
                        const num = Number(raw);
                        if (Number.isFinite(num) && num >= MIN_SESSION_MINUTES && num <= MAX_SESSION_MINUTES) {
                          const clamped = clampSessionMinutes(num);
                          setPlannedMinutes(clamped);
                          setRecipeSteps((prev) => rescaleStepMinutes(prev, clamped));
                        }
                      }}
                      onBlur={commitDurationDraft}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          commitDurationDraft();
                          e.currentTarget.blur();
                        }
                      }}
                      className="w-12 px-1 py-0.5 border-b-2 text-3xl leading-none font-bold tabular-nums text-center bg-transparent focus:outline-none"
                      style={{
                        fontFamily: 'var(--font-vt)',
                        borderColor: 'var(--cafe-border)',
                        color: 'var(--cafe-ink)',
                      }}
                    />
                    <span
                      className="text-2xl leading-none font-bold"
                      style={{ fontFamily: 'var(--font-vt)' }}
                    >
                      m
                    </span>
                  </div>
                  <span
                    className="text-[11px]"
                    style={{ color: 'var(--cafe-ink-muted)' }}
                  >
                    focus block
                  </span>
                </div>

                {/* -5m / +5m Manual Override */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      playSound('retro_button_normal', { volume: 0.35 });
                      applyPlannedMinutes(plannedMinutes - 5);
                    }}
                    className="retro-btn px-2 py-0.5 text-[10px] font-bold cursor-pointer"
                    style={{
                      fontFamily: 'var(--font-pixel)',
                      backgroundColor: 'var(--cafe-surface)',
                    }}
                  >
                    -5m
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('retro_button_normal', { volume: 0.35 });
                      applyPlannedMinutes(plannedMinutes + 5);
                    }}
                    className="retro-btn px-2 py-0.5 text-[10px] font-bold cursor-pointer"
                    style={{
                      fontFamily: 'var(--font-pixel)',
                      backgroundColor: 'var(--cafe-surface)',
                    }}
                  >
                    +5m
                  </button>
                </div>
              </div>
            </div>

            {/* Connected Milestone Timeline */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-[10px] font-bold uppercase"
                  style={{ fontFamily: 'var(--font-pixel)' }}
                >
                  Study Milestones
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={showStepMinutes}
                  onClick={handleToggleStepMinutes}
                  className="px-2 py-0.5 border text-[9px] font-bold uppercase cursor-pointer transition-colors"
                  style={{
                    fontFamily: 'var(--font-pixel)',
                    backgroundColor: showStepMinutes
                      ? 'var(--cafe-matcha-tint)'
                      : 'var(--cafe-surface)',
                    borderColor: 'var(--cafe-border)',
                    color: showStepMinutes
                      ? 'var(--cafe-matcha)'
                      : 'var(--cafe-ink-muted)',
                  }}
                >
                  Step times: {showStepMinutes ? 'On' : 'Off'}
                </button>
              </div>

              <ol className="relative space-y-0 max-h-[220px] overflow-y-auto pixel-scroll pr-1">
                {recipeSteps.map((step, index) => {
                  const isLast = index === recipeSteps.length - 1;
                  return (
                    <li
                      key={step.id}
                      className="relative flex items-start gap-2.5 pb-2 last:pb-0"
                    >
                      {/* Vertical Timeline Connector */}
                      {!isLast && (
                        <span
                          aria-hidden="true"
                          className="absolute left-[11px] top-6 bottom-0 w-[2px]"
                          style={{ backgroundColor: 'var(--cafe-border)' }}
                        />
                      )}

                      {/* Milestone Node (Numbered or Goal Flag) */}
                      <span
                        className="relative z-10 mt-0.5 w-6 h-6 shrink-0 flex items-center justify-center border-2 text-[10px] font-bold"
                        style={{
                          fontFamily: 'var(--font-pixel)',
                          backgroundColor: isLast
                            ? 'var(--cafe-terracotta-tint)'
                            : 'var(--cafe-matcha-tint)',
                          color: 'var(--cafe-ink)',
                          borderColor: 'var(--cafe-border)',
                        }}
                      >
                        {isLast ? (
                          <PixelFlagIcon size={11} />
                        ) : (
                          <span>{index + 1}</span>
                        )}
                      </span>

                      {/* Editable Step, Optional Duration & Reorder Controls */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start gap-1 pt-0.5">
                          <textarea
                            rows={step.label.length > 36 ? 2 : 1}
                            value={step.label}
                            onChange={(e) => {
                              const val = e.target.value;
                              setRecipeSteps((prev) =>
                                prev.map((s) =>
                                  s.id === step.id ? { ...s, label: val } : s
                                )
                              );
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                e.currentTarget.blur();
                              }
                            }}
                            aria-label={`Edit milestone ${index + 1}`}
                            className="flex-1 min-w-0 px-1.5 py-0.5 border border-transparent hover:border-[var(--cafe-divider)] focus:border-[var(--cafe-border)] focus:outline-none text-xs font-medium leading-snug bg-transparent focus:bg-[var(--cafe-surface-muted)] resize-none"
                          />

                          {showStepMinutes && (
                            <label className="inline-flex items-center gap-0.5 px-1 py-0.5 border shrink-0 mt-0.5"
                              style={{
                                backgroundColor: 'var(--cafe-surface-muted)',
                                borderColor: 'var(--cafe-border)',
                              }}
                            >
                              <input
                                type="number"
                                min={1}
                                max={90}
                                aria-label={`Minutes for milestone ${index + 1}`}
                                value={step.durationMinutes ?? 5}
                                onChange={(e) =>
                                  handleStepMinutesChange(step.id, e.target.value)
                                }
                                className="w-7 text-center text-[11px] font-bold tabular-nums bg-transparent focus:outline-none"
                                style={{ fontFamily: 'var(--font-vt)' }}
                              />
                              <span
                                className="text-[10px] font-bold"
                                style={{
                                  fontFamily: 'var(--font-vt)',
                                  color: 'var(--cafe-ink-muted)',
                                }}
                              >
                                m
                              </span>
                            </label>
                          )}

                          <div className="flex items-center shrink-0 mt-0.5">
                            <button
                              type="button"
                              disabled={index === 0}
                              onClick={() => handleMoveStep(index, -1)}
                              aria-label={`Move step ${index + 1} up`}
                              title="Move up"
                              className="px-1 text-[11px] opacity-60 hover:opacity-100 disabled:opacity-25 cursor-pointer disabled:cursor-default"
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              disabled={isLast}
                              onClick={() => handleMoveStep(index, 1)}
                              aria-label={`Move step ${index + 1} down`}
                              title="Move down"
                              className="px-1 text-[11px] opacity-60 hover:opacity-100 disabled:opacity-25 cursor-pointer disabled:cursor-default"
                            >
                              ↓
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                playSound('page', { volume: 0.35 });
                                setRecipeSteps((prev) => {
                                  const remaining = prev.filter((s) => s.id !== step.id);
                                  return showStepMinutes
                                    ? rescaleStepMinutes(remaining, plannedMinutes)
                                    : remaining;
                                });
                              }}
                              aria-label={`Delete step ${index + 1}`}
                              title="Remove step"
                              className="px-1 text-xs opacity-55 hover:opacity-100 cursor-pointer"
                              style={{ color: 'var(--cafe-rose)' }}
                            >
                              ×
                            </button>
                          </div>
                        </div>

                        {step.summary && (
                          <p
                            title={step.summary}
                            className="px-1.5 text-[11px] leading-snug line-clamp-2"
                            style={{ color: 'var(--cafe-ink-muted)' }}
                          >
                            {step.summary}
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>

              {/* Add Step Row */}
              <div className="flex gap-1.5 pt-1">
                <input
                  type="text"
                  value={newStepText}
                  onChange={(e) => setNewStepText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddRecipeStep();
                    }
                  }}
                  placeholder="+ Add milestone step..."
                  className="flex-1 min-w-0 px-2.5 py-1 border-2 text-xs focus:outline-none"
                  style={{
                    backgroundColor: 'var(--cafe-surface-muted)',
                    borderColor: 'var(--cafe-border)',
                    color: 'var(--cafe-ink)',
                  }}
                />
                <button
                  type="button"
                  onClick={handleAddRecipeStep}
                  className="retro-btn px-2.5 py-1 text-[10px] font-bold uppercase cursor-pointer"
                  style={{
                    fontFamily: 'var(--font-pixel)',
                    backgroundColor: 'var(--cafe-surface)',
                  }}
                >
                  Add
                </button>
              </div>
            </div>
          </div>
        )
      )}
    </RetroWindow>
  );
};
