import { useState } from 'react';
import clsx from 'clsx';
import { Trash2 } from 'lucide-react';
import { ALL_LETTERS, allLetterStats, assignmentProgress, isAssignmentDone, weakLetters } from '@/modules/learner/lib/analytics';
import { addAssignment, removeAssignment } from '@/modules/learner/lib/store';
import type { Learner } from '@/modules/learner/types';

const pct = (v: number | null) => (v === null ? '–' : `${Math.round(v * 100)}%`);

export function LearnerDetail({ learner }: { learner: Learner }) {
  const stats = allLetterStats(learner.events);
  const weak = weakLetters(learner.events, 5);
  const [selected, setSelected] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [goal, setGoal] = useState(3);

  const toggle = (l: string) => setSelected((s) => (s.includes(l) ? s.filter((x) => x !== l) : [...s, l]));
  const suggest = () => setSelected(weak.map((w) => w.letter));
  const assign = () => {
    if (selected.length === 0) return;
    addAssignment(learner.id, { letters: selected, note, goal });
    setSelected([]);
    setNote('');
  };

  return (
    <div className="sw-teacher-detail">
      <h3>{learner.name}: letter by letter</h3>
      <div className="sw-heat" role="list">
        {stats.map((s) => (
          <div
            key={s.letter}
            className={clsx('sw-heat-cell', `sw-heat-${s.status}`)}
            role="listitem"
            title={`${s.letter}: ${s.status}${s.accuracy !== null ? `, ${pct(s.accuracy)} of last ${s.attempts}` : ''}${s.confusedWith.length ? `, mixed up with ${s.confusedWith.slice(0, 3).join(', ')}` : ''}`}
          >
            <strong>{s.letter}</strong>
            <span>{pct(s.accuracy)}</span>
          </div>
        ))}
      </div>
      <p className="sw-heat-legend">
        <i className="sw-heat-new" /> not tried <i className="sw-heat-weak" /> needs practice <i className="sw-heat-learning" /> learning <i className="sw-heat-mastered" /> mastered
      </p>

      <h3>Weak signs</h3>
      {weak.length === 0 ? (
        <p className="sw-quiz-hint">No weak signs yet. Weak means under 60% correct over the last 8 tries.</p>
      ) : (
        <ul className="sw-weak-list">
          {weak.map((w) => (
            <li key={w.letter}>
              <strong>{w.letter}</strong> {pct(w.accuracy)} correct ({w.correct}/{w.attempts})
              {w.confusedWith.length > 0 && <span> · often mixed up with {w.confusedWith.slice(0, 3).join(', ')}</span>}
            </li>
          ))}
        </ul>
      )}

      <h3>Assign targeted practice</h3>
      <div className="sw-assign">
        <div className="sw-assign-letters">
          {ALL_LETTERS.map((l) => (
            <button
              key={l}
              aria-pressed={selected.includes(l)}
              className={clsx('sw-assign-letter', { 'sw-assign-on': selected.includes(l) })}
              onClick={() => toggle(l)}
              type="button"
            >
              {l}
            </button>
          ))}
        </div>
        <div className="sw-assign-row">
          <button className="sw-learner-btn" disabled={weak.length === 0} onClick={suggest} type="button">Pick weakest signs</button>
          <label>
            Correct answers needed{' '}
            <select value={goal} onChange={(e) => setGoal(Number(e.target.value))}>
              {[2, 3, 5].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
        </div>
        <input className="sw-learner-input sw-assign-note" maxLength={140} onChange={(e) => setNote(e.target.value)} placeholder="Note for the child (optional)" value={note} />
        <button className="sw-button" disabled={selected.length === 0} onClick={assign} type="button">
          Assign {selected.length > 0 ? selected.join(' ') : 'practice'} to {learner.name}
        </button>
      </div>

      <h3>Assignments</h3>
      {learner.assignments.length === 0 ? (
        <p className="sw-quiz-hint">Nothing assigned yet.</p>
      ) : (
        <ul className="sw-assign-list">
          {learner.assignments.map((a) => {
            const done = isAssignmentDone(a, learner.events);
            return (
              <li key={a.id} className={clsx({ 'sw-assign-done': done })}>
                <div>
                  <strong>{done ? 'Done' : 'In progress'}</strong> · {new Date(a.createdAt).toLocaleDateString()}
                  {a.note && <em> · “{a.note}”</em>}
                  <div className="sw-assign-progress">
                    {assignmentProgress(a, learner.events).map((p) => (
                      <span key={p.letter} className={clsx('sw-chip', { 'sw-chip-done': p.done })}>{p.letter} {p.correct}/{p.goal}</span>
                    ))}
                  </div>
                </div>
                <button aria-label="Delete assignment" className="sw-learner-btn" onClick={() => removeAssignment(learner.id, a.id)} type="button">
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
