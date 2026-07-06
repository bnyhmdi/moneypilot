import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Edit2, Trash2, Target, Award, Calendar, AlertCircle, Percent } from 'lucide-react';
import { useForm } from 'react-hook-form';
import api from '../api/axios';
import { formatCurrency, formatDate, getLocalDateString } from '../utils/formatters';
import type { SavingsGoal } from '../types';
import toast from 'react-hot-toast';
import { DeleteConfirmModal } from '../components/layout/DeleteConfirmModal';

const GoalModal = ({ goal, onClose }: { goal?: SavingsGoal; onClose: () => void }) => {
  const queryClient = useQueryClient();
  
  const formatInitial = (val: number | string | undefined) => {
    if (val === undefined || val === '') return '';
    return new Intl.NumberFormat('id-ID').format(Number(val));
  };

  const [displayTarget, setDisplayTarget] = useState(formatInitial(goal?.targetAmount));
  const [displayCurrent, setDisplayCurrent] = useState(formatInitial(goal?.currentAmount));

  const { register, handleSubmit, formState: { errors }, setValue } = useForm({
    defaultValues: {
      title: goal?.title || '',
      description: goal?.description || '',
      targetAmount: goal?.targetAmount || '',
      currentAmount: goal?.currentAmount || 0,
      targetDate: getLocalDateString(goal?.targetDate),
      reminderFrequency: goal?.reminderFrequency || 'none',
    },
  });

  const handleTargetChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '');
    if (!raw) {
      setDisplayTarget('');
      setValue('targetAmount', '');
      return;
    }
    const formatted = new Intl.NumberFormat('id-ID').format(Number(raw));
    setDisplayTarget(formatted);
    setValue('targetAmount', Number(raw) as any);
  };

  const handleCurrentChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '');
    if (!raw) {
      setDisplayCurrent('');
      setValue('currentAmount', 0);
      return;
    }
    const formatted = new Intl.NumberFormat('id-ID').format(Number(raw));
    setDisplayCurrent(formatted);
    setValue('currentAmount', Number(raw));
  };

  const mutation = useMutation({
    mutationFn: (data: any) =>
      goal
        ? api.put(`/savings-goals/${goal.id}`, data)
        : api.post('/savings-goals', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['savings-goals'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success(goal ? 'Target tabungan diperbarui' : 'Target tabungan ditambahkan');
      onClose();
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Gagal menyimpan target'),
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
          {goal ? 'Edit Target Tabungan' : 'Tambah Target Tabungan'}
        </h2>

        <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-4">
          <div>
            <label className="label">Judul Target</label>
            <input
              {...register('title', { required: true })}
              type="text"
              placeholder="Contoh: Beli Laptop Baru, DP Rumah"
              className={`input ${errors.title ? 'input-error' : ''}`}
            />
            {errors.title && <p className="text-xs text-red-500 mt-1">Judul target wajib diisi</p>}
          </div>

          <div>
            <label className="label">Deskripsi (opsional)</label>
            <textarea
              {...register('description')}
              placeholder="Tambahkan detail target..."
              className="input min-h-20"
            />
          </div>

          <div className="flex gap-2">
            <div className="flex-1">
              <label className="label">Jumlah Target (Rp)</label>
              <input
                type="text"
                placeholder="Contoh: 4.000.000"
                value={displayTarget}
                onChange={handleTargetChange}
                className="input font-semibold"
                required
              />
            </div>
            <div className="flex-1">
              <label className="label">Terkumpul Awal (Rp)</label>
              <input
                type="text"
                placeholder="0"
                value={displayCurrent}
                onChange={handleCurrentChange}
                className="input font-semibold"
                disabled={!!goal}
              />
            </div>
          </div>

          <div>
            <label className="label">Tanggal Target Tercapai</label>
            <input
              {...register('targetDate')}
              type="date"
              style={{ maxWidth: '100%', boxSizing: 'border-box', minWidth: '0' }}
              className="input"
            />
          </div>

          <div>
            <label className="label">Ingatkan Saya Menabung</label>
            <select
              {...register('reminderFrequency')}
              className="input"
            >
              <option value="none">Tidak ada pengingat</option>
              <option value="daily">Harian</option>
              <option value="weekly">Mingguan</option>
              <option value="monthly">Bulanan</option>
              <option value="yearly">Tahunan</option>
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

const AddContributionModal = ({ goal, onClose }: { goal: SavingsGoal; onClose: () => void }) => {
  const queryClient = useQueryClient();
  const [displayAmount, setDisplayAmount] = useState('');
  const [amount, setAmount] = useState(0);

  const mutation = useMutation({
    mutationFn: () =>
      api.put(`/savings-goals/${goal.id}`, {
        currentAmount: Number(goal.currentAmount) + amount,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['savings-goals'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Tabungan berhasil ditambahkan');
      onClose();
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Gagal menambahkan tabungan'),
  });

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '');
    if (!raw) {
      setDisplayAmount('');
      setAmount(0);
      return;
    }
    const formatted = new Intl.NumberFormat('id-ID').format(Number(raw));
    setDisplayAmount(formatted);
    setAmount(Number(raw));
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="modal-content p-6"
      >
        <h2 className="text-lg font-bold text-gray-900 mb-2">Tambah Tabungan</h2>
        <p className="text-xs text-gray-400 mb-5">Masukkan jumlah uang yang ingin ditambahkan ke target "{goal.title}"</p>

        <div className="space-y-4">
          <div>
            <label className="label">Jumlah Tabungan (Rp)</label>
            <input
              value={displayAmount}
              onChange={handleAmountChange}
              type="text"
              placeholder="Contoh: 500.000"
              className="input font-semibold text-lg"
              autoFocus
              required
            />
          </div>

          <div className="flex gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn btn-secondary flex-1">Batal</button>
            <button
              onClick={() => mutation.mutate()}
              className="btn btn-primary flex-1"
              disabled={amount <= 0 || mutation.isPending}
            >
              {mutation.isPending ? 'Menambahkan...' : 'Tambah'}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default function SavingsPage() {
  const queryClient = useQueryClient();
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [showContribModal, setShowContribModal] = useState<SavingsGoal | null>(null);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | undefined>();
  const [deletingGoal, setDeletingGoal] = useState<SavingsGoal | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['savings-goals'],
    queryFn: async () => {
      const res = await api.get('/savings-goals');
      return res.data.data as { goals: SavingsGoal[] };
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/savings-goals/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['savings-goals'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Target tabungan dihapus');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Gagal menghapus target'),
  });

  const completeMutation = useMutation({
    mutationFn: (goal: SavingsGoal) =>
      api.put(`/savings-goals/${goal.id}`, { isCompleted: !goal.isCompleted }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['savings-goals'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Status target tabungan diperbarui');
    },
  });

  const handleDelete = (goal: SavingsGoal) => {
    setDeletingGoal(goal);
  };

  const goals = data?.goals || [];
  const activeGoals = goals.filter(g => !g.isCompleted);
  const completedGoals = goals.filter(g => g.isCompleted);

  const totalSaved = activeGoals.reduce((sum, g) => sum + Number(g.currentAmount), 0);
  const totalTarget = goals.reduce((sum, g) => sum + Number(g.targetAmount), 0);
  const progressRatio = totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0;

  return (
    <div className="page-container space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Target Tabungan</h2>
          <p className="text-sm text-gray-400">Rencanakan dan pantau perkembangan target finansial Anda</p>
        </div>
        <button
          onClick={() => { setEditingGoal(undefined); setShowGoalModal(true); }}
          className="btn btn-primary btn-sm gap-1.5 sm:self-start"
        >
          <Plus size={14} /> Tambah Target
        </button>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="stat-card flex justify-between items-center">
          <div>
            <p className="text-xs text-gray-500 mb-1">Total Tabungan</p>
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalSaved)}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Target size={20} />
          </div>
        </div>

        <div className="stat-card flex justify-between items-center">
          <div>
            <p className="text-xs text-gray-500 mb-1">Target Keseluruhan</p>
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalTarget)}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Award size={20} />
          </div>
        </div>

        <div className="stat-card flex justify-between items-center">
          <div>
            <p className="text-xs text-gray-500 mb-1">Progress Rasio</p>
            <p className="text-2xl font-bold text-gray-900">{progressRatio.toFixed(1)}%</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <Percent size={20} />
          </div>
        </div>

        <div className="stat-card flex justify-between items-center">
          <div>
            <p className="text-xs text-gray-500 mb-1">Target Selesai</p>
            <p className="text-2xl font-bold text-gray-900">{completedGoals.length} / {goals.length}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Award size={20} />
          </div>
        </div>
      </div>

      {/* Main List */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array(3).fill(0).map((_, i) => (
            <div key={i} className="card p-5 space-y-4">
              <div className="flex justify-between"><div className="skeleton h-5 w-24" /><div className="skeleton h-5 w-12" /></div>
              <div className="skeleton h-4 w-40" />
              <div className="skeleton h-2 w-full" />
              <div className="skeleton h-4 w-28" />
            </div>
          ))}
        </div>
      ) : goals.length === 0 ? (
        <div className="card p-8 text-center flex flex-col items-center justify-center min-h-[300px]">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-500 flex items-center justify-center mb-4">
            <Target size={24} />
          </div>
          <h3 className="font-semibold text-gray-800">Belum Ada Target Tabungan</h3>
          <p className="text-sm text-gray-400 mt-1 max-w-sm">Tentukan target seperti menabung untuk liburan, dana darurat, atau pembelian besar.</p>
          <button
            onClick={() => { setEditingGoal(undefined); setShowGoalModal(true); }}
            className="btn btn-primary btn-sm mt-4 gap-1.5"
          >
            <Plus size={14} /> Buat Target Pertama
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Active Goals Section */}
          {activeGoals.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Target Aktif ({activeGoals.length})</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {activeGoals.map(g => {
                  const percent = Number(g.targetAmount) > 0 ? (Number(g.currentAmount) / Number(g.targetAmount)) * 100 : 0;
                  return (
                    <div key={g.id} className="card p-5 flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow">
                      <div>
                        <div className="flex items-start justify-between">
                          <div>
                            <h4 className="font-bold text-gray-900 text-base">{g.title}</h4>
                            <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">{g.description || 'Tidak ada deskripsi'}</p>
                          </div>
                          <div className="flex gap-0.5 flex-shrink-0">
                            <button
                              onClick={() => { setEditingGoal(g); setShowGoalModal(true); }}
                              className="btn btn-ghost btn-icon btn-sm text-gray-400 hover:text-blue-600"
                            >
                              <Edit2 size={13} />
                            </button>
                            <button
                              onClick={() => handleDelete(g)}
                              className="btn btn-ghost btn-icon btn-sm text-gray-400 hover:text-red-500"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>

                        <div className="flex justify-between items-baseline mt-4">
                          <span className="text-base font-bold text-emerald-600">{formatCurrency(Number(g.currentAmount))}</span>
                          <span className="text-xs text-gray-400">Target: {formatCurrency(Number(g.targetAmount))}</span>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div className="space-y-1">
                          <div className="progress-bar">
                            <div className="progress-fill bg-emerald-500" style={{ width: `${Math.min(100, percent)}%` }} />
                          </div>
                          <div className="flex justify-between text-xs font-semibold text-gray-500">
                            <span>Sisa: {formatCurrency(Math.max(0, Number(g.targetAmount) - Number(g.currentAmount)))}</span>
                            <span>{percent.toFixed(0)}%</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <span className="text-xs text-gray-400 flex items-center gap-1.5 flex-wrap">
                            <Calendar size={13} />
                            {g.targetDate ? formatDate(g.targetDate) : 'Tidak ada tenggat'}
                            {g.reminderFrequency && g.reminderFrequency !== 'none' && (
                              <span className="badge badge-info text-[9px] py-0 px-1 text-[9px] uppercase font-bold scale-90">
                                🔔 {g.reminderFrequency === 'daily' ? 'Harian' : g.reminderFrequency === 'weekly' ? 'Mingguan' : 'Bulanan'}
                              </span>
                            )}
                          </span>
                          
                          <div className="flex gap-1">
                            <button
                              onClick={() => completeMutation.mutate(g)}
                              className="btn btn-ghost btn-sm text-xs py-1"
                              title="Tandai selesai"
                            >
                              Selesai
                            </button>
                            <button
                              onClick={() => setShowContribModal(g)}
                              className="btn btn-primary btn-sm text-xs py-1 px-3"
                            >
                              Nabung
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Completed Goals Section */}
          {completedGoals.length > 0 && (
            <div className="space-y-3 pt-4">
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Target Tercapai ({completedGoals.length})</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {completedGoals.map(g => (
                  <div key={g.id} className="card p-5 bg-emerald-50/20 border-emerald-100 flex flex-col justify-between space-y-4">
                    <div>
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <h4 className="font-bold text-gray-800 text-base line-through">{g.title}</h4>
                            <span className="badge badge-success text-[10px] py-0 px-2 font-bold">TERCAPAI</span>
                          </div>
                          <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">{g.description || 'Tidak ada deskripsi'}</p>
                        </div>
                        <div className="flex gap-0.5 flex-shrink-0">
                          <button
                            onClick={() => completeMutation.mutate(g)}
                            className="btn btn-ghost btn-icon btn-sm text-gray-400 hover:text-amber-600"
                            title="Aktifkan kembali"
                          >
                            <AlertCircle size={13} />
                          </button>
                          <button
                            onClick={() => handleDelete(g)}
                            className="btn btn-ghost btn-icon btn-sm text-gray-400 hover:text-red-500"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>

                      <div className="flex justify-between items-baseline mt-4">
                        <span className="text-base font-bold text-emerald-600">{formatCurrency(Number(g.currentAmount))}</span>
                        <span className="text-xs text-gray-400">Target: {formatCurrency(Number(g.targetAmount))}</span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="progress-bar">
                        <div className="progress-fill bg-emerald-600" style={{ width: '100%' }} />
                      </div>
                      <div className="text-xs text-emerald-700 font-semibold text-right">100%</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Goal Modal */}
      <AnimatePresence>
        {showGoalModal && (
          <GoalModal
            goal={editingGoal}
            onClose={() => { setShowGoalModal(false); setEditingGoal(undefined); }}
          />
        )}
      </AnimatePresence>

      {/* Contribution Modal */}
      <AnimatePresence>
        {showContribModal && (
          <AddContributionModal
            goal={showContribModal}
            onClose={() => setShowContribModal(null)}
          />
        )}
        {deletingGoal && (
          <DeleteConfirmModal
            title="Hapus Target Tabungan?"
            description={`Apakah Anda yakin ingin menghapus target tabungan "${deletingGoal.title}"?`}
            onClose={() => setDeletingGoal(null)}
            onConfirm={() => {
              deleteMutation.mutate(deletingGoal.id, {
                onSuccess: () => setDeletingGoal(null)
              });
            }}
            isPending={deleteMutation.isPending}
            itemDetails={[
              { label: 'Target', value: deletingGoal.title },
              { label: 'Jumlah Target', value: formatCurrency(Number(deletingGoal.targetAmount)) },
              { label: 'Terkumpul', value: formatCurrency(Number(deletingGoal.currentAmount)) },
            ]}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
