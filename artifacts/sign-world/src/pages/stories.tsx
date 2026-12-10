import { ArrowRight, Star } from 'lucide-react';
import { Link } from 'wouter';
import { STORIES } from '@/modules/story-lessons';
import { useActiveLearner } from '@/modules/learner/hooks/useLearner';

export default function Stories() {
  const learner = useActiveLearner();
  return (
    <main className="sw-shell sw-quiz-page">
      <p className="sw-eyebrow">Story time</p>
      <h1 className="sw-learn-title">Learn signs through <span>stories</span></h1>
      <div className="sw-story-list">
        {STORIES.map((s) => {
          const p = learner?.stories[s.id];
          return (
            <article className="sw-home-module-card" key={s.id}>
              <div className="sw-module-letter" aria-hidden="true">{s.emoji}</div>
              <div className="sw-module-details">
                <h3>{s.title}</h3>
                <p>{s.blurb}</p>
                {p?.completed && (
                  <p className="sw-story-stars-small" aria-label={`${p.stars} stars`}>
                    {[1, 2, 3].map((n) => <Star key={n} size={16} className={n <= p.stars ? 'sw-star-on' : 'sw-star-off'} />)}
                  </p>
                )}
                <Link className="sw-button sw-module-cta" data-testid={`button-story-${s.id}`} href={`/stories/${s.id}`}>
                  {p && !p.completed && p.sceneIndex > 0 ? 'Continue' : p?.completed ? 'Play again' : 'Start story'} <ArrowRight size={19} strokeWidth={2.5} />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}
