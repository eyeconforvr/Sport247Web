import type { ReactNode } from 'react';
import { tokens, themeColor } from '../../theme/tokens';
import { EmptyState } from '../../components/ui';
import { day } from '../../utils/format';
export function Chart({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <figure aria-label={title} className="min-w-0">
      <div className="sr-only">{description}</div>
      {children}
      <figcaption className="mt-4 text-xs text-muted">{description}</figcaption>
    </figure>
  );
}
export function TrendChart({ rows }: { rows: { date: string; home: number; away: number }[] }) {
  if (!rows.length)
    return (
      <EmptyState title="The trend starts at kick-off">
        Scores from live and completed matches will appear here.
      </EmptyState>
    );
  const { width: w, height: h, pad: p } = tokens.chart;
  const max = Math.max(1, ...rows.map((row) => Math.max(row.home, row.away)));
  const x = (i: number) =>
    p + (rows.length === 1 ? (w - p * 2) / 2 : (i / (rows.length - 1)) * (w - p * 2));
  const y = (value: number) => h - p - (value / max) * (h - p * 2);
  return (
    <Chart
      title="Score totals by fixture date"
      description="Home and away score totals by UTC fixture date · loaded sample only."
    >
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full"
        role="img"
        aria-label="Home and away score trend"
      >
        <title>Home and away score totals</title>
        {[0, 0.5, 1].map((n) => (
          <g key={n}>
            <line
              x1={p}
              x2={w - p}
              y1={y(n * max)}
              y2={y(n * max)}
              stroke={themeColor('line')}
              strokeDasharray="3 5"
            />
            <text
              x="0"
              y={y(n * max) + 4}
              fill={themeColor('muted')}
              fontSize={tokens.chart.tickFont}
            >
              {Math.round(n * max)}
            </text>
          </g>
        ))}
        {(['home', 'away'] as const).map((key) => (
          <g key={key}>
            <polyline
              points={rows.map((row, i) => `${x(i)},${y(row[key])}`).join(' ')}
              fill="none"
              stroke={key === 'home' ? themeColor('green') : themeColor('orange')}
              strokeWidth="3"
            />
            {rows.map((row, i) => (
              <circle
                key={row.date}
                cx={x(i)}
                cy={y(row[key])}
                r="4"
                fill={key === 'home' ? themeColor('green') : themeColor('orange')}
              >
                <title>
                  {day(row.date)}: {key} {row[key]}
                </title>
              </circle>
            ))}
          </g>
        ))}
        {rows.map((row, i) => (
          <text
            key={row.date}
            x={x(i)}
            y={h - 5}
            textAnchor="middle"
            fontSize={tokens.chart.labelFont}
            fill={themeColor('muted')}
          >
            {day(row.date)}
          </text>
        ))}
      </svg>
      <div className="flex gap-4 text-xs">
        <span className="text-green">● Home</span>
        <span className="text-orange">● Away</span>
      </div>
      <details className="mt-3 text-xs text-muted">
        <summary>View chart data</summary>
        <ul>
          {rows.map((row) => (
            <li key={row.date}>
              {row.date}: home {row.home}, away {row.away}
            </li>
          ))}
        </ul>
      </details>
    </Chart>
  );
}
export function BarChart({
  rows,
  description,
}: {
  rows: { label: string; value: number }[];
  description: string;
}) {
  if (!rows.some((row) => row.value))
    return (
      <EmptyState title="No recorded events yet">
        This chart uses saved events, never estimated activity.
      </EmptyState>
    );
  const max = Math.max(...rows.map((row) => row.value), 1);
  return (
    <Chart title={description} description={description}>
      <div className="space-y-4">
        {rows.map((row) => (
          <div key={row.label} className="grid grid-cols-4 items-center gap-3">
            <span className="truncate text-xs text-muted">{row.label}</span>
            <div className="col-span-2 h-2 overflow-hidden rounded-full bg-soft">
              <div
                className="h-full rounded-full bg-green"
                style={{ width: `${(row.value / max) * 100}%` }}
              />
            </div>
            <span className="text-right text-xs font-bold tabular-nums">{row.value}</span>
          </div>
        ))}
      </div>
    </Chart>
  );
}
export function Comparison({ home, away, label }: { home: number; away: number; label: string }) {
  const total = home + away || 1;
  return (
    <div>
      <div className="mb-2 flex justify-between text-xs">
        <strong>{home}</strong>
        <span className="text-muted">{label}</span>
        <strong>{away}</strong>
      </div>
      <div className="flex h-1.5 overflow-hidden rounded-full bg-soft">
        <span className="bg-green" style={{ width: `${(home / total) * 100}%` }} />
        <span className="bg-orange" style={{ width: `${(away / total) * 100}%` }} />
      </div>
    </div>
  );
}
