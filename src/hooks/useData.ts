import { useQueries, useQuery } from '@tanstack/react-query';
import { api } from '../api/requests';
import { apiConfig } from '../api/config';
import { keys } from '../api/query';
import type { Match, Commentary } from '../api/types';
import { useLive } from '../features/live/context';

export function useMatches() {
  const { status } = useLive();
  return useQuery({
    queryKey: keys.matches,
    queryFn: ({ signal }) => api.matches(signal),
    refetchInterval: status === 'connected' ? 120000 : apiConfig.pollMs,
  });
}
// Paced concurrent queries keep requests below Arcjet's 50/10s rule.
// Individual cache keys are shared by all views. The global semaphore also
// prevents navigation from producing a second wave of the same endpoint calls.
let active = 0;
const queue: Array<() => void> = [];
async function limited<T>(task: () => Promise<T>): Promise<T> {
  if (active >= apiConfig.eventConcurrency)
    await new Promise<void>((resolve) => queue.push(resolve));
  active++;
  try {
    return await task();
  } finally {
    active--;
    queue.shift()?.();
  }
}
export function useEvents(matches: Match[]) {
  const { status } = useLive();
  const queries = useQueries({
    queries: matches.map((match) => ({
      queryKey: keys.events(match.id),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        limited(async () => {
          if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
          // Pace at most ~30 event calls per 10 seconds, reserving room for writes.
          await new Promise((resolve) => setTimeout(resolve, 1000));
          return api.commentary(match.id, signal);
        }),
      refetchInterval: status === 'connected' ? 180000 : 90000,
    })),
  });
  return {
    data: queries.flatMap((query) => query.data ?? []) as Commentary[],
    isPending: queries.some((query) => query.isPending),
    failed: queries.filter((query) => query.isError).length,
    capped: queries.filter((query) => (query.data?.length ?? 0) >= apiConfig.limit).length,
    loaded: queries.filter((query) => query.isSuccess).length,
    retry: () => {
      for (const query of queries) if (query.isError) void query.refetch();
    },
  };
}
