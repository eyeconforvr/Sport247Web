import { useQuery } from '@tanstack/react-query';
import { Wifi, Server, ShieldCheck } from 'lucide-react';
import { api } from '../api/requests';
import { apiConfig, websocketUrl } from '../api/config';
import { useLive } from '../features/live/context';
import {
  Badge,
  Card,
  CardTitle,
  ErrorState,
  Skeleton,
  JsonInspector,
  Notice,
} from '../components/ui';
export default function Service() {
  const health = useQuery({
    queryKey: ['health'],
    queryFn: ({ signal }) => api.health(signal),
    refetchInterval: 60000,
  });
  const welcome = useQuery({ queryKey: ['welcome'], queryFn: ({ signal }) => api.welcome(signal) });
  const live = useLive();
  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow mb-2 text-green">BEHIND THE SCOREBOARD</p>
        <h1 className="page-title">Connection room.</h1>
        <p className="mt-3 text-muted">
          Know what’s connected, what’s reported, and where your data comes from.
        </p>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-3">
        <Card>
          <CardTitle action={<Server size={18} />}>API liveness</CardTitle>
          {health.isPending ? (
            <Skeleton rows={1} />
          ) : health.isError ? (
            <ErrorState error={health.error} retry={() => void health.refetch()} />
          ) : (
            <>
              <Badge tone="live">{health.data.status}</Badge>
              <JsonInspector title="Health response" value={health.data} />
            </>
          )}
          <p className="mt-4 text-xs text-muted">
            The health endpoint does not query PostgreSQL or verify provider access.
          </p>
        </Card>
        <Card>
          <CardTitle action={<Wifi size={18} />}>Live transport</CardTitle>
          <Badge tone={live.status === 'connected' ? 'live' : 'warning'}>{live.status}</Badge>
          <p className="mt-4 text-xs text-muted">{live.note}</p>
          <p className="mt-4 break-all font-mono text-xs">{websocketUrl()}</p>
        </Card>
        <Card>
          <CardTitle action={<ShieldCheck size={18} />}>Backend welcome</CardTitle>
          {welcome.isPending ? (
            <Skeleton rows={1} />
          ) : welcome.isError ? (
            <ErrorState error={welcome.error} retry={() => void welcome.refetch()} />
          ) : (
            <p className="font-semibold">{welcome.data}</p>
          )}
          <p className="mt-4 text-xs text-muted">
            Request base: <code>{apiConfig.baseUrl}</code>
          </p>
        </Card>
      </div>
      <Card>
        <CardTitle>Data & access notes</CardTitle>
        <div className="space-y-4">
          <Notice>
            The backend has no user authentication. Its Arcjet rules protect traffic, but do not
            authorize users. Match comments are published directly to the connected API.
          </Notice>
          <p className="text-sm text-muted">
            WebSocket connectivity does not mean the sports feed is up to the second. The football
            importer defaults to 30-minute refreshes; use each match’s score and event timestamps to
            judge freshness.
          </p>
          <p className="text-sm text-muted">
            The latest 100 matches and up to 100 events per match form the analytics window. There
            are no official standings, positional data, possession, player ratings, xG, or
            historical lookup endpoints.
          </p>
          <p className="text-sm text-muted">
            When live transport disconnects, the app reconnects with capped backoff and uses REST
            refreshes. Reconnecting re-subscribes and reloads active data to recover missed
            messages.
          </p>
        </div>
      </Card>
    </div>
  );
}
