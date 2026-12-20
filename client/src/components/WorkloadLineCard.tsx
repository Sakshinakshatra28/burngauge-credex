import { Sparkles, Trash2 } from 'lucide-react';
import {
  MODEL_CATALOG,
  PROVIDER_IDS,
  PROVIDER_LABELS,
  ProviderId,
  QUALITY_REQUIREMENTS,
  QUALITY_REQUIREMENT_LABELS,
  TASK_TYPES,
  TASK_TYPE_LABELS,
  WorkloadLineInput,
  getModelsByProvider,
} from '@optimizer/shared';

interface WorkloadLineCardProps {
  workload: WorkloadLineInput;
  index: number;
  canRemove: boolean;
  onChange: (updated: WorkloadLineInput) => void;
  onRemove: () => void;
}

function InferredBadge({ field, inferred }: { field: string; inferred?: string[] }) {
  if (!inferred?.includes(field)) return null;
  return (
    <span
      className="ml-1.5 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-inset ring-amber-200"
      title="Estimated by AI from your description — review or adjust"
    >
      <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
      Inferred
    </span>
  );
}

export function WorkloadLineCard({
  workload,
  index,
  canRemove,
  onChange,
  onRemove,
}: WorkloadLineCardProps) {
  const providerModels = getModelsByProvider(workload.provider);
  const selectedModel = MODEL_CATALOG.find((m) => m.id === workload.modelId);

  const updateField = <K extends keyof WorkloadLineInput>(
    key: K,
    value: WorkloadLineInput[K],
  ) => {
    const nextInferred = (workload.inferredFields ?? []).filter((f) => f !== key);
    onChange({
      ...workload,
      [key]: value,
      inferredFields: nextInferred,
    });
  };

  const handleProviderChange = (newProvider: ProviderId) => {
    const firstModel = getModelsByProvider(newProvider)[0];
    const nextInferred = (workload.inferredFields ?? []).filter(
      (f) => f !== 'provider' && f !== 'modelId',
    );
    onChange({
      ...workload,
      provider: newProvider,
      modelId: firstModel ? firstModel.id : workload.modelId,
      inferredFields: nextInferred,
    });
  };

  const idPrefix = `wl-${workload.id}`;

  return (
    <section
      aria-label={`Workload ${index + 1}: ${workload.name}`}
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2.5 flex-1 min-w-[220px]">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700">
            {index + 1}
          </span>
          <label htmlFor={`${idPrefix}-name`} className="sr-only">
            Workload Name
          </label>
          <input
            id={`${idPrefix}-name`}
            type="text"
            value={workload.name}
            onChange={(e) => updateField('name', e.target.value)}
            placeholder="e.g., Customer Support Chatbot"
            className="w-full max-w-md rounded-md border border-slate-200 px-2.5 py-1 text-sm font-semibold text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
          />
        </div>

        <div className="flex items-center gap-3">
          {selectedModel && (
            <span className="text-xs font-mono text-slate-500">
              ${selectedModel.inputPer1M} in / ${selectedModel.outputPer1M} out per 1M
            </span>
          )}
          {canRemove && (
            <button
              type="button"
              onClick={onRemove}
              aria-label={`Remove workload ${workload.name}`}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-rose-50 hover:text-rose-700 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Remove
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label
            htmlFor={`${idPrefix}-provider`}
            className="block text-xs font-medium text-slate-700 mb-1"
          >
            AI Provider
            <InferredBadge field="provider" inferred={workload.inferredFields} />
          </label>
          <select
            id={`${idPrefix}-provider`}
            value={workload.provider}
            onChange={(e) => handleProviderChange(e.target.value as ProviderId)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
          >
            {PROVIDER_IDS.map((pid) => (
              <option key={pid} value={pid}>
                {PROVIDER_LABELS[pid]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-model`}
            className="block text-xs font-medium text-slate-700 mb-1"
          >
            Current Model
            <InferredBadge field="modelId" inferred={workload.inferredFields} />
          </label>
          <select
            id={`${idPrefix}-model`}
            value={workload.modelId}
            onChange={(e) => updateField('modelId', e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
          >
            {providerModels.map((m) => (
              <option key={m.id} value={m.id}>
                {m.displayName} ({m.sizeTier})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-task`}
            className="block text-xs font-medium text-slate-700 mb-1"
          >
            Task Type
            <InferredBadge field="taskType" inferred={workload.inferredFields} />
          </label>
          <select
            id={`${idPrefix}-task`}
            value={workload.taskType}
            onChange={(e) =>
              updateField('taskType', e.target.value as WorkloadLineInput['taskType'])
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
          >
            {TASK_TYPES.map((t) => (
              <option key={t} value={t}>
                {TASK_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-quality`}
            className="block text-xs font-medium text-slate-700 mb-1"
          >
            Quality Requirement
            <InferredBadge field="qualityRequirement" inferred={workload.inferredFields} />
          </label>
          <select
            id={`${idPrefix}-quality`}
            value={workload.qualityRequirement}
            onChange={(e) =>
              updateField(
                'qualityRequirement',
                e.target.value as WorkloadLineInput['qualityRequirement'],
              )
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
          >
            {QUALITY_REQUIREMENTS.map((q) => (
              <option key={q} value={q}>
                {QUALITY_REQUIREMENT_LABELS[q]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-reqs`}
            className="block text-xs font-medium text-slate-700 mb-1"
          >
            Monthly Requests
            <InferredBadge field="monthlyRequests" inferred={workload.inferredFields} />
          </label>
          <input
            id={`${idPrefix}-reqs`}
            type="number"
            min={1}
            max={1000000000}
            value={workload.monthlyRequests}
            onChange={(e) =>
              updateField('monthlyRequests', Math.max(1, Math.round(Number(e.target.value) || 1)))
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-in-tokens`}
            className="block text-xs font-medium text-slate-700 mb-1"
          >
            Avg Input Tokens / Req
            <InferredBadge field="avgInputTokens" inferred={workload.inferredFields} />
          </label>
          <input
            id={`${idPrefix}-in-tokens`}
            type="number"
            min={1}
            max={2000000}
            value={workload.avgInputTokens}
            onChange={(e) =>
              updateField('avgInputTokens', Math.max(1, Math.round(Number(e.target.value) || 1)))
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-out-tokens`}
            className="block text-xs font-medium text-slate-700 mb-1"
          >
            Avg Output Tokens / Req
            <InferredBadge field="avgOutputTokens" inferred={workload.inferredFields} />
          </label>
          <input
            id={`${idPrefix}-out-tokens`}
            type="number"
            min={1}
            max={200000}
            value={workload.avgOutputTokens}
            onChange={(e) =>
              updateField('avgOutputTokens', Math.max(1, Math.round(Number(e.target.value) || 1)))
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor={`${idPrefix}-prefix`}
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Prefix %
              <InferredBadge field="repeatedPrefixPct" inferred={workload.inferredFields} />
            </label>
            <input
              id={`${idPrefix}-prefix`}
              type="number"
              min={0}
              max={100}
              value={workload.repeatedPrefixPct}
              onChange={(e) =>
                updateField(
                  'repeatedPrefixPct',
                  Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                )
              }
              className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm font-mono text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
            />
          </div>

          <div>
            <label
              htmlFor={`${idPrefix}-batch`}
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Batch %
              <InferredBadge field="batchEligiblePct" inferred={workload.inferredFields} />
            </label>
            <input
              id={`${idPrefix}-batch`}
              type="number"
              min={0}
              max={100}
              value={workload.batchEligiblePct}
              onChange={(e) =>
                updateField(
                  'batchEligiblePct',
                  Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                )
              }
              className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm font-mono text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
