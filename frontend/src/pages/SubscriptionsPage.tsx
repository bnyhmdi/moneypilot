import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Edit2, Trash2, Repeat, Calendar, CheckCircle2, AlertTriangle, Play, Pause } from 'lucide-react';
import { useForm } from 'react-hook-form';
import api from '../api/axios';
import { formatCurrency, formatDate, getBillingCycleLabel, getMonthlyAmount, getStatusVariant, BILLING_CYCLES, getLocalDateString } from '../utils/formatters';
import type { Subscription, BillingCycle, SubscriptionStatus } from '../types';
import toast from 'react-hot-toast';
import { DeleteConfirmModal } from '../components/layout/DeleteConfirmModal';

const SubModal = ({ sub, onClose }: { sub?: Subscription; onClose: () => void }) => {
  const queryClient = useQueryClient();
  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: {
      serviceName: sub?.serviceName || '',
      amount: sub?.amount || '',
      billingCycle: sub?.billingCycle || 'monthly',
      renewalDate: getLocalDateString(sub?.renewalDate),
      status: sub?.status || 'active',
      category: sub?.category || 'Hiburan',
    },
  });

  const mutation = useMutation({
    mutationFn: (data: any) =>
      sub
        ? api.put(`/subscriptions/${sub.id}`, data)
        : api.post('/subscriptions', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscriptions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success(sub ? 'Langganan diperbarui' : 'Langganan ditambahkan');
      onClose();
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Gagal menyimpan langganan'),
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
          {sub ? 'Edit Layanan Langganan' : 'Tambah Layanan Langganan'}
        </h2>

        <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-4">
          <div>
            <label className="label">Nama Layanan</label>
            <input
              {...register('serviceName', { required: true })}
              type="text"
              placeholder="Contoh: Netflix, Spotify, Internet Indihome"
              className="input"
            />
            {errors.serviceName && <p className="text-xs text-red-500 mt-1">Nama layanan wajib diisi</p>}
          </div>

          <div className="flex gap-2">
            <div className="flex-1">
              <label className="label">Biaya (Rp)</label>
              <input
                {...register('amount', { required: true, min: 1 })}
                type="number"
                placeholder="0"
                className="input"
              />
            </div>
            <div className="flex-1">
              <label className="label">Siklus Pembayaran</label>
              <select {...register('billingCycle')} className="input">
                {BILLING_CYCLES.map(c => (
                  <option key={c} value={c}>{getBillingCycleLabel(c)}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex gap-2">
            <div className="flex-1">
              <label className="label">Tanggal Perpanjangan Berikutnya</label>
              <input
                {...register('renewalDate', { required: true })}
                type="date"
                style={{ maxWidth: '100%', boxSizing: 'border-box', minWidth: '0' }}
                className="input"
              />
            </div>
            <div className="flex-1">
              <label className="label">Kategori</label>
              <select {...register('category')} className="input">
                <option value="Hiburan">Hiburan</option>
                <option value="Utilitas">Utilitas</option>
                <option value="Kerja">Pekerjaan</option>
                <option value="Kesehatan">Kesehatan</option>
                <option value="Lainnya">Lainnya</option>
              </select>
            </div>
          </div>

          <div>
            <label className="label">Status</label>
            <select {...register('status')} className="input">
              <option value="active">Aktif</option>
              <option value="paused">Dijeda</option>
              <option value="cancelled">Dibatalkan</option>
            </select>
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

export default function SubscriptionsPage() {
  const queryClient = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editingSub, setEditingSub] = useState<Subscription | undefined>();
  const [deletingSub, setDeletingSub] = useState<Subscription | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['subscriptions'],
    queryFn: async () => {
      const res = await api.get('/subscriptions');
      return res.data.data as { subscriptions: Subscription[] };
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/subscriptions/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscriptions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Langganan dihapus');
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: ({ id, newStatus }: { id: string; newStatus: SubscriptionStatus }) =>
      api.put(`/subscriptions/${id}`, { status: newStatus }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscriptions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Status langganan diperbarui');
    },
  });

  const handleDelete = (sub: Subscription) => {
    setDeletingSub(sub);
  };

  const subs = data?.subscriptions || [];
  const activeSubs = subs.filter(s => s.status === 'active');

  // Calculations
  const totalMonthlyCost = activeSubs.reduce(
    (sum, s) => sum + getMonthlyAmount(Number(s.amount), s.billingCycle),
    0
  );

  return (
    <div className="page-container relative overflow-hidden rounded-2xl border border-stone-200 min-h-[400px]">
      {/* Overlay Under Development */}
      <div className="absolute inset-0 z-20 backdrop-blur-[5px] bg-white/50 flex flex-col items-center justify-center text-center p-6">
        <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200/60 flex items-center justify-center mb-4 shadow-sm">
          <Repeat size={28} className="animate-pulse" style={{ color: '#C5A059' }} />
        </div>
        <h3 className="text-base font-bold text-gray-900 mb-1.5">Fitur Ini Dalam Tahap Pengembangan</h3>
        <p className="text-xs text-gray-500 max-w-xs leading-relaxed">
          Halaman ini disiapkan untuk pengembangan tagihan langganan bulanan lanjutan. Silakan gunakan menu keuangan lainnya terlebih dahulu.
        </p>
      </div>

      <div className="space-y-6 opacity-40 pointer-events-none select-none p-2">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Tagihan Langganan</h2>
            <p className="text-sm text-gray-400">Pantau pengeluaran berulang untuk layanan streaming, utilitas, atau software</p>
          </div>
          <button
            onClick={() => { setEditingSub(undefined); setShowModal(true); }}
            className="btn btn-primary btn-sm gap-1.5 sm:self-start"
          >
            <Plus size={14} /> Tambah Langganan
          </button>
        </div>
          {/* Summary Cost */}
          <div className="grid grid-cols-3 gap-3">
        <div className="stat-card flex justify-between items-center">
          <div>
            <p className="text-xs text-gray-500 mb-1">Estimasi Biaya Bulanan</p>
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalMonthlyCost)}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Repeat size={20} />
          </div>
        </div>

        <div className="stat-card flex justify-between items-center">
          <div>
            <p className="text-xs text-gray-500 mb-1">Langganan Aktif</p>
            <p className="text-2xl font-bold text-gray-900">{activeSubs.length} Layanan</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 size={20} />
          </div>
        </div>

        <div className="stat-card flex justify-between items-center">
          <div>
            <p className="text-xs text-gray-500 mb-1">Total Layanan Tercatat</p>
            <p className="text-2xl font-bold text-gray-900">{subs.length} Layanan</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <Repeat size={20} />
          </div>
        </div>
      </div>

      {/* Main List */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array(3).fill(0).map((_, i) => (
            <div key={i} className="card p-5 space-y-4">
              <div className="skeleton h-5 w-28" />
              <div className="skeleton h-6 w-32" />
              <div className="skeleton h-4 w-20" />
            </div>
          ))}
        </div>
      ) : subs.length === 0 ? (
        <div className="card p-8 text-center flex flex-col items-center justify-center min-h-[300px]">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-500 flex items-center justify-center mb-4">
            <Repeat size={24} />
          </div>
          <h3 className="font-semibold text-gray-800">Belum Ada Tagihan Langganan</h3>
          <p className="text-sm text-gray-400 mt-1 max-w-sm">Kelola tagihan langganan Spotify, Netflix, YouTube Premium, iCloud, dsb. agar pengeluaran terkendali.</p>
          <button
            onClick={() => { setEditingSub(undefined); setShowModal(true); }}
            className="btn btn-primary btn-sm mt-4 gap-1.5"
          >
            <Plus size={14} /> Tambah Layanan Pertama
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {subs.map((s) => {
            const isNearRenewal = new Date(s.renewalDate).getTime() - new Date().getTime() <= 7 * 24 * 60 * 60 * 1000 && s.status === 'active';
            
            return (
              <div key={s.id} className="card p-5 flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow">
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-gray-400">{s.category || 'Lainnya'}</span>
                        {isNearRenewal && (
                          <span className="flex items-center gap-0.5 text-[10px] text-amber-600 bg-amber-50 font-bold px-1.5 py-0.5 rounded">
                            <AlertTriangle size={10} /> Perpanjang Segera
                          </span>
                        )}
                      </div>
                      <h4 className="font-bold text-gray-900 text-base mt-1.5">{s.serviceName}</h4>
                    </div>

                    <div className="flex gap-0.5 flex-shrink-0">
                      <button
                        onClick={() => { setEditingSub(s); setShowModal(true); }}
                        className="btn btn-ghost btn-icon btn-sm text-gray-400 hover:text-blue-600"
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        onClick={() => handleDelete(s)}
                        className="btn btn-ghost btn-icon btn-sm text-gray-400 hover:text-red-500"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-between items-baseline mt-4">
                    <div>
                      <span className="text-lg font-bold text-gray-900">{formatCurrency(Number(s.amount))}</span>
                      <span className="text-xs text-gray-400 font-medium ml-1">/ {getBillingCycleLabel(s.billingCycle)}</span>
                    </div>
                    
                    <span className={`badge ${getStatusVariant(s.status)}`}>
                      {s.status === 'active' ? 'Aktif' : s.status === 'paused' ? 'Dijeda' : 'Batal'}
                    </span>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-3 border-t border-gray-100 text-xs">
                  <span className="text-gray-400 flex items-center gap-1">
                    <Calendar size={12} />
                    Tagihan: {formatDate(s.renewalDate)}
                  </span>

                  <button
                    onClick={() =>
                      toggleStatusMutation.mutate({
                        id: s.id,
                        newStatus: s.status === 'active' ? 'paused' : 'active',
                      })
                    }
                    className="btn btn-secondary btn-sm py-1 px-2.5 flex items-center gap-1 text-[11px]"
                  >
                    {s.status === 'active' ? (
                      <>
                        <Pause size={10} /> Jeda
                      </>
                    ) : (
                      <>
                        <Play size={10} /> Aktifkan
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      </div>

      {/* Subscription Modal */}
      <AnimatePresence>
        {showModal && (
          <SubModal
            sub={editingSub}
            onClose={() => { setShowModal(false); setEditingSub(undefined); }}
          />
        )}
        {deletingSub && (
          <DeleteConfirmModal
            title="Hapus Catatan Langganan?"
            description={`Apakah Anda yakin ingin menghapus catatan langganan untuk "${deletingSub.serviceName}"?`}
            onClose={() => setDeletingSub(null)}
            onConfirm={() => {
              deleteMutation.mutate(deletingSub.id, {
                onSuccess: () => setDeletingSub(null)
              });
            }}
            isPending={deleteMutation.isPending}
            itemDetails={[
              { label: 'Nama Layanan', value: deletingSub.serviceName },
              { label: 'Biaya', value: `${formatCurrency(Number(deletingSub.amount))} / ${getBillingCycleLabel(deletingSub.billingCycle)}` },
              { label: 'Kategori', value: deletingSub.category || 'Lainnya' },
            ]}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
