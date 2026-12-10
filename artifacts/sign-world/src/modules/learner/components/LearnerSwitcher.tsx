import { useState } from 'react';
import { UserRound, Plus } from 'lucide-react';
import { addLearner, setActiveLearner } from '../lib/store';
import { useLearnerState } from '../hooks/useLearner';

/** Small "who is playing?" control for the top bar. */
export function LearnerSwitcher() {
  const { learners, activeLearnerId } = useLearnerState();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');

  if (adding || learners.length === 0) {
    return (
      <form
        className="sw-learner-switch"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) addLearner(name);
          setName('');
          setAdding(false);
        }}
      >
        <UserRound size={16} aria-hidden="true" />
        <input
          aria-label="Child's name"
          className="sw-learner-input"
          data-testid="input-learner-name"
          maxLength={24}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          value={name}
        />
        <button className="sw-learner-btn" type="submit">Start</button>
      </form>
    );
  }

  return (
    <div className="sw-learner-switch">
      <UserRound size={16} aria-hidden="true" />
      <select
        aria-label="Who is learning?"
        className="sw-learner-select"
        data-testid="select-learner"
        onChange={(e) => setActiveLearner(e.target.value)}
        value={activeLearnerId ?? ''}
      >
        {learners.map((l) => (
          <option key={l.id} value={l.id}>{l.name}</option>
        ))}
      </select>
      <button aria-label="Add a learner" className="sw-learner-btn" onClick={() => setAdding(true)} type="button">
        <Plus size={14} aria-hidden="true" />
      </button>
    </div>
  );
}
