import { Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AuthRequest } from '../middleware/auth.middleware';
import { createError } from '../middleware/error.middleware';
export type AssetType = 'saham' | 'reksa_dana' | 'obligasi' | 'emas' | 'crypto' | 'deposito' | 'lainnya';

export const getInvestments = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const investments = await prisma.investment.findMany({
      where: { userId: req.user!.userId },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: { investments } });
  } catch (err) {
    next(err);
  }
};

export const createInvestment = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { assetType, assetName, amount, purchaseDate, currentValue, notes } = req.body;

    if (!assetType || !assetName || !amount || !purchaseDate) {
      throw createError('Tipe aset, nama aset, jumlah, dan tanggal pembelian wajib diisi', 400);
    }

    const investment = await prisma.investment.create({
      data: {
        userId: req.user!.userId,
        assetType: assetType as AssetType,
        assetName,
        amount: Number(amount),
        purchaseDate: new Date(purchaseDate),
        currentValue: currentValue !== undefined ? Number(currentValue) : Number(amount),
        notes,
      },
    });

    res.status(201).json({ success: true, message: 'Investasi berhasil ditambahkan', data: { investment } });
  } catch (err) {
    next(err);
  }
};

export const updateInvestment = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = req.params.id as string;
    const { assetType, assetName, amount, purchaseDate, currentValue, notes } = req.body;

    const existing = await prisma.investment.findFirst({ where: { id, userId: req.user!.userId } });
    if (!existing) throw createError('Investasi tidak ditemukan', 404);

    const investment = await prisma.investment.update({
      where: { id },
      data: {
        ...(assetType && { assetType: assetType as AssetType }),
        ...(assetName && { assetName }),
        ...(amount !== undefined && { amount: Number(amount) }),
        ...(purchaseDate && { purchaseDate: new Date(purchaseDate) }),
        ...(currentValue !== undefined && { currentValue: Number(currentValue) }),
        ...(notes !== undefined && { notes }),
      },
    });

    res.json({ success: true, message: 'Investasi berhasil diperbarui', data: { investment } });
  } catch (err) {
    next(err);
  }
};

export const deleteInvestment = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = req.params.id as string;
    const existing = await prisma.investment.findFirst({ where: { id, userId: req.user!.userId } });
    if (!existing) throw createError('Investasi tidak ditemukan', 404);

    await prisma.investment.delete({ where: { id } });
    res.json({ success: true, message: 'Investasi berhasil dihapus' });
  } catch (err) {
    next(err);
  }
};
