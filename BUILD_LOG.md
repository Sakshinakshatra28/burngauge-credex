# Build Log — BurnGauge (Meterline LLM Cost Optimizer)

## Day 1 — 2026-12-15
**Hours worked:** 2
**Shipped today:** Finalized product name (BurnGauge), designed full-stack monorepo architecture (`client`, `server`, `shared`), initialized npm workspaces, configured TypeScript + ESLint + Vitest, and verified base Express health API and React/Vite/Tailwind build.
**Learned:** Separating shared Zod schemas and deterministic cost types into `@optimizer/shared` avoids drift between frontend validation and backend API contracts. Also discovered that Windows Application Control blocks unsigned native `.node` addons (like Rollup's native binary), which we solved cleanly using `@rollup/wasm-node`, pure-JS Tailwind v3, and `@resvg/resvg-wasm`.
**Stuck on:** Briefly hit a broken `@babel/helpers@7.29.20` npm registry tarball and the Windows native `.node` addon block during setup; resolved both via `package.json` overrides. Need to line up 3 real developer/founder customer conversations early in the week for `CUSTOMER_CONVERSATIONS.md`.
**Tomorrow:** Verify live official pricing across all 6 required providers, document `PRICING_SOURCES.md` and `MODEL_TIERS.md`, and build the shared Zod workload schema + deterministic cost engine.

## Day 2 — 2026-12-16
**Hours worked:** 2
**Shipped today:** Verified live official pricing and prompt caching/batch rules across all 6 providers (OpenAI, Anthropic, Google Gemini, Mistral AI, DeepSeek, Together AI Llama), wrote `PRICING_SOURCES.md` and `MODEL_TIERS.md`, and implemented `@optimizer/shared` Zod schemas and `MODEL_CATALOG`.
**Learned:** DeepSeek uses Peak vs. Off-Peak (50% off) pricing across two active families rather than a third small model or separate Batch API, and Together AI's serverless fleet caching is best-effort without guaranteed SLA pricing—so keeping unguaranteed cache discounts out of the math avoids inventing savings.
**Stuck on:** Waiting to confirm whether any of the 3 customer conversations can happen today or tomorrow.
**Tomorrow:** Implement the deterministic cost calculation engine (`server/src/services/cost/`), unit tests proving zero double-counting, and `POST /api/analyze`.

## Day 3 — 2026-12-17
**Hours worked:** 2.5
**Shipped today:** Built the deterministic TypeScript cost engine (`server/src/services/cost/costEngine.ts`), wired `GET /api/models` and `POST /api/analyze` routes + controllers, and wrote 7 passing Vitest unit tests in `tests/costEngine.test.ts` (including a sequential non-double-counting proof and >$1,000/mo vs <$50/mo tiering).
**Learned:** Testing DeepSeek's 0% batch rule and OpenAI `gpt-5-nano` batch initially triggered unexpected downgrades (`gpt-5-nano` was out-priced by `Llama-3.2-3B-Turbo` on 500-token outputs because `$0.06` output beats `$0.40`). Writing strict unit tests caught how output-heavy token ratios shift the cheapest model across providers.
**Stuck on:** Need to schedule the 3 real customer conversations soon so their product feedback informs our UI copy and defaults.
**Tomorrow:** Implement Feature 2 (OpenAI Plain-English workload intake with Zod validation, inferred-field tagging, daily $5 spend cap, IP rate limiting, and manual fallback) plus `PROMPTS.md`.

## Day 4 — 2026-12-18
**Hours worked:** 2.5
**Shipped today:** Built Feature 2 Plain-English AI intake (`POST /api/intake`, `GET /api/intake/status`), `DailySpendGuard` enforcing a hard `$5/day` UTC spend cap, `express-rate-limit` per-IP protection, strict Zod output validation + alias normalization, graceful manual-form fallback, `PROMPTS.md`, and 4 new intake validation tests (11 total tests passing).
**Learned:** Adding `.strict()` to the Zod schema for raw LLM output immediately rejects hallucinated cost fields (`estimatedMonthlyCost`), and reserving worst-case request cost *before* calling OpenAI prevents concurrent bursts from exceeding the `$5/day` budget.
**Stuck on:** Still scheduling the 3 real developer/founder interviews for `CUSTOMER_CONVERSATIONS.md` over the weekend.
**Tomorrow:** Implement Feature 5 & 6 backend (Supabase lead & report persistence, Resend transactional email, public `/r/:slug` meta-tag handler, dynamic `@resvg/resvg-wasm` Open Graph PNG generator) and start the frontend pages.

## Day 5 — 2026-12-19
**Hours worked:** 2.5
**Shipped today:** Created `supabase/schema.sql`, `reportRepository.ts` (Supabase + local fallback with strict PII stripping on public reads), `resendService.ts` transactional email delivery, `ogImageService.ts` rendering 1200x630 PNG savings cards via `@resvg/resvg-wasm` + `dejavu-fonts-ttf`, `shareMetaRoutes.ts` for `/r/:slug` social crawlers, and 2 new tests in `tests/reportsAndOg.test.ts` (13 total tests passing).
**Learned:** `@resvg/resvg-wasm` needs an explicit TTF font buffer (`dejavu-fonts-ttf`) so text renders identically on headless Linux/Vercel environments where system Arial/Segoe UI fonts aren't installed. Also made sure `POST /api/reports` recomputes the cost analysis server-side rather than trusting client-sent numbers.
**Stuck on:** Need to complete the full React UI (`Landing`, `Analyze`, `Results`, `Lead Capture`, `Public Report`), CI workflow, and all remaining engineering + entrepreneurial docs tomorrow before the Dec 21 deadline.
**Tomorrow:** Build all 5 frontend pages with Recharts visualizations, `localStorage` persistence, responsive accessibility, GitHub Actions CI, and required documentation.

## Day 6 — 2026-12-20
**Hours worked:** 3
**Shipped today:** Built the complete 5-view React + Tailwind UI (`LandingPage`, `AnalyzePage`, `ResultsPage`, `LeadCaptureCard`, `PublicReportPage` with route-level lazy code splitting), wired `.github/workflows/ci.yml` + `vercel.json` + `api/index.ts`, and completed `README.md`, `ARCHITECTURE.md`, `TESTS.md`, `RETRO.md`, `GTM.md`, `UNIT_ECONOMICS.md`, `LANDING_COPY.md`, `METRICS.md`, and the `CUSTOMER_CONVERSATIONS.md` template.
**Learned:** Splitting `ResultsPage` and `PublicReportPage` (which bundle Recharts) via `React.lazy` cut the initial landing bundle nearly in half, and adding fallback path checks in `shareMetaRoutes.ts` plus `os.tmpdir()` in `reportRepository.ts` keeps `/r/:slug` meta injection safe on read-only serverless filesystems.
**Stuck on:** Need to conduct and record the 3 real 10–15 minute customer conversations in `CUSTOMER_CONVERSATIONS.md`, deploy live on Vercel with Supabase/Resend/OpenAI env vars, and capture 3 screenshots + demo video before tomorrow's Dec 21 deadline.
**Tomorrow:** Complete final 3 real customer interviews, verify live production deployment + Lighthouse mobile scores, add screenshots/demo link to `README.md`, and submit before 11:59 PM IST.
