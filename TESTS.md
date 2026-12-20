# Automated Tests (`TESTS.md`)

BurnGauge uses **Vitest** across **3 test files** containing **13 automated tests** (exceeding the minimum requirement of 8 tests: 5+ cost engine tests, 1+ non-double-counting proof, and 2+ LLM output validation tests).

## How to Run
```bash
npm test
```
To also run type-checking and ESLint (matching `.github/workflows/ci.yml`):
```bash
npm run typecheck && npm run lint && npm test
```

## Test Inventory

### 1. `tests/costEngine.test.ts` (7 tests)
Covers deterministic pricing math, quality-tier filtering, sequential lever ordering, and UI recommendation thresholds in `server/src/services/cost/costEngine.ts`:
1. **`calculates exact baseline monthly cost separately for input and output tokens`** — Verifies `GPT-4o` billing (`200M * $2.50 + 50M * $10.00 = $1,000.00`).
2. **`respects task suitability so unsuitable tiny models are never recommended for agentic tasks`** — Ensures tiny/unsuitable models (`gpt-5-nano`, `gemini-3.1-flash-lite`, `ministral-3-3b`, `deepseek-flash-offpeak`, `Llama-3.2-3B-Turbo`) are excluded from `agentic` recommendations and `topAlternatives`.
3. **`enforces provider minimum prefix token thresholds for prompt caching`** — Confirms OpenAI caching stays `$0` below `1,024` prefix tokens and activates above `1,024`.
4. **`applies batch processing only when batch discount exists and skips DeepSeek batch`** — Verifies `0%` batch discount on `deepseek-v4-pro` and exact `50%` batch reduction on `Llama-3.2-3B-Turbo`.
5. **`applies model routing on real-time frontier/mid traffic and skips routing on small models`** — Verifies the `35%` frontier routing split applies when staying frontier and `0%` applies on `small` models.
6. **`proves optimization levers are applied sequentially and never double-counted`** — Proves `downgradeSavings + cachingSavings + batchSavings + routingSavings === monthlySavings`, caching is calculated on the *post-downgrade* target model, and `100%` batch traffic yields `$0` real-time routing savings.
7. **`surfaces Meterline CTA for >$1,000/mo savings and honest efficiency notice for <$50/mo`** — Verifies `high_savings_meterline` (including flat `20%` Meterline discount) and `already_efficient` thresholds.

### 2. `tests/intakeValidation.test.ts` (4 tests)
Covers plain-English LLM intake validation, fallback behavior, and daily spend caps in `server/src/services/ai/`:
8. **`validates structured multi-workload JSON output and preserves inferredFields`** — Confirms multi-line extraction and automatic `"modelId"` `inferredFields` tagging on normalized aliases (`"gpt-4"` → `gpt-4o`).
9. **`rejects invalid JSON, out-of-range numbers, unknown models, and LLM-invented cost fields`** — Verifies `.strict()` Zod rejection of malformed JSON, unsupported model IDs, and LLM-injected `estimatedMonthlyCost` fields.
10. **`falls back cleanly to manual form when AI returns invalid data or throws`** — Confirms `fallbackUsed: true` returns a safe editable starter workload when OpenAI fails.
11. **`enforces the $5/day hard AI spend cap and triggers fallback once exhausted`** — Verifies `DailySpendGuard` blocks calls once daily spend reaches the cap and routes users cleanly to manual entry.

### 3. `tests/reportsAndOg.test.ts` (2 tests)
Covers lead privacy, dynamic OG image rendering, and social meta injection in `server/src/services/db/`, `server/src/services/og/`, and `server/src/routes/shareMetaRoutes.ts`:
12. **`strips email, companyName, role, and spendBand from public report lookups`** — Saves a full lead + report and verifies `getPublicReportBySlug` contains zero PII.
13. **`renders a valid 1200x630 PNG Open Graph card and injects Twitter/OG meta tags`** — Verifies `@resvg/resvg-wasm` produces a valid PNG (`0x89 0x50 0x4E 0x47` header) and `injectShareMetaIntoHtml` injects `og:image` and `twitter:card`.
