import { forwardRef, useCallback, useImperativeHandle, useMemo, useState } from 'react';
import clsx from 'clsx';
import {
  ArrowRight,
  CheckCircle,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { Link } from 'wouter';
import type { Flashcard } from '@/modules/alphabet-flashcards/data/flashcards';
import {
  buildOptions,
  pickQuizQuestions,
  QUESTIONS_PER_ROUND,
} from '../data/quiz';

type Option = { letter: string; correct: boolean };

type QuizStatus = 'playing' | 'results';

type QuizExposed = {
  restart: () => void;
};

export const Quiz = forwardRef<QuizExposed, {}>(function Quiz(_props, ref) {
  const [questions, setQuestions] = useState<Flashcard[]>(() =>
    pickQuizQuestions(QUESTIONS_PER_ROUND)
  );
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [showFeedback, setShowFeedback] = useState(false);
  const [status, setStatus] = useState<QuizStatus>('playing');

  const current = questions[index];
  const options = useMemo(
    () => (current ? buildOptions(current.letter) : []),
    [current?.letter]
  );
  const answered = index + 1;
  const progress = (answered / QUESTIONS_PER_ROUND) * 100;

  const isCorrect = selected === current?.letter;

  const handleSelect = useCallback(
    (letter: string) => {
      if (showFeedback || !current) return;
      setSelected(letter);
      setShowFeedback(true);
      if (letter === current.letter) {
        setScore((s) => s + 1);
      }
    },
    [current, showFeedback]
  );

  const handleNext = useCallback(() => {
    setSelected(null);
    setShowFeedback(false);
    if (index >= questions.length - 1) {
      setStatus('results');
    } else {
      setIndex((i) => i + 1);
    }
  }, [index, questions.length]);

  const handleRestart = useCallback(() => {
    setQuestions(pickQuizQuestions(QUESTIONS_PER_ROUND));
    setIndex(0);
    setSelected(null);
    setShowFeedback(false);
    setScore(0);
    setStatus('playing');
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      restart: handleRestart,
    }),
    []
  );

  if (status === 'results') {
    return (
      <section className="sw-shell sw-quiz-page sw-quiz-results">
        <div className="sw-quiz-header">
          <h2 className="sw-quiz-title">Quiz complete!</h2>
          <p className="sw-quiz-subtitle">
            You scored <span className="sw-quiz-score">{score}</span> out of{' '}
            <span className="sw-quiz-score">{QUESTIONS_PER_ROUND}</span>.
          </p>
        </div>

        <div className="sw-quiz-result-card">
          <div
            className={clsx('sw-quiz-result-badge', {
              'sw-quiz-badge-perfect': score === QUESTIONS_PER_ROUND,
              'sw-quiz-badge-good':
                score >= QUESTIONS_PER_ROUND / 2 &&
                score < QUESTIONS_PER_ROUND,
              'sw-quiz-badge-keep-going': score < QUESTIONS_PER_ROUND / 2,
            })}
          >
            {score === QUESTIONS_PER_ROUND
              ? 'Perfect!'
              : score >= QUESTIONS_PER_ROUND / 2
                ? 'Great job!'
                : 'Keep going!'}
          </div>
          <p className="sw-quiz-result-note">
            Keep practising the signs and you'll know the whole alphabet.
          </p>

          <div className="sw-quiz-actions">
            <button
              className="sw-button sw-quiz-button"
              onClick={handleRestart}
              type="button"
            >
              <RefreshCw aria-hidden="true" size={17} /> Try again
            </button>
            <Link className="sw-button sw-button-secondary sw-quiz-button" href="/flashcards">
              Go to Flashcards <ArrowRight aria-hidden="true" size={17} />
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="sw-shell sw-quiz-page sw-quiz-playing">
      <div className="sw-quiz-header">
        <div className="sw-quiz-meta">
          <span className="sw-quiz-eyebrow">Sign Quiz</span>
          <h2 className="sw-quiz-title">Which letter is this?</h2>
          <p className="sw-quiz-progress-text">
            {answered} of {QUESTIONS_PER_ROUND}
          </p>
        </div>
        <div className="sw-quiz-progress">
          <div className="sw-quiz-progress-label">
            <span>{answered} of {QUESTIONS_PER_ROUND}</span>
            <span className="sw-quiz-score">{score} correct</span>
          </div>
          <div className="sw-quiz-track">
            <div
              className="sw-quiz-fill"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      <div className="sw-quiz-card">
        {current && current.signImage && (
          <div className="sw-quiz-sign">
            <img
              alt={`Indian Sign Language sign for the letter ${current.letter}`}
              className="sw-quiz-sign-image"
              src={current.signImage}
            />
            <span className="sw-quiz-letter-reveal">
              {showFeedback ? current.letter : null}
            </span>
          </div>
        )}

        <form
          className="sw-quiz-options"
          onSubmit={(e) => e.preventDefault()}
        >
          {options.map((option) => (
            <button
              key={option.letter}
              className={clsx('sw-quiz-option', {
                'sw-quiz-option-selected':
                  !showFeedback && selected === option.letter,
                'sw-quiz-option-correct':
                  showFeedback && option.correct,
                'sw-quiz-option-wrong':
                  showFeedback && selected === option.letter && !option.correct,
              })}
              disabled={showFeedback}
              onClick={() => handleSelect(option.letter)}
              type="button"
            >
              {option.letter}
              {showFeedback && option.correct && (
                <CheckCircle aria-hidden="true" size={16} className="sw-quiz-option-icon" />
              )}
              {showFeedback &&
                selected === option.letter &&
                !option.correct && (
                  <XCircle aria-hidden="true" size={16} className="sw-quiz-option-icon" />
                )}
            </button>
          ))}
        </form>

        {!showFeedback && (
          <p className="sw-quiz-hint">Tap the letter you think it is.</p>
        )}

        {showFeedback && (
          <div className="sw-quiz-feedback">
            {isCorrect ? (
              <span className="sw-quiz-feedback-text sw-quiz-feedback-correct">
                <CheckCircle aria-hidden="true" size={16} /> Correct! It’s the letter{' '}
                <strong>{current.letter}</strong>.
              </span>
            ) : (
              <span className="sw-quiz-feedback-text sw-quiz-feedback-wrong">
                <XCircle aria-hidden="true" size={16} /> Not quite — it’s the letter{' '}
                <strong>{current.letter}</strong>.
              </span>
            )}
          </div>
        )}

        <div className="sw-quiz-nav">
          <button
            className="sw-button sw-quiz-button"
            disabled={!showFeedback || !current}
            onClick={handleNext}
            type="button"
          >
            {index >= questions.length - 1 ? 'See results' : 'Next'}{' '}
            <ArrowRight aria-hidden="true" size={17} />
          </button>
        </div>
      </div>
    </section>
  );
});
