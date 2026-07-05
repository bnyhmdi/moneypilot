import { Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AuthRequest } from '../middleware/auth.middleware';

export const getDashboardSummary = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    // Run all queries in parallel
    const [
      incomeResult,
      expenseResult,
      totalSavings,
      totalInvestments,
      totalDebts,
      totalReceivables,
      recentTransactions,
      upcomingSubscriptions,
      upcomingDebts,
      savingsGoals,
      cashFlowDataRaw,
      budgets,
    ] = await Promise.all([
      // Total income this month
      prisma.transaction.aggregate({
        where: { userId, type: 'income', transactionDate: { gte: startOfMonth, lte: endOfMonth } },
        _sum: { amount: true },
      }),
      // Total expense this month
      prisma.transaction.aggregate({
        where: { userId, type: 'expense', transactionDate: { gte: startOfMonth, lte: endOfMonth } },
        _sum: { amount: true },
      }),
      // Total savings (current amount across all active goals)
      prisma.savingsGoal.aggregate({ where: { userId, isCompleted: false }, _sum: { currentAmount: true } }),
      // Total investments current value
      prisma.investment.aggregate({ where: { userId }, _sum: { currentValue: true } }),
      // Total unpaid debts
      prisma.debt.aggregate({ where: { userId, status: { not: 'paid' } }, _sum: { amount: true } }),
      // Total unpaid receivables
      prisma.receivable.aggregate({ where: { userId, status: { not: 'paid' } }, _sum: { amount: true } }),
      // Recent transactions
      prisma.transaction.findMany({
        where: { userId },
        orderBy: { transactionDate: 'desc' },
        take: 5,
      }),
      // Upcoming subscriptions (next 7 days)
      prisma.subscription.findMany({
        where: {
          userId,
          status: 'active',
          renewalDate: { gte: now, lte: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000) },
        },
        orderBy: { renewalDate: 'asc' },
        take: 5,
      }),
      // Upcoming debts (next 30 days)
      prisma.debt.findMany({
        where: {
          userId,
          status: { not: 'paid' },
          dueDate: { gte: now, lte: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000) },
        },
        orderBy: { dueDate: 'asc' },
        take: 3,
      }),
      // Active savings goals
      prisma.savingsGoal.findMany({
        where: { userId, isCompleted: false },
        orderBy: { targetDate: 'asc' },
        take: 3,
      }),
      // Cash flow last 6 months (fetch transactions)
      prisma.transaction.findMany({
        where: {
          userId,
          transactionDate: {
            gte: new Date(new Date().setMonth(new Date().getMonth() - 6)),
          },
        },
        select: {
          type: true,
          amount: true,
          transactionDate: true,
        },
        orderBy: {
          transactionDate: 'asc',
        },
      }),
      // Current month budgets
      prisma.budget.findMany({
        where: { userId, month: now.getMonth() + 1, year: now.getFullYear() },
        orderBy: { category: 'asc' },
      }),
    ]);

    const cashFlowMap = new Map<string, { month: string; income: number; expense: number }>();
    cashFlowDataRaw.forEach(tx => {
      const date = new Date(tx.transactionDate);
      const key = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }); // "Mon YYYY"
      
      if (!cashFlowMap.has(key)) {
        cashFlowMap.set(key, { month: key, income: 0, expense: 0 });
      }
      
      const val = cashFlowMap.get(key)!;
      if (tx.type === 'income') {
        val.income += Number(tx.amount);
      } else {
        val.expense += Number(tx.amount);
      }
    });
    const cashFlowData = Array.from(cashFlowMap.values());

    const totalIncome = Number(incomeResult._sum.amount) || 0;
    const totalExpense = Number(expenseResult._sum.amount) || 0;
    const netBalance = totalIncome - totalExpense;

    // Calculate Financial Health Score (0-100)
    let healthScore = 50;
    const debtTotal = Number(totalDebts._sum.amount) || 0;
    const investTotal = Number(totalInvestments._sum.currentValue) || 0;

    if (totalIncome === 0 && totalExpense === 0 && debtTotal === 0 && investTotal === 0) {
      healthScore = 0;
    } else {
      if (totalIncome > 0) {
        const savingsRate = ((totalIncome - totalExpense) / totalIncome) * 100;
        if (savingsRate >= 20) healthScore += 20;
        else if (savingsRate >= 10) healthScore += 10;
        else if (savingsRate < 0) healthScore -= 20;
      }
      if (investTotal > 0) healthScore += 15;
      if (debtTotal === 0) healthScore += 15;
      else if (debtTotal < totalIncome * 3) healthScore += 5;
      healthScore = Math.max(0, Math.min(100, healthScore));
    }

    res.json({
      success: true,
      data: {
        summary: {
          totalIncome,
          totalExpense,
          netBalance,
          totalSavings: Number(totalSavings._sum.currentAmount) || 0,
          totalInvestments: investTotal,
          totalDebts: debtTotal,
          totalReceivables: Number(totalReceivables._sum.amount) || 0,
          healthScore,
        },
        recentTransactions,
        upcomingSubscriptions,
        upcomingDebts,
        savingsGoals,
        cashFlowData,
        budgets,
        month: now.getMonth() + 1,
        year: now.getFullYear(),
      },
    });
  } catch (err) {
    next(err);
  }
};
