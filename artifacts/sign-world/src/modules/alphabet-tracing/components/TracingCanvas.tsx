import type { PointerEvent as ReactPointerEvent, RefObject } from 'react';
import { Check, Pencil } from 'lucide-react';
import type {
  DifficultyConfig,
  SampledCharacterGeometry,
  TracingCharacter,
  TracingSnapshot,
} from '../types/tracing';
import { pointsToSvgPath } from '../lib/geometry';

type TracingCanvasProps = {
  character: TracingCharacter;
  geometry: SampledCharacterGeometry;
  difficultyConfig: DifficultyConfig;
  snapshot: TracingSnapshot;
  svgRef: RefObject<SVGSVGElement | null>;
  livePathRef: RefObject<SVGPathElement | null>;
  pointerHandlers: {
    onPointerDown: (event: ReactPointerEvent<SVGSVGElement>) => void;
    onPointerMove: (event: ReactPointerEvent<SVGSVGElement>) => void;
    onPointerUp: (event: ReactPointerEvent<SVGSVGElement>) => void;
    onPointerCancel: (event: ReactPointerEvent<SVGSVGElement>) => void;
  };
};

export function TracingCanvas({
  character,
  geometry,
  difficultyConfig,
  snapshot,
  svgRef,
  livePathRef,
  pointerHandlers,
}: TracingCanvasProps) {
  const { activeStrokeIndex, isCompleted, strokeProgress } = snapshot;

  return (
    <section
      aria-label="Interactive tracing area"
      className={`sw-trace-card sw-canvas-card ${isCompleted ? 'sw-canvas-card-complete' : ''}`}
      data-testid="section-tracing-canvas"
    >
      <div className="sw-trace-card-head">
        <span className="sw-trace-pill sw-trace-pill-blue">
          <Pencil aria-hidden="true" size={14} />
          Trace Here
        </span>
        <span className="sw-trace-instruction" data-testid="text-tracing-hint">
          {snapshot.guidanceHint ??
            (difficultyConfig.enforceOrder
              ? `Stroke ${activeStrokeIndex + 1} of ${geometry.strokes.length}: follow the dot & arrow direction`
              : character.hint ??
                'Follow the dotted paths with your mouse, finger, or stylus')}
        </span>
      </div>

      <div className="sw-canvas-stage">
        <svg
          aria-label={`Interactive dotted tracing canvas for letter ${character.display}. Drag along the dotted strokes to trace.`}
          className="sw-tracing-svg"
          data-testid="svg-tracing-canvas"
          onPointerCancel={pointerHandlers.onPointerCancel}
          onPointerDown={pointerHandlers.onPointerDown}
          onPointerMove={pointerHandlers.onPointerMove}
          onPointerUp={pointerHandlers.onPointerUp}
          ref={svgRef}
          role="img"
          style={{ touchAction: 'none' }}
          viewBox={character.viewBox}
        >
          {/* Faint background stroke track */}
          <g data-layer="guide-track">
            {geometry.strokes.map((stroke) => (
              <path
                d={stroke.d}
                fill="none"
                key={stroke.id}
                stroke="#e2e8f0"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={character.strokeWidth + 8}
              />
            ))}
          </g>

          {/* Layer: Dotted tracing guide */}
          <g data-layer="dotted-guide">
            {geometry.strokes.map((stroke, index) => {
              const isActive = index === activeStrokeIndex && !isCompleted;
              return (
                <path
                  d={stroke.d}
                  fill="none"
                  key={stroke.id}
                  stroke={isActive ? '#4f46e5' : '#64748b'}
                  strokeDasharray="2 12"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={isActive ? 5 : 4}
                />
              );
            })}
          </g>

          {/* Layer: Completed reference segments */}
          <g data-layer="completed-segments">
            {geometry.strokes.map((stroke, index) => {
              const runPath = isCompleted
                ? stroke.d
                : (snapshot.completedPathRunsByStroke[index] ?? '');
              if (!runPath) return null;

              return (
                <path
                  d={runPath}
                  data-completed-stroke={stroke.id}
                  fill="none"
                  key={stroke.id}
                  opacity={0.42}
                  stroke={isCompleted ? '#10b981' : '#7c3aed'}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={12}
                />
              );
            })}
          </g>

          {/* Layer: Student drawing (committed strokes + 60fps live DOM stroke) */}
          <g data-layer="student-drawing">
            {snapshot.drawnStrokes.map((drawn) => (
              <path
                d={pointsToSvgPath(drawn.points)}
                fill="none"
                key={drawn.id}
                opacity={0.82}
                stroke="#2563eb"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={7}
              />
            ))}
            <path
              d=""
              data-testid="tracing-live-path"
              fill="none"
              opacity={0.9}
              ref={livePathRef}
              stroke="#2563eb"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={7}
            />
          </g>

          {/* Layer: Starting-point indicators and directional arrows */}
          <g aria-hidden="true" data-layer="guidance-indicators">
            {geometry.strokes.map((stroke, index) => {
              const progress = strokeProgress[index];
              const isStrokeDone = Boolean(progress?.isComplete) || isCompleted;
              const isActive = index === activeStrokeIndex && !isCompleted;

              if (
                difficultyConfig.enforceOrder &&
                !isActive &&
                !isStrokeDone
              ) {
                return null;
              }

              return (
                <g key={stroke.id}>
                  {difficultyConfig.showDirectionArrows && !isStrokeDone ? (
                    <g
                      transform={`translate(${stroke.arrowPoint.x}, ${stroke.arrowPoint.y}) rotate(${stroke.arrowAngleDeg})`}
                    >
                      <path
                        d="M -6 -5 L 4 0 L -6 5"
                        fill="none"
                        stroke={isActive ? '#4f46e5' : '#64748b'}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={3}
                      />
                    </g>
                  ) : null}

                  {difficultyConfig.showStartIndicators ? (
                    <circle
                      cx={stroke.start.x}
                      cy={stroke.start.y}
                      fill={
                        isStrokeDone
                          ? '#10b981'
                          : isActive
                            ? '#7c3aed'
                            : '#94a3b8'
                      }
                      r={isActive ? 6.5 : 5}
                      stroke="#ffffff"
                      strokeWidth={2}
                    />
                  ) : null}

                  {difficultyConfig.showStrokeOrderNumbers ? (
                    <g
                      transform={`translate(${stroke.indicatorPos.x}, ${stroke.indicatorPos.y})`}
                    >
                      <circle
                        cx={0}
                        cy={0}
                        fill={
                          isStrokeDone
                            ? '#10b981'
                            : isActive
                              ? '#7c3aed'
                              : '#ffffff'
                        }
                        r={12}
                        stroke={
                          isStrokeDone
                            ? '#047857'
                            : isActive
                              ? '#4c1d95'
                              : '#64748b'
                        }
                        strokeWidth={2}
                      />
                      {isStrokeDone ? (
                        <Check
                          color="#ffffff"
                          height={13}
                          strokeWidth={3}
                          width={13}
                          x={-6.5}
                          y={-6.5}
                        />
                      ) : (
                        <text
                          dominantBaseline="central"
                          fill={isActive ? '#ffffff' : '#334155'}
                          fontFamily="DM Sans, sans-serif"
                          fontSize="12"
                          fontWeight="700"
                          textAnchor="middle"
                          x={0}
                          y={0.5}
                        >
                          {stroke.order}
                        </text>
                      )}
                    </g>
                  ) : null}
                </g>
              );
            })}
          </g>
        </svg>
      </div>
    </section>
  );
}
