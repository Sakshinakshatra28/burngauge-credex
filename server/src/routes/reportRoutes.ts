import { Router } from 'express';
import {
  createReportController,
  getOgImageController,
  getPublicReportController,
} from '../controllers/reportController.js';
import { leadCaptureLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.post('/reports', leadCaptureLimiter, createReportController);
router.get('/reports/:slug', getPublicReportController);
router.get('/og/:slug', getOgImageController);

export default router;
