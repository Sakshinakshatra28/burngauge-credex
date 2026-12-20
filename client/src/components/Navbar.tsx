import { Gauge } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { APP_NAME } from '@optimizer/shared';

export function Navbar() {
  const { pathname } = useLocation();

  const navLinkClass = (active: boolean) =>
    `px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
      active
        ? 'bg-indigo-50 text-indigo-700'
        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link
          to="/"
          className="flex items-center gap-2 text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 rounded-md"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Gauge className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="text-base font-semibold tracking-tight">{APP_NAME}</span>
          <span className="hidden text-xs font-medium text-slate-500 sm:inline">
            by Meterline
          </span>
        </Link>

        <nav aria-label="Primary" className="flex items-center gap-1 sm:gap-2">
          <Link to="/analyze" className={navLinkClass(pathname === '/analyze')}>
            Analyze
          </Link>
          <Link to="/results" className={navLinkClass(pathname === '/results')}>
            Results
          </Link>
          <Link
            to="/analyze"
            className="ml-2 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 transition-colors"
          >
            Run Audit
          </Link>
        </nav>
      </div>
    </header>
  );
}
