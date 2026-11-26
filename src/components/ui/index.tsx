import type { ButtonHTMLAttributes, HTMLAttributes, PropsWithChildren, ReactNode } from 'react';
import { AlertCircle, ArrowRight, ChevronDown, Inbox } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ApiError } from '../../api/requests';
export function Card({ children, className = '', ...props }: HTMLAttributes<HTMLElement>) {
  return (
    <section
      {...props}
      className={`min-w-0 rounded-xl border p-5 shadow-card sm:p-6 bg-surface ${className}`}
    >
      {children}
    </section>
  );
}
export function CardTitle({
  children,
  action,
  subtitle,
}: PropsWithChildren<{ action?: ReactNode; subtitle?: string }>) {
  return (
    <div className="mb-5 flex items-start justify-between gap-3">
      <div>
        <h2 className="eyebrow">{children}</h2>
        {subtitle && <p className="mt-1 text-xs text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
export function Button({
  children,
  className = '',
  variant = 'primary',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' }) {
  return (
    <button
      {...props}
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded px-4 py-2 text-xs font-bold transition-colors duration-fast ${variant === 'primary' ? 'bg-ink text-surface hover:bg-green' : variant === 'secondary' ? 'border bg-surface text-ink hover:bg-soft' : 'text-muted hover:bg-soft hover:text-ink'} ${className}`}
    >
      {children}
    </button>
  );
}
export function Badge({
  children,
  tone = 'neutral',
}: PropsWithChildren<{ tone?: 'neutral' | 'live' | 'warning' | 'danger' }>) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-micro font-bold uppercase tracking-wider ${tone === 'live' ? 'bg-green-soft text-green' : tone === 'warning' ? 'bg-orange-soft text-orange' : tone === 'danger' ? 'bg-danger-soft text-danger' : 'bg-soft text-muted'}`}
    >
      {tone === 'live' && <span className="h-1.5 w-1.5 rounded-full bg-green" />}
      {children}
    </span>
  );
}
export function StatTile({
  label,
  value,
  detail,
  icon,
}: {
  label: string;
  value: ReactNode;
  detail: string;
  icon?: ReactNode;
}) {
  return (
    <Card>
      <div className="flex items-center justify-between text-muted">
        <span className="eyebrow">{label}</span>
        {icon}
      </div>
      <p className="mt-4 font-display text-3xl tracking-tighter tabular-nums">{value}</p>
      <p className="mt-2 text-xs text-muted">{detail}</p>
    </Card>
  );
}
export function Skeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading data" className="space-y-3">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="skeleton h-12 rounded bg-soft" />
      ))}
      <span className="sr-only">Loading…</span>
    </div>
  );
}
export function EmptyState({
  title,
  children,
  action,
}: PropsWithChildren<{ title: string; action?: ReactNode }>) {
  return (
    <div className="flex min-h-48 flex-col items-center justify-center px-4 py-8 text-center">
      <Inbox className="mb-3 text-muted" size={28} />
      <h3 className="font-bold">{title}</h3>
      <p className="mt-2 max-w-96 text-xs text-muted">{children}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
export function ErrorState({
  error,
  retry,
  title = 'Unable to load this data',
}: {
  error: Error;
  retry?: () => void;
  title?: string;
}) {
  return (
    <div role="alert" className="rounded-lg border border-danger bg-danger-soft p-5">
      <div className="flex gap-3">
        <AlertCircle className="shrink-0 text-danger" size={20} />
        <div>
          <h3 className="font-bold">{title}</h3>
          <p className="mt-1 text-xs">{error.message}</p>
          {error instanceof ApiError && error.details != null && (
            <details className="mt-3 text-xs">
              <summary>Response details</summary>
              <pre className="mt-2 overflow-auto whitespace-pre-wrap">
                {JSON.stringify(error.details, null, 2)}
              </pre>
            </details>
          )}
          {retry && (
            <Button variant="secondary" className="mt-4" onClick={retry}>
              Try again
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
export function Table({ children, label }: PropsWithChildren<{ label: string }>) {
  return (
    <div className="overflow-x-auto">
      <table className="data-table" aria-label={label}>
        {children}
      </table>
    </div>
  );
}
export function TextLink({ to, children }: PropsWithChildren<{ to: string }>) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold hover:underline"
    >
      {children}
      <ArrowRight size={13} />
    </Link>
  );
}
export function JsonInspector({
  title = 'All returned fields',
  value,
}: {
  title?: string;
  value: unknown;
}) {
  return (
    <details className="mt-4 rounded border p-3 text-xs">
      <summary className="flex items-center justify-between font-semibold">
        {title}
        <ChevronDown size={14} />
      </summary>
      <pre className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap break-all font-mono text-xs text-muted">
        {JSON.stringify(value, null, 2)}
      </pre>
    </details>
  );
}
export function Notice({ children }: PropsWithChildren) {
  return (
    <p className="flex items-start gap-2 rounded bg-orange-soft p-3 text-xs text-orange">
      <AlertCircle size={15} className="shrink-0" />
      {children}
    </p>
  );
}
