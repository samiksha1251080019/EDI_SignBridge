import { useState } from 'react';
import { Camera } from 'lucide-react';
import { ALPHABET_LETTERS } from '@/modules/alphabet-learning/data/alphabet';
import { SignCamera, isCameraCheckable, type CameraOutcome } from '@/modules/sign-recognition';
import { recordAttempt } from '@/modules/learner/lib/store';

/** Free practice: pick a letter, sign it, the camera checks it. */
export default function Check() {
  const [letter, setLetter] = useState<string | null>(null);
  const [result, setResult] = useState<CameraOutcome | null>(null);

  const onDone = (outcome: CameraOutcome) => {
    if (letter && outcome === 'success') recordAttempt({ letter, correct: true, source: 'camera' });
    if (letter && outcome === 'timeout') recordAttempt({ letter, correct: false, source: 'camera' });
    setResult(outcome);
    setLetter(null);
  };

  return (
    <main className="sw-shell sw-quiz-page">
      <p className="sw-eyebrow">Camera practice</p>
      <h1 className="sw-learn-title">Show me the <span>sign</span></h1>
      <p className="sw-quiz-subtitle">Pick a letter, copy the sign in front of your camera and hold it still.</p>
      {result && (
        <p className="sw-story-feedback" role="status">
          {result === 'success' ? 'Perfect! Pick another letter.' : result === 'timeout' ? 'Not this time. Try again!' : 'Skipped.'}
        </p>
      )}
      {letter ? (
        <SignCamera key={letter} letter={letter} onDone={onDone} />
      ) : (
        <div className="sw-check-grid">
          {ALPHABET_LETTERS.map((l) => (
            <button
              key={l}
              className="sw-quiz-option"
              disabled={!isCameraCheckable(l)}
              onClick={() => { setResult(null); setLetter(l); }}
              title={isCameraCheckable(l) ? `Check sign ${l}` : `${l} is a moving sign: watch the video in Learn A–Z`}
              type="button"
            >
              {l}
            </button>
          ))}
        </div>
      )}
      <p className="sw-quiz-hint"><Camera aria-hidden="true" size={14} /> H, J and Y move, so they can’t be camera-checked yet.</p>
    </main>
  );
}
