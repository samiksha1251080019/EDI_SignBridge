export type CharacterCategory = 'uppercase' | 'number';

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

export type SvgPoint = {
  x: number;
  y: number;
};

export type StrokeDirection =
  | 'top-to-bottom'
  | 'bottom-to-top'
  | 'left-to-right'
  | 'right-to-left'
  | 'diagonal-down-left'
  | 'diagonal-down-right'
  | 'clockwise'
  | 'counterclockwise'
  | 'curved';

export type CharacterStroke = {
  id: string;
  order: number;
  d: string;
  direction: StrokeDirection;
  start: SvgPoint;
  end: SvgPoint;
  indicatorPos?: SvgPoint;
  label?: string;
};

export type TracingCharacter = {
  id: string;
  display: string;
  category: CharacterCategory;
  viewBox: string;
  viewBoxSize: {
    width: number;
    height: number;
  };
  strokeWidth: number;
  strokes: readonly CharacterStroke[];
  hint?: string;
};

export type SampledPoint = {
  id: number;
  strokeId: string;
  strokeIndex: number;
  pointIndex: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  distanceAlongStroke: number;
};

export type SampledStroke = {
  id: string;
  order: number;
  d: string;
  direction: StrokeDirection;
  start: SvgPoint;
  end: SvgPoint;
  indicatorPos: SvgPoint;
  label?: string;
  totalLength: number;
  points: readonly SampledPoint[];
  startPointGlobalIndex: number;
  endPointGlobalIndex: number;
  arrowPoint: SvgPoint;
  arrowAngleDeg: number;
};

export type SampledCharacterGeometry = {
  character: TracingCharacter;
  strokes: readonly SampledStroke[];
  points: readonly SampledPoint[];
  totalPoints: number;
};

export type DifficultyConfig = {
  id: DifficultyLevel;
  label: string;
  description: string;
  tolerance: number;
  enforceOrder: boolean;
  enforceDirection: boolean;
  showStartIndicators: boolean;
  showDirectionArrows: boolean;
  showStrokeOrderNumbers: boolean;
  minCoverage: number;
  minAccuracy: number;
};

export type TracingThresholds = {
  minCoverage: number;
  minAccuracy: number;
  strokeUnlockRatio: number;
  sampleSpacing: number;
  interpolationStep: number;
};

export type DrawnStroke = {
  id: string;
  points: SvgPoint[];
  isValidHint?: boolean;
};

export type StrokeProgressInfo = {
  strokeId: string;
  order: number;
  label?: string;
  completedPoints: number;
  totalPoints: number;
  ratio: number;
  isComplete: boolean;
};

export type CharacterProgressRecord = {
  characterId: string;
  completed: boolean;
  bestCoverage: number;
  bestAccuracy: number;
  attempts: number;
  lastDifficulty: DifficultyLevel;
  updatedAt: string;
};

export type TracingProgressMap = Record<string, CharacterProgressRecord>;

export type TracingSnapshot = {
  coverage: number;
  accuracy: number;
  completedPointCount: number;
  totalPointCount: number;
  totalDrawingDistance: number;
  validDrawingDistance: number;
  isCompleted: boolean;
  activeStrokeIndex: number;
  strokeProgress: readonly StrokeProgressInfo[];
  completedPathRunsByStroke: readonly string[];
  drawnStrokes: readonly DrawnStroke[];
  guidanceHint: string | null;
};
