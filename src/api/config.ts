export const apiConfig = {
  baseUrl: (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, ''),
  wsUrl: import.meta.env.VITE_WS_URL || '',
  limit: 100,
  staleTime: 15000,
  pollMs: 30000,
  eventConcurrency: 3,
};
export function websocketUrl() {
  if (apiConfig.wsUrl) return apiConfig.wsUrl;
  const url = new URL(
    '/ws',
    /^https?:/.test(apiConfig.baseUrl) ? apiConfig.baseUrl : window.location.href,
  );
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  return url.toString();
}
