import type { DifficultyLevel } from '../types/tracing';
import { DIFFICULTY_CONFIGS } from '../lib/validation';

type DifficultySelectorProps = {
  difficulty: DifficultyLevel;
  onSelectDifficulty: (level: DifficultyLevel) => void;
};

const LEVELS: DifficultyLevel[] = ['beginner', 'intermediate', 'advanced'];

export function DifficultySelector({
  difficulty,
  onSelectDifficulty,
}: DifficultySelectorProps) {
  const activeConfig = DIFFICULTY_CONFIGS[difficulty];

  return (
    <div className="sw-difficulty-wrap">
      <div
        aria-label="Tracing difficulty level"
        className="sw-difficulty-group"
        role="group"
      >
        {LEVELS.map((level) => {
          const config = DIFFICULTY_CONFIGS[level];
          const isSelected = level === difficulty;
          return (
            <button
              aria-pressed={isSelected}
              className={`sw-difficulty-button ${isSelected ? 'sw-difficulty-button-active' : ''}`}
              data-testid={`button-difficulty-${level}`}
              key={level}
              onClick={() => onSelectDifficulty(level)}
              type="button"
            >
              {config.label}
            </button>
          );
        })}
      </div>
      <p className="sw-difficulty-desc" data-testid="text-difficulty-desc">
        {activeConfig.description}
      </p>
    </div>
  );
}
