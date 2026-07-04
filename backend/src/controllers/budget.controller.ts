import { Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AuthRequest } from '../middleware/auth.middleware';
import { createError } from '../middleware/error.middleware';

export const getBudgets = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const now = new Date();
    const month = Number(req.query.month) || now.getMonth() + 1;
    const year = Number(req.query.year) || now.getFullYear();

    const budgets = await prisma.budget.findMany({
      where: { userId: req.user!.userId, month, year },
      orderBy: { category: 'asc' },
    });

    res.json({ success: true, data: { budgets, month, year } });
  } catch (err) {
    next(err);
  }
};

export const createBudget = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { category, monthlyLimit, month, year } = req.body;

    if (!category || !monthlyLimit) {
      throw createError('Kategori dan batas anggaran wajib diisi', 400);
    }

    const now = new Date();
    const budgetMonth = month || now.getMonth() + 1;
    const budgetYear = year || now.getFullYear();

    // Calculate current usage from transactions
    const startOfMonth = new Date(budgetYear, budgetMonth - 1, 1);
    const endOfMonth = new Date(budgetYear, budgetMonth, 0, 23, 59, 59);

    const usageResult = await prisma.transaction.aggregate({
      where: {
        userId,
        type: 'expense',
        category,
        transactionDate: { gte: startOfMonth, lte: endOfMonth },
      },
      _sum: { amount: true },
    });

    const currentUsage = usageResult._sum.amount || 0;

    const budget = await prisma.budget.create({
      data: {
        userId,
        category,
        monthlyLimit: Number(monthlyLimit),
        currentUsage,
        month: budgetMonth,
        year: budgetYear,
      },
    });

    res.status(201).json({ success: true, message: 'Anggaran berhasil ditambahkan', data: { budget } });
  } catch (err) {
    next(err);
  }
};

export const updateBudget = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = req.params.id as string;
    const { category, monthlyLimit } = req.body;

    const existing = await prisma.budget.findFirst({ where: { id, userId: req.user!.userId } });
    if (!existing) throw createError('Anggaran tidak ditemukan', 404);

    const budget = await prisma.budget.update({
      where: { id },
      data: {
        ...(category && { category }),
        ...(monthlyLimit !== undefined && { monthlyLimit: Number(monthlyLimit) }),
      },
    });

    res.json({ success: true, message: 'Anggaran berhasil diperbarui', data: { budget } });
  } catch (err) {
    next(err);
  }
};

export const deleteBudget = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = req.params.id as string;
    const existing = await prisma.budget.findFirst({ where: { id, userId: req.user!.userId } });
    if (!existing) throw createError('Anggaran tidak ditemukan', 404);

    await prisma.budget.delete({ where: { id } });
    res.json({ success: true, message: 'Anggaran berhasil dihapus' });
  } catch (err) {
    next(err);
  }
};
