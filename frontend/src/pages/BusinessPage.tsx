import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Store, Plus, Edit2, Trash2, Calendar, Download, 
  ShoppingBag, CreditCard, Wallet, Percent, Tag, 
  Printer, CheckCircle2, AlertTriangle, X 
} from 'lucide-react';
import api from '../api/axios';
import toast from 'react-hot-toast';
import { formatCurrency } from '../utils/formatters';

// Dot separator formatting helpers
const formatNumberWithDots = (val: string) => {
  const clean = val.toString().replace(/\D/g, '');
  if (!clean) return '';
  return Number(clean).toLocaleString('id-ID');
};

const parseDotsToNumber = (val: string) => {
  if (!val) return 0;
  return Number(val.toString().replace(/\./g, ''));
};

export default function BusinessPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'orders' | 'expenses'>('orders');
  
  // Single date picker initialized automatically to the user's local phone date (sv-SE outputs YYYY-MM-DD)
  const [filterDate, setFilterDate] = useState<string>(() => {
    return new Date().toLocaleDateString('sv-SE');
  });

  // Modal open states
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [editingOrder, setEditingOrder] = useState<any | null>(null);
  
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState<any | null>(null);

  // Custom premium delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState<{
    type: 'single-order' | 'single-expense' | 'all-orders' | 'all-expenses';
    id?: string;
    name?: string;
  } | null>(null);

  // 1. Fetch entire business data filtered by single date
  const { data: businessData, isLoading } = useQuery({
    queryKey: ['business-data', filterDate],
    queryFn: async () => {
      const res = await api.get('/business', {
        params: { date: filterDate || undefined }
      });
      return res.data.data;
    }
  });

  // 2. Orders CRUD Mutations
  const createOrderMutation = useMutation({
    mutationFn: (data: any) => api.post('/business/orders', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business-data'] });
      toast.success('Pesanan berhasil ditambahkan');
      setShowOrderModal(false);
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Gagal menambahkan pesanan')
  });

  const updateOrderMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => api.put(`/business/orders/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business-data'] });
      toast.success('Pesanan diperbarui');
      setShowOrderModal(false);
      setEditingOrder(null);
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Gagal memperbarui pesanan')
  });

  const deleteOrderMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/business/orders/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business-data'] });
      toast.success('Pesanan berhasil dihapus');
      setDeleteTarget(null);
    },
    onError: () => toast.error('Gagal menghapus pesanan')
  });

  const deleteAllOrdersMutation = useMutation({
    mutationFn: () => api.delete('/business/orders-all'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business-data'] });
      toast.success('Semua pesanan berhasil dibersihkan');
      setDeleteTarget(null);
    },
    onError: () => toast.error('Gagal membersihkan pesanan')
  });

  // 3. Expenses CRUD Mutations
  const createExpenseMutation = useMutation({
    mutationFn: (data: any) => api.post('/business/expenses', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business-data'] });
      toast.success('Pengeluaran berhasil ditambahkan');
      setShowExpenseModal(false);
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Gagal menambahkan pengeluaran')
  });

  const updateExpenseMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => api.put(`/business/expenses/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business-data'] });
      toast.success('Pengeluaran diperbarui');
      setShowExpenseModal(false);
      setEditingExpense(null);
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Gagal memperbarui pengeluaran')
  });

  const deleteExpenseMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/business/expenses/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business-data'] });
      toast.success('Pengeluaran berhasil dihapus');
      setDeleteTarget(null);
    },
    onError: () => toast.error('Gagal menghapus pengeluaran')
  });

  const deleteAllExpensesMutation = useMutation({
    mutationFn: () => api.delete('/business/expenses-all'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business-data'] });
      toast.success('Semua pengeluaran berhasil dibersihkan');
      setDeleteTarget(null);
    },
    onError: () => toast.error('Gagal membersihkan pengeluaran')
  });

  // 4. File Exporters
  const handleExportPDF = async () => {
    try {
      const response = await api.get('/business/export-pdf', {
        params: { date: filterDate || undefined },
        responseType: 'blob'
      });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const link = document.createElement('a');
      link.href = window.URL.createObjectURL(blob);
      
      const now = new Date();
      const pad = (n: number) => n.toString().padStart(2, '0');
      const timeStr = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
      
      link.download = `MoneyPilot-Laporan-Usaha-${timeStr}.pdf`;
      link.click();
    } catch {
      toast.error('Gagal mengunduh PDF');
    }
  };

  const handleExportExcel = async () => {
    try {
      const response = await api.get('/business/export-excel', {
        params: { date: filterDate || undefined },
        responseType: 'blob'
      });
      const blob = new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const link = document.createElement('a');
      link.href = window.URL.createObjectURL(blob);

      const now = new Date();
      const pad = (n: number) => n.toString().padStart(2, '0');
      const timeStr = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;

      link.download = `MoneyPilot-Laporan-Usaha-${timeStr}.xlsx`;
      link.click();
    } catch {
      toast.error('Gagal mengunduh Excel');
    }
  };

  // Perform delete dispatch based on target type
  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === 'single-order' && deleteTarget.id) {
      deleteOrderMutation.mutate(deleteTarget.id);
    } else if (deleteTarget.type === 'single-expense' && deleteTarget.id) {
      deleteExpenseMutation.mutate(deleteTarget.id);
    } else if (deleteTarget.type === 'all-orders') {
      deleteAllOrdersMutation.mutate();
    } else if (deleteTarget.type === 'all-expenses') {
      deleteAllExpensesMutation.mutate();
    }
  };

  const summary = businessData?.summary || { omset: 0, totalHutang: 0, totalCash: 0, totalBersih: 0 };
  const orders = businessData?.orders || [];
  const expenses = businessData?.expenses || [];

  return (
    <div className="page-container space-y-6 p-4 sm:p-6 max-w-5xl mx-auto pb-24">
      {/* Header section with single date picker and export buttons */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-stone-900 tracking-tight flex items-center gap-2">
            <Store className="text-[#C5A059]" size={20} />
            Keuangan Usaha
          </h2>
          <p className="text-xs text-stone-450 font-semibold">Monitor omset, piutang, pengeluaran, dan laba kotor toko Anda</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Single Date Picker (No s/d range, defaults to device time) */}
          <div className="flex items-center gap-1.5 bg-white p-1.5 border border-stone-200 rounded-xl shadow-sm">
            <Calendar className="text-[#C5A059] ml-1" size={13} />
            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="text-xs font-bold text-stone-700 bg-transparent border-0 focus:ring-0 p-1"
            />
            {filterDate && (
              <button 
                onClick={() => setFilterDate('')} 
                className="p-1 hover:bg-stone-50 rounded text-stone-400 hover:text-stone-600 transition-colors"
                title="Tampilkan Semua Data"
              >
                <X size={12} />
              </button>
            )}
          </div>

          {/* Export PDF */}
          <button
            onClick={handleExportPDF}
            className="p-2.5 bg-white border border-stone-200 text-stone-600 hover:text-stone-850 rounded-xl transition-all shadow-sm flex items-center justify-center gap-1.5 text-xs font-bold"
          >
            <Printer size={13} />
            Cetak PDF
          </button>

          {/* Export Excel */}
          <button
            onClick={handleExportExcel}
            className="p-2.5 bg-white border border-stone-200 text-stone-650 hover:text-stone-850 rounded-xl transition-all shadow-sm flex items-center justify-center gap-1.5 text-xs font-bold"
          >
            <Download size={13} />
            Ekspor Excel
          </button>
        </div>
      </div>

      {/* Top Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        {/* Card 1: Omset */}
        <div className="card p-4 flex items-center gap-3 bg-white border border-stone-100 rounded-2xl shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-[#C5A059] flex items-center justify-center shrink-0">
            <ShoppingBag size={18} />
          </div>
          <div>
            <p className="text-[9px] text-stone-400 font-extrabold uppercase tracking-wider">Omset (Kotor)</p>
            <p className="text-sm sm:text-base font-extrabold text-stone-900 mt-0.5">{formatCurrency(summary.omset)}</p>
          </div>
        </div>

        {/* Card 2: Total Hutang / Piutang */}
        <div className="card p-4 flex items-center gap-3 bg-white border border-stone-100 rounded-2xl shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-red-50 text-red-650 flex items-center justify-center shrink-0">
            <CreditCard size={18} />
          </div>
          <div>
            <p className="text-[9px] text-stone-400 font-extrabold uppercase tracking-wider">Total Piutang</p>
            <p className="text-sm sm:text-base font-extrabold text-stone-900 mt-0.5">{formatCurrency(summary.totalHutang)}</p>
          </div>
        </div>

        {/* Card 3: Total Cash */}
        <div className="card p-4 flex items-center gap-3 bg-white border border-stone-100 rounded-2xl shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Wallet size={18} />
          </div>
          <div>
            <p className="text-[9px] text-stone-400 font-extrabold uppercase tracking-wider">Total Cash & Offline</p>
            <p className="text-sm sm:text-base font-extrabold text-stone-900 mt-0.5">{formatCurrency(summary.totalCash)}</p>
          </div>
        </div>

        {/* Card 4: Total Bersih (Profit) */}
        <div className="card p-4 flex items-center gap-3 bg-white border border-stone-100 rounded-2xl shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Percent size={18} />
          </div>
          <div>
            <p className="text-[9px] text-stone-400 font-extrabold uppercase tracking-wider">Total Laba Bersih</p>
            <p className="text-sm sm:text-base font-extrabold text-emerald-600 mt-0.5">{formatCurrency(summary.totalBersih)}</p>
          </div>
        </div>
      </div>

      {/* Tabs Selector & Add / Delete All Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200 pb-2">
        <div className="flex gap-2 p-1 bg-stone-100 rounded-xl w-max">
          <button
            onClick={() => setActiveTab('orders')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'orders' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500 hover:text-stone-850'
            }`}
          >
            Pesanan Masuk ({orders.length})
          </button>
          <button
            onClick={() => setActiveTab('expenses')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'expenses' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500 hover:text-stone-850'
            }`}
          >
            Pengeluaran Usaha ({expenses.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          {/* Delete All Action Button (Conditional display based on items length) */}
          {((activeTab === 'orders' && orders.length > 0) || (activeTab === 'expenses' && expenses.length > 0)) && (
            <button
              onClick={() => {
                if (activeTab === 'orders') {
                  setDeleteTarget({ type: 'all-orders' });
                } else {
                  setDeleteTarget({ type: 'all-expenses' });
                }
              }}
              className="px-4 py-2 border border-red-200 hover:bg-red-50 text-red-650 hover:text-red-700 font-bold rounded-xl text-xs transition-all flex items-center gap-1 shadow-sm"
            >
              <Trash2 size={13} />
              Hapus Semua Data
            </button>
          )}

          <button
            onClick={() => {
              if (activeTab === 'orders') {
                setEditingOrder(null);
                setShowOrderModal(true);
              } else {
                setEditingExpense(null);
                setShowExpenseModal(true);
              }
            }}
            className="px-4 py-2 bg-[#C5A059] text-white font-bold rounded-xl text-xs hover:bg-[#b08b47] transition-all flex items-center gap-1 shadow-sm"
          >
            <Plus size={13} />
            {activeTab === 'orders' ? 'Tambah Pesanan Baru' : 'Tambah Pengeluaran Baru'}
          </button>
        </div>
      </div>

      {/* Main Tab Listings */}
      {isLoading ? (
        <div className="card p-6 bg-white border border-stone-100 rounded-2xl shadow-sm space-y-3">
          {Array(4).fill(0).map((_, i) => (
            <div key={i} className="skeleton h-14 w-full rounded-xl" />
          ))}
        </div>
      ) : activeTab === 'orders' ? (
        orders.length === 0 ? (
          <div className="card p-12 text-center bg-white border border-stone-100 rounded-2xl shadow-sm text-stone-400 font-bold text-xs">
            Belum ada data pesanan masuk untuk tanggal ini.
          </div>
        ) : (
          <div className="card bg-white border border-stone-100 rounded-2xl shadow-sm divide-y divide-stone-100 overflow-hidden">
            {orders.map((o: any) => (
              <div key={o.id} className="flex items-center justify-between p-4 hover:bg-stone-50/30 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-50 text-[#C5A059] flex items-center justify-center shrink-0 border border-amber-100/50">
                    <ShoppingBag size={15} />
                  </div>
                  <div>
                    <h5 className="font-extrabold text-stone-900 text-xs sm:text-sm">{o.productName}</h5>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <span className="text-[9px] font-bold text-stone-400 uppercase bg-stone-100 px-1.5 py-0.5 rounded">
                        Client: {o.clientName}
                      </span>
                      <span className="text-[9px] font-bold text-stone-400 uppercase bg-stone-100 px-1.5 py-0.5 rounded">
                        {o.orderType}
                      </span>
                      <span className="text-[9px] font-bold text-stone-400 uppercase bg-stone-100 px-1.5 py-0.5 rounded">
                        {o.paymentMethod}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-right">
                  <div>
                    <p className="font-extrabold text-stone-955 text-xs sm:text-sm">{formatCurrency(o.price)}</p>
                    <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase mt-1 inline-block ${
                      o.paymentStatus === 'LUNAS' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500'
                    }`}>
                      {o.paymentStatus === 'LUNAS' ? 'Lunas' : 'Belum Lunas'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {/* Mark as paid button for unpaid transactions */}
                    {o.paymentStatus === 'BELUM_LUNAS' && (
                      <button
                        onClick={() => {
                          updateOrderMutation.mutate({
                            id: o.id,
                            data: { ...o, paymentStatus: 'LUNAS' }
                          });
                        }}
                        title="Tandai Lunas"
                        className="p-2 hover:bg-emerald-50 border border-stone-100 hover:border-emerald-200 rounded-lg text-emerald-600 transition-colors flex items-center justify-center"
                      >
                        <CheckCircle2 size={12} />
                      </button>
                    )}

                    <button
                      onClick={() => {
                        setEditingOrder(o);
                        setShowOrderModal(true);
                      }}
                      className="p-2 hover:bg-stone-50 border border-stone-100 rounded-lg text-stone-500 hover:text-stone-800 transition-colors"
                    >
                      <Edit2 size={12} />
                    </button>
                    <button
                      onClick={() => {
                        setDeleteTarget({
                          type: 'single-order',
                          id: o.id,
                          name: o.productName
                        });
                      }}
                      className="p-2 hover:bg-red-50/10 border border-stone-100 hover:border-red-100/50 rounded-lg text-stone-400 hover:text-red-500 transition-colors"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        expenses.length === 0 ? (
          <div className="card p-12 text-center bg-white border border-stone-100 rounded-2xl shadow-sm text-stone-400 font-bold text-xs">
            Belum ada data pengeluaran usaha untuk tanggal ini.
          </div>
        ) : (
          <div className="card bg-white border border-stone-100 rounded-2xl shadow-sm divide-y divide-stone-100 overflow-hidden">
            {expenses.map((e: any) => (
              <div key={e.id} className="flex items-center justify-between p-4 hover:bg-stone-50/30 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-red-50 text-red-500 flex items-center justify-center shrink-0 border border-red-100/40">
                    <Tag size={15} />
                  </div>
                  <div>
                    <h5 className="font-extrabold text-stone-900 text-xs sm:text-sm">{e.category}</h5>
                    {e.notes && (
                      <p className="text-[10px] text-stone-450 font-semibold mt-0.5 leading-snug">{e.notes}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-4 text-right">
                  <div>
                    <p className="font-extrabold text-red-500 text-xs sm:text-sm">- {formatCurrency(e.amount)}</p>
                    <span className="text-[9px] text-stone-400 font-bold block mt-1">
                      {new Date(e.expenseDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => {
                        setEditingExpense(e);
                        setShowExpenseModal(true);
                      }}
                      className="p-2 hover:bg-stone-50 border border-stone-100 rounded-lg text-stone-500 hover:text-stone-800 transition-colors"
                    >
                      <Edit2 size={12} />
                    </button>
                    <button
                      onClick={() => {
                        setDeleteTarget({
                          type: 'single-expense',
                          id: e.id,
                          name: `${e.category} (${formatCurrency(e.amount)})`
                        });
                      }}
                      className="p-2 hover:bg-red-50/10 border border-stone-100 hover:border-red-100/50 rounded-lg text-stone-400 hover:text-red-500 transition-colors"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* 5. Add / Edit Order Modal */}
      <AnimatePresence>
        {showOrderModal && (
          <OrderModal
            order={editingOrder}
            onClose={() => setShowOrderModal(false)}
            onSave={(data) => {
              if (editingOrder) {
                updateOrderMutation.mutate({ id: editingOrder.id, data });
              } else {
                createOrderMutation.mutate(data);
              }
            }}
          />
        )}
      </AnimatePresence>

      {/* 6. Add / Edit Expense Modal */}
      <AnimatePresence>
        {showExpenseModal && (
          <ExpenseModal
            expense={editingExpense}
            onClose={() => setShowExpenseModal(false)}
            onSave={(data) => {
              if (editingExpense) {
                updateExpenseMutation.mutate({ id: editingExpense.id, data });
              } else {
                createExpenseMutation.mutate(data);
              }
            }}
          />
        )}
      </AnimatePresence>

      {/* 7. Premium Custom Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteTarget && (
          <DeleteConfirmModal
            target={deleteTarget}
            onClose={() => setDeleteTarget(null)}
            onConfirm={handleConfirmDelete}
          />
        )}
      </AnimatePresence>

    </div>
  );
}

// Custom animated modal component for deletion
const DeleteConfirmModal = ({ 
  target, 
  onClose, 
  onConfirm 
}: { 
  target: { type: string; name?: string }; 
  onClose: () => void; 
  onConfirm: () => void; 
}) => {
  const isAll = target.type.startsWith('all');
  const typeText = target.type.includes('order') ? 'pesanan' : 'pengeluaran';

  return (
    <div className="modal-overlay z-[60] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl relative border border-stone-100 text-center"
      >
        <div className="mx-auto w-14 h-14 rounded-full bg-red-50 text-red-500 flex items-center justify-center mb-4">
          <AlertTriangle size={28} />
        </div>

        <h3 className="font-extrabold text-stone-900 text-sm sm:text-base leading-snug">
          {isAll ? `Konfirmasi Hapus Semua ${typeText.toUpperCase()}` : 'Hapus Item Catatan'}
        </h3>
        
        <p className="text-xs text-stone-450 font-semibold mt-2.5 px-2 leading-relaxed">
          {isAll 
            ? `Apakah Anda yakin ingin menghapus seluruh data ${typeText} usaha Anda secara permanen? Data yang telah dihapus tidak dapat dipulihkan kembali.`
            : `Apakah Anda benar-benar yakin ingin menghapus item "${target.name || ''}" dari catatan keuangan usaha Anda?`
          }
        </p>

        <div className="grid grid-cols-2 gap-3 mt-6">
          <button
            onClick={onClose}
            className="py-2.5 border border-stone-200 hover:bg-stone-50 text-stone-550 rounded-xl text-xs font-bold transition-all"
          >
            Batalkan
          </button>
          <button
            onClick={onConfirm}
            className="py-2.5 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-650 hover:to-red-700 text-white rounded-xl text-xs font-bold transition-all shadow-md"
          >
            Ya, Hapus Data
          </button>
        </div>
      </motion.div>
    </div>
  );
};

// Order Form Modal Component with dynamic formatting input
const OrderModal = ({ order, onClose, onSave }: { order?: any; onClose: () => void; onSave: (data: any) => void }) => {
  const [productName, setProductName] = useState(order?.productName || '');
  const [formattedPrice, setFormattedPrice] = useState(order?.price ? formatNumberWithDots(order.price.toString()) : '');
  
  const [clientName, setClientName] = useState(order?.clientName || '');
  const [purchaseDate, setPurchaseDate] = useState(order?.purchaseDate ? order.purchaseDate.split('T')[0] : new Date().toLocaleDateString('sv-SE'));
  const [paymentStatus, setPaymentStatus] = useState<'LUNAS' | 'BELUM_LUNAS'>(order?.paymentStatus || 'LUNAS');
  const [notes, setNotes] = useState(order?.notes || '');
  const [orderType, setOrderType] = useState<'ONLINE' | 'OFFLINE'>(order?.orderType || 'ONLINE');
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'TRANSFER'>(order?.paymentMethod || 'CASH');

  const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value.replace(/\D/g, '');
    setFormattedPrice(formatNumberWithDots(rawVal));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!productName) return toast.error('Nama produk wajib diisi');
    const priceNum = parseDotsToNumber(formattedPrice);
    if (priceNum <= 0) return toast.error('Harga harus lebih besar dari 0');
    if (!clientName) return toast.error('Nama pembeli/client wajib diisi');

    onSave({
      productName,
      price: priceNum,
      clientName,
      purchaseDate,
      paymentStatus,
      notes,
      orderType,
      paymentMethod
    });
  };

  return (
    <div className="modal-overlay z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="bg-white rounded-3xl p-6 w-full max-w-lg shadow-2xl relative border border-stone-100"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-extrabold text-stone-900 text-sm sm:text-base">
            {order ? 'Edit Catatan Pesanan' : 'Tambah Pesanan Masuk'}
          </h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-stone-50 text-stone-400 hover:text-stone-600 transition-colors">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block mb-1">Nama Produk / Jasa</label>
            <input
              type="text"
              placeholder="Contoh: Paket Sepatu Kulit Premium"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              className="input text-xs font-bold text-stone-850 w-full"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block mb-1">Harga (Format Rupiah)</label>
              <input
                type="text"
                placeholder="Rp 1.000.000"
                value={formattedPrice}
                onChange={handlePriceChange}
                className="input text-xs font-bold text-stone-850 w-full font-mono"
                required
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block mb-1">Nama Client / Pembeli</label>
              <input
                type="text"
                placeholder="Nama Pembeli"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="input text-xs font-bold text-stone-850 w-full"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block mb-1">Tanggal Transaksi</label>
              <input
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                className="input text-xs font-bold text-stone-850 w-full"
                required
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block mb-1">Status Pembayaran</label>
              <select
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value as any)}
                className="input text-xs font-bold text-stone-850 w-full"
              >
                <option value="LUNAS">LUNAS / SELESAI</option>
                <option value="BELUM_LUNAS">BELUM LUNAS (PIUTANG)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block mb-1">Tipe Pembelian</label>
              <div className="grid grid-cols-2 gap-1.5">
                {['ONLINE', 'OFFLINE'].map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setOrderType(type as any)}
                    className={`py-1.5 rounded-lg text-[10px] font-bold border transition-all ${
                      orderType === type
                        ? 'bg-stone-900 border-stone-900 text-white shadow-sm'
                        : 'bg-white border-stone-200 text-stone-500 hover:bg-stone-50'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block mb-1">Metode Pembayaran</label>
              <div className="grid grid-cols-2 gap-1.5">
                {['CASH', 'TRANSFER'].map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method as any)}
                    className={`py-1.5 rounded-lg text-[10px] font-bold border transition-all ${
                      paymentMethod === method
                        ? 'bg-stone-900 border-stone-900 text-white shadow-sm'
                        : 'bg-white border-stone-200 text-stone-500 hover:bg-stone-50'
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block mb-1">Catatan</label>
            <input
              type="text"
              placeholder="Detail tambahan, kurir, dll (opsional)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="input text-xs font-bold text-stone-850 w-full"
            />
          </div>

          <div className="flex gap-2 justify-end pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-stone-200 text-stone-555 rounded-xl text-xs font-bold hover:bg-stone-50"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-[#C5A059] text-white rounded-xl text-xs font-bold hover:bg-[#b08b47]"
            >
              Simpan Pesanan
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

// Expense Form Modal Component with dynamic formatting input
const ExpenseModal = ({ expense, onClose, onSave }: { expense?: any; onClose: () => void; onSave: (data: any) => void }) => {
  const [category, setCategory] = useState(expense?.category || 'Bahan Baku');
  const [formattedAmount, setFormattedAmount] = useState(expense?.amount ? formatNumberWithDots(expense.amount.toString()) : '');
  const [expenseDate, setExpenseDate] = useState(expense?.expenseDate ? expense.expenseDate.split('T')[0] : new Date().toLocaleDateString('sv-SE'));
  const [notes, setNotes] = useState(expense?.notes || '');

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value.replace(/\D/g, '');
    setFormattedAmount(formatNumberWithDots(rawVal));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!category) return toast.error('Kategori pengeluaran wajib dipilih/diisi');
    const amountNum = parseDotsToNumber(formattedAmount);
    if (amountNum <= 0) return toast.error('Jumlah pengeluaran harus lebih besar dari 0');

    onSave({
      category,
      amount: amountNum,
      expenseDate,
      notes
    });
  };

  return (
    <div className="modal-overlay z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="bg-white rounded-3xl p-6 w-full max-w-lg shadow-2xl relative border border-stone-100"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-extrabold text-stone-900 text-sm sm:text-base">
            {expense ? 'Edit Pengeluaran Usaha' : 'Tambah Pengeluaran Usaha'}
          </h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-stone-50 text-stone-400 hover:text-stone-600 transition-colors">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block mb-1">Kategori Pengeluaran</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="input text-xs font-bold text-stone-850 w-full"
              >
                <option value="Bahan Baku">Bahan Baku / Produk</option>
                <option value="Operasional">Listrik & Air Toko</option>
                <option value="Gaji Karyawan">Gaji Karyawan</option>
                <option value="Sewa Tempat">Sewa Tempat / Domain</option>
                <option value="Pemasaran">Pemasaran / Iklan</option>
                <option value="Peralatan">Peralatan / Inventaris</option>
                <option value="Lainnya">Pengeluaran Lain-lain</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block mb-1">Jumlah Pengeluaran (Rp)</label>
              <input
                type="text"
                placeholder="Rp 500.000"
                value={formattedAmount}
                onChange={handleAmountChange}
                className="input text-xs font-bold text-stone-850 w-full font-mono"
                required
              />
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block mb-1">Tanggal Pengeluaran</label>
            <input
              type="date"
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
              className="input text-xs font-bold text-stone-850 w-full"
              required
            />
          </div>

          <div>
            <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block mb-1">Catatan Tambahan</label>
            <input
              type="text"
              placeholder="Keterangan pengeluaran (opsional)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="input text-xs font-bold text-stone-850 w-full"
            />
          </div>

          <div className="flex gap-2 justify-end pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-stone-200 text-stone-555 rounded-xl text-xs font-bold hover:bg-stone-50"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-[#C5A059] text-white rounded-xl text-xs font-bold hover:bg-[#b08b47]"
            >
              Simpan Pengeluaran
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
