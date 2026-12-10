import assert from 'node:assert/strict';
import test from 'node:test';
import { summarise, toCsv } from '../lib/report.ts';
import type { Learner } from '../../learner/types.ts';

const at = '2026-12-02T09:00:00.000Z';
const kid: Learner = {
  id: 'k1', name: '=cmd|"x"', createdAt: at, stories: { s: { sceneIndex: 0, completed: true, stars: 3 } },
  assignments: [{ id: 'a', letters: ['B'], note: '', goal: 2, createdAt: '2026-12-01T00:00:00.000Z' }],
  events: [
    { letter: 'B', correct: false, source: 'quiz', at },
    { letter: 'B', correct: false, source: 'quiz', at },
    { letter: 'A', correct: true, source: 'quiz', at },
  ],
};

test('summary finds weak letters, accuracy and open assignments', () => {
  const s = summarise(kid);
  assert.deepEqual(s.weak, ['B']);
  assert.equal(s.attempts, 3);
  assert.equal(Math.round((s.accuracy ?? 0) * 100), 33);
  assert.equal(s.openAssignments, 1);
  assert.equal(s.storiesDone, 1);
});

test('csv has 26 rows per child and neutralises formula injection in names', () => {
  const lines = toCsv([kid]).split('\n');
  assert.equal(lines.length, 27);
  assert.ok(lines[1].startsWith(`"'=cmd|""x"""`));
  assert.ok(lines.find((l) => l.includes(',B,'))?.endsWith('weak,2026-12-02T09:00:00.000Z,yes'));
});
