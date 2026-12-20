import { useEffect, useState } from 'react';
import { ArrowRight, Check, Copy, Lock } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { PublicReportData } from '@optimizer/shared';
import { ResultsDashboardView } from '../components/ResultsDashboardView';
import { fetchPublicReport } from '../services/api';

export function PublicReportPage() {
  const { slug } = useParams<{ slug: string }>();
  const [report, setReport] = useState<PublicReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!slug) {
      setError('Invalid report link.');
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    fetchPublicReport(slug)
      .then((data) => {
        if (!cancelled) {
          setReport(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Report not found');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  const copyUrl = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-20 text-center text-sm text-slate-600">
        Loading shared BurnGauge report...
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">Report not found</h1>
        <p className="text-sm text-slate-600">
          {error ?? 'This shareable report URL does not exist or may have expired.'}
        </p>
        <Link
          to="/analyze"
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Analyze Your Own Workload
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Lock className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            Public Report · Email &amp; company name stripped
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Shared LLM Cost Optimization Report
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Generated {new Date(report.createdAt).toLocaleDateString()} · Report ID:{' '}
            <code className="font-mono">{report.slug}</code>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void copyUrl()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                Link Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy Share Link
              </>
            )}
          </button>
          <Link
            to="/analyze"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
          >
            Audit Your Own Stack
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <ResultsDashboardView analysis={report.analysis} isPublicView />
    </div>
  );
}
