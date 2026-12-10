import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';
import { Link } from 'wouter';

type SuccessFeedbackProps = {
  isCompleted: boolean;
  characterDisplay: string;
  coverage: number;
  accuracy: number;
  hasNextCharacter: boolean;
  isFinalAlphabet: boolean;
  completedCount: number;
  totalCount: number;
  onNextLetter: () => void;
  onStartOverAtA: () => void;
  onReset: () => void;
};

export function SuccessFeedback({
  isCompleted,
  characterDisplay,
  coverage,
  accuracy,
  hasNextCharacter,
  isFinalAlphabet,
  completedCount,
  totalCount,
  onNextLetter,
  onStartOverAtA,
  onReset,
}: SuccessFeedbackProps) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div aria-live="polite">
      <AnimatePresence>
        {isCompleted ? (
          <motion.section
            animate={
              shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }
            }
            aria-label={
              isFinalAlphabet
                ? 'Alphabet A to Z tracing completion summary'
                : 'Tracing completion feedback'
            }
            className={`sw-success-banner ${isFinalAlphabet ? 'sw-final-completion-banner' : ''}`}
            data-testid="section-success-feedback"
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            initial={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 12, scale: 0.98 }
            }
            transition={{ duration: 0.25, ease: 'easeOut' }}
          >
            <div className="sw-success-main">
              <div className="sw-success-icon-wrap" aria-hidden="true">
                {isFinalAlphabet ? (
                  <Award size={28} />
                ) : (
                  <CheckCircle2 size={28} />
                )}
              </div>
              <div>
                <h2
                  className="sw-success-title"
                  data-testid="text-success-heading"
                >
                  {isFinalAlphabet
                    ? 'Great job! You reached Z!'
                    : 'Great job!'}
                </h2>
                <p className="sw-success-subtitle">
                  {isFinalAlphabet
                    ? `Alphabet Tracing Complete — ${completedCount} of ${totalCount} letters mastered.`
                    : `You traced letter ${characterDisplay} cleanly.`}
                </p>
              </div>
            </div>

            <div className="sw-success-stats">
              <div className="sw-success-stat">
                <span>Completion</span>
                <strong data-testid="text-success-coverage">
                  {Math.round(coverage)}%
                </strong>
              </div>
              <div className="sw-success-stat">
                <span>Accuracy</span>
                <strong data-testid="text-success-accuracy">
                  {Math.round(accuracy)}%
                </strong>
              </div>
            </div>

            <div className="sw-success-actions">
              <button
                className="sw-icon-button"
                data-testid="button-trace-again"
                onClick={onReset}
                type="button"
              >
                <RotateCcw aria-hidden="true" size={16} /> Trace Again
              </button>

              {isFinalAlphabet ? (
                <>
                  <button
                    className="sw-button sw-success-next-btn"
                    data-testid="button-start-over-a"
                    onClick={onStartOverAtA}
                    type="button"
                  >
                    Back to A <ArrowRight aria-hidden="true" size={17} />
                  </button>
                  <Link
                    className="sw-icon-button sw-button-secondary"
                    data-testid="link-go-learn-signs"
                    href="/learn"
                  >
                    <BookOpen aria-hidden="true" size={16} /> Learn ISL Signs
                  </Link>
                </>
              ) : (
                <button
                  aria-label="Go to next letter"
                  className="sw-button sw-success-next-btn"
                  data-testid="button-success-next"
                  disabled={!hasNextCharacter}
                  onClick={onNextLetter}
                  type="button"
                >
                  Next Letter <ArrowRight aria-hidden="true" size={17} />
                </button>
              )}
            </div>
          </motion.section>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
