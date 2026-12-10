import type {
  CharacterProgressRecord,
  DifficultyLevel,
  TracingProgressMap,
  TracingThresholds,
} from '../types/tracing';
import { DEFAULT_THRESHOLDS } from './validation.ts';

const STORAGE_KEY = 'signworld.tracing.progress.v1';

export function calculateCoverage(
  completedUniquePoints: number,
  totalReferencePoints: number,
): number {
  if (totalReferencePoints <= 0) return 0;
  const raw = (completedUniquePoints / totalReferencePoints) * 100;
  return Math.min(100, Math.max(0, raw));
}

export function calculateAccuracy(
  validDrawingDistance: number,
  totalDrawingDistance: number,
): number {
  if (totalDrawingDistance <= 0) return 0;
  const raw = (validDrawingDistance / totalDrawingDistance) * 100;
  return Math.min(100, Math.max(0, raw));
}

export function isTracingThresholdMet(
  coverage: number,
  accuracy: number,
  thresholds: Pick<TracingThresholds, 'minCoverage' | 'minAccuracy'> = DEFAULT_THRESHOLDS,
): boolean {
  return (
    coverage >= thresholds.minCoverage && accuracy >= thresholds.minAccuracy
  );
}

export function loadTracingProgress(): TracingProgressMap {
  if (typeof window === 'undefined' || !window.localStorage) {
    return {};
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    return parsed as TracingProgressMap;
  } catch {
    return {};
  }
}

export function saveCharacterCompletion(params: {
  characterId: string;
  coverage: number;
  accuracy: number;
  difficulty: DifficultyLevel;
}): TracingProgressMap {
  const current = loadTracingProgress();
  const prev = current[params.characterId];
  const roundedCoverage = Math.round(params.coverage);
  const roundedAccuracy = Math.round(params.accuracy);

  const nextRecord: CharacterProgressRecord = {
    characterId: params.characterId,
    completed: true,
    bestCoverage: Math.max(prev?.bestCoverage ?? 0, roundedCoverage),
    bestAccuracy: Math.max(prev?.bestAccuracy ?? 0, roundedAccuracy),
    attempts: (prev?.attempts ?? 0) + 1,
    lastDifficulty: params.difficulty,
    updatedAt: new Date().toISOString(),
  };

  const nextMap: TracingProgressMap = {
    ...current,
    [params.characterId]: nextRecord,
  };

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextMap));
    } catch {
      // Ignore storage quota or private-mode errors safely.
    }
  }

  return nextMap;
}

/* Clear all tracing progress. Intended to run once on every app (re)load so
   completed letters do not persist across website restarts. */
export function resetTracingProgress(): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors safely.
  }
}
