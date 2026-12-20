import rateLimit from 'express-rate-limit';

const windowMs = Number(process.env.RATE_LIMIT_WINDOW_MS ?? 15 * 60 * 1000);
const llmMax = Number(process.env.RATE_LIMIT_LLM_MAX ?? 15);
const leadMax = Number(process.env.RATE_LIMIT_LEAD_MAX ?? 10);

export const llmIntakeLimiter = rateLimit({
  windowMs,
  max: llmMax,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      error: 'Too many extraction requests from this IP. Please use the manual workload form or try again in a few minutes.',
      fallbackUsed: true,
      fallbackReason: 'Rate limit reached for AI extraction. Switched to manual entry.',
    });
  },
});

export const leadCaptureLimiter = rateLimit({
  windowMs,
  max: leadMax,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      error: 'Too many report save requests from this IP. Please wait a few minutes and try again.',
    });
  },
});
