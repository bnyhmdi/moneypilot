import { Router } from 'express';
import { getCashFlow, getCategoryBreakdown, getSavingsGrowth, getInvestmentGrowth, getBudgetUsage, getMonthlyComparison } from '../controllers/analytics.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();
router.use(authenticate);

router.get('/cash-flow', getCashFlow);
router.get('/categories', getCategoryBreakdown);
router.get('/savings-growth', getSavingsGrowth);
router.get('/investment-growth', getInvestmentGrowth);
router.get('/budget-usage', getBudgetUsage);
router.get('/monthly-comparison', getMonthlyComparison);

export default router;
