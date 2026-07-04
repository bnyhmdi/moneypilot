import { Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AuthRequest } from '../middleware/auth.middleware';
import { createError } from '../middleware/error.middleware';
export type BillingCycle = 'monthly' | 'quarterly' | 'yearly';
export type SubscriptionStatus = 'active' | 'cancelled' | 'paused';

export const getSubscriptions = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const subscriptions = await prisma.subscription.findMany({
      where: { userId: req.user!.userId },
      orderBy: { renewalDate: 'asc' },
    });
    res.json({ success: true, data: { subscriptions } });
  } catch (err) {
    next(err);
  }
};

export const createSubscription = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { serviceName, amount, billingCycle, renewalDate, category, logoUrl } = req.body;

    if (!serviceName || !amount || !billingCycle || !renewalDate) {
      throw createError('Nama layanan, jumlah, siklus tagihan, dan tanggal perpanjangan wajib diisi', 400);
    }

    const subscription = await prisma.subscription.create({
      data: {
        userId: req.user!.userId,
        serviceName,
        amount: Number(amount),
        billingCycle: billingCycle as BillingCycle,
        renewalDate: new Date(renewalDate),
        category,
        logoUrl,
      },
    });

    res.status(201).json({ success: true, message: 'Langganan berhasil ditambahkan', data: { subscription } });
  } catch (err) {
    next(err);
  }
};

export const updateSubscription = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = req.params.id as string;
    const { serviceName, amount, billingCycle, renewalDate, status, category, logoUrl } = req.body;

    const existing = await prisma.subscription.findFirst({ where: { id, userId: req.user!.userId } });
    if (!existing) throw createError('Langganan tidak ditemukan', 404);

    const subscription = await prisma.subscription.update({
      where: { id },
      data: {
        ...(serviceName && { serviceName }),
        ...(amount !== undefined && { amount: Number(amount) }),
        ...(billingCycle && { billingCycle: billingCycle as BillingCycle }),
        ...(renewalDate && { renewalDate: new Date(renewalDate) }),
        ...(status && { status: status as SubscriptionStatus }),
        ...(category !== undefined && { category }),
        ...(logoUrl !== undefined && { logoUrl }),
      },
    });

    res.json({ success: true, message: 'Langganan berhasil diperbarui', data: { subscription } });
  } catch (err) {
    next(err);
  }
};

export const deleteSubscription = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = req.params.id as string;
    const existing = await prisma.subscription.findFirst({ where: { id, userId: req.user!.userId } });
    if (!existing) throw createError('Langganan tidak ditemukan', 404);

    await prisma.subscription.delete({ where: { id } });
    res.json({ success: true, message: 'Langganan berhasil dihapus' });
  } catch (err) {
    next(err);
  }
};
