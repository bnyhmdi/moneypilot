import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, Filter, Edit2, Trash2, Download } from 'lucide-react';
import { useForm } from 'react-hook-form';
import api from '../api/axios';
import { formatCurrency, formatDate, getCategoryColor, EXPENSE_CATEGORIES, getLocalDateString } from '../utils/formatters';
import type { Expense, PaginationMeta } from '../types';
import toast from 'react-hot-toast';
import { DeleteConfirmModal } from '../components/layout/DeleteConfirmModal';

const ExpenseModal = ({ expense, onClose }: { expense?: Expense; onClose: () => void }) => {
  const queryClient = useQueryClient();

  // State untuk nilai jumlah pengeluaran terformat ribuan secara langsung saat diketik
  const [displayAmount, setDisplayAmount] = useState<string>(
    expense?.amount ? Number(expense.amount).toLocaleString('id-ID') : ''
  );

  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: {
      category: expense?.category || '',
      note: expense?.note || '',
      expenseDate: getLocalDateString(expense?.expenseDate),
    },
  });

  const mutation = useMutation({
    mutationFn: (data: any) =>
      expense
        ? api.put(`/expenses/${expense.id}`, data)
        : api.post('/expenses', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      queryClient.invalidateQueries({ queryKey: ['financial-records-combined'] });
      toast.success(expense ? 'Catatan pengeluaran diperbarui' : 'Catatan pengeluaran ditambahkan');
      onClose();
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Gagal menyimpan'),
  });

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value;
    // Hapus semua karakter selain angka
    const clean = rawValue.replace(/\D/g, '');
    if (!clean) {
      setDisplayAmount('');
      return;
    }
    // Format dengan pemisah ribuan titik
    setDisplayAmount(Number(clean).toLocaleString('id-ID'));
  };

  const onSubmit = (formData: any) => {
    // Ambil nilai murni tanpa titik
    const cleanAmount = Number(displayAmount.replace(/\./g, ''));
    if (!cleanAmount || cleanAmount <= 0) {
      toast.error('Jumlah pengeluaran harus lebih besar dari 0');
      return;
    }

    mutation.mutate({
      ...formData,
      amount: cleanAmount,
    });
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="modal-content p-6"
      >
        <h2 className="text-lg font-bold text-gray-900 mb-5">
          {expense ? 'Edit Catatan Pengeluaran' : 'Tambah Catatan Pengeluaran'}
        </h2>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="label">Kategori Pengeluaran</label>
            <select {...register('category', { required: true })} className="input">
              <option value="">Pilih kategori</option>
              {EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            {errors.category && <p className="text-xs text-red-500 mt-1">Kategori wajib dipilih</p>}
          </div>

          <div>
            <label className="label">Jumlah Pengeluaran (Rp)</label>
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
            <input {...register('expenseDate', { required: true })} type="date" className="input" style={{ maxWidth: '100%', boxSizing: 'border-box', minWidth: '0' }} />
          </div>

          <div>
            <label className="label">Catatan (opsional)</label>
            <input {...register('note')} type="text" placeholder="Contoh: Beli makan siang, Bensin, dll." className="input" />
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

export default function ExpensesPage() {
  const queryClient = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | undefined>();
  const [deletingExpense, setDeletingExpense] = useState<Expense | null>(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['expenses', { search, categoryFilter, page }],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: '20',
        ...(search && { search }),
        ...(categoryFilter && { category: categoryFilter }),
      });
      const res = await api.get(`/expenses?${params}`);
      return res.data.data as { expenses: Expense[]; pagination: PaginationMeta };
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/expenses/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      queryClient.invalidateQueries({ queryKey: ['financial-records-combined'] });
      toast.success('Pengeluaran berhasil dihapus');
    },
  });

  const handleDelete = (exp: Expense) => {
    setDeletingExpense(exp);
  };

  const handleExport = async () => {
    try {
      toast.loading('Mengunduh PDF Pengeluaran...', { id: 'pdf-download' });
      
      const params = new URLSearchParams({
        ...(search && { search }),
        ...(categoryFilter && { category: categoryFilter }),
      });
      
      const response = await api.get(`/expenses/export-pdf?${params.toString()}`, {
        responseType: 'blob',
      });

      const timeStamp = new Date().toTimeString().split(' ')[0].replace(/:/g, '');
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `MoneyPilot-Pengeluaran-${getLocalDateString()}-${timeStamp}.pdf`;
      a.click();
      
      toast.success('Laporan pengeluaran PDF berhasil diunduh', { id: 'pdf-download' });
    } catch (err) {
      toast.error('Gagal mengekspor PDF', { id: 'pdf-download' });
    }
  };

  const handleExportExcel = async () => {
    try {
      toast.loading('Mengunduh Excel Pengeluaran...', { id: 'excel-download' });
      
      const params = new URLSearchParams({
        ...(search && { search }),
        ...(categoryFilter && { category: categoryFilter }),
      });
      
      const response = await api.get(`/expenses/export-excel?${params.toString()}`, {
        responseType: 'blob',
      });

      const timeStamp = new Date().toTimeString().split(' ')[0].replace(/:/g, '');
      const blob = new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `MoneyPilot-Pengeluaran-${getLocalDateString()}-${timeStamp}.xlsx`;
      a.click();
      
      toast.success('Laporan pengeluaran Excel berhasil diunduh', { id: 'excel-download' });
    } catch (err) {
      toast.error('Gagal mengekspor Excel', { id: 'excel-download' });
    }
  };

  return (
    <div className="page-container space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Catatan Pengeluaran</h2>
          <p className="text-sm text-gray-400">Khusus mendata dan memantau pengeluaran Anda</p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleExport} className="btn btn-secondary btn-sm gap-1.5 flex-1 sm:flex-none justify-center">
            <Download size={14} /> PDF
          </button>
          <button onClick={handleExportExcel} className="btn btn-secondary btn-sm gap-1.5 flex-1 sm:flex-none justify-center">
            <Download size={14} /> Excel
          </button>
          <button onClick={() => { setEditingExpense(undefined); setShowModal(true); }} className="btn btn-primary btn-sm gap-1.5 flex-1 sm:flex-none justify-center" id="add-expense-btn">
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
            placeholder="Cari pengeluaran..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="input pl-9 text-sm"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
          className="input sm:w-44 text-sm"
        >
          <option value="">Semua Kategori</option>
          {EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {/* Desktop Table */}
      <div className="card overflow-hidden hidden sm:block">
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Tanggal</th>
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
                    {Array(5).fill(0).map((_, j) => (
                      <td key={j}><div className="skeleton h-4 rounded w-full" /></td>
                    ))}
                  </tr>
                ))
              ) : !data?.expenses?.length ? (
                <tr>
                  <td colSpan={5}>
                    <div className="empty-state">
                      <div className="empty-state-icon">
                        <Filter size={24} />
                      </div>
                      <p className="font-medium text-gray-700">Belum ada catatan pengeluaran</p>
                      <p className="text-sm mt-1">Tambahkan catatan pengeluaran pertama Anda</p>
                    </div>
                  </td>
                </tr>
              ) : (
                data.expenses.map((exp) => (
                  <motion.tr
                    key={exp.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="group"
                  >
                    <td className="text-gray-500 text-sm">{formatDate(exp.expenseDate)}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <div
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0"
                          style={{ background: `${getCategoryColor(exp.category)}15`, color: getCategoryColor(exp.category) }}
                        >
                          {exp.category.charAt(0)}
                        </div>
                        <span className="font-medium">{exp.category}</span>
                      </div>
                    </td>
                    <td className="text-gray-500 text-sm max-w-xs truncate">{exp.note || '—'}</td>
                    <td>
                      <span className="font-semibold text-red-500">
                        -{formatCurrency(exp.amount)}
                      </span>
                    </td>
                    <td>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => { setEditingExpense(exp); setShowModal(true); }} className="btn btn-ghost btn-icon text-gray-400 hover:text-blue-600">
                          <Edit2 size={14} />
                        </button>
                        <button onClick={() => handleDelete(exp)} className="btn btn-ghost btn-icon text-gray-400 hover:text-red-500">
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
            <p className="text-sm text-gray-500">{data.pagination.total} pengeluaran</p>
            <div className="flex gap-1">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn btn-secondary btn-sm">Prev</button>
              <button onClick={() => setPage(p => Math.min(data.pagination.totalPages, p + 1))} disabled={page === data.pagination.totalPages} className="btn btn-secondary btn-sm">Next</button>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Card List */}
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
        ) : !data?.expenses?.length ? (
          <div className="card p-10 text-center">
            <div className="empty-state-icon mx-auto mb-3"><Filter size={22} /></div>
            <p className="font-medium text-gray-700">Belum ada catatan pengeluaran</p>
            <p className="text-sm text-gray-400 mt-1">Tambahkan catatan pengeluaran pertama Anda</p>
          </div>
        ) : (
          data.expenses.map((exp) => (
            <motion.div
              key={exp.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="tx-card-mobile"
            >
              <div
                className="tx-card-mobile-icon"
                style={{ background: `${getCategoryColor(exp.category)}18`, color: getCategoryColor(exp.category) }}
              >
                {exp.category.charAt(0)}
              </div>
              <div className="tx-card-mobile-body">
                <p className="font-semibold text-gray-800 text-sm truncate">{exp.category}</p>
                <p className="text-[11px] text-gray-400 mt-0.5">{formatDate(exp.expenseDate)}{exp.note ? ` · ${exp.note}` : ''}</p>
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <span className="tx-card-mobile-amount text-red-500">
                  -{formatCurrency(exp.amount)}
                </span>
                <div className="flex gap-1">
                  <button onClick={() => { setEditingExpense(exp); setShowModal(true); }} className="p-1 rounded-lg hover:bg-blue-50 text-gray-400 hover:text-blue-600 transition-colors">
                    <Edit2 size={13} />
                  </button>
                  <button onClick={() => handleDelete(exp)} className="p-1 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors">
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
            <p className="text-xs text-gray-500">{data.pagination.total} pengeluaran</p>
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
          <ExpenseModal
            expense={editingExpense}
            onClose={() => { setShowModal(false); setEditingExpense(undefined); }}
          />
        )}
        {deletingExpense && (
          <DeleteConfirmModal
            title="Hapus Catatan Pengeluaran?"
            description="Apakah Anda yakin ingin menghapus catatan pengeluaran ini? Tindakan ini tidak dapat dibatalkan."
            onClose={() => setDeletingExpense(null)}
            onConfirm={() => {
              deleteMutation.mutate(deletingExpense.id, {
                onSuccess: () => setDeletingExpense(null)
              });
            }}
            isPending={deleteMutation.isPending}
            itemDetails={[
              { label: 'Kategori', value: deletingExpense.category },
              { 
                label: 'Jumlah', 
                value: `-${formatCurrency(deletingExpense.amount)}`,
                isNegative: true
              },
              { label: 'Tanggal', value: formatDate(deletingExpense.expenseDate) }
            ]}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
