# Go-To-Market Plan (`GTM.md`)

## Exact Target User
**VP of Engineering, Staff Platform Engineer, or Technical Co-Founder at a Series A–B B2B SaaS company (15–80 employees)** that launched one or more AI-powered product features 6–18 months ago and currently spends **$5,000–$40,000/month** across OpenAI or Anthropic APIs. They are large enough that LLM inference now visibly compresses gross margin, yet small enough that they do not have a dedicated ML infrastructure team to benchmark smaller models or tune routing.

## The Trigger Moment
They just opened their monthly OpenAI/Anthropic invoice—or got asked by their CEO or finance lead during a quarterly board prep why gross margin dropped 4 points as AI feature adoption grew. That evening, they search Google, Hacker News, or Reddit for *"reduce OpenAI API bill"*, *"GPT-4o vs GPT-5-mini cost calculator"*, or *"LLM prompt caching savings calculator"*. They do not want to book a sales demo; they want a 2-minute sanity check showing whether switching models or adding caching is actually worth a sprint.

## Where They Spend Time Online
- **Hacker News (`Show HN` & comments)** and **r/LocalLLaMA / r/LangChain / r/SaaS** threads debating model cost-quality trade-offs.
- **Developer newsletters:** *Latent Space*, *TLDR AI*, *Ben's Bites*, and *Pragmatic Engineer*.
- **Technical Discord / Slack communities:** Latent Space Discord, OpenAI Developer Forum, Anthropic/Cursor builder Discords, and YC / SaaStr founder Slacks.
- **X (Twitter) engineering lists:** Following AI infrastructure builders (`@swyx`, Simon Willison, Artificial Analysis, Vercel/AI SDK maintainers) who share benchmark-vs-cost charts.

## First 100 Users in 30 Days ($0 Paid Budget)
1. **Days 1–7 — Launch on `Show HN` + Product Hunt with a "No BS Math" Hook:** Publish BurnGauge with an open pricing audit (`PRICING_SOURCES.md`) and a transparent breakdown showing why we *don't* double-count caching + downgrades. Target 30–40 developer runs from launch-day traffic.
2. **Days 8–15 — Three Case-Study Breakdowns on X & LinkedIn:** Run real anonymized workload patterns (e.g., 40k support chats + 200k nightly ticket tags), screenshot the `/results` lever chart, and share `/r/:slug` public links as interactive proof instead of static tables. Expect 25–30 click-through audits.
3. **Days 16–22 — Community & Newsletter Distribution:** Share useful answers (not spam) in Latent Space Discord, r/LangChain, and reply to founders posting surprise OpenAI bills on X with a custom `/r/:slug` link modeling their exact numbers. Pitch a 2-sentence tool blurb to *TLDR AI* and *Ben's Bites* free tool directories.
4. **Days 23–30 — Viral `/r/:slug` Share Loop:** Engineers export/share their `/r/:slug` link into internal `#eng-infra` and `#finance` Slack channels to justify a refactoring sprint; each public page ends with *"Audit Your Own Stack"* to convert teammates and peers.

## One Distribution Channel Only Meterline Could Use
**Customer Billing & Gateway Benchmarks ("The State of Production LLM Spend"):** Because Meterline operates a routing gateway and committed-capacity pool across real customer traffic, only Meterline has aggregated, anonymized telemetry on *real* production token ratios (e.g., median system-prompt prefix %, actual output-to-input ratios by task type, and real-world savings captured after switching models). Publishing a quarterly benchmark report backed by Meterline’s gateway data—and letting any reader compare their own stack against peers via BurnGauge—creates an uncopiable moat that generic wrapper calculators cannot match.

## What Good Week-1 Numbers Look Like
- **120+ completed workload analyses** (at least 30% using plain-English intake).
- **25+ saved reports (email captured)** (~20% report-to-email conversion).
- **10+ public `/r/:slug` shares** generating organic secondary visits.
- **4+ qualified Meterline calls booked** from teams with `>$1,000/month` identified savings.
