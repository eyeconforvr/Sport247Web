export const number = (value: number) =>
  new Intl.NumberFormat('en', { maximumFractionDigits: 1 }).format(value);
export const dateTime = (value: string | null) =>
  value
    ? new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' }).format(
        new Date(value),
      )
    : 'Not reported';
export const day = (value: string) =>
  new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    ...(value.length === 10 ? { timeZone: 'UTC' } : {}),
  }).format(new Date(value));
export const time = (value: string) =>
  new Intl.DateTimeFormat('en', { hour: '2-digit', minute: '2-digit' }).format(new Date(value));
export const title = (value: string) =>
  value.replace(/_/g, ' ').replace(/\b\w/g, (s) => s.toUpperCase());
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0])
    .join('')
    .toUpperCase();
export function object(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}
export const string = (value: unknown) => (typeof value === 'string' ? value : null);
