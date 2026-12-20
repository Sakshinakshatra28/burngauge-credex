import { useEffect, useState } from 'react';
import { AnalysisSummary, WorkloadLineInput } from '@optimizer/shared';

const STORAGE_KEY = 'burngauge_workspace_v1';

export function createEmptyWorkload(index = 1): WorkloadLineInput {
  return {
    id: `workload-${Date.now()}-${index}`,
    name: index === 1 ? 'Customer Support Chat' : `Workload #${index}`,
    provider: 'openai',
    modelId: 'gpt-4o',
    monthlyRequests: 40_000,
    avgInputTokens: 2500,
    avgOutputTokens: 450,
    taskType: 'chat',
    qualityRequirement: 'good_enough',
    repeatedPrefixPct: 60,
    batchEligiblePct: 0,
    inferredFields: [],
  };
}

interface PersistedWorkspace {
  description: string;
  workloads: WorkloadLineInput[];
  intakeNotes: string[];
  fallbackReason: string | null;
  analysis: AnalysisSummary | null;
}

const DEFAULT_WORKSPACE: PersistedWorkspace = {
  description: '',
  workloads: [createEmptyWorkload(1)],
  intakeNotes: [],
  fallbackReason: null,
  analysis: null,
};

function loadInitialState(): PersistedWorkspace {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_WORKSPACE;
    const parsed = JSON.parse(raw) as Partial<PersistedWorkspace>;
    return {
      description: typeof parsed.description === 'string' ? parsed.description : '',
      workloads:
        Array.isArray(parsed.workloads) && parsed.workloads.length > 0
          ? parsed.workloads
          : DEFAULT_WORKSPACE.workloads,
      intakeNotes: Array.isArray(parsed.intakeNotes) ? parsed.intakeNotes : [],
      fallbackReason:
        typeof parsed.fallbackReason === 'string' ? parsed.fallbackReason : null,
      analysis: parsed.analysis ?? null,
    };
  } catch {
    return DEFAULT_WORKSPACE;
  }
}

export function usePersistedWorkloads() {
  const [state, setState] = useState<PersistedWorkspace>(loadInitialState);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const setDescription = (description: string) =>
    setState((prev) => ({ ...prev, description }));

  const setWorkloads = (
    updater: WorkloadLineInput[] | ((prev: WorkloadLineInput[]) => WorkloadLineInput[]),
  ) =>
    setState((prev) => ({
      ...prev,
      workloads: typeof updater === 'function' ? updater(prev.workloads) : updater,
    }));

  const setIntakeMeta = (intakeNotes: string[], fallbackReason: string | null) =>
    setState((prev) => ({ ...prev, intakeNotes, fallbackReason }));

  const setAnalysis = (analysis: AnalysisSummary | null) =>
    setState((prev) => ({ ...prev, analysis }));

  const resetAll = () => setState(DEFAULT_WORKSPACE);

  return {
    ...state,
    setDescription,
    setWorkloads,
    setIntakeMeta,
    setAnalysis,
    resetAll,
  };
}
