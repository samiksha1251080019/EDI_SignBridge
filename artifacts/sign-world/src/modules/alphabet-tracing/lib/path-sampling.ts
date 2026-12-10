import type {
  SampledCharacterGeometry,
  SampledPoint,
  SampledStroke,
  SvgPoint,
  TracingCharacter,
} from '../types/tracing';
import { euclideanDistance } from './geometry.ts';

const SVG_NS = 'http://www.w3.org/2000/svg';
const DEFAULT_SAMPLE_SPACING = 4;
const BEZIER_SUBDIVISIONS = 28;

const geometryCache = new Map<string, SampledCharacterGeometry>();

type LinearSegment = {
  from: SvgPoint;
  to: SvgPoint;
  length: number;
};

function cubicBezierPoint(
  p0: SvgPoint,
  p1: SvgPoint,
  p2: SvgPoint,
  p3: SvgPoint,
  t: number,
): SvgPoint {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return {
    x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
    y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
  };
}

function quadraticBezierPoint(
  p0: SvgPoint,
  p1: SvgPoint,
  p2: SvgPoint,
  t: number,
): SvgPoint {
  const u = 1 - t;
  return {
    x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
    y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y,
  };
}

/**
 * Fallback path sampler supporting M, L, H, V, C, S, Q, T, Z commands when
 * running outside a browser DOM (e.g., Node unit tests). In browsers,
 * SVGPathElement.getTotalLength() and getPointAtLength() are always used.
 */
function samplePathFallback(
  d: string,
  spacing: number,
): { totalLength: number; rawPoints: { x: number; y: number; dist: number }[] } {
  const tokens = d.match(/[a-zA-Z]|-?\d*\.?\d+/g) ?? [];
  const segments: LinearSegment[] = [];
  let idx = 0;
  let cmd = '';
  let curr: SvgPoint = { x: 0, y: 0 };
  let startSubpath: SvgPoint = { x: 0, y: 0 };
  let lastCubicCtrl: SvgPoint | null = null;
  let lastQuadCtrl: SvgPoint | null = null;

  const nextNum = () => Number(tokens[idx++] ?? 0);

  const pushPolyline = (pts: SvgPoint[]) => {
    for (let i = 1; i < pts.length; i += 1) {
      const length = euclideanDistance(pts[i - 1], pts[i]);
      if (length > 0) {
        segments.push({ from: pts[i - 1], to: pts[i], length });
      }
    }
  };

  while (idx < tokens.length) {
    const tok = tokens[idx];
    if (/^[a-zA-Z]$/.test(tok)) {
      cmd = tok;
      idx += 1;
      if (cmd === 'Z' || cmd === 'z') {
        const length = euclideanDistance(curr, startSubpath);
        if (length > 0) {
          segments.push({ from: { ...curr }, to: { ...startSubpath }, length });
        }
        curr = { ...startSubpath };
        lastCubicCtrl = null;
        lastQuadCtrl = null;
      }
      continue;
    }

    if (cmd === 'M') {
      curr = { x: nextNum(), y: nextNum() };
      startSubpath = { ...curr };
      cmd = 'L';
      lastCubicCtrl = null;
      lastQuadCtrl = null;
    } else if (cmd === 'L') {
      const target = { x: nextNum(), y: nextNum() };
      pushPolyline([curr, target]);
      curr = target;
      lastCubicCtrl = null;
      lastQuadCtrl = null;
    } else if (cmd === 'H') {
      const target = { x: nextNum(), y: curr.y };
      pushPolyline([curr, target]);
      curr = target;
      lastCubicCtrl = null;
      lastQuadCtrl = null;
    } else if (cmd === 'V') {
      const target = { x: curr.x, y: nextNum() };
      pushPolyline([curr, target]);
      curr = target;
      lastCubicCtrl = null;
      lastQuadCtrl = null;
    } else if (cmd === 'C') {
      const c1 = { x: nextNum(), y: nextNum() };
      const c2 = { x: nextNum(), y: nextNum() };
      const end = { x: nextNum(), y: nextNum() };
      const pts: SvgPoint[] = [curr];
      for (let s = 1; s <= BEZIER_SUBDIVISIONS; s += 1) {
        pts.push(cubicBezierPoint(curr, c1, c2, end, s / BEZIER_SUBDIVISIONS));
      }
      pushPolyline(pts);
      lastCubicCtrl = c2;
      lastQuadCtrl = null;
      curr = end;
    } else if (cmd === 'S') {
      const c1: SvgPoint = lastCubicCtrl
        ? { x: 2 * curr.x - lastCubicCtrl.x, y: 2 * curr.y - lastCubicCtrl.y }
        : curr;
      const c2 = { x: nextNum(), y: nextNum() };
      const end = { x: nextNum(), y: nextNum() };
      const pts: SvgPoint[] = [curr];
      for (let s = 1; s <= BEZIER_SUBDIVISIONS; s += 1) {
        pts.push(cubicBezierPoint(curr, c1, c2, end, s / BEZIER_SUBDIVISIONS));
      }
      pushPolyline(pts);
      lastCubicCtrl = c2;
      lastQuadCtrl = null;
      curr = end;
    } else if (cmd === 'Q') {
      const c1 = { x: nextNum(), y: nextNum() };
      const end = { x: nextNum(), y: nextNum() };
      const pts: SvgPoint[] = [curr];
      for (let s = 1; s <= BEZIER_SUBDIVISIONS; s += 1) {
        pts.push(quadraticBezierPoint(curr, c1, end, s / BEZIER_SUBDIVISIONS));
      }
      pushPolyline(pts);
      lastQuadCtrl = c1;
      lastCubicCtrl = null;
      curr = end;
    } else if (cmd === 'T') {
      const c1: SvgPoint = lastQuadCtrl
        ? { x: 2 * curr.x - lastQuadCtrl.x, y: 2 * curr.y - lastQuadCtrl.y }
        : curr;
      const end = { x: nextNum(), y: nextNum() };
      const pts: SvgPoint[] = [curr];
      for (let s = 1; s <= BEZIER_SUBDIVISIONS; s += 1) {
        pts.push(quadraticBezierPoint(curr, c1, end, s / BEZIER_SUBDIVISIONS));
      }
      pushPolyline(pts);
      lastQuadCtrl = c1;
      lastCubicCtrl = null;
      curr = end;
    } else {
      idx += 1;
    }
  }

  const totalLength = segments.reduce((acc, s) => acc + s.length, 0);
  if (totalLength === 0 || segments.length === 0) {
    return { totalLength: 0, rawPoints: [] };
  }

  const count = Math.max(1, Math.round(totalLength / spacing));
  const rawPoints: { x: number; y: number; dist: number }[] = [];

  const pointAt = (targetDist: number): SvgPoint => {
    let remaining = targetDist;
    for (const seg of segments) {
      if (remaining <= seg.length || seg === segments[segments.length - 1]) {
        const t =
          seg.length === 0 ? 0 : Math.min(1, Math.max(0, remaining / seg.length));
        return {
          x: seg.from.x + (seg.to.x - seg.from.x) * t,
          y: seg.from.y + (seg.to.y - seg.from.y) * t,
        };
      }
      remaining -= seg.length;
    }
    return segments[segments.length - 1].to;
  };

  for (let i = 0; i <= count; i += 1) {
    const dist = (i / count) * totalLength;
    const pt = pointAt(dist);
    rawPoints.push({ x: pt.x, y: pt.y, dist });
  }

  return { totalLength, rawPoints };
}

function sampleSvgPathString(
  d: string,
  spacing: number,
): { totalLength: number; rawPoints: { x: number; y: number; dist: number }[] } {
  if (typeof document !== 'undefined') {
    const pathEl = document.createElementNS(SVG_NS, 'path');
    pathEl.setAttribute('d', d);

    if (
      typeof pathEl.getTotalLength === 'function' &&
      typeof pathEl.getPointAtLength === 'function'
    ) {
      const totalLength = pathEl.getTotalLength();
      if (Number.isFinite(totalLength) && totalLength > 0) {
        const count = Math.max(1, Math.round(totalLength / spacing));
        const rawPoints: { x: number; y: number; dist: number }[] = [];

        for (let i = 0; i <= count; i += 1) {
          const dist = (i / count) * totalLength;
          const pt = pathEl.getPointAtLength(dist);
          rawPoints.push({ x: pt.x, y: pt.y, dist });
        }

        return { totalLength, rawPoints };
      }
    }
  }

  return samplePathFallback(d, spacing);
}

function computeArrowPlacement(
  rawPoints: readonly { x: number; y: number; dist: number }[],
  fallbackStart: SvgPoint,
  fallbackEnd: SvgPoint,
): { arrowPoint: SvgPoint; arrowAngleDeg: number } {
  if (rawPoints.length < 2) {
    const dx = fallbackEnd.x - fallbackStart.x;
    const dy = fallbackEnd.y - fallbackStart.y;
    return {
      arrowPoint: {
        x: (fallbackStart.x + fallbackEnd.x) / 2,
        y: (fallbackStart.y + fallbackEnd.y) / 2,
      },
      arrowAngleDeg: (Math.atan2(dy, dx) * 180) / Math.PI,
    };
  }

  const idx = Math.min(
    rawPoints.length - 2,
    Math.max(0, Math.floor(rawPoints.length * 0.28)),
  );
  const p1 = rawPoints[idx];
  const p2 = rawPoints[Math.min(rawPoints.length - 1, idx + 2)];
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;

  return {
    arrowPoint: { x: p1.x, y: p1.y },
    arrowAngleDeg: (Math.atan2(dy, dx) * 180) / Math.PI,
  };
}

/**
 * Samples and caches canonical SVG stroke paths at consistent distance intervals.
 */
export function getSampledCharacterGeometry(
  character: TracingCharacter,
  spacing = DEFAULT_SAMPLE_SPACING,
): SampledCharacterGeometry {
  const cacheKey = `${character.id}:${spacing}`;
  const cached = geometryCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const allPoints: SampledPoint[] = [];
  const sampledStrokes: SampledStroke[] = [];
  let globalId = 0;

  character.strokes.forEach((stroke, strokeIndex) => {
    const { totalLength, rawPoints } = sampleSvgPathString(stroke.d, spacing);
    const startPointGlobalIndex = globalId;
    const strokePoints: SampledPoint[] = rawPoints.map((raw, pointIndex) => {
      const prevRaw = rawPoints[Math.max(0, pointIndex - 1)];
      const nextRaw = rawPoints[Math.min(rawPoints.length - 1, pointIndex + 1)];
      const tdx = nextRaw.x - prevRaw.x;
      const tdy = nextRaw.y - prevRaw.y;
      const tLen = Math.hypot(tdx, tdy) || 1;

      const pt: SampledPoint = {
        id: globalId,
        strokeId: stroke.id,
        strokeIndex,
        pointIndex,
        x: raw.x,
        y: raw.y,
        tx: tdx / tLen,
        ty: tdy / tLen,
        distanceAlongStroke: raw.dist,
      };
      globalId += 1;
      allPoints.push(pt);
      return pt;
    });

    const endPointGlobalIndex = Math.max(startPointGlobalIndex, globalId - 1);
    const { arrowPoint, arrowAngleDeg } = computeArrowPlacement(
      rawPoints,
      stroke.start,
      stroke.end,
    );

    sampledStrokes.push({
      id: stroke.id,
      order: stroke.order,
      d: stroke.d,
      direction: stroke.direction,
      start: stroke.start,
      end: stroke.end,
      indicatorPos: stroke.indicatorPos ?? stroke.start,
      label: stroke.label,
      totalLength,
      points: strokePoints,
      startPointGlobalIndex,
      endPointGlobalIndex,
      arrowPoint,
      arrowAngleDeg,
    });
  });

  const geometry: SampledCharacterGeometry = {
    character,
    strokes: sampledStrokes,
    points: allPoints,
    totalPoints: allPoints.length,
  };

  geometryCache.set(cacheKey, geometry);
  return geometry;
}

export function clearGeometryCache(): void {
  geometryCache.clear();
}
