import { describe, expect, it } from 'vitest';
import { WorkloadLineInput } from '@optimizer/shared';
import {
  analyzeWorkloadLine,
  analyzeWorkloads,
} from '../server/src/services/cost/costEngine.js';

function makeWorkload(overrides: Partial<WorkloadLineInput> = {}): WorkloadLineInput {
  return {
    id: 'w-1',
    name: 'Test Workload',
    provider: 'openai',
    modelId: 'gpt-4o',
    monthlyRequests: 100_000,
    avgInputTokens: 2000,
    avgOutputTokens: 500,
    taskType: 'chat',
    qualityRequirement: 'good_enough',
    repeatedPrefixPct: 0,
    batchEligiblePct: 0,
    ...overrides,
  };
}

describe('Deterministic Cost Optimization Engine', () => {
  it('calculates exact baseline monthly cost separately for input and output tokens', () => {
    // 100k reqs * 2000 in = 200M input tokens * $2.50/1M = $500.00
    // 100k reqs * 500 out = 50M output tokens * $10.00/1M = $500.00
    // Total = $1,000.00
    const result = analyzeWorkloadLine(makeWorkload());
    expect(result.currentMonthlyCost).toBe(1000);
  });

  it('respects task suitability so unsuitable tiny models are never recommended for agentic tasks', () => {
    const agenticFrontier = analyzeWorkloadLine(
      makeWorkload({
        provider: 'anthropic',
        modelId: 'claude-opus-5-5',
        taskType: 'agentic',
        qualityRequirement: 'cheapest_that_works',
      }),
    );

    const forbiddenTinyIds = [
      'gpt-5-nano',
      'gemini-3.1-flash-lite',
      'ministral-3-3b',
      'deepseek-flash-offpeak',
      'meta-llama/Llama-3.2-3B-Instruct-Turbo',
    ];
    expect(forbiddenTinyIds).not.toContain(agenticFrontier.recommendedModelId);
    for (const alt of agenticFrontier.topAlternatives) {
      expect(alt.capabilityForTask).not.toBe('unsuitable');
    }
  });

  it('enforces provider minimum prefix token thresholds for prompt caching', () => {
    // 1000 avgInputTokens * 50% = 500 prefix tokens (< 1024 min for OpenAI) => caching must be $0
    const belowThreshold = analyzeWorkloadLine(
      makeWorkload({
        modelId: 'gpt-5',
        avgInputTokens: 1000,
        avgOutputTokens: 200,
        taskType: 'agentic',
        qualityRequirement: 'must_stay_frontier',
        repeatedPrefixPct: 50,
      }),
    );
    expect(belowThreshold.levers.cachingSavings).toBe(0);

    // 4000 avgInputTokens * 50% = 2000 prefix tokens (>= 1024 min) => caching activates
    const aboveThreshold = analyzeWorkloadLine(
      makeWorkload({
        modelId: 'gpt-5',
        avgInputTokens: 4000,
        avgOutputTokens: 200,
        taskType: 'agentic',
        qualityRequirement: 'must_stay_frontier',
        repeatedPrefixPct: 50,
      }),
    );
    expect(aboveThreshold.levers.cachingSavings).toBeGreaterThan(0);
  });

  it('applies batch processing only when batch discount exists and skips DeepSeek batch', () => {
    // For code_generation + must_stay_frontier, deepseek-v4-pro is already the cheapest frontier model,
    // so targetModel stays deepseek-v4-pro (which has batchDiscountPct: 0).
    const deepseekBatch = analyzeWorkloadLine(
      makeWorkload({
        provider: 'deepseek',
        modelId: 'deepseek-v4-pro',
        taskType: 'code_generation',
        qualityRequirement: 'must_stay_frontier',
        batchEligiblePct: 100,
      }),
    );
    expect(deepseekBatch.recommendedModelId).toBe('deepseek-v4-pro');
    expect(deepseekBatch.levers.batchSavings).toBe(0);

    // When staying on the cheapest eligible model (50% batch discount, 0% caching), 100% batch saves 50%
    const batchOnly = analyzeWorkloadLine(
      makeWorkload({
        provider: 'together',
        modelId: 'meta-llama/Llama-3.2-3B-Instruct-Turbo',
        taskType: 'classification',
        qualityRequirement: 'cheapest_that_works',
        repeatedPrefixPct: 0,
        batchEligiblePct: 100,
      }),
    );
    // 200M * $0.06 + 50M * $0.06 = $12 + $3 = $15 -> 100% batch => $7.50 saved
    expect(batchOnly.recommendedModelId).toBe('meta-llama/Llama-3.2-3B-Instruct-Turbo');
    expect(batchOnly.levers.downgradeSavings).toBe(0);
    expect(batchOnly.currentMonthlyCost).toBe(15);
    expect(batchOnly.levers.batchSavings).toBe(7.5);
    expect(batchOnly.optimizedMonthlyCost).toBe(7.5);
  });

  it('applies model routing on real-time frontier/mid traffic and skips routing on small models', () => {
    const frontierRouted = analyzeWorkloadLine(
      makeWorkload({
        provider: 'anthropic',
        modelId: 'claude-opus-5-5',
        taskType: 'code_generation',
        qualityRequirement: 'must_stay_frontier',
        repeatedPrefixPct: 0,
        batchEligiblePct: 0,
      }),
    );
    expect(frontierRouted.levers.routingSavings).toBeGreaterThan(0);
    expect(frontierRouted.routingSplitNote).toContain('35%');

    const alreadySmall = analyzeWorkloadLine(
      makeWorkload({
        provider: 'openai',
        modelId: 'gpt-5-nano',
        taskType: 'classification',
        qualityRequirement: 'cheapest_that_works',
      }),
    );
    expect(alreadySmall.levers.routingSavings).toBe(0);
    expect(alreadySmall.routingSplitNote).toBeNull();
  });

  it('proves optimization levers are applied sequentially and never double-counted', () => {
    // High-cost GPT-4o workload with BOTH 80% repeated prefix AND 100% batch eligible + downgrade
    const line = analyzeWorkloadLine(
      makeWorkload({
        modelId: 'gpt-4o',
        monthlyRequests: 200_000,
        avgInputTokens: 5000,
        avgOutputTokens: 1000,
        taskType: 'chat',
        qualityRequirement: 'must_stay_frontier',
        repeatedPrefixPct: 80,
        batchEligiblePct: 100,
      }),
    );

    const leverSum =
      line.levers.downgradeSavings +
      line.levers.cachingSavings +
      line.levers.batchSavings +
      line.levers.routingSavings;

    // 1. Exact reconciliation: sum of individual levers equals total pre-committed savings
    expect(Math.abs(leverSum - line.monthlySavings)).toBeLessThanOrEqual(0.02);

    // 2. Savings can never exceed current expenditure
    expect(line.optimizedMonthlyCost).toBeGreaterThanOrEqual(0);
    expect(line.monthlySavings).toBeLessThan(line.currentMonthlyCost);

    // 3. Caching savings MUST be computed on the recommended model (not GPT-4o's $1.25/1M rate),
    // so cachingSavings cannot exceed the post-downgrade baseline cost.
    const postDowngradeCost = line.currentMonthlyCost - line.levers.downgradeSavings;
    expect(line.levers.cachingSavings).toBeLessThan(postDowngradeCost);

    // 4. Since batchEligiblePct = 100%, real-time share is 0% -> routingSavings must be 0 (no double-count with batch)
    expect(line.levers.routingSavings).toBe(0);
  });

  it('surfaces Meterline CTA for >$1,000/mo savings and honest efficiency notice for <$50/mo', () => {
    const highSavings = analyzeWorkloads([
      makeWorkload({
        modelId: 'claude-opus-5-5',
        monthlyRequests: 300_000,
        avgInputTokens: 3000,
        avgOutputTokens: 800,
        taskType: 'classification',
        qualityRequirement: 'good_enough',
      }),
    ]);

    expect(highSavings.monthlySavings).toBeGreaterThan(1000);
    expect(highSavings.recommendationTier).toBe('high_savings_meterline');
    expect(highSavings.committedCapacityExtraSavings).toBeCloseTo(
      highSavings.optimizedMonthlySpend * 0.2,
      2,
    );

    const alreadyEfficient = analyzeWorkloads([
      makeWorkload({
        provider: 'together',
        modelId: 'meta-llama/Llama-3.2-3B-Instruct-Turbo',
        monthlyRequests: 50_000,
        avgInputTokens: 500,
        avgOutputTokens: 200,
        taskType: 'classification',
        qualityRequirement: 'cheapest_that_works',
      }),
    ]);

    expect(alreadyEfficient.monthlySavings).toBeLessThan(50);
    expect(alreadyEfficient.recommendationTier).toBe('already_efficient');
  });
});
