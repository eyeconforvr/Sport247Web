import { describe, expect, it } from 'vitest';
import { ScoreDetector } from './detector';
import type { Match } from '../../api/types';
const match = (homeScore: number, awayScore = 0, sport = 'football'): Match => ({
  id: 1,
  sport,
  homeTeam: 'Home',
  awayTeam: 'Away',
  homeScore,
  awayScore,
  status: 'live',
  startTime: '2026-11-26T10:00:00Z',
  endTime: null,
  provider: null,
  externalMatchId: null,
  providerStatus: null,
  elapsed: null,
  providerMetadata: null,
  lastSyncedAt: null,
  lastEventsSyncedAt: null,
  createdAt: '2026-11-26T10:00:00Z',
});
describe('score animations', () => {
  it('does not celebrate initial data or repeats, only positive changes per team', () => {
    const detector = new ScoreDetector();
    expect(detector.observe([match(2, 1)])).toEqual([]);
    expect(detector.observe([match(2, 1)])).toEqual([]);
    const signals = detector.observe([match(3, 2)]);
    expect(signals).toHaveLength(2);
    expect(signals.map((signal) => signal.side)).toEqual(['home', 'away']);
    expect(new Set(signals.map((signal) => signal.id)).size).toBe(2);
    expect(detector.observe([match(3, 2)])).toEqual([]);
    expect(detector.observe([match(2, 1)])).toEqual([]);
  });
  it.each([1, 2, 3])('preserves a basketball delta of %i for the animation plugin', (points) => {
    const detector = new ScoreDetector();
    detector.observe([match(70, 68, 'basketball')]);
    expect(detector.observe([match(70 + points, 68, 'basketball')])[0]).toMatchObject({
      points,
      event: 'basket',
      side: 'home',
    });
  });
  it('keeps baselines across list removals and supports generic sports', () => {
    const detector = new ScoreDetector();
    detector.observe([match(1, 0, 'hockey')]);
    detector.observe([]);
    expect(detector.observe([match(2, 0, 'hockey')])[0].event).toBe('score');
  });
});
