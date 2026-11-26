# Backend discovery inventory — before UI implementation

Inspected Sport247/src/server.js, routes, validation, db/schema.js, arcjet.js,
ws/server.js, and providers/api-football.js on 26 November 2026.

## HTTP contract and UI checklist

- GET / → text `Hello from Sport247!`: service page connection diagnostic.
- GET /healthz → `{status:"ok"}`: service health badge; not database readiness.
- GET /matches?limit=100 → `{data:Match[]}`: dashboard, matches, live, detail lookup.
  Default 50, maximum 100, newest `createdAt` first. No pagination/total.
- POST /matches → HTTP 201 `{data:Match}`: intentionally not exposed after the user’s feed-only fixture clarification. The typed client documents the contract but never creates matches from the UI. Required sport,
  homeTeam, awayTeam, timezone-qualified startTime/endTime (end > start).
  Optional nonnegative integer homeScore/awayScore. Status determined by server.
- GET /matches/:id/commentary?limit=100 → `{data:Commentary[]}`: dashboard activity,
  player activity, event charts, match detail and event inspector. Maximum/default
  100 per match, newest `createdAt` first. No pagination/total.
- POST /matches/:id/commentary → HTTP 201 `{data:Commentary}`: inline match comment form.
  Required nonblank message. Optional minute (nonnegative integer), sequence
  (nonnegative integer; default 0), period, eventType, actor, team, metadata
  (object), tags (string[]). FK enforces existing match. The current UI sends only
  message and its internal eventType `comment`; all optional details remain
  supported by the backend but are not requested from commenters.
- Errors → `{error:string,details?:unknown}` (400 validation; 500 persistence;
  protected routes can return 403/429; HTTP security errors return 503).
  UI retains typed error status, message and expandable details. Network/invalid
  response errors are distinct. POST requests are never automatically retried.

## Every Match field → UI

| Field                                                                             | Type                                                                    | Consumption                                                    |
| --------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------- |
| id                                                                                | number                                                                  | Routes, references, inspector                                  |
| sport                                                                             | string                                                                  | Sport filters, labels, animation registry, grouped comparisons |
| homeTeam, awayTeam                                                                | string                                                                  | Scoreboards, comparisons, local team form, H2H                 |
| status                                                                            | scheduled/live/finished/postponed/cancelled/suspended/abandoned/unknown | Badges, filters, aggregate counts                              |
| startTime                                                                         | ISO date string                                                         | Schedule, trends, local sorting                                |
| endTime                                                                           | ISO string or null                                                      | Detail match information                                       |
| homeScore, awayScore                                                              | integer                                                                 | Scores, result calculations, score-change animations           |
| provider                                                                          | string or null                                                          | Source badge, inspector                                        |
| externalMatchId                                                                   | string or null                                                          | Source reference, inspector                                    |
| providerStatus                                                                    | string or null                                                          | Exact phase badge, inspector                                   |
| elapsed                                                                           | integer or null                                                         | Match clock label (last reported; no invented ticking clock)   |
| providerMetadata                                                                  | object or null                                                          | League name/ID/season, team IDs, raw goal values,              |
| score breakdowns (halftime/fulltime/extratime/penalty), extra time; entire object |
| is exposed in the match inspector, preserving unknown future provider keys        |
| lastSyncedAt, lastEventsSyncedAt                                                  | ISO string or null                                                      | Separate score/event freshness                                 |
| createdAt                                                                         | ISO string                                                              | Record creation, table ordering, inspector                     |

All SQL timestamps serialize to JSON strings. Nullable fields remain nullable.

## Every Commentary field → UI

| Field                     | Type             | Consumption                                                 |
| ------------------------- | ---------------- | ----------------------------------------------------------- |
| id, matchId               | number           | Deduplication, upsert, match links, inspector               |
| minute                    | integer or null  | Timeline and event-distribution bins                        |
| sequence                  | integer          | Stable timeline tie-break and inspector                     |
| period                    | string or null   | Timeline period label                                       |
| eventType                 | string or null   | Event badges, charts, player activity                       |
| actor                     | string or null   | Player activity table, event text                           |
| team                      | string or null   | Team comparison, event labels                               |
| message                   | string           | Commentary feed                                             |
| metadata                  | object or null   | Assist/event details, complete event inspector              |
| tags                      | string[] or null | Event chips and inspector                                   |
| provider, externalEventId | string or null   | Source/provenance inspector                                 |
| isRetracted               | boolean          | Correction badge; excluded from analytics; optional display |
| createdAt                 | ISO string       | Feed freshness and inspector                                |

Provider event metadata: source, event.time.elapsed/extra, event.team.id/name,
event.player.id/name, event.assist.id/name, event.type/detail/comments. These are
shown without implying complete player profiles or official statistical coverage.

## WebSocket contract

/ws shares the HTTP server; no SSE exists.

Client sends `{type:"subscribe"|"unsubscribe",matchId:positiveSafeInteger}`.
Server sends `{type:"welcome"}`, `{type:"subscribed"|"unsubscribed",matchId}`,
`{type:"error",message}`, or `{type,event.data}` as below:

- match_created → full Match; all connections; insert into list (deduplicate).
- match_updated → full Match; subscribed connections; update matching cache row.
- commentary → full Commentary; subscribers; upsert by local ID.
- commentary_updated → full Commentary; subscribers; upsert corrections/retractions.

UI: one connection per app, subscribes to loaded matches, re-subscribes after
reconnect, invalidates REST caches to recover gaps, falls back to polling.
Connection acknowledgement is transport health, not provider freshness. There
is no event replay, event ID, delivery guarantee or shared cross-instance pub/sub.

## Gaps and explicit solutions

1. No GET /matches/:id: derive detail from loaded list; route ID outside the latest
   100 gets an honest unavailable state. Proposed backend follow-up: ID endpoint
   and cursor pagination. Do not invent an endpoint or imply complete analytics.
2. No official standings, shot locations, possession, xG, shots, profile photos,
   roster, player statistics: show computed sample results, score trends, event
   counts, actors/assists and available head-to-head only. No fake data or shot chart.
3. Up to 100 comments per match: every analytics page labels this data window;
   explicit warning at cap, partial failures visible, no official-season claims.
4. No user auth or CORS middleware: same-origin Vite HTTP/WS proxy works locally.
   The connection room explains the lack of access control. Static hosting later needs
   a same-origin reverse proxy or an explicit backend CORS policy.
5. Free football importer defaults to 30 minutes and can sleep with Render;
   display provider timestamps and distinguish live match status from live transport.
6. football_sync_usage table has no API: no invented quota endpoint/chart.
7. Manual match status/scores are not automatically updated by an exposed API.
   Score animation tests exercise the actual backend importer and WS broadcasters
   against a disposable database with deterministic provider input.
8. No pagination/filter/date endpoint: filtering is client-side on loaded sample.
9. Variable metadata is JSONB: use unknown-valued records and safe runtime guards;
   render full JSON, never assume all optional nested fields exist.

## Scope clarification during implementation

The user explicitly removed manual match creation. POST /matches is inventoried
but intentionally not invoked by the UI. Fixture/team/score updates come only
from the backend importer. POST commentary is now an inline, message-only match
comment workflow and never changes fixture/team/score data. No provider secret is present
in the frontend.
