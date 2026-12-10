import type { SampledPoint, SvgPoint } from '../types/tracing';

export function euclideanDistance(a: SvgPoint, b: SvgPoint): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function distanceSquared(a: SvgPoint, b: SvgPoint): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return dx * dx + dy * dy;
}

/**
 * Subdivides a pointer movement segment into evenly spaced intermediate points
 * so fast dragging does not skip over reference points.
 */
export function interpolateSegment(
  from: SvgPoint,
  to: SvgPoint,
  maxStep: number,
): SvgPoint[] {
  const dist = euclideanDistance(from, to);
  if (dist <= 0) {
    return [];
  }

  const safeStep = Math.max(0.5, maxStep);
  const steps = Math.max(1, Math.ceil(dist / safeStep));
  const points: SvgPoint[] = [];

  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;
    points.push({
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t,
    });
  }

  return points;
}

/**
 * Maps browser client pointer coordinates into the SVG's internal coordinate
 * space using the inverse screen transformation matrix.
 */
export function screenToSvgPoint(
  svg: SVGSVGElement,
  clientX: number,
  clientY: number,
): SvgPoint | null {
  const screenCtm = svg.getScreenCTM();
  if (!screenCtm) {
    return null;
  }

  const inverse = screenCtm.inverse();
  if (typeof DOMPoint !== 'undefined') {
    const transformed = new DOMPoint(clientX, clientY).matrixTransform(inverse);
    return { x: transformed.x, y: transformed.y };
  }

  return {
    x: clientX * inverse.a + clientY * inverse.c + inverse.e,
    y: clientX * inverse.b + clientY * inverse.d + inverse.f,
  };
}

export function pointsToSvgPath(points: readonly SvgPoint[]): string {
  if (points.length === 0) {
    return '';
  }

  if (points.length === 1) {
    const p = points[0];
    return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)} L ${(p.x + 0.01).toFixed(2)} ${p.y.toFixed(1)}`;
  }

  const parts = [`M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`];
  for (let i = 1; i < points.length; i += 1) {
    parts.push(`L ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)}`);
  }
  return parts.join(' ');
}

/**
 * Builds an SVG path string containing only contiguous runs of completed
 * sampled points for a single stroke, avoiding bridging across gaps.
 */
export function buildCompletedRunsPath(
  strokePoints: readonly SampledPoint[],
  completedFlags: Uint8Array,
): string {
  if (strokePoints.length === 0) {
    return '';
  }

  const segments: string[] = [];
  let runStart = -1;

  const flushRun = (startIdx: number, endIdx: number) => {
    if (startIdx < 0 || endIdx < startIdx) return;
    if (startIdx === endIdx) {
      const pt = strokePoints[startIdx];
      segments.push(
        `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)} L ${(pt.x + 0.01).toFixed(2)} ${pt.y.toFixed(1)}`,
      );
      return;
    }

    const parts = [
      `M ${strokePoints[startIdx].x.toFixed(1)} ${strokePoints[startIdx].y.toFixed(1)}`,
    ];
    for (let i = startIdx + 1; i <= endIdx; i += 1) {
      parts.push(
        `L ${strokePoints[i].x.toFixed(1)} ${strokePoints[i].y.toFixed(1)}`,
      );
    }
    segments.push(parts.join(' '));
  };

  for (let i = 0; i < strokePoints.length; i += 1) {
    const isDone = completedFlags[strokePoints[i].id] === 1;
    if (isDone && runStart === -1) {
      runStart = i;
    } else if (!isDone && runStart !== -1) {
      flushRun(runStart, i - 1);
      runStart = -1;
    }
  }

  if (runStart !== -1) {
    flushRun(runStart, strokePoints.length - 1);
  }

  return segments.join(' ');
}
