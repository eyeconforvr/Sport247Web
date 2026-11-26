# Sport247 Web

**Your matchday, in perspective.** A standalone sports intelligence frontend for
Sport247's Express/PostgreSQL backend. Fixtures, teams, scores and match events
come from the backend's API-Football importer. This app never calls the provider
directly or contains a provider/database secret.

## Features

- Dashboard: live counts, completed-result scoring averages, score-by-date chart,
  player event/assist activity, team result comparisons and recent commentary.
- Matches: search and filter the loaded fixtures by team, competition, sport and status.
- Match centre: scores, reported clock, per-team events, event rhythm, player
  activity, loaded head-to-head context, provider score breakdowns and every raw field.
- Live centre: actual WebSocket subscriptions, cache upserts, reconnect/backoff,
  resubscription, REST recovery and periodic polling fallback.
- Scoring motion: football goal/net, basketball basket with point delta, generic
  score plugin. Positive changes only; no initial-load/re-render celebration;
  negative corrections do not animate. Reduced motion preserves a static announcement.
- Match comments: publish a comment directly in each match centre’s always-visible
  Latest Moments panel. The current fixture is selected automatically; only the
  comment text is requested. Comments never change scores or provider events.
  There is no Commentary Desk, publishing tab, or manual fixture creation UI.
- Site-wide light/dark mode: an accessible sliding switch changes every page,
  including charts and forms, and remembers the choice across reloads. Without a
  saved preference, the system colour scheme is used.
- Connection room: welcome endpoint, liveness response, transport state, data scope
  and access-control limitations. Live transport is not proof of fresh provider data.
- Responsive desktop/mobile layouts, shared UI primitives, keyboard focus, accessible
  chart data alternatives, loading/empty/error states and provenance inspectors.

## Stack

React · Vite · strict TypeScript · Tailwind CSS 3 · TanStack Query 5 · React Router ·
Zod response validation · Lucide icons · SVG/CSS charts and motion · Vitest · Playwright.

Tailwind 3 is intentionally used for an explicit theme config wired to one token
module. The dependency lockfile records exact installed versions.

## Run with the backend

Requirements: Node.js 24 recommended (minimum 22.12), npm, and your separate
Sport247 backend configured with PostgreSQL, its migrations and Arcjet. Enable
its API-Football importer there with a covered league/season if you want real fixtures.

In the backend repository:

```sh
npm ci
npm run db:migrate
npm run dev
```

In **this separate repository**:

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Open http://127.0.0.1:5173. The Vite proxy forwards `/api/*` to
http://127.0.0.1:8000 and `/ws` upgrades to the same backend. No backend CORS
change is required locally. The backend is not copied into this repository.

| Variable               | Default                   | Meaning                                         |
| ---------------------- | ------------------------- | ----------------------------------------------- |
| `VITE_API_BASE_URL`    | `/api`                    | Browser HTTP base URL                           |
| `VITE_WS_URL`          | derived same-origin `/ws` | Optional explicit `ws://` or `wss://` URL       |
| `BACKEND_PROXY_TARGET` | `http://127.0.0.1:8000`   | Vite development proxy destination; server-only |

For an absolute HTTP API base, the default WebSocket URL uses that origin's
`/ws`; override it when your reverse proxy uses a different path. Never put
`DATABASE_URL`, `ARCJET_KEY` or `API_FOOTBALL_KEY` in any `VITE_*` variable.

The development proxy does not exist in built static files. A production host
must reverse-proxy `/api` and `/ws` to the backend, or you must configure absolute
URLs and an explicit backend CORS policy. Serve SPA routes through `index.html`.
The backend currently has no CORS middleware or user authentication. Arcjet may
reject clients according to its configured bot/rate-limit rules; the frontend
surfaces those errors and never silently bypasses protection.

## Data boundaries

See [the full endpoint and field inventory](docs/API_INVENTORY.md).

- The API exposes at most 100 newest matches and 100 newest events per match.
  No pagination, total-count or single-match endpoint exists. Detail lookup uses
  the shared loaded list, and explains when an ID is outside that window.
- Derived analytics are labelled as **loaded sample** values, not official standings,
  season statistics or ratings. Event histories are requested with a concurrency
  and pacing limit; partial failures and capped histories are visible.
- No shots, possession, xG, ratings, player portraits, positional heatmaps or pass
  maps are manufactured. Event rhythm means recorded-event distribution only.
- Provider clocks are last-reported minutes, not an invented running timer.
  Imported score/event timestamps remain visible separately from WebSocket health.
- Retracted events remain inspectable but are excluded from counts. Clients merge
  corrections by the local commentary ID. New event messages never imply a score
  unless the actual match score changes.
- With free API-Football settings the backend defaults to 30-minute imports;
  reconnecting/polling the backend cannot make that source fresher. Sleeping
  backend hosting also interrupts updates.

## Architecture

```text
src/
├── api/                  # Environment config, runtime schemas/types, requests, cache
├── components/
│   ├── ui/               # Card, Button, Badge, StatTile, Table, states, inspector
│   └── DataWindow.tsx    # Sample bounds, partial history failures
├── features/
│   ├── analytics/        # Pure calculations, shared tables and SVG charts
│   ├── live/             # One WebSocket provider, reconnect and cache integration
│   ├── matches/          # Scorecards, timeline and match-scoped comment form
│   └── scoring/          # Stateful change detector and reusable animation registry
├── hooks/                # Shared TanStack queries and request pacing
├── pages/                # Overview, matches/live, detail, service
├── theme/tokens.ts       # Colors, type, spacing, radii, motion, chart tokens
├── utils/                # Formatting and unknown-JSON guards
├── App.tsx               # Shared navigation and routing
└── main.tsx              # Theme, router and query providers
```

Components never call `fetch`; all HTTP goes through `api/requests.ts`. API types
are inferred from runtime schemas mirroring the backend. One TanStack Query cache
is shared across pages. Socket messages cancel conflicting in-flight requests
before upserting the same cache. Reconnection refreshes active REST queries.

## Endpoint → UI mapping

| Backend endpoint/message                    | UI                                                                           |
| ------------------------------------------- | ---------------------------------------------------------------------------- |
| `GET /`                                     | Connection room welcome diagnostic                                           |
| `GET /healthz`                              | Connection room liveness badge                                               |
| `GET /matches?limit=100`                    | Dashboard, matches, live centre, match detail and match-scoped conversations |
| `POST /matches`                             | Deliberately not invoked: fixtures are feed-driven, per user clarification   |
| `GET /matches/:id/commentary?limit=100`     | Event feed, activity charts, player activity and event inspectors            |
| `POST /matches/:id/commentary`              | Match centre’s inline Publish Comment form                                   |
| `/ws` welcome/subscribed/unsubscribed/error | Connection state and subscription lifecycle                                  |
| `match_created`                             | Insert/deduplicate a newly imported fixture                                  |
| `match_updated`                             | Score/status cache update and positive-delta animation                       |
| `commentary`, `commentary_updated`          | Event upsert, corrections/retractions and derived analytics                  |

All Match and Commentary fields are used in primary views or expandable full-field
inspectors, including provider metadata and provenance IDs. The internal backend
quota table has no endpoint and is not represented as a fictitious quota chart.

## Add a sport or animation

1. Add a scene component to `src/features/scoring/scenes.tsx` (SVG/CSS; no requests).
2. Add an event kind to `ScoreSignal` and select it in `ScoreDetector.observe`.
3. Register the scene in `src/features/scoring/registry.ts`. It receives `matchId`,
   `side`, `team`, `sport`, `points` and an event identity.
4. Keep the detector's initial baseline and positive-delta rules. Never trigger
   motion during render or from commentary alone. Extend the detector/browser tests.
5. Use theme tokens and honor `prefers-reduced-motion`; retain a textual announcement.

Football and basketball are implemented examples, while unknown sports use a
neutral score announcement. A change of multiple points is one update animation
showing that delta; the API cannot reconstruct separate missed scoring actions.

## Change the theme

Edit `src/theme/tokens.ts`. It supplies Tailwind's semantic colors, fonts, sizes,
spacing and radii plus shared chart colors and animation durations. CSS accesses
the same motion variables installed at startup. Components use semantic utility
classes rather than individual hex values. Light and dark palettes in this same
file provide CSS variables to Tailwind and SVG charts. The header slider switches
all pages together, including the match centre and spotlight cards. The preference
is stored under `sport247-theme` and synchronized across tabs. There are no
page-specific dark overrides.

## Quality checks

```sh
npm run build
npm run lint
npm run format:check
npm test
```

Browser integration requires a **disposable local PostgreSQL database** and the
separate backend checkout (default sibling `../Sport247`):

```sh
npx playwright install chromium
SPORT247_BACKEND_DIR=/absolute/path/to/Sport247 \
TEST_DATABASE_URL=postgresql://test_user@127.0.0.1:55488/postgres \
npm run test:e2e
```

The test adapter applies actual backend migrations, truncates its disposable
`matches`/`commentary` tables, and runs the real routers, store, importer and WS
server. It injects deterministic provider responses and mocks Arcjet only in the
test process; no real provider requests or production database writes occur.
Never point it at a valuable database. Tests check HTTP coverage (excluding the
intentionally unused fixture POST), live scores, one animation per score change,
corrections, reconnect, match comment publishing, mobile overflow, reduced motion,
empty/error states and unexpected browser errors. Preview screenshots contain
explicit integration-test fixtures, not real match results.

## Backend follow-ups

Recommended next backend additions: cursor pagination, `GET /matches/:id`,
authenticated editorial writes, an explicit production CORS policy, richer
provider coverage metadata, and shared pub/sub if multiple API instances are used.
No backend source changes were needed to build this frontend.
# Sport247Web
