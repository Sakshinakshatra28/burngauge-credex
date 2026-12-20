# BurnGauge (Meterline LLM Cost Optimizer)

BurnGauge is a free, login-free SaaS web application built for **Meterline** that analyzes a team's LLM API workloads across six major providers and computes deterministic monthly and annual savings. Engineering leads and founders can describe their stack in plain English (or edit structured workloads directly), inspect non-double-counted model downgrades, prompt caching, batch processing, and routing savings, and share a PII-stripped public report URL with dynamic Open Graph cards.

**Live Deployment:** *(Deploy on Vercel using `vercel.json` and paste your production URL here before submitting)*  
**Demo Video:** *(Add your 2-minute Loom/screen recording link here before submitting)*

## Screenshots
<img width="959" height="566" alt="image" src="https://github.com/user-attachments/assets/2e58ffc9-3285-4f62-a611-fd98914d5bf6" /> 
<img width="959" height="566" alt="image" src="https://github.com/user-attachments/assets/e5fafa96-ed8c-4c9e-9c2e-2908cd17e58f" />
<img width="959" height="569" alt="image" src="https://github.com/user-attachments/assets/1b97642f-d5d1-4569-ac3e-78da52867034" />
<img width="959" height="567" alt="image" src="https://github.com/user-attachments/assets/f440522c-6a19-49d8-95c1-e8f8ed6ca061" />
<img width="959" height="569" alt="image" src="https://github.com/user-attachments/assets/76653bb5-b449-4bcc-9d1b-a8f4fcf9f8b5" />


1. Landing & Plain-English Intake (`/`)
2. Workload Editor & Inferred Field Review (`/analyze`)
3. Results Dashboard, Lever Breakdown & Lead Capture (`/results`)

## Quick Start

### Prerequisites
- Node.js 20+ (tested on Node 24)
- Optional for live AI intake, persistence, and email: OpenAI API key, Supabase project (`supabase/schema.sql`), and Resend API key. *(The app runs end-to-end locally even without these keys via automatic manual intake fallback and local report storage.)*

### 1. Install & Configure
```bash
npm install
cp .env.example .env
```
Fill in `.env` (keep all secrets server-side; never expose them in `client/`):
- `PORT=4000`
- `APP_BASE_URL=http://localhost:5173` (set to your live origin in production)
- `OPENAI_API_KEY` and `DAILY_LLM_SPEND_CAP_USD=5.00`
- `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (run `supabase/schema.sql` in Supabase SQL Editor)
- `RESEND_API_KEY` and `EMAIL_FROM`

### 2. Run Locally
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:4000`

### 3. Verify & Deploy
```bash
npm run typecheck
npm run lint
npm test
npm run build
```
Deploy directly to **Vercel**: connect this GitHub repo (`vercel.json` builds `client/dist` and routes `/api/*` and `/r/:slug` to `api/index.ts`), and add your environment variables in Vercel Project Settings.

## Decisions (5 Key Trade-offs)

1. **Express + Vite Monorepo (`@optimizer/shared`) over Next.js:** Keeping a dedicated React/Vite SPA plus an Express REST API forced an unmistakable network boundary between browser code and secret keys (`OPENAI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`), while sharing Zod schemas and pricing data cleanly via `@optimizer/shared`. To keep social link previews working without Next.js SSR, Express serves `/r/:slug` and injects dynamic Open Graph meta tags directly into the built HTML shell.
2. **Strict Separation of AI Intake from Deterministic Math:** OpenAI (`gpt-4o-mini`) is used exclusively to translate messy prose into typed `WorkloadLineInput[]` objects validated with `.strict()` Zod schemas. All cost calculations, quality-tier filtering, and lever sequencing run in deterministic TypeScript (`costEngine.ts`), guaranteeing reproducible dollar numbers and zero LLM math hallucinations.
3. **Sequential Non-Double-Counting Levers over Independent Percentages:** Applying caching or batch discounts to an expensive model you just recommended replacing inflates fake savings. BurnGauge strictly applies **Downgrade → Prompt Caching → Batch → Routing → Meterline 20% Committed Capacity**, and refuses to stack batch discounts on top of cache hits.
4. **In-Memory Reservation Spend Guard + IP Rate Limiting:** To guarantee visitors cannot run up more than `$5/day` on our OpenAI key, `DailySpendGuard` reserves worst-case request cost *before* dispatching to OpenAI and reconciles actual tokens afterward—falling back smoothly to the manual form when the cap is hit. This avoids needing a Redis round-trip for an MVP while still preventing concurrent bursts from overshooting the cap.
5. **`@resvg/resvg-wasm` + Bundled TTF Fonts over Headless Chrome:** Generating `1200x630` PNG Open Graph cards with `@resvg/resvg-wasm` and `dejavu-fonts-ttf` keeps serverless bundle sizes tiny and avoids Chromium cold-start timeouts while ensuring identical text rendering on Windows dev machines and Linux serverless functions.
