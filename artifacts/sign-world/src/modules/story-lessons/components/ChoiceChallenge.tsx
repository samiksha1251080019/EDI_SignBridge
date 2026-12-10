import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { ArrowRight, CheckCircle, XCircle } from 'lucide-react';
import { buildOptions } from '@/modules/alphabet-quiz/data/quiz';
import { useActiveLearner } from '@/modules/learner/hooks/useLearner';
import { recordAttempt } from '@/modules/learner/lib/store';
import { SignView } from './SignView';

type Props = { letter: string; prompt: string; onDone: (correct: boolean) => void };

export function ChoiceChallenge({ letter, prompt, onDone }: Props) {
  const learner = useActiveLearner();
  // Options are fixed for the lifetime of this question.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const options = useMemo(() => buildOptions(letter, learner?.events ?? []), [letter]);
  const [picked, setPicked] = useState<string | null>(null);

  const choose = (l: string) => {
    if (picked) return;
    setPicked(l);
    recordAttempt({ letter, correct: l === letter, source: 'story', ...(l === letter ? {} : { chosen: l }) });
  };

  return (
    <div className="sw-story-card">
      <h2 className="sw-story-text">{prompt}</h2>
      <div className="sw-story-sign"><SignView letter={letter} hideAlt /></div>
      <div className="sw-quiz-options">
        {options.map((o) => (
          <button
            key={o.letter}
            className={clsx('sw-quiz-option', {
              'sw-quiz-option-correct': picked && o.correct,
              'sw-quiz-option-wrong': picked === o.letter && !o.correct,
            })}
            disabled={!!picked}
            onClick={() => choose(o.letter)}
            type="button"
          >
            {o.letter}
            {picked && o.correct && <CheckCircle aria-hidden="true" size={16} />}
            {picked === o.letter && !o.correct && <XCircle aria-hidden="true" size={16} />}
          </button>
        ))}
      </div>
      {picked && (
        <>
          <p className="sw-story-feedback" aria-live="polite">
            {picked === letter ? 'Yes! Well done!' : `Good try! It was ${letter}.`}
          </p>
          <button className="sw-button" onClick={() => onDone(picked === letter)} type="button">
            Continue <ArrowRight aria-hidden="true" size={17} />
          </button>
        </>
      )}
    </div>
  );
}
