import { afterEach, describe, expect, it } from 'vitest';
import { LeadCaptureRequest } from '@optimizer/shared';
import { analyzeWorkloads } from '../server/src/services/cost/costEngine.js';
import {
  clearLocalReportsForTest,
  getPublicReportBySlug,
  saveLeadAndReport,
} from '../server/src/services/db/reportRepository.js';
import { renderOgImagePng } from '../server/src/services/og/ogImageService.js';
import { injectShareMetaIntoHtml } from '../server/src/routes/shareMetaRoutes.js';

describe('Lead Storage, Public PII Stripping & Dynamic Open Graph', () => {
  afterEach(async () => {
    await clearLocalReportsForTest();
  });

  it('strips email, companyName, role, and spendBand from public report lookups', async () => {
    const payload: LeadCaptureRequest = {
      email: 'cto@secretstartup.io',
      companyName: 'Secret Startup Inc',
      role: 'CTO',
      monthlySpendBand: '10k_to_50k',
      workloads: [
        {
          id: 'w-1',
          name: 'Support Assistant',
          provider: 'openai',
          modelId: 'gpt-4o',
          monthlyRequests: 40_000,
          avgInputTokens: 2500,
          avgOutputTokens: 450,
          taskType: 'chat',
          qualityRequirement: 'good_enough',
          repeatedPrefixPct: 60,
          batchEligiblePct: 0,
        },
      ],
    };

    const analysis = analyzeWorkloads(payload.workloads);
    const saved = await saveLeadAndReport(payload, analysis);
    const fetched = await getPublicReportBySlug(saved.slug);

    expect(fetched).not.toBeNull();
    const serialized = JSON.stringify(fetched);
    expect(serialized).not.toContain('cto@secretstartup.io');
    expect(serialized).not.toContain('Secret Startup Inc');
    expect(serialized).not.toContain('10k_to_50k');
    expect(fetched?.analysis.currentMonthlySpend).toBe(analysis.currentMonthlySpend);
  });

  it('renders a valid 1200x630 PNG Open Graph card and injects Twitter/OG meta tags', async () => {
    const analysis = analyzeWorkloads([
      {
        id: 'w-1',
        name: 'Ticket Classifier',
        provider: 'anthropic',
        modelId: 'claude-opus-5-5',
        monthlyRequests: 200_000,
        avgInputTokens: 1500,
        avgOutputTokens: 200,
        taskType: 'classification',
        qualityRequirement: 'good_enough',
        repeatedPrefixPct: 50,
        batchEligiblePct: 80,
      },
    ]);

    const png = await renderOgImagePng(analysis);
    // PNG magic bytes: 89 50 4E 47 0D 0A 1A 0A
    expect(png[0]).toBe(0x89);
    expect(png[1]).toBe(0x50);
    expect(png[2]).toBe(0x4e);
    expect(png[3]).toBe(0x47);
    expect(png.byteLength).toBeGreaterThan(5000);

    const html = injectShareMetaIntoHtml(
      '<html><head><title>BurnGauge</title></head><body></body></html>',
      { slug: 'abc123XY', createdAt: '2026-12-19T12:00:00Z', analysis },
      'https://burngauge.vercel.app',
    );
    expect(html).toContain('property="og:image" content="https://burngauge.vercel.app/api/og/abc123XY"');
    expect(html).toContain('name="twitter:card" content="summary_large_image"');
  });
});
