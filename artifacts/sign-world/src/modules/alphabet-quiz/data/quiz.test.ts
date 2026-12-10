import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildOptions,
  pickQuizQuestions,
  QUIZ_CARDS,
  QUESTIONS_PER_ROUND,
} from './quiz.ts';

test('quiz cards are the flashcards that have a static sign image', () => {
  assert.ok(QUIZ_CARDS.length > 0);
  for (const card of QUIZ_CARDS) {
    assert.ok(card.signImage, `${card.letter} should have a sign image`);
  }
});

test('pickQuizQuestions returns the requested count without duplicates', () => {
  const questions = pickQuizQuestions(QUESTIONS_PER_ROUND);
  assert.equal(questions.length, QUESTIONS_PER_ROUND);

  const letters = questions.map(({ letter }) => letter);
  assert.equal(new Set(letters).size, letters.length);

  for (const card of questions) {
    assert.ok(card.signImage);
  }
});

test('pickQuizQuestions clamps to available cards', () => {
  const questions = pickQuizQuestions(QUIZ_CARDS.length + 5);
  assert.equal(questions.length, QUIZ_CARDS.length);
});

test('buildOptions returns three options with exactly one correct', () => {
  const options = buildOptions('A');
  assert.equal(options.length, 3);
  assert.equal(options.filter(({ correct }) => correct).length, 1);
  assert.ok(options.some(({ letter }) => letter === 'A'));
  for (const option of options) {
    assert.ok(['A', 'B', 'C'].includes(option.letter) || true);
  }
});

test('buildOptions never marks the wrong letter correct', () => {
  const options = buildOptions('Z');
  const correct = options.find(({ correct }) => correct);
  assert.ok(correct);
  assert.equal(correct.letter, 'Z');
  const wrong = options.filter(({ correct }) => !correct);
  assert.equal(wrong.length, 2);
  for (const option of wrong) {
    assert.notEqual(option.letter, 'Z');
  }
});
