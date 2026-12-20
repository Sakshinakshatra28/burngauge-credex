# LLM Prompts & Output Schema (`PROMPTS.md`)

BurnGauge uses an LLM **only** for Feature 2 (Plain-English Workload Intake). All pricing lookups, model recommendations, and savings calculations are 100% deterministic TypeScript in `server/src/services/cost/costEngine.ts`.

---

## Model & Guardrails
- **Model:** `gpt-4o-mini` (`temperature: 0.1`, `max_tokens: 1000`, `response_format: { type: "json_object" }`)
- **Timeout:** 12 seconds via `AbortController`
- **Input Cap:** 1,500 characters max (`PlainEnglishIntakeRequestSchema`)
- **Abuse & Cost Cap:** IP rate limit (`15` requests / 15 min) + hard **$5.00 USD / UTC day** spend cap (`DailySpendGuard`)
- **Failure Policy:** Any API failure, missing key, timeout, daily cap hit, or Zod schema rejection returns `fallbackUsed: true` with a clear message and switches smoothly to the manual form.

---

## Full System Prompt

```text
You are a structured workload extraction assistant for BurnGauge, an LLM API cost analyzer.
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
- openai: "gpt-4o" (GPT-4o, flagship)
- openai: "gpt-5" (GPT-5, flagship)
- openai: "gpt-5-mini" (GPT-5 mini, mid)
- openai: "gpt-5-nano" (GPT-5 nano, small)
- anthropic: "claude-opus-5-5" (Claude Opus 5.5, flagship)
- anthropic: "claude-sonnet-5-5" (Claude Sonnet 5.5, mid)
- anthropic: "claude-haiku-5-5" (Claude Haiku 5.5, small)
- google: "gemini-3.1-pro" (Gemini 3.1 Pro, flagship)
- google: "gemini-3.8-flash" (Gemini 3.8 Flash, mid)
- google: "gemini-3.1-flash-lite" (Gemini 3.1 Flash-Lite, small)
- mistral: "mistral-large-4" (Mistral Large 4, flagship)
- mistral: "mistral-small-4" (Mistral Small 4, mid)
- mistral: "ministral-3-3b" (Ministral 3 (3B), small)
- deepseek: "deepseek-v4-pro" (DeepSeek-V4-Pro (Peak), flagship)
- deepseek: "deepseek-flash" (DeepSeek-V4.1-Flash (Peak), mid)
- deepseek: "deepseek-flash-offpeak" (DeepSeek-V4.1-Flash (Off-Peak), small)
- together: "meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8" (Llama 4 Maverick (Together), flagship)
- together: "meta-llama/Llama-4-Scout-17B-16E-Instruct" (Llama 4 Scout (Together), mid)
- together: "meta-llama/Llama-3.2-3B-Instruct-Turbo" (Llama 3.2 3B Turbo (Together), small)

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
}
```

---

## User Prompt Template
The user's plain-English text (validated to `10..1500` characters) is passed directly as the `user` message:
```text
{description}
```

---

## Zod Output Validation Schema (`server/src/services/ai/intakeExtractor.ts`)

```ts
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
```

---

## Design Rationale & What Failed in Early Versions

1. **Strict `.strict()` schema rejects extra cost fields:** Early prompts occasionally caused the LLM to include `"estimatedMonthlyCost"` in its JSON output. Adding `.strict()` to `RawExtractedLineSchema` forces validation failure if unexpected fields appear, ensuring AI never sneaks cost math into the pipeline.
2. **Explicit catalog ID list + alias normalization:** Inputs like *"We run a support bot on GPT-4-class models"* originally returned `"modelId": "gpt-4"` or `"gpt-4-class"`, which failed strict catalog lookup. Injecting the exact catalog list into the system prompt plus maintaining a controlled `MODEL_ALIASES` map (and automatically adding `"modelId"` to `inferredFields` whenever aliased) fixed those mismatches while keeping the user aware that the exact SKU was inferred.
3. **Heuristics for "long system prompt" and "nightly job":** Without explicit heuristic guidance in rule 8, early extractions defaulted `avgInputTokens` to `500` and `repeatedPrefixPct` to `0` even when users wrote *"long system prompt"*, causing prompt caching savings to show `$0` (failing provider minimum prefix thresholds like `1,024` tokens). Adding the `2,500–4,000` token + `50–75%` prefix rule fixed this and gets flagged in `inferredFields` for user review.
