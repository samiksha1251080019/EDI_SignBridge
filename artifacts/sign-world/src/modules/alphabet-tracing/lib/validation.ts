import type {
  DifficultyConfig,
  DifficultyLevel,
  SampledCharacterGeometry,
  SampledPoint,
  StrokeProgressInfo,
  SvgPoint,
  TracingThresholds,
} from '../types/tracing';
import { distanceSquared, euclideanDistance, interpolateSegment } from './geometry.ts';

export const DEFAULT_THRESHOLDS: TracingThresholds = {
  minCoverage: 95,
  minAccuracy: 75,
  strokeUnlockRatio: 0.9,
  sampleSpacing: 4,
  interpolationStep: 3,
};

export const DIFFICULTY_CONFIGS: Record<DifficultyLevel, DifficultyConfig> = {
  beginner: {
    id: 'beginner',
    label: 'Beginner',
    description: 'Generous path guide, start numbers, arrows, and any stroke order.',
    tolerance: 22,
    enforceOrder: false,
    enforceDirection: false,
    showStartIndicators: true,
    showDirectionArrows: true,
    showStrokeOrderNumbers: true,
    minCoverage: DEFAULT_THRESHOLDS.minCoverage,
    minAccuracy: DEFAULT_THRESHOLDS.minAccuracy,
  },
  intermediate: {
    id: 'intermediate',
    label: 'Intermediate',
    description: 'Moderate tolerance with gentle recommended stroke cues.',
    tolerance: 16,
    enforceOrder: false,
    enforceDirection: false,
    showStartIndicators: true,
    showDirectionArrows: true,
    showStrokeOrderNumbers: true,
    minCoverage: DEFAULT_THRESHOLDS.minCoverage,
    minAccuracy: DEFAULT_THRESHOLDS.minAccuracy,
  },
  advanced: {
    id: 'advanced',
    label: 'Advanced',
    description: 'Tighter precision with required stroke order and arrow direction.',
    tolerance: 11,
    enforceOrder: true,
    enforceDirection: true,
    showStartIndicators: true,
    showDirectionArrows: false,
    showStrokeOrderNumbers: false,
    minCoverage: DEFAULT_THRESHOLDS.minCoverage,
    minAccuracy: DEFAULT_THRESHOLDS.minAccuracy,
  },
};

const FORWARD_LOOKAHEAD_SAMPLES = 8;
const BACKWARD_TOLERANCE_SAMPLES = 2;
const STICKY_STROKE_BONUS = 7;
const UNCOMPLETED_STROKE_TIE_BONUS = 2.5;
const ALIGNMENT_PENALTY_WEIGHT = 8;
const MIN_DIRECTION_COSINE = -0.15;

export type GestureValidationState = {
  committedStrokeIndex: number | null;
  maxMatchedPointIndex: number | null;
};

export function createGestureValidationState(): GestureValidationState {
  return {
    committedStrokeIndex: null,
    maxMatchedPointIndex: null,
  };
}

export function computeStrokeProgress(
  geometry: SampledCharacterGeometry,
  completedFlags: Uint8Array,
  unlockRatio = DEFAULT_THRESHOLDS.strokeUnlockRatio,
): {
  strokeProgress: StrokeProgressInfo[];
  activeStrokeIndex: number;
  completedPointCount: number;
} {
  let completedPointCount = 0;
  let activeStrokeIndex = -1;

  const strokeProgress: StrokeProgressInfo[] = geometry.strokes.map(
    (stroke, index) => {
      let strokeDone = 0;
      for (const pt of stroke.points) {
        if (completedFlags[pt.id] === 1) {
          strokeDone += 1;
          completedPointCount += 1;
        }
      }

      const total = stroke.points.length;
      const ratio = total === 0 ? 1 : strokeDone / total;
      const isComplete = ratio >= unlockRatio;

      if (activeStrokeIndex === -1 && !isComplete) {
        activeStrokeIndex = index;
      }

      return {
        strokeId: stroke.id,
        order: stroke.order,
        label: stroke.label,
        completedPoints: strokeDone,
        totalPoints: total,
        ratio,
        isComplete,
      };
    },
  );

  if (activeStrokeIndex === -1) {
    const firstIncomplete = strokeProgress.findIndex(
      (s) => s.completedPoints < s.totalPoints,
    );
    activeStrokeIndex =
      firstIncomplete !== -1
        ? firstIncomplete
        : Math.max(0, strokeProgress.length - 1);
  }

  return { strokeProgress, activeStrokeIndex, completedPointCount };
}

function isPointDirectionAllowed(
  pt: SampledPoint,
  moveUnit: SvgPoint | null,
  maxForwardForStroke: number,
  gestureState: GestureValidationState,
  difficulty: DifficultyConfig,
): boolean {
  if (!difficulty.enforceDirection) {
    return true;
  }

  // Reject movement moving opposite to the stroke tangent.
  if (moveUnit) {
    const dot = moveUnit.x * pt.tx + moveUnit.y * pt.ty;
    if (dot < MIN_DIRECTION_COSINE) {
      return false;
    }
  }

  // Must start near the beginning or advance forward from the furthest completed point.
  if (pt.pointIndex > maxForwardForStroke + FORWARD_LOOKAHEAD_SAMPLES) {
    return false;
  }

  // Within an active gesture on this stroke, reject backward backtracking.
  if (
    gestureState.committedStrokeIndex === pt.strokeIndex &&
    gestureState.maxMatchedPointIndex !== null &&
    pt.pointIndex < gestureState.maxMatchedPointIndex - BACKWARD_TOLERANCE_SAMPLES
  ) {
    return false;
  }

  return true;
}

/**
 * Finds the single best-matching stroke for a point among eligible strokes so
 * tracing through a vertex/intersection never bleeds onto crossing strokes.
 */
function findBestStrokeMatch(
  geometry: SampledCharacterGeometry,
  point: SvgPoint,
  moveUnit: SvgPoint | null,
  difficulty: DifficultyConfig,
  activeStrokeIndex: number,
  maxForwardByStroke: Int32Array,
  completedFlags: Uint8Array,
  gestureState: GestureValidationState,
): {
  strokeIndex: number;
  closestPoint: SampledPoint;
  distance: number;
  matchesInTolerance: SampledPoint[];
} | null {
  const tolSq = difficulty.tolerance * difficulty.tolerance;
  let bestScore = Number.POSITIVE_INFINITY;
  let bestStrokeIndex = -1;
  let bestPoint: SampledPoint | null = null;
  let bestDist = Number.POSITIVE_INFINITY;

  for (let s = 0; s < geometry.strokes.length; s += 1) {
    if (difficulty.enforceOrder && s > activeStrokeIndex) {
      continue;
    }

    const stroke = geometry.strokes[s];
    let strokeMinDistSq = Number.POSITIVE_INFINITY;
    let strokeBestPt: SampledPoint | null = null;
    let hasUncompletedInTol = false;

    for (const pt of stroke.points) {
      if (
        !isPointDirectionAllowed(
          pt,
          moveUnit,
          maxForwardByStroke[s],
          gestureState,
          difficulty,
        )
      ) {
        continue;
      }

      const dSq = distanceSquared(point, pt);
      if (dSq <= tolSq && completedFlags[pt.id] === 0) {
        hasUncompletedInTol = true;
      }
      if (dSq < strokeMinDistSq) {
        strokeMinDistSq = dSq;
        strokeBestPt = pt;
      }
    }

    if (!strokeBestPt || strokeMinDistSq > tolSq) {
      continue;
    }

    const dist = Math.sqrt(strokeMinDistSq);
    const stickyOffset =
      gestureState.committedStrokeIndex === s ? -STICKY_STROKE_BONUS : 0;
    const uncompletedBonus =
      gestureState.committedStrokeIndex === null && hasUncompletedInTol
        ? -UNCOMPLETED_STROKE_TIE_BONUS
        : 0;
    const alignmentPenalty = moveUnit
      ? (1 -
          Math.abs(moveUnit.x * strokeBestPt.tx + moveUnit.y * strokeBestPt.ty)) *
        ALIGNMENT_PENALTY_WEIGHT
      : 0;
    const score = dist + stickyOffset + uncompletedBonus + alignmentPenalty;

    if (score < bestScore) {
      bestScore = score;
      bestStrokeIndex = s;
      bestPoint = strokeBestPt;
      bestDist = dist;
    }
  }

  if (bestStrokeIndex === -1 || !bestPoint) {
    return null;
  }

  const winningStroke = geometry.strokes[bestStrokeIndex];
  const matchesInTolerance: SampledPoint[] = [];

  for (const pt of winningStroke.points) {
    if (distanceSquared(point, pt) <= tolSq) {
      if (
        isPointDirectionAllowed(
          pt,
          moveUnit,
          maxForwardByStroke[bestStrokeIndex],
          gestureState,
          difficulty,
        )
      ) {
        matchesInTolerance.push(pt);
      }
    }
  }

  return {
    strokeIndex: bestStrokeIndex,
    closestPoint: bestPoint,
    distance: bestDist,
    matchesInTolerance,
  };
}

export type SegmentEvaluationResult = {
  totalDistanceAdded: number;
  validDistanceAdded: number;
  newlyCompletedPoints: number;
  hitStrokeIndex: number | null;
};

/**
 * Evaluates a pointer movement segment (interpolated to avoid gaps during fast
 * dragging) against reference strokes, updating completion flags in place.
 */
export function evaluateMovementSegment(params: {
  geometry: SampledCharacterGeometry;
  from: SvgPoint;
  to: SvgPoint;
  completedFlags: Uint8Array;
  maxForwardByStroke: Int32Array;
  gestureState: GestureValidationState;
  difficulty: DifficultyConfig;
  thresholds?: TracingThresholds;
}): SegmentEvaluationResult {
  const {
    geometry,
    from,
    to,
    completedFlags,
    maxForwardByStroke,
    gestureState,
    difficulty,
    thresholds = DEFAULT_THRESHOLDS,
  } = params;

  const fullDist = euclideanDistance(from, to);
  if (fullDist <= 0) {
    return {
      totalDistanceAdded: 0,
      validDistanceAdded: 0,
      newlyCompletedPoints: 0,
      hitStrokeIndex: null,
    };
  }

  const samples = interpolateSegment(from, to, thresholds.interpolationStep);
  const stepDist = fullDist / samples.length;
  const moveUnit: SvgPoint = {
    x: (to.x - from.x) / fullDist,
    y: (to.y - from.y) / fullDist,
  };

  let validDistanceAdded = 0;
  let newlyCompletedPoints = 0;
  let lastHitStrokeIndex: number | null = null;

  for (const pt of samples) {
    const { activeStrokeIndex } = computeStrokeProgress(
      geometry,
      completedFlags,
      thresholds.strokeUnlockRatio,
    );

    const match = findBestStrokeMatch(
      geometry,
      pt,
      moveUnit,
      difficulty,
      activeStrokeIndex,
      maxForwardByStroke,
      completedFlags,
      gestureState,
    );

    if (!match) {
      continue;
    }

    validDistanceAdded += stepDist;
    lastHitStrokeIndex = match.strokeIndex;
    if (gestureState.committedStrokeIndex !== match.strokeIndex) {
      gestureState.committedStrokeIndex = match.strokeIndex;
      gestureState.maxMatchedPointIndex = match.closestPoint.pointIndex;
    } else if (
      gestureState.maxMatchedPointIndex === null ||
      match.closestPoint.pointIndex > gestureState.maxMatchedPointIndex
    ) {
      gestureState.maxMatchedPointIndex = match.closestPoint.pointIndex;
    }

    for (const matchedPt of match.matchesInTolerance) {
      if (matchedPt.pointIndex > maxForwardByStroke[matchedPt.strokeIndex]) {
        maxForwardByStroke[matchedPt.strokeIndex] = matchedPt.pointIndex;
      }
      if (completedFlags[matchedPt.id] === 0) {
        completedFlags[matchedPt.id] = 1;
        newlyCompletedPoints += 1;
      }
    }
  }

  return {
    totalDistanceAdded: fullDist,
    validDistanceAdded,
    newlyCompletedPoints,
    hitStrokeIndex: lastHitStrokeIndex,
  };
}
