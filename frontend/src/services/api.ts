import type {
  AudioStrategy,
  HealthStatus,
  MusicPoolResponse,
  SessionDecomposeResponse,
  SessionFeedbackRequest,
  SessionFeedbackResponse,
  SessionRecommendRequest,
  SessionRecommendResponse,
  TaskCategory,
} from '../types';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000';

export async function checkBackendHealth(): Promise<HealthStatus> {
  const response = await fetch(`${BACKEND_URL}/health`);
  if (!response.ok) {
    throw new Error(`Health check failed with status: ${response.status}`);
  }
  return response.json();
}

export async function requestSessionRecommendation(
  payload: SessionRecommendRequest
): Promise<SessionRecommendResponse> {
  const response = await fetch(`${BACKEND_URL}/api/session/recommend`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(
      `Session recommendation request failed (${response.status})`
    );
  }

  return response.json();
}

/** Pages through an audio arm's full catalogue for the Cafe Menu browser. */
export async function fetchMusicPool(params: {
  strategy: AudioStrategy;
  offset?: number;
  limit?: number;
}): Promise<MusicPoolResponse> {
  const query = new URLSearchParams({
    strategy: params.strategy,
    offset: String(params.offset ?? 0),
    limit: String(params.limit ?? 20),
  });

  const response = await fetch(`${BACKEND_URL}/api/music/pool?${query}`);
  if (!response.ok) {
    throw new Error(`Music pool request failed (${response.status})`);
  }
  return response.json();
}

export async function requestSessionDecompose(params: {
  recommendedMinutes: number;
  taskTitle: string;
  taskCategory?: TaskCategory;
  rawText?: string;
  quizCount?: number;
  file?: File | null;
}): Promise<SessionDecomposeResponse> {
  const formData = new FormData();
  formData.append('recommended_minutes', String(params.recommendedMinutes));
  formData.append('task_title', params.taskTitle);
  if (params.taskCategory) {
    formData.append('task_category', params.taskCategory);
  }
  if (params.rawText?.trim()) {
    formData.append('raw_text', params.rawText.trim());
  }
  if (params.quizCount !== undefined) {
    formData.append('quiz_count', String(params.quizCount));
  }
  if (params.file) {
    formData.append('file', params.file);
  }

  const response = await fetch(`${BACKEND_URL}/api/session/decompose`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`Session decompose request failed (${response.status})`);
  }

  return response.json();
}

export async function submitSessionFeedback(
  payload: SessionFeedbackRequest
): Promise<SessionFeedbackResponse> {
  const response = await fetch(`${BACKEND_URL}/api/session/feedback`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`Session feedback request failed (${response.status})`);
  }

  return response.json();
}

export function buildLocalDecomposePreview(
  recommendedMinutes: number,
  taskTitle: string
): SessionDecomposeResponse {
  const safeTotal = Math.max(3, Math.round(recommendedMinutes));
  const step1 = Math.max(1, Math.round(safeTotal * 0.2));
  const step3 = Math.max(1, Math.round(safeTotal * 0.2));
  const step2 = Math.max(1, safeTotal - step1 - step3);

  return {
    micro_steps: [
      {
        step_number: 1,
        title: `Preview scope for ${taskTitle}`,
        duration_minutes: step1,
        summary: 'Identify key headings, terms, and your target finish line.',
      },
      {
        step_number: 2,
        title: `Deep focus sprint on ${taskTitle}`,
        duration_minutes: step2,
        summary: 'Work steadily through core concepts or exercises.',
      },
      {
        step_number: 3,
        title: 'Active recall & 2-line summary',
        duration_minutes: step3,
        summary: 'Close notes and summarize what clicked from memory.',
      },
    ],
    quiz: [
      {
        question: `Which strategy best reinforces what you studied in "${taskTitle}"?`,
        options: [
          'Re-reading passively without testing yourself',
          'Recalling key ideas from memory before checking notes',
          'Skipping the summary completely',
          'Copying text word-for-word',
        ],
        correct_index: 1,
        explanation:
          'Active recall strengthens memory retrieval far more effectively than passive re-reading.',
      },
      {
        question: 'Why start with a short preview milestone before deep work?',
        options: [
          'To map out key terms and objectives before diving in',
          'To avoid taking notes',
          'To skip difficult sections',
          'To stretch the timer without a goal',
        ],
        correct_index: 0,
        explanation:
          'A quick scope preview lowers friction and keeps the deep work block focused.',
      },
      {
        question:
          'What should you do when you hit a confusing concept mid-session?',
        options: [
          'Stop the session right away',
          'Jot the exact question in Quick Notes and test a concrete example',
          'Ignore it and move to unrelated material',
          'Only highlight the page number',
        ],
        correct_index: 1,
        explanation:
          'Pinpointing the exact question turns confusion into an actionable check.',
      },
    ],
    source: 'fallback',
  };
}

/**
 * Prepares a FormData payload ready to wire to a future PDF parsing endpoint
 * (e.g., POST /api/assignments/parse-pdf) once implemented on the backend.
 */
export function buildAssignmentUploadFormData(
  file: File,
  taskTitle?: string
): FormData {
  const formData = new FormData();
  formData.append('file', file);
  if (taskTitle) {
    formData.append('task_title', taskTitle);
  }
  return formData;
}

const BASE_MINUTES: Record<TaskCategory, number> = {
  analytical: 42,
  creative: 38,
  reading: 35,
  administrative: 26,
};

/**
 * Client-side fallback preview used only if the FastAPI backend is offline,
 * mirroring the backend's dynamic duration and hydration guidance rules.
 */
export function buildLocalSessionPreview(
  payload: SessionRecommendRequest
): SessionRecommendResponse {
  const fatigue = Math.min(1, Math.max(0, 1 - payload.energy_level));
  const stress = Math.min(1, Math.max(0, payload.stress_level));
  const base = BASE_MINUTES[payload.task_category] ?? 30;

  const resolvedMg =
    payload.caffeine_mg !== undefined
      ? Math.min(300, Math.max(0, payload.caffeine_mg))
      : payload.has_caffeine
      ? 80
      : 0;
  const caffeineFactor = Math.min(1.25, resolvedMg / 80);
  const caffeineBoost = 6 * caffeineFactor * (1 - 0.35 * stress);
  const rawMinutes = base - fatigue * 14 - stress * 10 + caffeineBoost;
  const recommended_minutes = Math.max(15, Math.min(50, Math.round(rawMinutes)));

  let audio_strategy: AudioStrategy = 'moderate_lofi';
  let arm_index = 1;

  if (stress >= 0.72) {
    audio_strategy = 'silence_mode';
    arm_index = 3;
  } else if (payload.task_category === 'analytical') {
    audio_strategy = 'deep_focus_ambient';
    arm_index = 0;
  } else if (payload.energy_level < 0.4 && payload.task_category !== 'reading') {
    audio_strategy = 'energetic_instrumental';
    arm_index = 2;
  }

  let hydration_tip =
    'Take a few sips of water before starting and stretch briefly when the timer ends.';
  if (payload.has_caffeine) {
    hydration_tip =
      'Drink a full glass of water alongside your caffeine to stay hydrated and avoid a mid-session energy crash.';
  } else if (stress >= 0.7) {
    hydration_tip =
      'Take a slow sip of cool water or warm herbal tea before starting to help lower tension and steady your focus.';
  } else if (fatigue >= 0.65) {
    hydration_tip =
      'Rehydrate with ~250 ml of water right now—even mild dehydration amplifies mental fatigue.';
  } else if (recommended_minutes >= 40) {
    hydration_tip = `Keep a water bottle within reach for this ${recommended_minutes}-minute deep session so you don't break flow.`;
  }

  const context_vector = [
    payload.task_category === 'analytical' ? 1 : 0,
    payload.task_category === 'reading' ? 1 : 0,
    payload.task_category === 'creative' ? 1 : 0,
    payload.task_category === 'administrative' ? 1 : 0,
    fatigue,
    stress,
    payload.has_caffeine ? 1 : 0,
  ];

  const all_ucb_scores: Record<AudioStrategy, number> = {
    deep_focus_ambient: Number(
      (payload.task_category === 'analytical' ? 0.82 : 0.71 - stress * 0.05).toFixed(4)
    ),
    moderate_lofi: Number(
      (0.76 - stress * 0.08 + (payload.energy_level - 0.5) * 0.06).toFixed(4)
    ),
    energetic_instrumental: Number(
      (payload.energy_level < 0.4 ? 0.79 : 0.54).toFixed(4)
    ),
    silence_mode: Number((stress >= 0.72 ? 0.86 : 0.62 + stress * 0.15).toFixed(4)),
  };

  return {
    recommended_minutes,
    audio_strategy,
    spotify_tracks: [],
    hydration_tip,
    arm_index,
    ucb_score: all_ucb_scores[audio_strategy],
    all_ucb_scores,
    context_vector,
  };
}
