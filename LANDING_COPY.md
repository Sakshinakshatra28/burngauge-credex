# Landing Page Copy (`LANDING_COPY.md`)

## Hero Headline (8 words)
> Cut your LLM API bill without compromising quality.

## Subheadline (22 words)
> Describe your AI workloads in plain English. Get a deterministic breakdown of model downgrades, prompt caching, batching, and routing savings in seconds.

## Primary CTA Copy
- **Hero Submit Button:** `Analyze My Workload`
- **Navbar Action:** `Run Audit`
- **Secondary Link:** `Use manual form`

## Social Proof Block *(Mocked — Illustrative Examples Only)*
> **Note:** The quotes below are **mocked illustrative launch-preview scenarios** labeled explicitly as mocked in `LandingPage.tsx`, not real customer quotes.

1. *"We were still sending 100% of ticket tagging to GPT-4o from launch week. Separating batch classification alone cut our monthly bill by 68%."* — **Engineering Lead · B2B Support SaaS (Mocked Illustrative Example)**
2. *"Seeing prompt caching math side-by-side with model downgrades made it obvious where we were double-counting savings in our internal spreadsheet."* — **CTO · Developer Tools Seed Stage (Mocked Illustrative Example)**
3. *"BurnGauge told us our Haiku + batch pipeline was already optimal instead of pushing a fake recommendation. Instant trust."* — **Founder · AI Workflow Platform (Mocked Illustrative Example)**

## FAQ (5 Questions)

1. **Is my data stored?**  
   Your workload inputs live in your browser’s `localStorage` while you edit. We only store a report in our database if you explicitly submit your email to save or share it—and public share URLs automatically strip your email address and company name.

2. **How accurate is this?**  
   Every calculation uses deterministic TypeScript against official provider rate cards checked December 2026 (`PRICING_SOURCES.md`), accounting for separate input vs. output token pricing, real minimum cache prefix thresholds, and non-stacking batch rules.

3. **Do I need to create an account or paste API keys?**  
   No. BurnGauge never asks for your OpenAI, Anthropic, or Google API keys and requires zero login to view your full cost breakdown.

4. **What happens if I’m already using the cheapest setup?**  
   If your savings headroom is under `$50/month`, BurnGauge tells you honestly that your stack is already efficient and offers optional price-change alerts instead of inventing savings.

5. **How does Meterline’s 20% committed capacity discount work?**  
   When your monthly optimization potential exceeds `$1,000/month`, BurnGauge surfaces Meterline’s committed-use capacity offering, modeled as an assumed flat 20% discount on top of your remaining post-optimization list spend.
