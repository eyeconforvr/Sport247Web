// Test-only adapter: real Sport247 routers, schema, PostgreSQL store, importer,
// and WebSocket server. Deterministic provider input; no external feed calls.
// Arcjet is mocked here only, never in production source.
import { mock } from 'node:test';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import http from 'node:http';
const backend = process.env.SPORT247_BACKEND_DIR || path.resolve('../Sport247');
if (
  !process.env.TEST_DATABASE_URL ||
  !/127\.0\.0\.1|localhost/.test(new URL(process.env.TEST_DATABASE_URL).hostname)
)
  throw Error('A disposable local TEST_DATABASE_URL is required');
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.FOOTBALL_SYNC_ENABLED = 'false';
const requireBackend = createRequire(path.join(backend, 'package.json'));
const express = requireBackend('express');
const { migrate } = requireBackend('drizzle-orm/node-postgres/migrator');
const load = (file) => import(pathToFileURL(path.join(backend, file)).href);
mock.module(pathToFileURL(path.join(backend, 'src/arcjet.js')).href, {
  namedExports: { wsArcjet: null },
});
const { db, pool } = await load('src/db/db.js');
const { matches } = await load('src/db/schema.js');
const { matchRouter } = await load('src/routes/matches.js');
const { commentaryRouter } = await load('src/routes/commentary.js');
const { attachWebSocketServer } = await load('src/ws/server.js');
const { createFootballStore } = await load('src/ingestion/football-store.js');
const { createFootballSync } = await load('src/ingestion/football-sync.js');
await migrate(db, { migrationsFolder: path.join(backend, 'drizzle') });
await pool.query('TRUNCATE commentary, matches RESTART IDENTITY CASCADE');
const clock = new Date();
const fixture = (id, home, away, status, hs, as, days = 0) => ({
  fixture: {
    id,
    date: new Date(+clock - days * 86400000).toISOString(),
    status: { short: status, elapsed: status === '1H' ? 34 : status === '2H' ? 68 : null },
  },
  league: { id: 39, name: 'Integration Test League', season: 2026 },
  teams: { home: { id: id * 2, name: home }, away: { id: id * 2 + 1, name: away } },
  goals: { home: hs, away: as },
  score: {
    halftime: { home: 1, away: 0 },
    fulltime: { home: hs, away: as },
    extratime: { home: null, away: null },
    penalty: { home: null, away: null },
  },
});
let current = fixture(101, 'Riverside FC', 'Northbridge United', '2H', 2, 1);
const others = [
  fixture(102, 'Oakwood Athletic', 'Westfield City', '1H', 0, 0),
  fixture(103, 'Riverside FC', 'Northbridge United', 'FT', 1, 0, 1),
  fixture(104, 'Oakwood Athletic', 'Westfield City', 'FT', 2, 3, 2),
  fixture(105, 'Northbridge United', 'Westfield City', 'NS', null, null, -1),
  fixture(106, 'Riverside FC', 'Oakwood Athletic', 'FT', 2, 2, 3),
];
const goal = (minute, player, team, teamId, type = 'Goal', detail = 'Normal Goal') => ({
  time: { elapsed: minute, extra: null },
  team: { id: teamId, name: team },
  player: { id: 500 + minute, name: player },
  assist: { id: 700, name: 'J. Williams' },
  type,
  detail,
  comments: 'Deterministic integration-test event',
});
let timeline = [
  goal(15, 'A. Morgan', 'Riverside FC', 202),
  goal(54, 'T. Benson', 'Riverside FC', 202),
  goal(63, 'L. Carvalho', 'Northbridge United', 203),
  goal(29, 'D. Hughes', 'Northbridge United', 203, 'Card', 'Yellow Card'),
  goal(61, 'S. Patel', 'Riverside FC', 202, 'subst', 'Substitution 1'),
];
const store = createFootballStore(db, 90);
const app = express();
app.use(express.json());
const server = http.createServer(app);
const broadcasts = attachWebSocketServer(server);
Object.assign(app.locals, broadcasts);
app.get('/', (_req, res) => res.send('Hello from Sport247!'));
app.get('/healthz', (_req, res) => res.json({ status: 'ok' }));
app.use('/matches', matchRouter);
app.use('/matches/:id/commentary', commentaryRouter);
const sync = createFootballSync({
  config: { league: 39, season: 2026, intervalMs: 1800000 },
  store,
  broadcasts,
  pause: async () => {},
  client: {
    get: async (endpoint, params) =>
      endpoint === '/fixtures'
        ? [current, ...others]
        : params.fixture === '101'
          ? timeline
          : [goal(20, 'A. Player', 'Oakwood Athletic', 204)],
  },
});
await sync.syncOnce();
await db.insert(matches).values({
  sport: 'basketball',
  homeTeam: 'Eastside Hoops',
  awayTeam: 'Westside Hoops',
  status: 'live',
  homeScore: 70,
  awayScore: 68,
  startTime: clock,
});
app.post('/_test/score', async (req, res) => {
  current = { ...current, goals: { home: Number(req.body.home), away: 1 } };
  await sync.syncOnce();
  res.json({ ok: true });
});
app.post('/_test/retract', async (_req, res) => {
  timeline = timeline.filter((event) => event.player.name !== 'T. Benson');
  await sync.syncOnce();
  res.json({ ok: true });
});
app.post('/_test/basket', async (req, res) => {
  const { rows } = await pool.query(
    'UPDATE matches SET home_score = $1 WHERE sport = $2 RETURNING *',
    [Number(req.body.home), 'basketball'],
  );
  const all = await db.select().from(matches);
  const match = all.find((match) => match.id === rows[0].id);
  broadcasts.broadcastMatchUpdated(match.id, match);
  res.json({ ok: true });
});
app.post('/_test/disconnect', (_req, res) => {
  for (const client of broadcasts.wss.clients) client.close(1012, 'Integration test');
  res.json({ ok: true });
});
app.post('/_test/fail-next', (_req, res) => {
  res.json({ ok: true });
});
server.listen(8010, '127.0.0.1', () => console.log('Real backend test adapter listening on 8010'));
process.on('SIGTERM', () => {
  for (const client of broadcasts.wss.clients) client.terminate();
  broadcasts.wss.close();
  server.close();
  void pool.end().then(() => process.exit(0));
});
