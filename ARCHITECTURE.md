# System Architecture (`ARCHITECTURE.md`)

## System Overview

```mermaid
flowchart LR
  User["Visitor Browser\n(React + Vite + Tailwind)"] -->|1. Plain English| IntakeAPI["POST /api/intake\nRate Limit + $5/day Guard"]
  IntakeAPI -->|JSON Mode| OpenAI["OpenAI gpt-4o-mini"]
  OpenAI -->|Raw JSON| ZodCheck["Zod .strict() Validator\n+ Alias Normalizer"]
  ZodCheck -->|Valid or Fallback| User
  User -->|2. Reviewed Workloads| AnalyzeAPI["POST /api/analyze"]
  AnalyzeAPI --> Engine["Deterministic Cost Engine\n(Downgrade -> Cache -> Batch -> Route -> 20% Meterline)"]
  Engine --> User
  User -->|3. Lead Email + Workloads| ReportAPI["POST /api/reports\nRate Limit + Server Recompute"]
  ReportAPI --> DB["Supabase Postgres\n(leads + reports)"]
  ReportAPI --> Email["Resend Email API"]
  Crawler["Social Crawler / Visitor\nGET /r/:slug"] --> MetaInject["Express Share Handler\n(Strips Email/Company)"]
  MetaInject --> OG["GET /api/og/:slug\n(@resvg/resvg-wasm PNG)"]
```

## Data Flow: Plain-English Input to Public Report
1. **Plain-English Intake:** The visitor describes their LLM usage on `/` or `/analyze` (max 1,500 chars). `POST /api/intake` checks IP rate limits and reserves `$0.002` in `DailySpendGuard` before calling `gpt-4o-mini` in JSON mode with a 12-second `AbortController` timeout.
2. **Schema Validation & Review:** `validateAndNormalizeIntakeJson` enforces a `.strict()` Zod schema (rejecting hallucinated cost keys or unknown models), maps informal model names (`"gpt-4"` → `gpt-4o`), flags inferred fields in `inferredFields`, and returns editable workload lines. On any error, timeout, missing key, or `$5/day` cap hit, the server returns `fallbackUsed: true` with starter manual rows.
3. **Deterministic Cost Calculation:** Edited workloads persist in `localStorage` and are posted to `POST /api/analyze`. `costEngine.ts` computes current spend from separate input/output prices in `@optimizer/shared` (`MODEL_CATALOG`), filters candidate models by `taskCapabilities[taskType]` vs. `qualityRequirement`, and applies levers in strict non-overlapping order: **Model Downgrade → Prompt Caching → Batch Processing → Model Routing → Meterline 20% Committed Capacity**.
4. **Lead Capture & Persistence:** On `/results`, submitting the optional lead form calls `POST /api/reports`. The server recomputes `AnalysisSummary` from `workloads` (never trusting client-calculated dollar totals), stores PII (`email`, `companyName`, `role`, `monthlySpendBand`) in `public.leads` and non-PII `workloads`/`analysis` in `public.reports`, and sends the `/r/:slug` link via Resend.
5. **Shareable Public URL & OG Cards:** `GET /r/:slug` fetches only non-PII columns from `reports`, injects dynamic `og:*` and `twitter:card` tags pointing to `GET /api/og/:slug`, and serves the React app. `GET /api/og/:slug` renders a `1200x630` PNG card via `@resvg/resvg-wasm` with bundled `dejavu-fonts-ttf`.

## Stack Justification
- **React 19 + Vite + TypeScript + Tailwind CSS v3:** Produces fast static bundles (code-split by route so Recharts only loads on `/results` and `/r/:slug`) without prebuilt dashboard bloat, helping achieve mobile Lighthouse Performance ≥ 85 and Accessibility ≥ 90.
- **Node.js + Express + Zod + `@optimizer/shared`:** Keeps all API keys (`OPENAI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`) strictly server-side while sharing one Zod schema and pricing catalog across frontend, backend, and tests.
- **Supabase (PostgreSQL) + Row Level Security:** Separates `leads` (PII) from `reports` (shareable metrics) with RLS enabled so client browsers can never query lead emails directly.
- **Vercel Deployment (`client/dist` + `api/index.ts`):** Single-origin hosting avoids CORS complexity and lets `/r/:slug` meta-tag injection and `/api/og/:slug` work seamlessly for crawlers.

## Bounding LLM Cost and Latency
- **Latency:** Uses `gpt-4o-mini` with `max_tokens: 1000`, `temperature: 0.1`, and a strict 12-second `AbortController` timeout.
- **Cost:** Input text is capped at 1,500 characters, IP-limited to 15 intake requests per 15 minutes (`express-rate-limit`), and metered by `DailySpendGuard` at a hard **$5.00/UTC-day** cap. Once exhausted, requests bypass OpenAI cleanly and fall back to the manual form.

## Scaling to 10,000 Reports / Day
At 10,000 reports/day (~7 requests/minute average, higher during Product Hunt spikes):
1. **Shared Redis Rate-Limiting & Spend Ledger:** Replace in-memory `express-rate-limit` and `DailySpendGuard` state with Upstash Redis (`INCRBYFLOAT` + TTL) so spend caps and IP limits remain exact across all serverless instances.
2. **Pre-rendered / CDN-Cached OG Images:** Cache generated PNGs on Cloudflare/Vercel Edge (`Cache-Control: s-maxage=86400`) or store rendered PNGs once in Supabase Storage/S3 on report creation instead of re-rendering per crawler hit.
3. **Async Email Queue:** Move Resend API calls to a background queue (e.g., Vercel Queues or Supabase Edge trigger) so `POST /api/reports` returns the `/r/:slug` URL in <100ms even if Resend experiences latency spikes.
4. **Input Hashing Cache for Intake:** Hash normalized plain-English descriptions in Redis so repeated example prompts or duplicate clicks return cached extractions at zero OpenAI token cost.
