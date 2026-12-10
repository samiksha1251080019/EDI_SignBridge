import { useState } from 'react';
import { ArrowLeft, ArrowRight, House, RotateCcw, Shuffle } from 'lucide-react';
import { Link } from 'wouter';
import { Flashcard } from '@/modules/alphabet-flashcards/components/Flashcard';
import { FLASHCARDS, shuffleFlashcards } from '@/modules/alphabet-flashcards/data/flashcards';

export default function FlashcardsPage() {
  const [order, setOrder] = useState(FLASHCARDS);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isShuffled, setIsShuffled] = useState(false);

  const currentCard = order[currentIndex];
  const progress = ((currentIndex + 1) / order.length) * 100;

  function goTo(index: number) {
    const safeIndex = Math.max(0, Math.min(index, order.length - 1));
    setCurrentIndex(safeIndex);
    setIsFlipped(false);
  }

  function selectLetter(letter: string) {
    const index = order.findIndex((card) => card.letter === letter);
    if (index >= 0) goTo(index);
  }

  function startShuffle() {
    setOrder(shuffleFlashcards(FLASHCARDS));
    setCurrentIndex(0);
    setIsFlipped(false);
    setIsShuffled(true);
  }

  function restart() {
    setOrder(FLASHCARDS);
    setCurrentIndex(0);
    setIsFlipped(false);
    setIsShuffled(false);
  }

  return (
    <main className="sw-shell sw-flashcards-page">
      <div className="sw-flashcards-heading">
        <div>
          <p className="sw-eyebrow">A little word play</p>
          <h1 className="sw-learn-title">Alphabet <span>Flashcards</span></h1>
          <p className="sw-flashcards-subtitle">Discover a new word with every letter!</p>
        </div>
        <Link className="sw-button sw-button-secondary sw-flashcards-home" data-testid="button-flashcards-home" href="/">
          <House aria-hidden="true" size={18} /> Home
        </Link>
      </div>

      <section aria-label="Alphabet flashcard deck" className="sw-flashcards-deck">
        <div
          aria-label={`Card ${currentIndex + 1} of ${order.length}`}
          aria-valuemax={order.length}
          aria-valuemin={1}
          aria-valuenow={currentIndex + 1}
          className="sw-flashcards-progress"
          role="progressbar"
        >
          <div className="sw-flashcards-progress-label">
            <span>{currentIndex + 1} of {order.length}</span>
            <span>Current letter {currentCard.letter}</span>
          </div>
          <div className="sw-progress-track">
            <div className="sw-progress-fill" style={{ width: `${progress}%` }} />
          </div>
        </div>

        <Flashcard
          card={currentCard}
          flipped={isFlipped}
          index={currentIndex}
          onFlip={() => setIsFlipped((flipped) => !flipped)}
        />

        <div className="sw-flashcards-controls">
          <button className="sw-icon-button" disabled={currentIndex === 0} onClick={() => goTo(currentIndex - 1)} type="button">
            <ArrowLeft aria-hidden="true" size={18} /> Previous
          </button>
          <button className="sw-icon-button" disabled={currentIndex === order.length - 1} onClick={() => goTo(currentIndex + 1)} type="button">
            Next <ArrowRight aria-hidden="true" size={18} />
          </button>
        </div>

        <div className="sw-flashcards-actions">
          <button className="sw-icon-button" onClick={startShuffle} type="button">
            <Shuffle aria-hidden="true" size={17} /> Shuffle
          </button>
          <button className="sw-icon-button" onClick={restart} type="button">
            <RotateCcw aria-hidden="true" size={17} /> Restart
          </button>
        </div>
        <p aria-live="polite" className="sw-flashcards-order">
          {isShuffled ? 'Shuffled order - each letter appears once.' : 'Alphabetical order from A to Z.'}
        </p>
      </section>

      <section aria-labelledby="flashcards-alphabet-title" className="sw-alphabet-section sw-flashcards-alphabet">
        <div className="sw-alphabet-top">
          <h2 className="sw-alphabet-title" id="flashcards-alphabet-title">Choose a letter</h2>
          <span className="sw-alphabet-help">Select any letter to jump to its card</span>
        </div>
        <div className="sw-alphabet-grid">
          {FLASHCARDS.map(({ letter }) => (
            <button
              aria-current={letter === currentCard.letter ? 'true' : undefined}
              aria-label={`Go to letter ${letter}`}
              className={`sw-letter-button ${letter === currentCard.letter ? 'sw-letter-button-active' : ''}`}
              key={letter}
              onClick={() => selectLetter(letter)}
              type="button"
            >
              {letter}
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
