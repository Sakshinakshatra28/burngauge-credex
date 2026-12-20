import { useState } from 'react';
import { Check, Copy, ExternalLink, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  SPEND_BANDS,
  SPEND_BAND_LABELS,
  SpendBand,
  WorkloadLineInput,
} from '@optimizer/shared';
import { SaveReportResponse, saveLeadReport } from '../services/api';

interface LeadCaptureCardProps {
  workloads: WorkloadLineInput[];
  isAlreadyEfficient: boolean;
}

export function LeadCaptureCard({ workloads, isAlreadyEfficient }: LeadCaptureCardProps) {
  const [email, setEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [role, setRole] = useState('');
  const [monthlySpendBand, setMonthlySpendBand] = useState<SpendBand | ''>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<SaveReportResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const result = await saveLeadReport({
        email,
        companyName,
        role,
        monthlySpendBand: monthlySpendBand || undefined,
        workloads,
      });
      setSaved(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save report');
    } finally {
      setSubmitting(false);
    }
  };

  const sharePath = saved ? `/r/${saved.slug}` : '';
  const fullShareUrl = saved ? `${window.location.origin}${sharePath}` : '';

  const copyShareUrl = async () => {
    if (!fullShareUrl) return;
    await navigator.clipboard.writeText(fullShareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section
      id="save-report"
      aria-labelledby="save-report-heading"
      className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div className="mb-5">
        <h2 id="save-report-heading" className="text-lg font-semibold text-slate-900">
          {isAlreadyEfficient
            ? 'Save Your Report & Get Price-Drop Alerts'
            : 'Save & Share Your Optimization Report'}
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          We’ll email a permanent link and generate a clean public URL. Your email and company
          name are never shown on public report pages.
        </p>
      </div>

      {saved ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 space-y-3">
          <div className="flex items-start gap-2 text-sm text-emerald-900">
            <Mail className="h-4 w-4 mt-0.5 shrink-0 text-emerald-700" aria-hidden="true" />
            <div>
              <p className="font-semibold">Report saved successfully</p>
              <p className="text-xs text-emerald-800 mt-0.5">{saved.emailNote}</p>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              type="text"
              readOnly
              aria-label="Shareable report URL"
              value={fullShareUrl}
              className="flex-1 rounded-lg border border-emerald-300 bg-white px-3 py-2 text-xs font-mono text-slate-800"
            />
            <button
              type="button"
              onClick={copyShareUrl}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 transition-colors"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy Link
                </>
              )}
            </button>
            <Link
              to={sharePath}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
            >
              Open Public Page
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="lead-email"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Email Address <span className="text-rose-600">*</span>
              </label>
              <input
                id="lead-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
              />
            </div>

            <div>
              <label
                htmlFor="lead-company"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Company Name (optional)
              </label>
              <input
                id="lead-company"
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Acme AI"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
              />
            </div>

            <div>
              <label
                htmlFor="lead-role"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Role (optional)
              </label>
              <input
                id="lead-role"
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="CTO / Staff Engineer / Founder"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
              />
            </div>

            <div>
              <label
                htmlFor="lead-spend-band"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Monthly LLM Spend Range (optional)
              </label>
              <select
                id="lead-spend-band"
                value={monthlySpendBand}
                onChange={(e) => setMonthlySpendBand(e.target.value as SpendBand | '')}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
              >
                <option value="">Select spend range...</option>
                {SPEND_BANDS.map((band) => (
                  <option key={band} value={band}>
                    {SPEND_BAND_LABELS[band]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-sm text-rose-700 bg-rose-50 px-3 py-2 rounded-lg">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 transition-colors"
          >
            {submitting
              ? 'Generating Shareable Report...'
              : isAlreadyEfficient
                ? 'Save Report & Subscribe to Alerts'
                : 'Email Me This Report & Generate Public Link'}
          </button>
        </form>
      )}
    </section>
  );
}
