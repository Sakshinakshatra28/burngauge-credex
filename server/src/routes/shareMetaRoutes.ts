import fs from 'node:fs/promises';
import path from 'node:path';
import { Router } from 'express';
import { PublicReportData } from '@optimizer/shared';
import { getPublicReportBySlug } from '../services/db/reportRepository.js';

function escapeAttr(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function buildShareMetaTags(report: PublicReportData | null, baseUrl: string): string {
  const cleanBase = baseUrl.replace(/\/$/, '');
  if (!report) {
    return `
    <meta property="og:type" content="website" />
    <meta property="og:title" content="BurnGauge — LLM API Cost Optimizer" />
    <meta property="og:description" content="Analyze your LLM API usage and uncover deterministic monthly and annual savings." />
    <meta name="twitter:card" content="summary" />`.trim();
  }

  const { analysis, slug } = report;
  const title =
    analysis.recommendationTier === 'already_efficient'
      ? `BurnGauge Report: LLM Stack Already Efficient (${formatUsd(analysis.currentMonthlySpend)}/mo)`
      : `BurnGauge Report: Save ${formatUsd(analysis.monthlySavings)}/mo (${formatUsd(analysis.annualSavings)}/yr) on LLM APIs`;
  const description = `Current spend ${formatUsd(analysis.currentMonthlySpend)}/mo -> Optimized ${formatUsd(analysis.optimizedMonthlySpend)}/mo across ${analysis.lines.length} workload${analysis.lines.length === 1 ? '' : 's'}.`;
  const ogImageUrl = `${cleanBase}/api/og/${slug}`;
  const pageUrl = `${cleanBase}/r/${slug}`;

  return `
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${escapeAttr(pageUrl)}" />
    <meta property="og:title" content="${escapeAttr(title)}" />
    <meta property="og:description" content="${escapeAttr(description)}" />
    <meta property="og:image" content="${escapeAttr(ogImageUrl)}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeAttr(title)}" />
    <meta name="twitter:description" content="${escapeAttr(description)}" />
    <meta name="twitter:image" content="${escapeAttr(ogImageUrl)}" />`.trim();
}

export function injectShareMetaIntoHtml(
  htmlTemplate: string,
  report: PublicReportData | null,
  baseUrl: string,
): string {
  const tags = buildShareMetaTags(report, baseUrl);
  if (htmlTemplate.includes('</head>')) {
    return htmlTemplate.replace('</head>', `    ${tags}\n  </head>`);
  }
  return `${tags}\n${htmlTemplate}`;
}

const router = Router();

async function readClientHtmlTemplate(): Promise<string | null> {
  const candidates = [
    path.resolve(process.cwd(), 'client/dist/index.html'),
    path.resolve(process.cwd(), '../client/dist/index.html'),
  ];
  for (const candidate of candidates) {
    try {
      return await fs.readFile(candidate, 'utf8');
    } catch {
      // try next path
    }
  }
  return null;
}

router.get('/r/:slug', async (req, res) => {
  const slug = String(req.params.slug ?? '');
  const report = await getPublicReportBySlug(slug);
  const protocol = req.headers['x-forwarded-proto'] ?? req.protocol ?? 'http';
  const host = req.headers['x-forwarded-host'] ?? req.get('host') ?? 'localhost:4000';
  const baseUrl = process.env.APP_BASE_URL ?? `${protocol}://${host}`;

  const html = await readClientHtmlTemplate();
  if (html) {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(injectShareMetaIntoHtml(html, report, baseUrl));
    return;
  }

  const fallbackShell = `<!doctype html><html lang="en"><head><meta charset="UTF-8" /><title>BurnGauge Report</title></head><body><div id="root"></div></body></html>`;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(injectShareMetaIntoHtml(fallbackShell, report, baseUrl));
});

export default router;
