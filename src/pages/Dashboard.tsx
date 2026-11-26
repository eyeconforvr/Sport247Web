import { useState } from 'react';
import { Activity, CircleDot, Flag, Trophy } from 'lucide-react';
import { useMatches, useEvents } from '../hooks/useData';
import {
  Card,
  CardTitle,
  StatTile,
  Skeleton,
  ErrorState,
  EmptyState,
  TextLink,
  Badge,
} from '../components/ui';
import { DataWindow } from '../components/DataWindow';
import { MatchCard } from '../features/matches/MatchCard';
import { EventFeed } from '../features/matches/EventFeed';
import { PlayerTable, FormTable } from '../features/analytics/Tables';
import { TrendChart, BarChart } from '../features/analytics/Charts';
import { activeEvents, eventKind, scoreTrend } from '../features/analytics/compute';
import { number, title } from '../utils/format';
export default function Dashboard() {
  const query = useMatches();
  const [sport, setSport] = useState('all');
  const all = query.data ?? [];
  const matches = sport === 'all' ? all : all.filter((match) => match.sport === sport);
  const histories = useEvents(matches);
  const events = activeEvents(histories.data);
  const featured =
    matches.find((match) => match.status === 'live' && match.sport.toLowerCase() === 'football') ||
    matches.find((match) => match.status === 'live') ||
    matches.find((match) => match.status === 'scheduled') ||
    matches[0];
  const finished = matches.filter((match) => match.status === 'finished');
  const score = finished.reduce((total, match) => total + match.homeScore + match.awayScore, 0);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="eyebrow mb-2 text-green">YOUR MATCHDAY, CONNECTED</p>
          <h1 className="page-title">
            The game,
            <br />
            <span className="text-muted">in perspective.</span>
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <Badge>Match intelligence</Badge>
          <label className="sr-only" htmlFor="dashboard-sport">
            Filter dashboard by sport
          </label>
          <select
            id="dashboard-sport"
            className="w-40"
            value={sport}
            onChange={(event) => setSport(event.target.value)}
          >
            <option value="all">All sports</option>
            {[...new Set(all.map((match) => match.sport))].map((item) => (
              <option key={item} value={item}>
                {title(item)}
              </option>
            ))}
          </select>
        </div>
      </div>
      {query.isPending ? (
        <Skeleton rows={4} />
      ) : query.isError && !query.data ? (
        <ErrorState error={query.error} retry={() => void query.refetch()} />
      ) : (
        <>
          {query.isError && <ErrorState error={query.error} retry={() => void query.refetch()} />}
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <StatTile
              label="In play"
              value={matches.filter((match) => match.status === 'live').length}
              detail="Fixtures reported live by the backend"
              icon={<Activity size={17} />}
            />
            <StatTile
              label="Fixtures tracked"
              value={matches.length}
              detail={`${finished.length} completed · ${matches.filter((match) => match.status === 'scheduled').length} upcoming`}
              icon={<Trophy size={17} />}
            />
            <StatTile
              label="Saved moments"
              value={histories.loaded === 0 && histories.isPending ? '—' : number(events.length)}
              detail={`${histories.data.filter((event) => event.isRetracted).length} withdrawn events excluded`}
              icon={<Flag size={17} />}
            />
            <StatTile
              label="Scores / final"
              value={finished.length ? number(score / finished.length) : '—'}
              detail={
                sport === 'all'
                  ? 'Mixed-sport sample · select a sport to compare'
                  : 'Combined home + away, completed matches'
              }
              icon={<CircleDot size={17} />}
            />
          </div>
          <DataWindow matches={matches.length} events={histories} />
          {!matches.length ? (
            <Card>
              <EmptyState title="Waiting for the football feed">
                Fixtures appear when the backend’s API-Football importer supplies them. Check the
                provider key, league, season, migrations, and sync logs. No sample scores are
                substituted for your data.
              </EmptyState>
            </Card>
          ) : (
            <>
              <div className="grid gap-5 xl:grid-cols-5">
                <div className="xl:col-span-2">
                  {featured && <MatchCard match={featured} featured />}
                </div>
                <Card className="xl:col-span-3">
                  <CardTitle
                    subtitle="A little context behind the score"
                    action={<TextLink to="/matches">All fixtures</TextLink>}
                  >
                    Scoreboard trend
                  </CardTitle>
                  <TrendChart rows={scoreTrend(matches)} />
                </Card>
              </div>
              <div className="grid gap-5 xl:grid-cols-2">
                <Card>
                  <CardTitle
                    subtitle="Recorded actors, not player ratings"
                    action={<Badge>{events.length} events</Badge>}
                  >
                    On the scoresheet
                  </CardTitle>
                  {histories.loaded === 0 && histories.isPending ? (
                    <Skeleton />
                  ) : (
                    <PlayerTable events={events} />
                  )}
                </Card>
                <Card>
                  <CardTitle subtitle="Results from loaded completed fixtures · not official standings">
                    Team form
                  </CardTitle>
                  <FormTable matches={matches} />
                </Card>
              </div>
              <div className="grid gap-5 lg:grid-cols-2">
                <Card>
                  <CardTitle subtitle="Across the histories loaded above">
                    The shape of the action
                  </CardTitle>
                  {histories.loaded === 0 && histories.isPending ? (
                    <Skeleton />
                  ) : (
                    <BarChart
                      rows={[...new Set(events.map(eventKind))].map((kind) => ({
                        label: title(kind),
                        value: events.filter((event) => eventKind(event) === kind).length,
                      }))}
                      description="Non-retracted recorded events by type. Missing events are not estimated."
                    />
                  )}
                </Card>
                <Card>
                  <CardTitle
                    subtitle="Follow each moment to its match conversation"
                    action={<TextLink to="/matches">Choose a match</TextLink>}
                  >
                    Latest moments
                  </CardTitle>
                  {histories.loaded === 0 && histories.isPending ? (
                    <Skeleton />
                  ) : (
                    <EventFeed events={histories.data} matches={matches} compact />
                  )}
                </Card>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
