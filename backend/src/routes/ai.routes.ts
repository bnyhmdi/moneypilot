import { Router } from 'express';
import { getAIInsights } from '../controllers/ai.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();
router.use(authenticate);

router.post('/insights', getAIInsights);

export default router;
