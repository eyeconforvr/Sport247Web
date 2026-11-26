import { ArrowUpRight, Clock3 } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Match } from '../../api/types';
import { Badge, Card } from '../../components/ui';
import { dateTime, initials, title } from '../../utils/format';
import { leagueName } from '../analytics/compute';
import { ScoreBurst } from '../scoring/ScoreBurst';
export function TeamCrest({
  name,
  away = false,
  large = false,
}: {
  name: string;
  away?: boolean;
  large?: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-lg border font-display ${large ? 'h-16 w-16 text-xl' : 'h-9 w-9 text-xs'} ${away ? 'border-orange/20 bg-orange-soft text-orange' : 'border-green/20 bg-green-soft text-green'}`}
    >
      {initials(name)}
    </span>
  );
}
export function MatchBadge({ match }: { match: Match }) {
  return (
    <Badge
      tone={
        match.status === 'live'
          ? 'live'
          : ['cancelled', 'abandoned'].includes(match.status)
            ? 'danger'
            : 'neutral'
      }
    >
      {match.providerStatus || title(match.status)}
      {match.status === 'live' && match.elapsed !== null ? ` · ${match.elapsed}′` : ''}
    </Badge>
  );
}
export function MatchCard({ match, featured = false }: { match: Match; featured?: boolean }) {
  return (
    <Card className="relative overflow-hidden">
      <div className="mb-6 flex items-start justify-between gap-2">
        <div>
          <p className={`eyebrow text-muted`}>
            {featured ? 'IN THE SPOTLIGHT' : title(match.sport)}
          </p>
          <p className="mt-1 text-xs">{leagueName(match)}</p>
        </div>
        <MatchBadge match={match} />
      </div>
      <div className="grid grid-cols-scoreboard items-center gap-2 text-center">
        <div className="relative flex min-h-28 flex-col items-center justify-center gap-3">
          <TeamCrest name={match.homeTeam} large={featured} />
          <span className="text-xs font-bold">{match.homeTeam}</span>
          <ScoreBurst matchId={match.id} side="home" />
        </div>
        <div>
          <p
            className={`font-display tracking-tighter tabular-nums ${featured ? 'text-2xl sm:text-3xl' : 'text-2xl'}`}
            data-testid={`score-${match.id}`}
          >
            {match.homeScore}
            <span className={`mx-1 font-sans font-normal text-muted`}>:</span>
            {match.awayScore}
          </p>
          <p className={`mt-2 text-micro uppercase tracking-widest text-muted`}>
            {match.status === 'scheduled'
              ? 'Scheduled'
              : match.status === 'live'
                ? 'Reported score'
                : title(match.status)}
          </p>
        </div>
        <div className="relative flex min-h-28 flex-col items-center justify-center gap-3">
          <TeamCrest name={match.awayTeam} away large={featured} />
          <span className="text-xs font-bold">{match.awayTeam}</span>
          <ScoreBurst matchId={match.id} side="away" />
        </div>
      </div>
      {featured && (
        <div className="my-5 flex items-center gap-3 text-micro text-muted">
          <span className="h-px flex-1 bg-line" />
          <span>EVERY MOMENT. MORE CONTEXT.</span>
          <span className="h-px flex-1 bg-line" />
        </div>
      )}
      <div
        className={`mt-5 flex items-center justify-between gap-3 border-t pt-4 text-xs text-muted`}
      >
        <span className="flex items-center gap-1.5">
          <Clock3 size={13} />
          {dateTime(match.startTime)}
        </span>
        <Link
          to={`/matches/${match.id}`}
          className={`inline-flex items-center gap-1 font-bold text-green hover:underline`}
        >
          Match centre
          <ArrowUpRight size={14} />
        </Link>
      </div>
    </Card>
  );
}
