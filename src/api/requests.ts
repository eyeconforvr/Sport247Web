import { z } from 'zod';
import { apiConfig } from './config';
import { matchSchema, commentarySchema } from './types';
import type { CreateMatch, CreateCommentary } from './types';
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public details?: unknown,
  ) {
    super(message);
  }
}
async function request<T>(
  path: string,
  schema: z.ZodType<T>,
  options: RequestInit = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${apiConfig.baseUrl}${path}`, {
      ...options,
      headers: { Accept: 'application/json', ...options.headers },
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError(
      'Cannot reach Sport247. Check that the backend is running and the proxy is configured.',
      0,
    );
  }
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    const object = body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
    throw new ApiError(
      typeof object.error === 'string' ? object.error : `Request failed (${response.status})`,
      response.status,
      object.details,
    );
  }
  const body: unknown = response.headers.get('content-type')?.includes('application/json')
    ? await response.json()
    : await response.text();
  const parsed = schema.safeParse(body);
  if (!parsed.success)
    throw new ApiError(
      'The backend response does not match the expected API contract. Check deployed migrations and versions.',
      response.status,
      parsed.error.issues,
    );
  return parsed.data;
}
const post = (body: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});
export const api = {
  welcome: (signal?: AbortSignal) => request('/', z.string(), { signal }),
  health: (signal?: AbortSignal) =>
    request('/healthz', z.object({ status: z.literal('ok') }), { signal }),
  matches: async (signal?: AbortSignal) =>
    (
      await request(`/matches?limit=${apiConfig.limit}`, z.object({ data: z.array(matchSchema) }), {
        signal,
      })
    ).data,
  commentary: async (id: number, signal?: AbortSignal) =>
    (
      await request(
        `/matches/${id}/commentary?limit=${apiConfig.limit}`,
        z.object({ data: z.array(commentarySchema) }),
        { signal },
      )
    ).data,
  createMatch: async (body: CreateMatch) =>
    (await request('/matches', z.object({ data: matchSchema }), post(body))).data,
  createCommentary: async (id: number, body: CreateCommentary) =>
    (await request(`/matches/${id}/commentary`, z.object({ data: commentarySchema }), post(body)))
      .data,
};
