import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { FLASHCARDS, shuffleFlashcards } from './flashcards.ts';

test('flashcard data covers A to Z with a local illustration for every letter', () => {
  assert.equal(FLASHCARDS.length, 26);
  assert.equal(FLASHCARDS.map(({ letter }) => letter).join(''), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ');

  for (const card of FLASHCARDS) {
    assert.ok(card.word.length > 0);
    assert.ok(card.image.startsWith('/media/flashcards/'));
    assert.ok(existsSync(resolve(process.cwd(), 'artifacts/sign-world/public', `.${card.image}`)));
    if (card.signImage) {
      assert.ok(card.signImage.startsWith('/media/sign-images/'));
      assert.ok(existsSync(resolve(process.cwd(), 'artifacts/sign-world/public', `.${card.signImage}`)));
    }
  }
});

test('shuffle returns every card once without changing the alphabetical source', () => {
  const shuffled = shuffleFlashcards(FLASHCARDS, () => 0);
  const shuffledLetters = shuffled.map(({ letter }) => letter);

  assert.equal(shuffled.length, 26);
  assert.equal(new Set(shuffledLetters).size, 26);
  assert.notEqual(shuffledLetters.join(''), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  assert.equal(FLASHCARDS.map(({ letter }) => letter).join(''), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ');
});
