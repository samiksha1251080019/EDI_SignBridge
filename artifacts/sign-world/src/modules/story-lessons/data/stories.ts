import { MOVING_SIGN_LETTERS } from '../../alphabet-learning/data/alphabet.ts';

export type Scene =
  | { type: 'narrate'; text: string; emoji: string }
  | { type: 'learn'; letter: string; text: string }
  | { type: 'quiz'; letter: string; text: string }
  | { type: 'camera'; letter: string; text: string }
  | { type: 'match'; letters: string[]; text: string }
  | { type: 'finale'; text: string; emoji: string };

export interface Story {
  id: string;
  title: string;
  emoji: string;
  blurb: string;
  /** Flashcard picture shown while learning each letter. */
  words: Record<string, { word: string; image: string }>;
  scenes: Scene[];
}

interface Beat {
  letter: string;
  word: string;
  image: string;
  intro: string;
  learn: string;
}

function build(
  meta: Pick<Story, 'id' | 'title' | 'emoji' | 'blurb'>,
  opening: { text: string; emoji: string },
  beats: Beat[],
  matchText: string,
  ending: { text: string; emoji: string },
): Story {
  const words: Story['words'] = {};
  const scenes: Scene[] = [{ type: 'narrate', ...opening }];
  for (const b of beats) {
    words[b.letter] = { word: b.word, image: `/media/flashcards/${b.image}` };
    scenes.push({ type: 'narrate', text: b.intro, emoji: '📖' });
    scenes.push({ type: 'learn', letter: b.letter, text: b.learn });
    scenes.push({ type: 'quiz', letter: b.letter, text: `Which letter is the sign for “${b.word}”?` });
    // H, J and Y are moving signs: a still hand-shape check cannot judge them.
    if (!MOVING_SIGN_LETTERS.has(b.letter)) {
      scenes.push({ type: 'camera', letter: b.letter, text: `Your turn! Sign “${b.letter}” for the camera.` });
    }
  }
  scenes.push({ type: 'match', letters: beats.map((b) => b.letter), text: matchText });
  scenes.push({ type: 'finale', ...ending });
  return { ...meta, words, scenes };
}

export const STORIES: Story[] = [
  build(
    { id: 'milo-picnic', title: 'Milo’s Picnic', emoji: '🐭', blurb: 'Help Milo the mouse pack a picnic: A, B, C, D.' },
    { text: 'Milo the mouse is going on a picnic. Can you help him pack his basket by signing?', emoji: '🧺' },
    [
      { letter: 'A', word: 'Apple', image: 'apple.png', intro: 'First, Milo picks a shiny red apple from the tree.', learn: 'A is for Apple. Look carefully, then copy the sign.' },
      { letter: 'B', word: 'Ball', image: 'ball.png', intro: 'Next, Milo packs his bouncy ball for a game.', learn: 'B is for Ball. Watch the hands and try it too.' },
      { letter: 'C', word: 'Cat', image: 'cat.png', intro: 'A friendly cat wants to come along!', learn: 'C is for Cat. Curl your hand like the picture.' },
      { letter: 'D', word: 'Dog', image: 'dog.png', intro: 'And the cat’s best friend, a dog, runs up too.', learn: 'D is for Dog. Copy the shape you see.' },
    ],
    'The basket is full! Match each sign to its letter to close the lid.',
    { text: 'Milo, the cat and the dog share the apple and play ball. What a happy picnic!', emoji: '🎉' },
  ),
  build(
    { id: 'zara-zoo', title: 'Zara’s Zoo Day', emoji: '🦓', blurb: 'Visit the zoo with Zara: L, T, Z, E.' },
    { text: 'Zara is visiting the zoo today. Which animals will she meet?', emoji: '🎟️' },
    [
      { letter: 'L', word: 'Lion', image: 'lion.png', intro: 'A big, fluffy lion gives a mighty roar.', learn: 'L is for Lion. Make the L shape with your hand.' },
      { letter: 'T', word: 'Tiger', image: 'tiger.png', intro: 'Behind the lion, a stripy tiger sneaks past.', learn: 'T is for Tiger. Look closely at the fingers.' },
      { letter: 'Z', word: 'Zebra', image: 'zebra.png', intro: 'Zara’s favourite animal has black and white stripes.', learn: 'Z is for Zebra. Trace the zig-zag sign.' },
      { letter: 'E', word: 'Elephant', image: 'elephant.png', intro: 'Last, a huge elephant waves its trunk hello.', learn: 'E is for Elephant. Copy the hands carefully.' },
    ],
    'The zoo gate is locked! Match every sign to its letter to open it.',
    { text: 'Zara waves goodbye to all her new animal friends. See you next time!', emoji: '👋' },
  ),
  build(
    { id: 'sunny-kite', title: 'The Sunny Kite Day', emoji: '🪁', blurb: 'A windy day, a van ride and a kite: S, K, U, V.' },
    { text: 'It is a windy day, perfect for flying a kite. But first, the weather!', emoji: '🌤️' },
    [
      { letter: 'S', word: 'Sun', image: 'sun.png', intro: 'The bright sun shines over the hill.', learn: 'S is for Sun. Make the sign you see.' },
      { letter: 'K', word: 'Kite', image: 'kite.png', intro: 'A red kite dances up into the sky.', learn: 'K is for Kite. Check where each finger goes.' },
      { letter: 'U', word: 'Umbrella', image: 'umbrella.png', intro: 'Oh no, a few raindrops! Out comes the umbrella.', learn: 'U is for Umbrella. Copy the sign.' },
      { letter: 'V', word: 'Van', image: 'van.png', intro: 'Time to go home. The van is waiting.', learn: 'V is for Van. Hold your fingers like the picture.' },
    ],
    'Pack up the kite! Match each sign to its letter.',
    { text: 'Everyone climbs into the van, tired and happy after a sunny, windy day.', emoji: '🚐' },
  ),
  build(
    { id: 'yak-hat', title: 'The Yak’s Magic Hat', emoji: '🐂', blurb: 'Signs that move! H, J and Y.' },
    { text: 'A yak has lost its magic hat. These three signs move, so watch the videos closely!', emoji: '🎩' },
    [
      { letter: 'H', word: 'Hat', image: 'hat.png', intro: 'The yak looks everywhere for its hat.', learn: 'H is for Hat. Press play and watch the hands move.' },
      { letter: 'J', word: 'Jug', image: 'jug.png', intro: 'It was hiding next to a big jug of water.', learn: 'J is for Jug. Watch the video, then try it.' },
      { letter: 'Y', word: 'Yak', image: 'yak.png', intro: 'The yak puts the hat on and does a happy dance.', learn: 'Y is for Yak. Watch carefully, the sign moves.' },
    ],
    'Which sign belongs to which letter? Match them all.',
    { text: 'The magic hat is found. The yak is very proud of you!', emoji: '✨' },
  ),
];

export function getStory(id: string): Story | undefined {
  return STORIES.find((s) => s.id === id);
}

/** Scenes that count towards the star rating. */
export const isChallenge = (s: Scene) => s.type === 'quiz' || s.type === 'camera' || s.type === 'match';
