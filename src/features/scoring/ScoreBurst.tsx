import { useLive } from '../live/context';
import type { ScoreSignal } from './detector';
import { animationRegistry } from './registry';
export function ScoreBurst({ matchId, side }: { matchId: number; side: ScoreSignal['side'] }) {
  const { signals } = useLive();
  return (
    <div
      className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"
      aria-live="polite"
      aria-atomic="false"
    >
      {signals
        .filter((signal) => signal.matchId === matchId && signal.side === side)
        .map((signal) => {
          const Scene = animationRegistry[signal.event];
          return (
            <div
              key={signal.id}
              data-testid="score-animation"
              data-score-event={signal.id}
              className="score-scene absolute inset-0 flex flex-col items-center justify-center rounded-lg border bg-surface text-green shadow-float"
              role="status"
            >
              <Scene {...signal} />
              <span className="eyebrow">
                {signal.event === 'goal'
                  ? 'Goal!'
                  : signal.event === 'basket'
                    ? `${signal.points}-point score`
                    : 'Score!'}{' '}
                · {signal.team}
              </span>
            </div>
          );
        })}
    </div>
  );
}
