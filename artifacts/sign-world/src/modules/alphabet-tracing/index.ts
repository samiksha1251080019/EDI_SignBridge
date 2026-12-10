export { TracingWorkspace } from './components/TracingWorkspace';
export { GlowingLetter } from './components/GlowingLetter';
export { TracingCanvas } from './components/TracingCanvas';
export { ProgressIndicator } from './components/ProgressIndicator';
export { DifficultySelector } from './components/DifficultySelector';
export { LetterSelector } from './components/LetterSelector';
export { SuccessFeedback } from './components/SuccessFeedback';
export { useTracingEngine } from './hooks/useTracingEngine';
export {
  TRACING_CHARACTERS,
  DEFAULT_CHARACTER_ID,
  getTracingCharacterById,
} from './data/characters';
export {
  DIFFICULTY_CONFIGS,
  DEFAULT_THRESHOLDS,
  computeStrokeProgress,
  evaluateMovementSegment,
  createGestureValidationState,
} from './lib/validation';
export {
  calculateCoverage,
  calculateAccuracy,
  isTracingThresholdMet,
  loadTracingProgress,
  saveCharacterCompletion,
} from './lib/progress';
export {
  euclideanDistance,
  distanceSquared,
  interpolateSegment,
  screenToSvgPoint,
  pointsToSvgPath,
  buildCompletedRunsPath,
} from './lib/geometry';
export {
  getSampledCharacterGeometry,
  clearGeometryCache,
} from './lib/path-sampling';
export type * from './types/tracing';
