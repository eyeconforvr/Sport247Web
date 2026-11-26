import type { Commentary, Match } from '../../api/types';
import { Table, EmptyState } from '../../components/ui';
import { playerActivity, teamForm } from './compute';
import { initials, title } from '../../utils/format';
export function PlayerTable({ events }: { events: Commentary[] }) {
  const rows = playerActivity(events).slice(0, 8);
  if (!rows.length)
    return (
      <EmptyState title="Player activity will appear here">
        Named actors and goal assists are counted from saved, non-retracted events.
      </EmptyState>
    );
  return (
    <Table label="Player event activity">
      <thead>
        <tr>
          <th scope="col">Player</th>
          <th scope="col">Events</th>
          <th scope="col">Goal events</th>
          <th scope="col">Assists</th>
          <th scope="col">Cards</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={`${row.team}:${row.name}`}>
            <td>
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-soft font-bold">
                  {initials(row.name)}
                </span>
                <div>
                  <p className="font-bold">{row.name}</p>
                  <p className="mt-0.5 text-micro text-muted">{row.team}</p>
                </div>
              </div>
            </td>
            <td className="font-bold">{row.events}</td>
            <td>{row.goals}</td>
            <td>{row.assists}</td>
            <td>{row.cards}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
export function FormTable({ matches }: { matches: Match[] }) {
  const rows = teamForm(matches).slice(0, 8);
  if (!rows.length)
    return (
      <EmptyState title="A table needs a final whistle">
        Team results are calculated from completed fixtures in the loaded sample.
      </EmptyState>
    );
  return (
    <Table label="Team results from loaded completed matches">
      <thead>
        <tr>
          <th scope="col">Team</th>
          <th scope="col">P</th>
          <th scope="col">W</th>
          <th scope="col">D</th>
          <th scope="col">L</th>
          <th scope="col">For</th>
          <th scope="col">Against</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={`${row.sport}:${row.team}`}>
            <td>
              <p className="font-bold">{row.team}</p>
              <p className="mt-1 text-micro text-muted">{title(row.sport)}</p>
            </td>
            <td>{row.played}</td>
            <td className="font-bold text-green">{row.wins}</td>
            <td>{row.draws}</td>
            <td className="text-orange">{row.losses}</td>
            <td>{row.scored}</td>
            <td>{row.conceded}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
