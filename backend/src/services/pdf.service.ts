import PDFDocument = require('pdfkit');
import path = require('path');

// Helper to convert PDFKit document stream to a Buffer
const docToBuffer = (doc: PDFKit.PDFDocument): Promise<Buffer> => {
  return new Promise((resolve, reject) => {
    const chunks: any[] = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', (err) => reject(err));
  });
};

// Helper to format currency
const formatRupiah = (amount: number): string => {
  return `Rp ${Math.round(amount).toLocaleString('id-ID')}`;
};

// Helper to format date
const formatPDFDate = (dateInput: any): string => {
  const d = new Date(dateInput);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
};

// Helper to format date with time (WIB timezone GMT+7)
const formatPDFDateWithTime = (dateInput: any): string => {
  const d = new Date(dateInput);
  
  const options: Intl.DateTimeFormatOptions = {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  };
  
  const formatter = new Intl.DateTimeFormat('id-ID', options);
  const parts = formatter.formatToParts(d);
  
  const day = parts.find(p => p.type === 'day')?.value || '';
  const month = parts.find(p => p.type === 'month')?.value || '';
  const year = parts.find(p => p.type === 'year')?.value || '';
  const hour = parts.find(p => p.type === 'hour')?.value || '';
  const minute = parts.find(p => p.type === 'minute')?.value || '';
  const second = parts.find(p => p.type === 'second')?.value || '';
  
  return `${day}/${month}/${year} pukul ${hour}:${minute}:${second} WIB`;
};

// Function to draw MoneyPilot image logo from user
const drawMoneyPilotLogo = (doc: any, x: number, y: number, size: number = 100) => {
  try {
    const logoPath = path.join(__dirname, '../assets/logo-moneypilot.png');
    doc.image(logoPath, x, y, { width: size });
  } catch (err) {
    // Fallback if image load fails
    const gold = '#C5A059';
    doc.save();
    doc.translate(x, y);
    doc.circle(20, 20, 15).lineWidth(2).stroke(gold);
    doc.restore();
  }
};

// Generate Professional Transactions PDF
export const generateTransactionsPDF = async (transactions: any[], user: { name: string; email: string }): Promise<Buffer> => {
  const doc = new PDFDocument({ margin: 40, size: 'A4', bufferPages: true });
  const bufferPromise = docToBuffer(doc);

  // Calculate totals
  const totalIncome = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + Number(t.amount), 0);
  const totalExpense = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + Number(t.amount), 0);
  const netBalance = totalIncome - totalExpense;

  // 1. Draw Professional Header (Menggunakan logo lengkap dengan teks & tagline bawaan asli)
  drawMoneyPilotLogo(doc, 40, 20, 130);

  // Document Metadata Title
  doc.fillColor('#2D2A26')
    .font('Helvetica-Bold')
    .fontSize(16)
    .text('LAPORAN RIWAYAT TRANSAKSI', 40, 150, { align: 'left' });

  // User details block (Top Right aligned)
  doc.fillColor('#6B6455')
    .font('Helvetica')
    .fontSize(9)
    .text(`Pengguna: ${user.name}`, 300, 35, { align: 'right' })
    .text(`Email: ${user.email}`, 300, 48, { align: 'right' })
    .text(`Tanggal Cetak: ${formatPDFDateWithTime(new Date())}`, 300, 61, { align: 'right' });

  // Draw separator line
  doc.moveTo(40, 175).lineTo(555, 175).lineWidth(1).stroke('#E8E5DD');

  // 2. Summary Cards (Income, Expense, Balance)
  doc.font('Helvetica-Bold').fontSize(10);
  
  // Income Card
  doc.roundedRect(40, 195, 160, 60, 8).fill('#E8F5E9');
  doc.fillColor('#2E7D32').text('TOTAL PEMASUKAN', 50, 207);
  doc.fontSize(13).text(formatRupiah(totalIncome), 50, 227);

  // Expense Card
  doc.roundedRect(217, 195, 160, 60, 8).fill('#FFEBEE');
  doc.fillColor('#C62828').fontSize(10).text('TOTAL PENGELUARAN', 227, 207);
  doc.fontSize(13).text(formatRupiah(totalExpense), 227, 227);

  // Balance Card
  doc.roundedRect(395, 195, 160, 60, 8).fill('#E3F2FD');
  doc.fillColor('#1565C0').fontSize(10).text('SALDO BERSIH', 405, 207);
  doc.fontSize(13).text(formatRupiah(netBalance), 405, 227);

  // 3. Transactions Table
  const tableTop = 275;
  doc.fillColor('#2D2A26')
    .font('Helvetica-Bold')
    .fontSize(12)
    .text('Rincian Transaksi', 40, tableTop);

  let y = tableTop + 20;

  // Header Row
  doc.rect(40, y, 515, 20).fill('#F4F1EA');
  doc.fillColor('#6B6455').font('Helvetica-Bold').fontSize(9);
  doc.text('TANGGAL', 48, y + 6);
  doc.text('KATEGORI', 125, y + 6);
  doc.text('TIPE', 230, y + 6);
  doc.text('JUMLAH', 310, y + 6);
  doc.text('CATATAN', 410, y + 6);

  y += 20;
  doc.font('Helvetica').fontSize(8.5);

  // Draw transaction rows
  transactions.forEach((t, i) => {
    // Page break checking
    if (y > 750) {
      doc.addPage();
      y = 50;
      // Draw Table Header again
      doc.rect(40, y, 515, 20).fill('#F4F1EA');
      doc.fillColor('#6B6455').font('Helvetica-Bold').fontSize(9);
      doc.text('TANGGAL', 48, y + 6);
      doc.text('KATEGORI', 125, y + 6);
      doc.text('TIPE', 230, y + 6);
      doc.text('JUMLAH', 310, y + 6);
      doc.text('CATATAN', 410, y + 6);
      y += 20;
      doc.font('Helvetica').fontSize(8.5);
    }

    // Row alternating background
    if (i % 2 === 1) {
      doc.rect(40, y, 515, 20).fill('#FAF9F6');
    }

    doc.fillColor('#2D2A26');
    doc.text(formatPDFDate(t.transactionDate), 48, y + 6);
    doc.text(t.category, 125, y + 6);

    // Style income/expense type
    if (t.type === 'income') {
      doc.fillColor('#2E7D32').text('Masuk', 230, y + 6);
      doc.fillColor('#2E7D32').text(`+ ${formatRupiah(t.amount)}`, 310, y + 6);
    } else {
      doc.fillColor('#C62828').text('Keluar', 230, y + 6);
      doc.fillColor('#C62828').text(`- ${formatRupiah(t.amount)}`, 310, y + 6);
    }

    doc.fillColor('#555047').text(t.note || '-', 410, y + 6, { width: 140, height: 12, ellipsis: true });

    // Draw horizontal separator
    doc.moveTo(40, y + 20).lineTo(555, y + 20).lineWidth(0.5).stroke('#E8E5DD');
    y += 20;
  });

  // Footer page numbering
  const pages = doc.bufferedPageRange();
  for (let i = 0; i < pages.count; i++) {
    doc.switchToPage(i);
    doc.fillColor('#9E988A')
      .font('Helvetica')
      .fontSize(8)
      .text(`Halaman ${i + 1} dari ${pages.count} | MoneyPilot Professional Financial PDF Services`, 40, 805, { align: 'center' });
  }

  doc.end();
  return bufferPromise;
};

// Generate Professional Report PDF
export const generateReportPDF = async (reportData: any, user: { name: string; email: string }): Promise<Buffer> => {
  const doc = new PDFDocument({ margin: 40, size: 'A4', bufferPages: true });
  const bufferPromise = docToBuffer(doc);

  const summary = reportData.summary;
  const categories = reportData.categoryBreakdown || [];
  const budgets = reportData.budgets || [];
  const savings = reportData.savingsGoals || [];
  const investments = reportData.investments || [];

  // 1. Draw Professional Header (Menggunakan logo lengkap dengan teks & tagline bawaan asli)
  drawMoneyPilotLogo(doc, 40, 20, 130);

  // Document Metadata Title
  const periodLabel = reportData.period;
  const reportTypeStr = reportData.reportType === 'monthly' ? 'BULANAN' : reportData.reportType === 'quarterly' ? 'KUARTALAN' : 'TAHUNAN';
  
  doc.fillColor('#2D2A26')
    .font('Helvetica-Bold')
    .fontSize(15)
    .text(`LAPORAN KEUANGAN ${reportTypeStr} - ${periodLabel}`, 40, 150, { align: 'left' });

  // User details block (Top Right)
  doc.fillColor('#6B6455')
    .font('Helvetica')
    .fontSize(9)
    .text(`Pengguna: ${user.name}`, 300, 35, { align: 'right' })
    .text(`Email: ${user.email}`, 300, 48, { align: 'right' })
    .text(`Dibuat Pada: ${formatPDFDateWithTime(reportData.generatedAt || new Date())}`, 300, 61, { align: 'right' });

  // Separator
  doc.moveTo(40, 175).lineTo(555, 175).lineWidth(1).stroke('#E8E5DD');

  // 2. Summary Box Cards
  doc.font('Helvetica-Bold').fontSize(10);
  
  // Income
  doc.roundedRect(40, 195, 160, 60, 8).fill('#E8F5E9');
  doc.fillColor('#2E7D32').text('TOTAL PEMASUKAN', 50, 207);
  doc.fontSize(13).text(formatRupiah(summary.totalIncome), 50, 227);

  // Expense
  doc.roundedRect(217, 195, 160, 60, 8).fill('#FFEBEE');
  doc.fillColor('#C62828').fontSize(10).text('TOTAL PENGELUARAN', 227, 207);
  doc.fontSize(13).text(formatRupiah(summary.totalExpense), 227, 227);

  // Net Balance
  doc.roundedRect(395, 195, 160, 60, 8).fill('#E3F2FD');
  doc.fillColor('#1565C0').fontSize(10).text('SALDO BERSIH', 405, 207);
  doc.fontSize(13).text(formatRupiah(summary.netBalance), 405, 227);

  let y = 280;

  // 3. Transactions Category Breakdown Table
  if (categories.length > 0) {
    doc.fillColor('#2D2A26').font('Helvetica-Bold').fontSize(11).text('Rincian Kategori Transaksi', 40, y);
    y += 18;

    doc.rect(40, y, 515, 18).fill('#F4F1EA');
    doc.fillColor('#6B6455').font('Helvetica-Bold').fontSize(8.5);
    doc.text('KATEGORI', 48, y + 5);
    doc.text('TIPE', 220, y + 5);
    doc.text('TOTAL TRANSAKSI', 380, y + 5);
    y += 18;

    doc.font('Helvetica').fontSize(8.5);
    categories.forEach((c: any, index: number) => {
      if (index % 2 === 1) doc.rect(40, y, 515, 18).fill('#FAF9F6');
      
      doc.fillColor('#2D2A26').text(c.category, 48, y + 5);
      
      if (c.type === 'income') {
        doc.fillColor('#2E7D32').text('Pemasukan', 220, y + 5);
      } else {
        doc.fillColor('#C62828').text('Pengeluaran', 220, y + 5);
      }
      
      doc.fillColor('#2D2A26').text(formatRupiah(c.amount), 380, y + 5);
      y += 18;
    });
    y += 15;
  }

  // 4. Budget Evaluations
  if (budgets.length > 0) {
    if (y > 680) { doc.addPage(); y = 50; }
    doc.fillColor('#2D2A26').font('Helvetica-Bold').fontSize(11).text('Evaluasi Anggaran Bulanan', 40, y);
    y += 18;

    doc.rect(40, y, 515, 18).fill('#F4F1EA');
    doc.fillColor('#6B6455').font('Helvetica-Bold').fontSize(8.5);
    doc.text('KATEGORI ANGGARAN', 48, y + 5);
    doc.text('BATAS BULANAN', 200, y + 5);
    doc.text('PENGGUNAAN', 320, y + 5);
    doc.text('STATUS', 440, y + 5);
    y += 18;

    doc.font('Helvetica').fontSize(8.5);
    budgets.forEach((b: any, index: number) => {
      if (index % 2 === 1) doc.rect(40, y, 515, 18).fill('#FAF9F6');
      
      doc.fillColor('#2D2A26').text(b.category, 48, y + 5);
      doc.text(formatRupiah(b.monthlyLimit), 200, y + 5);
      doc.text(formatRupiah(b.currentUsage), 320, y + 5);

      const usagePercent = Number(b.monthlyLimit) > 0 ? (Number(b.currentUsage) / Number(b.monthlyLimit)) * 100 : 0;
      if (usagePercent >= 100) {
        doc.fillColor('#C62828').font('Helvetica-Bold').text(`Melebihi (${usagePercent.toFixed(0)}%)`, 440, y + 5);
      } else if (usagePercent >= 80) {
        doc.fillColor('#E65100').font('Helvetica-Bold').text(`Hampir Habis (${usagePercent.toFixed(0)}%)`, 440, y + 5);
      } else {
        doc.fillColor('#2E7D32').text(`Aman (${usagePercent.toFixed(0)}%)`, 440, y + 5);
      }
      doc.font('Helvetica');
      y += 18;
    });
    y += 15;
  }

  // 5. Savings Goals & Investments
  if (savings.length > 0 || investments.length > 0) {
    if (y > 660) { doc.addPage(); y = 50; }

    const startSavingsY = y;
    
    // Draw columns layout (Left side: Savings, Right side: Investments)
    if (savings.length > 0) {
      doc.fillColor('#2D2A26').font('Helvetica-Bold').fontSize(11).text('Target Tabungan', 40, y);
      y += 18;

      doc.rect(40, y, 245, 18).fill('#F4F1EA');
      doc.fillColor('#6B6455').font('Helvetica-Bold').fontSize(8);
      doc.text('TARGET', 48, y + 5);
      doc.text('TERKUMPUL / GOAL', 150, y + 5);
      y += 18;

      doc.font('Helvetica').fontSize(8);
      savings.forEach((s: any, index: number) => {
        if (index % 2 === 1) doc.rect(40, y, 245, 18).fill('#FAF9F6');
        doc.fillColor('#2D2A26').text(s.title, 48, y + 5, { width: 95, height: 10, ellipsis: true });
        doc.text(`${formatRupiah(s.currentAmount)} / ${formatRupiah(s.targetAmount)}`, 150, y + 5);
        y += 18;
      });
    }

    if (investments.length > 0) {
      let invY = startSavingsY;
      doc.fillColor('#2D2A26').font('Helvetica-Bold').fontSize(11).text('Aset Investasi', 310, invY);
      invY += 18;

      doc.rect(310, invY, 245, 18).fill('#F4F1EA');
      doc.fillColor('#6B6455').font('Helvetica-Bold').fontSize(8);
      doc.text('NAMA ASET', 318, invY + 5);
      doc.text('NILAI SAAT INI', 440, invY + 5);
      invY += 18;

      doc.font('Helvetica').fontSize(8);
      investments.forEach((inv: any, index: number) => {
        if (index % 2 === 1) doc.rect(310, invY, 245, 18).fill('#FAF9F6');
        doc.fillColor('#2D2A26').text(inv.assetName, 318, invY + 5, { width: 110, height: 10, ellipsis: true });
        doc.text(formatRupiah(inv.currentValue), 440, invY + 5);
        invY += 18;
      });

      // Align overall Y
      y = Math.max(y, invY);
    }
  }

  // Footer page numbering
  const pages = doc.bufferedPageRange();
  for (let i = 0; i < pages.count; i++) {
    doc.switchToPage(i);
    doc.fillColor('#9E988A')
      .font('Helvetica')
      .fontSize(8)
      .text(`Halaman ${i + 1} dari ${pages.count} | MoneyPilot Professional Financial Report Services`, 40, 805, { align: 'center' });
  }

  doc.end();
  return bufferPromise;
};

// Generate Professional Expenses PDF
export const generateExpensesPDF = async (expenses: any[], user: { name: string; email: string }): Promise<Buffer> => {
  const doc = new PDFDocument({ margin: 40, size: 'A4', bufferPages: true });
  const bufferPromise = docToBuffer(doc);

  const totalExpense = expenses.reduce((sum, e) => sum + Number(e.amount), 0);

  // 1. Draw Professional Header (Menggunakan logo lengkap dengan teks & tagline bawaan asli)
  drawMoneyPilotLogo(doc, 40, 20, 130);

  // Document Metadata Title
  doc.fillColor('#2D2A26')
    .font('Helvetica-Bold')
    .fontSize(16)
    .text('LAPORAN CATATAN PENGELUARAN', 40, 150, { align: 'left' });

  // User details block (Top Right aligned)
  doc.fillColor('#6B6455')
    .font('Helvetica')
    .fontSize(9)
    .text(`Pengguna: ${user.name}`, 300, 35, { align: 'right' })
    .text(`Email: ${user.email}`, 300, 48, { align: 'right' })
    .text(`Tanggal Cetak: ${formatPDFDateWithTime(new Date())}`, 300, 61, { align: 'right' });

  // Draw separator line
  doc.moveTo(40, 175).lineTo(555, 175).lineWidth(1).stroke('#E8E5DD');

  // 2. Summary Card (Only Total Expense)
  doc.font('Helvetica-Bold').fontSize(10);
  
  doc.roundedRect(40, 195, 515, 60, 8).fill('#FFEBEE');
  doc.fillColor('#C62828').text('TOTAL PENGELUARAN', 55, 207);
  doc.fontSize(14).text(formatRupiah(totalExpense), 55, 227);

  // 3. Table
  const tableTop = 280;
  doc.fillColor('#2D2A26')
    .font('Helvetica-Bold')
    .fontSize(12)
    .text('Rincian Catatan Pengeluaran', 40, tableTop);

  let y = tableTop + 20;

  // Header Row
  doc.rect(40, y, 515, 20).fill('#F4F1EA');
  doc.fillColor('#6B6455').font('Helvetica-Bold').fontSize(9);
  doc.text('TANGGAL', 48, y + 6);
  doc.text('KATEGORI', 140, y + 6);
  doc.text('JUMLAH', 260, y + 6);
  doc.text('CATATAN', 380, y + 6);

  y += 20;
  doc.font('Helvetica').fontSize(8.5);

  expenses.forEach((e, i) => {
    if (y > 750) {
      doc.addPage();
      y = 50;
      doc.rect(40, y, 515, 20).fill('#F4F1EA');
      doc.fillColor('#6B6455').font('Helvetica-Bold').fontSize(9);
      doc.text('TANGGAL', 48, y + 6);
      doc.text('KATEGORI', 140, y + 6);
      doc.text('JUMLAH', 260, y + 6);
      doc.text('CATATAN', 380, y + 6);
      y += 20;
      doc.font('Helvetica').fontSize(8.5);
    }

    if (i % 2 === 1) {
      doc.rect(40, y, 515, 20).fill('#FAF9F6');
    }

    doc.fillColor('#2D2A26');
    doc.text(formatPDFDate(e.expenseDate), 48, y + 6);
    doc.text(e.category, 140, y + 6);
    doc.fillColor('#C62828').text(`- ${formatRupiah(e.amount)}`, 260, y + 6);
    doc.fillColor('#555047').text(e.note || '-', 380, y + 6, { width: 170, height: 12, ellipsis: true });

    doc.moveTo(40, y + 20).lineTo(555, y + 20).lineWidth(0.5).stroke('#E8E5DD');
    y += 20;
  });

  // Footer page numbering
  const pages = doc.bufferedPageRange();
  for (let i = 0; i < pages.count; i++) {
    doc.switchToPage(i);
    doc.fillColor('#9E988A')
      .font('Helvetica')
      .fontSize(8)
      .text(`Halaman ${i + 1} dari ${pages.count} | MoneyPilot Professional Financial Expense PDF Services`, 40, 805, { align: 'center' });
  }

  doc.end();
  return bufferPromise;
};

// Generate Professional Business/Shop Report PDF
export const generateBusinessReportPDF = async (
  data: { orders: any[]; expenses: any[]; summary: any },
  user: { name: string; email: string }
): Promise<Buffer> => {
  const doc = new PDFDocument({ margin: 40, size: 'A4', bufferPages: true });
  const bufferPromise = docToBuffer(doc);

  // 1. Draw Professional Header
  drawMoneyPilotLogo(doc, 40, 20, 130);

  // Document Metadata Title
  doc.fillColor('#2D2A26')
    .font('Helvetica-Bold')
    .fontSize(16)
    .text('LAPORAN KEUANGAN USAHA (SHOP REPORT)', 40, 150, { align: 'left' });

  // User details block (Top Right aligned)
  doc.fillColor('#6B6455')
    .font('Helvetica')
    .fontSize(9)
    .text(`Pengguna: ${user.name}`, 300, 35, { align: 'right' })
    .text(`Email: ${user.email}`, 300, 48, { align: 'right' })
    .text(`Tanggal Cetak: ${formatPDFDateWithTime(new Date())}`, 300, 61, { align: 'right' });

  // Draw separator line
  doc.moveTo(40, 175).lineTo(555, 175).lineWidth(1).stroke('#E8E5DD');

  let y = 195;

  // 2. Orders Table (Pesanan Masuk)
  doc.fillColor('#2D2A26')
    .font('Helvetica-Bold')
    .fontSize(11)
    .text('Rincian Pesanan Masuk', 40, y);

  y += 20;

  // Order Header Row
  doc.rect(40, y, 515, 20).fill('#F4F1EA');
  doc.fillColor('#6B6455').font('Helvetica-Bold').fontSize(8.5);
  doc.text('TANGGAL', 48, y + 6);
  doc.text('PRODUK', 115, y + 6);
  doc.text('CLIENT', 225, y + 6);
  doc.text('TIPE / METODE', 325, y + 6);
  doc.text('STATUS', 425, y + 6);
  doc.text('TOTAL', 495, y + 6);

  y += 20;
  doc.font('Helvetica').fontSize(8);

  if (data.orders.length === 0) {
    doc.fillColor('#8C857B').text('Tidak ada catatan pesanan masuk.', 48, y + 6);
    y += 20;
  } else {
    data.orders.forEach((o, i) => {
      if (y > 730) {
        doc.addPage();
        y = 50;
        doc.rect(40, y, 515, 20).fill('#F4F1EA');
        doc.fillColor('#6B6455').font('Helvetica-Bold').fontSize(8.5);
        doc.text('TANGGAL', 48, y + 6);
        doc.text('PRODUK', 115, y + 6);
        doc.text('CLIENT', 225, y + 6);
        doc.text('TIPE / METODE', 325, y + 6);
        doc.text('STATUS', 425, y + 6);
        doc.text('TOTAL', 495, y + 6);
        y += 20;
        doc.font('Helvetica').fontSize(8);
      }

      if (i % 2 === 1) {
        doc.rect(40, y, 515, 20).fill('#FAF9F6');
      }

      doc.fillColor('#2D2A26');
      doc.text(formatPDFDate(o.purchaseDate), 48, y + 6);
      doc.text(o.productName, 115, y + 6, { width: 105, height: 12, ellipsis: true });
      doc.text(o.clientName, 225, y + 6, { width: 95, height: 12, ellipsis: true });
      doc.text(`${o.orderType} / ${o.paymentMethod}`, 325, y + 6);
      
      const isLunas = o.paymentStatus === 'LUNAS';
      doc.fillColor(isLunas ? '#2E7D32' : '#C62828')
        .font('Helvetica-Bold')
        .text(isLunas ? 'LUNAS' : 'BELUM LUNAS', 425, y + 6);

      doc.fillColor('#2D2A26')
        .font('Helvetica')
        .text(formatRupiah(o.price), 495, y + 6);

      doc.moveTo(40, y + 20).lineTo(555, y + 20).lineWidth(0.5).stroke('#E8E5DD');
      y += 20;
    });
  }

  y += 15;

  // 3. Expenses Table (Pengeluaran Usaha)
  if (y > 700) {
    doc.addPage();
    y = 50;
  }

  doc.fillColor('#2D2A26')
    .font('Helvetica-Bold')
    .fontSize(11)
    .text('Rincian Pengeluaran Usaha', 40, y);

  y += 20;

  // Expense Header Row
  doc.rect(40, y, 515, 20).fill('#F4F1EA');
  doc.fillColor('#6B6455').font('Helvetica-Bold').fontSize(8.5);
  doc.text('TANGGAL', 48, y + 6);
  doc.text('KATEGORI', 140, y + 6);
  doc.text('CATATAN', 260, y + 6);
  doc.text('JUMLAH', 475, y + 6);

  y += 20;
  doc.font('Helvetica').fontSize(8);

  if (data.expenses.length === 0) {
    doc.fillColor('#8C857B').text('Tidak ada catatan pengeluaran usaha.', 48, y + 6);
    y += 20;
  } else {
    data.expenses.forEach((e, i) => {
      if (y > 730) {
        doc.addPage();
        y = 50;
        doc.rect(40, y, 515, 20).fill('#F4F1EA');
        doc.fillColor('#6B6455').font('Helvetica-Bold').fontSize(8.5);
        doc.text('TANGGAL', 48, y + 6);
        doc.text('KATEGORI', 140, y + 6);
        doc.text('CATATAN', 260, y + 6);
        doc.text('JUMLAH', 475, y + 6);
        y += 20;
        doc.font('Helvetica').fontSize(8);
      }

      if (i % 2 === 1) {
        doc.rect(40, y, 515, 20).fill('#FAF9F6');
      }

      doc.fillColor('#2D2A26');
      doc.text(formatPDFDate(e.expenseDate), 48, y + 6);
      doc.text(e.category, 140, y + 6);
      doc.text(e.notes || '-', 260, y + 6, { width: 200, height: 12, ellipsis: true });
      doc.fillColor('#C62828')
        .text(`- ${formatRupiah(e.amount)}`, 475, y + 6);

      doc.moveTo(40, y + 20).lineTo(555, y + 20).lineWidth(0.5).stroke('#E8E5DD');
      y += 20;
    });
  }

  y += 20;

  // 4. Recapitulation Shaded Card (Summary Block) placed at the bottom
  // Ensure enough height (needs approx 150pt)
  if (y > 640) {
    doc.addPage();
    y = 50;
  }

  doc.fillColor('#2D2A26')
    .font('Helvetica-Bold')
    .fontSize(11)
    .text('Ringkasan Rekapitulasi Keuangan Usaha', 40, y);

  y += 15;

  // Shaded grey vertical container box
  doc.roundedRect(40, y, 515, 125, 12).fill('#F4F1EA');

  doc.font('Helvetica-Bold').fontSize(10);

  // Line 1: Omset (Kotor)
  doc.fillColor('#555047').text('OMSET (PENDAPATAN KOTOR)', 60, y + 16);
  doc.fillColor('#2D2A26').text(formatRupiah(data.summary.omset), 380, y + 16, { align: 'right', width: 150 });
  doc.moveTo(60, y + 32).lineTo(535, y + 32).lineWidth(0.5).stroke('#E8E5DD');

  // Line 2: Total Piutang / Hutang Client
  doc.fillColor('#C62828').text('TOTAL PIUTANG (BELUM LUNAS)', 60, y + 42);
  doc.text(formatRupiah(data.summary.totalHutang), 380, y + 42, { align: 'right', width: 150 });
  doc.moveTo(60, y + 58).lineTo(535, y + 58).lineWidth(0.5).stroke('#E8E5DD');

  // Line 3: Total Cash / Offline
  doc.fillColor('#1565C0').text('TOTAL TRANSAKSI CASH & OFFLINE', 60, y + 68);
  doc.text(formatRupiah(data.summary.totalCash), 380, y + 68, { align: 'right', width: 150 });
  doc.moveTo(60, y + 84).lineTo(535, y + 84).lineWidth(0.5).stroke('#E8E5DD');

  // Line 4: Total Bersih (Lunas - Pengeluaran)
  doc.fillColor('#2E7D32').fontSize(11).text('TOTAL PENDAPATAN BERSIH (PROFIT)', 60, y + 96);
  doc.fontSize(11).text(formatRupiah(data.summary.totalBersih), 380, y + 96, { align: 'right', width: 150 });

  // Footer page numbering
  const pages = doc.bufferedPageRange();
  for (let i = 0; i < pages.count; i++) {
    doc.switchToPage(i);
    doc.fillColor('#9E988A')
      .font('Helvetica')
      .fontSize(8)
      .text(`Halaman ${i + 1} dari ${pages.count} | MoneyPilot Usaha Financial Services`, 40, 805, { align: 'center' });
  }

  doc.end();
  return bufferPromise;
};

