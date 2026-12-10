import { extractFeatures, featureDistance, type Hand, type SignFeatures } from './features.ts';

export interface RawSample {
  letter: string;
  source?: string;
  hands: Hand[];
}

export interface Dataset {
  samples: { letter: string; features: SignFeatures }[];
}

export interface Ranked {
  letter: string;
  distance: number;
}

export function buildDataset(raw: RawSample[]): Dataset {
  const samples: Dataset['samples'] = [];
  for (const s of raw) {
    const features = extractFeatures(s.hands);
    if (features) samples.push({ letter: s.letter.toUpperCase(), features });
  }
  return { samples };
}

/** Nearest-sample distance per letter, best first. */
export function rankLetters(hands: Hand[], dataset: Dataset): Ranked[] {
  const q = extractFeatures(hands);
  if (!q) return [];
  const best = new Map<string, number>();
  for (const s of dataset.samples) {
    const d = featureDistance(q, s.features);
    if (d < (best.get(s.letter) ?? Infinity)) best.set(s.letter, d);
  }
  return [...best.entries()].map(([letter, distance]) => ({ letter, distance })).sort((a, b) => a.distance - b.distance);
}

export interface Verdict {
  /** True when the shown sign is close enough to the target letter. */
  match: boolean;
  distance: number | null;
  /** 0–1, for a "how close are you" meter. */
  closeness: number;
  rank: number | null;
  top: Ranked | null;
}

/** Child-friendly thresholds, tuned in __tests__/classifier.test.ts. */
export const MATCH_DISTANCE = 0.42;
export const MAX_RANK = 3; // target must be among the 3 closest letters
export const FAR_DISTANCE = 1.0;

/** `leniency` scales the pass threshold: 1 = strict, 1.35 = forgiving (default for children). */
export const DEFAULT_LENIENCY = 1.35;

export function verifySign(
  target: string,
  hands: Hand[],
  dataset: Dataset,
  leniency: number = DEFAULT_LENIENCY,
): Verdict {
  const ranked = rankLetters(hands, dataset);
  const idx = ranked.findIndex((r) => r.letter === target.toUpperCase());
  if (idx === -1) return { match: false, distance: null, closeness: 0, rank: null, top: ranked[0] ?? null };
  const distance = ranked[idx].distance;
  const closeness = Math.max(0, Math.min(1, 1 - (distance - MATCH_DISTANCE * 0.5) / (FAR_DISTANCE - MATCH_DISTANCE * 0.5)));
  return {
    match: distance <= MATCH_DISTANCE * leniency && idx < MAX_RANK,
    distance,
    closeness,
    rank: idx + 1,
    top: ranked[0],
  };
}

/** Letters we can verify with a static hand shape (H, J, Y need movement). */
export function verifiableLetters(dataset: Dataset): string[] {
  return [...new Set(dataset.samples.map((s) => s.letter))].sort();
}
