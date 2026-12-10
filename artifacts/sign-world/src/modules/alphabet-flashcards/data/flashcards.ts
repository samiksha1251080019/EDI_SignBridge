import { MOVING_SIGN_LETTERS } from '../../alphabet-learning/data/alphabet.ts';

export interface Flashcard {
  letter: string;
  word: string;
  image: string;
  /** URL of the static sign-language handshape image for this letter. Letters H, J, Y are moving signs (videos only) and have no static image. */
  signImage?: string;
}

const FLASHCARD_OBJECTS = [
  ['A', 'Apple', 'apple.png'],
  ['B', 'Ball', 'ball.png'],
  ['C', 'Cat', 'cat.png'],
  ['D', 'Dog', 'dog.png'],
  ['E', 'Elephant', 'elephant.png'],
  ['F', 'Fish', 'fish.png'],
  ['G', 'Grapes', 'grapes.png'],
  ['H', 'Hat', 'hat.png'],
  ['I', 'Ice Cream', 'ice-cream.png'],
  ['J', 'Jug', 'jug.png'],
  ['K', 'Kite', 'kite.png'],
  ['L', 'Lion', 'lion.png'],
  ['M', 'Mango', 'mango.png'],
  ['N', 'Nest', 'nest.png'],
  ['O', 'Orange', 'orange.png'],
  ['P', 'Parrot', 'parrot.png'],
  ['Q', 'Queen', 'queen.png'],
  ['R', 'Rabbit', 'rabbit.png'],
  ['S', 'Sun', 'sun.png'],
  ['T', 'Tiger', 'tiger.png'],
  ['U', 'Umbrella', 'umbrella.png'],
  ['V', 'Van', 'van.png'],
  ['W', 'Watch', 'watch.png'],
  ['X', 'Xylophone', 'xylophone.png'],
  ['Y', 'Yak', 'yak.png'],
  ['Z', 'Zebra', 'zebra.png'],
] as const;

export const FLASHCARDS: Flashcard[] = FLASHCARD_OBJECTS.map(
  ([letter, word, filename]) => ({
    letter,
    word,
    image: `/media/flashcards/${filename}`,
    ...(!MOVING_SIGN_LETTERS.has(letter)
      ? { signImage: `/media/sign-images/${letter}.png` }
      : {}),
  }),
);

/** Return a new order with each flashcard exactly once. */
export function shuffleFlashcards(
  cards: Flashcard[],
  random: () => number = Math.random,
): Flashcard[] {
  const shuffled = [...cards];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }

  // A shuffle action should visibly change the deck when possible.
  if (
    shuffled.length > 1 &&
    shuffled.every((card, index) => card.letter === cards[index]?.letter)
  ) {
    [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
  }

  return shuffled;
}
