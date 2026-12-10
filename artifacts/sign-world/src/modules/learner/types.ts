export type AttemptSource = 'quiz' | 'camera' | 'story' | 'game';

/** One answered question / checked sign. Everything else is derived from these. */
export interface AttemptEvent {
  letter: string;
  correct: boolean;
  source: AttemptSource;
  /** ISO timestamp. */
  at: string;
  /** For wrong multiple-choice answers: the letter the child picked instead. */
  chosen?: string;
}

export interface Assignment {
  id: string;
  letters: string[];
  note: string;
  createdAt: string;
  /** Correct answers needed per letter (counted only after createdAt). */
  goal: number;
}

export interface StoryProgress {
  /** Index of the next scene to play. */
  sceneIndex: number;
  completed: boolean;
  stars: number;
}

export interface Learner {
  id: string;
  name: string;
  createdAt: string;
  events: AttemptEvent[];
  assignments: Assignment[];
  stories: Record<string, StoryProgress>;
}

export interface LearnerState {
  version: 1;
  activeLearnerId: string | null;
  learners: Learner[];
}

export interface LetterStats {
  letter: string;
  attempts: number;
  correct: number;
  /** correct / attempts, or null when never attempted. */
  accuracy: number | null;
  /** Consecutive correct answers counted from the most recent attempt. */
  streak: number;
  lastSeen: string | null;
  /** Letters this child mixed this one up with (most frequent first). */
  confusedWith: string[];
  status: 'new' | 'weak' | 'learning' | 'mastered';
}
