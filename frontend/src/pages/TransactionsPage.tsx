import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, Filter, Edit2, Trash2, ChevronUp, ChevronDown, Download } from 'lucide-react';
import { useForm } from 'react-hook-form';
import api from '../api/axios';
import { formatCurrency, formatDate, getCategoryColor, INCOME_CATEGORIES, EXPENSE_CATEGORIES, getLocalDateString } from '../utils/formatters';
import type { Transaction, TransactionType, PaginationMeta } from '../types';
import toast from 'react-hot-toast';
import { DeleteConfirmModal } from '../components/layout/DeleteConfirmModal';

const TransactionModal = ({ transaction, onClose }: { transaction?: Transaction; onClose: () => void }) => {
  const queryClient = useQueryClient();
  const [type, setType] = useState<TransactionType>(transaction?.type || 'expense');

  // State untuk nominal terformat dengan titik ribuan secara langsung
  const [displayAmount, setDisplayAmount] = useState<string>(
    transaction?.amount ? Number(transaction.amount).toLocaleString('id-ID') : ''
  );

  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: {
      type: transaction?.type || 'expense',
      category: transaction?.category || '',
      note: transaction?.note || '',
      transactionDate: getLocalDateString(transaction?.transactionDate),
    },
  });

  const mutation = useMutation({
    mutationFn: (data: any) =>
      transaction
        ? api.put(`/transactions/${transaction.id}`, { ...data, type })
        : api.post('/transactions', { ...data, type }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      queryClient.invalidateQueries({ queryKey: ['financial-records-combined'] });
      toast.success(transaction ? 'Transaksi diperbarui' : 'Transaksi ditambahkan');
      onClose();
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Gagal menyimpan'),
  });

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value;
    const clean = rawValue.replace(/\D/g, '');
    if (!clean) {
      setDisplayAmount('');
      return;
    }
    setDisplayAmount(Number(clean).toLocaleString('id-ID'));
  };

  const onSubmit = (formData: any) => {
    const cleanAmount = Number(displayAmount.replace(/\./g, ''));
    if (!cleanAmount || cleanAmount <= 0) {
      toast.error('Jumlah transaksi harus lebih besar dari 0');
      return;
    }

    mutation.mutate({
      ...formData,
      amount: cleanAmount,
    });
  };

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="modal-content p-6"
      >
        <h2 className="text-lg font-bold text-gray-900 mb-5">
          {transaction ? 'Edit Transaksi' : 'Tambah Transaksi'}
        </h2>

        {/* Type toggle */}
        <div className="flex gap-2 mb-4 p-1 bg-gray-100 rounded-xl">
          {(['income', 'expense'] as TransactionType[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                type === t
                  ? t === 'income'
                    ? 'bg-white text-emerald-600 shadow-sm'
                    : 'bg-white text-red-500 shadow-sm'
                  : 'text-gray-500'
              }`}
            >
              {t === 'income' ? 'Pemasukan' : 'Pengeluaran'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="label">Kategori</label>
            <select {...register('category', { required: true })} className="input">
              <option value="">Pilih kategori</option>
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            {errors.category && <p className="text-xs text-red-500 mt-1">Kategori wajib dipilih</p>}
          </div>

          <div>
            <label className="label">Jumlah (Rp)</label>
            <input
              type="text"
              placeholder="Contoh: 2.000.000"
              value={displayAmount}
              onChange={handleAmountChange}
              className="input font-semibold"
              required
            />
          </div>

          <div>
            <label className="label">Tanggal</label>
            <input {...register('transactionDate', { required: true })} type="date" className="input" style={{ maxWidth: '100%', boxSizing: 'border-box', minWidth: '0' }} />
          </div>

          <div>
            <label className="label">Catatan (opsional)</label>
            <input {...register('note')} type="text" placeholder="Tambahkan catatan..." className="input" />
          </div>

          <div className="flex gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn btn-secondary flex-1">Batal</button>
            <button type="submit" className="btn btn-primary flex-1" disabled={mutation.isPending}>
              {mutation.isPending ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

export default function TransactionsPage() {
  const queryClient = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | undefined>();
  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['transactions', { search, typeFilter, page }],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: '20',
        ...(search && { search }),
        ...(typeFilter && { type: typeFilter }),
      });
      const res = await api.get(`/transactions?${params}`);
      return res.data.data as { transactions: Transaction[]; pagination: PaginationMeta };
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/transactions/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['financial-records-combined'] });
      toast.success('Transaksi dihapus');
    },
  });

  const handleDelete = (tx: Transaction) => {
    setDeletingTx(tx);
  };

  const handleExport = async () => {
    try {
      toast.loading('Mengunduh PDF Transaksi...', { id: 'pdf-download' });
      
      const params = new URLSearchParams();
      if (typeFilter) params.append('type', typeFilter);
      if (search) params.append('search', search);
      
      const response = await api.get(`/transactions/export-pdf?${params.toString()}`, {
        responseType: 'blob',
      });

      const timeStamp = new Date().toTimeString().split(' ')[0].replace(/:/g, '');
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `MoneyPilot-Transaksi-${getLocalDateString()}-${timeStamp}.pdf`;
      a.click();
      
      toast.success('Transaksi berhasil diekspor ke PDF', { id: 'pdf-download' });
    } catch (err) {
      toast.error('Gagal mengekspor PDF', { id: 'pdf-download' });
    }
  };

  const handleExportExcel = async () => {
    try {
      toast.loading('Mengunduh Excel Transaksi...', { id: 'excel-download' });
      
      const params = new URLSearchParams();
      if (typeFilter) params.append('type', typeFilter);
      if (search) params.append('search', search);
      
      const response = await api.get(`/transactions/export-excel?${params.toString()}`, {
        responseType: 'blob',
      });

      const timeStamp = new Date().toTimeString().split(' ')[0].replace(/:/g, '');
      const blob = new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `MoneyPilot-Transaksi-${getLocalDateString()}-${timeStamp}.xlsx`;
      a.click();
      
      toast.success('Transaksi berhasil diekspor ke Excel', { id: 'excel-download' });
    } catch (err) {
      toast.error('Gagal mengekspor Excel', { id: 'excel-download' });
    }
  };

  return (
    <div className="page-container space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Transaksi</h2>
          <p className="text-sm text-gray-400">Kelola pemasukan dan pengeluaran Anda</p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleExport} className="btn btn-secondary btn-sm gap-1.5 flex-1 sm:flex-none justify-center">
            <Download size={14} /> PDF
          </button>
          <button onClick={handleExportExcel} className="btn btn-secondary btn-sm gap-1.5 flex-1 sm:flex-none justify-center">
            <Download size={14} /> Excel
          </button>
          <button onClick={() => { setEditingTx(undefined); setShowModal(true); }} className="btn btn-primary btn-sm gap-1.5 flex-1 sm:flex-none justify-center" id="add-transaction-btn">
            <Plus size={14} /> Tambah
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Cari transaksi..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="input pl-9 text-sm"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
          className="input sm:w-36 text-sm"
        >
          <option value="">Semua Tipe</option>
          <option value="income">Pemasukan</option>
          <option value="expense">Pengeluaran</option>
        </select>
      </div>

      {/* ── Desktop Table (hidden on mobile) ── */}
      <div className="card overflow-hidden hidden sm:block">
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Tipe</th>
                <th>Kategori</th>
                <th>Catatan</th>
                <th>Jumlah</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array(6).fill(0).map((_, i) => (
                  <tr key={i}>
                    {Array(6).fill(0).map((_, j) => (
                      <td key={j}><div className="skeleton h-4 rounded w-full" /></td>
                    ))}
                  </tr>
                ))
              ) : !data?.transactions.length ? (
                <tr>
                  <td colSpan={6}>
                    <div className="empty-state">
                      <div className="empty-state-icon">
                        <Filter size={24} />
                      </div>
                      <p className="font-medium text-gray-700">Belum ada transaksi</p>
                      <p className="text-sm mt-1">Tambahkan transaksi pertama Anda</p>
                    </div>
                  </td>
                </tr>
              ) : (
                data.transactions.map((tx) => (
                  <motion.tr
                    key={tx.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="group"
                  >
                    <td className="text-gray-500 text-sm">{formatDate(tx.transactionDate)}</td>
                    <td>
                      <span className={`badge ${tx.type === 'income' ? 'badge-success' : 'badge-danger'}`}>
                        {tx.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <div
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0"
                          style={{ background: `${getCategoryColor(tx.category)}15`, color: getCategoryColor(tx.category) }}
                        >
                          {tx.category.charAt(0)}
                        </div>
                        <span className="font-medium">{tx.category}</span>
                      </div>
                    </td>
                    <td className="text-gray-500 text-sm max-w-xs truncate">{tx.note || '—'}</td>
                    <td>
                      <span className={`font-semibold ${tx.type === 'income' ? 'text-emerald-600' : 'text-red-500'}`}>
                        {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                      </span>
                    </td>
                    <td>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => { setEditingTx(tx); setShowModal(true); }} className="btn btn-ghost btn-icon text-gray-400 hover:text-blue-600">
                          <Edit2 size={14} />
                        </button>
                        <button onClick={() => handleDelete(tx)} className="btn btn-ghost btn-icon text-gray-400 hover:text-red-500">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {data?.pagination && data.pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <p className="text-sm text-gray-500">{data.pagination.total} transaksi</p>
            <div className="flex gap-1">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn btn-secondary btn-sm">Prev</button>
              <button onClick={() => setPage(p => Math.min(data.pagination.totalPages, p + 1))} disabled={page === data.pagination.totalPages} className="btn btn-secondary btn-sm">Next</button>
            </div>
          </div>
        )}
      </div>

      {/* ── Mobile Card List (shown only on mobile) ── */}
      <div className="sm:hidden space-y-2">
        {isLoading ? (
          Array(5).fill(0).map((_, i) => (
            <div key={i} className="tx-card-mobile">
              <div className="skeleton w-10 h-10 rounded-xl flex-shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-3 w-24" />
                <div className="skeleton h-4 w-32" />
              </div>
              <div className="skeleton h-5 w-20" />
            </div>
          ))
        ) : !data?.transactions.length ? (
          <div className="card p-10 text-center">
            <div className="empty-state-icon mx-auto mb-3"><Filter size={22} /></div>
            <p className="font-medium text-gray-700">Belum ada transaksi</p>
            <p className="text-sm text-gray-400 mt-1">Tambahkan transaksi pertama Anda</p>
          </div>
        ) : (
          data.transactions.map((tx) => (
            <motion.div
              key={tx.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="tx-card-mobile"
            >
              {/* Category icon */}
              <div
                className="tx-card-mobile-icon"
                style={{ background: `${getCategoryColor(tx.category)}18`, color: getCategoryColor(tx.category) }}
              >
                {tx.category.charAt(0)}
              </div>
              {/* Body */}
              <div className="tx-card-mobile-body">
                <p className="font-semibold text-gray-800 text-sm truncate">{tx.category}</p>
                <p className="text-[11px] text-gray-400 mt-0.5">{formatDate(tx.transactionDate)}{tx.note ? ` · ${tx.note}` : ''}</p>
              </div>
              {/* Amount + actions */}
              <div className="flex flex-col items-end gap-1.5">
                <span className={`tx-card-mobile-amount ${tx.type === 'income' ? 'text-emerald-600' : 'text-red-500'}`}>
                  {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                </span>
                <div className="flex gap-1">
                  <button onClick={() => { setEditingTx(tx); setShowModal(true); }} className="p-1 rounded-lg hover:bg-blue-50 text-gray-400 hover:text-blue-600 transition-colors">
                    <Edit2 size={13} />
                  </button>
                  <button onClick={() => handleDelete(tx)} className="p-1 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors">
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </motion.div>
          ))
        )}
        {/* Mobile Pagination */}
        {data?.pagination && data.pagination.totalPages > 1 && (
          <div className="flex items-center justify-between pt-2">
            <p className="text-xs text-gray-500">{data.pagination.total} transaksi</p>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn btn-secondary btn-sm">← Prev</button>
              <button onClick={() => setPage(p => Math.min(data.pagination.totalPages, p + 1))} disabled={page === data.pagination.totalPages} className="btn btn-secondary btn-sm">Next →</button>
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      <AnimatePresence>
        {showModal && (
          <TransactionModal
            transaction={editingTx}
            onClose={() => { setShowModal(false); setEditingTx(undefined); }}
          />
        )}
        {deletingTx && (
          <DeleteConfirmModal
            title="Hapus Transaksi?"
            description="Apakah Anda yakin ingin menghapus transaksi ini? Tindakan ini tidak dapat dibatalkan."
            onClose={() => setDeletingTx(null)}
            onConfirm={() => {
              deleteMutation.mutate(deletingTx.id, {
                onSuccess: () => setDeletingTx(null)
              });
            }}
            isPending={deleteMutation.isPending}
            itemDetails={[
              { label: 'Kategori', value: deletingTx.category },
              { 
                label: 'Jumlah', 
                value: `${deletingTx.type === 'income' ? '+' : '-'}${formatCurrency(deletingTx.amount)}`,
                isNegative: deletingTx.type === 'expense',
                isPositive: deletingTx.type === 'income'
              },
              { label: 'Tanggal', value: formatDate(deletingTx.transactionDate) }
            ]}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
