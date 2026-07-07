import { Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AuthRequest } from '../middleware/auth.middleware';

export const getDashboardSummary = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    // Generate queries for the last 6 months cash flow
    const cashFlowPromises = [];
    for (let i = 0; i < 6; i++) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const start = new Date(d.getFullYear(), d.getMonth(), 1);
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);
      const label = start.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

      cashFlowPromises.push(
        prisma.transaction.groupBy({
          by: ['type'],
          where: { userId, transactionDate: { gte: start, lte: end } },
          _sum: { amount: true }
        }).then(res => {
          let income = 0;
          let expense = 0;
          res.forEach(item => {
            if (item.type === 'income') income = item._sum.amount || 0;
            else if (item.type === 'expense') expense = item._sum.amount || 0;
          });
          return { month: label, income, expense };
        })
      );
    }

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
      budgets,
      cashFlowDataRaw,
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
      // Recent transactions (select columns)
      prisma.transaction.findMany({
        where: { userId },
        select: {
          id: true,
          type: true,
          category: true,
          amount: true,
          note: true,
          transactionDate: true,
        },
        orderBy: { transactionDate: 'desc' },
        take: 5,
      }),
      // Upcoming subscriptions (next 7 days) (select columns)
      prisma.subscription.findMany({
        where: {
          userId,
          status: 'active',
          renewalDate: { gte: now, lte: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000) },
        },
        select: {
          id: true,
          serviceName: true,
          amount: true,
          billingCycle: true,
          renewalDate: true,
        },
        orderBy: { renewalDate: 'asc' },
        take: 5,
      }),
      // Upcoming debts (next 30 days) (select columns)
      prisma.debt.findMany({
        where: {
          userId,
          status: { not: 'paid' },
          dueDate: { gte: now, lte: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000) },
        },
        select: {
          id: true,
          title: true,
          amount: true,
          paidAmount: true,
          dueDate: true,
        },
        orderBy: { dueDate: 'asc' },
        take: 3,
      }),
      // Active savings goals (select columns)
      prisma.savingsGoal.findMany({
        where: { userId, isCompleted: false },
        select: {
          id: true,
          title: true,
          targetAmount: true,
          currentAmount: true,
          targetDate: true,
        },
        orderBy: { targetDate: 'asc' },
        take: 3,
      }),
      // Current month budgets (select columns)
      prisma.budget.findMany({
        where: { userId, month: now.getMonth() + 1, year: now.getFullYear() },
        select: {
          id: true,
          category: true,
          monthlyLimit: true,
          currentUsage: true,
        },
        orderBy: { category: 'asc' },
      }),
      // Cash flow last 6 months (6 monthly aggregates in parallel)
      Promise.all(cashFlowPromises),
    ]);

    const cashFlowData = cashFlowDataRaw.reverse();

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
