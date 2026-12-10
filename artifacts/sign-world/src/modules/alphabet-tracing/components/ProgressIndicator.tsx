import { CheckCircle2, Circle, Target } from 'lucide-react';
import type { DifficultyConfig, TracingSnapshot } from '../types/tracing';

type ProgressIndicatorProps = {
  snapshot: TracingSnapshot;
  difficultyConfig: DifficultyConfig;
};

export function ProgressIndicator({
  snapshot,
  difficultyConfig,
}: ProgressIndicatorProps) {
  const coveragePct = Math.round(snapshot.coverage);
  const accuracyPct = Math.round(snapshot.accuracy);

  return (
    <section
      aria-label="Tracing progress and accuracy"
      className="sw-trace-metrics-card"
      data-testid="section-tracing-progress"
    >
      <div className="sw-metrics-row">
        <div className="sw-metric-block">
          <div className="sw-metric-head">
            <span className="sw-metric-label">Letter Progress</span>
            <strong
              className="sw-metric-value"
              data-testid="text-tracing-coverage"
            >
              {coveragePct}%
            </strong>
          </div>
          <div
            aria-label="Tracing completion progress"
            aria-valuemax={100}
            aria-valuemin={0}
            aria-valuenow={coveragePct}
            className="sw-trace-progress-track"
            role="progressbar"
          >
            <div
              className={`sw-trace-progress-fill ${snapshot.isCompleted ? 'sw-trace-progress-fill-complete' : ''}`}
              data-testid="tracing-coverage-bar"
              style={{ width: `${coveragePct}%` }}
            />
          </div>
          <span className="sw-metric-sub">
            Goal: {difficultyConfig.minCoverage}% covered
          </span>
        </div>

        <div
          className="sw-accuracy-badge"
          data-testid="text-tracing-accuracy"
          aria-label={`Tracing accuracy: ${accuracyPct} percent, goal ${difficultyConfig.minAccuracy} percent or higher`}
        >
          <Target aria-hidden="true" size={18} />
          <div>
            <span className="sw-accuracy-label">Accuracy</span>
            <strong className="sw-accuracy-value">
              {snapshot.totalDrawingDistance > 0 ? `${accuracyPct}%` : '—'}
            </strong>
          </div>
          <span className="sw-accuracy-goal">
            {difficultyConfig.minAccuracy}%+ goal
          </span>
        </div>
      </div>

      <div className="sw-stroke-pills" role="list" aria-label="Stroke checklist">
        {snapshot.strokeProgress.map((stroke, idx) => {
          const isCurrent =
            idx === snapshot.activeStrokeIndex && !snapshot.isCompleted;
          return (
            <div
              className={`sw-stroke-pill ${
                stroke.isComplete
                  ? 'sw-stroke-pill-done'
                  : isCurrent
                    ? 'sw-stroke-pill-active'
                    : ''
              }`}
              data-testid={`stroke-pill-${stroke.strokeId}`}
              key={stroke.strokeId}
              role="listitem"
            >
              {stroke.isComplete ? (
                <CheckCircle2 aria-hidden="true" size={15} />
              ) : (
                <Circle aria-hidden="true" size={15} />
              )}
              <span>
                {stroke.order}. {stroke.label ?? `Stroke ${stroke.order}`}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
