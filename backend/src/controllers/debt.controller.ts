import { Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AuthRequest } from '../middleware/auth.middleware';
import { createError } from '../middleware/error.middleware';
export type DebtStatus = 'unpaid' | 'partial' | 'paid';

export const getDebts = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const debts = await prisma.debt.findMany({
      where: { userId: req.user!.userId },
      orderBy: [{ status: 'asc' }, { dueDate: 'asc' }],
    });
    res.json({ success: true, data: { debts } });
  } catch (err) {
    next(err);
  }
};

export const createDebt = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { title, creditor, amount, dueDate, notes } = req.body;

    if (!title || !amount) {
      throw createError('Judul dan jumlah hutang wajib diisi', 400);
    }

    const debt = await prisma.debt.create({
      data: {
        userId: req.user!.userId,
        title,
        creditor,
        amount: Number(amount),
        ...(dueDate && { dueDate: new Date(dueDate) }),
        notes,
      },
    });

    res.status(201).json({ success: true, message: 'Hutang berhasil ditambahkan', data: { debt } });
  } catch (err) {
    next(err);
  }
};

export const updateDebt = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = req.params.id as string;
    const { title, creditor, amount, paidAmount, dueDate, status, notes } = req.body;

    const existing = await prisma.debt.findFirst({ where: { id, userId: req.user!.userId } });
    if (!existing) throw createError('Hutang tidak ditemukan', 404);

    const debt = await prisma.debt.update({
      where: { id },
      data: {
        ...(title && { title }),
        ...(creditor !== undefined && { creditor }),
        ...(amount !== undefined && { amount: Number(amount) }),
        ...(paidAmount !== undefined && { paidAmount: Number(paidAmount) }),
        ...(dueDate !== undefined && { dueDate: dueDate ? new Date(dueDate) : null }),
        ...(status && { status: status as DebtStatus }),
        ...(notes !== undefined && { notes }),
      },
    });

    res.json({ success: true, message: 'Hutang berhasil diperbarui', data: { debt } });
  } catch (err) {
    next(err);
  }
};

export const deleteDebt = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = req.params.id as string;
    const existing = await prisma.debt.findFirst({ where: { id, userId: req.user!.userId } });
    if (!existing) throw createError('Hutang tidak ditemukan', 404);

    await prisma.debt.delete({ where: { id } });
    res.json({ success: true, message: 'Hutang berhasil dihapus' });
  } catch (err) {
    next(err);
  }
};
