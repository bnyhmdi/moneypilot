import { Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AuthRequest } from '../middleware/auth.middleware';

// ─────────────────────────────────────────────
// PURE RULE-BASED FINANCIAL ANALYSIS ENGINE
// No external API required — 100% computed from user data
// ─────────────────────────────────────────────

interface FinancialData {
  curIncome: number;
  curExpense: number;
  lastIncome: number;
  lastExpense: number;
  netBalance: number;
  savingsRate: number;
  expenseChangePercent: number;
  incomeChangePercent: number;
  topCategories: Array<{ category: string; amount: number }>;
  budgets: Array<{ category: string; monthlyLimit: number; currentUsage: number; usagePercent: number }>;
  savingsGoals: Array<{ name: string; targetAmount: number; currentAmount: number; monthlyContribution: number; progressPercent: number }>;
  investments: Array<{ assetName: string; assetType: string; amount: number; currentValue: number; returnPercent: number }>;
  debts: Array<{ lenderName: string; amount: number; remainingAmount: number; dueDate: Date | null; monthlyPayment: number }>;
  subscriptions: Array<{ serviceName: string; amount: number; billingCycle: string; monthlyEquivalent: number }>;
  totalInvestValue: number;
  totalInvested: number;
  totalDebt: number;
  totalMonthlySubscriptions: number;
  debtToIncomeRatio: number;
  healthScore: number;
}

function getMonthlyEquivalent(amount: number, cycle: string): number {
  if (cycle === 'yearly') return amount / 12;
  if (cycle === 'quarterly') return amount / 3;
  return amount;
}

function detectPromptType(prompt: string): string {
  const p = prompt.toLowerCase();
  if (p.includes('tabungan') || p.includes('menabung') || p.includes('rasio')) return 'savings';
  if (p.includes('pengeluaran') || p.includes('belanja') || p.includes('hemat') || p.includes('potong')) return 'expense';
  if (p.includes('investasi') || p.includes('portofolio') || p.includes('return')) return 'investment';
  if (p.includes('hutang') || p.includes('cicilan') || p.includes('pinjaman') || p.includes('lunas')) return 'debt';
  if (p.includes('anggaran') || p.includes('budget') || p.includes('batas')) return 'budget';
  if (p.includes('langganan') || p.includes('subscripsi') || p.includes('streaming')) return 'subscription';
  if (p.includes('rencana') || p.includes('target') || p.includes('3 bulan') || p.includes('6 bulan') || p.includes('tahun')) return 'plan';
  if (p.includes('perbandingan') || p.includes('bulan lalu') || p.includes('dibanding')) return 'comparison';
  if (p.includes('kondisi') || p.includes('analisis') || p.includes('kesehatan') || p.includes('keseluruhan')) return 'general';
  return 'general';
}

function formatRp(amount: number): string {
  if (amount >= 1_000_000_000) return `Rp ${(amount / 1_000_000_000).toFixed(1)} M`;
  if (amount >= 1_000_000) return `Rp ${(amount / 1_000_000).toFixed(1)} Jt`;
  if (amount >= 1_000) return `Rp ${(amount / 1_000).toFixed(0)} Rb`;
  return `Rp ${amount.toLocaleString('id-ID')}`;
}

// ─────────────────────────────────────────────
// SAVINGS ANALYSIS
// ─────────────────────────────────────────────
function analyzeSavings(d: FinancialData): string {
  const lines: string[] = [];
  lines.push('## Analisis Rasio Tabungan\n');

  if (d.curIncome === 0) {
    lines.push('Belum ada data pemasukan bulan ini. Catat pemasukan Anda terlebih dahulu untuk mendapatkan analisis akurat.');
    return lines.join('\n');
  }

  const idealSavings20 = d.curIncome * 0.2;
  const actualSavings = d.curIncome - d.curExpense;
  const gap = idealSavings20 - actualSavings;

  lines.push(`**Rasio Tabungan Saat Ini:** ${d.savingsRate.toFixed(1)}% dari pemasukan (${formatRp(actualSavings)} per bulan)`);
  lines.push(`**Standar Ideal:** 20% atau ${formatRp(idealSavings20)} per bulan`);
  lines.push('');

  // Status assessment
  if (d.savingsRate >= 20) {
    lines.push(`**Status: Sangat Baik.** Anda melampaui standar ideal 20%. Konsistensi adalah kunci — pastikan tabungan ini ditempatkan secara produktif.`);
  } else if (d.savingsRate >= 10) {
    lines.push(`**Status: Cukup.** Rasio tabungan Anda berada di 10–20%. Masih perlu tambahan ${formatRp(gap)} untuk mencapai standar ideal.`);
  } else if (d.savingsRate > 0) {
    lines.push(`**Status: Perlu Perhatian.** Rasio tabungan ${d.savingsRate.toFixed(1)}% jauh di bawah standar 20%. Risiko jangka menengah meningkat jika pola ini berlanjut.`);
  } else {
    lines.push(`**Status: Kritis.** Pengeluaran melebihi pemasukan sebesar ${formatRp(Math.abs(actualSavings))}. Kondisi ini tidak berkelanjutan.`);
  }

  lines.push('');
  lines.push('## Risiko yang Perlu Diwaspadai\n');

  if (d.savingsRate < 0) {
    lines.push('- **Risiko Tinggi** — Defisit bulanan akan menguras dana darurat atau memaksa Anda berutang untuk kebutuhan rutin.');
    lines.push('- **Risiko Likuiditas** — Tidak ada buffer jika terjadi kebutuhan mendadak seperti biaya kesehatan atau kehilangan pekerjaan.');
    lines.push('- **Risiko Psikologis** — Pola defisit berkepanjangan meningkatkan tekanan finansial dan sulit diputus tanpa intervensi aktif.');
  } else if (d.savingsRate < 10) {
    lines.push('- **Risiko Dana Darurat** — Tabungan yang rendah membuat Anda rentan terhadap kejutan finansial.');
    lines.push('- **Risiko Inflasi** — Dengan tabungan minimal, daya beli Anda akan tergerus inflasi dari tahun ke tahun.');
    lines.push('- **Risiko Pensiun** — Tidak ada akumulasi aset yang cukup untuk kebutuhan jangka panjang.');
  } else if (d.savingsRate < 20) {
    lines.push('- **Risiko Sedang** — Tabungan cukup namun belum optimal untuk target keuangan jangka panjang.');
    lines.push('- **Risiko Oportunitas** — Selisih dari standar ideal berpotensi menjadi modal investasi yang terlewat.');
  }

  if (d.savingsGoals.length > 0) {
    const atRisk = d.savingsGoals.filter(g => g.progressPercent < 30);
    if (atRisk.length > 0) {
      lines.push(`- **Risiko Target Gagal** — ${atRisk.length} target tabungan (${atRisk.map(g => g.name).join(', ')}) masih di bawah 30% dengan waktu yang mungkin terbatas.`);
    }
  }

  lines.push('');
  lines.push('## Langkah yang Harus Diambil\n');
  lines.push('1. **Terapkan metode autodebit tabungan.** Transfer sejumlah tetap ke rekening tabungan terpisah setiap tanggal gaji. Ini menghilangkan godaan untuk membelanjakan terlebih dahulu.');
  lines.push('2. **Alokasikan menggunakan Aturan 50/30/20.**');
  lines.push(`   - Kebutuhan pokok (50%): ${formatRp(d.curIncome * 0.5)}`);
  lines.push(`   - Keinginan & gaya hidup (30%): ${formatRp(d.curIncome * 0.3)}`);
  lines.push(`   - Tabungan & investasi (20%): ${formatRp(d.curIncome * 0.2)}`);
  lines.push('3. **Audit pengeluaran mingguan.** Identifikasi satu kategori yang bisa dikurangi 10–15% tanpa mengganggu kualitas hidup.');
  if (gap > 0) {
    lines.push(`4. **Tutup gap ${formatRp(gap)} secara bertahap.** Mulai dari tambah ${formatRp(gap * 0.5)} bulan ini, lalu tingkatkan setiap bulan sampai ideal.`);
  }

  lines.push('');
  lines.push('## Rekomendasi Tambahan\n');

  const recommendations = [
    `Buka rekening tabungan dengan bunga tinggi (3.5–6% per tahun) untuk menempatkan ${formatRp(actualSavings > 0 ? actualSavings : 0)} tabungan bulanan Anda.`,
    'Gunakan tantangan "No Spend Day" 2–3 hari per minggu untuk melatih kebiasaan berhemat tanpa terasa berat.',
    `Evaluasi pengeluaran langganan bulanan — total ${formatRp(d.totalMonthlySubscriptions)} yang ada bisa dipangkas jika ada layanan yang jarang dipakai.`,
  ];

  if (d.savingsGoals.length > 0) {
    const top = d.savingsGoals[0];
    const remaining = top.targetAmount - top.currentAmount;
    recommendations.push(`Fokus pada target "${top.name}" — dengan menambah ${formatRp(remaining * 0.1)} per bulan, Anda bisa mempercepat pencapaian sekitar 10%.`);
  }

  if (d.topCategories.length > 0) {
    recommendations.push(`Kurangi pengeluaran kategori "${d.topCategories[0].category}" sebesar 15% = potensi hemat ${formatRp(d.topCategories[0].amount * 0.15)} yang bisa langsung masuk tabungan.`);
  }

  recommendations.forEach((r, i) => lines.push(`- **Saran ${i + 1}:** ${r}`));

  if (d.savingsGoals.length > 0) {
    lines.push('');
    lines.push('## Progress Target Tabungan\n');
    d.savingsGoals.forEach(g => {
      const remaining = g.targetAmount - g.currentAmount;
      const monthsLeft = g.monthlyContribution > 0 ? Math.ceil(remaining / g.monthlyContribution) : null;
      lines.push(`- **${g.name}:** ${g.progressPercent.toFixed(0)}% tercapai — ${monthsLeft ? `estimasi selesai dalam ${monthsLeft} bulan` : 'kontribusi belum terdefinisi'}`);
    });
  }

  return lines.join('\n');
}

// ─────────────────────────────────────────────
// EXPENSE ANALYSIS
// ─────────────────────────────────────────────
function analyzeExpense(d: FinancialData): string {
  const lines: string[] = [];
  lines.push('## Analisis Pengeluaran\n');

  if (d.curExpense === 0) {
    lines.push('Belum ada pengeluaran tercatat bulan ini.');
    return lines.join('\n');
  }

  lines.push(`**Total Pengeluaran Bulan Ini:** ${formatRp(d.curExpense)}`);
  if (d.lastExpense > 0) {
    const sign = d.expenseChangePercent >= 0 ? '+' : '';
    lines.push(`**Perubahan vs Bulan Lalu:** ${sign}${d.expenseChangePercent.toFixed(1)}% (dari ${formatRp(d.lastExpense)} menjadi ${formatRp(d.curExpense)})`);
  }
  if (d.curIncome > 0) {
    lines.push(`**Porsi dari Pemasukan:** ${(d.curExpense / d.curIncome * 100).toFixed(1)}%`);
  }

  if (d.topCategories.length > 0) {
    lines.push('');
    lines.push('## Distribusi Kategori Terbesar\n');
    d.topCategories.forEach((c, i) => {
      const pct = d.curExpense > 0 ? (c.amount / d.curExpense * 100).toFixed(0) : '0';
      const barLen = Math.round(Number(pct) / 10);
      const bar = '█'.repeat(barLen) + '░'.repeat(10 - barLen);
      lines.push(`${i + 1}. **${c.category}** — ${formatRp(c.amount)} (${pct}%)`);
      lines.push(`   ${bar}`);
    });
  }

  const overBudget = d.budgets.filter(b => b.usagePercent > 100);
  const nearBudget = d.budgets.filter(b => b.usagePercent >= 80 && b.usagePercent <= 100);

  if (overBudget.length > 0) {
    lines.push('');
    lines.push('## Anggaran Terlampaui\n');
    overBudget.forEach(b => lines.push(`- **${b.category}:** ${formatRp(b.currentUsage)} dari limit ${formatRp(b.monthlyLimit)} (melebihi ${(b.usagePercent - 100).toFixed(0)}%)`));
  }
  if (nearBudget.length > 0) {
    lines.push('');
    lines.push('## Mendekati Batas Anggaran\n');
    nearBudget.forEach(b => lines.push(`- **${b.category}:** ${b.usagePercent.toFixed(0)}% terpakai — sisa hanya ${formatRp(b.monthlyLimit - b.currentUsage)}`));
  }

  lines.push('');
  lines.push('## Risiko yang Perlu Diwaspadai\n');

  if (d.expenseChangePercent > 20) {
    lines.push(`- **Risiko Tinggi** — Pengeluaran naik tajam ${d.expenseChangePercent.toFixed(1)}% dari bulan lalu. Jika tren ini berlanjut, rasio tabungan akan anjlok drastis.`);
  } else if (d.expenseChangePercent > 10) {
    lines.push(`- **Risiko Sedang** — Kenaikan pengeluaran ${d.expenseChangePercent.toFixed(1)}% perlu dimonitor agar tidak menjadi tren yang sulit dibalik.`);
  }

  if (overBudget.length > 0) {
    lines.push(`- **Risiko Anggaran Bocor** — ${overBudget.length} kategori melebihi batas. Tanpa koreksi, overbudget ini akan mengkikis dana tabungan dan investasi.`);
  }

  if (d.totalMonthlySubscriptions > d.curIncome * 0.1) {
    lines.push(`- **Risiko Pengeluaran Tetap Tinggi** — Langganan bulanan (${formatRp(d.totalMonthlySubscriptions)}) sudah melebihi 10% pemasukan dan sulit dikurangi tanpa keputusan aktif.`);
  }

  if (d.curExpense >= d.curIncome * 0.9) {
    lines.push('- **Risiko Margin Nol** — Pengeluaran mendekati atau melebihi pemasukan. Tidak ada ruang untuk kejadian tak terduga.');
  }

  lines.push('');
  lines.push('## Langkah yang Harus Diambil\n');
  lines.push('1. **Kategori termahal diperiksa lebih detail.** Buka riwayat transaksi dan tandai pengeluaran mana yang bisa diganti dengan alternatif lebih murah.');
  if (overBudget.length > 0) {
    lines.push(`2. **Bekukan pengeluaran non-esensial** di kategori yang sudah overbudget (${overBudget.map(b => b.category).join(', ')}) hingga akhir bulan.`);
    lines.push('3. **Revisi limit anggaran** — pastikan batas anggaran mencerminkan realita, bukan sekadar angka optimis.');
  } else {
    lines.push('2. **Tetapkan batas harian.** Hitung berapa pengeluaran harian maksimum Anda berdasarkan sisa anggaran bulan ini.');
    lines.push('3. **Tandai pengeluaran impulsif.** Setiap pembelian di luar rencana, catat alasannya. Ini meningkatkan kesadaran pola belanja.');
  }
  lines.push('4. **Evaluasi langganan bulanan.** Batalkan layanan yang tidak dipakai secara aktif — tidak ada alasan mengeluarkan uang untuk sesuatu yang diabaikan.');
  lines.push('5. **Terapkan envelope budgeting.** Alokasikan uang tunai (atau saldo terpisah) untuk tiap kategori. Ketika habis, pengeluaran di kategori itu berhenti.');

  lines.push('');
  lines.push('## Rekomendasi Penghematan\n');
  const recs: string[] = [];
  if (d.topCategories.length > 0) {
    recs.push(`Kurangi **${d.topCategories[0].category}** sebesar 15% — potensi hemat **${formatRp(d.topCategories[0].amount * 0.15)} per bulan** tanpa perubahan gaya hidup drastis.`);
  }
  if (d.topCategories.length > 1) {
    recs.push(`Tinjau pengeluaran **${d.topCategories[1].category}** — cari alternatif yang lebih terjangkau atau batasi frekuensi.`);
  }
  if (d.totalMonthlySubscriptions > 0) {
    recs.push(`Audit ${d.subscriptions.length} langganan aktif (total ${formatRp(d.totalMonthlySubscriptions)}/bulan) — batalkan minimal satu yang paling jarang digunakan.`);
  }
  recs.push('Terapkan aturan 24 jam sebelum membeli barang non-kebutuhan di atas Rp 100.000 — mayoritas pembelian impulsif dibatalkan setelah satu malam.');
  recs.push('Buat daftar belanja mingguan sebelum pergi ke toko atau buka marketplace — mengurangi overbuying hingga 20–30%.');

  recs.forEach((r, i) => lines.push(`- **Saran ${i + 1}:** ${r}`));

  return lines.join('\n');
}

// ─────────────────────────────────────────────
// INVESTMENT ANALYSIS
// ─────────────────────────────────────────────
function analyzeInvestment(d: FinancialData): string {
  const lines: string[] = [];
  lines.push('## Analisis Portofolio Investasi\n');

  if (d.investments.length === 0) {
    lines.push('Belum ada catatan investasi.\n');

    lines.push('## Risiko Tidak Berinvestasi\n');
    lines.push('- **Risiko Inflasi** — Uang yang hanya disimpan di tabungan biasa kehilangan daya beli rata-rata 3–5% per tahun akibat inflasi.');
    lines.push('- **Risiko Kemiskinan di Hari Tua** — Tanpa investasi, akumulasi aset untuk pensiun tidak akan tercapai hanya dari tabungan konvensional.');
    lines.push('- **Risiko Oportunitas** — Setiap bulan tanpa investasi adalah waktu yang tidak bisa dikembalikan untuk pertumbuhan compound interest.');
    lines.push('');

    lines.push('## Langkah Memulai Investasi\n');
    lines.push('1. **Siapkan dana darurat terlebih dahulu** — minimal 3 bulan pengeluaran rutin sebelum mengalokasikan ke investasi.');
    lines.push('2. **Tentukan profil risiko Anda** — konservatif, moderat, atau agresif — sesuaikan dengan usia dan tujuan finansial.');
    lines.push('3. **Mulai dari produk paling sederhana** sebelum beranjak ke instrumen yang lebih kompleks.');
    lines.push('4. **Investasikan secara rutin (Dollar Cost Averaging)** — tidak perlu menunggu waktu yang tepat, yang penting konsisten.');
    lines.push('');

    lines.push('## Rekomendasi Instrumen Berdasarkan Risiko\n');
    lines.push('- **Saran 1 (Konservatif):** Reksa dana pasar uang — imbal hasil 3–5% per tahun, sangat likuid, risiko rendah, cocok untuk pemula.');
    lines.push('- **Saran 2 (Konservatif):** Deposito bank — imbal hasil tetap 4–6%, dijamin LPS hingga Rp 2 M, aman untuk dana darurat kedua.');
    lines.push('- **Saran 3 (Moderat):** Reksa dana pendapatan tetap atau campuran — potensi 6–9% per tahun, cocok untuk tujuan 2–5 tahun.');
    lines.push('- **Saran 4 (Moderat):** Emas/logam mulia — lindung nilai inflasi jangka panjang, likuid, bisa dimulai dari 0.1 gram.');
    lines.push('- **Saran 5 (Agresif):** Reksa dana saham atau ETF — potensi 10–15% per tahun, cocok untuk horizon investasi lebih dari 5 tahun.');

    if (d.curIncome > 0) {
      lines.push('');
      lines.push(`**Target Alokasi Bulanan:** Idealnya ${formatRp(d.curIncome * 0.1)}–${formatRp(d.curIncome * 0.2)} per bulan (10–20% dari pemasukan ${formatRp(d.curIncome)}).`);
    }
    return lines.join('\n');
  }

  const totalReturn = d.totalInvestValue - d.totalInvested;
  const totalReturnPct = d.totalInvested > 0 ? (totalReturn / d.totalInvested * 100) : 0;

  lines.push(`**Total Modal Diinvestasikan:** ${formatRp(d.totalInvested)}`);
  lines.push(`**Total Nilai Saat Ini:** ${formatRp(d.totalInvestValue)}`);
  lines.push(`**Total Return:** ${totalReturn >= 0 ? '+' : ''}${formatRp(totalReturn)} (${totalReturnPct >= 0 ? '+' : ''}${totalReturnPct.toFixed(2)}%)`);

  lines.push('');
  lines.push('## Performa Per Aset\n');
  const positiveAssets = d.investments.filter(i => i.returnPercent >= 0);
  const negativeAssets = d.investments.filter(i => i.returnPercent < 0);

  d.investments.forEach(inv => {
    const trend = inv.returnPercent >= 0 ? 'Positif' : 'Negatif';
    lines.push(`- **${inv.assetName}** (${inv.assetType}) — ${trend} ${inv.returnPercent >= 0 ? '+' : ''}${inv.returnPercent.toFixed(1)}% — nilai kini ${formatRp(inv.currentValue)}`);
  });

  lines.push('');
  lines.push('## Risiko Portofolio\n');

  if (totalReturnPct < -10) {
    lines.push('- **Risiko Kerugian Signifikan** — Portofolio turun lebih dari 10%. Evaluasi apakah ini koreksi pasar sementara atau tanda fundamental yang memburuk.');
  }
  if (negativeAssets.length > positiveAssets.length) {
    lines.push(`- **Risiko Mayoritas Aset Merugi** — ${negativeAssets.length} dari ${d.investments.length} aset sedang dalam posisi minus. Diversifikasi perlu ditinjau ulang.`);
  }
  if (d.investments.length < 3) {
    lines.push('- **Risiko Konsentrasi** — Portofolio terlalu terpusat. Jika satu aset anjlok, dampak ke keseluruhan portofolio akan besar.');
  }
  const assetTypes = [...new Set(d.investments.map(i => i.assetType))];
  if (assetTypes.length < 2) {
    lines.push('- **Risiko Kelas Aset Tunggal** — Semua investasi berada di satu jenis instrumen. Diversifikasi lintas kelas aset mengurangi volatilitas keseluruhan.');
  }
  if (d.curIncome > 0) {
    const investRatio = (d.totalInvested / (d.curIncome * 12) * 100);
    if (investRatio < 20) {
      lines.push(`- **Risiko Alokasi Rendah** — Rasio investasi ${investRatio.toFixed(1)}% dari pemasukan tahunan masih di bawah standar ideal 20%. Pertumbuhan aset jangka panjang bisa tertinggal inflasi.`);
    }
  }

  lines.push('');
  lines.push('## Langkah yang Harus Diambil\n');

  if (negativeAssets.length > 0) {
    lines.push(`1. **Evaluasi aset bermasalah** (${negativeAssets.map(i => i.assetName).join(', ')}) — tentukan apakah tahan atau cut loss. Jangan biarkan tanpa keputusan aktif.`);
  } else {
    lines.push(`1. **Pertahankan aset terbaik** (${positiveAssets.slice(0, 2).map(i => i.assetName).join(', ')}) — pertimbangkan menambah alokasi secara bertahap.`);
  }

  lines.push('2. **Tambah diversifikasi** — masukkan setidaknya satu kelas aset berbeda untuk mengurangi risiko konsentrasi.');
  lines.push('3. **Rebalancing berkala** — setiap 6 bulan, sesuaikan komposisi portofolio agar alokasi aset kembali ke target awal.');
  lines.push('4. **Investasikan secara rutin** — alokasikan persentase tetap dari pemasukan setiap bulan, tidak peduli kondisi pasar.');

  if (totalReturnPct > 10) {
    lines.push('5. **Ambil profit sebagian** jika ada aset yang sudah naik lebih dari 20–30% — realokasikan ke aset dengan potensi lebih tinggi atau tambah dana darurat.');
  }

  lines.push('');
  lines.push('## Rekomendasi Optimasi\n');
  const optRecs: string[] = [
    `Tambahkan kelas aset yang belum ada dalam portofolio Anda untuk mencapai diversifikasi optimal (saham, obligasi, emas, atau properti).`,
    `Gunakan strategi Dollar Cost Averaging — investasikan jumlah tetap setiap bulan tanpa mencoba menebak waktu terbaik pasar.`,
    `Reinvestasikan keuntungan (dividend/bunga) untuk memaksimalkan efek compound interest jangka panjang.`,
  ];
  if (d.curIncome > 0) {
    const investRatio = (d.totalInvested / (d.curIncome * 12) * 100);
    if (investRatio < 20) {
      optRecs.push(`Tingkatkan alokasi investasi ke ${formatRp(d.curIncome * 0.15)}/bulan — saat ini rasio Anda ${investRatio.toFixed(1)}% dari pemasukan tahunan.`);
    }
  }
  optRecs.push('Pelajari reksa dana indeks sebagai opsi investasi pasif berbiaya rendah dengan diversifikasi otomatis pasar saham.');

  optRecs.forEach((r, i) => lines.push(`- **Saran ${i + 1}:** ${r}`));

  return lines.join('\n');
}

// ─────────────────────────────────────────────
// DEBT ANALYSIS
// ─────────────────────────────────────────────
function analyzeDebt(d: FinancialData): string {
  const lines: string[] = [];
  lines.push('## Analisis Hutang dan Kewajiban\n');

  if (d.debts.length === 0) {
    lines.push('**Tidak ada hutang aktif.** Kondisi keuangan Anda sangat sehat dari sisi kewajiban!');
    lines.push('');
    lines.push('## Rekomendasi untuk Mempertahankan Kondisi Bebas Hutang\n');
    lines.push('- **Saran 1:** Bangun dana darurat 3–6 bulan pengeluaran agar tidak perlu berutang saat terjadi kejadian tak terduga.');
    lines.push('- **Saran 2:** Jika di masa depan perlu kredit, pastikan cicilan bulanan tidak melebihi 30% dari pemasukan.');
    lines.push('- **Saran 3:** Hindari kartu kredit jika belum memiliki disiplin keuangan yang kuat — gunakan kartu debit sebagai gantinya.');
    lines.push('- **Saran 4:** Alokasikan kapasitas cicilan yang ada ke investasi — hasilnya jauh lebih produktif daripada membayar bunga hutang.');
    return lines.join('\n');
  }

  lines.push(`**Total Hutang Aktif:** ${formatRp(d.totalDebt)} dari ${d.debts.length} kewajiban`);
  lines.push(`**Debt-to-Income Ratio:** ${d.debtToIncomeRatio.toFixed(1)}% (${d.debtToIncomeRatio <= 15 ? 'Aman' : d.debtToIncomeRatio <= 30 ? 'Perlu Perhatian' : 'Kritis'})`);

  if (d.curIncome > 0) {
    const monthlyDebtLoad = d.debts.reduce((s, d) => s + (d.monthlyPayment || 0), 0);
    lines.push(`**Kapasitas Pelunasan Aman:** maksimal ${formatRp(d.curIncome * 0.3)} per bulan (30% dari pemasukan)`);
  }

  lines.push('');
  lines.push('## Detail Kewajiban\n');
  const now = new Date();
  d.debts.forEach(debt => {
    const daysLeft = debt.dueDate ? Math.ceil((debt.dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)) : null;
    const urgencyLabel = daysLeft !== null && daysLeft < 30 ? '[MENDESAK]' : daysLeft !== null && daysLeft < 60 ? '[Segera]' : '';
    lines.push(`- **${debt.lenderName}:** sisa ${formatRp(debt.remainingAmount)}${daysLeft !== null ? ` — jatuh tempo ${daysLeft} hari lagi ${urgencyLabel}` : ''}`);
  });

  lines.push('');
  lines.push('## Risiko yang Perlu Diwaspadai\n');

  if (d.debtToIncomeRatio > 40) {
    lines.push('- **Risiko Gagal Bayar Tinggi** — Debt-to-income di atas 40% adalah zona bahaya. Lembaga keuangan pun menilai ini sebagai profil risiko tinggi.');
    lines.push('- **Risiko Credit Score** — Gagal bayar atau terlambat akan merusak reputasi kredit Anda untuk bertahun-tahun ke depan.');
  } else if (d.debtToIncomeRatio > 20) {
    lines.push('- **Risiko Beban Keuangan** — Rasio hutang 20–40% mengurangi fleksibilitas keuangan dan kemampuan menabung secara signifikan.');
  }

  const urgentDebts = d.debts.filter(dbt => {
    const dl = dbt.dueDate ? Math.ceil((dbt.dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)) : null;
    return dl !== null && dl < 30;
  });
  if (urgentDebts.length > 0) {
    lines.push(`- **Risiko Jatuh Tempo Mendesak** — ${urgentDebts.length} hutang jatuh tempo dalam 30 hari. Keterlambatan membayar berpotensi menimbulkan denda dan bunga tambahan.`);
  }

  if (d.totalDebt > d.curIncome * 12) {
    lines.push('- **Risiko Hutang Besar** — Total hutang melebihi satu tahun pemasukan. Tanpa rencana pelunasan agresif, ini bisa menjadi beban jangka panjang.');
  }

  lines.push('');
  lines.push('## Langkah yang Harus Diambil\n');

  if (urgentDebts.length > 0) {
    lines.push(`1. **Prioritaskan hutang yang jatuh tempo segera** (${urgentDebts.map(d => d.lenderName).join(', ')}) — selesaikan dalam minggu ini.`);
  } else {
    lines.push('1. **Tetapkan urutan pelunasan** menggunakan salah satu strategi di bawah.');
  }

  lines.push('2. **Pilih strategi pelunasan yang sesuai:**');
  lines.push('   - **Metode Avalanche:** Lunasi hutang dengan bunga/biaya tertinggi terlebih dahulu — hemat total biaya paling banyak.');
  lines.push('   - **Metode Snowball:** Lunasi hutang dengan saldo terkecil dahulu — memberikan dorongan psikologis dan momentum.');
  lines.push('   - **Metode Hybrid:** Bayar minimum semua hutang, lalu alokasikan ekstra ke hutang berbunga tertinggi.');

  lines.push('3. **Hindari menambah hutang baru** hingga rasio debt-to-income turun di bawah 20%.');
  lines.push('4. **Negosiasikan restrukturisasi** jika beban terlalu berat — banyak kreditur lebih suka mengatur ulang cicilan daripada menerima gagal bayar.');

  if (d.curIncome > 0 && d.totalDebt > 0) {
    const monthsToPayoff = Math.ceil(d.totalDebt / (d.curIncome * 0.2));
    lines.push(`5. **Target pelunasan:** Dengan mengalokasikan 20% pemasukan (${formatRp(d.curIncome * 0.2)}), estimasi lunas dalam **${monthsToPayoff} bulan**.`);
  }

  lines.push('');
  lines.push('## Rekomendasi Tambahan\n');
  const debtRecs: string[] = [
    'Buat spreadsheet atau catatan sederhana untuk melacak setiap hutang, bunganya, dan progres pembayarannya — visibilitas membantu konsistensi.',
    'Alokasikan setiap bonus, THR, atau pemasukan tambahan langsung ke pelunasan hutang prioritas.',
    'Hubungi kreditur untuk mendapatkan keringanan bunga atau perpanjangan tenor jika sedang dalam kesulitan keuangan — opsi ini sering tersedia namun jarang diminta.',
    'Setelah satu hutang lunas, arahkan cicilan yang sebelumnya dipakai untuk hutang tersebut ke hutang berikutnya (debt snowball roll-over).',
  ];
  debtRecs.forEach((r, i) => lines.push(`- **Saran ${i + 1}:** ${r}`));

  return lines.join('\n');
}

// ─────────────────────────────────────────────
// BUDGET ANALYSIS
// ─────────────────────────────────────────────
function analyzeBudget(d: FinancialData): string {
  const lines: string[] = [];
  lines.push('## Evaluasi Anggaran Bulanan\n');

  if (d.budgets.length === 0) {
    lines.push('Belum ada batas anggaran yang dibuat.\n');

    lines.push('## Mengapa Anggaran Sangat Penting\n');
    lines.push('Tanpa anggaran, pengeluaran cenderung merayap naik tanpa disadari — disebut sebagai "lifestyle inflation". Anggaran bukan tentang membatasi kesenangan, melainkan tentang memberi izin pengeluaran yang terencana.');
    lines.push('');

    lines.push('## Risiko Tanpa Anggaran\n');
    lines.push('- **Risiko Pengeluaran Tak Terkendali** — Tanpa batas yang jelas, setiap kategori berpotensi terus membesar.');
    lines.push('- **Risiko Tabungan Nihil** — Banyak orang menyimpan "sisa" dari pengeluaran — hasilnya sering kali nol. Anggaran memaksa tabungan menjadi prioritas.');
    lines.push('- **Risiko Buta Finansial** — Tanpa anggaran, Anda tidak tahu ke mana uang pergi sampai sudah terlambat.');
    lines.push('');

    lines.push('## Langkah Membuat Anggaran Pertama\n');
    lines.push('1. Catat semua pengeluaran rutin bulan lalu sebagai baseline.');
    lines.push('2. Categorize: pisahkan kebutuhan, keinginan, dan kewajiban (hutang/tabungan).');
    lines.push('3. Buat batas per kategori dan masukkan ke menu Anggaran.');
    lines.push('4. Review setiap minggu — anggaran perlu dikoreksi sesuai realita.');

    if (d.curIncome > 0) {
      lines.push('');
      lines.push('## Rekomendasi Anggaran Awal Berdasarkan Pemasukan Anda\n');
      lines.push(`- **Saran 1:** Kebutuhan pokok (makan, transportasi, utilitas): ${formatRp(d.curIncome * 0.5)}`);
      lines.push(`- **Saran 2:** Gaya hidup (hiburan, makan di luar, belanja): ${formatRp(d.curIncome * 0.2)}`);
      lines.push(`- **Saran 3:** Tabungan & investasi: ${formatRp(d.curIncome * 0.2)}`);
      lines.push(`- **Saran 4:** Dana darurat/cicilan: ${formatRp(d.curIncome * 0.1)}`);
    }
    return lines.join('\n');
  }

  const overBudget = d.budgets.filter(b => b.usagePercent > 100);
  const onTrack = d.budgets.filter(b => b.usagePercent <= 80);
  const nearLimit = d.budgets.filter(b => b.usagePercent > 80 && b.usagePercent <= 100);

  lines.push(`**Ringkasan:** ${onTrack.length} kategori aman — ${nearLimit.length} mendekati batas — ${overBudget.length} terlampaui\n`);

  d.budgets.forEach(b => {
    const status = b.usagePercent > 100 ? '[LEWAT]' : b.usagePercent > 80 ? '[WASPADA]' : '[AMAN]';
    const barLen = Math.min(10, Math.round(b.usagePercent / 10));
    const bar = '█'.repeat(barLen) + '░'.repeat(10 - barLen);
    const remaining = b.monthlyLimit - b.currentUsage;
    lines.push(`**${b.category}** ${status}`);
    lines.push(`   ${bar} ${b.usagePercent.toFixed(0)}% — ${formatRp(b.currentUsage)} / ${formatRp(b.monthlyLimit)}`);
    lines.push(`   ${remaining >= 0 ? `Sisa: ${formatRp(remaining)}` : `Melebihi: ${formatRp(Math.abs(remaining))}`}`);
  });

  lines.push('');
  lines.push('## Risiko yang Perlu Diwaspadai\n');

  if (overBudget.length > d.budgets.length * 0.5) {
    lines.push(`- **Risiko Sistemik** — Lebih dari setengah anggaran Anda sudah terlampaui. Ini bukan hanya masalah satu kategori — ada pola pengeluaran yang perlu diubah secara fundamental.`);
  } else if (overBudget.length > 0) {
    lines.push(`- **Risiko Kategoris** — ${overBudget.map(b => b.category).join(', ')} melebihi batas. Overbudget di satu area sering "bocor" ke area lain jika tidak segera dikoreksi.`);
  }
  if (nearLimit.length > 0) {
    lines.push(`- **Risiko Eskalasi** — ${nearLimit.map(b => b.category).join(', ')} mendekati batas. Tanpa pengereman, kategori ini bisa menjadi overbudget sebelum akhir bulan.`);
  }

  lines.push('');
  lines.push('## Langkah yang Harus Diambil\n');

  if (overBudget.length > 0) {
    lines.push(`1. **Bekukan pengeluaran** di kategori ${overBudget.map(b => b.category).join(', ')} — tidak ada transaksi baru hingga akhir bulan.`);
    lines.push('2. **Investigasi penyebab overbudget** — apakah karena harga naik, kebutuhan berubah, atau pengeluaran impulsif?');
    lines.push('3. **Sesuaikan limit anggaran** bulan depan berdasarkan data aktual — batas yang tidak realistis tidak akan dipatuhi.');
  } else {
    lines.push('1. **Pertahankan pola saat ini** — Anda sudah berada di jalur yang benar.');
    lines.push('2. **Alihkan surplus anggaran** ke tabungan atau pelunasan hutang sebelum akhir bulan.');
  }
  lines.push(`${overBudget.length > 0 ? '4' : '3'}. **Tinjau kembali prioritas anggaran** setiap awal bulan — anggaran harus merefleksikan nilai dan tujuan Anda saat ini.`);

  lines.push('');
  lines.push('## Rekomendasi Optimasi Anggaran\n');
  const budgetRecs: string[] = [
    'Gunakan metode "Pay Yourself First" — alokasikan tabungan di awal bulan sebelum pengeluaran lainnya.',
    'Buat kategori "Dana Tak Terduga" sebesar 5–10% pemasukan — mengurangi risiko overbudget akibat pengeluaran tidak direncanakan.',
    'Review anggaran setiap minggu, bukan hanya di akhir bulan — koreksi dini lebih mudah daripada mengejar ketinggalan.',
    'Pertimbangkan menurunkan limit anggaran hiburan/gaya hidup sebesar 10% setiap bulan hingga mencapai level yang sustainable.',
  ];
  budgetRecs.forEach((r, i) => lines.push(`- **Saran ${i + 1}:** ${r}`));

  return lines.join('\n');
}

// ─────────────────────────────────────────────
// SUBSCRIPTION ANALYSIS
// ─────────────────────────────────────────────
function analyzeSubscription(d: FinancialData): string {
  const lines: string[] = [];
  lines.push('## Analisis Langganan Aktif\n');

  if (d.subscriptions.length === 0) {
    lines.push('Belum ada catatan langganan.');
    return lines.join('\n');
  }

  lines.push(`**Jumlah Langganan Aktif:** ${d.subscriptions.length} layanan`);
  lines.push(`**Total Biaya Bulanan:** ${formatRp(d.totalMonthlySubscriptions)}`);
  lines.push(`**Total Biaya Tahunan:** ${formatRp(d.totalMonthlySubscriptions * 12)}`);
  if (d.curIncome > 0) {
    const subRatio = (d.totalMonthlySubscriptions / d.curIncome * 100);
    lines.push(`**Porsi dari Pemasukan:** ${subRatio.toFixed(1)}%${subRatio > 10 ? ' — di atas batas ideal 10%' : ' — masih dalam batas wajar'}`);
  }

  lines.push('');
  lines.push('## Daftar Langganan (Terurut dari Terbesar)\n');
  const sorted = [...d.subscriptions].sort((a, b) => b.monthlyEquivalent - a.monthlyEquivalent);
  sorted.forEach((s, i) => {
    lines.push(`${i + 1}. **${s.serviceName}** — ${formatRp(s.monthlyEquivalent)}/bulan (${s.billingCycle === 'yearly' ? 'tagihan tahunan' : s.billingCycle === 'quarterly' ? 'tagihan per 3 bulan' : 'tagihan bulanan'})`);
  });

  lines.push('');
  lines.push('## Risiko yang Perlu Diwaspadai\n');

  if (d.totalMonthlySubscriptions > d.curIncome * 0.1) {
    lines.push(`- **Risiko Biaya Tetap Tinggi** — ${(d.totalMonthlySubscriptions / d.curIncome * 100).toFixed(1)}% pemasukan terkunci di biaya langganan. Biaya tetap yang tinggi mengurangi fleksibilitas keuangan secara signifikan.`);
  }

  lines.push('- **Risiko Subscription Creep** — Layanan berlangganan sering kali menaikkan harga secara berkala tanpa pemberitahuan yang mencolok. Cek apakah harga berubah dari tahun ke tahun.');
  lines.push('- **Risiko Penggunaan Rendah** — Membayar untuk layanan yang jarang dipakai adalah pemborosan murni yang mudah dicegah.');

  if (sorted.length > 0 && sorted[0].monthlyEquivalent > d.totalMonthlySubscriptions * 0.5) {
    lines.push(`- **Risiko Konsentrasi** — "${sorted[0].serviceName}" menyumbang lebih dari 50% total biaya langganan. Evaluasi apakah nilainya sebanding.`);
  }

  lines.push('');
  lines.push('## Langkah yang Harus Diambil\n');
  lines.push('1. **Audit penggunaan aktual** — untuk setiap layanan, jawab: "Saya pakai ini minimal 4x per bulan?" Jika tidak, batalkan.');
  lines.push('2. **Cari duplikasi fungsi** — apakah ada dua layanan yang melakukan hal serupa? Pilih satu saja.');
  lines.push('3. **Ganti ke paket tahunan** untuk layanan yang pasti akan terus dipakai — biasanya lebih hemat 15–30%.');
  lines.push('4. **Manfaatkan free tier atau trial** sebelum berlangganan kembali jika ada yang sempat dibatalkan.');
  lines.push('5. **Set pengingat ulang tahun langganan** — beberapa langganan tahunan diperbarui otomatis tanpa sadar.');

  lines.push('');
  lines.push('## Rekomendasi Penghematan\n');
  const subRecs: string[] = [];
  if (sorted.length > 0) {
    subRecs.push(`Evaluasi "${sorted[0].serviceName}" sebagai prioritas utama — sebagai pengeluaran terbesar, batalkan atau downgrade ke paket lebih murah jika penggunaannya tidak maksimal.`);
  }
  subRecs.push('Berbagi akun (family plan) untuk layanan streaming yang mengizinkannya — bisa memangkas biaya per orang hingga 50–70%.');
  subRecs.push('Pertimbangkan siklus "pakai sementara" — berlangganan 1–2 bulan, batalkan, lanjut nanti jika ada konten yang ingin ditonton.');
  subRecs.push(`Dengan mengurangi satu langganan terbesar, Anda bisa menghemat ${formatRp(sorted[0]?.monthlyEquivalent || 0)}/bulan atau ${formatRp((sorted[0]?.monthlyEquivalent || 0) * 12)}/tahun.`);

  subRecs.forEach((r, i) => lines.push(`- **Saran ${i + 1}:** ${r}`));

  return lines.join('\n');
}

// ─────────────────────────────────────────────
// FINANCIAL PLAN (3 MONTHS)
// ─────────────────────────────────────────────
function analyzePlan(d: FinancialData): string {
  const lines: string[] = [];
  lines.push('## Rencana Keuangan 3 Bulan ke Depan\n');

  if (d.curIncome === 0) {
    lines.push('Tambahkan data pemasukan terlebih dahulu untuk membuat rencana keuangan yang akurat.');
    return lines.join('\n');
  }

  const monthlyNet = d.curIncome - d.curExpense;
  const projected3Month = monthlyNet * 3;
  const isDeficit = monthlyNet < 0;

  lines.push(`**Kondisi Baseline:** ${isDeficit ? 'Defisit' : 'Surplus'} ${formatRp(Math.abs(monthlyNet))}/bulan`);
  lines.push(`**Rasio Tabungan Saat Ini:** ${d.savingsRate.toFixed(1)}%`);
  lines.push(`**Proyeksi Akumulasi 3 Bulan:** ${formatRp(projected3Month >= 0 ? projected3Month : 0)}`);

  lines.push('');
  lines.push('## Risiko Rencana\n');

  if (isDeficit) {
    lines.push('- **Risiko Kritis** — Kondisi defisit berarti rencana 3 bulan tidak bisa berjalan tanpa perubahan mendasar pada pengeluaran.');
    lines.push('- **Risiko Utang Spiral** — Defisit yang tidak diatasi sering ditutupi dengan pinjaman, menciptakan siklus yang makin sulit diputus.');
  } else if (d.savingsRate < 10) {
    lines.push('- **Risiko Rencana Lambat** — Surplus kecil membuat pencapaian target keuangan membutuhkan waktu lebih lama dari ideal.');
  }

  if (d.debts.length > 0) {
    lines.push(`- **Risiko Beban Hutang** — ${formatRp(d.totalDebt)} hutang aktif akan bersaing dengan rencana tabungan dan investasi untuk alokasi dana yang sama.`);
  }

  if (overBudgetExists(d)) {
    lines.push('- **Risiko Anggaran Tidak Stabil** — Ada anggaran yang sudah terlampaui saat ini. Jika tidak dikoreksi, proyeksi 3 bulan tidak akan tercapai.');
  }

  lines.push('');
  lines.push('## Rencana Aksi per Bulan\n');

  if (isDeficit) {
    lines.push('**Bulan 1 — Stabilisasi Darurat:**');
    lines.push(`- Kurangi pengeluaran minimal ${formatRp(Math.abs(monthlyNet))} agar tidak lagi defisit`);
    lines.push('- Identifikasi dan hentikan semua pengeluaran tidak esensial');
    lines.push('- Evaluasi semua langganan dan hentikan yang tidak kritis');
    lines.push('');
    lines.push('**Bulan 2 — Membangun Fondasi:**');
    lines.push('- Setelah surplus tercapai, alokasikan 50% surplus ke dana darurat');
    lines.push('- Buat anggaran yang realistis dan patuhi dengan ketat');
    lines.push('');
    lines.push('**Bulan 3 — Ekspansi Bertahap:**');
    lines.push('- Mulai investasi kecil jika dana darurat sudah terbangun minimal 1 bulan pengeluaran');
    lines.push('- Evaluasi ulang rencana dan tingkatkan target secara bertahap');
  } else {
    lines.push('**Bulan 1 — Optimasi:**');
    lines.push(`- ${overBudgetExists(d) ? 'Perbaiki anggaran yang terlampaui dan bekukan pengeluaran di kategori tersebut' : `Tingkatkan rasio tabungan 3–5% (tambah ${formatRp(d.curIncome * 0.05)} ke tabungan)`}`);
    lines.push(`- Alokasikan ${formatRp(monthlyNet * 0.5)} dari surplus ke tabungan/investasi dan ${formatRp(monthlyNet * 0.5)} sebagai cadangan`);
    lines.push('');
    lines.push('**Bulan 2 — Pertumbuhan:**');
    if (d.debts.length > 0) {
      lines.push(`- Alokasikan ekstra ${formatRp(Math.min(d.totalDebt * 0.1, monthlyNet * 0.3))} untuk mempercepat pelunasan hutang`);
    } else {
      lines.push(`- Tambah alokasi investasi sebesar ${formatRp(d.curIncome * 0.05)}`);
    }
    lines.push('- Evaluasi apakah ada pemasukan tambahan yang bisa dikembangkan');
    lines.push('');
    lines.push('**Bulan 3 — Konsolidasi:**');
    lines.push('- Review progres terhadap target tabungan yang ada');
    lines.push(`- Tingkatkan target ${d.savingsGoals.length > 0 ? 'kontribusi tabungan' : 'alokasi investasi'} minimal 10% dari bulan pertama`);
    lines.push('- Rencanakan siklus 3 bulan berikutnya dengan target yang lebih ambisius');
  }

  if (d.savingsGoals.length > 0) {
    lines.push('');
    lines.push('## Proyeksi Target Tabungan dalam 3 Bulan\n');
    d.savingsGoals.forEach(g => {
      const remaining = g.targetAmount - g.currentAmount;
      const reachable = g.monthlyContribution * 3 >= remaining;
      lines.push(`- **${g.name}:** ${reachable ? 'Target TERCAPAI dalam 3 bulan' : `Masih butuh ${formatRp(remaining - g.monthlyContribution * 3)} setelah 3 bulan`} (progress saat ini ${g.progressPercent.toFixed(0)}%)`);
    });
  }

  lines.push('');
  lines.push('## Rekomendasi Rencana Jangka Menengah\n');
  const planRecs: string[] = [
    'Buat "Laporan Keuangan Pribadi" sederhana setiap akhir bulan — bandingkan aktual vs rencana dan catat pelajarannya.',
    'Tentukan satu target finansial utama untuk 3 bulan ini agar fokus tidak terpecah (contoh: dana darurat 3 bulan, atau lunasi satu hutang).',
    `Jika kondisi memungkinkan, cari sumber pemasukan tambahan — freelance, penjualan barang bekas, atau monetisasi keterampilan — untuk mempercepat pencapaian target.`,
    'Otomatisasi sebisa mungkin: autodebit tabungan, autopay cicilan. Mengurangi keputusan manual = mengurangi risiko kelalaian.',
  ];
  if (monthlyNet > 0) {
    planRecs.push(`Dengan surplus ${formatRp(monthlyNet)}/bulan yang konsisten, dalam 12 bulan Anda bisa mengakumulasi ${formatRp(monthlyNet * 12)} — alokasikan secara strategis ke investasi dan dana darurat.`);
  }
  planRecs.forEach((r, i) => lines.push(`- **Saran ${i + 1}:** ${r}`));

  return lines.join('\n');
}

function overBudgetExists(d: FinancialData): boolean {
  return d.budgets.some(b => b.usagePercent > 100);
}

// ─────────────────────────────────────────────
// MONTH COMPARISON ANALYSIS
// ─────────────────────────────────────────────
function analyzeComparison(d: FinancialData): string {
  const lines: string[] = [];
  lines.push('## Perbandingan Bulan Ini vs Bulan Lalu\n');

  if (d.lastIncome === 0 && d.lastExpense === 0) {
    lines.push('Data bulan lalu belum tersedia. Perbandingan bisa dilakukan mulai bulan depan.');
    return lines.join('\n');
  }

  const netCurrent = d.curIncome - d.curExpense;
  const netLast = d.lastIncome - d.lastExpense;
  const netChange = netCurrent - netLast;

  lines.push('| Metrik | Bulan Lalu | Bulan Ini | Perubahan |');
  lines.push('|---|---|---|---|');
  lines.push(`| Pemasukan | ${formatRp(d.lastIncome)} | ${formatRp(d.curIncome)} | ${d.incomeChangePercent >= 0 ? '+' : ''}${d.incomeChangePercent.toFixed(1)}% |`);
  lines.push(`| Pengeluaran | ${formatRp(d.lastExpense)} | ${formatRp(d.curExpense)} | ${d.expenseChangePercent >= 0 ? '+' : ''}${d.expenseChangePercent.toFixed(1)}% |`);
  lines.push(`| Saldo Bersih | ${formatRp(netLast)} | ${formatRp(netCurrent)} | ${netChange >= 0 ? '+' : ''}${formatRp(netChange)} |`);

  lines.push('');
  lines.push('## Interpretasi Tren\n');

  if (d.expenseChangePercent > 15) {
    lines.push(`**Pengeluaran naik tajam ${d.expenseChangePercent.toFixed(1)}%.** Ini perlu investigasi segera — apakah ada pengeluaran besar yang tidak terulang, atau ini tren yang akan berlanjut?`);
  } else if (d.expenseChangePercent < -5) {
    lines.push(`**Pengeluaran berhasil dikurangi ${Math.abs(d.expenseChangePercent).toFixed(1)}%.** Identifikasi apa yang berhasil dan replikasi di bulan berikutnya.`);
  } else {
    lines.push(`**Pengeluaran relatif stabil** — perubahan ${d.expenseChangePercent >= 0 ? '+' : ''}${d.expenseChangePercent.toFixed(1)}% dalam kisaran normal.`);
  }

  if (d.incomeChangePercent > 5) {
    lines.push(`Pemasukan naik ${d.incomeChangePercent.toFixed(1)}% — pastikan kenaikan ini tidak langsung diserap pengeluaran (lifestyle inflation). Alokasikan minimal 50% kenaikan ke tabungan atau investasi.`);
  } else if (d.incomeChangePercent < -10) {
    lines.push(`Pemasukan turun ${Math.abs(d.incomeChangePercent).toFixed(1)}% — ini situasi yang perlu diantisipasi dengan mengurangi pengeluaran tidak esensial secara proporsional.`);
  }

  lines.push('');
  lines.push('## Risiko yang Teridentifikasi\n');

  if (d.expenseChangePercent > 15 && d.incomeChangePercent < 5) {
    lines.push('- **Risiko Kompresi Margin** — Pengeluaran naik lebih cepat dari pemasukan. Jika berlanjut, saldo bersih akan terus menyusut.');
  }
  if (netCurrent < netLast) {
    lines.push(`- **Risiko Penurunan Surplus** — Saldo bersih bulan ini ${formatRp(Math.abs(netChange))} lebih kecil dari bulan lalu. Periksa apakah ada pengeluaran satu kali besar atau pola yang berubah.`);
  }
  if (netCurrent < 0 && netLast > 0) {
    lines.push('- **Risiko Pembalikan ke Defisit** — Bulan lalu surplus, bulan ini defisit. Ini perubahan yang membutuhkan tindakan segera, bukan menunggu.');
  }

  lines.push('');
  lines.push('## Langkah yang Harus Diambil\n');

  if (d.expenseChangePercent > 15) {
    lines.push('1. **Investigasi kenaikan pengeluaran** — buka riwayat transaksi dan cari pengeluaran yang tidak ada bulan lalu.');
    lines.push('2. **Tentukan apakah kenaikan ini satu kali atau berulang** — jika satu kali, tidak perlu khawatir; jika berulang, perlu disesuaikan dalam anggaran.');
  } else if (d.expenseChangePercent < -5) {
    lines.push('1. **Dokumentasikan strategi yang berhasil** — apa yang Anda lakukan berbeda bulan ini?');
    lines.push('2. **Alokasikan penghematan ke tujuan produktif** — jangan biarkan surplus "menguap" begitu saja.');
  } else {
    lines.push('1. **Pertahankan konsistensi** — stabilitas pengeluaran adalah aset.');
    lines.push('2. **Cari satu area kecil untuk dioptimalkan** setiap bulan — perbaikan kecil dan konsisten lebih efektif dari perubahan besar yang tidak bertahan.');
  }

  lines.push('');
  lines.push('## Rekomendasi untuk Bulan Depan\n');
  const compRecs: string[] = [
    'Tetapkan satu target spesifik dan terukur untuk bulan depan — misalnya "kurangi pengeluaran makan di luar 20%" bukan sekadar "lebih hemat".',
    'Bandingkan pengeluaran per kategori (bukan hanya total) untuk menemukan kategori mana yang paling berfluktuasi.',
  ];
  if (d.incomeChangePercent > 5) {
    compRecs.push(`Manfaatkan kenaikan pemasukan ${d.incomeChangePercent.toFixed(1)}% ini untuk mempercepat pelunasan hutang atau menambah investasi — jangan sampai habis di pengeluaran.`);
  }
  compRecs.push('Buat catatan singkat di akhir bulan tentang kejadian keuangan yang tidak biasa — ini akan membantu interpretasi data perbandingan di masa depan.');
  compRecs.forEach((r, i) => lines.push(`- **Saran ${i + 1}:** ${r}`));

  return lines.join('\n');
}

// ─────────────────────────────────────────────
// GENERAL / OVERVIEW ANALYSIS
// ─────────────────────────────────────────────
function analyzeGeneral(d: FinancialData): string {
  const lines: string[] = [];
  lines.push('## Analisis Kondisi Keuangan Menyeluruh\n');

  if (d.curIncome === 0) {
    lines.push('Belum ada data transaksi yang cukup. Mulai catat pemasukan dan pengeluaran Anda untuk mendapatkan analisis lengkap.');
    return lines.join('\n');
  }

  // Health score calculation
  let score = 0;
  const scoreDetails: Array<{ label: string; points: number; status: 'good' | 'warning' | 'danger' | 'neutral' }> = [];

  if (d.savingsRate >= 20) { score += 25; scoreDetails.push({ label: 'Rasio tabungan ideal (≥20%)', points: 25, status: 'good' }); }
  else if (d.savingsRate >= 10) { score += 15; scoreDetails.push({ label: `Rasio tabungan cukup (${d.savingsRate.toFixed(1)}%)`, points: 15, status: 'warning' }); }
  else if (d.savingsRate >= 0) { score += 5; scoreDetails.push({ label: `Rasio tabungan rendah (${d.savingsRate.toFixed(1)}%)`, points: 5, status: 'danger' }); }
  else { scoreDetails.push({ label: 'Pengeluaran melebihi pemasukan', points: 0, status: 'danger' }); }

  if (d.budgets.length > 0) {
    const adherence = d.budgets.filter(b => b.usagePercent <= 100).length / d.budgets.length;
    if (adherence === 1) { score += 20; scoreDetails.push({ label: 'Semua anggaran terkendali', points: 20, status: 'good' }); }
    else if (adherence >= 0.7) { score += 10; scoreDetails.push({ label: `${(adherence * 100).toFixed(0)}% anggaran terkendali`, points: 10, status: 'warning' }); }
    else { scoreDetails.push({ label: 'Banyak anggaran terlampaui', points: 0, status: 'danger' }); }
  } else {
    score += 5;
    scoreDetails.push({ label: 'Belum ada anggaran dibuat', points: 5, status: 'neutral' });
  }

  if (d.debtToIncomeRatio <= 15) { score += 20; scoreDetails.push({ label: 'Rasio hutang aman (≤15%)', points: 20, status: 'good' }); }
  else if (d.debtToIncomeRatio <= 30) { score += 10; scoreDetails.push({ label: `Rasio hutang moderat (${d.debtToIncomeRatio.toFixed(0)}%)`, points: 10, status: 'warning' }); }
  else { scoreDetails.push({ label: `Rasio hutang tinggi (${d.debtToIncomeRatio.toFixed(0)}%)`, points: 0, status: 'danger' }); }

  if (d.investments.length >= 3) { score += 20; scoreDetails.push({ label: 'Portofolio investasi terdiversifikasi', points: 20, status: 'good' }); }
  else if (d.investments.length > 0) { score += 10; scoreDetails.push({ label: 'Ada investasi, perlu diversifikasi', points: 10, status: 'warning' }); }
  else { scoreDetails.push({ label: 'Belum ada investasi', points: 0, status: 'neutral' }); }

  if (d.savingsGoals.length > 0) { score += 15; scoreDetails.push({ label: 'Memiliki target tabungan terstruktur', points: 15, status: 'good' }); }
  else { scoreDetails.push({ label: 'Belum ada target tabungan', points: 0, status: 'neutral' }); }

  const healthLabel = score >= 80 ? 'Sangat Sehat' : score >= 60 ? 'Sehat' : score >= 40 ? 'Perlu Perhatian' : 'Kritis';

  lines.push(`**Skor Kesehatan Keuangan: ${score}/100 — ${healthLabel}**\n`);

  lines.push('## Penilaian Per Komponen\n');
  scoreDetails.forEach(s => {
    const prefix = s.status === 'good' ? '[Baik]' : s.status === 'warning' ? '[Perhatian]' : s.status === 'danger' ? '[Kritis]' : '[Informasi]';
    lines.push(`- ${prefix} **${s.label}** — ${s.points} poin`);
  });

  lines.push('');
  lines.push('## Posisi Keuangan Saat Ini\n');
  lines.push(`- Pemasukan: **${formatRp(d.curIncome)}** | Pengeluaran: **${formatRp(d.curExpense)}**`);
  lines.push(`- Saldo Bersih: **${formatRp(d.curIncome - d.curExpense)}** (${d.savingsRate.toFixed(1)}% dari pemasukan)`);
  if (d.totalInvestValue > 0) lines.push(`- Nilai Investasi: **${formatRp(d.totalInvestValue)}** (modal ${formatRp(d.totalInvested)}, return ${d.totalInvestValue >= d.totalInvested ? '+' : ''}${formatRp(d.totalInvestValue - d.totalInvested)})`);
  if (d.totalDebt > 0) lines.push(`- Total Hutang: **${formatRp(d.totalDebt)}** (rasio ${d.debtToIncomeRatio.toFixed(1)}% dari pemasukan tahunan)`);
  if (d.totalMonthlySubscriptions > 0) lines.push(`- Biaya Langganan: **${formatRp(d.totalMonthlySubscriptions)}/bulan** (${(d.totalMonthlySubscriptions / d.curIncome * 100).toFixed(1)}% pemasukan)`);

  lines.push('');
  lines.push('## Risiko Utama yang Teridentifikasi\n');

  const risks: string[] = [];

  if (d.curIncome - d.curExpense < 0) {
    risks.push('**Defisit Bulanan** — Pengeluaran melebihi pemasukan. Ini kondisi paling mendesak yang harus diselesaikan. Setiap bulan tanpa perbaikan membuat situasi makin sulit.');
  } else if (d.savingsRate < 10) {
    risks.push(`**Rasio Tabungan Rendah (${d.savingsRate.toFixed(1)}%)** — Buffer keuangan Anda tipis. Satu kejadian tak terduga bisa mengganggu seluruh rencana keuangan.`);
  }

  if (d.debtToIncomeRatio > 30) {
    risks.push(`**Beban Hutang Tinggi (${d.debtToIncomeRatio.toFixed(0)}% dari pemasukan tahunan)** — Hutang mengonsumsi porsi besar dari kapasitas keuangan Anda dan membatasi ruang untuk tumbuh.`);
  }

  if (d.investments.length === 0) {
    risks.push('**Tidak Ada Investasi** — Tanpa investasi, aset Anda tidak berkembang dan rentan tergerus inflasi dari tahun ke tahun.');
  } else if (d.investments.length < 3) {
    risks.push('**Diversifikasi Investasi Kurang** — Portofolio yang terkonsentrasi di sedikit aset lebih rentan terhadap volatilitas.');
  }

  if (overBudgetExists(d)) {
    const ob = d.budgets.filter(b => b.usagePercent > 100);
    risks.push(`**Anggaran Terlampaui** — ${ob.map(b => b.category).join(', ')} sudah melebihi batas. Tanpa koreksi, tabungan bulan ini akan tergerus.`);
  }

  if (d.savingsGoals.length === 0) {
    risks.push('**Tidak Ada Target Keuangan Terstruktur** — Tanpa tujuan yang jelas, motivasi menabung cenderung rendah dan dana mudah terpakai untuk hal lain.');
  }

  if (risks.length === 0) {
    risks.push('Tidak ada risiko mayor yang teridentifikasi saat ini. Pertahankan dan tingkatkan secara bertahap.');
  }

  risks.forEach((r, i) => lines.push(`${i + 1}. ${r}`));

  lines.push('');
  lines.push('## Langkah Prioritas yang Harus Diambil\n');

  const actions: string[] = [];

  if (d.curIncome - d.curExpense < 0) {
    actions.push('**[MENDESAK] Atasi defisit** — Identifikasi dan kurangi pengeluaran minimal sebesar defisit ('+formatRp(Math.abs(d.curIncome - d.curExpense))+'/bulan). Mulai dari pengeluaran hiburan dan langganan.');
  } else if (d.savingsRate < 10) {
    actions.push(`**[TINGGI] Tingkatkan tabungan** — Tambah ${formatRp(d.curIncome * 0.1 - (d.curIncome - d.curExpense))} per bulan dengan mengaktifkan autodebit tabungan segera setelah gaji masuk.`);
  }

  if (overBudgetExists(d)) {
    actions.push('**[TINGGI] Perbaiki anggaran** — Bekukan pengeluaran di kategori yang overbudget dan investigasi penyebabnya sebelum akhir bulan.');
  }

  if (d.debts.length > 0 && d.debtToIncomeRatio > 20) {
    actions.push(`**[SEDANG] Percepat pelunasan hutang** — Alokasikan minimal 20% surplus bulanan (${formatRp((d.curIncome - d.curExpense) * 0.2)}) ke hutang dengan bunga tertinggi.`);
  }

  if (d.investments.length === 0) {
    actions.push(`**[SEDANG] Mulai investasi** — Setelah kondisi dasar stabil, alokasikan minimal ${formatRp(d.curIncome * 0.1)}/bulan ke reksa dana pasar uang sebagai langkah pertama.`);
  }

  if (d.savingsGoals.length === 0) {
    actions.push('**[RENDAH] Buat target tabungan** — Tentukan satu tujuan spesifik (dana darurat 3 bulan, DP rumah, dll) dan masukkan ke menu Tabungan untuk dipantau.');
  }

  if (actions.length === 0) {
    actions.push('**Kondisi sudah baik** — Fokus pada konsistensi dan tingkatkan target secara bertahap setiap 3 bulan.');
  }

  actions.forEach((a, i) => lines.push(`${i + 1}. ${a}`));

  lines.push('');
  lines.push('## Rekomendasi Jangka Panjang\n');
  const generalRecs: string[] = [
    'Bangun dana darurat 3–6 bulan pengeluaran sebagai fondasi pertama sebelum agresif berinvestasi.',
    'Terapkan prinsip "Pay Yourself First" — simpan untuk masa depan sebelum membelanjakan untuk masa kini.',
    `Lakukan review keuangan komprehensif setiap 3 bulan — evaluasi skor kesehatan dan sesuaikan strategi.`,
    'Diversifikasi sumber pemasukan jika memungkinkan — single income source adalah risiko yang sering diabaikan.',
    'Edukasi diri tentang pajak penghasilan, produk investasi, dan perencanaan keuangan — literasi finansial adalah aset yang tidak ternilai.',
  ];
  generalRecs.forEach((r, i) => lines.push(`- **Saran ${i + 1}:** ${r}`));

  return lines.join('\n');
}

// ─────────────────────────────────────────────
// MAIN HANDLER
// ─────────────────────────────────────────────
export const getAIInsights = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { prompt = '' } = req.body;

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);

    const [
      currentMonthIncome,
      currentMonthExpense,
      lastMonthIncome,
      lastMonthExpense,
      topCategoriesRaw,
      budgetsRaw,
      savingsGoalsRaw,
      investmentsRaw,
      debtsRaw,
      subscriptionsRaw,
    ] = await Promise.all([
      prisma.transaction.aggregate({ where: { userId, type: 'income', transactionDate: { gte: startOfMonth } }, _sum: { amount: true } }),
      prisma.transaction.aggregate({ where: { userId, type: 'expense', transactionDate: { gte: startOfMonth } }, _sum: { amount: true } }),
      prisma.transaction.aggregate({ where: { userId, type: 'income', transactionDate: { gte: lastMonthStart, lte: lastMonthEnd } }, _sum: { amount: true } }),
      prisma.transaction.aggregate({ where: { userId, type: 'expense', transactionDate: { gte: lastMonthStart, lte: lastMonthEnd } }, _sum: { amount: true } }),
      prisma.transaction.groupBy({ by: ['category'], where: { userId, type: 'expense', transactionDate: { gte: startOfMonth } }, _sum: { amount: true }, orderBy: { _sum: { amount: 'desc' } }, take: 5 }),
      prisma.budget.findMany({ where: { userId, month: now.getMonth() + 1, year: now.getFullYear() } }),
      prisma.savingsGoal.findMany({ where: { userId, isCompleted: false } }),
      prisma.investment.findMany({ where: { userId } }),
      prisma.debt.findMany({ where: { userId, status: { not: 'paid' } } }),
      prisma.subscription.findMany({ where: { userId, status: 'active' } }),
    ]);

    const curIncome = Number(currentMonthIncome._sum.amount) || 0;
    const curExpense = Number(currentMonthExpense._sum.amount) || 0;
    const lastIncome = Number(lastMonthIncome._sum.amount) || 0;
    const lastExpense = Number(lastMonthExpense._sum.amount) || 0;

    const savingsRate = curIncome > 0 ? (curIncome - curExpense) / curIncome * 100 : 0;
    const expenseChangePercent = lastExpense > 0 ? (curExpense - lastExpense) / lastExpense * 100 : 0;
    const incomeChangePercent = lastIncome > 0 ? (curIncome - lastIncome) / lastIncome * 100 : 0;

    const budgets = budgetsRaw.map(b => ({
      category: b.category,
      monthlyLimit: Number(b.monthlyLimit),
      currentUsage: Number(b.currentUsage),
      usagePercent: Number(b.monthlyLimit) > 0 ? (Number(b.currentUsage) / Number(b.monthlyLimit) * 100) : 0,
    }));

    const savingsGoals = savingsGoalsRaw.map(g => {
      const target = Number(g.targetAmount);
      const current = Number(g.currentAmount);
      const remaining = target - current;
      const monthsLeft = g.targetDate
        ? Math.max(1, Math.ceil((new Date(g.targetDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24 * 30)))
        : 12;
      const monthlyContribution = remaining > 0 ? remaining / monthsLeft : 0;
      return {
        name: g.title,
        targetAmount: target,
        currentAmount: current,
        monthlyContribution,
        progressPercent: target > 0 ? (current / target * 100) : 0,
      };
    });

    const investments = investmentsRaw.map(i => {
      const invested = Number(i.amount);
      const current = Number(i.currentValue);
      return {
        assetName: i.assetName,
        assetType: i.assetType,
        amount: invested,
        currentValue: current,
        returnPercent: invested > 0 ? (current - invested) / invested * 100 : 0,
      };
    });

    const debts = debtsRaw.map(d => {
      const totalAmount = Number(d.amount);
      const paid = Number(d.paidAmount) || 0;
      const remaining = totalAmount - paid;
      return {
        lenderName: d.creditor || d.title,
        amount: totalAmount,
        remainingAmount: remaining,
        dueDate: d.dueDate ? new Date(d.dueDate) : null,
        monthlyPayment: 0,
      };
    });

    const subscriptions = subscriptionsRaw.map(s => ({
      serviceName: s.serviceName,
      amount: Number(s.amount),
      billingCycle: s.billingCycle,
      monthlyEquivalent: getMonthlyEquivalent(Number(s.amount), s.billingCycle),
    }));

    const totalInvested = investments.reduce((s, i) => s + i.amount, 0);
    const totalInvestValue = investments.reduce((s, i) => s + i.currentValue, 0);
    const totalDebt = debts.reduce((s, d) => s + Math.max(0, d.remainingAmount), 0);
    const totalMonthlySubscriptions = subscriptions.reduce((s, sub) => s + sub.monthlyEquivalent, 0);
    const debtToIncomeRatio = curIncome > 0 ? totalDebt / (curIncome * 12) * 100 : 0;

    const healthScore = Math.min(100, Math.max(0,
      (savingsRate >= 20 ? 25 : savingsRate >= 10 ? 15 : savingsRate >= 0 ? 5 : 0) +
      (budgets.length > 0 ? (budgets.filter(b => b.usagePercent <= 100).length / budgets.length >= 1 ? 20 : budgets.filter(b => b.usagePercent <= 100).length / budgets.length >= 0.7 ? 10 : 0) : 5) +
      (debtToIncomeRatio <= 15 ? 20 : debtToIncomeRatio <= 30 ? 10 : 0) +
      (investments.length >= 3 ? 20 : investments.length > 0 ? 10 : 0) +
      (savingsGoals.length > 0 ? 15 : 0)
    ));

    const data: FinancialData = {
      curIncome, curExpense, lastIncome, lastExpense, savingsRate,
      expenseChangePercent, incomeChangePercent,
      netBalance: curIncome - curExpense,
      topCategories: topCategoriesRaw.map(c => ({ category: c.category, amount: Number(c._sum.amount) })),
      budgets, savingsGoals, investments, debts, subscriptions,
      totalInvested, totalInvestValue, totalDebt,
      totalMonthlySubscriptions, debtToIncomeRatio, healthScore,
    };

    const promptType = detectPromptType(prompt);
    let insight = '';

    switch (promptType) {
      case 'savings':      insight = analyzeSavings(data);      break;
      case 'expense':      insight = analyzeExpense(data);      break;
      case 'investment':   insight = analyzeInvestment(data);   break;
      case 'debt':         insight = analyzeDebt(data);         break;
      case 'budget':       insight = analyzeBudget(data);       break;
      case 'subscription': insight = analyzeSubscription(data); break;
      case 'plan':         insight = analyzePlan(data);         break;
      case 'comparison':   insight = analyzeComparison(data);   break;
      default:             insight = analyzeGeneral(data);
    }

    // Save notification (non-critical)
    try {
      await prisma.notification.create({
        data: {
          userId,
          title: 'AI Insight tersedia',
          message: insight.replace(/[*#_`\n]/g, ' ').substring(0, 150) + '...',
          type: 'ai_insight',
        },
      });
    } catch (_) {}

    res.json({ success: true, data: { insight, isDemo: false } });
  } catch (err) {
    next(err);
  }
};
