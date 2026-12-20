import {
  AnalysisSummary,
  LeverBreakdown,
  LineOptimizationResult,
  MODEL_CATALOG,
  ModelAlternativeOption,
  ModelPricingSpec,
  PROVIDER_LABELS,
  QualityRequirement,
  TaskCapabilityLevel,
  TaskType,
  WorkloadLineInput,
} from '@optimizer/shared';

const METERLINE_COMMITTED_DISCOUNT = 0.2;
const ANTHROPIC_CACHE_WRITE_SHARE = 0.05;
const ANTHROPIC_CACHE_READ_SHARE = 0.95;

export const LEVER_ORDER_EXPLANATION: string[] = [
  '1. Model Downgrade: Pick the cheapest model whose benchmarked quality tier meets your task and quality requirement before computing any other discounts.',
  '2. Prompt Caching: Apply the recommended model’s real cache pricing only to the repeated input prefix (and only when prefix length meets provider minimums).',
  '3. Batch Processing: Apply asynchronous 24-hour batch pricing only to the batch-eligible share, and only where batch beats post-cache real-time cost (no double-stacking).',
  '4. Model Routing: Route a conservative share of simple real-time requests (35% when staying frontier, 25% on mid-tier) to a fast small model capable of handling the task.',
  '5. Meterline Committed Capacity: Apply Meterline’s assumed flat 20% committed-use discount to the remaining post-optimization spend.',
];

export function roundUsd(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function isCapabilityEligible(
  capability: TaskCapabilityLevel,
  requirement: QualityRequirement,
): boolean {
  if (capability === 'unsuitable') return false;
  if (requirement === 'must_stay_frontier') {
    return capability === 'frontier';
  }
  if (requirement === 'good_enough') {
    return capability === 'frontier' || capability === 'good_enough';
  }
  return capability === 'frontier' || capability === 'good_enough' || capability === 'basic';
}

export function calculateBaseMonthlyCost(
  model: ModelPricingSpec,
  monthlyRequests: number,
  avgInputTokens: number,
  avgOutputTokens: number,
): number {
  const inputMillions = (monthlyRequests * avgInputTokens) / 1_000_000;
  const outputMillions = (monthlyRequests * avgOutputTokens) / 1_000_000;
  return inputMillions * model.inputPer1M + outputMillions * model.outputPer1M;
}

function calculateCachingSavings(
  model: ModelPricingSpec,
  monthlyRequests: number,
  avgInputTokens: number,
  repeatedPrefixPct: number,
): number {
  if (model.cacheReadPer1M === null || repeatedPrefixPct <= 0) {
    return 0;
  }

  const prefixTokensPerReq = avgInputTokens * (repeatedPrefixPct / 100);
  if (prefixTokensPerReq < model.cacheMinTokens) {
    return 0;
  }

  const cachedInputMillions = (monthlyRequests * prefixTokensPerReq) / 1_000_000;
  const standardPrefixCost = cachedInputMillions * model.inputPer1M;

  const effectiveCachedRate =
    model.cacheWritePer1M !== null
      ? ANTHROPIC_CACHE_READ_SHARE * model.cacheReadPer1M +
        ANTHROPIC_CACHE_WRITE_SHARE * model.cacheWritePer1M
      : model.cacheReadPer1M;

  const cachedPrefixCost = cachedInputMillions * effectiveCachedRate;
  return Math.max(0, standardPrefixCost - cachedPrefixCost);
}

function getEligibleModels(
  currentModel: ModelPricingSpec,
  taskType: TaskType,
  qualityRequirement: QualityRequirement,
): ModelPricingSpec[] {
  const eligible = MODEL_CATALOG.filter((candidate) =>
    isCapabilityEligible(candidate.taskCapabilities[taskType], qualityRequirement),
  );

  return eligible.length > 0 ? eligible : [currentModel];
}

function pickCheapestEligibleModel(
  currentModel: ModelPricingSpec,
  workload: WorkloadLineInput,
): { targetModel: ModelPricingSpec; candidates: Array<{ model: ModelPricingSpec; baseCost: number }> } {
  const candidateList = getEligibleModels(
    currentModel,
    workload.taskType,
    workload.qualityRequirement,
  );

  const scored = candidateList
    .map((model) => ({
      model,
      baseCost: calculateBaseMonthlyCost(
        model,
        workload.monthlyRequests,
        workload.avgInputTokens,
        workload.avgOutputTokens,
      ),
    }))
    .sort((a, b) => a.baseCost - b.baseCost);

  const currentCost = calculateBaseMonthlyCost(
    currentModel,
    workload.monthlyRequests,
    workload.avgInputTokens,
    workload.avgOutputTokens,
  );

  const cheapest = scored[0];
  const targetModel =
    cheapest && cheapest.baseCost < currentCost - 0.005 ? cheapest.model : currentModel;

  return { targetModel, candidates: scored };
}

function getRoutingSplit(
  targetModel: ModelPricingSpec,
  qualityRequirement: QualityRequirement,
): { split: number; reasonLabel: string } {
  if (targetModel.sizeTier === 'small') {
    return { split: 0, reasonLabel: '' };
  }
  if (qualityRequirement === 'must_stay_frontier') {
    return {
      split: 0.35,
      reasonLabel:
        'Assumed 35% easy-query split (greetings, boilerplate, simple lookups) routed to a fast small tier while 65% stay frontier.',
    };
  }
  if (qualityRequirement === 'good_enough') {
    return {
      split: 0.25,
      reasonLabel:
        'Assumed 25% routine-query split routed to a small tier while 75% stay on the mid-tier model.',
    };
  }
  return { split: 0, reasonLabel: '' };
}

function pickRoutingTargetModel(
  targetModel: ModelPricingSpec,
  workload: WorkloadLineInput,
): { model: ModelPricingSpec; baseCost: number } | null {
  const targetBaseCost = calculateBaseMonthlyCost(
    targetModel,
    workload.monthlyRequests,
    workload.avgInputTokens,
    workload.avgOutputTokens,
  );

  const smallCandidates = MODEL_CATALOG.filter(
    (m) =>
      m.sizeTier === 'small' &&
      m.id !== targetModel.id &&
      m.id !== 'deepseek-flash-offpeak' &&
      m.taskCapabilities[workload.taskType] !== 'unsuitable',
  )
    .map((m) => ({
      model: m,
      baseCost: calculateBaseMonthlyCost(
        m,
        workload.monthlyRequests,
        workload.avgInputTokens,
        workload.avgOutputTokens,
      ),
    }))
    .filter((item) => item.baseCost < targetBaseCost)
    .sort((a, b) => a.baseCost - b.baseCost);

  return smallCandidates[0] ?? null;
}

function buildLineReason(
  currentModel: ModelPricingSpec,
  targetModel: ModelPricingSpec,
  levers: LeverBreakdown,
  taskType: TaskType,
  qualityRequirement: QualityRequirement,
): string {
  const parts: string[] = [];

  if (targetModel.id !== currentModel.id && levers.downgradeSavings > 0) {
    parts.push(
      `Switch from ${currentModel.displayName} to ${targetModel.displayName} (meets "${qualityRequirement.replace(/_/g, ' ')}" quality for ${taskType.replace(/_/g, ' ')})`,
    );
  } else {
    parts.push(`Keep ${currentModel.displayName} as the primary model`);
  }

  const secondary: string[] = [];
  if (levers.cachingSavings > 0) secondary.push('enable prompt caching on the repeated prefix');
  if (levers.batchSavings > 0) secondary.push('move deferrable jobs to 24h batch pricing');
  if (levers.routingSavings > 0) secondary.push('route simple real-time queries to a small model');

  if (secondary.length > 0) {
    return `${parts[0]}, and ${secondary.join(', ')}.`;
  }
  if (targetModel.id === currentModel.id) {
    return `${currentModel.displayName} is already cost-optimal for your quality constraint and workload profile.`;
  }
  return `${parts[0]}.`;
}

export function analyzeWorkloadLine(workload: WorkloadLineInput): LineOptimizationResult {
  const currentModel = MODEL_CATALOG.find((m) => m.id === workload.modelId);
  if (!currentModel) {
    throw new Error(`Unknown model ID: ${workload.modelId}`);
  }

  // Step 0: Current baseline monthly expenditure
  const step0Raw = calculateBaseMonthlyCost(
    currentModel,
    workload.monthlyRequests,
    workload.avgInputTokens,
    workload.avgOutputTokens,
  );
  const step0 = roundUsd(step0Raw);

  // Step 1: Model Downgrade (must run first so later levers apply to the target model)
  const { targetModel, candidates } = pickCheapestEligibleModel(currentModel, workload);
  const step1Raw = calculateBaseMonthlyCost(
    targetModel,
    workload.monthlyRequests,
    workload.avgInputTokens,
    workload.avgOutputTokens,
  );
  const step1 = roundUsd(step1Raw);
  const downgradeSavings = roundUsd(Math.max(0, step0 - step1));

  // Step 2: Prompt Caching on the TARGET model (never on the replaced model)
  const rawCacheSavings = calculateCachingSavings(
    targetModel,
    workload.monthlyRequests,
    workload.avgInputTokens,
    workload.repeatedPrefixPct,
  );
  const step2Raw = Math.max(0, step1Raw - rawCacheSavings);
  const step2 = roundUsd(step2Raw);
  const cachingSavings = roundUsd(Math.max(0, step1 - step2));

  // Step 3: Batch Processing on deferrable traffic (non-stacking with caching)
  const batchShare =
    targetModel.batchDiscountPct > 0 ? Math.min(1, Math.max(0, workload.batchEligiblePct / 100)) : 0;
  let effectiveBatchShare = 0;
  let batchShareFinalCost = 0;
  let step3Raw = step2Raw;

  if (batchShare > 0) {
    const currentBatchShareCost = step2Raw * batchShare;
    const batchDiscountedShareCost =
      step1Raw * batchShare * (1 - targetModel.batchDiscountPct / 100);

    if (batchDiscountedShareCost < currentBatchShareCost) {
      effectiveBatchShare = batchShare;
      batchShareFinalCost = batchDiscountedShareCost;
      step3Raw = step2Raw - currentBatchShareCost + batchDiscountedShareCost;
    }
  }

  const step3 = roundUsd(step3Raw);
  const batchSavings = roundUsd(Math.max(0, step2 - step3));

  // Step 4: Model Routing on remaining real-time traffic (if not already on a small model)
  const { split: routingSplit, reasonLabel } = getRoutingSplit(
    targetModel,
    workload.qualityRequirement,
  );
  const routeTarget =
    routingSplit > 0 ? pickRoutingTargetModel(targetModel, workload) : null;

  let routingSplitNote: string | null = null;
  let step4Raw = step3Raw;

  if (routeTarget && routingSplit > 0) {
    const realtimeShare = Math.max(0, 1 - effectiveBatchShare);
    const realtimeCostBeforeRouting = Math.max(0, step3Raw - batchShareFinalCost);
    const routedSliceBefore = realtimeCostBeforeRouting * routingSplit;
    const routedSliceAfter = routeTarget.baseCost * realtimeShare * routingSplit;
    const rawRoutingSavings = Math.max(0, routedSliceBefore - routedSliceAfter);

    if (rawRoutingSavings > 0.005) {
      step4Raw = Math.max(0, step3Raw - rawRoutingSavings);
      routingSplitNote = `${reasonLabel} Routed slice uses ${routeTarget.model.displayName}.`;
    }
  }

  const step4 = roundUsd(step4Raw);
  const routingSavings = roundUsd(Math.max(0, step3 - step4));

  // Step 5: Meterline Committed Capacity (flat 20% off remaining post-optimization spend)
  const committedCapacitySavings = roundUsd(step4 * METERLINE_COMMITTED_DISCOUNT);
  const optimizedWithCommittedCost = roundUsd(step4 - committedCapacitySavings);

  const levers: LeverBreakdown = {
    downgradeSavings,
    cachingSavings,
    batchSavings,
    routingSavings,
    committedCapacitySavings,
  };

  const monthlySavings = roundUsd(Math.max(0, step0 - step4));
  const annualSavings = roundUsd(monthlySavings * 12);

  const topAlternatives: ModelAlternativeOption[] = candidates.slice(0, 3).map(({ model, baseCost }) => {
    const roundedCost = roundUsd(baseCost);
    return {
      modelId: model.id,
      provider: model.provider,
      providerLabel: PROVIDER_LABELS[model.provider],
      displayName: model.displayName,
      sizeTier: model.sizeTier,
      capabilityForTask: model.taskCapabilities[workload.taskType],
      estimatedMonthlyCost: roundedCost,
      monthlySavingsVsCurrent: roundUsd(step0 - roundedCost),
      inputPer1M: model.inputPer1M,
      outputPer1M: model.outputPer1M,
      tradeOff: model.tradeOffNote,
    };
  });

  return {
    workloadId: workload.id,
    workloadName: workload.name,
    taskType: workload.taskType,
    qualityRequirement: workload.qualityRequirement,
    monthlyRequests: workload.monthlyRequests,
    avgInputTokens: workload.avgInputTokens,
    avgOutputTokens: workload.avgOutputTokens,
    currentProvider: currentModel.provider,
    currentModelId: currentModel.id,
    currentModelName: currentModel.displayName,
    currentMonthlyCost: step0,
    recommendedProvider: targetModel.provider,
    recommendedModelId: targetModel.id,
    recommendedModelName: targetModel.displayName,
    optimizedMonthlyCost: step4,
    optimizedWithCommittedCost,
    monthlySavings,
    annualSavings,
    levers,
    routingSplitNote,
    reason: buildLineReason(
      currentModel,
      targetModel,
      levers,
      workload.taskType,
      workload.qualityRequirement,
    ),
    topAlternatives,
  };
}

export function analyzeWorkloads(workloads: WorkloadLineInput[]): AnalysisSummary {
  const lines = workloads.map(analyzeWorkloadLine);

  const currentMonthlySpend = roundUsd(
    lines.reduce((sum, l) => sum + l.currentMonthlyCost, 0),
  );
  const optimizedMonthlySpend = roundUsd(
    lines.reduce((sum, l) => sum + l.optimizedMonthlyCost, 0),
  );
  const monthlySavings = roundUsd(Math.max(0, currentMonthlySpend - optimizedMonthlySpend));
  const annualSavings = roundUsd(monthlySavings * 12);

  const downgradeSavings = roundUsd(
    lines.reduce((sum, l) => sum + l.levers.downgradeSavings, 0),
  );
  const cachingSavings = roundUsd(
    lines.reduce((sum, l) => sum + l.levers.cachingSavings, 0),
  );
  const batchSavings = roundUsd(lines.reduce((sum, l) => sum + l.levers.batchSavings, 0));
  const routingSavings = roundUsd(lines.reduce((sum, l) => sum + l.levers.routingSavings, 0));

  const committedCapacityExtraSavings = roundUsd(
    optimizedMonthlySpend * METERLINE_COMMITTED_DISCOUNT,
  );
  const optimizedWithCommittedSpend = roundUsd(
    optimizedMonthlySpend - committedCapacityExtraSavings,
  );
  const totalWithCommittedMonthlySavings = roundUsd(
    monthlySavings + committedCapacityExtraSavings,
  );
  const totalWithCommittedAnnualSavings = roundUsd(totalWithCommittedMonthlySavings * 12);

  let recommendationTier: AnalysisSummary['recommendationTier'] = 'standard_optimization';
  if (monthlySavings >= 1000) {
    recommendationTier = 'high_savings_meterline';
  } else if (monthlySavings < 50) {
    recommendationTier = 'already_efficient';
  }

  return {
    currentMonthlySpend,
    optimizedMonthlySpend,
    optimizedWithCommittedSpend,
    monthlySavings,
    annualSavings,
    committedCapacityExtraSavings,
    totalWithCommittedMonthlySavings,
    totalWithCommittedAnnualSavings,
    leverTotals: {
      downgradeSavings,
      cachingSavings,
      batchSavings,
      routingSavings,
      committedCapacitySavings: committedCapacityExtraSavings,
    },
    recommendationTier,
    leverOrderExplanation: LEVER_ORDER_EXPLANATION,
    lines,
  };
}
