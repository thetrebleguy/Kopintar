export interface HealthStatus {
  status: 'ok' | 'error' | 'loading';
  message: string;
}

export type TaskCategory =
  | 'analytical'
  | 'reading'
  | 'creative'
  | 'administrative';

export type AudioStrategy =
  | 'deep_focus_ambient'
  | 'moderate_lofi'
  | 'energetic_instrumental'
  | 'silence_mode';

export type DrinkId =
  | 'pour_over'
  | 'matcha_latte'
  | 'hojicha_tea'
  | 'chamomile_tea'
  | 'infused_water'
  | 'none';

export interface DrinkOption {
  id: DrinkId;
  name: string;
  subtitle: string;
  hasCaffeine: boolean;
  caffeineMg: number;
  moodNote: string;
}

export interface UploadedAssignmentFile {
  file: File;
  name: string;
  sizeBytes: number;
  lastModified: number;
}

export interface StudySetupState {
  taskTitle: string;
  taskCategory: TaskCategory;
  assignmentFile: UploadedAssignmentFile | null;
  /** Normalized 0.0 (exhausted) to 1.0 (bright & energized) */
  energyLevel: number;
  /** Normalized 0.0 (calm) to 1.0 (overwhelmed) */
  stressLevel: number;
  drinkId: DrinkId;
}

export interface SessionRecommendRequest {
  task_title: string;
  task_category: TaskCategory;
  energy_level: number;
  stress_level: number;
  has_caffeine: boolean;
}

export interface SessionRecommendResponse {
  recommended_minutes: number;
  audio_strategy: AudioStrategy;
  spotify_tracks: string[];
  hydration_tip: string;
  arm_index: number;
  context_vector: number[];
}

export interface SessionFeedbackRequest {
  context_vector: number[];
  arm_index: number;
  reward: number;
}

export interface SessionFeedbackResponse {
  status: string;
}

export interface PreparedStudySession {
  recommendation: SessionRecommendResponse;
  source: 'backend' | 'preview';
  setupSnapshot: {
    taskTitle: string;
    taskCategory: TaskCategory;
    assignmentFileName: string | null;
    energyLevel: number;
    stressLevel: number;
    drink: DrinkOption;
  };
}
