import { useRef } from 'react';
import { House, RefreshCw } from 'lucide-react';
import { Link } from 'wouter';
import { Quiz } from '@/modules/alphabet-quiz/components/Quiz';

export default function QuizPage() {
  const quizRef = useRef<{ restart: () => void } | null>(null);

  return (
    <main className="sw-shell sw-quiz-page">
      <div className="sw-quiz-heading">
        <div>
          <p className="sw-eyebrow">Test your signing</p>
          <h1 className="sw-learn-title">Sign <span>Quiz</span></h1>
          <p className="sw-quiz-subtitle">
            Explore four quiz styles, choose your difficulty and practise the ISL alphabet with instant feedback.
          </p>
        </div>
        <div className="sw-quiz-heading-actions">
          <Link className="sw-button sw-button-secondary sw-quiz-home" data-testid="button-quiz-home" href="/">
            <House aria-hidden="true" size={18} /> Home
          </Link>
          <button
            className="sw-button sw-button-secondary sw-quiz-new"
            data-testid="button-quiz-new"
            onClick={() => quizRef.current?.restart()}
            type="button"
          >
            <RefreshCw aria-hidden="true" size={17} /> New round
          </button>
        </div>
      </div>

      <section aria-label="Sign quiz" className="sw-quiz-section">
        <Quiz ref={quizRef} />
      </section>
    </main>
  );
}
