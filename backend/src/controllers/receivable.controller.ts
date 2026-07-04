import { Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AuthRequest } from '../middleware/auth.middleware';
import { createError } from '../middleware/error.middleware';
export type ReceivableStatus = 'unpaid' | 'partial' | 'paid';

export const getReceivables = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const receivables = await prisma.receivable.findMany({
      where: { userId: req.user!.userId },
      orderBy: [{ status: 'asc' }, { dueDate: 'asc' }],
    });
    res.json({ success: true, data: { receivables } });
  } catch (err) {
    next(err);
  }
};

export const createReceivable = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { borrowerName, amount, dueDate, notes } = req.body;

    if (!borrowerName || !amount) {
      throw createError('Nama peminjam dan jumlah wajib diisi', 400);
    }

    const receivable = await prisma.receivable.create({
      data: {
        userId: req.user!.userId,
        borrowerName,
        amount: Number(amount),
        ...(dueDate && { dueDate: new Date(dueDate) }),
        notes,
      },
    });

    res.status(201).json({ success: true, message: 'Piutang berhasil ditambahkan', data: { receivable } });
  } catch (err) {
    next(err);
  }
};

export const updateReceivable = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = req.params.id as string;
    const { borrowerName, amount, paidAmount, dueDate, status, notes } = req.body;

    const existing = await prisma.receivable.findFirst({ where: { id, userId: req.user!.userId } });
    if (!existing) throw createError('Piutang tidak ditemukan', 404);

    const receivable = await prisma.receivable.update({
      where: { id },
      data: {
        ...(borrowerName && { borrowerName }),
        ...(amount !== undefined && { amount: Number(amount) }),
        ...(paidAmount !== undefined && { paidAmount: Number(paidAmount) }),
        ...(dueDate !== undefined && { dueDate: dueDate ? new Date(dueDate) : null }),
        ...(status && { status: status as ReceivableStatus }),
        ...(notes !== undefined && { notes }),
      },
    });

    res.json({ success: true, message: 'Piutang berhasil diperbarui', data: { receivable } });
  } catch (err) {
    next(err);
  }
};

export const deleteReceivable = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = req.params.id as string;
    const existing = await prisma.receivable.findFirst({ where: { id, userId: req.user!.userId } });
    if (!existing) throw createError('Piutang tidak ditemukan', 404);

    await prisma.receivable.delete({ where: { id } });
    res.json({ success: true, message: 'Piutang berhasil dihapus' });
  } catch (err) {
    next(err);
  }
};
