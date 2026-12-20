import { Router } from 'express';
import {
  analyzeWorkloadController,
  listModels,
} from '../controllers/analyzeController.js';

const router = Router();

router.get('/models', listModels);
router.post('/analyze', analyzeWorkloadController);

export default router;
