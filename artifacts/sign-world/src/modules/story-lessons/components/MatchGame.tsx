import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { ArrowRight } from 'lucide-react';
import { shuffle } from '@/modules/learner/lib/adaptive';
import { recordAttempt } from '@/modules/learner/lib/store';
import { SignView } from './SignView';

type Props = { letters: string[]; prompt: string; onDone: (correct: boolean) => void };

/** Mini-game: tap a sign, then tap the letter it belongs to. */
export function MatchGame({ letters, prompt, onDone }: Props) {
  const [signs] = useState(() => shuffle(letters));
  const letterOrder = useMemo(() => shuffle(letters), [letters]);
  const [selected, setSelected] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [wrongFlash, setWrongFlash] = useState<string | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const finished = matched.length === letters.length;

  const pickLetter = (letter: string) => {
    if (!selected || matched.includes(letter)) return;
    if (selected === letter) {
      recordAttempt({ letter, correct: true, source: 'game' });
      setMatched((m) => [...m, letter]);
      setSelected(null);
    } else {
      recordAttempt({ letter: selected, correct: false, source: 'game', chosen: letter });
      setMistakes((n) => n + 1);
      setWrongFlash(letter);
      window.setTimeout(() => setWrongFlash(null), 500);
    }
  };

  return (
    <div className="sw-story-card">
      <h2 className="sw-story-text">{prompt}</h2>
      <p className="sw-quiz-hint">{selected ? 'Now tap its letter.' : 'Tap a sign first.'}</p>
      <div className="sw-match-signs">
        {signs.map((l) => (
          <button
            key={l}
            aria-label="Sign card"
            aria-pressed={selected === l}
            className={clsx('sw-match-sign', { 'sw-match-selected': selected === l, 'sw-match-done': matched.includes(l) })}
            disabled={matched.includes(l)}
            onClick={() => setSelected(l)}
            type="button"
          >
            <SignView letter={l} hideAlt />
          </button>
        ))}
      </div>
      <div className="sw-match-letters">
        {letterOrder.map((l) => (
          <button
            key={l}
            className={clsx('sw-quiz-option', {
              'sw-quiz-option-correct': matched.includes(l),
              'sw-quiz-option-wrong': wrongFlash === l,
            })}
            disabled={matched.includes(l) || !selected}
            onClick={() => pickLetter(l)}
            type="button"
          >
            {l}
          </button>
        ))}
      </div>
      {finished && (
        <>
          <p className="sw-story-feedback">All matched{mistakes ? ` (${mistakes} slip-up${mistakes > 1 ? 's' : ''})` : ' with no mistakes'}!</p>
          <button className="sw-button" onClick={() => onDone(mistakes === 0)} type="button">
            Continue <ArrowRight aria-hidden="true" size={17} />
          </button>
        </>
      )}
    </div>
  );
}
