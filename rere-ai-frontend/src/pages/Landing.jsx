import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.jsx';
import logo from '../assets/logo.png';

const FEATURES = [
  {
    title: 'Upload a CSV',
    body: 'Drop in the export from your shop and every row is read in seconds — no manual typing.',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"
      />
    ),
  },
  {
    title: 'Reasons sorted for you',
    body: 'Return reasons are grouped into clear categories automatically, so patterns show up right away.',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 010 3.75H5.625a1.875 1.875 0 010-3.75z"
      />
    ),
  },
  {
    title: 'Insights in plain English',
    body: 'Short, practical notes tell you what is driving returns this month — no jargon, just what to fix.',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 18v-5.25m0 0a6.01 6.01 0 001.5-.189m-1.5.189a6.01 6.01 0 01-1.5-.189m3.75 7.478a12.06 12.06 0 01-4.5 0m3.75 2.383a14.406 14.406 0 01-3 0M14.25 18v-.192c0-.983.658-1.823 1.508-2.316a7.5 7.5 0 10-7.517 0c.85.493 1.509 1.333 1.509 2.316V18"
      />
    ),
  },
];

export default function Landing() {
  const { isSignedIn } = useAuth();

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <img src={logo} alt="ReRe AI" className="h-11 w-auto rounded-lg" />
        {isSignedIn ? (
          <Link
            to="/dashboard"
            className="rounded-lg px-4 py-2 text-sm font-medium text-slate-300 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          >
            Dashboard
          </Link>
        ) : (
          <Link
            to="/login"
            className="rounded-lg px-4 py-2 text-sm font-medium text-slate-300 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          >
            Login
          </Link>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6">
        <section className="flex flex-col items-center py-16 text-center sm:py-24">
          <p className="mb-4 rounded-full border border-brand-500/40 bg-brand-500/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-brand-300">
            For small online sellers
          </p>
          <h1 className="max-w-3xl text-3xl font-bold leading-tight tracking-tight text-white sm:text-5xl">
            Know exactly why your products come back.
          </h1>
          <p className="mt-5 max-w-xl text-base text-slate-400 sm:text-lg">
            ReRe AI turns your return reasons into clear categories and plain-English advice, so you
            can fix the cause instead of guessing.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              to={isSignedIn ? '/dashboard' : '/register'}
              className="rounded-lg bg-brand-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-600/30 transition hover:bg-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
            >
              Get started
            </Link>
            <Link
              to="/login"
              className="rounded-lg border border-slate-700 px-6 py-3 text-sm font-semibold text-slate-300 transition hover:border-slate-500 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
            >
              Log in
            </Link>
          </div>
        </section>

        <section aria-labelledby="features-heading" className="pb-20">
          <h2 id="features-heading" className="sr-only">
            What ReRe AI does
          </h2>
          <div className="grid gap-6 sm:grid-cols-3">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 text-left transition hover:border-brand-600/60"
              >
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-600/20 text-brand-400">
                  <svg
                    aria-hidden="true"
                    className="h-6 w-6"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                  >
                    {feature.icon}
                  </svg>
                </div>
                <h3 className="text-base font-semibold text-white">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{feature.body}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-900">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-slate-500 sm:flex-row sm:px-6">
          <p>© {new Date().getFullYear()} ReRe AI. Understand your returns, reduce them.</p>
          <nav aria-label="Footer" className="flex gap-5">
            <Link to="/dashboard" className="transition hover:text-slate-300">
              Dashboard
            </Link>
            <Link to="/login" className="transition hover:text-slate-300">
              Login
            </Link>
            <Link to="/upload" className="transition hover:text-slate-300">
              Upload
            </Link>
            <Link to="/reports" className="transition hover:text-slate-300">
              Reports
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
