import { APP_NAME } from '@optimizer/shared';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          <strong className="font-medium text-slate-700">{APP_NAME}</strong> by Meterline —
          Deterministic LLM API cost modeling. Official provider pricing checked Dec 2026.
        </p>
        <p>No login required. Public share links automatically strip email &amp; company name.</p>
      </div>
    </footer>
  );
}
