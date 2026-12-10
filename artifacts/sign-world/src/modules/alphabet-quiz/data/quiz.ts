import type { Flashcard } from '../../alphabet-flashcards/data/flashcards.ts';
import { FLASHCARDS } from '../../alphabet-flashcards/data/flashcards.ts';

/* Cards that have a static sign image to quiz on (H, J, Y are moving-sign videos). */
export const QUIZ_CARDS: Flashcard[] = FLASHCARDS.filter((card) => Boolean(card.signImage));

export const QUESTIONS_PER_ROUND = 10;

/* Pick a non-repeating subset of cards for one quiz round. */
export function pickQuizQuestions(count: number = QUESTIONS_PER_ROUND): Flashcard[] {
  const shuffled = [...QUIZ_CARDS].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, shuffled.length));
}

/* Build the multiple-choice options for a question: one correct + two wrong. */
export function buildOptions(correctLetter: string): { letter: string; correct: boolean }[] {
  const wrong = QUIZ_CARDS
    .filter(({ letter }) => letter !== correctLetter)
    .sort(() => Math.random() - 0.5)
    .slice(0, 2)
    .map(({ letter }) => ({ letter, correct: false }));

  const options = [
    { letter: correctLetter, correct: true },
    ...wrong,
  ].sort(() => Math.random() - 0.5);

  return options;
}
