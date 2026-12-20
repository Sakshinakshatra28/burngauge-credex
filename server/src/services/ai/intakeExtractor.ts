import OpenAI from 'openai';
import { z } from 'zod';
import {
  MODEL_CATALOG,
  PlainEnglishIntakeResponse,
  PlainEnglishIntakeResponseSchema,
  ProviderIdSchema,
  QualityRequirementSchema,
  TaskTypeSchema,
  WorkloadLineInput,
  getModelById,
} from '@optimizer/shared';
import { dailySpendGuard, DailySpendGuard } from './dailySpendGuard.js';

const OPENAI_TIMEOUT_MS = 12_000;

export const SYSTEM_PROMPT = `You are a structured workload extraction assistant for BurnGauge, an LLM API cost analyzer.
Your ONLY job is to convert a user's plain-English description of their AI usage into structured JSON workload lines.

Rules:
1. NEVER calculate prices, dollar amounts, or savings. Output workload parameters only.
2. Output a JSON object with keys: "workloads" (array of 1 to 10 items) and "notes" (array of short strings).
3. Use ONLY these exact provider IDs: "openai", "anthropic", "google", "mistral", "deepseek", "together".
4. Use ONLY exact model IDs from the provided catalog. If the user writes a generic family (e.g. "GPT-4-class models", "Sonnet", "Gemini Flash"), pick the closest catalog model ID and include "modelId" in "inferredFields".
5. Use ONLY these taskType values: "chat", "classification", "summarisation", "code_generation", "rag_qa", "agentic".
6. Use ONLY these qualityRequirement values: "must_stay_frontier", "good_enough", "cheapest_that_works".
7. Whenever a value (requests, tokens, repeatedPrefixPct, batchEligiblePct, modelId, qualityRequirement) was NOT explicitly stated by the user and had to be estimated, add that exact field name to "inferredFields".
8. Reasonable token heuristics when omitted:
   - Short chat or classification input: 400-800 avgInputTokens, 100-300 avgOutputTokens.
   - "Long system prompt" or RAG context: 2,500-4,000 avgInputTokens and repeatedPrefixPct 50-75.
   - "Nightly", "offline", or "batch" jobs: batchEligiblePct 90-100.
   - Real-time user-facing chat: batchEligiblePct 0.

Catalog model IDs:
${MODEL_CATALOG.map((m) => `- ${m.provider}: "${m.id}" (${m.displayName}, ${m.sizeTier})`).join('\n')}

Required JSON shape:
{
  "workloads": [
    {
      "name": "string",
      "provider": "openai | anthropic | google | mistral | deepseek | together",
      "modelId": "exact catalog model id",
      "monthlyRequests": integer >= 1,
      "avgInputTokens": integer >= 1,
      "avgOutputTokens": integer >= 1,
      "taskType": "chat | classification | summarisation | code_generation | rag_qa | agentic",
      "qualityRequirement": "must_stay_frontier | good_enough | cheapest_that_works",
      "repeatedPrefixPct": number 0..100,
      "batchEligiblePct": number 0..100,
      "inferredFields": ["fieldName"]
    }
  ],
  "notes": ["short clarifying note"]
}`;

const MODEL_ALIASES: Record<string, string> = {
  'gpt-4': 'gpt-4o',
  'gpt4': 'gpt-4o',
  'gpt-4-turbo': 'gpt-4o',
  'gpt-4o-mini': 'gpt-5-mini',
  'gpt-4.1': 'gpt-5',
  'gpt-4.1-mini': 'gpt-5-mini',
  'gpt-4.1-nano': 'gpt-5-nano',
  'claude-opus': 'claude-opus-5-5',
  'opus': 'claude-opus-5-5',
  'claude-sonnet': 'claude-sonnet-5-5',
  'sonnet': 'claude-sonnet-5-5',
  'claude-haiku': 'claude-haiku-5-5',
  'haiku': 'claude-haiku-5-5',
  'gemini-pro': 'gemini-3.1-pro',
  'gemini-flash': 'gemini-3.8-flash',
  'gemini-flash-lite': 'gemini-3.1-flash-lite',
  'mistral-large': 'mistral-large-4',
  'mistral-small': 'mistral-small-4',
  'ministral': 'ministral-3-3b',
  'deepseek-chat': 'deepseek-flash',
  'deepseek-reasoner': 'deepseek-v4-pro',
  'llama-4-maverick': 'meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8',
  'llama-4-scout': 'meta-llama/Llama-4-Scout-17B-16E-Instruct',
  'llama-3.2-3b': 'meta-llama/Llama-3.2-3B-Instruct-Turbo',
};

const RawExtractedLineSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    provider: ProviderIdSchema,
    modelId: z.string().trim().min(1).max(120),
    monthlyRequests: z.number().int().min(1).max(1_000_000_000),
    avgInputTokens: z.number().int().min(1).max(2_000_000),
    avgOutputTokens: z.number().int().min(1).max(200_000),
    taskType: TaskTypeSchema,
    qualityRequirement: QualityRequirementSchema,
    repeatedPrefixPct: z.number().min(0).max(100),
    batchEligiblePct: z.number().min(0).max(100),
    inferredFields: z.array(z.string()).optional().default([]),
  })
  .strict();

const RawIntakePayloadSchema = z
  .object({
    workloads: z.array(RawExtractedLineSchema).min(1).max(10),
    notes: z.array(z.string().max(300)).optional().default([]),
  })
  .strict();

export function resolveCatalogModelId(
  rawModelId: string,
): { modelId: string; wasAliased: boolean } | null {
  const direct = getModelById(rawModelId);
  if (direct) {
    return { modelId: direct.id, wasAliased: false };
  }
  const normalizedKey = rawModelId.trim().toLowerCase();
  const aliased = MODEL_ALIASES[normalizedKey];
  if (aliased && getModelById(aliased)) {
    return { modelId: aliased, wasAliased: true };
  }
  return null;
}

export function validateAndNormalizeIntakeJson(rawJsonText: string): PlainEnglishIntakeResponse {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawJsonText);
  } catch {
    throw new Error('AI response was not valid JSON.');
  }

  const parsed = RawIntakePayloadSchema.safeParse(parsedJson);
  if (!parsed.success) {
    throw new Error(`AI JSON failed schema validation: ${parsed.error.issues[0]?.message ?? 'invalid shape'}`);
  }

  const workloads: WorkloadLineInput[] = parsed.data.workloads.map((line, index) => {
    const resolved = resolveCatalogModelId(line.modelId);
    if (!resolved) {
      throw new Error(`AI returned unsupported modelId "${line.modelId}".`);
    }

    const catalogModel = getModelById(resolved.modelId)!;
    const inferredSet = new Set(line.inferredFields);
    if (resolved.wasAliased || catalogModel.provider !== line.provider) {
      inferredSet.add('modelId');
    }

    return {
      id: `intake-${index + 1}`,
      name: line.name,
      provider: catalogModel.provider,
      modelId: catalogModel.id,
      monthlyRequests: line.monthlyRequests,
      avgInputTokens: line.avgInputTokens,
      avgOutputTokens: line.avgOutputTokens,
      taskType: line.taskType,
      qualityRequirement: line.qualityRequirement,
      repeatedPrefixPct: line.repeatedPrefixPct,
      batchEligiblePct: line.batchEligiblePct,
      inferredFields: Array.from(inferredSet),
    };
  });

  return PlainEnglishIntakeResponseSchema.parse({
    workloads,
    notes: parsed.data.notes,
    fallbackUsed: false,
  });
}

export function buildFallbackIntakeResponse(reason: string): PlainEnglishIntakeResponse {
  return {
    workloads: [
      {
        id: 'manual-1',
        name: 'Primary LLM Workload',
        provider: 'openai',
        modelId: 'gpt-4o',
        monthlyRequests: 50_000,
        avgInputTokens: 1500,
        avgOutputTokens: 400,
        taskType: 'chat',
        qualityRequirement: 'good_enough',
        repeatedPrefixPct: 0,
        batchEligiblePct: 0,
        inferredFields: [
          'provider',
          'modelId',
          'monthlyRequests',
          'avgInputTokens',
          'avgOutputTokens',
          'taskType',
          'qualityRequirement',
        ],
      },
    ],
    notes: [reason],
    fallbackUsed: true,
    fallbackReason: reason,
  };
}

export interface IntakeClientLike {
  chat: {
    completions: {
      create: (
        body: {
          model: string;
          temperature: number;
          max_tokens: number;
          response_format: { type: 'json_object' };
          messages: Array<{ role: 'system' | 'user'; content: string }>;
        },
        options?: { signal?: AbortSignal },
      ) => Promise<{
        choices: Array<{ message?: { content?: string | null } }>;
        usage?: { prompt_tokens?: number; completion_tokens?: number };
      }>;
    };
  };
}

export async function extractWorkloadsFromText(
  description: string,
  deps: {
    client?: IntakeClientLike | null;
    spendGuard?: DailySpendGuard;
    model?: string;
  } = {},
): Promise<PlainEnglishIntakeResponse> {
  const guard = deps.spendGuard ?? dailySpendGuard;
  const modelName = deps.model ?? process.env.OPENAI_MODEL ?? 'gpt-4o-mini';

  const apiKey = process.env.OPENAI_API_KEY;
  const client: IntakeClientLike | null =
    deps.client !== undefined
      ? deps.client
      : apiKey
        ? new OpenAI({ apiKey })
        : null;

  if (!client) {
    return buildFallbackIntakeResponse(
      'AI extraction is currently disabled (no API key configured). Switched to the manual workload editor.',
    );
  }

  if (!guard.tryReserve()) {
    return buildFallbackIntakeResponse(
      'Daily AI extraction cap ($5/day) reached. Switched to the manual workload editor—all cost calculations still work normally.',
    );
  }

  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => controller.abort(), OPENAI_TIMEOUT_MS);

  try {
    const completion = await client.chat.completions.create(
      {
        model: modelName,
        temperature: 0.1,
        max_tokens: 1000,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: description },
        ],
      },
      { signal: controller.signal },
    );

    guard.settle(
      completion.usage?.prompt_tokens ?? 1200,
      completion.usage?.completion_tokens ?? 350,
    );

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      return buildFallbackIntakeResponse(
        'AI extraction returned an empty response. Switched to the manual workload editor.',
      );
    }

    return validateAndNormalizeIntakeJson(content);
  } catch (err) {
    guard.release();
    const isAbort = err instanceof Error && err.name === 'AbortError';
    const message = isAbort
      ? 'AI extraction timed out after 12 seconds. Switched to the manual workload editor.'
      : 'AI extraction failed or returned invalid data. Switched to the manual workload editor.';
    return buildFallbackIntakeResponse(message);
  } finally {
    clearTimeout(timeoutHandle);
  }
}
