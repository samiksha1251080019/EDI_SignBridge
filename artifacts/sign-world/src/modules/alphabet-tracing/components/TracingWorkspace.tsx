import { useState } from 'react';
import { MotionConfig } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';
import { Link } from 'wouter';
import {
  DEFAULT_CHARACTER_ID,
  TRACING_CHARACTERS,
  getTracingCharacterById,
} from '../data/characters';
import { useTracingEngine } from '../hooks/useTracingEngine';
import type { DifficultyLevel } from '../types/tracing';
import { DifficultySelector } from './DifficultySelector';
import { GlowingLetter } from './GlowingLetter';
import { LetterSelector } from './LetterSelector';
import { ProgressIndicator } from './ProgressIndicator';
import { SuccessFeedback } from './SuccessFeedback';
import { TracingCanvas } from './TracingCanvas';

export function TracingWorkspace() {
  const [characterId, setCharacterId] = useState(DEFAULT_CHARACTER_ID);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('beginner');

  const currentIndex = Math.max(
    0,
    TRACING_CHARACTERS.findIndex((c) => c.id === characterId),
  );
  const character = getTracingCharacterById(characterId);
  const hasPrevCharacter = currentIndex > 0;
  const hasNextCharacter = currentIndex < TRACING_CHARACTERS.length - 1;
  const isFinalAlphabet = character.id === 'Z';

  const {
    geometry,
    difficultyConfig,
    snapshot,
    svgRef,
    livePathRef,
    pointerHandlers,
    reset,
    progressMap,
    savedCharacterProgress,
  } = useTracingEngine({ character, difficulty });

  const completedCount = TRACING_CHARACTERS.filter(
    (item) => progressMap[item.id]?.completed,
  ).length;

  const goToPreviousLetter = () => {
    if (!hasPrevCharacter) return;
    setCharacterId(TRACING_CHARACTERS[currentIndex - 1].id);
  };

  const goToNextLetter = () => {
    if (!hasNextCharacter) return;
    setCharacterId(TRACING_CHARACTERS[currentIndex + 1].id);
  };

  return (
    <MotionConfig reducedMotion="user">
      <main className="sw-shell sw-trace-page">
        <section className="sw-trace-header sw-page-in">
          <div>
            <Link
              className="sw-nav-link"
              data-testid="link-trace-back-home"
              href="/"
            >
              <ArrowLeft aria-hidden="true" size={14} /> Back to SignBridge
            </Link>
            <h1 className="sw-trace-title">
              Trace <span>Letter {character.display}</span>
            </h1>
          </div>

          <div className="sw-trace-lesson-meta">
            <span
              className="sw-lesson-badge"
              data-testid="text-current-lesson-indicator"
            >
              {currentIndex + 1} / {TRACING_CHARACTERS.length} · Letter{' '}
              {character.display}
            </span>
            <span
              className="sw-overall-badge"
              data-testid="text-header-overall-progress"
            >
              {completedCount} / {TRACING_CHARACTERS.length} completed
            </span>
            {savedCharacterProgress?.completed ? (
              <span
                className="sw-saved-badge"
                data-testid="badge-saved-progress"
              >
                <CheckCircle2 aria-hidden="true" size={14} />
                Best: {savedCharacterProgress.bestAccuracy}% accuracy
              </span>
            ) : null}
          </div>
        </section>

        <div className="sw-trace-layout">
          <div className="sw-trace-stage-stack">
            <GlowingLetter
              character={character}
              completedPathRunsByStroke={snapshot.completedPathRunsByStroke}
              coverage={snapshot.coverage}
              isCompleted={snapshot.isCompleted}
            />

            <TracingCanvas
              character={character}
              difficultyConfig={difficultyConfig}
              geometry={geometry}
              livePathRef={livePathRef}
              pointerHandlers={pointerHandlers}
              snapshot={snapshot}
              svgRef={svgRef}
            />
          </div>

          <aside
            aria-label="Tracing settings and progress"
            className="sw-trace-sidebar"
          >
            <section className="sw-trace-panel">
              <h2 className="sw-trace-panel-title">Difficulty</h2>
              <DifficultySelector
                difficulty={difficulty}
                onSelectDifficulty={setDifficulty}
              />
            </section>

            <ProgressIndicator
              difficultyConfig={difficultyConfig}
              snapshot={snapshot}
            />

            <div
              aria-label="Lesson controls"
              className="sw-trace-actions"
              role="group"
            >
              <button
                aria-label="Reset tracing canvas"
                className="sw-icon-button sw-reset-button"
                data-testid="button-reset-tracing"
                onClick={reset}
                type="button"
              >
                <RotateCcw aria-hidden="true" size={17} /> Reset
              </button>

              <button
                aria-label="Go to previous letter"
                className="sw-icon-button"
                data-testid="button-prev-letter"
                disabled={!hasPrevCharacter}
                onClick={goToPreviousLetter}
                type="button"
              >
                <ArrowLeft aria-hidden="true" size={17} /> Previous
              </button>

              <button
                aria-label="Go to next letter"
                className="sw-icon-button sw-button-secondary"
                data-testid="button-next-letter"
                disabled={!hasNextCharacter}
                onClick={goToNextLetter}
                type="button"
              >
                Next <ArrowRight aria-hidden="true" size={17} />
              </button>
            </div>

            <SuccessFeedback
              accuracy={snapshot.accuracy}
              characterDisplay={character.display}
              completedCount={completedCount}
              coverage={snapshot.coverage}
              hasNextCharacter={hasNextCharacter}
              isCompleted={snapshot.isCompleted}
              isFinalAlphabet={isFinalAlphabet}
              onNextLetter={goToNextLetter}
              onReset={reset}
              onStartOverAtA={() => setCharacterId('A')}
              totalCount={TRACING_CHARACTERS.length}
            />
          </aside>
        </div>

        <LetterSelector
          characters={TRACING_CHARACTERS}
          completedCount={completedCount}
          currentCharacterId={character.id}
          onSelectCharacter={setCharacterId}
          progressMap={progressMap}
        />
      </main>
    </MotionConfig>
  );
}
