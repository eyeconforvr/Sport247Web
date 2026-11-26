import { useState, useEffect } from 'react';
import { Link, useParams, useLocation } from 'react-router-dom';
import { ArrowLeft, CircleDot } from 'lucide-react';
import { useMatches, useEvents } from '../hooks/useData';
import type { Match } from '../api/types';
import {
  Card,
  CardTitle,
  ErrorState,
  EmptyState,
  Skeleton,
  Badge,
  JsonInspector,
} from '../components/ui';
import { DataWindow } from '../components/DataWindow';
import { TeamCrest, MatchBadge } from '../features/matches/MatchCard';
import { ScoreBurst } from '../features/scoring/ScoreBurst';
import { Comparison, BarChart } from '../features/analytics/Charts';
import { PlayerTable, FormTable } from '../features/analytics/Tables';
import { CommentForm } from '../features/matches/CommentForm';
import { EventFeed } from '../features/matches/EventFeed';
import {
  activeEvents,
  eventBins,
  eventKind,
  leagueName,
  teamForm,
} from '../features/analytics/compute';
import { dateTime, object, number } from '../utils/format';
export default function MatchDetail() {
  const { id } = useParams();
  const query = useMatches();
  if (query.isPending) return <Skeleton rows={6} />;
  if (query.isError) return <ErrorState error={query.error} retry={() => void query.refetch()} />;
  const match = query.data.find((item) => item.id === Number(id));
  if (!match)
    return (
      <Card>
        <EmptyState
          title="This match is outside the loaded window"
          action={
            <Link to="/matches" className="font-bold underline">
              Back to matches
            </Link>
          }
        >
          The backend exposes the latest 100 matches and has no single-match lookup endpoint. Check
          the ID or return to the fixture list.
        </EmptyState>
      </Card>
    );
  return <Detail key={match.id} match={match} all={query.data} />;
}
function Detail({ match, all }: { match: Match; all: Match[] }) {
  const { hash } = useLocation();
  useEffect(() => {
    if (hash === '#comments')
      document.getElementById('comments')?.scrollIntoView({ block: 'start' });
  }, [hash, match.id]);
  const histories = useEvents([match]);
  const events = activeEvents(histories.data);
  const [tab, setTab] = useState('overview');
  const metadata = object(match.providerMetadata);
  const league = object(metadata.league);
  const homeEvents = events.filter((event) => event.team === match.homeTeam);
  const awayEvents = events.filter((event) => event.team === match.awayTeam);
  const h2h = all.filter(
    (item) =>
      item.sport === match.sport &&
      item.status === 'finished' &&
      ((item.homeTeam === match.homeTeam && item.awayTeam === match.awayTeam) ||
        (item.homeTeam === match.awayTeam && item.awayTeam === match.homeTeam)),
  );
  const form = teamForm(all.filter((item) => item.sport === match.sport));
  const homeForm = form.find((row) => row.team === match.homeTeam);
  const awayForm = form.find((row) => row.team === match.awayTeam);
  const goalEvents = (team: string) =>
    events.filter((event) => event.team === team && eventKind(event) === 'goal');
  return (
    <div className="space-y-6">
      <Link
        to="/matches"
        className="inline-flex items-center gap-2 text-xs text-muted hover:text-ink"
      >
        <ArrowLeft size={15} />
        Back to matches
      </Link>
     
      <Card className="text-center">
        <p className="eyebrow mb-3 text-muted">
          {leagueName(match)}
          {typeof league.season === 'number' ? ` · ${league.season} season` : ''}
        </p>
        <MatchBadge match={match} />
        <div className="mt-7 grid grid-cols-3 items-start gap-3 sm:gap-6">
          <div className="relative flex min-h-40 flex-col items-center gap-3">
            <TeamCrest name={match.homeTeam} large />
            <h1 className="text-base font-bold sm:text-xl">{match.homeTeam}</h1>
            <p className="text-xs text-muted">
              Home
              {object(metadata.teams).home
                ? ` · #${String(object(object(metadata.teams).home).id)}`
                : ''}
            </p>
            <ScoreBurst matchId={match.id} side="home" />
            {goalEvents(match.homeTeam).map((event) => (
              <p key={event.id} className="text-micro text-muted">
                {event.actor || 'Goal'} {event.minute ?? '—'}′
              </p>
            ))}
          </div>
          <div>
            <p
              className="font-display text-3xl tracking-tighter tabular-nums sm:text-score"
              data-testid={`detail-score-${match.id}`}
            >
              {match.homeScore}
              <span className="mx-2 text-muted">:</span>
              {match.awayScore}
            </p>
            <p className="mt-3 text-xs text-muted">
              {match.elapsed === null
                ? 'Clock not reported'
                : `${match.elapsed}′${typeof metadata.extra === 'number' && metadata.extra > 0 ? ` +${metadata.extra}` : ''} last reported`}
            </p>
            <p className="mt-2 text-micro text-muted">{dateTime(match.startTime)}</p>
          </div>
          <div className="relative flex min-h-40 flex-col items-center gap-3">
            <TeamCrest name={match.awayTeam} away large />
            <h2 className="text-base font-bold sm:text-xl">{match.awayTeam}</h2>
            <p className="text-xs text-muted">
              Away
              {object(metadata.teams).away
                ? ` · #${String(object(object(metadata.teams).away).id)}`
                : ''}
            </p>
            <ScoreBurst matchId={match.id} side="away" />
            {goalEvents(match.awayTeam).map((event) => (
              <p key={event.id} className="text-micro text-muted">
                {event.actor || 'Goal'} {event.minute ?? '—'}′
              </p>
            ))}
          </div>
        </div>
      </Card>
      <div
        onKeyDown={(event) => {
          const buttons = [
            ...event.currentTarget.querySelectorAll<HTMLButtonElement>('[role=tab]'),
          ];
          const current = buttons.findIndex((button) => button === document.activeElement);
          const next =
            event.key === 'Home'
              ? 0
              : event.key === 'End'
                ? buttons.length - 1
                : event.key === 'ArrowRight'
                  ? (current + 1) % buttons.length
                  : event.key === 'ArrowLeft'
                    ? (current + buttons.length - 1) % buttons.length
                    : -1;
          if (next < 0) return;
          event.preventDefault();
          buttons[next]?.click();
          buttons[next]?.focus();
        }}
        className="flex flex-wrap gap-3 border-b border-line"
        role="tablist"
        aria-label="Match centre sections"
      >
        {[
          ['overview', 'Overview'],
          ['events', 'Match timeline'],
          ['data', 'Match data'],
        ].map(([value, label]) => (
          <button
            role="tab"
            aria-selected={tab === value}
            tabIndex={tab === value ? 0 : -1}
            aria-controls={`panel-${value}`}
            id={`tab-${value}`}
            key={value}
            onClick={() => setTab(value)}
            className={`border-b-2 px-3 py-3 text-xs font-semibold ${tab === value ? 'border-green text-green' : 'border-transparent text-muted hover:text-ink'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <DataWindow matches={1} events={histories} />
      <div className="grid items-start gap-5 xl:grid-cols-3">
        <div className="min-w-0 space-y-6 xl:col-span-2">
          <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
            {tab === 'overview' && (
              <div className="space-y-5">
                <div className="grid items-start gap-5 xl:grid-cols-2">
                  <Card>
                    <CardTitle subtitle="From the score and non-retracted recorded events">
                      Team comparison
                    </CardTitle>
                    <div className="mb-5 flex justify-between text-xs">
                      <strong className="text-green">{match.homeTeam}</strong>
                      <strong className="text-orange">{match.awayTeam}</strong>
                    </div>
                    <div className="space-y-5">
                      <Comparison
                        home={match.homeScore}
                        away={match.awayScore}
                        label="Reported score"
                      />
                      <Comparison
                        home={homeEvents.length}
                        away={awayEvents.length}
                        label="Recorded events"
                      />
                      {['goal', 'card', 'subst'].map((type) => (
                        <Comparison
                          key={type}
                          home={homeEvents.filter((event) => eventKind(event) === type).length}
                          away={awayEvents.filter((event) => eventKind(event) === type).length}
                          label={`${type === 'subst' ? 'Substitution' : type} events`}
                        />
                      ))}
                    </div>
                    <p className="mt-5 text-xs text-muted">
                      Event counts are not possession, shots, or official performance ratings.
                    </p>
                  </Card>
                  <Card>
                    <CardTitle subtitle="Distribution of saved events · 15-minute bins">
                      Event rhythm
                    </CardTitle>
                    {histories.isPending && !histories.loaded ? (
                      <Skeleton />
                    ) : (
                      <BarChart
                        rows={eventBins(events)}
                        description="Recorded event counts by match minute."
                      />
                    )}
                  </Card>
                </div>
                <div className="grid gap-5 xl:grid-cols-2">
                  <Card>
                    <CardTitle subtitle="Named actors and assists within this game">
                      Player activity
                    </CardTitle>
                    {histories.isPending && !histories.loaded ? (
                      <Skeleton />
                    ) : (
                      <PlayerTable events={events} />
                    )}
                  </Card>
                  <Card>
                    <CardTitle subtitle="Completed meetings available in the loaded window">
                      Head-to-head context
                    </CardTitle>
                    {!h2h.length ? (
                      <EmptyState title="No completed meetings in this sample">
                        This does not mean the teams have never met. 
                      </EmptyState>
                    ) : (
                      <FormTable matches={h2h} />
                    )}
                    <div className="mt-5 grid grid-cols-2 gap-4 border-t pt-4">
                      <div>
                        <p className="eyebrow text-muted">Home team scoring average</p>
                        <p className="mt-2 text-xl font-bold">
                          {homeForm?.played ? number(homeForm.scored / homeForm.played) : '—'}
                        </p>
                      </div>
                      <div>
                        <p className="eyebrow text-muted">Away team scoring average</p>
                        <p className="mt-2 text-xl font-bold">
                          {awayForm?.played ? number(awayForm.scored / awayForm.played) : '—'}
                        </p>
                      </div>
                    </div>
                    <p className="mt-3 text-xs text-muted">
                      Averages use each team’s completed {match.sport} fixtures in the loaded
                      sample.
                    </p>
                  </Card>
                </div>
              </div>
            )}
            {tab === 'events' && (
              <Card>
                <CardTitle subtitle="Retractions are preserved for an auditable history">
                  Match timeline
                </CardTitle>
                {histories.isPending && !histories.loaded ? (
                  <Skeleton />
                ) : (
                  <EventFeed events={histories.data} match={match} />
                )}
              </Card>
            )}
            {tab === 'data' && (
              <div className="grid items-start gap-5 lg:grid-cols-2">
                <Card>
                  <CardTitle subtitle="Reported values from your backend">
                    Fixture information
                  </CardTitle>
                  <dl className="space-y-4 text-xs">
                    {Object.entries({
                      'Local match ID': match.id,
                      Sport: match.sport,
                      Provider: match.provider || 'Manual',
                      'Provider fixture ID': match.externalMatchId || 'Not reported',
                      'Provider state': match.providerStatus || 'Not reported',
                      'Kick-off': dateTime(match.startTime),
                      'End time': dateTime(match.endTime),
                      Created: dateTime(match.createdAt),
                      'Score sync': dateTime(match.lastSyncedAt),
                      'Event sync': dateTime(match.lastEventsSyncedAt),
                      'League ID': typeof league.id === 'number' ? league.id : 'Not reported',
                    }).map(([label, value]) => (
                      <div
                        key={label}
                        className="flex justify-between gap-4 border-b border-line pb-3"
                      >
                        <dt className="text-muted">{label}</dt>
                        <dd className="text-right font-semibold">{value}</dd>
                      </div>
                    ))}
                  </dl>
                  <JsonInspector value={match} />
                </Card>
                <Card>
                  <CardTitle subtitle="Includes halftime, fulltime, extra-time and penalties when supplied">
                    Provider score breakdown
                  </CardTitle>
                  {Object.keys(object(metadata.score)).length ? (
                    <dl className="space-y-4">
                      {Object.entries(object(metadata.score)).map(([key, value]) => (
                        <div className="flex justify-between border-b border-line pb-3" key={key}>
                          <dt className="text-xs capitalize text-muted">{key}</dt>
                          <dd className="font-bold">
                            {typeof object(value).home === 'number'
                              ? String(object(value).home)
                              : '—'}{' '}
                            :{' '}
                            {typeof object(value).away === 'number'
                              ? String(object(value).away)
                              : '—'}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <EmptyState title="No provider breakdown">
                      Manual fixtures may not have provider metadata.
                    </EmptyState>
                  )}
                  <JsonInspector
                    title="Complete provider metadata"
                    value={match.providerMetadata}
                  />
                  <p className="mt-4 flex items-center gap-2 text-xs text-muted">
                    <CircleDot size={13} />
                    Unknown provider fields are preserved in the inspector.
                  </p>
                </Card>
              </div>
            )}
          </div>
        </div>
        <Card
          id="comments"
          aria-label="Match conversation"
          className="order-first scroll-mt-6 xl:order-last"
        >
          <CardTitle subtitle={`${match.homeTeam} vs ${match.awayTeam}`}>Latest Moments</CardTitle>
          <CommentForm key={match.id} matchId={match.id} />
          <div
            className="mt-5 max-h-96 overflow-y-auto border-t pt-5"
            role="region"
            aria-label="Latest moments for this match"
            tabIndex={0}
          >
            {histories.isPending && !histories.loaded ? (
              <Skeleton />
            ) : (
              <EventFeed events={histories.data} match={match} compact />
            )}
          </div>
        </Card>
      </div>
      <div className="flex flex-wrap gap-3 text-micro text-muted">
        <Badge>{match.provider || 'Manual fixture'}</Badge>
        <span>Scores last synced: {dateTime(match.lastSyncedAt)}</span>
        <span>Events last synced: {dateTime(match.lastEventsSyncedAt)}</span>
      </div>
    </div>
  );
}
