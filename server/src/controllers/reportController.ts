import { Request, Response } from 'express';
import { LeadCaptureRequestSchema } from '@optimizer/shared';
import { analyzeWorkloads } from '../services/cost/costEngine.js';
import { getPublicReportBySlug, saveLeadAndReport } from '../services/db/reportRepository.js';
import { sendReportEmail } from '../services/email/resendService.js';
import { renderOgImagePng } from '../services/og/ogImageService.js';

export async function createReportController(req: Request, res: Response): Promise<void> {
  const parsed = LeadCaptureRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid report submission',
      details: parsed.error.flatten(),
    });
    return;
  }

  try {
    // Recompute deterministically on the server; never trust client-submitted numbers
    const analysis = analyzeWorkloads(parsed.data.workloads);
    const publicReport = await saveLeadAndReport(parsed.data, analysis);

    const appBaseUrl = (process.env.APP_BASE_URL ?? 'http://localhost:5173').replace(/\/$/, '');
    const reportUrl = `${appBaseUrl}/r/${publicReport.slug}`;

    const emailResult = await sendReportEmail({
      toEmail: parsed.data.email,
      reportUrl,
      analysis,
    });

    res.status(201).json({
      slug: publicReport.slug,
      reportUrl,
      publicReport,
      emailSent: emailResult.sent,
      emailNote: emailResult.note,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to save report';
    res.status(500).json({ error: message });
  }
}

export async function getPublicReportController(req: Request, res: Response): Promise<void> {
  const slug = String(req.params.slug ?? '');
  const report = await getPublicReportBySlug(slug);
  if (!report) {
    res.status(404).json({ error: 'Report not found' });
    return;
  }
  res.json(report);
}

export async function getOgImageController(req: Request, res: Response): Promise<void> {
  const slug = String(req.params.slug ?? '');
  const report = await getPublicReportBySlug(slug);
  if (!report) {
    res.status(404).send('Report not found');
    return;
  }

  try {
    const png = await renderOgImagePng(report.analysis);
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400');
    res.send(Buffer.from(png));
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to render OG image';
    res.status(500).json({ error: message });
  }
}
