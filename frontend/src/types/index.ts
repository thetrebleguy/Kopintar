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
  | 'coffee'
  | 'matcha'
  | 'tea'
  | 'mineral_water'
  | 'no_drink';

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
  caffeine_mg?: number;
}

export interface SessionRecommendResponse {
  recommended_minutes: number;
  audio_strategy: AudioStrategy;
  spotify_tracks: string[];
  hydration_tip: string;
  arm_index: number;
  ucb_score: number;
  all_ucb_scores?: Record<AudioStrategy, number>;
  context_vector: number[];
}

export interface SessionFeedbackRequest {
  context_vector: number[];
  arm_index: number;
  reward: number;
}

export interface SessionFeedbackResponse {
  status: string;
  previous_ucb?: number;
  updated_ucb?: number;
  all_ucb_scores?: Record<AudioStrategy, number>;
}

/** Identifies which audio player currently holds the floor in Cafe Radio. */
export type PlayerId = 'free' | 'spotify' | 'preview';

export interface MusicPoolResponse {
  strategy: AudioStrategy;
  total: number;
  offset: number;
  uris: string[];
}

export interface MicroStep {
  step_number: number;
  title: string;
  duration_minutes: number;
  summary: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correct_index: number;
  explanation: string;
}

export interface SessionDecomposeResponse {
  micro_steps: MicroStep[];
  quiz: QuizQuestion[];
  source?: 'groq' | 'fallback';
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

export type CafeThemeId =
  | 'morning-latte'
  | 'rainy-matcha'
  | 'midnight-espresso';

export type DesktopMode = 'lobby' | 'focus' | 'checkout';

export type WindowId =
  | 'checkin'
  | 'preferences'
  | 'profile'
  | 'ailog'
  | 'timer'
  | 'radio'
  | 'notes'
  | 'checkout';

export interface AILogEntry {
  id: string;
  timestamp: string;
  taskTitle: string;
  recommendedMinutes: number;
  audioStrategy: AudioStrategy;
  armIndex: number;
  ucbScore: number;
  allUcbScores?: Record<AudioStrategy, number>;
  source: 'backend' | 'preview';
  reason: string;
  feedbackLabel?: string;
  feedbackReward?: number;
  updatedUcbScore?: number;
}

export interface WindowStatus {
  isOpen: boolean;
  isMinimized: boolean;
}

export interface StudyStep {
  id: string;
  label: string;
  done: boolean;
  durationMinutes?: number;
  summary?: string;
}

export interface DesktopPreferences {
  theme: CafeThemeId;
  showCafeScene: boolean;
  showAmbience: boolean;
  soundChime: boolean;
  durationOverrideMinutes: number | null;
}

export interface RadioStation {
  id: AudioStrategy | 'vinyl_rain';
  name: string;
  subtitle: string;
  bpmLabel: string;
  toneHz: number;
}
