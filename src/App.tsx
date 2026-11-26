import { useState, useEffect, useRef } from 'react';
import { NavLink, Outlet, Route, Routes, Link, useLocation } from 'react-router-dom';
import {
  Activity,
  ArrowUpRight,
  ChartNoAxesCombined,
  CircleDot,
  LayoutDashboard,
  Menu,
  Radio,
  RefreshCw,
  Trophy,
  X,
} from 'lucide-react';
import Dashboard from './pages/Dashboard';
import Matches from './pages/Matches';
import MatchDetail from './pages/MatchDetail';
import Service from './pages/Service';
import { useLive } from './features/live/context';
import { useMatches } from './hooks/useData';
import { Button, Card, EmptyState } from './components/ui';
import { useQueryClient } from '@tanstack/react-query';
import { day } from './utils/format';
import { ThemeToggle } from './components/ui/ThemeToggle';
const navigation = [
  { to: '/', name: 'Overview', icon: LayoutDashboard },
  { to: '/matches', name: 'Matches', icon: Trophy },
  { to: '/live', name: 'Live centre', icon: Radio },
  { to: '/service', name: 'Connection', icon: Activity },
];
function Layout() {
  const [open, setOpen] = useState(false);
  const navigationRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const menu = navigationRef.current;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    menu?.querySelector<HTMLButtonElement>('button')?.focus();
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
      if (event.key !== 'Tab' || !menu) return;
      const items = [...menu.querySelectorAll<HTMLElement>('a, button')];
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener('keydown', keydown);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener('keydown', keydown);
      previous?.focus();
    };
  }, [open]);
  const live = useLive();
  const query = useMatches();
  const client = useQueryClient();
  const location = useLocation();
  const count = (query.data ?? []).filter((match) => match.status === 'live').length;
  const matchCentre = /^\/matches\/\d/.test(location.pathname);
  return (
    <div className="min-h-screen">
      <a
        href="#main-content"
        className="sr-only z-50 rounded bg-accent p-4 text-accent-ink focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <aside
        ref={navigationRef}
        role={open ? 'dialog' : undefined}
        aria-modal={open || undefined}
        aria-label={open ? 'Navigation menu' : undefined}
        className={`${open ? 'fixed inset-0 z-40 flex' : 'hidden'} w-full flex-col border-r bg-surface p-6 lg:fixed lg:inset-y-0 lg:z-30 lg:flex lg:w-56`}
      >
        <Link
          to="/"
          onClick={() => setOpen(false)}
          className="mb-10 flex items-center gap-2"
          aria-label="Sport247 home"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-on-brand">
            <CircleDot size={23} />
          </span>
          <span className="font-display text-xl tracking-tighter">
            sport<span className="text-green">247</span>
            <span className="ml-0.5 text-green">.</span>
          </span>
        </Link>
        <button
          className="absolute right-5 top-6 lg:hidden"
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
        >
          <X />
        </button>
        <p className="eyebrow mb-4 text-muted">THE CONTROL ROOM</p>
        <nav aria-label="Main navigation" className="space-y-2">
          {navigation.map(({ to, name, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded px-3 py-3 text-xs font-semibold ${isActive ? 'bg-ink text-surface' : 'text-muted hover:bg-soft hover:text-ink'}`
              }
            >
              <Icon size={18} />
              {name}
              {to === '/live' && count > 0 && (
                <span className="ml-auto rounded-full bg-accent px-2 py-0.5 text-micro text-accent-ink">
                  {count}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto pt-16">
          <div className="rounded-lg bg-soft p-4">
            <ChartNoAxesCombined size={22} className="text-green" />
            <p className="mt-3 text-xs font-bold">The story beyond the score.</p>
            <p className="mt-2 text-xs text-muted">
              Your fixtures. Your events. One connected matchday.
            </p>
            <Link to="/service" className="mt-4 inline-flex items-center gap-1 text-xs font-bold">
              Data transparency
              <ArrowUpRight size={13} />
            </Link>
          </div>
          <p className="mt-5 text-micro text-muted">SPORT247 / MATCH INTELLIGENCE</p>
        </div>
      </aside>
      <div className="lg:ml-56">
        <header className="flex min-h-20 flex-wrap items-center justify-between gap-3 border-b bg-surface px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setOpen(true)}
              aria-label="Open navigation"
              aria-expanded={open}
              className="lg:hidden"
            >
              <Menu size={20} />
            </button>
            <span className="text-xs font-semibold">
              Workspace <span className="mx-2 text-muted">/</span>{' '}
              {matchCentre
                ? 'Match centre'
                : navigation.find((item) => item.to === location.pathname)?.name || 'Overview'}
            </span>
          </div>
          <div className="flex items-center gap-3 sm:gap-4">
            <ThemeToggle />
            <span className="hidden text-xs text-muted sm:block">
              {day(new Date().toISOString())} · Matchday
            </span>
            <Link
              to="/service"
              title={live.note}
              className="inline-flex items-center gap-2 text-xs font-semibold"
            >
              <span
                className={`h-2 w-2 rounded-full ${live.status === 'connected' ? 'bg-green' : 'bg-orange'}`}
              />
              {live.status === 'connected' ? 'Live connection' : 'REST fallback'}
            </Link>
            <Button
              variant="secondary"
              aria-label="Refresh data"
              onClick={() => {
                void client.invalidateQueries({ queryKey: ['matches'] });
                void client.invalidateQueries({ queryKey: ['commentary'] });
              }}
            >
              <RefreshCw size={14} />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
          </div>
        </header>
        <main id="main-content" className="mx-auto max-w-content px-4 py-7 sm:px-8 sm:py-8">
          <Outlet />
        </main>
        <footer className="flex flex-wrap justify-between gap-2 px-5 pb-6 text-micro text-muted sm:px-8">
          <span>SPORT247 · MADE FOR THE MATCHDAY</span>
          <span>Real records. Clearly scoped insights.</span>
        </footer>
      </div>
    </div>
  );
}
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="matches" element={<Matches />} />
        <Route path="matches/:id" element={<MatchDetail />} />
        <Route path="live" element={<Matches liveOnly />} />
        <Route path="service" element={<Service />} />
        <Route
          path="*"
          element={
            <Card>
              <EmptyState title="Page not found" action={<Link to="/">Return to overview</Link>}>
                This route does not exist.
              </EmptyState>
            </Card>
          }
        />
      </Route>
    </Routes>
  );
}
