import type { Commentary, Match } from '../../api/types';
import { object, string } from '../../utils/format';
export const activeEvents = (events: Commentary[]) => events.filter((event) => !event.isRetracted);
export const eventKind = (event: Commentary) => (event.eventType || 'note').toLowerCase();
export const eventDetail = (event: Commentary) =>
  string(object(object(event.metadata).event).detail) || event.eventType || 'Note';
export const isGoal = (event: Commentary) =>
  eventKind(event) === 'goal' && !/missed|cancel|disallow/i.test(eventDetail(event));
export function leagueName(match: Match) {
  return (
    string(object(object(match.providerMetadata).league).name) ||
    `${match.sport} · Independent fixture`
  );
}
export function playerActivity(events: Commentary[]) {
  const rows = new Map<
    string,
    { name: string; team: string; events: number; goals: number; cards: number; assists: number }
  >();
  const get = (name: string, team: string) => {
    const key = `${team}:${name}`;
    if (!rows.has(key)) rows.set(key, { name, team, events: 0, goals: 0, cards: 0, assists: 0 });
    return rows.get(key)!;
  };
  for (const event of activeEvents(events)) {
    const team = event.team || 'Unspecified';
    if (event.actor) {
      const row = get(event.actor, team);
      row.events++;
      if (isGoal(event)) row.goals++;
      if (eventKind(event) === 'card') row.cards++;
    }
    if (isGoal(event) && !/own goal/i.test(eventDetail(event))) {
      const assist = string(object(object(object(event.metadata).event).assist).name);
      if (assist) get(assist, team).assists++;
    }
  }
  return [...rows.values()].sort(
    (a, b) => b.events - a.events || b.assists - a.assists || a.name.localeCompare(b.name),
  );
}
export function teamForm(matches: Match[]) {
  const rows = new Map<
    string,
    {
      team: string;
      sport: string;
      played: number;
      wins: number;
      draws: number;
      losses: number;
      scored: number;
      conceded: number;
    }
  >();
  for (const match of matches.filter((item) => item.status === 'finished')) {
    for (const side of ['home', 'away'] as const) {
      const home = side === 'home';
      const team = home ? match.homeTeam : match.awayTeam;
      const key = `${match.sport}:${team}`;
      const row = rows.get(key) ?? {
        team,
        sport: match.sport,
        played: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        scored: 0,
        conceded: 0,
      };
      const scored = home ? match.homeScore : match.awayScore;
      const conceded = home ? match.awayScore : match.homeScore;
      row.played++;
      row.scored += scored;
      row.conceded += conceded;
      if (scored > conceded) row.wins++;
      else if (scored === conceded) row.draws++;
      else row.losses++;
      rows.set(key, row);
    }
  }
  return [...rows.values()].sort(
    (a, b) => b.wins - a.wins || b.scored - b.conceded - (a.scored - a.conceded),
  );
}
export function scoreTrend(matches: Match[]) {
  const days = new Map<string, { date: string; home: number; away: number }>();
  for (const match of matches.filter((item) => ['live', 'finished'].includes(item.status))) {
    const date = match.startTime.slice(0, 10);
    const row = days.get(date) ?? { date, home: 0, away: 0 };
    row.home += match.homeScore;
    row.away += match.awayScore;
    days.set(date, row);
  }
  return [...days.values()].sort((a, b) => a.date.localeCompare(b.date)).slice(-10);
}
export function eventBins(events: Commentary[]) {
  const valid = activeEvents(events).filter((event) => event.minute !== null);
  const last = Math.max(90, ...valid.map((event) => event.minute ?? 0));
  return Array.from({ length: Math.ceil((last + 1) / 15) }, (_, i) => ({
    label: `${i * 15}–${i * 15 + 14}′`,
    value: valid.filter((event) => event.minute! >= i * 15 && event.minute! < (i + 1) * 15).length,
  }));
}
