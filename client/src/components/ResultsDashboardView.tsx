import { ArrowRight, Bell, CheckCircle2, Info, ShieldCheck, Zap } from 'lucide-react';
import {
  AnalysisSummary,
  PROVIDER_LABELS,
  QUALITY_REQUIREMENT_LABELS,
  TASK_TYPE_LABELS,
} from '@optimizer/shared';
import { formatNumber, formatUsd, formatUsdExact } from '../services/format';
import { SavingsCharts } from './SavingsCharts';

interface ResultsDashboardViewProps {
  analysis: AnalysisSummary;
  isPublicView?: boolean;
  onJumpToLeadCapture?: () => void;
}

export function ResultsDashboardView({
  analysis,
  isPublicView = false,
  onJumpToLeadCapture,
}: ResultsDashboardViewProps) {
  const pctSaved =
    analysis.currentMonthlySpend > 0
      ? Math.round((analysis.monthlySavings / analysis.currentMonthlySpend) * 100)
      : 0;

  return (
    <div className="space-y-8">
      {/* Headline KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Current Monthly Spend
          </p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {formatUsd(analysis.currentMonthlySpend)}
            <span className="text-sm font-normal text-slate-500">/mo</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Across {analysis.lines.length} workload{analysis.lines.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Optimized Monthly Spend
          </p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-indigo-700 tabular-nums">
            {formatUsd(analysis.optimizedMonthlySpend)}
            <span className="text-sm font-normal text-slate-500">/mo</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Before Meterline 20% committed discount
          </p>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-emerald-800">
            Monthly Savings
          </p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-emerald-700 tabular-nums">
            {formatUsd(analysis.monthlySavings)}
            <span className="text-sm font-normal text-emerald-700">/mo</span>
          </p>
          <p className="mt-1 text-xs font-medium text-emerald-800">
            {pctSaved}% reduction on list API rates
          </p>
        </div>

        <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-indigo-800">
            Annual Savings
          </p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-indigo-700 tabular-nums">
            {formatUsd(analysis.annualSavings)}
            <span className="text-sm font-normal text-indigo-700">/yr</span>
          </p>
          <p className="mt-1 text-xs font-medium text-indigo-800">
            Up to {formatUsd(analysis.totalWithCommittedAnnualSavings)}/yr with Meterline
          </p>
        </div>
      </div>

      {/* Conditional Offer Callouts */}
      {analysis.recommendationTier === 'high_savings_meterline' && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-6 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1.5 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                High-Impact Workload (&gt; $1,000/mo savings)
              </span>
              <h2 className="text-lg font-semibold text-slate-900">
                Capture an extra {formatUsd(analysis.committedCapacityExtraSavings)}/mo with Meterline Committed Capacity
              </h2>
              <p className="text-sm text-slate-700">
                Meterline’s committed-use API capacity adds an assumed flat{' '}
                <strong>20% discount</strong> on top of your optimized spend (bringing your monthly
                bill down to{' '}
                <strong className="text-indigo-700">
                  {formatUsd(analysis.optimizedWithCommittedSpend)}/mo
                </strong>
                ) and automates model routing through one gateway.
              </p>
            </div>
            {!isPublicView && onJumpToLeadCapture && (
              <button
                type="button"
                onClick={onJumpToLeadCapture}
                className="shrink-0 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
              >
                Save Report &amp; Book Call
              </button>
            )}
          </div>
        </div>
      )}

      {analysis.recommendationTier === 'already_efficient' && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1.5 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Already Cost-Efficient (&lt; $50/mo headroom)
              </span>
              <h2 className="text-lg font-semibold text-slate-900">
                Your current stack is already well-optimized
              </h2>
              <p className="text-sm text-slate-600">
                We don’t invent fake savings. At your current volume and model choices, switching
                today yields under $50/month. Save your report below to get notified when providers
                cut prices for your exact models.
              </p>
            </div>
            {!isPublicView && onJumpToLeadCapture && (
              <button
                type="button"
                onClick={onJumpToLeadCapture}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-100 transition-colors"
              >
                <Bell className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                Notify Me When Prices Drop
              </button>
            )}
          </div>
        </div>
      )}

      {/* Charts */}
      <SavingsCharts analysis={analysis} />

      {/* Per-Line Breakdown & Top 3 Alternatives */}
      <div className="space-y-6">
        <h2 className="text-lg font-semibold text-slate-900">
          Per-Workload Recommendations &amp; Top 3 Model Alternatives
        </h2>

        {analysis.lines.map((line) => (
          <article
            key={line.workloadId}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-5"
          >
            <div className="flex flex-col gap-4 border-b border-slate-100 pb-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-semibold text-slate-900">
                    {line.workloadName}
                  </h3>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                    {TASK_TYPE_LABELS[line.taskType]}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                    {QUALITY_REQUIREMENT_LABELS[line.qualityRequirement]}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {formatNumber(line.monthlyRequests)} req/mo ·{' '}
                  {formatNumber(line.avgInputTokens)} in /{' '}
                  {formatNumber(line.avgOutputTokens)} out tokens
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-sm">
                <div className="rounded-lg bg-slate-50 px-3 py-1.5 border border-slate-200">
                  <span className="text-xs text-slate-500 block">Current</span>
                  <span className="font-semibold text-slate-900">
                    {line.currentModelName} ({formatUsdExact(line.currentMonthlyCost)})
                  </span>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <div className="rounded-lg bg-emerald-50 px-3 py-1.5 border border-emerald-200">
                  <span className="text-xs text-emerald-700 block">Recommended</span>
                  <span className="font-semibold text-emerald-900">
                    {line.recommendedModelName} ({formatUsdExact(line.optimizedMonthlyCost)})
                  </span>
                </div>
                <div className="rounded-lg bg-indigo-50 px-3 py-1.5 border border-indigo-200">
                  <span className="text-xs text-indigo-700 block">Monthly Saved</span>
                  <span className="font-semibold text-indigo-900">
                    {formatUsdExact(line.monthlySavings)}/mo
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm text-slate-700">{line.reason}</p>
              {line.routingSplitNote && (
                <p className="text-xs text-slate-500 flex items-center gap-1.5">
                  <Info className="h-3.5 w-3.5 text-indigo-500 shrink-0" aria-hidden="true" />
                  {line.routingSplitNote}
                </p>
              )}

              <div className="flex flex-wrap gap-2 pt-1 text-xs">
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-700">
                  Downgrade: <strong>{formatUsdExact(line.levers.downgradeSavings)}</strong>
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-700">
                  Caching: <strong>{formatUsdExact(line.levers.cachingSavings)}</strong>
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-700">
                  Batch: <strong>{formatUsdExact(line.levers.batchSavings)}</strong>
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-700">
                  Routing: <strong>{formatUsdExact(line.levers.routingSavings)}</strong>
                </span>
                <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-indigo-800">
                  +Meterline (20%):{' '}
                  <strong>{formatUsdExact(line.levers.committedCapacitySavings)}</strong>
                </span>
              </div>
            </div>

            {/* Top 3 Model Alternatives */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3 font-medium">Top Eligible Model</th>
                    <th className="py-2 px-3 font-medium">Provider</th>
                    <th className="py-2 px-3 font-medium">Tier &amp; Task Fit</th>
                    <th className="py-2 px-3 font-medium">List Price / 1M</th>
                    <th className="py-2 px-3 font-medium">Base Cost / Mo</th>
                    <th className="py-2 pl-3 font-medium">Trade-off</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {line.topAlternatives.map((alt) => (
                    <tr key={alt.modelId} className="text-slate-700">
                      <td className="py-2.5 pr-3 font-semibold text-slate-900">
                        {alt.displayName}
                      </td>
                      <td className="py-2.5 px-3">{PROVIDER_LABELS[alt.provider]}</td>
                      <td className="py-2.5 px-3">
                        <span className="capitalize">{alt.sizeTier}</span> ·{' '}
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-800">
                          {alt.capabilityForTask.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono">
                        ${alt.inputPer1M} / ${alt.outputPer1M}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-semibold text-slate-900">
                        {formatUsdExact(alt.estimatedMonthlyCost)}
                      </td>
                      <td className="py-2.5 pl-3 text-slate-600 max-w-xs">{alt.tradeOff}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
        ))}
      </div>

      {/* Deterministic Methodology Card */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
        <div className="flex items-center gap-2 mb-3">
          <ShieldCheck className="h-4 w-4 text-indigo-600" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-slate-900">
            How Levers Are Applied (Zero Double-Counting Guarantee)
          </h3>
        </div>
        <ol className="space-y-1.5 text-xs text-slate-600 list-decimal list-inside">
          {analysis.leverOrderExplanation.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}
