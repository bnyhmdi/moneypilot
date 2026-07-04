import PDFDocument = require('pdfkit');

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

// Function to draw MoneyPilot golden ship helm logo vector directly in PDF
const drawMoneyPilotLogo = (doc: any, x: number, y: number, size: number = 40) => {
  doc.save();
  doc.translate(x, y);
  const scale = size / 100;
  doc.scale(scale);

  const gold = '#C5A059';

  // Draw outer circle
  doc.circle(45, 50, 25).lineWidth(2).stroke(gold);
  // Draw inner circle
  doc.circle(45, 50, 7).lineWidth(1.5).stroke(gold);
  // Draw center dot
  doc.circle(45, 50, 2.5).fill(gold);

  // Draw spokes
  const angles = [0, 45, 90, 135, 180, 225, 270, 315];
  doc.lineWidth(2.5);
  angles.forEach(angle => {
    const rad = (angle * Math.PI) / 180;
    const startR = 7;
    const endR = 30;
    const x1 = 45 + startR * Math.cos(rad);
    const y1 = 50 + startR * Math.sin(rad);
    const x2 = 45 + endR * Math.cos(rad);
    const y2 = 50 + endR * Math.sin(rad);

    doc.moveTo(x1, y1).lineTo(x2, y2).stroke(gold);
    doc.circle(x2, y2, 2.2).fill(gold);
  });

  // Draw paper airplane
  doc.path('M 72,45 L 87,30 L 77,38 L 72,45 Z').fill(gold);
  doc.path('M 77,38 L 87,30 L 82,41 L 77,38 Z').fill('#B89047');

  doc.restore();
};

// Generate Professional Transactions PDF
export const generateTransactionsPDF = async (transactions: any[], user: { name: string; email: string }): Promise<Buffer> => {
  const doc = new PDFDocument({ margin: 40, size: 'A4', bufferPages: true });
  const bufferPromise = docToBuffer(doc);

  // Calculate totals
  const totalIncome = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + Number(t.amount), 0);
  const totalExpense = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + Number(t.amount), 0);
  const netBalance = totalIncome - totalExpense;

  // 1. Draw Professional Header
  drawMoneyPilotLogo(doc, 40, 40, 50);

  doc.fillColor('#2D2A26')
    .font('Helvetica-Bold')
    .fontSize(22)
    .text('MONEYPILOT', 100, 45);

  doc.fillColor('#6B6455')
    .font('Helvetica')
    .fontSize(10)
    .text('ARAHKAN KEUANGAN, CAPAI TUJUAN', 100, 70)
    .moveDown();

  // Document Metadata Title
  doc.fillColor('#2D2A26')
    .font('Helvetica-Bold')
    .fontSize(16)
    .text('LAPORAN RIWAYAT TRANSAKSI', 40, 115, { align: 'left' });

  // User details block (Top Right aligned)
  doc.fillColor('#6B6455')
    .font('Helvetica')
    .fontSize(9)
    .text(`Pengguna: ${user.name}`, 380, 45, { align: 'right' })
    .text(`Email: ${user.email}`, 380, 58, { align: 'right' })
    .text(`Tanggal Cetak: ${formatPDFDate(new Date())}`, 380, 71, { align: 'right' });

  // Draw separator line
  doc.moveTo(40, 140).lineTo(555, 140).lineWidth(1).stroke('#E8E5DD');

  // 2. Summary Cards (Income, Expense, Balance)
  doc.font('Helvetica-Bold').fontSize(10);
  
  // Income Card
  doc.roundedRect(40, 160, 160, 60, 8).fill('#E8F5E9');
  doc.fillColor('#2E7D32').text('TOTAL PEMASUKAN', 50, 172);
  doc.fontSize(13).text(formatRupiah(totalIncome), 50, 192);

  // Expense Card
  doc.roundedRect(217, 160, 160, 60, 8).fill('#FFEBEE');
  doc.fillColor('#C62828').fontSize(10).text('TOTAL PENGELUARAN', 227, 172);
  doc.fontSize(13).text(formatRupiah(totalExpense), 227, 192);

  // Balance Card
  doc.roundedRect(395, 160, 160, 60, 8).fill('#E3F2FD');
  doc.fillColor('#1565C0').fontSize(10).text('SALDO BERSIH', 405, 172);
  doc.fontSize(13).text(formatRupiah(netBalance), 405, 192);

  doc.moveDown(5);

  // 3. Transactions Table
  const tableTop = 245;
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

  // 1. Draw Professional Header
  drawMoneyPilotLogo(doc, 40, 40, 50);

  doc.fillColor('#2D2A26')
    .font('Helvetica-Bold')
    .fontSize(22)
    .text('MONEYPILOT', 100, 45);

  doc.fillColor('#6B6455')
    .font('Helvetica')
    .fontSize(10)
    .text('ARAHKAN KEUANGAN, CAPAI TUJUAN', 100, 70)
    .moveDown();

  // Document Metadata Title
  const periodLabel = reportData.period;
  const reportTypeStr = reportData.reportType === 'monthly' ? 'BULANAN' : reportData.reportType === 'quarterly' ? 'KUARTALAN' : 'TAHUNAN';
  
  doc.fillColor('#2D2A26')
    .font('Helvetica-Bold')
    .fontSize(15)
    .text(`LAPORAN KEUANGAN ${reportTypeStr} - ${periodLabel}`, 40, 115, { align: 'left' });

  // User details block (Top Right)
  doc.fillColor('#6B6455')
    .font('Helvetica')
    .fontSize(9)
    .text(`Pengguna: ${user.name}`, 380, 45, { align: 'right' })
    .text(`Email: ${user.email}`, 380, 58, { align: 'right' })
    .text(`Dibuat Pada: ${formatPDFDate(reportData.generatedAt || new Date())}`, 380, 71, { align: 'right' });

  // Separator
  doc.moveTo(40, 138).lineTo(555, 138).lineWidth(1).stroke('#E8E5DD');

  // 2. Summary Box Cards
  doc.font('Helvetica-Bold').fontSize(10);
  
  // Income
  doc.roundedRect(40, 155, 160, 60, 8).fill('#E8F5E9');
  doc.fillColor('#2E7D32').text('TOTAL PEMASUKAN', 50, 167);
  doc.fontSize(13).text(formatRupiah(summary.totalIncome), 50, 187);

  // Expense
  doc.roundedRect(217, 155, 160, 60, 8).fill('#FFEBEE');
  doc.fillColor('#C62828').fontSize(10).text('TOTAL PENGELUARAN', 227, 167);
  doc.fontSize(13).text(formatRupiah(summary.totalExpense), 227, 187);

  // Net Balance
  doc.roundedRect(395, 155, 160, 60, 8).fill('#E3F2FD');
  doc.fillColor('#1565C0').fontSize(10).text('SALDO BERSIH', 405, 167);
  doc.fontSize(13).text(formatRupiah(summary.netBalance), 405, 187);

  let y = 235;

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

  // 1. Draw Professional Header
  drawMoneyPilotLogo(doc, 40, 40, 50);

  doc.fillColor('#2D2A26')
    .font('Helvetica-Bold')
    .fontSize(22)
    .text('MONEYPILOT', 100, 45);

  doc.fillColor('#6B6455')
    .font('Helvetica')
    .fontSize(10)
    .text('ARAHKAN KEUANGAN, CAPAI TUJUAN', 100, 70)
    .moveDown();

  // Document Metadata Title
  doc.fillColor('#2D2A26')
    .font('Helvetica-Bold')
    .fontSize(16)
    .text('LAPORAN CATATAN PENGELUARAN', 40, 115, { align: 'left' });

  // User details block (Top Right aligned)
  doc.fillColor('#6B6455')
    .font('Helvetica')
    .fontSize(9)
    .text(`Pengguna: ${user.name}`, 380, 45, { align: 'right' })
    .text(`Email: ${user.email}`, 380, 58, { align: 'right' })
    .text(`Tanggal Cetak: ${formatPDFDate(new Date())}`, 380, 71, { align: 'right' });

  // Draw separator line
  doc.moveTo(40, 140).lineTo(555, 140).lineWidth(1).stroke('#E8E5DD');

  // 2. Summary Card (Only Total Expense)
  doc.font('Helvetica-Bold').fontSize(10);
  
  doc.roundedRect(40, 160, 515, 50, 8).fill('#FFEBEE');
  doc.fillColor('#C62828').text('TOTAL PENGELUARAN', 55, 172);
  doc.fontSize(14).text(formatRupiah(totalExpense), 55, 188);

  doc.moveDown(4);

  // 3. Table
  const tableTop = 235;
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
