import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getTracingCharacterById,
  TRACING_CHARACTERS,
} from '../data/characters.ts';
import {
  buildCompletedRunsPath,
  euclideanDistance,
  interpolateSegment,
} from '../lib/geometry.ts';
import { getSampledCharacterGeometry } from '../lib/path-sampling.ts';
import {
  calculateAccuracy,
  calculateCoverage,
  isTracingThresholdMet,
} from '../lib/progress.ts';
import {
  computeStrokeProgress,
  createGestureValidationState,
  DEFAULT_THRESHOLDS,
  DIFFICULTY_CONFIGS,
  evaluateMovementSegment,
} from '../lib/validation.ts';
import type { SampledStroke } from '../types/tracing.ts';

function createBlankState(pointCount: number, strokeCount: number) {
  return {
    completedFlags: new Uint8Array(pointCount),
    maxForwardByStroke: new Int32Array(strokeCount).fill(-1),
  };
}

function traceSampledStroke(
  stroke: SampledStroke,
  geom: ReturnType<typeof getSampledCharacterGeometry>,
  completedFlags: Uint8Array,
  maxForwardByStroke: Int32Array,
  difficulty: (typeof DIFFICULTY_CONFIGS)['beginner'],
) {
  let totalDist = 0;
  let validDist = 0;
  const gesture = createGestureValidationState();

  for (let i = 1; i < stroke.points.length; i += 1) {
    const res = evaluateMovementSegment({
      geometry: geom,
      from: { x: stroke.points[i - 1].x, y: stroke.points[i - 1].y },
      to: { x: stroke.points[i].x, y: stroke.points[i].y },
      completedFlags,
      maxForwardByStroke,
      gestureState: gesture,
      difficulty,
    });
    totalDist += res.totalDistanceAdded;
    validDist += res.validDistanceAdded;
  }

  return { totalDist, validDist };
}

test('Registry contains all 26 uppercase letters A-Z with valid normalized geometry', () => {
  const expected = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  assert.deepEqual(
    TRACING_CHARACTERS.map((c) => c.id),
    expected,
  );

  for (const char of TRACING_CHARACTERS) {
    assert.equal(char.display, char.id);
    assert.equal(char.viewBox, '0 0 240 240');
    assert.ok(char.strokes.length >= 1, `${char.id} must have >= 1 stroke`);

    const geom = getSampledCharacterGeometry(char, 4);
    assert.ok(geom.totalPoints >= 25, `${char.id} sampled points check`);

    for (const stroke of geom.strokes) {
      assert.ok(stroke.totalLength > 30, `${stroke.id} length must be > 30`);
      const first = stroke.points[0];
      const last = stroke.points[stroke.points.length - 1];
      assert.ok(
        euclideanDistance(first, stroke.start) < 2,
        `${stroke.id} start point matches sampled path`,
      );
      assert.ok(
        euclideanDistance(last, stroke.end) < 2,
        `${stroke.id} end point matches sampled path`,
      );

      for (const pt of stroke.points) {
        assert.ok(
          pt.x >= 20 && pt.x <= 220 && pt.y >= 20 && pt.y <= 220,
          `${stroke.id} point (${pt.x}, ${pt.y}) stays inside normalized pad`,
        );
      }
    }

    // Verify stroke order badges do not collide on multi-stroke characters.
    for (let i = 0; i < char.strokes.length; i += 1) {
      for (let j = i + 1; j < char.strokes.length; j += 1) {
        const posA = char.strokes[i].indicatorPos ?? char.strokes[i].start;
        const posB = char.strokes[j].indicatorPos ?? char.strokes[j].start;
        assert.ok(
          euclideanDistance(posA, posB) >= 24,
          `${char.id} badges ${char.strokes[i].id} & ${char.strokes[j].id} overlap`,
        );
      }
    }
  }
});

// Individual full-lifecycle validation tests for every letter A through Z
for (const char of TRACING_CHARACTERS) {
  test(`Letter ${char.id}: off-path rejection, duplicate guard, Beginner & Advanced completion`, () => {
    const geom = getSampledCharacterGeometry(char, 4);

    // 1. Off-path corner scribble must be rejected
    {
      const { completedFlags, maxForwardByStroke } = createBlankState(
        geom.totalPoints,
        geom.strokes.length,
      );
      const res = evaluateMovementSegment({
        geometry: geom,
        from: { x: 8, y: 8 },
        to: { x: 8, y: 232 },
        completedFlags,
        maxForwardByStroke,
        gestureState: createGestureValidationState(),
        difficulty: DIFFICULTY_CONFIGS.beginner,
      });
      assert.equal(res.newlyCompletedPoints, 0);
      assert.equal(res.validDistanceAdded, 0);
      assert.equal(calculateAccuracy(res.validDistanceAdded, res.totalDistanceAdded), 0);
    }

    // 2. Complete all strokes in Beginner mode + verify duplicate tracing adds 0 points
    {
      const { completedFlags, maxForwardByStroke } = createBlankState(
        geom.totalPoints,
        geom.strokes.length,
      );
      let totalDist = 0;
      let validDist = 0;

      for (const stroke of geom.strokes) {
        const { totalDist: td, validDist: vd } = traceSampledStroke(
          stroke,
          geom,
          completedFlags,
          maxForwardByStroke,
          DIFFICULTY_CONFIGS.beginner,
        );
        totalDist += td;
        validDist += vd;
      }

      const { completedPointCount } = computeStrokeProgress(geom, completedFlags);
      const coverage = calculateCoverage(completedPointCount, geom.totalPoints);
      const accuracy = calculateAccuracy(validDist, totalDist);
      assert.equal(coverage, 100);
      assert.ok(accuracy > 99.5, `${char.id} Beginner accuracy ${accuracy}`);
      assert.equal(isTracingThresholdMet(coverage, accuracy, DEFAULT_THRESHOLDS), true);

      // Re-tracing stroke 0 should add zero unique points
      const repeat = traceSampledStroke(
        geom.strokes[0],
        geom,
        completedFlags,
        maxForwardByStroke,
        DIFFICULTY_CONFIGS.beginner,
      );
      assert.ok(repeat.totalDist > 0);
      assert.equal(
        computeStrokeProgress(geom, completedFlags).completedPointCount,
        completedPointCount,
      );
    }

    // 3. Complete all strokes sequentially in strict Advanced mode
    {
      const { completedFlags, maxForwardByStroke } = createBlankState(
        geom.totalPoints,
        geom.strokes.length,
      );
      let totalDist = 0;
      let validDist = 0;

      for (const stroke of geom.strokes) {
        const { totalDist: td, validDist: vd } = traceSampledStroke(
          stroke,
          geom,
          completedFlags,
          maxForwardByStroke,
          DIFFICULTY_CONFIGS.advanced,
        );
        totalDist += td;
        validDist += vd;
      }

      const { completedPointCount } = computeStrokeProgress(geom, completedFlags);
      const coverage = calculateCoverage(completedPointCount, geom.totalPoints);
      const accuracy = calculateAccuracy(validDist, totalDist);
      assert.equal(coverage, 100, `${char.id} Advanced coverage`);
      assert.ok(accuracy >= 98, `${char.id} Advanced accuracy ${accuracy}`);
      assert.equal(isTracingThresholdMet(coverage, accuracy, DEFAULT_THRESHOLDS), true);
    }
  });
}

test('Spatial glow isolation on tricky shapes (B, E, G, K, O, Q, R, S, X)', () => {
  // B: tracing only upper curve B-2 keeps B-1 and B-3 dark
  {
    const geom = getSampledCharacterGeometry(getTracingCharacterById('B'), 4);
    const { completedFlags, maxForwardByStroke } = createBlankState(
      geom.totalPoints,
      geom.strokes.length,
    );
    traceSampledStroke(
      geom.strokes[1],
      geom,
      completedFlags,
      maxForwardByStroke,
      DIFFICULTY_CONFIGS.beginner,
    );
    const runs = geom.strokes.map((s) =>
      buildCompletedRunsPath(s.points, completedFlags),
    );
    assert.equal(runs[0], '', 'B-1 stem should stay unlit when tracing B-2');
    assert.ok(runs[1].length > 0, 'B-2 upper curve should illuminate');
    assert.equal(runs[2], '', 'B-3 lower curve should stay unlit when tracing B-2');
  }

  // E: tracing only vertical stem E-1 keeps bars dark
  {
    const geom = getSampledCharacterGeometry(getTracingCharacterById('E'), 4);
    const { completedFlags, maxForwardByStroke } = createBlankState(
      geom.totalPoints,
      geom.strokes.length,
    );
    traceSampledStroke(
      geom.strokes[0],
      geom,
      completedFlags,
      maxForwardByStroke,
      DIFFICULTY_CONFIGS.beginner,
    );
    const runs = geom.strokes.map((s) =>
      buildCompletedRunsPath(s.points, completedFlags),
    );
    assert.ok(runs[0].length > 0);
    assert.equal(runs[1], '');
    assert.equal(runs[2], '');
    assert.equal(runs[3], '');
  }

  // G: tracing partial curve leaves inner bar G-2 dark
  {
    const geom = getSampledCharacterGeometry(getTracingCharacterById('G'), 4);
    const { completedFlags, maxForwardByStroke } = createBlankState(
      geom.totalPoints,
      geom.strokes.length,
    );
    const partialStroke = {
      ...geom.strokes[0],
      points: geom.strokes[0].points.slice(
        0,
        Math.floor(geom.strokes[0].points.length * 0.5),
      ),
    };
    traceSampledStroke(
      partialStroke,
      geom,
      completedFlags,
      maxForwardByStroke,
      DIFFICULTY_CONFIGS.beginner,
    );
    const progress = computeStrokeProgress(geom, completedFlags);
    assert.ok(progress.strokeProgress[0].ratio < 0.7);
    assert.equal(progress.strokeProgress[1].completedPoints, 0);
  }

  // K: tracing upper arm K-2 does not illuminate stem K-1 or leg K-3
  {
    const geom = getSampledCharacterGeometry(getTracingCharacterById('K'), 4);
    const { completedFlags, maxForwardByStroke } = createBlankState(
      geom.totalPoints,
      geom.strokes.length,
    );
    traceSampledStroke(
      geom.strokes[1],
      geom,
      completedFlags,
      maxForwardByStroke,
      DIFFICULTY_CONFIGS.beginner,
    );
    const runs = geom.strokes.map((s) =>
      buildCompletedRunsPath(s.points, completedFlags),
    );
    assert.equal(runs[0], '', 'K-1 stem should stay unlit');
    assert.ok(runs[1].length > 0, 'K-2 upper kick should illuminate');
    assert.equal(runs[2], '', 'K-3 lower kick should stay unlit');
  }

  // O: tracing half of O illuminates only ~half of the closed loop
  {
    const geom = getSampledCharacterGeometry(getTracingCharacterById('O'), 4);
    const { completedFlags, maxForwardByStroke } = createBlankState(
      geom.totalPoints,
      geom.strokes.length,
    );
    const halfO = {
      ...geom.strokes[0],
      points: geom.strokes[0].points.slice(
        0,
        Math.floor(geom.strokes[0].points.length * 0.5),
      ),
    };
    traceSampledStroke(
      halfO,
      geom,
      completedFlags,
      maxForwardByStroke,
      DIFFICULTY_CONFIGS.beginner,
    );
    const ratio = computeStrokeProgress(geom, completedFlags).strokeProgress[0].ratio;
    assert.ok(ratio > 0.4 && ratio < 0.7, `Half of O ratio was ${ratio}`);
  }

  // Q: tracing oval Q-1 keeps tail Q-2 dark
  {
    const geom = getSampledCharacterGeometry(getTracingCharacterById('Q'), 4);
    const { completedFlags, maxForwardByStroke } = createBlankState(
      geom.totalPoints,
      geom.strokes.length,
    );
    traceSampledStroke(
      geom.strokes[0],
      geom,
      completedFlags,
      maxForwardByStroke,
      DIFFICULTY_CONFIGS.beginner,
    );
    const runs = geom.strokes.map((s) =>
      buildCompletedRunsPath(s.points, completedFlags),
    );
    assert.ok(runs[0].length > 0);
    assert.equal(runs[1], '', 'Q-2 tail must stay unlit when tracing Q-1 oval');
  }

  // R: tracing top loop R-2 keeps stem R-1 and leg R-3 dark
  {
    const geom = getSampledCharacterGeometry(getTracingCharacterById('R'), 4);
    const { completedFlags, maxForwardByStroke } = createBlankState(
      geom.totalPoints,
      geom.strokes.length,
    );
    traceSampledStroke(
      geom.strokes[1],
      geom,
      completedFlags,
      maxForwardByStroke,
      DIFFICULTY_CONFIGS.beginner,
    );
    const runs = geom.strokes.map((s) =>
      buildCompletedRunsPath(s.points, completedFlags),
    );
    assert.equal(runs[0], '');
    assert.ok(runs[1].length > 0);
    assert.equal(runs[2], '');
  }

  // S: tracing upper curve of S does not complete lower curve
  {
    const geom = getSampledCharacterGeometry(getTracingCharacterById('S'), 4);
    const { completedFlags, maxForwardByStroke } = createBlankState(
      geom.totalPoints,
      geom.strokes.length,
    );
    const topS = {
      ...geom.strokes[0],
      points: geom.strokes[0].points.slice(
        0,
        Math.floor(geom.strokes[0].points.length * 0.4),
      ),
    };
    traceSampledStroke(
      topS,
      geom,
      completedFlags,
      maxForwardByStroke,
      DIFFICULTY_CONFIGS.beginner,
    );
    const ratio = computeStrokeProgress(geom, completedFlags).strokeProgress[0].ratio;
    assert.ok(ratio > 0.3 && ratio < 0.6, `Top S ratio was ${ratio}`);
  }

  // X: tracing first diagonal X-1 across center intersection does not illuminate X-2
  {
    const geom = getSampledCharacterGeometry(getTracingCharacterById('X'), 4);
    const { completedFlags, maxForwardByStroke } = createBlankState(
      geom.totalPoints,
      geom.strokes.length,
    );
    traceSampledStroke(
      geom.strokes[0],
      geom,
      completedFlags,
      maxForwardByStroke,
      DIFFICULTY_CONFIGS.beginner,
    );
    const runs = geom.strokes.map((s) =>
      buildCompletedRunsPath(s.points, completedFlags),
    );
    assert.ok(runs[0].length > 0);
    assert.equal(runs[1], '', 'X-2 must remain unlit when tracing X-1');
  }
});

test('Fast movement interpolation produces smooth intermediate steps across long diagonals', () => {
  const steps = interpolateSegment({ x: 54, y: 34 }, { x: 186, y: 202 }, 3);
  assert.ok(steps.length >= 65);
});
