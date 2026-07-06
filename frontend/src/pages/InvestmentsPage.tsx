import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Edit2, Trash2, TrendingUp, TrendingDown, DollarSign, Calendar, FileText } from 'lucide-react';
import { useForm } from 'react-hook-form';
import api from '../api/axios';
import { formatCurrency, formatDate, getAssetTypeLabel, ASSET_TYPES, getLocalDateString } from '../utils/formatters';
import type { Investment, AssetType } from '../types';
import toast from 'react-hot-toast';
import { DeleteConfirmModal } from '../components/layout/DeleteConfirmModal';

const InvestmentModal = ({ investment, onClose }: { investment?: Investment; onClose: () => void }) => {
  const queryClient = useQueryClient();
  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: {
      assetType: investment?.assetType || 'saham',
      assetName: investment?.assetName || '',
      amount: investment?.amount || '',
      purchaseDate: getLocalDateString(investment?.purchaseDate),
      currentValue: investment?.currentValue || '',
      notes: investment?.notes || '',
    },
  });

  const mutation = useMutation({
    mutationFn: (data: any) =>
      investment
        ? api.put(`/investments/${investment.id}`, data)
        : api.post('/investments', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['investments'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['investment-growth'] });
      toast.success(investment ? 'Investasi diperbarui' : 'Investasi ditambahkan');
      onClose();
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Gagal menyimpan investasi'),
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
          {investment ? 'Edit Investasi' : 'Tambah Investasi'}
        </h2>

        <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-4">
          <div>
            <label className="label">Tipe Aset</label>
            <select {...register('assetType', { required: true })} className="input">
              {ASSET_TYPES.map(t => (
                <option key={t} value={t}>{getAssetTypeLabel(t)}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Nama Aset / Instrumen</label>
            <input
              {...register('assetName', { required: true })}
              type="text"
              placeholder="Contoh: BBRI, RDPU Syailendra, Emas Antam"
              className="input"
            />
            {errors.assetName && <p className="text-xs text-red-500 mt-1">Nama aset wajib diisi</p>}
          </div>

          <div className="flex gap-2">
            <div className="flex-1">
              <label className="label">Modal Awal / Investasi (Rp)</label>
              <input
                {...register('amount', { required: true, min: 1 })}
                type="number"
                placeholder="0"
                className="input"
              />
            </div>
            <div className="flex-1">
              <label className="label">Nilai Saat Ini (Rp)</label>
              <input
                {...register('currentValue')}
                type="number"
                placeholder="Sama dengan modal awal jika kosong"
                className="input"
              />
            </div>
          </div>

          <div className="flex gap-2">
            <div className="flex-1">
              <label className="label">Tanggal Pembelian</label>
              <input
                {...register('purchaseDate', { required: true })}
                type="date"
                style={{ maxWidth: '100%', boxSizing: 'border-box', minWidth: '0' }}
                className="input"
              />
            </div>
          </div>

          <div>
            <label className="label">Catatan (opsional)</label>
            <input {...register('notes')} type="text" placeholder="Catatan tambahan..." className="input" />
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

export default function InvestmentsPage() {
  const queryClient = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editingInv, setEditingInv] = useState<Investment | undefined>();
  const [deletingInv, setDeletingInv] = useState<Investment | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['investments'],
    queryFn: async () => {
      const res = await api.get('/investments');
      return res.data.data as { investments: Investment[] };
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/investments/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['investments'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Investasi dihapus');
    },
  });

  const handleDelete = (inv: Investment) => {
    setDeletingInv(inv);
  };

  const investments = data?.investments || [];
  
  // Calculations
  const totalInvested = investments.reduce((sum, inv) => sum + Number(inv.amount), 0);
  const totalCurrentValue = investments.reduce((sum, inv) => sum + Number(inv.currentValue), 0);
  const totalReturn = totalCurrentValue - totalInvested;
  const totalReturnPercent = totalInvested > 0 ? (totalReturn / totalInvested) * 100 : 0;

  return (
    <div className="page-container relative overflow-hidden rounded-2xl border border-stone-200 min-h-[400px]">
      {/* Overlay Under Development */}
      <div className="absolute inset-0 z-20 backdrop-blur-[5px] bg-white/50 flex flex-col items-center justify-center text-center p-6">
        <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200/60 flex items-center justify-center mb-4 shadow-sm">
          <DollarSign size={28} className="animate-pulse" style={{ color: '#C5A059' }} />
        </div>
        <h3 className="text-base font-bold text-gray-900 mb-1.5">Fitur Ini Dalam Tahap Pengembangan</h3>
        <p className="text-xs text-gray-500 max-w-xs leading-relaxed">
          Halaman ini disiapkan untuk pengembangan portofolio investasi lanjutan. Silakan gunakan menu keuangan lainnya terlebih dahulu.
        </p>
      </div>

      <div className="space-y-6 opacity-40 pointer-events-none select-none p-2">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Investasi</h2>
            <p className="text-sm text-gray-400">Pantau portofolio, modal awal, dan tingkat pengembalian aset investasi Anda</p>
          </div>
          <button
            onClick={() => { setEditingInv(undefined); setShowModal(true); }}
            className="btn btn-primary btn-sm gap-1.5 sm:self-start"
          >
            <Plus size={14} /> Tambah Investasi
          </button>
        </div>
          {/* Summary Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="stat-card flex justify-between items-center">
          <div>
            <p className="text-xs text-gray-500 mb-1">Total Modal Investasi</p>
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalInvested)}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <DollarSign size={20} />
          </div>
        </div>

        <div className="stat-card flex justify-between items-center">
          <div>
            <p className="text-xs text-gray-500 mb-1">Nilai Portofolio Saat Ini</p>
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalCurrentValue)}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <TrendingUp size={20} />
          </div>
        </div>

        <div className="stat-card flex justify-between items-center">
          <div>
            <p className="text-xs text-gray-500 mb-1">Total Return (Keuntungan)</p>
            <p className={`text-2xl font-bold ${totalReturn >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
              {totalReturn >= 0 ? '+' : ''}{formatCurrency(totalReturn)}
            </p>
          </div>
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${totalReturn >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500'}`}>
            {totalReturn >= 0 ? <TrendingUp size={20} /> : <TrendingDown size={20} />}
          </div>
        </div>

        <div className="stat-card flex justify-between items-center">
          <div>
            <p className="text-xs text-gray-500 mb-1">Tingkat Pengembalian (%)</p>
            <p className={`text-2xl font-bold ${totalReturnPercent >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
              {totalReturnPercent >= 0 ? '+' : ''}{totalReturnPercent.toFixed(2)}%
            </p>
          </div>
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${totalReturnPercent >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500'}`}>
            {totalReturnPercent >= 0 ? <TrendingUp size={20} /> : <TrendingDown size={20} />}
          </div>
        </div>
      </div>

      {/* Main List */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array(3).fill(0).map((_, i) => (
            <div key={i} className="card p-5 space-y-4">
              <div className="skeleton h-5 w-28" />
              <div className="skeleton h-8 w-44" />
              <div className="skeleton h-4 w-32" />
            </div>
          ))}
        </div>
      ) : investments.length === 0 ? (
        <div className="card p-8 text-center flex flex-col items-center justify-center min-h-[300px]">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-500 flex items-center justify-center mb-4">
            <TrendingUp size={24} />
          </div>
          <h3 className="font-semibold text-gray-800">Belum Ada Catatan Investasi</h3>
          <p className="text-sm text-gray-400 mt-1 max-w-sm">Mulai catat portofolio investasi Anda seperti Saham, Reksa Dana, Emas, atau Crypto untuk memantau performanya secara real-time.</p>
          <button
            onClick={() => { setEditingInv(undefined); setShowModal(true); }}
            className="btn btn-primary btn-sm mt-4 gap-1.5"
          >
            <Plus size={14} /> Catat Investasi Pertama
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {investments.map((inv) => {
            const ret = Number(inv.currentValue) - Number(inv.amount);
            const retPercent = Number(inv.amount) > 0 ? (ret / Number(inv.amount)) * 100 : 0;
            
            return (
              <div key={inv.id} className="card p-5 flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow">
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="badge badge-info text-[10px] uppercase font-bold tracking-wider">
                        {getAssetTypeLabel(inv.assetType)}
                      </span>
                      <h4 className="font-bold text-gray-900 text-base mt-1.5">{inv.assetName}</h4>
                      {inv.notes && <p className="text-xs text-gray-400 mt-0.5">{inv.notes}</p>}
                    </div>
                    <div className="flex gap-0.5 flex-shrink-0">
                      <button
                        onClick={() => { setEditingInv(inv); setShowModal(true); }}
                        className="btn btn-ghost btn-icon btn-sm text-gray-400 hover:text-blue-600"
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        onClick={() => handleDelete(inv)}
                        className="btn btn-ghost btn-icon btn-sm text-gray-400 hover:text-red-500"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-gray-100">
                    <div>
                      <p className="text-[10px] uppercase font-bold tracking-wider text-gray-400">Modal Awal</p>
                      <p className="text-sm font-semibold text-gray-700">{formatCurrency(Number(inv.amount))}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase font-bold tracking-wider text-gray-400">Nilai Saat Ini</p>
                      <p className="text-sm font-bold text-gray-900">{formatCurrency(Number(inv.currentValue))}</p>
                    </div>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-2 border-t border-gray-50 text-xs">
                  <span className="text-gray-400 flex items-center gap-1">
                    <Calendar size={12} />
                    {formatDate(inv.purchaseDate)}
                  </span>
                  
                  <span className={`font-bold flex items-center gap-0.5 ${ret >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                    {ret >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                    {ret >= 0 ? '+' : ''}{retPercent.toFixed(1)}% ({formatCurrency(ret)})
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
      </div>

      {/* Investment Modal */}
      <AnimatePresence>
        {showModal && (
          <InvestmentModal
            investment={editingInv}
            onClose={() => { setShowModal(false); setEditingInv(undefined); }}
          />
        )}
        {deletingInv && (
          <DeleteConfirmModal
            title="Hapus Catatan Investasi?"
            description={`Apakah Anda yakin ingin menghapus investasi "${deletingInv.assetName}"?`}
            onClose={() => setDeletingInv(null)}
            onConfirm={() => {
              deleteMutation.mutate(deletingInv.id, {
                onSuccess: () => setDeletingInv(null)
              });
            }}
            isPending={deleteMutation.isPending}
            itemDetails={[
              { label: 'Nama Aset', value: deletingInv.assetName },
              { label: 'Tipe Aset', value: getAssetTypeLabel(deletingInv.assetType) },
              { label: 'Modal Awal', value: formatCurrency(Number(deletingInv.amount)) },
              { label: 'Nilai Saat Ini', value: formatCurrency(Number(deletingInv.currentValue)) },
            ]}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
