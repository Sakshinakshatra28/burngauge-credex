# Pricing Sources

All prices below are per **1,000,000 (1M) tokens** in USD, verified against official provider pricing documentation on **2026-12-16**.

## OpenAI
- `gpt-4o`: input $2.50 / output $10.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-16
  - Prompt caching: read $1.25 per 1M tokens (50% off standard input, min 1,024 tokens, automatic) — https://openai.com/api/pricing/ — checked 2026-12-16
  - Batch API: 50% off input and output ($1.25 / $5.00 per 1M tokens, 24h turnaround) — https://openai.com/api/pricing/ — checked 2026-12-16
- `gpt-5`: input $1.25 / output $10.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-16
  - Prompt caching: read $0.125 per 1M tokens (90% off standard input, min 1,024 tokens, automatic) — https://openai.com/api/pricing/ — checked 2026-12-16
  - Batch API: 50% off input and output — https://openai.com/api/pricing/ — checked 2026-12-16
- `gpt-5-mini`: input $0.25 / output $2.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-16
  - Prompt caching: read $0.025 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-16
  - Batch API: 50% off input and output — https://openai.com/api/pricing/ — checked 2026-12-16
- `gpt-5-nano`: input $0.05 / output $0.40 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-16
  - Prompt caching: read $0.005 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-16
  - Batch API: 50% off input and output — https://openai.com/api/pricing/ — checked 2026-12-16

## Anthropic
- `claude-opus-5-5`: input $4.00 / output $20.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-16
  - Prompt caching: write $5.00 / read $0.20 per 1M tokens (5-minute TTL, min 1,024 tokens) — https://www.anthropic.com/pricing — checked 2026-12-16
  - Batch API: 50% off input and output — https://www.anthropic.com/pricing — checked 2026-12-16
- `claude-sonnet-5-5`: input $2.00 / output $10.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-16
  - Prompt caching: write $2.50 / read $0.10 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-16
  - Batch API: 50% off input and output — https://www.anthropic.com/pricing — checked 2026-12-16
- `claude-haiku-5-5` (prompts <= 100k tokens): input $0.10 / output $0.50 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-16
  - Prompt caching: write $0.125 / read $0.01 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-16
  - Batch API: 50% off input and output — https://www.anthropic.com/pricing — checked 2026-12-16

## Google Gemini
- `gemini-3.1-pro` (prompts <= 200k tokens): input $2.00 / output $12.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
  - Context caching: read $0.20 per 1M tokens (90% off, min 2,048 tokens) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
  - Batch API: 50% off input and output — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- `gemini-3.8-flash`: input $0.75 / output $3.75 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
  - Context caching: read $0.075 per 1M tokens (90% off, min 2,048 tokens) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
  - Batch API: 50% off input and output — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- `gemini-3.1-flash-lite`: input $0.25 / output $1.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
  - Context caching: read $0.025 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
  - Batch API: 50% off input and output — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16

## Mistral AI
- `mistral-large-4`: input $0.70 / output $2.10 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-16
  - Prompt caching: read $0.07 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-16
  - Batch API: 50% off standard rates — https://mistral.ai/pricing — checked 2026-12-16
- `mistral-small-4`: input $0.15 / output $0.60 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-16
  - Prompt caching: not listed on standard tier; engine applies 0% cache discount — https://mistral.ai/pricing — checked 2026-12-16
  - Batch API: 50% off standard rates — https://mistral.ai/pricing — checked 2026-12-16
- `ministral-3-3b`: input $0.10 / output $0.10 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-16
  - Prompt caching: not listed on standard tier; engine applies 0% cache discount — https://mistral.ai/pricing — checked 2026-12-16
  - Batch API: 50% off standard rates — https://mistral.ai/pricing — checked 2026-12-16

## DeepSeek
*Note: DeepSeek consolidated its official API into two active model families (`deepseek-v4-pro` and `deepseek-flash`) with Peak (01:00–04:00 & 06:00–10:00 UTC Mon–Fri) and Off-Peak (50% discount) scheduling rather than a separate Batch API.*
- `deepseek-v4-pro` (Peak): input $1.32 / output $3.96 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
  - Prompt caching (automatic disk cache): hit $0.044 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
- `deepseek-flash` (Peak): input $0.30 / output $1.20 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
  - Prompt caching (automatic disk cache): hit $0.006 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
- `deepseek-flash` (Off-Peak): input $0.15 / output $0.60 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
  - Prompt caching (automatic disk cache): hit $0.003 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16

## Together AI (Hosted Open-Weight Llama)
- `meta-llama/Llama-4-Maverick-17B-128E-Instruct-FP8`: input $0.27 / output $0.85 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-16
  - Batch API: 50% off serverless rates — https://www.together.ai/pricing — checked 2026-12-16
- `meta-llama/Llama-4-Scout-17B-16E-Instruct`: input $0.18 / output $0.59 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-16
  - Batch API: 50% off serverless rates — https://www.together.ai/pricing — checked 2026-12-16
- `meta-llama/Llama-3.2-3B-Instruct-Turbo`: input $0.06 / output $0.06 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-16
  - Batch API: 50% off serverless rates — https://www.together.ai/pricing — checked 2026-12-16

## Meterline Committed Capacity (Assumed Benchmark)
- Flat **20% discount** off remaining post-optimization list spend per the Meterline assignment specification.
