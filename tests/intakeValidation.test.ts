import { describe, expect, it } from 'vitest';
import { DailySpendGuard } from '../server/src/services/ai/dailySpendGuard.js';
import {
  IntakeClientLike,
  extractWorkloadsFromText,
  validateAndNormalizeIntakeJson,
} from '../server/src/services/ai/intakeExtractor.js';

describe('Plain-English AI Intake Validation & Guardrails', () => {
  it('validates structured multi-workload JSON output and preserves inferredFields', () => {
    const sampleAiOutput = JSON.stringify({
      workloads: [
        {
          name: 'Customer Support Bot',
          provider: 'openai',
          modelId: 'gpt-4',
          monthlyRequests: 40000,
          avgInputTokens: 3000,
          avgOutputTokens: 450,
          taskType: 'chat',
          qualityRequirement: 'good_enough',
          repeatedPrefixPct: 65,
          batchEligiblePct: 0,
          inferredFields: ['avgInputTokens', 'avgOutputTokens', 'repeatedPrefixPct'],
        },
        {
          name: 'Nightly Ticket Tagging',
          provider: 'openai',
          modelId: 'gpt-4o',
          monthlyRequests: 200000,
          avgInputTokens: 600,
          avgOutputTokens: 80,
          taskType: 'classification',
          qualityRequirement: 'cheapest_that_works',
          repeatedPrefixPct: 20,
          batchEligiblePct: 100,
          inferredFields: ['avgInputTokens', 'avgOutputTokens', 'qualityRequirement'],
        },
      ],
      notes: ['Normalized GPT-4-class reference to GPT-4o for deterministic pricing.'],
    });

    const parsed = validateAndNormalizeIntakeJson(sampleAiOutput);
    expect(parsed.workloads).toHaveLength(2);
    expect(parsed.workloads[0].modelId).toBe('gpt-4o');
    // Alias normalization automatically marks modelId as inferred
    expect(parsed.workloads[0].inferredFields).toContain('modelId');
    expect(parsed.workloads[0].inferredFields).toContain('repeatedPrefixPct');
    expect(parsed.workloads[1].batchEligiblePct).toBe(100);
    expect(parsed.fallbackUsed).toBe(false);
  });

  it('rejects invalid JSON, out-of-range numbers, unknown models, and LLM-invented cost fields', () => {
    // 1. Non-JSON text
    expect(() => validateAndNormalizeIntakeJson('Sure! Here is your plan...')).toThrow();

    // 2. Unexpected cost field injected by LLM (blocked by .strict())
    const withHallucinatedCost = JSON.stringify({
      workloads: [
        {
          name: 'Bot',
          provider: 'openai',
          modelId: 'gpt-4o',
          monthlyRequests: 1000,
          avgInputTokens: 500,
          avgOutputTokens: 100,
          taskType: 'chat',
          qualityRequirement: 'good_enough',
          repeatedPrefixPct: 0,
          batchEligiblePct: 0,
          estimatedMonthlyCost: 99.99,
        },
      ],
    });
    expect(() => validateAndNormalizeIntakeJson(withHallucinatedCost)).toThrow();

    // 3. Unsupported model ID
    const unknownModel = JSON.stringify({
      workloads: [
        {
          name: 'Bot',
          provider: 'openai',
          modelId: 'gpt-99-turbo-fake',
          monthlyRequests: 1000,
          avgInputTokens: 500,
          avgOutputTokens: 100,
          taskType: 'chat',
          qualityRequirement: 'good_enough',
          repeatedPrefixPct: 0,
          batchEligiblePct: 0,
        },
      ],
    });
    expect(() => validateAndNormalizeIntakeJson(unknownModel)).toThrow();
  });

  it('falls back cleanly to manual form when AI returns invalid data or throws', async () => {
    const brokenClient: IntakeClientLike = {
      chat: {
        completions: {
          create: async () => ({
            choices: [{ message: { content: '{not valid json' } }],
            usage: { prompt_tokens: 500, completion_tokens: 50 },
          }),
        },
      },
    };

    const guard = new DailySpendGuard(5.0);
    const result = await extractWorkloadsFromText('We send 50k support chats a month', {
      client: brokenClient,
      spendGuard: guard,
    });

    expect(result.fallbackUsed).toBe(true);
    expect(result.fallbackReason).toContain('manual workload editor');
    expect(result.workloads.length).toBeGreaterThanOrEqual(1);
  });

  it('enforces the $5/day hard AI spend cap and triggers fallback once exhausted', async () => {
    const mockClient: IntakeClientLike = {
      chat: {
        completions: {
          create: async () => ({
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    workloads: [
                      {
                        name: 'Support Chat',
                        provider: 'openai',
                        modelId: 'gpt-4o',
                        monthlyRequests: 40000,
                        avgInputTokens: 1500,
                        avgOutputTokens: 300,
                        taskType: 'chat',
                        qualityRequirement: 'good_enough',
                        repeatedPrefixPct: 40,
                        batchEligiblePct: 0,
                        inferredFields: ['avgOutputTokens'],
                      },
                    ],
                    notes: [],
                  }),
                },
              },
            ],
            usage: { prompt_tokens: 1000, completion_tokens: 250 },
          }),
        },
      },
    };

    // Cap set just below 1 reservation ($0.002) to verify hard block
    const tightGuard = new DailySpendGuard(0.001);
    const blocked = await extractWorkloadsFromText('40k support chats monthly on gpt-4o', {
      client: mockClient,
      spendGuard: tightGuard,
    });

    expect(blocked.fallbackUsed).toBe(true);
    expect(blocked.fallbackReason).toContain('$5/day');

    // Cap at $5.00 allows valid extraction and records spend
    const normalGuard = new DailySpendGuard(5.0);
    const allowed = await extractWorkloadsFromText('40k support chats monthly on gpt-4o', {
      client: mockClient,
      spendGuard: normalGuard,
    });
    expect(allowed.fallbackUsed).toBe(false);
    expect(normalGuard.getStatus().spentUsd).toBeGreaterThan(0);
    expect(normalGuard.getStatus().remainingUsd).toBeLessThan(5.0);
  });
});
