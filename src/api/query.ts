import { QueryClient } from '@tanstack/react-query';
import { ApiError } from './requests';
import { apiConfig } from './config';
import type { Match, Commentary } from './types';
export const keys = {
  matches: ['matches'] as const,
  events: (id: number) => ['commentary', id] as const,
};
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: apiConfig.staleTime,
      retry: (count, error) =>
        count < 1 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
      refetchOnWindowFocus: true,
    },
    mutations: { retry: false },
  },
});
export function cacheMatch(match: Match, client = queryClient) {
  client.setQueryData<Match[]>(keys.matches, (previous) => {
    if (!previous) return previous;
    const found = previous.some((item) => item.id === match.id);
    return (
      found ? previous.map((item) => (item.id === match.id ? match : item)) : [match, ...previous]
    )
      .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
      .slice(0, apiConfig.limit);
  });
}
export function cacheEvent(event: Commentary, client = queryClient) {
  client.setQueryData<Commentary[]>(keys.events(event.matchId), (previous) => {
    if (!previous) return previous;
    return [event, ...previous.filter((item) => item.id !== event.id)]
      .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt) || b.id - a.id)
      .slice(0, apiConfig.limit);
  });
}
