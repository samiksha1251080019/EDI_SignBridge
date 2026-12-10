import type { Assignment, AttemptEvent, Learner, LetterStats } from '../types.ts';

export const ALL_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

/** Only the most recent attempts per letter describe how the child is doing now. */
export const RECENT_WINDOW = 8;
export const MASTERY_ACCURACY = 0.85;
export const MASTERY_MIN_ATTEMPTS = 3;
export const WEAK_ACCURACY = 0.6;

export function statsForLetter(letter: string, events: AttemptEvent[]): LetterStats {
  const mine = events.filter((e) => e.letter === letter);
  const recent = mine.slice(-RECENT_WINDOW);
  const attempts = recent.length;
  const correct = recent.filter((e) => e.correct).length;
  const accuracy = attempts === 0 ? null : correct / attempts;

  let streak = 0;
  for (let i = mine.length - 1; i >= 0 && mine[i].correct; i -= 1) streak += 1;

  const confusion = new Map<string, number>();
  for (const e of mine) {
    if (!e.correct && e.chosen && e.chosen !== letter) {
      confusion.set(e.chosen, (confusion.get(e.chosen) ?? 0) + 1);
    }
  }
  const confusedWith = [...confusion.entries()].sort((a, b) => b[1] - a[1]).map(([l]) => l);

  let status: LetterStats['status'] = 'learning';
  if (attempts === 0) status = 'new';
  else if (accuracy! >= MASTERY_ACCURACY && attempts >= MASTERY_MIN_ATTEMPTS) status = 'mastered';
  else if (accuracy! < WEAK_ACCURACY) status = 'weak';

  return {
    letter,
    attempts,
    correct,
    accuracy,
    streak,
    lastSeen: mine.length ? mine[mine.length - 1].at : null,
    confusedWith,
    status,
  };
}

export function allLetterStats(events: AttemptEvent[]): LetterStats[] {
  return ALL_LETTERS.map((l) => statsForLetter(l, events));
}

/** Weak signs, worst first. Only letters the child has actually tried. */
export function weakLetters(events: AttemptEvent[], limit = 5): LetterStats[] {
  return allLetterStats(events)
    .filter((s) => s.status === 'weak')
    .sort((a, b) => (a.accuracy ?? 1) - (b.accuracy ?? 1) || b.attempts - a.attempts)
    .slice(0, limit);
}

export function overallAccuracy(events: AttemptEvent[]): number | null {
  if (events.length === 0) return null;
  return events.filter((e) => e.correct).length / events.length;
}

/* ---------------- Assignments ---------------- */

export interface AssignmentProgress {
  letter: string;
  correct: number;
  goal: number;
  done: boolean;
}

export function assignmentProgress(a: Assignment, events: AttemptEvent[]): AssignmentProgress[] {
  return a.letters.map((letter) => {
    const correct = events.filter(
      (e) => e.letter === letter && e.correct && e.at >= a.createdAt,
    ).length;
    return { letter, correct: Math.min(correct, a.goal), goal: a.goal, done: correct >= a.goal };
  });
}

export function isAssignmentDone(a: Assignment, events: AttemptEvent[]): boolean {
  return assignmentProgress(a, events).every((p) => p.done);
}

/** Letters from not-yet-finished assignments that still need practice. */
export function pendingAssignedLetters(learner: Pick<Learner, 'assignments' | 'events'>): string[] {
  const out = new Set<string>();
  for (const a of learner.assignments) {
    for (const p of assignmentProgress(a, learner.events)) if (!p.done) out.add(p.letter);
  }
  return [...out];
}
