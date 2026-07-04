import { Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AuthRequest } from '../middleware/auth.middleware';
import { createError } from '../middleware/error.middleware';

export const checkUserSavingsReminders = async (userId: string) => {
  try {
    const activeGoals = await prisma.savingsGoal.findMany({
      where: {
        userId,
        isCompleted: false,
        reminderFrequency: {
          in: ['daily', 'weekly', 'monthly'],
        },
      },
    });

    const now = new Date();

    for (const goal of activeGoals) {
      let shouldSend = false;
      const lastSent = goal.reminderLastSent ? new Date(goal.reminderLastSent) : null;

      if (!lastSent) {
        shouldSend = true;
      } else {
        const diffMs = now.getTime() - lastSent.getTime();
        const diffDays = diffMs / (1000 * 60 * 60 * 24);

        if (goal.reminderFrequency === 'daily' && diffDays >= 1) {
          shouldSend = true;
        } else if (goal.reminderFrequency === 'weekly' && diffDays >= 7) {
          shouldSend = true;
        } else if (goal.reminderFrequency === 'monthly' && diffDays >= 30) {
          shouldSend = true;
        }
      }

      if (shouldSend) {
        await prisma.notification.create({
          data: {
            userId: goal.userId,
            title: '⏰ Pengingat Menabung',
            message: `Waktunya menabung untuk target "${goal.title}"! Target total Anda adalah Rp ${Number(goal.targetAmount).toLocaleString('id-ID')}.`,
            type: 'savings_reminder',
          },
        });

        await prisma.savingsGoal.update({
          where: { id: goal.id },
          data: { reminderLastSent: now },
        });
      }
    }
  } catch (error) {
    console.error('Error checking savings reminders:', error);
  }
};

export const getSavingsGoals = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await checkUserSavingsReminders(req.user!.userId);

    const goals = await prisma.savingsGoal.findMany({
      where: { userId: req.user!.userId },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: { goals } });
  } catch (err) {
    next(err);
  }
};

export const createSavingsGoal = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { title, description, targetAmount, currentAmount, targetDate, reminderFrequency } = req.body;

    if (!title || !targetAmount) {
      throw createError('Judul dan target tabungan wajib diisi', 400);
    }

    const goal = await prisma.savingsGoal.create({
      data: {
        userId: req.user!.userId,
        title,
        description,
        targetAmount: Number(targetAmount),
        currentAmount: currentAmount ? Number(currentAmount) : 0,
        ...(targetDate && { targetDate: new Date(targetDate) }),
        reminderFrequency: reminderFrequency || 'none',
      },
    });

    res.status(201).json({ success: true, message: 'Target tabungan berhasil ditambahkan', data: { goal } });
  } catch (err) {
    next(err);
  }
};

export const updateSavingsGoal = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = req.params.id as string;
    const { title, description, targetAmount, currentAmount, targetDate, isCompleted, reminderFrequency } = req.body;

    const existing = await prisma.savingsGoal.findFirst({ where: { id, userId: req.user!.userId } });
    if (!existing) throw createError('Target tabungan tidak ditemukan', 404);

    const goal = await prisma.savingsGoal.update({
      where: { id },
      data: {
        ...(title && { title }),
        ...(description !== undefined && { description }),
        ...(targetAmount !== undefined && { targetAmount: Number(targetAmount) }),
        ...(currentAmount !== undefined && { currentAmount: Number(currentAmount) }),
        ...(targetDate !== undefined && { targetDate: targetDate ? new Date(targetDate) : null }),
        ...(isCompleted !== undefined && { isCompleted }),
        ...(reminderFrequency !== undefined && { reminderFrequency }),
      },
    });

    // Check if goal reached and notify
    if (Number(goal.currentAmount) >= Number(goal.targetAmount) && !existing.isCompleted) {
      await prisma.notification.create({
        data: {
          userId: req.user!.userId,
          title: '🎉 Target tabungan tercapai!',
          message: `Selamat! Target tabungan "${goal.title}" telah tercapai. Anda berhasil menabung Rp ${Number(goal.targetAmount).toLocaleString('id-ID')}`,
          type: 'savings_achieved',
        },
      });
    }

    res.json({ success: true, message: 'Target tabungan berhasil diperbarui', data: { goal } });
  } catch (err) {
    next(err);
  }
};

export const deleteSavingsGoal = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = req.params.id as string;
    const existing = await prisma.savingsGoal.findFirst({ where: { id, userId: req.user!.userId } });
    if (!existing) throw createError('Target tabungan tidak ditemukan', 404);

    await prisma.savingsGoal.delete({ where: { id } });
    res.json({ success: true, message: 'Target tabungan berhasil dihapus' });
  } catch (err) {
    next(err);
  }
};
