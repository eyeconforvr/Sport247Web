# Implementation summary

## 1. Discovery — 26 November 2026

Inspected the backend before authoring UI. Recorded all six HTTP endpoints,
all Match/Commentary fields, nested provider metadata, errors and WebSocket
messages in docs/API_INVENTORY.md. The screenshot is a layout/style reference,
not a source of sports data. No basketball statistics were invented.

## 2. Architecture decisions

A standalone Git repository, separate from the backend. React, Vite, strict
TypeScript, Tailwind and one TanStack Query cache. Typed requests and runtime
response validation live outside components. A Vite proxy handles HTTP and WS
without modifying the backend's security/CORS settings. All design tokens live
in src/theme/tokens.ts and feed Tailwind, SVG charts and CSS motion variables.

## 3. Backend constraints

No ID endpoint, pagination, authentication, CORS policy, player profiles, official
standings or shots. Analytics are derived only from the newest 100 matches and
up to 100 commentary rows each. Missing/failed event requests are explicitly
reported. Match detail outside this list is unavailable. Provider state and
WebSocket connectivity are shown independently. Free importer cadence remains
a backend constraint; the browser does not claim to accelerate it.

## 4. Visual and product clarification

Added the second reference’s dark match-centre treatment alongside the lighter
overview. The user then specified feed-driven matches: removed manual fixture
creation and its empty-state CTA. POST /matches remains documented but deliberately
unexposed. Optional editorial commentary is separate from imported event data.

## 5. Implementation and verification

Built the shared design-system primitives, query-backed feature pages, schema
inspectors, optional editorial notes and a registry of score animations. One
WebSocket provider keeps the query cache synchronized and detects positive
score deltas centrally, avoiding initial-load and re-render celebrations. It
cancels conflicting REST queries before socket upserts and reloads data after
reconnection. Event-history requests are paced to fit backend rate limits.

Ran actual backend routes, database migrations, importer normalization and
WebSocket broadcasts with a disposable local PostgreSQL instance. Provider
responses were deterministic test input; Arcjet alone was mocked in the test
adapter. No backend source was changed and no Neon or provider quota was used.

Browser verification exposed a two-digit score layout overlap, a navigation
locator that matched a background link instead of the mobile drawer, and low
contrast in dark-context chips. Fixed the layout, scoped the test selector,
added mobile focus containment/Escape handling and adjusted semantic colors.
Screenshots in docs/previews contain clearly named integration-test fixtures.

Quality gates: strict production build, zero-warning ESLint, Prettier, seven
pure calculation/detector tests and browser integration scenarios covering live
scores, exactly-once motion, repeated values, negative corrections, retractions,
editorial publishing, resubscription, REST fallback, error/empty states, mobile
overflow and reduced motion. No unexpected browser console/page errors in the
normal end-to-end workflow.

## 6. Repository handoff

Created as its own Git repository and delivered beside Sport247, never nested
inside the backend. No GitHub remote is configured or published. The default
local proxy targets the separate backend on port 8000. Production hosting must
supply a same-origin reverse proxy or explicit backend CORS configuration; the
Vite development proxy is not a production server.

## 7. Match-scoped comments and unified theme

Removed the Commentary Desk route and the Publish event tab. Each match centre
now keeps its Latest Moments conversation and message-only Publish Comment form
visible alongside analytics, independently of the selected analytics tab. Match
identity is supplied by the route; the request asks for no event fields. Comments
are trimmed, submit is locked while pending, successful posts clear the text and
update the existing cache. Overview moments link to their exact match conversation.
The feed also explicitly filters on match ID to prevent cross-match display.

Replaced page-specific dark overrides and the forced-dark spotlight card with
shared light/dark palettes in the existing theme file. Tailwind uses RGB CSS
variables (including alpha utilities); SVG charts consume the same variables.
An accessible switch in the global header sets the complete site mode and stores
it locally, with system-preference fallback and cross-tab synchronization.

Validation extends the browser workflow to message-only payloads, disabled blank
comments, match isolation, removed navigation/tab entries, theme consistency and
persistence, and existing live/reconnect/scoring behavior. Browser tests run the
frontend on a separate port so the user’s development session stays available.
