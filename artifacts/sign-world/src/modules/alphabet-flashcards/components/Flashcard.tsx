import { motion } from 'framer-motion';
import { RotateCcw, RotateCw } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { Flashcard as FlashcardData } from '../data/flashcards';

const CARD_COLORS = [
  '#ffe8b8', '#dff4ff', '#f9e0e8', '#e3f4d6', '#eee5ff', '#ffe4d5',
];

type FlashcardProps = {
  card: FlashcardData;
  index: number;
  flipped: boolean;
  onFlip: () => void;
};

/* Springy 3D flip - the "FlipRecall feel": overshoots slightly then settles. */
const flipTransition = {
  type: 'spring' as const,
  stiffness: 340,
  damping: 24,
  mass: 1,
};

/* Staggered pop-in for the back-face content. */
const popTransition = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 26,
  mass: 0.9,
};

const containerVariants = {
  flipped: { rotateY: 180 },
  unflipped: { rotateY: 0 },
};

export function Flashcard({ card, index, flipped, onFlip }: FlashcardProps) {
  const cardStyle = {
    '--flashcard-color': CARD_COLORS[index % CARD_COLORS.length],
  } as CSSProperties;

  return (
    <button
      aria-label={flipped ? `Show letter ${card.letter}` : `Flip card ${card.letter} to reveal its picture`}
      aria-pressed={flipped}
      className="sw-flashcard"
      data-testid="flashcard"
      onClick={onFlip}
      style={cardStyle}
      type="button"
    >
      <motion.span
        className="sw-flashcard-inner"
        initial="unflipped"
        animate={flipped ? 'flipped' : 'unflipped'}
        variants={containerVariants}
        transition={flipTransition}
        style={{ transformStyle: 'preserve-3d' as const }}
      >
        <motion.span
          aria-hidden={flipped}
          className="sw-flashcard-face sw-flashcard-front"
        >
          {card.signImage && (
            <img
              alt={`Indian Sign Language sign for the letter ${card.letter}`}
              className="sw-flashcard-sign"
              src={card.signImage}
            />
          )}
          <span className="sw-flashcard-letter">{card.letter}</span>
          <span className="sw-flashcard-lowercase">{card.letter.toLowerCase()}</span>
          <span className="sw-flashcard-hint">
            <RotateCw aria-hidden="true" size={17} /> Tap to flip
          </span>
        </motion.span>
        <motion.span
          aria-hidden={!flipped}
          className="sw-flashcard-face sw-flashcard-back"
        >
          <motion.img
            alt={card.word}
            className="sw-flashcard-image"
            initial={{ opacity: 0, scale: 0.78, rotate: -5 }}
            animate={{
              opacity: flipped ? 1 : 0,
              scale: flipped ? 1 : 0.78,
              rotate: flipped ? 0 : -5,
            }}
            transition={{ ...popTransition, delay: flipped ? 0.2 : 0 }}
            src={card.image}
          />
          <motion.span
            className="sw-flashcard-word"
            initial={{ opacity: 0, scale: 0.92, y: 10 }}
            animate={{
              opacity: flipped ? 1 : 0,
              scale: flipped ? 1 : 0.92,
              y: flipped ? 0 : 10,
            }}
            transition={{ ...popTransition, delay: flipped ? 0.34 : 0 }}
          >
            {card.word}
          </motion.span>
          <span className="sw-flashcard-hint">
            <RotateCcw aria-hidden="true" size={17} /> Tap to flip back
          </span>
        </motion.span>
      </motion.span>
    </button>
  );
}
