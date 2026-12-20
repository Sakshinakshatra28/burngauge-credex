import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import { Resvg, initWasm } from '@resvg/resvg-wasm';
import { AnalysisSummary } from '@optimizer/shared';

const require = createRequire(import.meta.url);

let wasmInitPromise: Promise<void> | null = null;
let cachedFontBuffers: Uint8Array[] | null = null;

async function ensureResvgReady(): Promise<Uint8Array[]> {
  if (!wasmInitPromise) {
    const wasmPath = require.resolve('@resvg/resvg-wasm/index_bg.wasm');
    wasmInitPromise = fs
      .readFile(wasmPath)
      .then((buffer) => initWasm(buffer));
  }
  await wasmInitPromise;

  if (!cachedFontBuffers) {
    const buffers: Uint8Array[] = [];
    const candidatePaths: string[] = [];

    try {
      candidatePaths.push(require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'));
      candidatePaths.push(require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf'));
    } catch {
      // Fallback to OS fonts if dejavu-fonts-ttf is absent
    }

    for (const fontPath of candidatePaths) {
      try {
        buffers.push(new Uint8Array(await fs.readFile(fontPath)));
      } catch {
        // ignore missing candidate
      }
    }
    cachedFontBuffers = buffers;
  }

  return cachedFontBuffers;
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function formatUsdCompact(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: amount >= 100 ? 0 : 2,
  }).format(amount);
}

export function buildOgSvg(analysis: AnalysisSummary): string {
  const isEfficient = analysis.recommendationTier === 'already_efficient';
  const monthlySavingsText = isEfficient
    ? 'Already Efficient'
    : `${formatUsdCompact(analysis.monthlySavings)} / mo`;
  const annualText = isEfficient
    ? 'Less than $50/mo optimization headroom'
    : `${formatUsdCompact(analysis.annualSavings)} potential annual savings`;

  const currentText = `${formatUsdCompact(analysis.currentMonthlySpend)}/mo`;
  const optimizedText = `${formatUsdCompact(analysis.optimizedMonthlySpend)}/mo`;
  const pctReduction =
    analysis.currentMonthlySpend > 0
      ? Math.round((analysis.monthlySavings / analysis.currentMonthlySpend) * 100)
      : 0;
  const topLine = analysis.lines[0];
  const topRec = topLine
    ? `${topLine.currentModelName} -> ${topLine.recommendedModelName}`
    : `${analysis.lines.length} workloads analyzed`;

  return `
<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="#f8fafc" />
  <rect x="44" y="44" width="1112" height="542" rx="24" fill="#ffffff" stroke="#e2e8f0" stroke-width="2" />

  <rect x="84" y="88" width="248" height="38" rx="19" fill="#eef2ff" />
  <text x="208" y="113" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="16" fill="#4f46e5">
    BURNGAUGE BY METERLINE
  </text>

  <text x="84" y="176" font-family="DejaVu Sans" font-size="24" fill="#475569">
    Deterministic LLM Cost Optimization Report
  </text>

  <text x="84" y="268" font-family="DejaVu Sans" font-weight="bold" font-size="76" fill="#0f172a">
    ${escapeXml(monthlySavingsText)}
  </text>

  <text x="84" y="320" font-family="DejaVu Sans" font-weight="bold" font-size="28" fill="#059669">
    ${escapeXml(annualText)}${pctReduction > 0 ? ` (${pctReduction}% reduction)` : ''}
  </text>

  <rect x="84" y="372" width="320" height="144" rx="16" fill="#f8fafc" stroke="#e2e8f0" stroke-width="1.5" />
  <text x="112" y="416" font-family="DejaVu Sans" font-size="18" fill="#64748b">Current Monthly Spend</text>
  <text x="112" y="472" font-family="DejaVu Sans" font-weight="bold" font-size="40" fill="#0f172a">
    ${escapeXml(currentText)}
  </text>

  <rect x="432" y="372" width="320" height="144" rx="16" fill="#ecfdf5" stroke="#a7f3d0" stroke-width="1.5" />
  <text x="460" y="416" font-family="DejaVu Sans" font-size="18" fill="#047857">Optimized Monthly Spend</text>
  <text x="460" y="472" font-family="DejaVu Sans" font-weight="bold" font-size="40" fill="#065f46">
    ${escapeXml(optimizedText)}
  </text>

  <rect x="780" y="372" width="336" height="144" rx="16" fill="#eef2ff" stroke="#c7d2fe" stroke-width="1.5" />
  <text x="808" y="416" font-family="DejaVu Sans" font-size="18" fill="#4338ca">Primary Recommendation</text>
  <text x="808" y="462" font-family="DejaVu Sans" font-weight="bold" font-size="20" fill="#1e1b4b">
    ${escapeXml(topRec.slice(0, 28))}
  </text>
  <text x="808" y="494" font-family="DejaVu Sans" font-size="16" fill="#4f46e5">
    ${analysis.lines.length} workload${analysis.lines.length === 1 ? '' : 's'} analyzed
  </text>
</svg>`.trim();
}

export async function renderOgImagePng(analysis: AnalysisSummary): Promise<Uint8Array> {
  const fontBuffers = await ensureResvgReady();
  const svg = buildOgSvg(analysis);

  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: 1200 },
    font:
      fontBuffers.length > 0
        ? {
            fontBuffers,
            defaultFontFamily: 'DejaVu Sans',
            sansSerifFamily: 'DejaVu Sans',
          }
        : {
            loadSystemFonts: true,
          },
  });

  const rendered = resvg.render();
  const png = rendered.asPng();
  rendered.free();
  resvg.free();
  return png;
}
