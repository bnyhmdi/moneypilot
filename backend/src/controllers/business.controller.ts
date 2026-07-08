import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { prisma } from '../config/prisma';
import { generateBusinessReportPDF } from '../services/pdf.service';
import * as XLSX from 'xlsx';

// Calculate the rekap metrics helper
const calculateSummary = (orders: any[], expenses: any[]) => {
  const omset = orders.reduce((sum, o) => sum + Number(o.price), 0);
  const totalHutang = orders
    .filter(o => o.paymentStatus === 'BELUM_LUNAS')
    .reduce((sum, o) => sum + Number(o.price), 0);
  const totalCash = orders
    .filter(o => o.paymentMethod === 'CASH' || o.orderType === 'OFFLINE')
    .reduce((sum, o) => sum + Number(o.price), 0);
  const totalLunas = orders
    .filter(o => o.paymentStatus === 'LUNAS')
    .reduce((sum, o) => sum + Number(o.price), 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const totalBersih = totalLunas - totalExpenses;

  return { omset, totalHutang, totalCash, totalBersih };
};

// 1. Get entire business metrics & lists
export const getBusinessData = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { startDate, endDate } = req.query as Record<string, string>;

    const orderWhere: any = { userId };
    const expenseWhere: any = { userId };

    if (startDate || endDate) {
      orderWhere.purchaseDate = {};
      expenseWhere.expenseDate = {};
      if (startDate) {
        orderWhere.purchaseDate.gte = new Date(startDate);
        expenseWhere.expenseDate.gte = new Date(startDate);
      }
      if (endDate) {
        orderWhere.purchaseDate.lte = new Date(endDate);
        expenseWhere.expenseDate.lte = new Date(endDate);
      }
    }

    const [orders, expenses] = await Promise.all([
      prisma.businessOrder.findMany({
        where: orderWhere,
        orderBy: { purchaseDate: 'desc' },
      }),
      prisma.businessExpense.findMany({
        where: expenseWhere,
        orderBy: { expenseDate: 'desc' },
      }),
    ]);

    const summary = calculateSummary(orders, expenses);

    res.json({
      success: true,
      data: { orders, expenses, summary },
    });
  } catch (err) {
    next(err);
  }
};

// 2. Order CRUD
export const createOrder = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { productName, price, clientName, purchaseDate, paymentStatus, notes, orderType, paymentMethod } = req.body;

    const order = await prisma.businessOrder.create({
      data: {
        userId,
        productName,
        price: Number(price),
        clientName,
        purchaseDate: new Date(purchaseDate),
        paymentStatus,
        notes,
        orderType,
        paymentMethod,
      },
    });

    res.status(201).json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
};

export const updateOrder = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { id } = req.params;
    const { productName, price, clientName, purchaseDate, paymentStatus, notes, orderType, paymentMethod } = req.body;

    // Verify ownership
    const existing = await prisma.businessOrder.findFirst({ where: { id, userId } });
    if (!existing) {
      res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan' });
      return;
    }

    const order = await prisma.businessOrder.update({
      where: { id },
      data: {
        productName,
        price: Number(price),
        clientName,
        purchaseDate: new Date(purchaseDate),
        paymentStatus,
        notes,
        orderType,
        paymentMethod,
      },
    });

    res.json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
};

export const deleteOrder = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { id } = req.params;

    const existing = await prisma.businessOrder.findFirst({ where: { id, userId } });
    if (!existing) {
      res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan' });
      return;
    }

    await prisma.businessOrder.delete({ where: { id } });
    res.json({ success: true, message: 'Pesanan berhasil dihapus' });
  } catch (err) {
    next(err);
  }
};

// 3. Expense CRUD
export const createExpense = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { category, amount, expenseDate, notes } = req.body;

    const expense = await prisma.businessExpense.create({
      data: {
        userId,
        category,
        amount: Number(amount),
        expenseDate: new Date(expenseDate),
        notes,
      },
    });

    res.status(201).json({ success: true, data: expense });
  } catch (err) {
    next(err);
  }
};

export const updateExpense = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { id } = req.params;
    const { category, amount, expenseDate, notes } = req.body;

    const existing = await prisma.businessExpense.findFirst({ where: { id, userId } });
    if (!existing) {
      res.status(404).json({ success: false, message: 'Pengeluaran tidak ditemukan' });
      return;
    }

    const expense = await prisma.businessExpense.update({
      where: { id },
      data: {
        category,
        amount: Number(amount),
        expenseDate: new Date(expenseDate),
        notes,
      },
    });

    res.json({ success: true, data: expense });
  } catch (err) {
    next(err);
  }
};

export const deleteExpense = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { id } = req.params;

    const existing = await prisma.businessExpense.findFirst({ where: { id, userId } });
    if (!existing) {
      res.status(404).json({ success: false, message: 'Pengeluaran tidak ditemukan' });
      return;
    }

    await prisma.businessExpense.delete({ where: { id } });
    res.json({ success: true, message: 'Pengeluaran berhasil dihapus' });
  } catch (err) {
    next(err);
  }
};

// 4. Export PDF custom report
export const exportBusinessPDF = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { startDate, endDate } = req.query as Record<string, string>;

    const orderWhere: any = { userId };
    const expenseWhere: any = { userId };

    if (startDate || endDate) {
      orderWhere.purchaseDate = {};
      expenseWhere.expenseDate = {};
      if (startDate) {
        orderWhere.purchaseDate.gte = new Date(startDate);
        expenseWhere.expenseDate.gte = new Date(startDate);
      }
      if (endDate) {
        orderWhere.purchaseDate.lte = new Date(endDate);
        expenseWhere.expenseDate.lte = new Date(endDate);
      }
    }

    const [orders, expenses, user] = await Promise.all([
      prisma.businessOrder.findMany({ where: orderWhere, orderBy: { purchaseDate: 'asc' } }),
      prisma.businessExpense.findMany({ where: expenseWhere, orderBy: { expenseDate: 'asc' } }),
      prisma.user.findUnique({ where: { id: userId } }),
    ]);

    if (!user) {
      res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan' });
      return;
    }

    const summary = calculateSummary(orders, expenses);

    const pdfBuffer = await generateBusinessReportPDF({ orders, expenses, summary }, { name: user.name, email: user.email });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=MoneyPilot-Laporan-Usaha.pdf');
    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
};

// 5. Export Excel workbook containing multi-sheets
export const exportBusinessExcel = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { startDate, endDate } = req.query as Record<string, string>;

    const orderWhere: any = { userId };
    const expenseWhere: any = { userId };

    if (startDate || endDate) {
      orderWhere.purchaseDate = {};
      expenseWhere.expenseDate = {};
      if (startDate) {
        orderWhere.purchaseDate.gte = new Date(startDate);
        expenseWhere.expenseDate.gte = new Date(startDate);
      }
      if (endDate) {
        orderWhere.purchaseDate.lte = new Date(endDate);
        expenseWhere.expenseDate.lte = new Date(endDate);
      }
    }

    const [orders, expenses] = await Promise.all([
      prisma.businessOrder.findMany({ where: orderWhere, orderBy: { purchaseDate: 'desc' } }),
      prisma.businessExpense.findMany({ where: expenseWhere, orderBy: { expenseDate: 'desc' } }),
    ]);

    const summary = calculateSummary(orders, expenses);

    // Map orders
    const ordersRows = orders.map(o => ({
      'Tanggal': o.purchaseDate.toISOString().split('T')[0],
      'Nama Produk': o.productName,
      'Client / Pembeli': o.clientName,
      'Tipe Pesanan': o.orderType,
      'Metode Pembayaran': o.paymentMethod,
      'Status': o.paymentStatus,
      'Harga (Rp)': o.price,
      'Catatan': o.notes || '',
    }));

    // Map expenses
    const expensesRows = expenses.map(e => ({
      'Tanggal': e.expenseDate.toISOString().split('T')[0],
      'Kategori': e.category,
      'Jumlah (Rp)': e.amount,
      'Catatan': e.notes || '',
    }));

    // Map summary
    const summaryRows = [
      { 'Indikator Rekapitulasi Keuangan': 'OMSET (KOTOR)', 'Jumlah (Rp)': summary.omset },
      { 'Indikator Rekapitulasi Keuangan': 'TOTAL PIUTANG (BELUM LUNAS)', 'Jumlah (Rp)': summary.totalHutang },
      { 'Indikator Rekapitulasi Keuangan': 'TOTAL CASH & OFFLINE', 'Jumlah (Rp)': summary.totalCash },
      { 'Indikator Rekapitulasi Keuangan': 'TOTAL PENDAPATAN BERSIH (PROFIT)', 'Jumlah (Rp)': summary.totalBersih },
    ];

    const workbook = XLSX.utils.book_new();

    const ordersWorksheet = XLSX.utils.json_to_sheet(ordersRows);
    XcustomHeaderStyle(ordersWorksheet);
    XLSX.utils.book_append_sheet(workbook, ordersWorksheet, 'Pesanan Masuk');

    const expensesWorksheet = XLSX.utils.json_to_sheet(expensesRows);
    XcustomHeaderStyle(expensesWorksheet);
    XLSX.utils.book_append_sheet(workbook, expensesWorksheet, 'Pengeluaran Usaha');

    const summaryWorksheet = XLSX.utils.json_to_sheet(summaryRows);
    XcustomHeaderStyle(summaryWorksheet);
    XLSX.utils.book_append_sheet(workbook, summaryWorksheet, 'Ringkasan Usaha');

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=MoneyPilot-Laporan-Usaha.xlsx');
    res.send(buffer);
  } catch (err) {
    next(err);
  }
};

// Simple helper to adjust column width in sheets
function XcustomHeaderStyle(ws: XLSX.WorkSheet) {
  const range = XLSX.utils.decode_range(ws['!ref'] || 'A1:A1');
  const cols: any[] = [];
  for (let c = range.s.c; c <= range.e.c; ++c) {
    cols.push({ wch: 22 });
  }
  ws['!cols'] = cols;
}
