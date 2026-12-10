import { useCallback, useRef, useState } from 'react';
import { ArrowRight, Star } from 'lucide-react';
import { Link } from 'wouter';
import { SignCamera, isCameraCheckable, type CameraOutcome } from '@/modules/sign-recognition';
import { useActiveLearner } from '@/modules/learner/hooks/useLearner';
import { ensureActiveLearner, recordAttempt, saveStoryProgress } from '@/modules/learner/lib/store';
import { assetUrl } from '@/lib/media';
import { isChallenge, type Story } from '../data/stories';
import { ChoiceChallenge } from './ChoiceChallenge';
import { MatchGame } from './MatchGame';
import { SignView } from './SignView';

export function StoryPlayer({ story }: { story: Story }) {
  const learner = useActiveLearner();
  const saved = learner?.stories[story.id];
  const [index, setIndex] = useState(() => (saved && !saved.completed ? Math.min(saved.sceneIndex, story.scenes.length - 1) : 0));
  const results = useRef<boolean[]>([]);
  const total = story.scenes.length;
  const scene = story.scenes[index];

  const finishStory = useCallback(() => {
    const done = results.current;
    const ratio = done.length ? done.filter(Boolean).length / done.length : 1;
    const stars = ratio >= 0.9 ? 3 : ratio >= 0.6 ? 2 : 1;
    const prev = ensureActiveLearner().stories[story.id];
    saveStoryProgress(story.id, { sceneIndex: 0, completed: true, stars: Math.max(stars, prev?.stars ?? 0) });
  }, [story.id]);

  const next = useCallback(
    (correct?: boolean) => {
      if (correct !== undefined && isChallenge(scene)) results.current.push(correct);
      const nextIndex = index + 1;
      if (nextIndex >= total) return;
      if (story.scenes[nextIndex].type === 'finale') finishStory();
      else saveStoryProgress(story.id, { sceneIndex: nextIndex, completed: false, stars: saved?.stars ?? 0 });
      setIndex(nextIndex);
    },
    [finishStory, index, saved?.stars, scene, story.id, story.scenes, total],
  );

  const onCamera = (letter: string) => (outcome: CameraOutcome) => {
    // A skipped check (no camera, or the child chose to skip) is not held against them.
    if (outcome === 'success') recordAttempt({ letter, correct: true, source: 'camera' });
    if (outcome === 'timeout') recordAttempt({ letter, correct: false, source: 'camera' });
    next(outcome === 'skipped' ? undefined : outcome === 'success');
  };

  const word = (letter: string) => story.words[letter];

  return (
    <section className="sw-story" aria-live="polite">
      <div className="sw-story-progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={index + 1}>
        <div className="sw-story-progress-fill" style={{ width: `${((index + 1) / total) * 100}%` }} />
      </div>

      {scene.type === 'narrate' && (
        <div className="sw-story-card">
          <div className="sw-story-emoji" aria-hidden="true">{scene.emoji}</div>
          <p className="sw-story-text">{scene.text}</p>
          <button className="sw-button" onClick={() => next()} type="button">Next <ArrowRight aria-hidden="true" size={17} /></button>
        </div>
      )}

      {scene.type === 'learn' && (
        <div className="sw-story-card">
          <p className="sw-story-text">{scene.text}</p>
          <div className="sw-story-learn">
            <div className="sw-story-word">
              <img alt={word(scene.letter)?.word ?? ''} className="sw-story-word-img" src={assetUrl(word(scene.letter)?.image ?? '')} />
              <span className="sw-story-big-letter">{scene.letter}</span>
            </div>
            <div className="sw-story-sign"><SignView letter={scene.letter} /></div>
          </div>
          <button className="sw-button" onClick={() => next()} type="button">I’ve seen it <ArrowRight aria-hidden="true" size={17} /></button>
        </div>
      )}

      {scene.type === 'quiz' && (
        <ChoiceChallenge key={`${index}-${scene.letter}`} letter={scene.letter} onDone={next} prompt={scene.text} />
      )}

      {scene.type === 'camera' && isCameraCheckable(scene.letter) && (
        <div className="sw-story-card sw-story-card-wide">
          <p className="sw-story-text">{scene.text}</p>
          <SignCamera key={`${index}-${scene.letter}`} letter={scene.letter} onDone={onCamera(scene.letter)} />
        </div>
      )}

      {scene.type === 'match' && (
        <MatchGame key={`${index}-match`} letters={scene.letters} onDone={next} prompt={scene.text} />
      )}

      {scene.type === 'finale' && (
        <div className="sw-story-card">
          <div className="sw-story-emoji" aria-hidden="true">{scene.emoji}</div>
          <p className="sw-story-text">{scene.text}</p>
          <div className="sw-story-stars" aria-label={`${learner?.stories[story.id]?.stars ?? 0} stars`}>
            {[1, 2, 3].map((n) => (
              <Star key={n} size={36} className={n <= (learner?.stories[story.id]?.stars ?? 0) ? 'sw-star-on' : 'sw-star-off'} />
            ))}
          </div>
          <div className="sw-quiz-actions">
            <Link className="sw-button" href="/stories">More stories</Link>
            <Link className="sw-button sw-button-secondary" href="/quiz">Practice quiz</Link>
          </div>
        </div>
      )}
    </section>
  );
}
