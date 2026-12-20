import { ArrowLeft, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LeadCaptureCard } from '../components/LeadCaptureCard';
import { ResultsDashboardView } from '../components/ResultsDashboardView';
import { usePersistedWorkloads } from '../hooks/usePersistedWorkloads';
import { runCostAnalysis } from '../services/api';

export function ResultsPage() {
  const { workloads, analysis, setAnalysis } = usePersistedWorkloads();
  const [recalculating, setRecalculating] = useState(false);

  const handleRecalculate = async () => {
    setRecalculating(true);
    try {
      const fresh = await runCostAnalysis(workloads);
      setAnalysis(fresh);
    } finally {
      setRecalculating(false);
    }
  };

  const jumpToLeadCapture = () => {
    const el = document.getElementById('save-report');
    el?.scrollIntoView({ behavior: 'smooth' });
    setTimeout(() => {
      document.getElementById('lead-email')?.focus();
    }, 350);
  };

  if (!analysis) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">No analysis run yet</h1>
        <p className="text-sm text-slate-600">
          Add your LLM workloads first to see your deterministic cost breakdown and model
          recommendations.
        </p>
        <Link
          to="/analyze"
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Configure Workloads
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Optimization Results
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Deterministic cost audit using official December 2026 provider pricing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/analyze"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Edit Workloads
          </Link>
          <button
            type="button"
            disabled={recalculating}
            onClick={() => void handleRecalculate()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            {recalculating ? 'Refreshing...' : 'Re-run'}
          </button>
        </div>
      </div>

      <ResultsDashboardView
        analysis={analysis}
        onJumpToLeadCapture={jumpToLeadCapture}
      />

      <LeadCaptureCard
        workloads={workloads}
        isAlreadyEfficient={analysis.recommendationTier === 'already_efficient'}
      />
    </div>
  );
}
