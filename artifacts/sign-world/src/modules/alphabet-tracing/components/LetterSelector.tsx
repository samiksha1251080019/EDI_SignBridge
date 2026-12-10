import { CheckCircle2 } from 'lucide-react';
import type { TracingCharacter, TracingProgressMap } from '../types/tracing';

type LetterSelectorProps = {
  characters: readonly TracingCharacter[];
  currentCharacterId: string;
  progressMap: TracingProgressMap;
  completedCount: number;
  onSelectCharacter: (id: string) => void;
};

export function LetterSelector({
  characters,
  currentCharacterId,
  progressMap,
  completedCount,
  onSelectCharacter,
}: LetterSelectorProps) {
  const totalCount = characters.length;
  const overallPercent =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <section
      aria-label="Choose an uppercase letter A to Z to trace"
      className="sw-trace-selector-card"
      data-testid="section-letter-selector"
    >
      <div className="sw-alphabet-top">
        <div>
          <h2 className="sw-alphabet-title">Alphabet A–Z</h2>
          <span className="sw-alphabet-help">
            Pick any letter to trace. Completed letters stay saved.
          </span>
        </div>
        <div className="sw-overall-progress-pill" data-testid="text-overall-completed">
          <CheckCircle2 aria-hidden="true" size={15} />
          <span>
            {completedCount} / {totalCount} completed ({overallPercent}%)
          </span>
        </div>
      </div>

      <div
        className="sw-trace-char-grid"
        role="list"
        aria-label="Uppercase letters A through Z"
      >
        {characters.map((character) => {
          const isActive = character.id === currentCharacterId;
          const isSavedDone = Boolean(progressMap[character.id]?.completed);

          return (
            <button
              aria-label={`Trace letter ${character.display}${isSavedDone ? ', completed' : ''}`}
              aria-pressed={isActive}
              className={`sw-trace-char-button ${isActive ? 'sw-trace-char-button-active' : ''} ${isSavedDone ? 'sw-trace-char-button-done' : ''}`}
              data-testid={`button-trace-letter-${character.id}`}
              key={character.id}
              onClick={() => onSelectCharacter(character.id)}
              role="listitem"
              type="button"
            >
              <span>{character.display}</span>
              {isSavedDone ? (
                <CheckCircle2
                  aria-hidden="true"
                  className="sw-char-done-icon"
                  size={13}
                />
              ) : null}
            </button>
          );
        })}
      </div>
    </section>
  );
}
