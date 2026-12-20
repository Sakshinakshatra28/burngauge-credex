# Model Quality Tiers & Benchmark Sources

BurnGauge maps every model in `MODEL_CATALOG` to a capability level per task type:
- **`frontier`**: Meets "Must stay frontier", "Good enough is fine", and "Cheapest that works".
- **`good_enough`**: Meets "Good enough is fine" and "Cheapest that works".
- **`basic`**: Meets only "Cheapest that works".
- **`unsuitable`**: Excluded from automated recommendations for that task type.

## Benchmark & Evaluation Sources
1. **LMSYS Chatbot Arena (LMArena)** — Crowdsourced blind human-preference Elo across conversational chat and coding: https://lmarena.ai/
2. **Artificial Analysis Intelligence Index** — Aggregated coding, reasoning, math, and latency evaluations: https://artificialanalysis.ai/
3. **SWE-bench Verified / Terminal-Bench** — Multi-step software engineering and agentic tool execution: https://www.swebench.com/ and https://www.tbench.ai/
4. **LiveBench** — Contamination-resistant reasoning, coding, and instruction-following benchmarks: https://livebench.ai/
5. **Provider Model Documentation**:
   - OpenAI Models: https://platform.openai.com/docs/models
   - Anthropic Claude Models: https://docs.anthropic.com/en/docs/about-claude/models
   - Google Gemini Models: https://ai.google.dev/gemini-api/docs/models
   - Mistral Models: https://docs.mistral.ai/getting-started/models/models_overview/
   - DeepSeek Models: https://api-docs.deepseek.com/
   - Meta Llama 4 / Together Models: https://docs.together.ai/docs/serverless-models

---

## Tier Matrix by Task Type

### 1. Chat & Customer Support (`chat`)
- **Frontier:** `gpt-4o`, `gpt-5`, `gpt-5-mini`, `claude-opus-5-5`, `claude-sonnet-5-5`, `gemini-3.1-pro`, `gemini-3.8-flash`, `mistral-large-4`, `deepseek-v4-pro`
- **Good Enough:** `gpt-5-nano`, `claude-haiku-5-5`, `gemini-3.1-flash-lite`, `mistral-small-4`, `deepseek-flash`, `deepseek-flash-offpeak`, `Llama-4-Maverick`, `Llama-4-Scout`
- **Basic:** `ministral-3-3b`, `Llama-3.2-3B-Turbo`

### 2. Classification & Extraction (`classification`)
*Note: Structured classification and schema extraction saturate quickly across mid-size and modern nano/mini models when given clear schemas.*
- **Frontier:** `gpt-4o`, `gpt-5`, `gpt-5-mini`, `gpt-5-nano`, `claude-opus-5-5`, `claude-sonnet-5-5`, `claude-haiku-5-5`, `gemini-3.1-pro`, `gemini-3.8-flash`, `gemini-3.1-flash-lite`, `mistral-large-4`, `mistral-small-4`, `deepseek-v4-pro`, `deepseek-flash`, `deepseek-flash-offpeak`, `Llama-4-Maverick`, `Llama-4-Scout`
- **Good Enough:** `ministral-3-3b`, `Llama-3.2-3B-Turbo`

### 3. Summarisation (`summarisation`)
- **Frontier:** `gpt-4o`, `gpt-5`, `gpt-5-mini`, `claude-opus-5-5`, `claude-sonnet-5-5`, `gemini-3.1-pro`, `gemini-3.8-flash`, `mistral-large-4`, `deepseek-v4-pro`, `Llama-4-Maverick`
- **Good Enough:** `gpt-5-nano`, `claude-haiku-5-5`, `gemini-3.1-flash-lite`, `mistral-small-4`, `deepseek-flash`, `deepseek-flash-offpeak`, `Llama-4-Scout`
- **Basic:** `ministral-3-3b`, `Llama-3.2-3B-Turbo`

### 4. Code Generation (`code_generation`)
- **Frontier:** `gpt-4o`, `gpt-5`, `claude-opus-5-5`, `claude-sonnet-5-5`, `gemini-3.1-pro`, `deepseek-v4-pro`
- **Good Enough:** `gpt-5-mini`, `gemini-3.8-flash`, `mistral-large-4`, `deepseek-flash`, `Llama-4-Maverick`
- **Basic:** `gpt-5-nano`, `claude-haiku-5-5`, `gemini-3.1-flash-lite`, `mistral-small-4`, `deepseek-flash-offpeak`, `Llama-4-Scout`
- **Unsuitable:** `ministral-3-3b`, `Llama-3.2-3B-Turbo`

### 5. RAG & Q&A (`rag_qa`)
- **Frontier:** `gpt-4o`, `gpt-5`, `gpt-5-mini`, `claude-opus-5-5`, `claude-sonnet-5-5`, `gemini-3.1-pro`, `gemini-3.8-flash`, `mistral-large-4`, `deepseek-v4-pro`, `Llama-4-Maverick`
- **Good Enough:** `gpt-5-nano`, `claude-haiku-5-5`, `gemini-3.1-flash-lite`, `mistral-small-4`, `deepseek-flash`, `deepseek-flash-offpeak`, `Llama-4-Scout`
- **Basic:** `ministral-3-3b`, `Llama-3.2-3B-Turbo`

### 6. Agentic / Multi-step (`agentic`)
*Note: Multi-step tool use compounds small error rates across turns; compact 3B/nano models are marked unsuitable so the optimizer never recommends brittle agent regressions.*
- **Frontier:** `gpt-4o`, `gpt-5`, `claude-opus-5-5`, `gemini-3.1-pro`
- **Good Enough:** `gpt-5-mini`, `claude-sonnet-5-5`, `gemini-3.8-flash`, `mistral-large-4`, `deepseek-v4-pro`, `Llama-4-Maverick`
- **Basic:** `claude-haiku-5-5`, `mistral-small-4`, `deepseek-flash`, `Llama-4-Scout`
- **Unsuitable:** `gpt-5-nano`, `gemini-3.1-flash-lite`, `ministral-3-3b`, `deepseek-flash-offpeak`, `Llama-3.2-3B-Turbo`

---

## Judgment Calls & Assumptions
1. **DeepSeek Off-Peak Modeled as a Small Tier:** DeepSeek consolidated its API into `deepseek-v4-pro` and `deepseek-flash` with a 50% off-peak window instead of launching a separate third smaller model. We model `deepseek-flash-offpeak` as DeepSeek's lowest-cost tier and mark it `unsuitable` for real-time `agentic` SLAs because peak-hour traffic would revert to standard pricing.
2. **Classification vs. Agentic Divergence:** On `classification`, `gpt-5-nano`, `claude-haiku-5-5`, and `gemini-3.1-flash-lite` perform at frontier parity for schema-constrained tagging (saving 90%+ vs. `gpt-4o`), whereas on `agentic` multi-step tasks we deliberately keep them out of `frontier`/`good_enough` to avoid tool-calling drift.
3. **Together AI Best-Effort Cache:** Because Together AI's serverless fleet caching is best-effort without a guaranteed SLA across all Llama checkpoints, `cacheReadPer1M` is conservatively left `null` so the engine never invents unguaranteed caching savings.
