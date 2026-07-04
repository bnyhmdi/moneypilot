import { Router } from 'express';
import { generateReport, exportReportPDF } from '../controllers/report.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();
router.use(authenticate);

router.post('/generate', generateReport);
router.get('/:id/pdf', exportReportPDF);
router.get('/', authenticate, async (req: any, res) => {
  const { prisma } = await import('../config/prisma');
  const reports = await prisma.report.findMany({
    where: { userId: req.user.userId },
    orderBy: { createdAt: 'desc' },
    take: 20,
  });

  const parsedReports = reports.map(r => ({
    ...r,
    data: typeof r.data === 'string' && r.data ? JSON.parse(r.data) : r.data
  }));

  res.json({ success: true, data: { reports: parsedReports } });
});

export default router;
