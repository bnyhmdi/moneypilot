import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Edit2, Trash2, CreditCard, ArrowUpRight, ArrowDownRight, Calendar, CheckCircle2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import api from '../api/axios';
import { formatCurrency, formatDate, getStatusLabel, getStatusVariant, getLocalDateString } from '../utils/formatters';
import type { Debt, Receivable, DebtStatus, ReceivableStatus } from '../types';
import toast from 'react-hot-toast';
import { DeleteConfirmModal } from '../components/layout/DeleteConfirmModal';

const DebtModal = ({ debt, onClose }: { debt?: Debt; onClose: () => void }) => {
  const queryClient = useQueryClient();
  const [displayAmount, setDisplayAmount] = useState<string>(
    debt?.amount ? Number(debt.amount).toLocaleString('id-ID') : ''
  );
  const [displayPaidAmount, setDisplayPaidAmount] = useState<string>(
    debt?.paidAmount ? Number(debt.paidAmount).toLocaleString('id-ID') : ''
  );
  const [amountError, setAmountError] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: {
      title: debt?.title || '',
      creditor: debt?.creditor || '',
      dueDate: getLocalDateString(debt?.dueDate),
      status: debt?.status || 'unpaid',
      notes: debt?.notes || '',
    },
  });

  const parseIndonesianNumber = (val: string): number => {
    const clean = val.replace(/\./g, '').replace(/,/g, '.');
    return clean ? Number(clean) : 0;
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>, setter: (v: string) => void) => {
    const val = e.target.value.replace(/\D/g, '');
    if (!val) {
      setter('');
      return;
    }
    setter(Number(val).toLocaleString('id-ID'));
  };

  const mutation = useMutation({
    mutationFn: (data: any) =>
      debt
        ? api.put(`/debts/${debt.id}`, data)
        : api.post('/debts', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['debts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success(debt ? 'Hutang diperbarui' : 'Hutang ditambahkan');
      onClose();
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Gagal menyimpan hutang'),
  });

  const onSubmit = (data: any) => {
    const amountVal = parseIndonesianNumber(displayAmount);
    const paidAmountVal = parseIndonesianNumber(displayPaidAmount);
    if (amountVal <= 0) {
      setAmountError(true);
      return;
    }
    setAmountError(false);
    mutation.mutate({
      ...data,
      amount: amountVal,
      paidAmount: paidAmountVal,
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
          {debt ? 'Edit Catatan Hutang' : 'Tambah Catatan Hutang'}
        </h2>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="label">Nama Hutang / Deskripsi</label>
            <input
              {...register('title', { required: true })}
              type="text"
              placeholder="Contoh: Cicilan Laptop, Pinjaman Bank"
              className="input"
            />
            {errors.title && <p className="text-xs text-red-500 mt-1">Nama hutang wajib diisi</p>}
          </div>

          <div>
            <label className="label">Pemberi Pinjaman (Kreditor)</label>
            <input
              {...register('creditor')}
              type="text"
              placeholder="Contoh: BCA, Budi"
              className="input"
            />
          </div>

          <div className="flex gap-2">
            <div className="flex-1">
              <label className="label">Jumlah Hutang (Rp)</label>
              <input
                type="text"
                value={displayAmount}
                onChange={(e) => {
                  setAmountError(false);
                  handleAmountChange(e, setDisplayAmount);
                }}
                placeholder="0"
                className="input"
              />
              {amountError && <p className="text-xs text-red-500 mt-1">Jumlah hutang harus lebih besar dari 0</p>}
            </div>
            <div className="flex-1">
              <label className="label">Telah Dibayar (Rp)</label>
              <input
                type="text"
                value={displayPaidAmount}
                onChange={(e) => handleAmountChange(e, setDisplayPaidAmount)}
                placeholder="0"
                className="input"
              />
            </div>
          </div>

          <div className="flex gap-2">
            <div className="flex-1">
              <label className="label">Jatuh Tempo</label>
              <input
                {...register('dueDate')}
                type="date"
                style={{ maxWidth: '100%', boxSizing: 'border-box', minWidth: '0' }}
                className="input"
              />
            </div>
            <div className="flex-1">
              <label className="label">Status</label>
              <select {...register('status')} className="input">
                <option value="unpaid">Belum Lunas</option>
                <option value="partial">Sebagian</option>
                <option value="paid">Lunas</option>
              </select>
            </div>
          </div>

          <div>
            <label className="label">Catatan</label>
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

const ReceivableModal = ({ receivable, onClose }: { receivable?: Receivable; onClose: () => void }) => {
  const queryClient = useQueryClient();
  const [displayAmount, setDisplayAmount] = useState<string>(
    receivable?.amount ? Number(receivable.amount).toLocaleString('id-ID') : ''
  );
  const [displayPaidAmount, setDisplayPaidAmount] = useState<string>(
    receivable?.paidAmount ? Number(receivable.paidAmount).toLocaleString('id-ID') : ''
  );
  const [amountError, setAmountError] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: {
      borrowerName: receivable?.borrowerName || '',
      dueDate: getLocalDateString(receivable?.dueDate),
      status: receivable?.status || 'unpaid',
      notes: receivable?.notes || '',
    },
  });

  const parseIndonesianNumber = (val: string): number => {
    const clean = val.replace(/\./g, '').replace(/,/g, '.');
    return clean ? Number(clean) : 0;
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>, setter: (v: string) => void) => {
    const val = e.target.value.replace(/\D/g, '');
    if (!val) {
      setter('');
      return;
    }
    setter(Number(val).toLocaleString('id-ID'));
  };

  const mutation = useMutation({
    mutationFn: (data: any) =>
      receivable
        ? api.put(`/receivables/${receivable.id}`, data)
        : api.post('/receivables', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['receivables'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success(receivable ? 'Piutang diperbarui' : 'Piutang ditambahkan');
      onClose();
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Gagal menyimpan piutang'),
  });

  const onSubmit = (data: any) => {
    const amountVal = parseIndonesianNumber(displayAmount);
    const paidAmountVal = parseIndonesianNumber(displayPaidAmount);
    if (amountVal <= 0) {
      setAmountError(true);
      return;
    }
    setAmountError(false);
    mutation.mutate({
      ...data,
      amount: amountVal,
      paidAmount: paidAmountVal,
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
          {receivable ? 'Edit Catatan Piutang' : 'Tambah Catatan Piutang'}
        </h2>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="label">Nama Peminjam</label>
            <input
              {...register('borrowerName', { required: true })}
              type="text"
              placeholder="Contoh: Rian, Susi"
              className="input"
            />
            {errors.borrowerName && <p className="text-xs text-red-500 mt-1">Nama peminjam wajib diisi</p>}
          </div>

          <div className="flex gap-2">
            <div className="flex-1">
              <label className="label">Jumlah Piutang (Rp)</label>
              <input
                type="text"
                value={displayAmount}
                onChange={(e) => {
                  setAmountError(false);
                  handleAmountChange(e, setDisplayAmount);
                }}
                placeholder="0"
                className="input"
              />
              {amountError && <p className="text-xs text-red-500 mt-1">Jumlah piutang harus lebih besar dari 0</p>}
            </div>
            <div className="flex-1">
              <label className="label">Telah Diterima (Rp)</label>
              <input
                type="text"
                value={displayPaidAmount}
                onChange={(e) => handleAmountChange(e, setDisplayPaidAmount)}
                placeholder="0"
                className="input"
              />
            </div>
          </div>

          <div className="flex gap-2">
            <div className="flex-1">
              <label className="label">Jatuh Tempo</label>
              <input
                {...register('dueDate')}
                type="date"
                style={{ maxWidth: '100%', boxSizing: 'border-box', minWidth: '0' }}
                className="input"
              />
            </div>
            <div className="flex-1">
              <label className="label">Status</label>
              <select {...register('status')} className="input">
                <option value="unpaid">Belum Lunas</option>
                <option value="partial">Sebagian</option>
                <option value="paid">Lunas</option>
              </select>
            </div>
          </div>

          <div>
            <label className="label">Catatan</label>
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

const InstallmentModal = ({ 
  item, 
  type, 
  onClose 
}: { 
  item: any; 
  type: 'debt' | 'receivable'; 
  onClose: () => void 
}) => {
  const queryClient = useQueryClient();
  const [displayAmount, setDisplayAmount] = useState('');
  const remaining = Number(item.amount) - Number(item.paidAmount);

  const parseIndonesianNumber = (val: string): number => {
    const clean = val.replace(/\./g, '').replace(/,/g, '.');
    return clean ? Number(clean) : 0;
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/\D/g, '');
    if (!val) {
      setDisplayAmount('');
      return;
    }
    setDisplayAmount(Number(val).toLocaleString('id-ID'));
  };

  const mutation = useMutation({
    mutationFn: (data: any) =>
      type === 'debt'
        ? api.put(`/debts/${item.id}`, data)
        : api.put(`/receivables/${item.id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [type === 'debt' ? 'debts' : 'receivables'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success(type === 'debt' ? 'Cicilan hutang disimpan' : 'Cicilan piutang disimpan');
      onClose();
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Gagal menyimpan cicilan'),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseIndonesianNumber(displayAmount);
    if (parsedAmount <= 0) {
      toast.error('Jumlah cicilan harus lebih besar dari 0');
      return;
    }
    if (parsedAmount > remaining) {
      toast.error(`Jumlah cicilan tidak boleh melebihi sisa tagihan (${formatCurrency(remaining)})`);
      return;
    }

    const newPaidAmount = Number(item.paidAmount) + parsedAmount;
    const newStatus = newPaidAmount >= Number(item.amount) ? 'paid' : 'partial';

    mutation.mutate({
      paidAmount: newPaidAmount,
      status: newStatus,
    });
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="modal-content p-6 max-w-sm w-full"
      >
        <h2 className="text-lg font-bold text-gray-900 mb-4">
          Bayar Cicilan / Angsuran
        </h2>
        
        <div className="mb-4 p-3 bg-stone-50 border border-stone-100 rounded-xl space-y-1">
          <p className="text-xs text-gray-500">Kreditor/Debitur: <span className="font-bold text-gray-700">{item.title || item.borrowerName}</span></p>
          <p className="text-xs text-gray-500">Total Tagihan: <span className="font-semibold text-gray-700">{formatCurrency(Number(item.amount))}</span></p>
          <p className="text-xs text-gray-500">Telah Dibayar: <span className="font-semibold text-emerald-600">{formatCurrency(Number(item.paidAmount))}</span></p>
          <p className="text-xs text-gray-500">Sisa Sisa Tagihan: <span className="font-bold text-amber-600">{formatCurrency(remaining)}</span></p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Jumlah Cicilan Baru (Rp)</label>
            <input
              type="text"
              value={displayAmount}
              onChange={handleAmountChange}
              placeholder="0"
              className="input text-lg font-bold text-stone-800"
              autoFocus
            />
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

export default function DebtsPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'debt' | 'receivable'>('debt');
  const [showModal, setShowModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any | null>(null);
  const [deletingItem, setDeletingItem] = useState<any | null>(null);
  const [installmentItem, setInstallmentItem] = useState<any | null>(null);
  const [installmentType, setInstallmentType] = useState<'debt' | 'receivable'>('debt');

  // Queries
  const { data: debtData, isLoading: debtLoading } = useQuery({
    queryKey: ['debts'],
    queryFn: async () => {
      const res = await api.get('/debts');
      return res.data.data as { debts: Debt[] };
    },
  });

  const { data: recData, isLoading: recLoading } = useQuery({
    queryKey: ['receivables'],
    queryFn: async () => {
      const res = await api.get('/receivables');
      return res.data.data as { receivables: Receivable[] };
    },
  });

  // Mutations
  const deleteDebtMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/debts/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['debts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Hutang dihapus');
    },
  });

  const deleteRecMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/receivables/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['receivables'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Piutang dihapus');
    },
  });

  const quickPayDebtMutation = useMutation({
    mutationFn: (debt: Debt) => api.put(`/debts/${debt.id}`, { status: 'paid', paidAmount: debt.amount }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['debts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Hutang ditandai lunas');
    },
  });

  const quickPayRecMutation = useMutation({
    mutationFn: (rec: Receivable) => api.put(`/receivables/${rec.id}`, { status: 'paid', paidAmount: rec.amount }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['receivables'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Piutang ditandai lunas');
    },
  });

  const handleDelete = (item: any) => {
    setDeletingItem(item);
  };

  const debts = debtData?.debts || [];
  const receivables = recData?.receivables || [];

  // Calcs for Debts
  const unpaidDebts = debts.filter(d => d.status !== 'paid');
  const totalDebtAmount = debts.reduce((sum, d) => sum + Number(d.amount), 0);
  const totalDebtPaid = debts.reduce((sum, d) => sum + Number(d.paidAmount), 0);
  const remainingDebt = totalDebtAmount - totalDebtPaid;

  // Calcs for Receivables
  const unpaidRecs = receivables.filter(r => r.status !== 'paid');
  const totalRecAmount = receivables.reduce((sum, r) => sum + Number(r.amount), 0);
  const totalRecPaid = receivables.reduce((sum, r) => sum + Number(r.paidAmount), 0);
  const remainingRec = totalRecAmount - totalRecPaid;

  const isLoading = debtLoading || recLoading;

  return (
    <div className="page-container space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Hutang & Piutang</h2>
          <p className="text-sm text-gray-400">Pantau pinjaman uang yang harus Anda bayar dan yang berhak Anda terima</p>
        </div>
        
        <button
          onClick={() => { setSelectedItem(null); setShowModal(true); }}
          className="btn btn-primary btn-sm gap-1.5"
        >
          <Plus size={14} /> Tambah Catatan
        </button>
      </div>

      {/* Tabs switcher */}
      <div className="flex gap-1 border-b border-gray-200">
        <button
          onClick={() => setActiveTab('debt')}
          className={`px-4 py-2 text-sm font-semibold border-b-2 transition-all ${
            activeTab === 'debt'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Hutang Saya ({unpaidDebts.length})
        </button>
        <button
          onClick={() => setActiveTab('receivable')}
          className={`px-4 py-2 text-sm font-semibold border-b-2 transition-all ${
            activeTab === 'receivable'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Piutang Saya ({unpaidRecs.length})
        </button>
      </div>

      {/* Summary Cards */}
      {activeTab === 'debt' ? (
        <div className="grid grid-cols-3 gap-3">
          <div className="stat-card flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
            <div>
              <p className="text-xs text-gray-500 mb-1">Total Hutang</p>
              <p className="text-lg sm:text-2xl font-bold text-gray-900">{formatCurrency(totalDebtAmount)}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-red-50 text-red-500 flex items-center justify-center">
              <ArrowDownRight size={20} />
            </div>
          </div>
          <div className="stat-card flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
            <div>
              <p className="text-xs text-gray-500 mb-1">Telah Dibayar</p>
              <p className="text-lg sm:text-2xl font-bold text-emerald-600">{formatCurrency(totalDebtPaid)}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 size={20} />
            </div>
          </div>
          <div className="stat-card flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
            <div>
              <p className="text-xs text-gray-500 mb-1">Sisa Pinjaman</p>
              <p className="text-lg sm:text-2xl font-bold text-amber-600">{formatCurrency(remainingDebt)}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <CreditCard size={20} />
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-3">
          <div className="stat-card flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
            <div>
              <p className="text-xs text-gray-500 mb-1">Total Piutang</p>
              <p className="text-lg sm:text-2xl font-bold text-gray-900">{formatCurrency(totalRecAmount)}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <ArrowUpRight size={20} />
            </div>
          </div>
          <div className="stat-card flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
            <div>
              <p className="text-xs text-gray-500 mb-1">Telah Diterima</p>
              <p className="text-lg sm:text-2xl font-bold text-emerald-600">{formatCurrency(totalRecPaid)}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 size={20} />
            </div>
          </div>
          <div className="stat-card flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
            <div>
              <p className="text-xs text-gray-500 mb-1">Sisa Piutang</p>
              <p className="text-lg sm:text-2xl font-bold text-amber-600">{formatCurrency(remainingRec)}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <CreditCard size={20} />
            </div>
          </div>
        </div>
      )}

      {/* Main Table List */}
      {isLoading ? (
        <div className="card p-6">
          <div className="space-y-3">
            <div className="skeleton h-10 w-full" />
            <div className="skeleton h-14 w-full" />
            <div className="skeleton h-14 w-full" />
          </div>
        </div>
      ) : activeTab === 'debt' ? (
        debts.length === 0 ? (
          <div className="card p-8 text-center flex flex-col items-center justify-center min-h-[300px]">
            <div className="w-12 h-12 rounded-xl bg-red-50 text-red-500 flex items-center justify-center mb-4">
              <CreditCard size={24} />
            </div>
            <h3 className="font-semibold text-gray-800">Tidak Ada Catatan Hutang</h3>
            <p className="text-sm text-gray-400 mt-1 max-w-sm">Bagus! Anda tidak memiliki catatan hutang saat ini.</p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="card overflow-hidden hidden sm:block">
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Nama Pinjaman</th>
                      <th>Pemberi Pinjaman</th>
                      <th>Jumlah</th>
                      <th>Terbayar</th>
                      <th>Sisa</th>
                      <th>Status</th>
                      <th>Jatuh Tempo</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {debts.map(d => {
                      const remaining = Number(d.amount) - Number(d.paidAmount);
                      return (
                        <tr key={d.id}>
                          <td className="font-bold text-gray-800">
                            {d.title}
                            {d.notes && <p className="text-xs text-gray-400 font-normal mt-0.5">{d.notes}</p>}
                          </td>
                          <td>{d.creditor || '—'}</td>
                          <td>{formatCurrency(Number(d.amount))}</td>
                          <td className="text-emerald-600">{formatCurrency(Number(d.paidAmount))}</td>
                          <td className="font-semibold text-gray-700">{formatCurrency(remaining)}</td>
                          <td>
                            <span className={`badge ${getStatusVariant(d.status)}`}>{getStatusLabel(d.status)}</span>
                          </td>
                          <td className="text-xs text-gray-500 flex items-center gap-1 mt-1 border-b-0">
                            <Calendar size={12} />
                            {d.dueDate ? formatDate(d.dueDate, 'medium') : '—'}
                          </td>
                          <td>
                            <div className="flex gap-1.5">
                              {d.status !== 'paid' && (
                                <>
                                  <button 
                                    onClick={() => { setInstallmentItem(d); setInstallmentType('debt'); }} 
                                    className="btn btn-secondary btn-sm text-xs py-1"
                                    style={{ background: 'rgba(197, 160, 89, 0.1)', color: '#C5A059', border: '1px solid rgba(197, 160, 89, 0.2)' }}
                                  >
                                    Cicil
                                  </button>
                                  <button onClick={() => quickPayDebtMutation.mutate(d)} className="btn btn-secondary btn-sm text-xs py-1">Lunas</button>
                                </>
                              )}
                              <button onClick={() => { setSelectedItem(d); setShowModal(true); }} className="btn btn-ghost btn-icon btn-sm text-gray-400 hover:text-blue-600"><Edit2 size={13} /></button>
                              <button onClick={() => handleDelete(d)} className="btn btn-ghost btn-icon btn-sm text-gray-400 hover:text-red-500"><Trash2 size={13} /></button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
            {/* Mobile card list for debts */}
            <div className="sm:hidden space-y-3">
              {debts.map(d => {
                const remaining = Number(d.amount) - Number(d.paidAmount);
                return (
                  <div key={d.id} className="debt-card-mobile">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-gray-800 text-sm truncate">{d.title}</p>
                        {d.creditor && <p className="text-xs text-gray-400 mt-0.5">{d.creditor}</p>}
                      </div>
                      <span className={`badge ${getStatusVariant(d.status)} flex-shrink-0`}>{getStatusLabel(d.status)}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 mb-3">
                      <div><p className="text-[10px] text-gray-400">Total</p><p className="text-xs font-bold text-gray-700">{formatCurrency(Number(d.amount))}</p></div>
                      <div><p className="text-[10px] text-gray-400">Terbayar</p><p className="text-xs font-bold text-emerald-600">{formatCurrency(Number(d.paidAmount))}</p></div>
                      <div><p className="text-[10px] text-gray-400">Sisa</p><p className="text-xs font-bold text-gray-800">{formatCurrency(remaining)}</p></div>
                    </div>
                    {d.dueDate && <p className="text-[10px] text-gray-400 mb-3 flex items-center gap-1"><Calendar size={10}/>{formatDate(d.dueDate, 'medium')}</p>}
                    <div className="flex gap-2 pt-2 border-t border-gray-100">
                      {d.status !== 'paid' && (
                        <>
                          <button 
                            onClick={() => { setInstallmentItem(d); setInstallmentType('debt'); }} 
                            className="btn btn-secondary btn-sm text-xs flex-1"
                            style={{ background: 'rgba(197, 160, 89, 0.1)', color: '#C5A059', border: '1px solid rgba(197, 160, 89, 0.2)' }}
                          >
                            Cicil
                          </button>
                          <button onClick={() => quickPayDebtMutation.mutate(d)} className="btn btn-secondary btn-sm text-xs flex-1">Lunas</button>
                        </>
                      )}
                      <button onClick={() => { setSelectedItem(d); setShowModal(true); }} className="btn btn-ghost btn-icon btn-sm text-gray-400 hover:text-blue-600"><Edit2 size={13}/></button>
                      <button onClick={() => handleDelete(d)} className="btn btn-ghost btn-icon btn-sm text-gray-400 hover:text-red-500"><Trash2 size={13}/></button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )
      ) : receivables.length === 0 ? (
        <div className="card p-8 text-center flex flex-col items-center justify-center min-h-[300px]">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-500 flex items-center justify-center mb-4">
            <CreditCard size={24} />
          </div>
          <h3 className="font-semibold text-gray-800">Tidak Ada Catatan Piutang</h3>
          <p className="text-sm text-gray-400 mt-1 max-w-sm">Anda belum mencatat pinjaman yang diberikan ke orang lain.</p>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="card overflow-hidden hidden sm:block">
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Nama Piutang</th>
                    <th>Peminjam (Borrower)</th>
                    <th>Jumlah</th>
                    <th>Diterima</th>
                    <th>Sisa</th>
                    <th>Status</th>
                    <th>Jatuh Tempo</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {receivables.map(r => {
                    const remaining = Number(r.amount) - Number(r.paidAmount);
                    return (
                      <tr key={r.id}>
                        <td className="font-bold text-gray-800">
                          Pinjaman
                          {r.notes && <p className="text-xs text-gray-400 font-normal mt-0.5">{r.notes}</p>}
                        </td>
                        <td>{r.borrowerName}</td>
                        <td>{formatCurrency(Number(r.amount))}</td>
                        <td className="text-emerald-600">{formatCurrency(Number(r.paidAmount))}</td>
                        <td className="font-semibold text-gray-700">{formatCurrency(remaining)}</td>
                        <td>
                          <span className={`badge ${getStatusVariant(r.status)}`}>{getStatusLabel(r.status)}</span>
                        </td>
                        <td className="text-xs text-gray-500 flex items-center gap-1 mt-1 border-b-0">
                          <Calendar size={12} />
                          {r.dueDate ? formatDate(r.dueDate, 'medium') : '—'}
                        </td>
                        <td>
                          <div className="flex gap-1.5">
                            {r.status !== 'paid' && (
                              <>
                                <button 
                                  onClick={() => { setInstallmentItem(r); setInstallmentType('receivable'); }} 
                                  className="btn btn-secondary btn-sm text-xs py-1"
                                  style={{ background: 'rgba(197, 160, 89, 0.1)', color: '#C5A059', border: '1px solid rgba(197, 160, 89, 0.2)' }}
                                >
                                  Cicil
                                </button>
                                <button onClick={() => quickPayRecMutation.mutate(r)} className="btn btn-secondary btn-sm text-xs py-1">Lunas</button>
                              </>
                            )}
                            <button onClick={() => { setSelectedItem(r); setShowModal(true); }} className="btn btn-ghost btn-icon btn-sm text-gray-400 hover:text-blue-600"><Edit2 size={13} /></button>
                            <button onClick={() => handleDelete(r)} className="btn btn-ghost btn-icon btn-sm text-gray-400 hover:text-red-500"><Trash2 size={13} /></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          {/* Mobile card list for receivables */}
          <div className="sm:hidden space-y-3">
            {receivables.map(r => {
              const remaining = Number(r.amount) - Number(r.paidAmount);
              return (
                <div key={r.id} className="debt-card-mobile">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-gray-800 text-sm truncate">Pinjaman ke {r.borrowerName}</p>
                      {r.notes && <p className="text-xs text-gray-400 mt-0.5">{r.notes}</p>}
                    </div>
                    <span className={`badge ${getStatusVariant(r.status)} flex-shrink-0`}>{getStatusLabel(r.status)}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 mb-3">
                    <div><p className="text-[10px] text-gray-400">Total</p><p className="text-xs font-bold text-gray-700">{formatCurrency(Number(r.amount))}</p></div>
                    <div><p className="text-[10px] text-gray-400">Diterima</p><p className="text-xs font-bold text-emerald-600">{formatCurrency(Number(r.paidAmount))}</p></div>
                    <div><p className="text-[10px] text-gray-400">Sisa</p><p className="text-xs font-bold text-gray-800">{formatCurrency(remaining)}</p></div>
                  </div>
                  {r.dueDate && <p className="text-[10px] text-gray-400 mb-3 flex items-center gap-1"><Calendar size={10}/>{formatDate(r.dueDate, 'medium')}</p>}
                  <div className="flex gap-2 pt-2 border-t border-gray-100">
                    {r.status !== 'paid' && (
                      <>
                        <button 
                          onClick={() => { setInstallmentItem(r); setInstallmentType('receivable'); }} 
                          className="btn btn-secondary btn-sm text-xs flex-1"
                          style={{ background: 'rgba(197, 160, 89, 0.1)', color: '#C5A059', border: '1px solid rgba(197, 160, 89, 0.2)' }}
                        >
                          Cicil
                        </button>
                        <button onClick={() => quickPayRecMutation.mutate(r)} className="btn btn-secondary btn-sm text-xs flex-1">Lunas</button>
                      </>
                    )}
                    <button onClick={() => { setSelectedItem(r); setShowModal(true); }} className="btn btn-ghost btn-icon btn-sm text-gray-400 hover:text-blue-600"><Edit2 size={13}/></button>
                    <button onClick={() => handleDelete(r)} className="btn btn-ghost btn-icon btn-sm text-gray-400 hover:text-red-500"><Trash2 size={13}/></button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Forms Modals */}
      <AnimatePresence>
        {showModal && activeTab === 'debt' && (
          <DebtModal
            debt={selectedItem}
            onClose={() => { setShowModal(false); setSelectedItem(null); }}
          />
        )}
        {showModal && activeTab === 'receivable' && (
          <ReceivableModal
            receivable={selectedItem}
            onClose={() => { setShowModal(false); setSelectedItem(null); }}
          />
        )}
        {deletingItem && (
          <DeleteConfirmModal
            title={activeTab === 'debt' ? 'Hapus Catatan Hutang?' : 'Hapus Catatan Piutang?'}
            description="Apakah Anda yakin ingin menghapus catatan ini? Tindakan ini tidak dapat dibatalkan."
            onClose={() => setDeletingItem(null)}
            onConfirm={() => {
              if (activeTab === 'debt') {
                deleteDebtMutation.mutate(deletingItem.id, {
                  onSuccess: () => setDeletingItem(null)
                });
              } else {
                deleteRecMutation.mutate(deletingItem.id, {
                  onSuccess: () => setDeletingItem(null)
                });
              }
            }}
            isPending={activeTab === 'debt' ? deleteDebtMutation.isPending : deleteRecMutation.isPending}
            itemDetails={[
              { label: activeTab === 'debt' ? 'Pemberi Pinjaman' : 'Peminjam', value: activeTab === 'debt' ? deletingItem.creditor || '—' : deletingItem.borrowerName },
              { label: 'Jumlah', value: formatCurrency(Number(deletingItem.amount)) },
              { label: 'Sisa', value: formatCurrency(Number(deletingItem.amount) - Number(deletingItem.paidAmount)) },
            ]}
          />
        )}
        {installmentItem && (
          <InstallmentModal
            item={installmentItem}
            type={installmentType}
            onClose={() => setInstallmentItem(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
