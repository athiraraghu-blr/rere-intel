import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import BottomNav from './BottomNav.jsx';
import Banner from './Banner.jsx';
import logo from '../assets/logo.png';
import { checkHealth, onServerStatus, mockMode } from '../api/client.js';
import { initialTheme, applyTheme, storeTheme } from '../lib/theme.js';
import { useAuth } from '../hooks/useAuth.jsx';

const UNREACHABLE_MESSAGE =
  "Can't reach the ReRe AI server. Check that it is running.";

export default function Layout() {
  const [theme, setTheme] = useState(initialTheme);
  const [reachable, setReachable] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut } = useAuth();

  useEffect(() => {
    applyTheme(theme);
    storeTheme(theme);
  }, [theme]);

  // Server reachability: events from the API client + a gentle health poll.
  useEffect(() => {
    if (mockMode) return undefined;
    const unsubscribe = onServerStatus(setReachable);
    let alive = true;

    const check = async () => {
      try {
        await checkHealth();
        if (alive) setReachable(true);
      } catch (error) {
        if (alive && error && error.code === 'network') setReachable(false);
        else if (alive) setReachable(true);
      }
    };

    check();
    const timer = setInterval(check, 30000);

    return () => {
      alive = false;
      unsubscribe();
      clearInterval(timer);
    };
  }, []);

  // Reset scroll position when navigating between pages.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 dark:bg-slate-950 dark:text-slate-200">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[80] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:text-brand-700 focus:shadow-lg"
      >
        Skip to main content
      </a>

      <Banner visible={!reachable} message={UNREACHABLE_MESSAGE} onRetry={() => checkHealth().catch(() => {})} />

      <Sidebar />

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
          <Link
            to="/"
            className="flex items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 lg:hidden"
            aria-label="ReRe AI home"
          >
            <img src={logo} alt="ReRe AI" className="h-9 w-auto rounded-md" />
          </Link>

          <p className="hidden text-sm text-slate-500 dark:text-slate-400 lg:block">
            Small changes, fewer returns.
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                signOut();
                navigate('/login', { replace: true });
              }}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white lg:hidden"
            >
              Sign out
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
            {theme === 'dark' ? (
              <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
              </svg>
            ) : (
              <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
              </svg>
            )}
            </button>
          </div>
        </header>

        <main
          id="main-content"
          className="mx-auto w-full max-w-7xl px-4 pb-28 pt-6 sm:px-6 lg:pb-12"
        >
          <Outlet />
        </main>
      </div>

      <BottomNav />
    </div>
  );
}
