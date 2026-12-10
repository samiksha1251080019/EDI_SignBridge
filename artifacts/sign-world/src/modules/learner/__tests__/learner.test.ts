import assert from 'node:assert/strict';
import test from 'node:test';
import { pickAdaptiveLetters, pickDistractors, practiceWeight } from '../lib/adaptive.ts';
import {
  assignmentProgress,
  pendingAssignedLetters,
  statsForLetter,
  weakLetters,
} from '../lib/analytics.ts';
import type { AttemptEvent } from '../types.ts';

const ev = (letter: string, correct: boolean, at = '2026-12-01T10:00:00.000Z', chosen?: string): AttemptEvent => ({
  letter, correct, source: 'quiz', at, ...(chosen ? { chosen } : {}),
});

function seeded(seed: number) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
}

test('statuses: new, weak, mastered', () => {
  assert.equal(statsForLetter('A', []).status, 'new');
  const weak = [ev('B', false), ev('B', false), ev('B', true)];
  assert.equal(statsForLetter('B', weak).status, 'weak');
  const good = [ev('C', true), ev('C', true), ev('C', true), ev('C', true)];
  assert.equal(statsForLetter('C', good).status, 'mastered');
  assert.equal(statsForLetter('C', good).streak, 4);
});

test('weakLetters lists only attempted weak signs, worst first', () => {
  const events = [ev('B', false), ev('B', false), ev('D', false), ev('D', true), ev('D', false), ev('A', true)];
  assert.deepEqual(weakLetters(events).map((s) => s.letter), ['B', 'D']);
});

test('weak letters get a higher practice weight than mastered ones', () => {
  const events = [
    ...Array.from({ length: 5 }, () => ev('A', true)),
    ...Array.from({ length: 5 }, () => ev('B', false)),
  ];
  assert.ok(practiceWeight('B', events) > practiceWeight('A', events) * 4);
});

test('adaptive picker shows weak signs far more often than mastered signs', () => {
  const events = [
    ...Array.from({ length: 6 }, () => ev('A', true)),
    ...Array.from({ length: 6 }, () => ev('B', false)),
  ];
  const rng = seeded(7);
  let weakFirst = 0;
  for (let i = 0; i < 400; i += 1) {
    if (pickAdaptiveLetters(['A', 'B'], events, 1, { rng })[0] === 'B') weakFirst += 1;
  }
  assert.ok(weakFirst > 300, `expected B in most rounds, got ${weakFirst}/400`);
});

test('adaptive picker returns unique letters and respects count', () => {
  const picked = pickAdaptiveLetters('ABCDEFGH'.split(''), [], 5, { rng: seeded(3) });
  assert.equal(picked.length, 5);
  assert.equal(new Set(picked).size, 5);
});

test('assigned letters are boosted', () => {
  assert.ok(practiceWeight('Q', [], { assigned: ['Q'] }) > practiceWeight('Q', []) + 3);
});

test('distractors prefer letters the child confused with the target', () => {
  const events = [ev('M', false, undefined, 'N'), ev('M', false, undefined, 'N')];
  const d = pickDistractors('M', 'ABCMNOP'.split(''), events, 2, seeded(1));
  assert.ok(d.includes('N'));
  assert.ok(!d.includes('M'));
  assert.equal(d.length, 2);
});

test('assignment progress only counts correct answers after it was created', () => {
  const a = { id: 'x', letters: ['A', 'B'], note: '', goal: 2, createdAt: '2026-12-05T00:00:00.000Z' };
  const events = [
    ev('A', true, '2026-12-01T00:00:00.000Z'), // before the assignment: ignored
    ev('A', true, '2026-12-06T00:00:00.000Z'),
    ev('A', true, '2026-12-07T00:00:00.000Z'),
    ev('B', true, '2026-12-07T00:00:00.000Z'),
  ];
  const p = assignmentProgress(a, events);
  assert.deepEqual(p.map((x) => [x.letter, x.correct, x.done]), [['A', 2, true], ['B', 1, false]]);
  assert.deepEqual(pendingAssignedLetters({ assignments: [a], events }), ['B']);
});

test('weak and assigned letters are guaranteed a share of every round', () => {
  const events = Array.from({ length: 6 }, () => ev('Q', false));
  const pool = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  for (let i = 0; i < 100; i += 1) {
    assert.ok(pickAdaptiveLetters(pool, events, 10, { rng: seeded(i + 1) }).includes('Q'));
    assert.ok(pickAdaptiveLetters(pool, [], 10, { assigned: ['Z'], rng: seeded(i + 1) }).includes('Z'));
  }
});
