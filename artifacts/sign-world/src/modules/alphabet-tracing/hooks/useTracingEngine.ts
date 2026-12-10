import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type {
  CharacterProgressRecord,
  DifficultyLevel,
  DrawnStroke,
  SvgPoint,
  TracingCharacter,
  TracingProgressMap,
  TracingSnapshot,
} from '../types/tracing';
import {
  buildCompletedRunsPath,
  euclideanDistance,
  pointsToSvgPath,
  screenToSvgPoint,
} from '../lib/geometry';
import { getSampledCharacterGeometry } from '../lib/path-sampling';
import {
  calculateAccuracy,
  calculateCoverage,
  isTracingThresholdMet,
  loadTracingProgress,
  saveCharacterCompletion,
} from '../lib/progress';
import {
  computeStrokeProgress,
  createGestureValidationState,
  DEFAULT_THRESHOLDS,
  DIFFICULTY_CONFIGS,
  evaluateMovementSegment,
  type GestureValidationState,
} from '../lib/validation';

const START_DEFER_DISTANCE = 6;

type UseTracingEngineOptions = {
  character: TracingCharacter;
  difficulty: DifficultyLevel;
};

export function useTracingEngine({
  character,
  difficulty,
}: UseTracingEngineOptions) {
  const difficultyConfig = DIFFICULTY_CONFIGS[difficulty];
  const geometry = useMemo(
    () =>
      getSampledCharacterGeometry(character, DEFAULT_THRESHOLDS.sampleSpacing),
    [character],
  );

  const svgRef = useRef<SVGSVGElement | null>(null);
  const livePathRef = useRef<SVGPathElement | null>(null);

  const completedFlagsRef = useRef<Uint8Array>(
    new Uint8Array(geometry.totalPoints),
  );
  const maxForwardByStrokeRef = useRef<Int32Array>(
    new Int32Array(geometry.strokes.length).fill(-1),
  );
  const totalDistanceRef = useRef(0);
  const validDistanceRef = useRef(0);
  const drawnStrokesRef = useRef<DrawnStroke[]>([]);
  const activeStrokePointsRef = useRef<SvgPoint[]>([]);
  const pendingBufferRef = useRef<SvgPoint[]>([]);
  const gestureStateRef = useRef<GestureValidationState>(
    createGestureValidationState(),
  );
  const activePointerIdRef = useRef<number | null>(null);
  const lastPointRef = useRef<SvgPoint | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const hasSavedCompletionRef = useRef(false);
  const lastHintRef = useRef<string | null>(null);

  const [progressMap, setProgressMap] = useState<TracingProgressMap>(() =>
    loadTracingProgress(),
  );

  const buildSnapshot = useCallback((): TracingSnapshot => {
    const { strokeProgress, activeStrokeIndex, completedPointCount } =
      computeStrokeProgress(
        geometry,
        completedFlagsRef.current,
        DEFAULT_THRESHOLDS.strokeUnlockRatio,
      );

    const coverage = calculateCoverage(
      completedPointCount,
      geometry.totalPoints,
    );
    const accuracy = calculateAccuracy(
      validDistanceRef.current,
      totalDistanceRef.current,
    );
    const isCompleted = isTracingThresholdMet(coverage, accuracy, {
      minCoverage: difficultyConfig.minCoverage,
      minAccuracy: difficultyConfig.minAccuracy,
    });

    const completedPathRunsByStroke = geometry.strokes.map((stroke) =>
      isCompleted
        ? stroke.d
        : buildCompletedRunsPath(stroke.points, completedFlagsRef.current),
    );

    let guidanceHint = lastHintRef.current;
    if (isCompleted) {
      guidanceHint = null;
    } else if (
      coverage >= difficultyConfig.minCoverage &&
      accuracy < difficultyConfig.minAccuracy
    ) {
      guidanceHint = `Nice coverage! Tap Reset and trace closely along the dots for ${difficultyConfig.minAccuracy}%+ accuracy.`;
    }

    return {
      coverage,
      accuracy,
      completedPointCount,
      totalPointCount: geometry.totalPoints,
      totalDrawingDistance: totalDistanceRef.current,
      validDrawingDistance: validDistanceRef.current,
      isCompleted,
      activeStrokeIndex,
      strokeProgress,
      completedPathRunsByStroke,
      drawnStrokes: drawnStrokesRef.current,
      guidanceHint,
    };
  }, [difficultyConfig, geometry]);

  const [snapshot, setSnapshot] = useState<TracingSnapshot>(() =>
    buildSnapshot(),
  );

  const syncSnapshotAndSave = useCallback(() => {
    const next = buildSnapshot();
    setSnapshot(next);

    if (next.isCompleted && !hasSavedCompletionRef.current) {
      hasSavedCompletionRef.current = true;
      const updated = saveCharacterCompletion({
        characterId: character.id,
        coverage: next.coverage,
        accuracy: next.accuracy,
        difficulty,
      });
      setProgressMap(updated);
    }
  }, [buildSnapshot, character.id, difficulty]);

  const cancelScheduledFrame = useCallback(() => {
    if (rafIdRef.current !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
  }, []);

  const reset = useCallback(() => {
    cancelScheduledFrame();
    completedFlagsRef.current = new Uint8Array(geometry.totalPoints);
    maxForwardByStrokeRef.current = new Int32Array(
      geometry.strokes.length,
    ).fill(-1);
    totalDistanceRef.current = 0;
    validDistanceRef.current = 0;
    drawnStrokesRef.current = [];
    activeStrokePointsRef.current = [];
    pendingBufferRef.current = [];
    gestureStateRef.current = createGestureValidationState();
    activePointerIdRef.current = null;
    lastPointRef.current = null;
    hasSavedCompletionRef.current = false;
    lastHintRef.current = null;

    if (livePathRef.current) {
      livePathRef.current.setAttribute('d', '');
    }

    setSnapshot(buildSnapshot());
  }, [buildSnapshot, cancelScheduledFrame, geometry]);

  // Reset engine cleanly whenever character or difficulty changes.
  useEffect(() => {
    reset();
  }, [reset]);

  // Clean up animation callbacks on unmount.
  useEffect(() => {
    return () => {
      cancelScheduledFrame();
    };
  }, [cancelScheduledFrame]);

  const scheduleVisualUpdate = useCallback(() => {
    if (rafIdRef.current !== null) return;
    rafIdRef.current = requestAnimationFrame(() => {
      rafIdRef.current = null;
      if (livePathRef.current) {
        livePathRef.current.setAttribute(
          'd',
          pointsToSvgPath(activeStrokePointsRef.current),
        );
      }
      syncSnapshotAndSave();
    });
  }, [syncSnapshotAndSave]);

  const processSegment = useCallback(
    (from: SvgPoint, to: SvgPoint) => {
      const result = evaluateMovementSegment({
        geometry,
        from,
        to,
        completedFlags: completedFlagsRef.current,
        maxForwardByStroke: maxForwardByStrokeRef.current,
        gestureState: gestureStateRef.current,
        difficulty: difficultyConfig,
      });

      totalDistanceRef.current += result.totalDistanceAdded;
      validDistanceRef.current += result.validDistanceAdded;

      if (result.totalDistanceAdded > 0 && result.validDistanceAdded === 0) {
        if (difficultyConfig.enforceOrder) {
          const { activeStrokeIndex } = computeStrokeProgress(
            geometry,
            completedFlagsRef.current,
            DEFAULT_THRESHOLDS.strokeUnlockRatio,
          );
          lastHintRef.current = `Try following stroke ${activeStrokeIndex + 1} in the arrow direction.`;
        } else {
          lastHintRef.current =
            'Stay close to the dotted path to light up the letter.';
        }
      } else if (result.validDistanceAdded > 0) {
        lastHintRef.current = null;
      }
    },
    [difficultyConfig, geometry],
  );

  const flushPendingBuffer = useCallback(() => {
    const buffer = pendingBufferRef.current;
    if (buffer.length < 2) {
      pendingBufferRef.current = [];
      return;
    }

    for (let i = 1; i < buffer.length; i += 1) {
      processSegment(buffer[i - 1], buffer[i]);
    }
    pendingBufferRef.current = [];
  }, [processSegment]);

  const onPointerDown = useCallback(
    (event: ReactPointerEvent<SVGSVGElement>) => {
      if (hasSavedCompletionRef.current) {
        return;
      }
      if (event.pointerType === 'mouse' && event.button !== 0) {
        return;
      }

      const svgEl = svgRef.current;
      if (!svgEl) return;

      const pt = screenToSvgPoint(svgEl, event.clientX, event.clientY);
      if (!pt) return;

      event.preventDefault();

      try {
        svgEl.setPointerCapture(event.pointerId);
      } catch {
        // Ignore if pointer capture is unsupported on synthetic test events.
      }

      activePointerIdRef.current = event.pointerId;
      gestureStateRef.current = createGestureValidationState();
      activeStrokePointsRef.current = [pt];
      pendingBufferRef.current = [pt];
      lastPointRef.current = pt;

      if (livePathRef.current) {
        livePathRef.current.setAttribute('d', pointsToSvgPath([pt]));
      }
    },
    [],
  );

  const onPointerMove = useCallback(
    (event: ReactPointerEvent<SVGSVGElement>) => {
      if (activePointerIdRef.current !== event.pointerId) {
        return;
      }

      const svgEl = svgRef.current;
      if (!svgEl) return;

      const nativeEvt = event.nativeEvent;
      const coalesced =
        typeof nativeEvt.getCoalescedEvents === 'function'
          ? nativeEvt.getCoalescedEvents()
          : [nativeEvt];
      const eventsToProcess = coalesced.length > 0 ? coalesced : [nativeEvt];

      for (const item of eventsToProcess) {
        const pt = screenToSvgPoint(svgEl, item.clientX, item.clientY);
        if (!pt) continue;

        const prev = lastPointRef.current;
        if (!prev) {
          lastPointRef.current = pt;
          continue;
        }

        if (euclideanDistance(prev, pt) < 0.75) {
          continue;
        }

        activeStrokePointsRef.current.push(pt);
        lastPointRef.current = pt;

        // Defer initial segment evaluation briefly at vertices so movement
        // establishes which stroke the student intends to trace.
        if (pendingBufferRef.current.length > 0) {
          pendingBufferRef.current.push(pt);
          const origin = pendingBufferRef.current[0];
          if (euclideanDistance(origin, pt) >= START_DEFER_DISTANCE) {
            flushPendingBuffer();
          }
        } else {
          processSegment(prev, pt);
        }
      }

      scheduleVisualUpdate();
    },
    [flushPendingBuffer, processSegment, scheduleVisualUpdate],
  );

  const finishPointerInteraction = useCallback(
    (event: ReactPointerEvent<SVGSVGElement>) => {
      if (activePointerIdRef.current !== event.pointerId) {
        return;
      }

      const svgEl = svgRef.current;
      if (svgEl) {
        try {
          if (
            typeof svgEl.hasPointerCapture === 'function' &&
            svgEl.hasPointerCapture(event.pointerId)
          ) {
            svgEl.releasePointerCapture(event.pointerId);
          }
        } catch {
          // Ignore safely.
        }
      }

      cancelScheduledFrame();

      if (pendingBufferRef.current.length >= 2) {
        flushPendingBuffer();
      } else {
        pendingBufferRef.current = [];
      }

      const strokePts = activeStrokePointsRef.current;
      if (strokePts.length > 0) {
        drawnStrokesRef.current = [
          ...drawnStrokesRef.current,
          {
            id: `drawn-${Date.now()}-${drawnStrokesRef.current.length}`,
            points: [...strokePts],
          },
        ];
      }

      activeStrokePointsRef.current = [];
      activePointerIdRef.current = null;
      lastPointRef.current = null;

      if (livePathRef.current) {
        livePathRef.current.setAttribute('d', '');
      }

      syncSnapshotAndSave();
    },
    [cancelScheduledFrame, flushPendingBuffer, syncSnapshotAndSave],
  );

  const savedCharacterProgress: CharacterProgressRecord | null =
    progressMap[character.id] ?? null;

  return {
    geometry,
    difficultyConfig,
    snapshot,
    svgRef,
    livePathRef,
    pointerHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: finishPointerInteraction,
      onPointerCancel: finishPointerInteraction,
    },
    reset,
    progressMap,
    savedCharacterProgress,
  };
}
