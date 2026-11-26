import { z } from 'zod';
const nullableText = z.string().nullable();
const json = z.record(z.string(), z.unknown()).nullable();
export const matchSchema = z.object({
  id: z.number().int(),
  sport: z.string(),
  homeTeam: z.string(),
  awayTeam: z.string(),
  status: z.enum([
    'scheduled',
    'live',
    'finished',
    'postponed',
    'cancelled',
    'suspended',
    'abandoned',
    'unknown',
  ]),
  startTime: z.string(),
  endTime: nullableText,
  homeScore: z.number().int(),
  awayScore: z.number().int(),
  provider: nullableText,
  externalMatchId: nullableText,
  providerStatus: nullableText,
  elapsed: z.number().int().nullable(),
  providerMetadata: json,
  lastSyncedAt: nullableText,
  lastEventsSyncedAt: nullableText,
  createdAt: z.string(),
});
export const commentarySchema = z.object({
  id: z.number().int(),
  matchId: z.number().int(),
  minute: z.number().int().nullable(),
  sequence: z.number().int(),
  period: nullableText,
  eventType: nullableText,
  actor: nullableText,
  team: nullableText,
  message: z.string(),
  metadata: json,
  tags: z.array(z.string()).nullable(),
  provider: nullableText,
  externalEventId: nullableText,
  isRetracted: z.boolean(),
  createdAt: z.string(),
});
export type Match = z.infer<typeof matchSchema>;
export type Commentary = z.infer<typeof commentarySchema>;
export type CreateMatch = Pick<Match, 'sport' | 'homeTeam' | 'awayTeam' | 'startTime'> & {
  endTime: string;
  homeScore?: number;
  awayScore?: number;
};
export interface CreateCommentary {
  message: string;
  minute?: number;
  sequence?: number;
  period?: string;
  eventType?: string;
  actor?: string;
  team?: string;
  metadata?: Record<string, unknown>;
  tags?: string[];
}
export const liveMessageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('welcome') }),
  z.object({ type: z.enum(['subscribed', 'unsubscribed']), matchId: z.number() }),
  z.object({ type: z.literal('error'), message: z.string() }),
  z.object({ type: z.enum(['match_created', 'match_updated']), data: matchSchema }),
  z.object({ type: z.enum(['commentary', 'commentary_updated']), data: commentarySchema }),
]);
export type LiveMessage = z.infer<typeof liveMessageSchema>;
