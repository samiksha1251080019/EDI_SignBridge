import { useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Link } from 'wouter';
import { ALPHABET_LETTERS } from '../data/alphabet';
import { AlphabetGrid } from './AlphabetGrid';
import { LetterDisplayCard } from './LetterDisplayCard';
import { SignMediaCard } from './SignMediaCard';

export function AlphabetLessonWorkspace() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const letter = ALPHABET_LETTERS[currentIndex];
  const isFirst = currentIndex === 0;
  const isLast = currentIndex === ALPHABET_LETTERS.length - 1;
  const progress = ((currentIndex + 1) / ALPHABET_LETTERS.length) * 100;

  return (
    <main className="sw-shell sw-learn-page">
      <section className="sw-learn-heading sw-page-in">
        <div>
          <Link className="sw-nav-link" data-testid="link-back-home" href="/">
            <ArrowLeft aria-hidden="true" size={14} /> Back to SignBridge
          </Link>
          <h1 className="sw-learn-title">
            Let’s learn <span>A–Z</span>
          </h1>
        </div>
        <div
          className="sw-progress-wrap"
          aria-label={`Lesson progress: ${currentIndex + 1} of ${ALPHABET_LETTERS.length}`}
        >
          <div className="sw-progress-label">
            <span>Alphabet trail</span>
            <strong data-testid="text-progress">
              {currentIndex + 1} / {ALPHABET_LETTERS.length}
            </strong>
          </div>
          <div
            className="sw-progress-track"
            role="progressbar"
            aria-valuemax={ALPHABET_LETTERS.length}
            aria-valuemin={1}
            aria-valuenow={currentIndex + 1}
          >
            <div className="sw-progress-fill" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </section>

      <section className="sw-lesson-grid" aria-live="polite">
        <LetterDisplayCard letter={letter} />
        <SignMediaCard letter={letter} />
      </section>

      <section className="sw-lesson-details sw-page-in sw-delay-3">
        <div className="sw-controls">
          <button
            aria-label="Go to previous letter"
            className="sw-icon-button"
            data-testid="button-previous"
            disabled={isFirst}
            onClick={() => setCurrentIndex((index) => Math.max(0, index - 1))}
            type="button"
          >
            <ArrowLeft size={17} /> Previous
          </button>
          <button
            aria-label="Go to next letter"
            className="sw-icon-button sw-button-secondary"
            data-testid="button-next"
            disabled={isLast}
            onClick={() =>
              setCurrentIndex((index) =>
                Math.min(ALPHABET_LETTERS.length - 1, index + 1),
              )
            }
            type="button"
          >
            Next <ArrowRight size={17} />
          </button>
        </div>
      </section>

      <AlphabetGrid
        letters={ALPHABET_LETTERS}
        currentLetter={letter}
        onSelectIndex={setCurrentIndex}
      />
    </main>
  );
}
