import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { buildDataset, rankLetters, verifySign, MATCH_DISTANCE, type RawSample } from '../lib/classifier.ts';

const here = new URL('.', import.meta.url);
const reference = JSON.parse(
  readFileSync(new URL('../../../../public/data/isl-landmarks.json', here), 'utf8'),
) as { samples: RawSample[] };
const augmented = JSON.parse(
  readFileSync(new URL('./fixtures/augmented-detections.json', here), 'utf8'),
) as RawSample[];
const dataset = buildDataset(reference.samples);

test('dataset covers the 23 static letters', () => {
  assert.equal(new Set(dataset.samples.map((s) => s.letter)).size, 23);
});

test('augmented re-detections: top-3 accuracy is high', () => {
  let top1 = 0, top3 = 0;
  for (const f of augmented) {
    const ranked = rankLetters(f.hands, dataset).map((r) => r.letter);
    if (ranked[0] === f.letter) top1 += 1;
    if (ranked.slice(0, 3).includes(f.letter)) top3 += 1;
  }
  const n = augmented.length;
  console.log(`top-1 ${(top1 / n * 100).toFixed(1)}%  top-3 ${(top3 / n * 100).toFixed(1)}%  (n=${n})`);
  assert.ok(top3 / n >= 0.85, `top-3 accuracy too low: ${top3 / n}`);
});

test('verifySign accepts the right sign and rejects most wrong targets', () => {
  let accepted = 0, falseAccept = 0, wrongTried = 0;
  for (const f of augmented) {
    if (verifySign(f.letter, f.hands, dataset).match) accepted += 1;
    const wrong = (f.letter.charCodeAt(0) - 65 + 7) % 26;
    const wrongLetter = String.fromCharCode(65 + wrong);
    if (!dataset.samples.some((s) => s.letter === wrongLetter)) continue;
    wrongTried += 1;
    if (verifySign(wrongLetter, f.hands, dataset).match) falseAccept += 1;
  }
  const n = augmented.length;
  console.log(`true-accept ${(accepted / n * 100).toFixed(1)}%  false-accept ${(falseAccept / wrongTried * 100).toFixed(1)}%  threshold ${MATCH_DISTANCE} x leniency`);
  assert.ok(accepted / n >= 0.8);
  assert.ok(falseAccept / wrongTried <= 0.1);
  assert.ok(verifySign('A', [], dataset).distance === null);
});

test('no hands -> no ranking', () => {
  assert.deepEqual(rankLetters([], dataset), []);
});
