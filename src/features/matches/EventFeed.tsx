import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CircleDot, Flag, Repeat2 } from 'lucide-react';
import type { Commentary, Match } from '../../api/types';
import { Badge, EmptyState, JsonInspector } from '../../components/ui';
import { dateTime, object, string } from '../../utils/format';
import { eventDetail, eventKind, isGoal } from '../analytics/compute';
export function EventFeed({
  events,
  compact = false,
  match,
  matches = [],
}: {
  events: Commentary[];
  compact?: boolean;
  match?: Match;
  matches?: Match[];
}) {
  const [showRetracted, setShowRetracted] = useState(false);
  const selected = [...events]
    .filter((event) => !match || event.matchId === match.id)
    .filter((event) => showRetracted || !event.isRetracted)
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt) || b.sequence - a.sequence)
    .slice(0, compact ? 3 : 100);
  return (
    <>
      <label className="mb-4 flex items-center gap-2 font-normal">
        <input
          type="checkbox"
          className="m-0 h-4 w-4 accent-green"
          checked={showRetracted}
          onChange={(event) => setShowRetracted(event.target.checked)}
        />
        Include withdrawn events
      </label>
      {!selected.length ? (
        <EmptyState title="Waiting for the next moment">
          Match events and comments will appear here. Share your take above.
        </EmptyState>
      ) : (
        <ol className="space-y-0">
          {selected.map((event) => {
            const detail = object(object(event.metadata).event);
            const assist = string(object(detail.assist).name);
            const fixture = match ?? matches.find((item) => item.id === event.matchId);
            const Icon =
              eventKind(event) === 'subst'
                ? Repeat2
                : eventKind(event) === 'card'
                  ? Flag
                  : CircleDot;
            return (
              <li key={`${event.matchId}:${event.id}`} className="border-b py-4 last:border-b-0">
                <div className="flex gap-3">
                  <span
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${event.isRetracted ? 'bg-danger-soft text-danger' : 'bg-green-soft text-green'}`}
                  >
                    <Icon size={15} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold">
                        {event.minute === null
                          ? '—'
                          : `${event.minute}${object(detail.time).extra ? `+${String(object(detail.time).extra)}` : ''}′`}
                      </span>
                      <span className="text-xs font-semibold">
                        {event.eventType === 'comment' ? 'Comment' : eventDetail(event)}
                      </span>
                      {event.isRetracted && <Badge tone="danger">Withdrawn</Badge>}
                      {event.period && <Badge>{event.period}</Badge>}
                    </div>
                    <p
                      className={`mt-1 text-sm ${event.isRetracted ? 'text-muted line-through' : ''}`}
                    >
                      {event.message}
                    </p>
                    <p className="mt-2 text-micro text-muted">
                      {[
                        event.actor,
                        event.team,
                        assist
                          ? `${eventKind(event) === 'subst' ? 'Other player' : isGoal(event) ? 'Assist' : 'Related player'}: ${assist}`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                    {event.tags?.length ? (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {event.tags.map((tag) => (
                          <Badge key={tag}>{tag}</Badge>
                        ))}
                      </div>
                    ) : null}
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-micro text-muted">
                      <time dateTime={event.createdAt}>{dateTime(event.createdAt)}</time>
                      {compact && !match && (
                        <Link
                          to={`/matches/${event.matchId}#comments`}
                          className="font-semibold underline"
                        >
                          {fixture
                            ? `${fixture.homeTeam} vs ${fixture.awayTeam}`
                            : `Match #${event.matchId}`}{' '}
                          · Join conversation
                        </Link>
                      )}
                    </div>
                    {!compact && (
                      <JsonInspector
                        title={`Event #${event.id} · source & all fields`}
                        value={event}
                      />
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </>
  );
}
