/** A MediaPipe landmark in "height units": x and z already multiplied by width/height. */
export type Point = [number, number, number];
export type Hand = Point[]; // 21 landmarks

export interface SignFeatures {
  handCount: 1 | 2;
  /** Per hand: 21 points, wrist at origin, scaled by palm size. Hands sorted left→right in the image. */
  shapes: Point[][];
  /** Wrist-to-wrist offset of hand 2 relative to hand 1 (palm-size units). Only for two hands. */
  offset: [number, number] | null;
}

const WRIST = 0;
const MIDDLE_MCP = 9;

const dist = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

function normaliseHand(hand: Hand): { shape: Point[]; scale: number } {
  const wrist = hand[WRIST];
  const scale = Math.max(dist(wrist, hand[MIDDLE_MCP]), 1e-6);
  return {
    shape: hand.map((p) => [(p[0] - wrist[0]) / scale, (p[1] - wrist[1]) / scale, (p[2] - wrist[2]) / scale] as Point),
    scale,
  };
}

/** Convert raw detections (any order, 1–2 hands) into comparable features. */
export function extractFeatures(hands: Hand[]): SignFeatures | null {
  const valid = hands.filter((h) => h.length === 21).slice(0, 2);
  if (valid.length === 0) return null;
  const sorted = [...valid].sort((a, b) => a[WRIST][0] - b[WRIST][0]);
  const norm = sorted.map(normaliseHand);
  const offset: [number, number] | null =
    sorted.length === 2
      ? [
          (sorted[1][WRIST][0] - sorted[0][WRIST][0]) / norm[0].scale,
          (sorted[1][WRIST][1] - sorted[0][WRIST][1]) / norm[0].scale,
        ]
      : null;
  return { handCount: sorted.length as 1 | 2, shapes: norm.map((n) => n.shape), offset };
}

/** Depth from a webcam is noisy, so it counts less than x/y. */
const Z_WEIGHT = 0.4;

function shapeDistance(a: Point[], b: Point[]): number {
  let sum = 0;
  for (let i = 0; i < 21; i += 1) {
    const dx = a[i][0] - b[i][0];
    const dy = a[i][1] - b[i][1];
    const dz = (a[i][2] - b[i][2]) * Z_WEIGHT;
    sum += dx * dx + dy * dy + dz * dz;
  }
  return Math.sqrt(sum / 21);
}

/** Added when the number of visible hands differs from the reference. */
export const HAND_COUNT_PENALTY = 0.35;
const OFFSET_WEIGHT = 0.25;

/** Lower = more similar. 0 means identical. */
export function featureDistance(q: SignFeatures, r: SignFeatures): number {
  if (q.handCount === r.handCount) {
    if (q.handCount === 1) return shapeDistance(q.shapes[0], r.shapes[0]);
    const d1 = shapeDistance(q.shapes[0], r.shapes[0]);
    const d2 = shapeDistance(q.shapes[1], r.shapes[1]);
    const off = Math.hypot(q.offset![0] - r.offset![0], q.offset![1] - r.offset![1]);
    return (d1 + d2) / 2 + OFFSET_WEIGHT * Math.min(off, 3);
  }
  // Different number of hands: compare the visible hand to the closest reference hand and penalise.
  const [few, many] = q.handCount < r.handCount ? [q, r] : [r, q];
  const best = Math.min(...many.shapes.map((s) => shapeDistance(few.shapes[0], s)));
  return best + HAND_COUNT_PENALTY;
}
