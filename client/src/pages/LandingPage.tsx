import { useState } from 'react';
import { ArrowRight, BarChart3, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { usePersistedWorkloads } from '../hooks/usePersistedWorkloads';

const SAMPLE_PROMPT =
  'We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.';

export function LandingPage() {
  const navigate = useNavigate();
  const { description, setDescription } = usePersistedWorkloads();
  const [quickText, setQuickText] = useState(description || '');

  const handleQuickAnalyze = (e: React.FormEvent) => {
    e.preventDefault();
    setDescription(quickText.trim() || SAMPLE_PROMPT);
    navigate('/analyze', { state: { runIntake: true } });
  };

  return (
    <div className="bg-white">
      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pt-14 pb-16 sm:px-6 lg:pt-20">
        <div className="mx-auto max-w-3xl text-center">
          <p className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            Free LLM Spend Audit · No Login Required
          </p>
          <h1 className="mt-5 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Cut your LLM API bill without compromising quality.
          </h1>
          <p className="mt-4 text-lg text-slate-600">
            Describe your AI workloads in plain English. Get a deterministic breakdown of model
            downgrades, prompt caching, batching, and routing savings in seconds.
          </p>
        </div>

        {/* Quick Intake Card */}
        <form
          onSubmit={handleQuickAnalyze}
          className="mx-auto mt-10 max-w-3xl rounded-2xl border border-slate-200 bg-slate-50 p-4 shadow-sm sm:p-6"
        >
          <label
            htmlFor="hero-workload-input"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2"
          >
            Describe your current LLM workloads
          </label>
          <textarea
            id="hero-workload-input"
            rows={3}
            maxLength={1500}
            value={quickText}
            onChange={(e) => setQuickText(e.target.value)}
            placeholder={SAMPLE_PROMPT}
            className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
          />
          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => setQuickText(SAMPLE_PROMPT)}
              className="text-left text-xs font-medium text-indigo-600 hover:text-indigo-800"
            >
              Try example: 40k support chats + 200k nightly ticket tags
            </button>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/analyze"
                className="text-sm font-medium text-slate-600 hover:text-slate-900"
              >
                Use manual form
              </Link>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
              >
                Analyze My Workload
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* Methodology Strip */}
      <section className="border-y border-slate-200 bg-slate-50/70 py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <Sparkles className="h-5 w-5 text-indigo-600" aria-hidden="true" />
              <h2 className="mt-3 text-base font-semibold text-slate-900">
                1. AI extracts, never calculates
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Our intake parser converts plain English into editable workload lines and flags every
                inferred token count. Zero LLM guesses touch your dollar math.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <BarChart3 className="h-5 w-5 text-indigo-600" aria-hidden="true" />
              <h2 className="mt-3 text-base font-semibold text-slate-900">
                2. Zero double-counting
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Levers apply in strict order: model downgrade first, then real cache pricing on the
                target model, then non-stacking 24h batch, then real-time routing.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <ShieldCheck className="h-5 w-5 text-indigo-600" aria-hidden="true" />
              <h2 className="mt-3 text-base font-semibold text-slate-900">
                3. Verified across 6 providers
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Compares flagship, mid-tier, and small models across OpenAI, Anthropic, Google
                Gemini, Mistral, DeepSeek, and Together AI (Llama).
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Mocked Social Proof (Explicitly Labeled) */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-semibold text-slate-900">
            Built for teams running production AI workloads
          </h2>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-500">
            Mocked launch preview scenarios (illustrative)
          </span>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <blockquote className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-700">
            <p>
              “We were still sending 100% of ticket tagging to GPT-4o from launch week. Separating
              batch classification alone cut our monthly bill by 68%.”
            </p>
            <footer className="mt-3 text-xs font-medium text-slate-500">
              Engineering Lead · B2B Support SaaS (Illustrative Example)
            </footer>
          </blockquote>
          <blockquote className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-700">
            <p>
              “Seeing prompt caching math side-by-side with model downgrades made it obvious where
              we were double-counting savings in our internal spreadsheet.”
            </p>
            <footer className="mt-3 text-xs font-medium text-slate-500">
              CTO · Developer Tools Seed Stage (Illustrative Example)
            </footer>
          </blockquote>
          <blockquote className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-700">
            <p>
              “BurnGauge told us our Haiku + batch pipeline was already optimal instead of pushing
              a fake recommendation. Instant trust.”
            </p>
            <footer className="mt-3 text-xs font-medium text-slate-500">
              Founder · AI Workflow Platform (Illustrative Example)
            </footer>
          </blockquote>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-slate-200 bg-slate-50/50 py-14">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <h2 className="text-xl font-semibold text-slate-900 mb-6">
            Frequently Asked Questions
          </h2>
          <dl className="space-y-5 text-sm">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <dt className="font-semibold text-slate-900 flex items-center gap-2">
                <Lock className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                Is my data stored?
              </dt>
              <dd className="mt-1.5 text-slate-600">
                Your workload inputs live in your browser’s localStorage while you edit. We only
                store a report in our database if you explicitly submit your email to save or share
                it—and public share URLs automatically strip your email address and company name.
              </dd>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <dt className="font-semibold text-slate-900">How accurate is this?</dt>
              <dd className="mt-1.5 text-slate-600">
                Every calculation uses deterministic TypeScript against official provider rate cards
                checked December 2026, accounting for input vs. output token pricing, real minimum
                cache prefix thresholds, and non-stacking batch rules.
              </dd>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <dt className="font-semibold text-slate-900">
                Do I need to create an account or paste API keys?
              </dt>
              <dd className="mt-1.5 text-slate-600">
                No. BurnGauge never asks for your OpenAI, Anthropic, or Google API keys and
                requires zero login to view your full cost breakdown.
              </dd>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <dt className="font-semibold text-slate-900">
                What happens if I’m already using the cheapest setup?
              </dt>
              <dd className="mt-1.5 text-slate-600">
                If your savings headroom is under $50/month, BurnGauge tells you honestly that your
                stack is already efficient and offers optional price-change alerts instead of
                inventing savings.
              </dd>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <dt className="font-semibold text-slate-900">
                How does Meterline’s 20% committed capacity discount work?
              </dt>
              <dd className="mt-1.5 text-slate-600">
                When your monthly optimization potential exceeds $1,000/month, BurnGauge surfaces
                Meterline’s committed-use capacity offering, modeled as a flat 20% discount on top
                of your remaining post-optimization list spend.
              </dd>
            </div>
          </dl>
        </div>
      </section>
    </div>
  );
}
