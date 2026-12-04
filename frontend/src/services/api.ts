import type {
  AudioStrategy,
  HealthStatus,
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

  const caffeineBoost = payload.has_caffeine ? 6 * (1 - 0.35 * stress) : 0;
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

  return {
    recommended_minutes,
    audio_strategy,
    spotify_tracks: [],
    hydration_tip,
    arm_index,
    context_vector,
  };
}
