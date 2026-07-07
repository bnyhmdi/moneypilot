import { Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AuthRequest } from '../middleware/auth.middleware';
import { createError } from '../middleware/error.middleware';
import { generateExpensesPDF } from '../services/pdf.service';
import * as XLSX from 'xlsx';

export const getExpenses = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const {
      category, search,
      startDate, endDate,
      sortBy = 'expenseDate', sortOrder = 'desc',
      page = '1', limit = '20',
    } = req.query as Record<string, string>;

    const skip = (Number(page) - 1) * Number(limit);
    const where: any = { userId };

    if (category) where.category = category;
    if (search) where.note = { contains: search, mode: 'insensitive' };
    if (startDate || endDate) {
      where.expenseDate = {};
      if (startDate) where.expenseDate.gte = new Date(startDate);
      if (endDate) where.expenseDate.lte = new Date(endDate);
    }

    const [expenses, total] = await Promise.all([
      prisma.expense.findMany({
        where,
        select: {
          id: true,
          category: true,
          amount: true,
          note: true,
          expenseDate: true
        },
        orderBy: { [sortBy]: sortOrder },
        skip,
        take: Number(limit),
      }),
      prisma.expense.count({ where }),
    ]);

    res.json({
      success: true,
      data: {
        expenses,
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

export const getExpense = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = req.params.id as string;
    const expense = await prisma.expense.findFirst({
      where: { id, userId: req.user!.userId },
    });

    if (!expense) throw createError('Catatan pengeluaran tidak ditemukan', 404);

    res.json({ success: true, data: { expense } });
  } catch (err) {
    next(err);
  }
};

export const createExpense = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { category, amount, note, expenseDate } = req.body;

    if (!category || !amount || !expenseDate) {
      throw createError('Kategori, jumlah, dan tanggal wajib diisi', 400);
    }

    const expense = await prisma.expense.create({
      data: {
        userId,
        category,
        amount: Number(amount),
        note,
        expenseDate: new Date(expenseDate),
      },
    });

    res.status(201).json({ success: true, message: 'Catatan pengeluaran berhasil ditambahkan', data: { expense } });
  } catch (err) {
    next(err);
  }
};

export const updateExpense = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = req.params.id as string;
    const userId = req.user!.userId;
    const { category, amount, note, expenseDate } = req.body;

    const existing = await prisma.expense.findFirst({ where: { id, userId } });
    if (!existing) throw createError('Catatan pengeluaran tidak ditemukan', 404);

    const expense = await prisma.expense.update({
      where: { id },
      data: {
        ...(category && { category }),
        ...(amount !== undefined && { amount: Number(amount) }),
        ...(note !== undefined && { note }),
        ...(expenseDate && { expenseDate: new Date(expenseDate) }),
      },
    });

    res.json({ success: true, message: 'Catatan pengeluaran berhasil diperbarui', data: { expense } });
  } catch (err) {
    next(err);
  }
};

export const deleteExpense = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = req.params.id as string;
    const existing = await prisma.expense.findFirst({ where: { id, userId: req.user!.userId } });
    if (!existing) throw createError('Catatan pengeluaran tidak ditemukan', 404);

    await prisma.expense.delete({ where: { id } });

    res.json({ success: true, message: 'Catatan pengeluaran berhasil dihapus' });
  } catch (err) {
    next(err);
  }
};

export const exportExpensesPDF = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { category, search, startDate, endDate } = req.query as Record<string, string>;

    const where: any = { userId };
    if (category) where.category = category;
    if (search) {
      where.note = { contains: search };
    }
    if (startDate || endDate) {
      where.expenseDate = {};
      if (startDate) where.expenseDate.gte = new Date(startDate);
      if (endDate) where.expenseDate.lte = new Date(endDate);
    }

    const expenses = await prisma.expense.findMany({
      where,
      orderBy: { expenseDate: 'desc' },
    });

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, email: true },
    });

    if (!user) throw createError('Pengguna tidak ditemukan', 404);

    const pdfBuffer = await generateExpensesPDF(expenses, user);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=expenses.pdf');
    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
};

export const exportExpensesExcel = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { category, search, startDate, endDate } = req.query as Record<string, string>;

    const where: any = { userId };
    if (category) where.category = category;
    if (search) {
      where.note = { contains: search, mode: 'insensitive' };
    }
    if (startDate || endDate) {
      where.expenseDate = {};
      if (startDate) where.expenseDate.gte = new Date(startDate);
      if (endDate) where.expenseDate.lte = new Date(endDate);
    }

    const expenses = await prisma.expense.findMany({
      where,
      orderBy: { expenseDate: 'desc' },
    });

    const rows = expenses.map(e => ({
      'Tanggal': e.expenseDate.toISOString().split('T')[0],
      'Kategori': e.category,
      'Jumlah (Rp)': e.amount,
      'Catatan': e.note || ''
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Pengeluaran');

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=expenses.xlsx');
    res.send(buffer);
  } catch (err) {
    next(err);
  }
};
