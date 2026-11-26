import type { Match } from '../../api/types';
export interface ScoreSignal {
  id: string;
  matchId: number;
  side: 'home' | 'away';
  team: string;
  sport: string;
  points: number;
  event: 'goal' | 'basket' | 'score';
}
export class ScoreDetector {
  private previous = new Map<number, [number, number]>();
  private sequence = 0;
  observe(matches: Match[]): ScoreSignal[] {
    const signals: ScoreSignal[] = [];
    for (const match of matches) {
      const old = this.previous.get(match.id);
      this.previous.set(match.id, [match.homeScore, match.awayScore]);
      if (!old) continue; // Initial loads and newly discovered fixtures establish a baseline.
      for (const [index, side] of (['home', 'away'] as const).entries()) {
        const points = (side === 'home' ? match.homeScore : match.awayScore) - old[index];
        if (points <= 0) continue; // Retractions/corrections do not celebrate.
        const sport = match.sport.toLowerCase();
        signals.push({
          id: `${match.id}-${side}-${++this.sequence}`,
          matchId: match.id,
          side,
          team: side === 'home' ? match.homeTeam : match.awayTeam,
          sport,
          points,
          event: ['football', 'soccer'].includes(sport)
            ? 'goal'
            : sport === 'basketball'
              ? 'basket'
              : 'score',
        });
      }
    }
    return signals;
  }
}
