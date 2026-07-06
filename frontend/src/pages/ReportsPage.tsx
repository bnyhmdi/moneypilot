import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, Plus, Eye, Download, Calendar, DollarSign, ArrowLeftRight, CheckCircle2, TrendingUp, X } from 'lucide-react';
import api from '../api/axios';
import { formatCurrency, formatDate } from '../utils/formatters';
import toast from 'react-hot-toast';

const ReportDetailsModal = ({ report, onClose }: { report: any; onClose: () => void }) => {
  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = async () => {
    try {
      toast.loading('Mengunduh PDF Laporan...', { id: 'pdf-download' });
      const response = await api.get(`/reports/${report.id}/pdf`, {
        responseType: 'blob',
      });

      const timeStamp = new Date().toTimeString().split(' ')[0].replace(/:/g, '');
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `MoneyPilot-Laporan-${report.period}-${timeStamp}.pdf`;
      a.click();
      toast.success('Laporan PDF berhasil diunduh', { id: 'pdf-download' });
    } catch (err) {
      toast.error('Gagal mengunduh laporan PDF', { id: 'pdf-download' });
    }
  };

  const reportData = typeof report.data === 'string' ? JSON.parse(report.data) : report.data;
  const summary = reportData.summary;
  const categories = reportData.categoryBreakdown || [];
  const budgets = reportData.budgets || [];
  const savings = reportData.savingsGoals || [];
  const investments = reportData.investments || [];

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="modal-content p-6 max-w-2xl"
      >
        <div className="flex justify-between items-start border-b border-gray-100 pb-3 mb-4 print:hidden">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Laporan Keuangan MoneyPilot</h2>
            <p className="text-xs text-gray-400">Periode: {reportData.period} ({reportData.reportType === 'monthly' ? 'Bulanan' : reportData.reportType === 'quarterly' ? 'Kuartalan' : 'Tahunan'})</p>
          </div>
          <button onClick={onClose} className="btn btn-ghost btn-icon btn-sm text-gray-400 hover:text-gray-600">
            <X size={16} />
          </button>
        </div>

        {/* Printable section */}
        <div className="space-y-6 print:p-4">
          <div className="text-center hidden print:block">
            <h1 className="text-xl font-bold">Laporan Keuangan MoneyPilot</h1>
            <p className="text-sm text-gray-500">Periode: {reportData.period} | Tipe: {reportData.reportType}</p>
            <div className="divider" />
          </div>

          {/* 1. Summary Cards */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-gray-50 border border-gray-100 p-3 rounded-xl text-center">
              <span className="text-[10px] uppercase font-bold text-gray-400">Total Pemasukan</span>
              <p className="text-base font-bold text-emerald-600 mt-1">{formatCurrency(summary.totalIncome)}</p>
            </div>
            <div className="bg-gray-50 border border-gray-100 p-3 rounded-xl text-center">
              <span className="text-[10px] uppercase font-bold text-gray-400">Total Pengeluaran</span>
              <p className="text-base font-bold text-red-500 mt-1">{formatCurrency(summary.totalExpense)}</p>
            </div>
            <div className="bg-gray-50 border border-gray-100 p-3 rounded-xl text-center">
              <span className="text-[10px] uppercase font-bold text-gray-400">Saldo Bersih</span>
              <p className="text-base font-bold text-blue-600 mt-1">{formatCurrency(summary.netBalance)}</p>
            </div>
          </div>

          {/* 2. Breakdown Kategori */}
          {categories.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-gray-800 border-b border-gray-150 pb-1 flex items-center gap-1.5">
                <ArrowLeftRight size={14} className="text-blue-600" />
                Rincian Kategori Transaksi
              </h3>
              <div className="grid grid-cols-2 gap-3 text-xs">
                {categories.map((c: any, i: number) => (
                  <div key={i} className="flex justify-between p-2 bg-gray-50/50 rounded-lg border border-gray-100">
                    <span className="font-semibold text-gray-600">
                      {c.category} ({c.type === 'income' ? 'Masuk' : 'Keluar'})
                    </span>
                    <span className="font-bold text-gray-800">{formatCurrency(c.amount)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. Anggaran & Batas */}
          {budgets.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-gray-800 border-b border-gray-150 pb-1 flex items-center gap-1.5">
                <DollarSign size={14} className="text-blue-600" />
                Evaluasi Anggaran
              </h3>
              <div className="space-y-2 text-xs">
                {budgets.map((b: any) => {
                  const percent = Number(b.monthlyLimit) > 0 ? (b.currentUsage / b.monthlyLimit) * 100 : 0;
                  return (
                    <div key={b.id} className="p-2.5 bg-gray-50/50 border border-gray-100 rounded-xl flex items-center justify-between gap-4">
                      <span className="font-bold text-gray-700 min-w-24">{b.category}</span>
                      <div className="flex-1 max-w-xs">
                        <div className="progress-bar h-1.5">
                          <div className={`progress-fill ${percent >= 100 ? 'bg-red-500' : 'bg-blue-600'}`} style={{ width: `${Math.min(100, percent)}%` }} />
                        </div>
                      </div>
                      <span className="text-gray-500 flex-shrink-0">
                        {formatCurrency(b.currentUsage)} / {formatCurrency(b.monthlyLimit)} ({percent.toFixed(0)}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. Target Tabungan & Investasi */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {savings.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 border-b pb-1 flex items-center gap-1">
                  <CheckCircle2 size={12} /> Target Tabungan
                </h3>
                <div className="space-y-1.5 text-xs">
                  {savings.map((s: any) => (
                    <div key={s.id} className="flex justify-between p-2 bg-gray-50/20 border border-gray-100 rounded-lg">
                      <span className="text-gray-600 font-semibold">{s.title}</span>
                      <span className="font-bold text-gray-800">
                        {formatCurrency(s.currentAmount)} / {formatCurrency(s.targetAmount)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {investments.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 border-b pb-1 flex items-center gap-1">
                  <TrendingUp size={12} /> Aset Investasi
                </h3>
                <div className="space-y-1.5 text-xs">
                  {investments.map((inv: any) => (
                    <div key={inv.id} className="flex justify-between p-2 bg-gray-50/20 border border-gray-100 rounded-lg">
                      <span className="text-gray-600 font-semibold">{inv.assetName}</span>
                      <span className="font-bold text-gray-800">{formatCurrency(inv.currentValue)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Buttons */}
        <div className="flex gap-2 mt-6 pt-3 border-t border-gray-100 print:hidden">
          <button onClick={handleDownloadPDF} className="btn btn-primary flex-1 gap-1.5">
            <Download size={14} /> Unduh PDF Resmi
          </button>
          <button onClick={handlePrint} className="btn btn-secondary flex-1">
            Cetak Laporan
          </button>
          <button onClick={onClose} className="btn btn-ghost flex-1">
            Tutup
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default function ReportsPage() {
  const queryClient = useQueryClient();
  const [reportType, setReportType] = useState<'monthly' | 'quarterly' | 'yearly'>('monthly');
  const [period, setPeriod] = useState('');
  const [selectedReport, setSelectedReport] = useState<any | null>(null);

  // Queries
  const { data, isLoading } = useQuery({
    queryKey: ['reports-history'],
    queryFn: async () => {
      const res = await api.get('/reports');
      return res.data.data.reports as any[];
    },
  });

  // Mutations
  const generateMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post('/reports/generate', { reportType, period });
      return res.data.data.report;
    },
    onSuccess: (report) => {
      queryClient.invalidateQueries({ queryKey: ['reports-history'] });
      setSelectedReport(report);
      toast.success('Laporan berhasil digenerate');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Gagal generate laporan'),
  });

  const reports = data || [];

  return (
    <div className="page-container space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-gray-900">Laporan Keuangan</h2>
        <p className="text-sm text-gray-400">Generate berkas laporan terstruktur berkala untuk evaluasi pengeluaran Anda</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Panel */}
        <div className="card p-5 h-fit space-y-4">
          <h3 className="font-bold text-gray-900 text-sm flex items-center gap-1.5">
            <Plus size={16} className="text-blue-600" />
            Generate Laporan Baru
          </h3>

          <div className="space-y-4">
            <div>
              <label className="label">Tipe Laporan</label>
              <div className="flex gap-2">
                {(['monthly', 'quarterly', 'yearly'] as const).map(type => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      setReportType(type);
                      setPeriod(''); // Reset period input on type change
                    }}
                    className={`flex-1 py-2 rounded-lg text-xs font-semibold border transition-all ${
                      reportType === type
                        ? 'bg-blue-50 border-blue-600 text-blue-600 font-bold'
                        : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'
                    }`}
                  >
                    {type === 'monthly' ? 'Bulanan' : type === 'quarterly' ? 'Kuartal' : 'Tahunan'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="label">Periode</label>
              {reportType === 'monthly' ? (
                <input
                  type="month"
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                  className="input"
                />
              ) : reportType === 'quarterly' ? (
                <select
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                  className="input"
                >
                  <option value="">Pilih Kuartal</option>
                  <option value="1">Kuartal 1 (Jan - Mar)</option>
                  <option value="2">Kuartal 2 (Apr - Jun)</option>
                  <option value="3">Kuartal 3 (Jul - Sep)</option>
                  <option value="4">Kuartal 4 (Okt - Des)</option>
                </select>
              ) : (
                <select
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                  className="input"
                >
                  <option value="">Pilih Tahun</option>
                  {[2025, 2026, 2027].map(y => (
                    <option key={y} value={String(y)}>{y}</option>
                  ))}
                </select>
              )}
            </div>

            <button
              onClick={() => generateMutation.mutate()}
              disabled={generateMutation.isPending}
              className="btn btn-primary w-full gap-1.5"
            >
              {generateMutation.isPending ? 'Menggenerate...' : 'Generate Laporan'}
            </button>
          </div>
        </div>

        {/* History List */}
        <div className="lg:col-span-2 card">
          <div className="p-5 border-b border-gray-100 flex justify-between items-center">
            <h3 className="font-bold text-gray-900 text-sm">Riwayat Laporan</h3>
            <span className="text-xs text-gray-400 font-medium">{reports.length} laporan tersedia</span>
          </div>

          <div>
            {isLoading ? (
              <div className="p-10 text-center"><div className="spinner mx-auto" /></div>
            ) : reports.length === 0 ? (
              <div className="py-20 text-center text-gray-400 flex flex-col items-center justify-center">
                <FileText size={32} className="text-gray-300 mb-2" />
                <p className="text-sm font-semibold text-gray-500">Belum ada laporan</p>
                <p className="text-xs text-gray-400 mt-1">Gunakan panel kiri untuk membuat laporan pertama Anda.</p>
              </div>
            ) : (
              <div className="table-wrapper border-none rounded-none">
                <table className="border-none">
                  <thead>
                    <tr>
                      <th className="pl-5">Periode</th>
                      <th>Tipe</th>
                      <th>Tanggal Generate</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.map((rep) => {
                      const repData = rep.data;
                      return (
                        <tr key={rep.id}>
                          <td className="font-bold text-gray-800 pl-5">{rep.period}</td>
                          <td>
                            <span className="badge badge-gray text-xs font-semibold capitalize">
                              {rep.reportType === 'monthly' ? 'Bulanan' : rep.reportType === 'quarterly' ? 'Kuartalan' : 'Tahunan'}
                            </span>
                          </td>
                          <td className="text-xs text-gray-500">
                            <span className="flex items-center gap-1">
                              <Calendar size={12} />
                              {formatDate(rep.createdAt)}
                            </span>
                          </td>
                          <td>
                            <button
                              onClick={() => setSelectedReport(rep)}
                              className="btn btn-secondary btn-sm py-1 px-3 gap-1"
                            >
                              <Eye size={12} /> Lihat
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Details Dialog */}
      <AnimatePresence>
        {selectedReport && (
          <ReportDetailsModal
            report={selectedReport}
            onClose={() => setSelectedReport(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
