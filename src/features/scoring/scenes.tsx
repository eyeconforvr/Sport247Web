import { useId } from 'react';
import type { ScoreSignal } from './detector';
export function FootballScene() {
  const id = useId();
  return (
    <svg viewBox="0 0 180 85" className="h-16 w-40" aria-hidden="true">
      <defs>
        <pattern id={id} width="8" height="8" patternUnits="userSpaceOnUse">
          <path d="M8 0H0V8" fill="none" stroke="currentColor" strokeWidth=".6" />
        </pattern>
      </defs>
      <path d="M100 72V15H168V72" fill={`url(#${id})`} stroke="currentColor" strokeWidth="3" />
      <g className="score-ball">
        <circle cx="125" cy="50" r="13" fill="currentColor" />
        <path d="m125 41 8 6-3 9h-10l-3-9z" className="fill-dark" />
      </g>
    </svg>
  );
}
export function BasketballScene({ points }: ScoreSignal) {
  return (
    <svg viewBox="0 0 180 85" className="h-16 w-40" aria-hidden="true" data-points={points}>
      <path
        d="M150 5v30h-40M110 35l9 35h22l9-35M120 35l5 35m15-35-5 35M118 48h26M122 60h19"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <g className="basket-ball">
        <circle cx="118" cy="22" r="13" className="fill-orange" stroke="currentColor" />
        <path d="M105 22h26m-13-13v26" fill="none" stroke="currentColor" />
      </g>
      <text x="40" y="65" fill="currentColor" fontSize="24">
        +{points}
      </text>
    </svg>
  );
}
export function GenericScene({ points }: ScoreSignal) {
  return <span className="font-display text-3xl">+{points}</span>;
}
