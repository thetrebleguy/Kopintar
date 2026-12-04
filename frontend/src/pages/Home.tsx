import React, { useMemo, useState } from 'react';
import {
  AssignmentSetupCard,
  BotanicalDivider,
  DrinkSelectorCard,
  EnergyCheckInCard,
  Header,
  StudySessionPanel,
} from '../components';
import { DRINK_MENU } from '../data/drinks';
import { useBackendHealth } from '../hooks/useBackendHealth';
import {
  buildLocalSessionPreview,
  requestSessionRecommendation,
} from '../services/api';
import type { PreparedStudySession, StudySetupState } from '../types';

function getStorybookGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning—take a quiet seat by the sunlit window.';
  if (hour < 17) return 'Afternoon sunlight, calm and steady focus.';
  return 'A quiet evening table is waiting for you.';
}

export const Home: React.FC = () => {
  const { health, loading: healthLoading, refetch } = useBackendHealth();

  const [setup, setSetup] = useState<StudySetupState>({
    taskTitle: '',
    taskCategory: 'reading',
    assignmentFile: null,
    energyLevel: 0.65,
    stressLevel: 0.3,
    drinkId: 'matcha_latte',
  });

  const [preparing, setPreparing] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [preparedSession, setPreparedSession] =
    useState<PreparedStudySession | null>(null);
  const [viewMode, setViewMode] = useState<'setup' | 'session'>('setup');
  const [sessionVersion, setSessionVersion] = useState(0);

  const greeting = useMemo(() => getStorybookGreeting(), []);
  const selectedDrink = useMemo(
    () => DRINK_MENU.find((d) => d.id === setup.drinkId) ?? DRINK_MENU[0],
    [setup.drinkId]
  );

  const handlePrepareSession = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const resolvedTitle =
      setup.taskTitle.trim() ||
      (setup.assignmentFile
        ? setup.assignmentFile.name.replace(/\.pdf$/i, '')
        : '');

    if (!resolvedTitle) {
      setFormError(
        'Enter an assignment title or attach a PDF so we can set your study table.'
      );
      return;
    }

    const payload = {
      task_title: resolvedTitle,
      task_category: setup.taskCategory,
      energy_level: setup.energyLevel,
      stress_level: setup.stressLevel,
      has_caffeine: selectedDrink.hasCaffeine,
    };

    setPreparing(true);
    try {
      const recommendation = await requestSessionRecommendation(payload);
      setPreparedSession({
        recommendation,
        source: 'backend',
        setupSnapshot: {
          taskTitle: resolvedTitle,
          taskCategory: setup.taskCategory,
          assignmentFileName: setup.assignmentFile?.name ?? null,
          energyLevel: setup.energyLevel,
          stressLevel: setup.stressLevel,
          drink: selectedDrink,
        },
      });
    } catch {
      const fallbackRecommendation = buildLocalSessionPreview(payload);
      setPreparedSession({
        recommendation: fallbackRecommendation,
        source: 'preview',
        setupSnapshot: {
          taskTitle: resolvedTitle,
          taskCategory: setup.taskCategory,
          assignmentFileName: setup.assignmentFile?.name ?? null,
          energyLevel: setup.energyLevel,
          stressLevel: setup.stressLevel,
          drink: selectedDrink,
        },
      });
    } finally {
      setSessionVersion((v) => v + 1);
      setViewMode('session');
      setPreparing(false);
    }
  };

  const isSessionView = viewMode === 'session' && preparedSession !== null;

  return (
    <div className="min-h-screen lg:h-screen bg-[#F9F5EB] text-[#2C241E] flex flex-col font-sans">
      <Header
        health={health}
        healthLoading={healthLoading}
        onRefreshHealth={refetch}
        maxWidthClass={isSessionView ? 'max-w-3xl' : 'max-w-5xl'}
      />

      {isSessionView ? (
        /* Active Study Screen: centered max-w-3xl with generous whitespace, zero scroll */
        <main className="flex-1 w-full max-w-3xl mx-auto px-5 py-6 flex flex-col justify-center">
          <StudySessionPanel
            key={sessionVersion}
            session={preparedSession}
            onEditSetup={() => setViewMode('setup')}
          />
        </main>
      ) : (
        /* Single-Viewport Focused Setup Screen */
        <main className="flex-1 w-full max-w-5xl mx-auto px-5 py-4 flex flex-col justify-center min-h-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3.5">
            <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#2C241E] leading-tight">
              {greeting}
            </h2>
            <BotanicalDivider className="hidden sm:flex w-36 shrink-0" />
          </div>

          <form
            onSubmit={handlePrepareSession}
            className="flex flex-col gap-3.5 min-h-0"
          >
            {/* Side-by-side 2-column balanced layout so all 3 setup cards fit in one screen */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
              <div className="lg:col-span-6">
                <AssignmentSetupCard
                  taskTitle={setup.taskTitle}
                  taskCategory={setup.taskCategory}
                  assignmentFile={setup.assignmentFile}
                  onTaskTitleChange={(taskTitle) =>
                    setSetup((prev) => ({ ...prev, taskTitle }))
                  }
                  onTaskCategoryChange={(taskCategory) =>
                    setSetup((prev) => ({ ...prev, taskCategory }))
                  }
                  onFileChange={(assignmentFile) =>
                    setSetup((prev) => ({ ...prev, assignmentFile }))
                  }
                />
              </div>

              <div className="lg:col-span-6 flex flex-col gap-3.5">
                <EnergyCheckInCard
                  energyLevel={setup.energyLevel}
                  stressLevel={setup.stressLevel}
                  onEnergyChange={(energyLevel) =>
                    setSetup((prev) => ({ ...prev, energyLevel }))
                  }
                  onStressChange={(stressLevel) =>
                    setSetup((prev) => ({ ...prev, stressLevel }))
                  }
                />

                <DrinkSelectorCard
                  selectedDrinkId={setup.drinkId}
                  onSelectDrink={(drinkId) =>
                    setSetup((prev) => ({ ...prev, drinkId }))
                  }
                />
              </div>
            </div>

            {/* Bottom Action Strip */}
            <div className="bg-[#FFFDF8] border-[1.5px] border-[#D6C7B2] rounded-2xl px-4 sm:px-5 py-3 shadow-[0_6px_20px_-4px_rgba(44,36,30,0.08)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                {formError ? (
                  <p className="text-xs font-medium text-[#C85A53]">
                    {formError}
                  </p>
                ) : (
                  <p className="text-xs text-[#6B5B4E] flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-semibold text-[#2C241E]">
                      Table Summary:
                    </span>
                    <span>{selectedDrink.name}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      Energy {Math.round(setup.energyLevel * 100)}%
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{setup.taskCategory}</span>
                    {setup.assignmentFile && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#4A7C59] font-medium">
                          PDF attached
                        </span>
                      </>
                    )}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {preparedSession && (
                  <button
                    type="button"
                    onClick={() => setViewMode('session')}
                    className="px-4 py-2.5 rounded-xl border border-[#D6C7B2] bg-[#F9F5EB] hover:bg-[#EFE8D8] text-xs font-medium text-[#2C241E] transition-colors cursor-pointer"
                  >
                    Return to Timer
                  </button>
                )}
                <button
                  type="submit"
                  disabled={preparing}
                  className="bg-[#4A7C59] hover:bg-[#3B6347] text-[#FFFDF8] text-sm font-medium rounded-xl px-5 py-2.5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-60 disabled:translate-y-0 cursor-pointer"
                >
                  {preparing ? 'Preparing Table...' : 'Prepare My Study Table'}
                </button>
              </div>
            </div>
          </form>
        </main>
      )}
    </div>
  );
};
