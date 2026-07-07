import { Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AuthRequest } from '../middleware/auth.middleware';
import { createError } from '../middleware/error.middleware';
import { generateTransactionsPDF } from '../services/pdf.service';
import * as XLSX from 'xlsx';
export type TransactionType = 'income' | 'expense';

export const getTransactions = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const {
      type, category, search,
      startDate, endDate,
      sortBy = 'transactionDate', sortOrder = 'desc',
      page = '1', limit = '20',
    } = req.query as Record<string, string>;

    const skip = (Number(page) - 1) * Number(limit);
    const where: any = { userId };

    if (type) where.type = type;
    if (category) where.category = category;
    if (search) where.note = { contains: search, mode: 'insensitive' };
    if (startDate || endDate) {
      where.transactionDate = {};
      if (startDate) where.transactionDate.gte = new Date(startDate);
      if (endDate) where.transactionDate.lte = new Date(endDate);
    }

    const [transactions, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        select: {
          id: true,
          type: true,
          category: true,
          amount: true,
          note: true,
          transactionDate: true
        },
        orderBy: { [sortBy]: sortOrder },
        skip,
        take: Number(limit),
      }),
      prisma.transaction.count({ where }),
    ]);

    res.json({
      success: true,
      data: {
        transactions,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          totalPages: Math.ceil(total / Number(limit)),
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getTransaction = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = req.params.id as string;
    const transaction = await prisma.transaction.findFirst({
      where: { id, userId: req.user!.userId },
    });

    if (!transaction) throw createError('Transaksi tidak ditemukan', 404);

    res.json({ success: true, data: { transaction } });
  } catch (err) {
    next(err);
  }
};

export const syncBudgetUsage = async (userId: string, category: string, date: Date): Promise<void> => {
  const month = date.getMonth() + 1;
  const year = date.getFullYear();
  const startOfMonth = new Date(year, month - 1, 1);
  const endOfMonth = new Date(year, month, 0, 23, 59, 59);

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

  await prisma.budget.updateMany({
    where: { userId, category, month, year },
    data: { currentUsage },
  });

  // Check if budget is near/over limit and create notification
  const budget = await prisma.budget.findFirst({
    where: { userId, category, month, year },
  });

  if (budget) {
    const usagePercent = (Number(budget.currentUsage) / Number(budget.monthlyLimit)) * 100;
    if (usagePercent >= 80 && usagePercent < 100) {
      await prisma.notification.create({
        data: {
          userId,
          title: `Anggaran ${category} hampir habis`,
          message: `Anggaran ${category} Anda telah terpakai ${usagePercent.toFixed(0)}%. Sisa anggaran: Rp ${(Number(budget.monthlyLimit) - Number(budget.currentUsage)).toLocaleString('id-ID')}`,
          type: 'budget_warning',
        },
      });
    } else if (usagePercent >= 100) {
      await prisma.notification.create({
        data: {
          userId,
          title: `Anggaran ${category} habis!`,
          message: `Anggaran ${category} Anda telah melebihi batas. Pertimbangkan untuk meninjau pengeluaran Anda.`,
          type: 'budget_exceeded',
        },
      });
    }
  }
};

export const createTransaction = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { type, category, amount, note, transactionDate } = req.body;

    if (!type || !category || !amount || !transactionDate) {
      throw createError('Tipe, kategori, jumlah, dan tanggal wajib diisi', 400);
    }

    const transaction = await prisma.transaction.create({
      data: {
        userId,
        type: type as TransactionType,
        category,
        amount: Number(amount),
        note,
        transactionDate: new Date(transactionDate),
      },
    });

    // Update budget usage if it's an expense
    if (type === 'expense') {
      await syncBudgetUsage(userId, category, new Date(transactionDate));
    }

    res.status(201).json({ success: true, message: 'Transaksi berhasil ditambahkan', data: { transaction } });
  } catch (err) {
    next(err);
  }
};

export const updateTransaction = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = req.params.id as string;
    const userId = req.user!.userId;
    const { type, category, amount, note, transactionDate } = req.body;

    const existing = await prisma.transaction.findFirst({ where: { id, userId } });
    if (!existing) throw createError('Transaksi tidak ditemukan', 404);

    const transaction = await prisma.transaction.update({
      where: { id },
      data: {
        ...(type && { type: type as TransactionType }),
        ...(category && { category }),
        ...(amount !== undefined && { amount: Number(amount) }),
        ...(note !== undefined && { note }),
        ...(transactionDate && { transactionDate: new Date(transactionDate) }),
      },
    });

    // Sync old budget if it was an expense
    if (existing.type === 'expense') {
      await syncBudgetUsage(userId, existing.category, new Date(existing.transactionDate));
    }
    // Sync new budget if it is/now is an expense
    if (transaction.type === 'expense') {
      await syncBudgetUsage(userId, transaction.category, new Date(transaction.transactionDate));
    }

    res.json({ success: true, message: 'Transaksi berhasil diperbarui', data: { transaction } });
  } catch (err) {
    next(err);
  }
};

export const deleteTransaction = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = req.params.id as string;
    const existing = await prisma.transaction.findFirst({ where: { id, userId: req.user!.userId } });
    if (!existing) throw createError('Transaksi tidak ditemukan', 404);

    await prisma.transaction.delete({ where: { id } });

    // Sync budget after deletion if it was an expense
    if (existing.type === 'expense') {
      await syncBudgetUsage(req.user!.userId, existing.category, new Date(existing.transactionDate));
    }

    res.json({ success: true, message: 'Transaksi berhasil dihapus' });
  } catch (err) {
    next(err);
  }
};

export const exportTransactionsPDF = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { type, category, search, startDate, endDate } = req.query as Record<string, string>;

    const where: any = { userId };
    if (type) where.type = type;
    if (category) where.category = category;
    if (search) {
      where.note = { contains: search };
    }
    if (startDate || endDate) {
      where.transactionDate = {};
      if (startDate) where.transactionDate.gte = new Date(startDate);
      if (endDate) where.transactionDate.lte = new Date(endDate);
    }

    const transactions = await prisma.transaction.findMany({
      where,
      orderBy: { transactionDate: 'desc' },
    });

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, email: true },
    });

    if (!user) throw createError('Pengguna tidak ditemukan', 404);

    const pdfBuffer = await generateTransactionsPDF(transactions, user);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=transactions.pdf');
    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
};

export const exportTransactionsExcel = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { type, category, search, startDate, endDate } = req.query as Record<string, string>;

    const where: any = { userId };
    if (type) where.type = type;
    if (category) where.category = category;
    if (search) where.note = { contains: search, mode: 'insensitive' };
    if (startDate || endDate) {
      where.transactionDate = {};
      if (startDate) where.transactionDate.gte = new Date(startDate);
      if (endDate) where.transactionDate.lte = new Date(endDate);
    }

    const transactions = await prisma.transaction.findMany({
      where,
      orderBy: { transactionDate: 'desc' },
    });

    const rows = transactions.map(t => ({
      'Tanggal': t.transactionDate.toISOString().split('T')[0],
      'Kategori': t.category,
      'Tipe': t.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
      'Jumlah (Rp)': t.amount,
      'Catatan': t.note || ''
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Transaksi');

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=transactions.xlsx');
    res.send(buffer);
  } catch (err) {
    next(err);
  }
};
