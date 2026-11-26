import { useState } from 'react';
import { Search } from 'lucide-react';
import { useMatches } from '../hooks/useData';
import { MatchCard } from '../features/matches/MatchCard';
import { Card, ErrorState, Skeleton, EmptyState } from '../components/ui';
import { DataWindow } from '../components/DataWindow';
import { title } from '../utils/format';
import { leagueName } from '../features/analytics/compute';
export default function Matches({ liveOnly = false }: { liveOnly?: boolean }) {
  const query = useMatches();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [sport, setSport] = useState('all');
  const all = query.data ?? [];
  const matches = all
    .filter(
      (match) =>
        (!liveOnly || match.status === 'live') &&
        (status === 'all' || match.status === status) &&
        (sport === 'all' || sport === match.sport) &&
        `${match.homeTeam} ${match.awayTeam} ${leagueName(match)} ${match.id}`
          .toLowerCase()
          .includes(search.toLowerCase()),
    )
    .sort((a, b) => +new Date(b.startTime) - +new Date(a.startTime));
  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="eyebrow mb-2 text-green">
            {liveOnly ? 'FOLLOW THE MOMENT' : 'THE FIXTURE BOOK'}
          </p>
          <h1 className="page-title">{liveOnly ? 'Live centre.' : 'Every match. More detail.'}</h1>
          <p className="mt-3 text-sm text-muted">
            {liveOnly
              ? 'Live match status, delivered through your backend. Reported clocks are not extrapolated.'
              : 'Explore the loaded fixtures. Choose a match to follow its story.'}
          </p>
        </div>
      </div>
      <Card>
        <div className="flex flex-col gap-3 sm:flex-row">
          <label className="relative flex-1">
            <span className="sr-only">Search teams or competition</span>
            <Search size={16} className="absolute left-3 top-3 text-muted" />
            <input
              className="mt-0 pl-10"
              placeholder="Search teams, competition or match ID…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          <label className="sm:w-40">
            <span className="sr-only">Sport</span>
            <select
              className="mt-0"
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
          </label>
          {!liveOnly && (
            <label className="sm:w-40">
              <span className="sr-only">Match status</span>
              <select
                className="mt-0"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                <option value="all">All statuses</option>
                {[
                  'scheduled',
                  'live',
                  'finished',
                  'postponed',
                  'cancelled',
                  'suspended',
                  'abandoned',
                  'unknown',
                ].map((item) => (
                  <option key={item} value={item}>
                    {title(item)}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </Card>
      <DataWindow matches={all.length} />
      {query.isPending ? (
        <Skeleton rows={5} />
      ) : query.isError ? (
        <ErrorState error={query.error} retry={() => void query.refetch()} />
      ) : !matches.length ? (
        <Card>
          <EmptyState title={liveOnly ? 'A quiet moment between games' : 'No matching fixtures'}>
            {liveOnly
              ? 'No loaded fixtures are marked live. Scheduled fixtures are available in Matches.'
              : 'Try another search or filter, or check your backend’s football importer.'}
          </EmptyState>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
          {matches.map((match) => (
            <MatchCard key={match.id} match={match} />
          ))}
        </div>
      )}
    </div>
  );
}
