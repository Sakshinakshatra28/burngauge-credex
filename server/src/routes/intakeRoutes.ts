import { Router } from 'express';
import { intakeController, intakeStatusController } from '../controllers/intakeController.js';
import { llmIntakeLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.get('/intake/status', intakeStatusController);
router.post('/intake', llmIntakeLimiter, intakeController);

export default router;
