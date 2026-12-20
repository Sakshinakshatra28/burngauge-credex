import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowRight, Plus, RotateCcw, Sparkles } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnalyzeRequestSchema } from '@optimizer/shared';
import { WorkloadLineCard } from '../components/WorkloadLineCard';
import {
  createEmptyWorkload,
  usePersistedWorkloads,
} from '../hooks/usePersistedWorkloads';
import {
  extractWorkloadFromDescription,
  runCostAnalysis,
} from '../services/api';

const EXAMPLE_PROMPTS = [
  {
    label: 'Support bot + nightly tagging',
    text: 'We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.',
  },
  {
    label: 'Coding agent + RAG docs',
    text: 'Engineering team runs 25k multi-step coding agent runs on Claude Opus 5.5 with 6k input tokens (70% shared repo rules) plus 120k RAG Q&A lookups on Gemini 3.1 Pro.',
  },
];

export function AnalyzePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    description,
    workloads,
    intakeNotes,
    fallbackReason,
    setDescription,
    setWorkloads,
    setIntakeMeta,
    setAnalysis,
    resetAll,
  } = usePersistedWorkloads();

  const [extracting, setExtracting] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [intakeError, setIntakeError] = useState<string | null>(null);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const autoTriggered = useRef(false);

  const handleExtract = async (inputText = description) => {
    const trimmed = inputText.trim();
    if (trimmed.length < 10) {
      setIntakeError('Please enter at least 10 characters describing your AI workload.');
      return;
    }

    setIntakeError(null);
    setExtracting(true);

    try {
      const response = await extractWorkloadFromDescription(trimmed);
      if (response.workloads.length > 0) {
        setWorkloads(response.workloads);
      }
      setIntakeMeta(
        response.notes ?? [],
        response.fallbackUsed ? (response.fallbackReason ?? 'Switched to manual editor.') : null,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI extraction unavailable.';
      setIntakeMeta([], `${msg} Switched to manual workload entry.`);
    } finally {
      setExtracting(false);
    }
  };

  useEffect(() => {
    const routeState = location.state as { runIntake?: boolean } | null;
    if (routeState?.runIntake && !autoTriggered.current && description.trim().length >= 10) {
      autoTriggered.current = true;
      void handleExtract(description);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAnalyze = async () => {
    setAnalyzeError(null);
    const check = AnalyzeRequestSchema.safeParse({ workloads });
    if (!check.success) {
      setAnalyzeError(check.error.issues[0]?.message ?? 'Please check your workload inputs.');
      return;
    }

    setAnalyzing(true);
    try {
      const result = await runCostAnalysis(check.data.workloads);
      setAnalysis(result);
      navigate('/results');
    } catch (err) {
      setAnalyzeError(err instanceof Error ? err.message : 'Analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const hasInferredFields = workloads.some((w) => (w.inferredFields?.length ?? 0) > 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Configure Your LLM Workloads
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Start with plain English or enter workloads manually below. Your inputs persist across
            page reloads.
          </p>
        </div>
        <button
          type="button"
          onClick={resetAll}
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 transition-colors"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset Form
        </button>
      </div>

      {/* Feature 2: Plain-English Intake */}
      <section
        aria-labelledby="plain-english-heading"
        className="rounded-xl border border-slate-200 bg-slate-50 p-5 shadow-sm space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            <h2 id="plain-english-heading" className="text-sm font-semibold text-slate-900">
              Plain-English Workload Intake (Optional AI Helper)
            </h2>
          </div>
          <span className="text-xs text-slate-500">{description.length} / 1,500 chars</span>
        </div>

        <label htmlFor="plain-english-textarea" className="sr-only">
          Describe your LLM usage in plain English
        </label>
        <textarea
          id="plain-english-textarea"
          rows={3}
          maxLength={1500}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Example: We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."
          className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
        />

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500">Examples:</span>
            {EXAMPLE_PROMPTS.map((ex) => (
              <button
                key={ex.label}
                type="button"
                onClick={() => setDescription(ex.text)}
                className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:text-indigo-700 transition-colors"
              >
                {ex.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={extracting}
            onClick={() => void handleExtract()}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 transition-colors"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {extracting ? 'Extracting Workloads...' : 'Extract Into Form'}
          </button>
        </div>

        {intakeError && (
          <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {intakeError}
          </p>
        )}

        {fallbackReason && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
            <div>
              <p className="font-semibold">Manual fallback active</p>
              <p className="mt-0.5">{fallbackReason}</p>
            </div>
          </div>
        )}

        {!fallbackReason && (hasInferredFields || intakeNotes.length > 0) && (
          <div
            role="status"
            className="rounded-lg border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5 text-xs text-indigo-950 space-y-1"
          >
            <p className="font-semibold">
              Review extracted values before running the cost engine — fields tagged{' '}
              <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-amber-900">
                Inferred
              </span>{' '}
              were estimated from your description.
            </p>
            {intakeNotes.map((note) => (
              <p key={note} className="text-indigo-800">
                • {note}
              </p>
            ))}
          </div>
        )}
      </section>

      {/* Feature 1: Multi-line Workload Editor */}
      <div className="space-y-4">
        {workloads.map((w, idx) => (
          <WorkloadLineCard
            key={w.id}
            workload={w}
            index={idx}
            canRemove={workloads.length > 1}
            onChange={(updated) =>
              setWorkloads((prev) => prev.map((item) => (item.id === w.id ? updated : item)))
            }
            onRemove={() =>
              setWorkloads((prev) => prev.filter((item) => item.id !== w.id))
            }
          />
        ))}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-2">
          <button
            type="button"
            disabled={workloads.length >= 20}
            onClick={() =>
              setWorkloads((prev) => [...prev, createEmptyWorkload(prev.length + 1)])
            }
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Another Workload Line
          </button>

          <button
            type="button"
            disabled={analyzing}
            onClick={() => void handleAnalyze()}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 transition-colors"
          >
            {analyzing ? 'Calculating Costs...' : 'Calculate Savings'}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {analyzeError && (
          <p role="alert" className="rounded-lg bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
            {analyzeError}
          </p>
        )}
      </div>
    </div>
  );
}
