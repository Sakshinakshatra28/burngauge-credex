# Unit Economics (`UNIT_ECONOMICS.md`)

## Customer Lifetime Value (LTV) to Meterline
Meterline sells committed-use LLM API capacity at a flat **20% discount** off provider list prices and routes requests through its gateway.

Assumptions for a qualified converted customer (Series A–B SaaS team spending `$15,000/month` pre-optimization, with `$8,000/month` remaining after model downgrades/caching/batching):
- **Monthly Meterline GMV (committed spend routed):** `$8,000 / month` (`$96,000 / year`)
- **Meterline Gross Take / Margin:** Assume Meterline buys wholesale committed capacity at 30–35% below list and passes 20% to the customer, retaining a conservative **12% net gross margin** on routed spend.
- **Gross Profit per Customer:** `$8,000 * 12% = $960 / month` (`$11,520 / year`).
- **Expected Retention / Lifetime:** Assume **18-month** average retention (moderate annual net dollar retention offset by model price deflation and occasional churn) → **LTV ≈ `$17,280` gross profit per customer**.

## Customer Acquisition Cost (CAC) by GTM Channel
Because BurnGauge runs on `gpt-4o-mini` (`~$0.0004` per plain-English extraction, hard-capped at `$5/day`) plus Vercel/Supabase/Resend free/starter tiers (`~$45/month` fixed infra), marginal software cost per visitor is essentially zero (`<$0.01/report`). The real CAC is founder/content engineering time + sales call time:

1. **Organic Developer Launches (`Show HN`, Product Hunt, X threads):**
   - Cost: ~15 hours of founder/eng time (`~$1,500` implied) driving ~300 reports and 3 converted customers → **Blended CAC ≈ `$500`** (plus `~$600` sales-assisted onboarding time = **`$1,100` fully loaded CAC**).
2. **Community & Newsletter Placements (Latent Space, TLDR AI, targeted X replies):**
   - Cost: ~8 hours/month (`~$800` implied) driving ~150 reports and 2 converted customers → **Fully loaded CAC ≈ `$1,000`**.
3. **Meterline Gateway Telemetry Benchmark Report (Exclusive Channel):**
   - Cost: ~20 hours/quarter (`~$2,000`) driving ~400 high-intent reports and 5 converted customers → **Fully loaded CAC ≈ `$1,000`**.

With **LTV `$17,280`** vs. **CAC `$1,000–$1,100`**, **LTV:CAC ≈ 15:1** and **CAC payback is ~1.1 months** of gross margin.

## Required Conversion Funnel Math
For the funnel to stay strongly profitable even if Meterline later layers in `$200/month` in sponsorships or paid distribution:
- **Report Generated → Email Lead Saved:** Target **20%** (20 leads per 100 reports).
- **Email Lead → High-Savings Qualified (`>$1,000/mo` headroom):** Assume **30%** qualify (6 qualified leads per 100 reports).
- **Qualified Lead → Call Booked with Meterline:** Target **35%** (2.1 calls per 100 reports).
- **Call Booked → Paying Customer:** Target **30%** (0.63 customers per 100 reports, or **~159 reports per paying customer**).

Even at a cautious **0.6% report-to-paid conversion rate**, 1,000 monthly reports yield **6 new customers/month**, generating **`$5,760/month` in new gross profit** (`$69,120/year` gross profit per cohort).

## Path to $1M ARR in 18 Months
Note the difference between routed GMV and Meterline revenue/gross profit:
- If **$1M ARR means $1M net gross margin/platform revenue** to Meterline (`~$83,333/month`): at `$960/month` gross profit per customer, Meterline needs **~87 active paying customers** by Month 18.
- Accounting for ~2% monthly churn, Meterline needs **~105 gross customer wins** over 18 months (~6 new customers/month on average).
- Working backward through our `0.63%` report-to-paid conversion rate:
  - **~16,700 total reports** over 18 months (~930 reports/month average, ramping from 300/mo in Q1 to 1,600/mo by Q6).
  - **What must be true:** (1) At least 25–30% of BurnGauge visitors must be Series A+ spenders (`>$5k/mo` bills), (2) the `/r/:slug` share loop must generate a `k ≥ 0.25` viral coefficient so each audit brings in teammates/peers, and (3) Meterline’s gateway onboarding must take under 15 minutes (drop-in OpenAI/Anthropic base-URL swap) so `30%` of booked calls actually convert.
