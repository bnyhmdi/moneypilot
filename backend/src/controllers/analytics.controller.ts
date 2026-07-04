import { Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AuthRequest } from '../middleware/auth.middleware';

export const getCashFlow = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const months = Number(req.query.months) || 12;

    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months);
    startDate.setDate(1);
    startDate.setHours(0, 0, 0, 0);

    const transactions = await prisma.transaction.findMany({
      where: {
        userId,
        transactionDate: { gte: startDate },
      },
      select: {
        type: true,
        amount: true,
        transactionDate: true,
      },
      orderBy: {
        transactionDate: 'asc',
      },
    });

    const cashFlowMap = new Map<string, { month: string; year: number; monthNum: number; income: number; expense: number }>();
    
    transactions.forEach(tx => {
      const date = new Date(tx.transactionDate);
      const mLabel = date.toLocaleDateString('en-US', { month: 'short' }); // "Mon"
      const yVal = date.getFullYear();
      const mNum = date.getMonth() + 1;
      const key = `${mLabel}-${yVal}`;

      if (!cashFlowMap.has(key)) {
        cashFlowMap.set(key, {
          month: mLabel,
          year: yVal,
          monthNum: mNum,
          income: 0,
          expense: 0,
        });
      }

      const val = cashFlowMap.get(key)!;
      if (tx.type === 'income') {
        val.income += Number(tx.amount);
      } else {
        val.expense += Number(tx.amount);
      }
    });

    const data = Array.from(cashFlowMap.values());

    res.json({ success: true, data: { cashFlow: data } });
  } catch (err) {
    next(err);
  }
};

export const getCategoryBreakdown = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { type = 'expense', month, year } = req.query as Record<string, string>;
    const now = new Date();
    const targetMonth = Number(month) || now.getMonth() + 1;
    const targetYear = Number(year) || now.getFullYear();

    const startDate = new Date(targetYear, targetMonth - 1, 1);
    const endDate = new Date(targetYear, targetMonth, 0, 23, 59, 59);

    const data = await prisma.transaction.groupBy({
      by: ['category'],
      where: {
        userId,
        type: type as 'income' | 'expense',
        transactionDate: { gte: startDate, lte: endDate },
      },
      _sum: { amount: true },
      orderBy: { _sum: { amount: 'desc' } },
    });

    const categories = data.map(item => ({
      category: item.category,
      amount: Number(item._sum.amount) || 0,
    }));

    res.json({ success: true, data: { categories, month: targetMonth, year: targetYear } });
  } catch (err) {
    next(err);
  }
};

export const getSavingsGrowth = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const goals = await prisma.savingsGoal.findMany({
      where: { userId },
      select: {
        id: true,
        title: true,
        targetAmount: true,
        currentAmount: true,
        targetDate: true,
        isCompleted: true,
        createdAt: true,
      },
    });

    const totalTarget = goals.reduce((sum, g) => sum + Number(g.targetAmount), 0);
    const totalCurrent = goals.reduce((sum, g) => sum + Number(g.currentAmount), 0);
    const overallProgress = totalTarget > 0 ? (totalCurrent / totalTarget) * 100 : 0;

    res.json({
      success: true,
      data: {
        goals: goals.map(g => ({
          ...g,
          targetAmount: Number(g.targetAmount),
          currentAmount: Number(g.currentAmount),
          progress: Number(g.targetAmount) > 0 ? (Number(g.currentAmount) / Number(g.targetAmount)) * 100 : 0,
        })),
        totalTarget,
        totalCurrent,
        overallProgress,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getInvestmentGrowth = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const investments = await prisma.investment.findMany({ where: { userId } });

    const byType = investments.reduce((acc, inv) => {
      const type = inv.assetType;
      if (!acc[type]) acc[type] = { amount: 0, currentValue: 0 };
      acc[type].amount += Number(inv.amount);
      acc[type].currentValue += Number(inv.currentValue);
      return acc;
    }, {} as Record<string, { amount: number; currentValue: number }>);

    const totalInvested = investments.reduce((sum, inv) => sum + Number(inv.amount), 0);
    const totalCurrentValue = investments.reduce((sum, inv) => sum + Number(inv.currentValue), 0);
    const totalReturn = totalInvested > 0 ? ((totalCurrentValue - totalInvested) / totalInvested) * 100 : 0;

    res.json({
      success: true,
      data: {
        investments: investments.map(inv => ({
          ...inv,
          amount: Number(inv.amount),
          currentValue: Number(inv.currentValue),
          returnAmount: Number(inv.currentValue) - Number(inv.amount),
          returnPercent: Number(inv.amount) > 0 ? ((Number(inv.currentValue) - Number(inv.amount)) / Number(inv.amount)) * 100 : 0,
        })),
        byType,
        totalInvested,
        totalCurrentValue,
        totalReturn,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getBudgetUsage = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const now = new Date();
    const month = Number(req.query.month) || now.getMonth() + 1;
    const year = Number(req.query.year) || now.getFullYear();

    const budgets = await prisma.budget.findMany({
      where: { userId, month, year },
      orderBy: { category: 'asc' },
    });

    const result = budgets.map(b => ({
      ...b,
      monthlyLimit: Number(b.monthlyLimit),
      currentUsage: Number(b.currentUsage),
      remaining: Math.max(0, Number(b.monthlyLimit) - Number(b.currentUsage)),
      usagePercent: Number(b.monthlyLimit) > 0 ? (Number(b.currentUsage) / Number(b.monthlyLimit)) * 100 : 0,
    }));

    res.json({ success: true, data: { budgets: result, month, year } });
  } catch (err) {
    next(err);
  }
};

export const getMonthlyComparison = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;

    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - 12);
    startDate.setDate(1);
    startDate.setHours(0, 0, 0, 0);

    const transactions = await prisma.transaction.findMany({
      where: {
        userId,
        transactionDate: { gte: startDate },
      },
      select: {
        type: true,
        amount: true,
        transactionDate: true,
      },
      orderBy: {
        transactionDate: 'asc',
      },
    });

    const monthlyMap = new Map<string, { month: string; income: number; expense: number; net: number }>();
    transactions.forEach(tx => {
      const date = new Date(tx.transactionDate);
      const key = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }); // "Mon YYYY"

      if (!monthlyMap.has(key)) {
        monthlyMap.set(key, {
          month: key,
          income: 0,
          expense: 0,
          net: 0,
        });
      }

      const val = monthlyMap.get(key)!;
      const amt = Number(tx.amount);
      if (tx.type === 'income') {
        val.income += amt;
        val.net += amt;
      } else {
        val.expense += amt;
        val.net -= amt;
      }
    });

    const data = Array.from(monthlyMap.values());

    res.json({ success: true, data: { monthly: data } });
  } catch (err) {
    next(err);
  }
};
