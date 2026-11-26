import { useSyncExternalStore } from 'react';
import { Moon, Sun } from 'lucide-react';
import { getTheme, setTheme, subscribeTheme } from '../../theme/tokens';
export function ThemeToggle() {
  const mode = useSyncExternalStore(subscribeTheme, getTheme, () => 'light');
  const dark = mode === 'dark';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Dark mode"
      onClick={() => setTheme(dark ? 'light' : 'dark')}
      className="inline-flex min-h-10 items-center gap-2 rounded px-1 text-xs font-semibold"
    >
      {dark ? <Moon size={15} aria-hidden="true" /> : <Sun size={15} aria-hidden="true" />}
      <span
        className="relative inline-block h-6 w-11 rounded-full border bg-soft"
        aria-hidden="true"
      >
        <span
          className={`absolute left-1 top-1 h-4 w-4 rounded-full bg-green transition-transform duration-fast ${dark ? 'translate-x-5' : 'translate-x-0'}`}
        />
      </span>
      <span className="hidden sm:inline">{dark ? 'Dark' : 'Light'}</span>
    </button>
  );
}
