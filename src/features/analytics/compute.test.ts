import { expect, it } from 'vitest';
import { activeEvents, playerActivity, isGoal, eventBins } from './compute';
import { commentarySchema } from '../../api/types';
const event = commentarySchema.parse({
  id: 1,
  matchId: 1,
  minute: 30,
  sequence: 1,
  period: null,
  eventType: 'goal',
  actor: 'Player',
  team: 'Home',
  message: 'Goal',
  metadata: { event: { detail: 'Normal Goal', assist: { name: 'Assist Player' } } },
  tags: null,
  provider: null,
  externalEventId: null,
  isRetracted: false,
  createdAt: '2026-11-26T10:00:00Z',
});
it('excludes retractions and cancelled goals from derived goal activity', () => {
  expect(activeEvents([event, { ...event, id: 2, isRetracted: true }])).toHaveLength(1);
  expect(isGoal({ ...event, metadata: { event: { detail: 'Missed Penalty' } } })).toBe(false);
  expect(playerActivity([event]).find((row) => row.name === 'Assist Player')?.assists).toBe(1);
  expect(
    playerActivity([{ ...event, eventType: 'subst' }]).some((row) => row.name === 'Assist Player'),
  ).toBe(false);
});
it('uses recorded event minutes and never invents data for missing clocks', () => {
  expect(
    eventBins([event, { ...event, id: 2, minute: null }]).reduce((sum, row) => sum + row.value, 0),
  ).toBe(1);
});
