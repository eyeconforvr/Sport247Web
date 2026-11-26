import { Button, Notice } from './ui';
export function DataWindow({
  matches,
  events,
}: {
  matches: number;
  events?: {
    loaded: number;
    failed: number;
    isPending: boolean;
    capped: number;
    retry: () => void;
  };
}) {
  return (
    <div className="space-y-2">
      <p className="text-xs text-muted">
        Loaded sample: {matches} of at most 100 newest matches
        {events
          ? ` · event histories ${events.loaded}/${matches}${events.isPending ? ' (loading)' : ''}`
          : ''}
        . Analytics reflect these records, not official season totals.
      </p>
      {matches >= 100 && (
        <Notice>
          Match limit reached. Older fixtures cannot be retrieved with the current API.
        </Notice>
      )}
      {events && events.failed > 0 && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 rounded bg-danger-soft p-3 text-xs text-danger"
        >
          {events.failed} event histories could not be loaded. Event analytics are incomplete.
          <Button variant="secondary" onClick={events.retry}>
            Retry failed histories
          </Button>
        </div>
      )}
      {events && events.capped > 0 && (
        <Notice>
          {events.capped} event histories reached the 100-record cap. Their older events may be
          missing.
        </Notice>
      )}
    </div>
  );
}
