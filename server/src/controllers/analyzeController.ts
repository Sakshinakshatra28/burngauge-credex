import { Request, Response } from 'express';
import {
  AnalyzeRequestSchema,
  MODEL_CATALOG,
  PROVIDER_LABELS,
} from '@optimizer/shared';
import { analyzeWorkloads } from '../services/cost/costEngine.js';

export function listModels(_req: Request, res: Response): void {
  res.json({
    providers: PROVIDER_LABELS,
    models: MODEL_CATALOG,
  });
}

export function analyzeWorkloadController(req: Request, res: Response): void {
  const parsed = AnalyzeRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Invalid workload payload',
      details: parsed.error.flatten(),
    });
    return;
  }

  try {
    const summary = analyzeWorkloads(parsed.data.workloads);
    res.json(summary);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to analyze workloads';
    res.status(400).json({ error: message });
  }
}
