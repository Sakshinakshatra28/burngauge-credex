import { Request, Response } from 'express';
import { PlainEnglishIntakeRequestSchema } from '@optimizer/shared';
import { extractWorkloadsFromText } from '../services/ai/intakeExtractor.js';
import { dailySpendGuard } from '../services/ai/dailySpendGuard.js';

export async function intakeController(req: Request, res: Response): Promise<void> {
  const parsed = PlainEnglishIntakeRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid workload description',
      details: parsed.error.flatten(),
    });
    return;
  }

  const result = await extractWorkloadsFromText(parsed.data.description);
  res.json(result);
}

export function intakeStatusController(_req: Request, res: Response): void {
  const status = dailySpendGuard.getStatus();
  res.json({
    aiConfigured: Boolean(process.env.OPENAI_API_KEY),
    dailyCapUsd: status.capUsd,
    remainingUsd: status.remainingUsd,
    capReached: status.remainingUsd <= 0,
  });
}
