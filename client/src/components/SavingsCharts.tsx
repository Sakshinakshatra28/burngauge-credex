import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AnalysisSummary } from '@optimizer/shared';
import { formatUsdExact } from '../services/format';

interface SavingsChartsProps {
  analysis: AnalysisSummary;
}

export function SavingsCharts({ analysis }: SavingsChartsProps) {
  const spendData = [
    { name: 'Current', amount: analysis.currentMonthlySpend, color: '#64748b' },
    { name: 'Optimized', amount: analysis.optimizedMonthlySpend, color: '#4f46e5' },
    {
      name: 'With Meterline',
      amount: analysis.optimizedWithCommittedSpend,
      color: '#059669',
    },
  ];

  const leverData = [
    { name: 'Downgrade', savings: analysis.leverTotals.downgradeSavings, color: '#4f46e5' },
    { name: 'Caching', savings: analysis.leverTotals.cachingSavings, color: '#0284c7' },
    { name: 'Batch', savings: analysis.leverTotals.batchSavings, color: '#059669' },
    { name: 'Routing', savings: analysis.leverTotals.routingSavings, color: '#7c3aed' },
  ];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-slate-900">
            Monthly Expenditure Comparison
          </h3>
          <p className="text-xs text-slate-500">
            List spend vs. deterministic optimization vs. Meterline 20% committed discount
          </p>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={spendData} margin={{ top: 10, right: 12, left: 4, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 12, fill: '#475569' }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v: number) => `$${v}`}
                tick={{ fontSize: 12, fill: '#475569' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                formatter={(value: number) => [formatUsdExact(value), 'Monthly Spend']}
                contentStyle={{
                  borderRadius: '8px',
                  borderColor: '#e2e8f0',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="amount" radius={[6, 6, 0, 0]} maxBarSize={64}>
                {spendData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-slate-900">
            Monthly Savings by Optimization Lever
          </h3>
          <p className="text-xs text-slate-500">
            Applied sequentially so no two levers double-count the same dollar
          </p>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={leverData} margin={{ top: 10, right: 12, left: 4, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 12, fill: '#475569' }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v: number) => `$${v}`}
                tick={{ fontSize: 12, fill: '#475569' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                formatter={(value: number) => [formatUsdExact(value), 'Monthly Savings']}
                contentStyle={{
                  borderRadius: '8px',
                  borderColor: '#e2e8f0',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="savings" radius={[6, 6, 0, 0]} maxBarSize={64}>
                {leverData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
