import { useCallback, useSyncExternalStore } from 'react';
import { getState, recordAttempt, subscribe } from '../lib/store';
import type { AttemptEvent, Learner, LearnerState } from '../types';

export function useLearnerState(): LearnerState {
  return useSyncExternalStore(subscribe, getState, getState);
}

/** The child currently playing (null until the first profile is created). */
export function useActiveLearner(): Learner | null {
  const s = useLearnerState();
  return s.learners.find((l) => l.id === s.activeLearnerId) ?? null;
}

export function useRecordAttempt() {
  return useCallback(
    (event: Omit<AttemptEvent, 'at'>) => recordAttempt(event),
    [],
  );
}
