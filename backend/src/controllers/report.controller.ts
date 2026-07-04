import { Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AuthRequest } from '../middleware/auth.middleware';
import { createError } from '../middleware/error.middleware';
import { generateReportPDF } from '../services/pdf.service';

export const generateReport = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { reportType, period } = req.body;

    if (!reportType) throw createError('Tipe laporan wajib diisi', 400);

    const now = new Date();
    let startDate: Date;
    let endDate: Date = now;
    let periodLabel = period;

    if (reportType === 'monthly') {
      const [year, month] = (period || `${now.getFullYear()}-${now.getMonth() + 1}`).split('-').map(Number);
      startDate = new Date(year, month - 1, 1);
      endDate = new Date(year, month, 0, 23, 59, 59);
      periodLabel = `${year}-${String(month).padStart(2, '0')}`;
    } else if (reportType === 'quarterly') {
      const quarter = Number(period || Math.ceil((now.getMonth() + 1) / 3));
      const year = now.getFullYear();
      startDate = new Date(year, (quarter - 1) * 3, 1);
      endDate = new Date(year, quarter * 3, 0, 23, 59, 59);
      periodLabel = `Q${quarter}-${year}`;
    } else {
      const year = Number(period || now.getFullYear());
      startDate = new Date(year, 0, 1);
      endDate = new Date(year, 11, 31, 23, 59, 59);
      periodLabel = String(year);
    }

    const [transactions, incomeTotal, expenseTotal, categoryBreakdown, budgets, savingsGoals, investments] = await Promise.all([
      prisma.transaction.findMany({
        where: { userId, transactionDate: { gte: startDate, lte: endDate } },
        orderBy: { transactionDate: 'desc' },
      }),
      prisma.transaction.aggregate({ where: { userId, type: 'income', transactionDate: { gte: startDate, lte: endDate } }, _sum: { amount: true } }),
      prisma.transaction.aggregate({ where: { userId, type: 'expense', transactionDate: { gte: startDate, lte: endDate } }, _sum: { amount: true } }),
      prisma.transaction.groupBy({
        by: ['category', 'type'],
        where: { userId, transactionDate: { gte: startDate, lte: endDate } },
        _sum: { amount: true },
        orderBy: { _sum: { amount: 'desc' } },
      }),
      prisma.budget.findMany({ where: { userId } }),
      prisma.savingsGoal.findMany({ where: { userId } }),
      prisma.investment.findMany({ where: { userId } }),
    ]);

    const reportData = {
      period: periodLabel,
      reportType,
      generatedAt: now.toISOString(),
      summary: {
        totalIncome: Number(incomeTotal._sum.amount) || 0,
        totalExpense: Number(expenseTotal._sum.amount) || 0,
        netBalance: (Number(incomeTotal._sum.amount) || 0) - (Number(expenseTotal._sum.amount) || 0),
        transactionCount: transactions.length,
      },
      categoryBreakdown: categoryBreakdown.map(c => ({
        category: c.category,
        type: c.type,
        amount: Number(c._sum.amount) || 0,
      })),
      transactions: transactions.map(t => ({
        ...t,
        amount: Number(t.amount),
      })),
      budgets: budgets.map(b => ({
        ...b,
        monthlyLimit: Number(b.monthlyLimit),
        currentUsage: Number(b.currentUsage),
      })),
      savingsGoals: savingsGoals.map(g => ({
        ...g,
        targetAmount: Number(g.targetAmount),
        currentAmount: Number(g.currentAmount),
      })),
      investments: investments.map(i => ({
        ...i,
        amount: Number(i.amount),
        currentValue: Number(i.currentValue),
      })),
    };

    const report = await prisma.report.create({
      data: {
        userId,
        reportType,
        period: periodLabel,
        data: JSON.stringify(reportData),
      },
    });

    res.json({ success: true, message: 'Laporan berhasil dibuat', data: { report: { ...report, data: reportData }, reportData } });
  } catch (err) {
    next(err);
  }
};

export const exportReportPDF = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = req.params.id as string;
    const userId = req.user!.userId;

    const report = await prisma.report.findFirst({
      where: { id, userId },
    });

    if (!report) throw createError('Laporan tidak ditemukan', 404);

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, email: true },
    });

    if (!user) throw createError('Pengguna tidak ditemukan', 404);

    const reportData = typeof report.data === 'string' ? JSON.parse(report.data) : report.data;

    const pdfBuffer = await generateReportPDF(reportData, user);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=MoneyPilot-Laporan-${report.period}.pdf`);
    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
};
