import type { AttemptEvent } from '../types.ts';
import { ALL_LETTERS, statsForLetter } from './analytics.ts';

export type Rng = () => number;

export interface PickOptions {
  /** Letters the teacher assigned: they get a strong boost until finished. */
  assigned?: string[];
  now?: Date;
  rng?: Rng;
}

const DAY_MS = 86_400_000;

/**
 * How much practice a letter needs right now (higher = show sooner).
 *  - never seen        -> medium-high, so new letters are introduced
 *  - weak (low recent accuracy) -> highest
 *  - mastered          -> low, but never zero, so it is still revisited
 *  - not seen for days -> small bonus (spaced repetition)
 *  - assigned by teacher -> big boost
 */
export function practiceWeight(
  letter: string,
  events: AttemptEvent[],
  { assigned = [], now = new Date() }: PickOptions = {},
): number {
  const s = statsForLetter(letter, events);
  let weight: number;
  if (s.status === 'new') weight = 2.5;
  else {
    // Laplace-smoothed accuracy so one lucky answer does not hide a weak sign.
    const smooth = (s.correct + 1) / (s.attempts + 2);
    weight = 0.4 + 5 * (1 - smooth) ** 1.5;
    if (s.status === 'mastered') weight = Math.min(weight, 0.5);
    if (s.lastSeen) {
      const days = Math.max(0, (now.getTime() - new Date(s.lastSeen).getTime()) / DAY_MS);
      weight += Math.min(days, 7) * 0.1;
    }
  }
  if (assigned.includes(letter)) weight += 4;
  return weight;
}

/** Share of a round reserved for weak / assigned letters (when the child has any). */
export const PRIORITY_SHARE = 0.4;

function sampleWeighted(
  items: { letter: string; weight: number }[],
  count: number,
  rng: Rng,
): string[] {
  const remaining = [...items];
  const picked: string[] = [];
  while (picked.length < count && remaining.length > 0) {
    const total = remaining.reduce((sum, r) => sum + r.weight, 0);
    let roll = rng() * total;
    let idx = remaining.findIndex((r) => (roll -= r.weight) < 0);
    if (idx === -1) idx = remaining.length - 1;
    picked.push(remaining[idx].letter);
    remaining.splice(idx, 1);
  }
  return picked;
}

/**
 * Picks `count` unique letters. Weak or teacher-assigned letters are guaranteed up to
 * PRIORITY_SHARE of the round (so a few untried letters can never crowd them out);
 * the rest is weighted sampling by practiceWeight.
 */
export function pickAdaptiveLetters(
  pool: string[],
  events: AttemptEvent[],
  count: number,
  options: PickOptions = {},
): string[] {
  const rng = options.rng ?? Math.random;
  const assigned = options.assigned ?? [];
  const weighted = [...new Set(pool)].map((letter) => ({
    letter,
    weight: practiceWeight(letter, events, options),
  }));
  const priority = weighted.filter(
    (w) => assigned.includes(w.letter) || statsForLetter(w.letter, events).status === 'weak',
  );
  const reserved = sampleWeighted(priority, Math.min(priority.length, Math.ceil(count * PRIORITY_SHARE)), rng);
  const rest = weighted.filter((w) => !reserved.includes(w.letter));
  return [...reserved, ...sampleWeighted(rest, count - reserved.length, rng)];
}

export function shuffle<T>(items: T[], rng: Rng = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Wrong answers for a multiple-choice question. Prefers letters this child has
 * previously confused with the target, then fills with random letters.
 */
export function pickDistractors(
  target: string,
  pool: string[],
  events: AttemptEvent[],
  count = 2,
  rng: Rng = Math.random,
): string[] {
  const candidates = pool.filter((l) => l !== target);
  const confused = statsForLetter(target, events).confusedWith.filter((l) => candidates.includes(l));
  const chosen = confused.slice(0, Math.max(0, count - 1)); // keep at least one random option
  const rest = shuffle(candidates.filter((l) => !chosen.includes(l)), rng);
  return [...chosen, ...rest].slice(0, count);
}

export { ALL_LETTERS };
