import {
  allLetterStats,
  assignmentProgress,
  isAssignmentDone,
  overallAccuracy,
  weakLetters,
} from '../../learner/lib/analytics.ts';
import type { Learner } from '../../learner/types.ts';

export interface LearnerSummary {
  id: string;
  name: string;
  attempts: number;
  accuracy: number | null;
  mastered: number;
  tried: number;
  weak: string[];
  lastActive: string | null;
  storiesDone: number;
  openAssignments: number;
}

export function summarise(l: Learner): LearnerSummary {
  const stats = allLetterStats(l.events);
  return {
    id: l.id,
    name: l.name,
    attempts: l.events.length,
    accuracy: overallAccuracy(l.events),
    mastered: stats.filter((s) => s.status === 'mastered').length,
    tried: stats.filter((s) => s.status !== 'new').length,
    weak: weakLetters(l.events, 5).map((s) => s.letter),
    lastActive: l.events.length ? l.events[l.events.length - 1].at : null,
    storiesDone: Object.values(l.stories).filter((s) => s.completed).length,
    openAssignments: l.assignments.filter((a) => !isAssignmentDone(a, l.events)).length,
  };
}

const csvCell = (v: string | number | null) => {
  const s = v === null ? '' : String(v);
  // Neutralise spreadsheet formulas typed into a child's name.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

/** One row per child per letter, easy to pivot in Excel / Sheets. */
export function toCsv(learners: Learner[]): string {
  const rows = [['child', 'letter', 'attempts_recent', 'correct_recent', 'accuracy_pct', 'status', 'last_seen', 'assigned_open']];
  for (const l of learners) {
    const open = new Set(
      l.assignments.flatMap((a) => assignmentProgress(a, l.events).filter((p) => !p.done).map((p) => p.letter)),
    );
    for (const s of allLetterStats(l.events)) {
      rows.push([
        l.name, s.letter, String(s.attempts), String(s.correct),
        s.accuracy === null ? '' : String(Math.round(s.accuracy * 100)),
        s.status, s.lastSeen ?? '', open.has(s.letter) ? 'yes' : 'no',
      ]);
    }
  }
  return rows.map((r) => r.map(csvCell).join(',')).join('\n');
}
