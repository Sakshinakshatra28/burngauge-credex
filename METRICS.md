# Product Metrics (`METRICS.md`)

## North Star Metric
**Qualified High-Savings Leads Created (`>$1,000/mo` identified savings with email captured)**

**Why:** BurnGauge is a seasonal, infrequent lead-generation utility for Meterline—an engineering lead runs an audit once every quarter or after an unexpected invoice spike, not every morning. Measuring Daily Active Users (DAU) would optimize for vanity repeat clicks instead of business value. Tracking **email-captured reports where deterministic savings exceed `$1,000/month`** directly measures whether BurnGauge is both (a) delivering clear, credible value to real LLM spenders and (b) generating Meterline’s exact target sales pipeline.

## 3 Input Metrics That Drive the North Star
1. **Workload Analysis Completion Rate (`% of landing visitors who reach /results`):** Measures whether plain-English intake (`POST /api/intake`) plus manual fallback removes the token-estimation friction that normally kills cost calculators.
2. **Post-Results Lead Capture Rate (`% of /results views that submit email on POST /api/reports`):** Measures trust in the deterministic breakdown. Because email is asked *only after* results are shown, a drop here signals users doubt the pricing math or model quality tiers.
3. **Public Share Viral Factor (`new analyses started from /r/:slug CTAs / total saved reports`):** Measures whether engineers actually paste `/r/:slug` links into Slack, X, or finance threads to bring in teammates and peer founders.

## What I Would Instrument First
Before adding complex funnels, instrument four minimal server-side and client-side events tied to anonymous session IDs:
1. `intake_submitted` (with `mode: ai | manual` and `fallbackUsed: boolean`) — confirms AI intake reliability and latency.
2. `analysis_completed` (with `workloadCount`, `currentMonthlySpendBand`, `monthlySavingsBand`, and `recommendationTier`) — immediately shows what spend tier visitors actually have without storing PII.
3. `report_saved` (with `recommendationTier` and `hasCompanyName`) — tracks conversion into our North Star bucket.
4. `public_report_cta_clicked` on `/r/:slug` — measures the growth loop directly.

## What Number Would Make Me Change Direction
- **If `Post-Results Lead Capture Rate` stays below `5%` across 200+ completed analyses with `>$500/mo` savings:** Users see the numbers but don't trust the recommendations enough to share an email or open a link. **Pivot:** Add transparent per-model benchmark citations directly inside the `/results` comparison table and offer an interactive CSV usage-export uploader (OpenAI/Anthropic billing CSV) so users don't have to estimate token counts at all.
- **If `<20%` of visitors have `>$1,000/mo` savings (too many hobbyists):** **Pivot:** Tighten landing-page positioning and distribution away from general AI hobbyists toward Series A+ CTO communities and CFO/FinOps cost-audit templates.
