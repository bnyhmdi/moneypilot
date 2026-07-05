import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Edit2, Trash2, PiggyBank, Calendar, Percent } from 'lucide-react';
import { useForm } from 'react-hook-form';
import api from '../api/axios';
import { formatCurrency, EXPENSE_CATEGORIES } from '../utils/formatters';
import type { Budget } from '../types';
import toast from 'react-hot-toast';
import { DeleteConfirmModal } from '../components/layout/DeleteConfirmModal';

const BudgetModal = ({ budget, month, year, onClose }: { budget?: Budget; month: number; year: number; onClose: () => void }) => {
  const queryClient = useQueryClient();
  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: {
      category: budget?.category || '',
      monthlyLimit: budget?.monthlyLimit || '',
      month: budget?.month || month,
      year: budget?.year || year,
    },
  });

  const mutation = useMutation({
    mutationFn: (data: any) =>
      budget
        ? api.put(`/budgets/${budget.id}`, data)
        : api.post('/budgets', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success(budget ? 'Anggaran diperbarui' : 'Anggaran ditambahkan');
      onClose();
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Gagal menyimpan anggaran'),
  });

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="modal-content p-6"
      >
        <h2 className="text-lg font-bold text-gray-900 mb-5">
          {budget ? 'Edit Anggaran' : 'Tambah Anggaran'}
        </h2>

        <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-4">
          {!budget && (
            <div>
              <label className="label">Kategori Pengeluaran</label>
              <select {...register('category', { required: true })} className="input">
                <option value="">Pilih Kategori</option>
                {EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              {errors.category && <p className="text-xs text-red-500 mt-1">Kategori wajib dipilih</p>}
            </div>
          )}

          <div>
            <label className="label">Batas Anggaran Bulanan (Rp)</label>
            <input
              {...register('monthlyLimit', { required: true, min: 1 })}
              type="number"
              placeholder="0"
              className={`input ${errors.monthlyLimit ? 'input-error' : ''}`}
            />
            {errors.monthlyLimit && <p className="text-xs text-red-500 mt-1">Batas anggaran wajib diisi</p>}
          </div>

          <div className="flex gap-2">
            <div className="flex-1">
              <label className="label">Bulan</label>
              <select {...register('month', { valueAsNumber: true })} className="input" disabled={!!budget}>
                {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                  <option key={m} value={m}>
                    {new Date(2026, m - 1).toLocaleDateString('id-ID', { month: 'long' })}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex-1">
              <label className="label">Tahun</label>
              <select {...register('year', { valueAsNumber: true })} className="input" disabled={!!budget}>
                {[2025, 2026, 2027].map(y => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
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

export default function BudgetsPage() {
  const queryClient = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | undefined>();
  const [deletingBudget, setDeletingBudget] = useState<Budget | null>(null);
  
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const { data, isLoading } = useQuery({
    queryKey: ['budgets', { month, year }],
    queryFn: async () => {
      const res = await api.get(`/budgets?month=${month}&year=${year}`);
      return res.data.data as { budgets: Budget[]; month: number; year: number };
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/budgets/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Anggaran dihapus');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Gagal menghapus anggaran'),
  });

  const handleDelete = (budget: Budget) => {
    setDeletingBudget(budget);
  };

  const budgets = data?.budgets || [];
  const totalLimit = budgets.reduce((sum, b) => sum + Number(b.monthlyLimit), 0);
  const totalUsage = budgets.reduce((sum, b) => sum + Number(b.currentUsage), 0);
  const overallPercent = totalLimit > 0 ? (totalUsage / totalLimit) * 100 : 0;

  return (
    <div className="page-container relative overflow-hidden rounded-2xl border border-stone-200 min-h-[400px]">
      {/* Overlay Under Development */}
      <div className="absolute inset-0 z-20 backdrop-blur-[5px] bg-white/50 flex flex-col items-center justify-center text-center p-6">
        <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200/60 flex items-center justify-center mb-4 shadow-sm">
          <PiggyBank size={28} className="animate-pulse" style={{ color: '#C5A059' }} />
        </div>
        <h3 className="text-base font-bold text-gray-900 mb-1.5">Fitur Ini Dalam Tahap Pengembangan</h3>
        <p className="text-xs text-gray-500 max-w-xs leading-relaxed">
          Halaman ini disiapkan untuk pengembangan anggaran bulanan lanjutan. Silakan gunakan menu keuangan lainnya terlebih dahulu.
        </p>
      </div>

      <div className="space-y-6 opacity-40 pointer-events-none select-none p-2">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Anggaran Bulanan</h2>
            <p className="text-sm text-gray-400">Kendalikan pengeluaran Anda dengan batas anggaran bulanan</p>
          </div>
          
          <div className="flex flex-wrap gap-2 items-center">
            <div className="relative flex-1 sm:flex-none sm:w-auto">
              <input
                type="month"
                value={`${year}-${String(month).padStart(2, '0')}`}
                onChange={(e) => {
                  if (e.target.value) {
                    const [y, m] = e.target.value.split('-');
                    setMonth(Number(m));
                    setYear(Number(y));
                  }
                }}
                className="input text-xs py-2 px-3 border border-stone-200 rounded-xl bg-white text-gray-800 font-semibold focus:ring-amber-500 focus:border-amber-500 cursor-pointer"
                onClick={(e) => (e.target as HTMLInputElement).showPicker?.()}
                title="Pilih Bulan & Tahun"
              />
            </div>
            <button
              onClick={() => { setEditingBudget(undefined); setShowModal(true); }}
              className="btn btn-primary btn-sm gap-1.5"
            >
              <Plus size={14} /> Tambah
            </button>
          </div>
        </div>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="stat-card flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500 mb-1">Total Batas Anggaran</p>
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalLimit)}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
            <PiggyBank size={20} />
          </div>
        </div>

        <div className="stat-card flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500 mb-1">Total Pemakaian</p>
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalUsage)}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center text-red-500">
            <Calendar size={20} />
          </div>
        </div>

        <div className="stat-card flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500 mb-1">Rasio Terpakai</p>
            <p className="text-2xl font-bold text-gray-900">{overallPercent.toFixed(1)}%</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600">
            <Percent size={20} />
          </div>
        </div>
      </div>

      {/* Main content */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array(3).fill(0).map((_, i) => (
            <div key={i} className="card p-5 space-y-4">
              <div className="flex justify-between"><div className="skeleton h-5 w-24" /><div className="skeleton h-5 w-12" /></div>
              <div className="skeleton h-4 w-32" />
              <div className="skeleton h-2 w-full" />
              <div className="skeleton h-4 w-20" />
            </div>
          ))}
        </div>
      ) : budgets.length === 0 ? (
        <div className="card p-8 text-center flex flex-col items-center justify-center min-h-[300px]">
          <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-blue-500 mb-4">
            <PiggyBank size={24} />
          </div>
          <h3 className="font-semibold text-gray-800">Belum Ada Anggaran</h3>
          <p className="text-sm text-gray-400 mt-1 max-w-sm">Anda belum menetapkan batas anggaran untuk bulan ini. Mari buat satu untuk melacak pengeluaran Anda.</p>
          <button
            onClick={() => { setEditingBudget(undefined); setShowModal(true); }}
            className="btn btn-primary btn-sm mt-4 gap-1.5"
          >
            <Plus size={14} /> Buat Anggaran
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {budgets.map((b) => {
            const usagePercent = Number(b.monthlyLimit) > 0 ? (Number(b.currentUsage) / Number(b.monthlyLimit)) * 100 : 0;
            const remaining = Number(b.monthlyLimit) - Number(b.currentUsage);
            
            // Progress color
            let progressColor = 'bg-emerald-500';
            if (usagePercent >= 100) progressColor = 'bg-red-500';
            else if (usagePercent >= 80) progressColor = 'bg-amber-500';

            return (
              <motion.div
                key={b.id}
                layout
                className="card p-5 flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-gray-900 text-base">{b.category}</span>
                    <div className="flex gap-1">
                      <button
                        onClick={() => { setEditingBudget(b); setShowModal(true); }}
                        className="btn btn-ghost btn-icon btn-sm text-gray-400 hover:text-blue-600"
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        onClick={() => handleDelete(b)}
                        className="btn btn-ghost btn-icon btn-sm text-gray-400 hover:text-red-500"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                  <div className="flex justify-between items-baseline mt-2">
                    <p className="text-xs font-semibold text-gray-400">
                      Terpakai: <span className="text-gray-700 font-bold">{formatCurrency(Number(b.currentUsage))}</span>
                    </p>
                    <p className="text-xs text-gray-400">Batas: {formatCurrency(Number(b.monthlyLimit))}</p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="progress-bar">
                    <div
                      className={`progress-fill ${progressColor}`}
                      style={{ width: `${Math.min(100, usagePercent)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs font-medium">
                    <span className={remaining >= 0 ? 'text-gray-500' : 'text-red-500'}>
                      {remaining >= 0 ? `Sisa: ${formatCurrency(remaining)}` : `Over budget: ${formatCurrency(Math.abs(remaining))}`}
                    </span>
                    <span className="text-gray-400">{usagePercent.toFixed(0)}%</span>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
      </div>

      {/* Budget Modal */}
      <AnimatePresence>
        {showModal && (
          <BudgetModal
            budget={editingBudget}
            month={month}
            year={year}
            onClose={() => { setShowModal(false); setEditingBudget(undefined); }}
          />
        )}
        {deletingBudget && (
          <DeleteConfirmModal
            title="Hapus Anggaran?"
            description={`Apakah Anda yakin ingin menghapus anggaran kategori ${deletingBudget.category}?`}
            onClose={() => setDeletingBudget(null)}
            onConfirm={() => {
              deleteMutation.mutate(deletingBudget.id, {
                onSuccess: () => setDeletingBudget(null)
              });
            }}
            isPending={deleteMutation.isPending}
            itemDetails={[
              { label: 'Kategori', value: deletingBudget.category },
              { label: 'Batas Bulanan', value: formatCurrency(Number(deletingBudget.monthlyLimit)) },
            ]}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
