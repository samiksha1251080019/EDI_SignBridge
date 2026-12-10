import { useId } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import type { TracingCharacter } from '../types/tracing';

type GlowingLetterProps = {
  character: TracingCharacter;
  completedPathRunsByStroke: readonly string[];
  coverage: number;
  isCompleted: boolean;
};

export function GlowingLetter({
  character,
  completedPathRunsByStroke,
  coverage,
  isCompleted,
}: GlowingLetterProps) {
  const uid = useId().replace(/:/g, '');
  const shouldReduceMotion = useReducedMotion();

  const glowFilterId = `sw-glow-${uid}`;
  const activeGradientId = `sw-grad-active-${uid}`;
  const completeGradientId = `sw-grad-complete-${uid}`;
  const maskPrefix = `sw-mask-${uid}`;

  const { width, height } = character.viewBoxSize;
  const strokeGradientUrl = isCompleted
    ? `url(#${completeGradientId})`
    : `url(#${activeGradientId})`;
  const roundedCoverage = Math.round(coverage);

  return (
    <section
      aria-label="Target letter glow display"
      className={`sw-trace-card sw-glow-card ${isCompleted ? 'sw-glow-card-complete' : ''}`}
      data-testid="section-glowing-letter"
    >
      <div className="sw-trace-card-head">
        <span className="sw-trace-pill">
          <Sparkles aria-hidden="true" size={14} />
          Actual Letter
        </span>
        <span className="sw-trace-status-text" data-testid="text-glow-status">
          {isCompleted
            ? 'Fully illuminated!'
            : roundedCoverage > 0
              ? `${roundedCoverage}% lit`
              : 'Trace below to light me up'}
        </span>
      </div>

      <motion.div
        animate={
          isCompleted && !shouldReduceMotion
            ? { scale: [1, 1.03, 1] }
            : { scale: 1 }
        }
        className="sw-glow-stage"
        transition={{ duration: 0.45, ease: 'easeOut' }}
      >
        <svg
          aria-label={`Letter ${character.display}, ${roundedCoverage}% illuminated${isCompleted ? ', completed' : ''}`}
          className="sw-glow-svg"
          data-testid="svg-glowing-letter"
          role="img"
          viewBox={character.viewBox}
        >
          <defs>
            <filter
              filterUnits="userSpaceOnUse"
              height={height + 80}
              id={glowFilterId}
              width={width + 80}
              x={-40}
              y={-40}
            >
              <feGaussianBlur
                in="SourceGraphic"
                result="softBlur"
                stdDeviation="5"
              />
              <feGaussianBlur
                in="SourceGraphic"
                result="wideBlur"
                stdDeviation="11"
              />
              <feMerge>
                <feMergeNode in="wideBlur" />
                <feMergeNode in="softBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            <linearGradient
              gradientUnits="userSpaceOnUse"
              id={activeGradientId}
              x1="30"
              x2="210"
              y1="24"
              y2="216"
            >
              <stop offset="0%" stopColor="#7c3aed" />
              <stop offset="100%" stopColor="#2563eb" />
            </linearGradient>

            <linearGradient
              gradientUnits="userSpaceOnUse"
              id={completeGradientId}
              x1="30"
              x2="210"
              y1="24"
              y2="216"
            >
              <stop offset="0%" stopColor="#10b981" />
              <stop offset="55%" stopColor="#0ea5e9" />
              <stop offset="100%" stopColor="#7c3aed" />
            </linearGradient>

            {character.strokes.map((stroke, index) => {
              const runPath = isCompleted
                ? stroke.d
                : (completedPathRunsByStroke[index] ?? '');
              return (
                <mask
                  height={height}
                  id={`${maskPrefix}-${index}`}
                  key={stroke.id}
                  maskUnits="userSpaceOnUse"
                  width={width}
                  x={0}
                  y={0}
                >
                  <rect fill="black" height={height} width={width} x={0} y={0} />
                  {runPath ? (
                    <path
                      d={runPath}
                      fill="none"
                      stroke="white"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={character.strokeWidth + 6}
                    />
                  ) : null}
                </mask>
              );
            })}
          </defs>

          {/* Layer 1: Muted base letter */}
          <g data-layer="muted-base">
            {character.strokes.map((stroke) => (
              <path
                d={stroke.d}
                fill="none"
                key={stroke.id}
                stroke="#cbd5e1"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={character.strokeWidth}
              />
            ))}
          </g>

          {/* Layer 2: Soft SVG feGaussianBlur + feMerge glow synchronized per stroke */}
          <g data-layer="glow-effect" filter={`url(#${glowFilterId})`}>
            {character.strokes.map((stroke, index) => {
              const hasProgress =
                isCompleted ||
                Boolean(completedPathRunsByStroke[index]?.length);
              if (!hasProgress) return null;

              return (
                <g
                  data-stroke-glow={stroke.id}
                  key={stroke.id}
                  mask={`url(#${maskPrefix}-${index})`}
                >
                  <path
                    d={stroke.d}
                    fill="none"
                    opacity={isCompleted ? 0.95 : 0.88}
                    stroke={strokeGradientUrl}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={character.strokeWidth + 2}
                  />
                </g>
              );
            })}
          </g>

          {/* Layer 3: Crisp illuminated upper letter core */}
          <g data-layer="illuminated-letter">
            {character.strokes.map((stroke, index) => {
              const hasProgress =
                isCompleted ||
                Boolean(completedPathRunsByStroke[index]?.length);
              if (!hasProgress) return null;

              return (
                <g
                  data-stroke-illuminated={stroke.id}
                  key={stroke.id}
                  mask={`url(#${maskPrefix}-${index})`}
                >
                  <path
                    d={stroke.d}
                    fill="none"
                    stroke={strokeGradientUrl}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={character.strokeWidth}
                  />
                </g>
              );
            })}
          </g>
        </svg>
      </motion.div>
    </section>
  );
}
