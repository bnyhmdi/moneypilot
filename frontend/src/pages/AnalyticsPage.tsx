import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { TrendingUp, BarChart3, PieChart, DollarSign, Wallet, Percent, Calendar } from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, PieChart as RePieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import api from '../api/axios';
import { formatCurrency, getCategoryColor, getAssetTypeLabel } from '../utils/formatters';

export default function AnalyticsPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [typeFilter, setTypeFilter] = useState<'income' | 'expense'>('expense');

  // Queries
  const { data: cashFlowData, isLoading: cashFlowLoading } = useQuery({
    queryKey: ['analytics-cashflow'],
    queryFn: async () => {
      const res = await api.get('/analytics/cash-flow?months=12');
      return res.data.data.cashFlow as Array<{ month: string; income: number; expense: number }>;
    },
  });

  const { data: catData, isLoading: catLoading } = useQuery({
    queryKey: ['analytics-category', { typeFilter, month, year }],
    queryFn: async () => {
      const res = await api.get(`/analytics/category-breakdown?type=${typeFilter}&month=${month}&year=${year}`);
      return res.data.data.categories as Array<{ category: string; amount: number }>;
    },
  });

  const { data: investData, isLoading: investLoading } = useQuery({
    queryKey: ['analytics-investments'],
    queryFn: async () => {
      const res = await api.get('/analytics/investment-growth');
      return res.data.data as {
        totalInvested: number;
        totalCurrentValue: number;
        totalReturn: number;
        byType: Record<string, { amount: number; currentValue: number }>;
      };
    },
  });

  const { data: budgetData, isLoading: budgetLoading } = useQuery({
    queryKey: ['analytics-budgets', { month, year }],
    queryFn: async () => {
      const res = await api.get(`/analytics/budget-usage?month=${month}&year=${year}`);
      return res.data.data.budgets as Array<{ category: string; monthlyLimit: number; currentUsage: number }>;
    },
  });

  // Category breakdown chart processing
  const categoryData = catData || [];
  const totalCategoryAmount = categoryData.reduce((sum, c) => sum + c.amount, 0);

  // Investment chart processing
  const investmentTypes = investData?.byType ? Object.entries(investData.byType).map(([type, vals]) => ({
    name: getAssetTypeLabel(type),
    amount: vals.amount,
    currentValue: vals.currentValue,
  })) : [];

  const COLORS = ['#2563EB', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#64748B'];

  const isLoading = cashFlowLoading || catLoading || investLoading || budgetLoading;

  return (
    <div className="page-container space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Analisis Keuangan</h2>
          <p className="text-sm text-gray-400">Analisis pengeluaran, pemasukan, pertumbuhan investasi, dan efektivitas anggaran Anda</p>
        </div>

        <div className="flex gap-2">
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="input w-auto text-sm"
          >
            {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
              <option key={m} value={m}>
                {new Date(2026, m - 1).toLocaleDateString('id-ID', { month: 'long' })}
              </option>
            ))}
          </select>
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="input w-auto text-sm"
          >
            {[2025, 2026, 2027].map(y => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="skeleton h-80 w-full" />
          <div className="skeleton h-80 w-full" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Cash Flow Area Chart */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="card p-5"
          >
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="font-bold text-gray-900 text-base">Arus Kas Tahunan</h3>
                <p className="text-xs text-gray-400">Pemasukan vs Pengeluaran 12 bulan terakhir</p>
              </div>
              <TrendingUp size={18} className="text-blue-600" />
            </div>

            {cashFlowData && cashFlowData.length > 0 ? (
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={cashFlowData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorInc" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#C5A059" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#C5A059" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorExp" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#D07A50" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#D07A50" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EAE6DF" />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#78716C' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#78716C' }} axisLine={false} tickLine={false} tickFormatter={(v) => `Rp ${v / 1_000_000}Jt`} />
                  <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                  <Legend />
                  <Area type="monotone" dataKey="income" name="Pemasukan" stroke="#C5A059" strokeWidth={2.5} fill="url(#colorInc)" />
                  <Area type="monotone" dataKey="expense" name="Pengeluaran" stroke="#D07A50" strokeWidth={2.5} fill="url(#colorExp)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-60 flex items-center justify-center text-gray-400 text-sm">Tidak ada data arus kas</div>
            )}
          </motion.div>

          {/* Category Breakdown Pie Chart */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="card p-5"
          >
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="font-bold text-gray-900 text-base">Breakdown Kategori</h3>
                <p className="text-xs text-gray-400">Penyebaran dana per kategori bulan ini</p>
              </div>

              <div className="flex gap-1 bg-gray-150 p-0.5 rounded-lg">
                {(['income', 'expense'] as const).map(t => (
                  <button
                    key={t}
                    onClick={() => setTypeFilter(t)}
                    className={`px-3 py-1 text-xs font-semibold rounded ${
                      typeFilter === t ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500'
                    }`}
                  >
                    {t === 'income' ? 'Pemasukan' : 'Pengeluaran'}
                  </button>
                ))}
              </div>
            </div>

            {categoryData.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <ResponsiveContainer width="100%" height={200}>
                  <RePieChart>
                    <Pie
                      data={categoryData}
                      dataKey="amount"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      outerRadius={75}
                      innerRadius={45}
                    >
                      {categoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={getCategoryColor(entry.category)} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                  </RePieChart>
                </ResponsiveContainer>

                <div className="space-y-1.5 overflow-y-auto max-h-[200px] pr-2">
                  {categoryData.map((c, index) => {
                    const percent = totalCategoryAmount > 0 ? (c.amount / totalCategoryAmount) * 100 : 0;
                    return (
                      <div key={c.category} className="flex flex-col gap-0.5">
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="flex items-center gap-1.5 text-gray-700">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: getCategoryColor(c.category) }} />
                            {c.category}
                          </span>
                          <span className="text-gray-900">{formatCurrency(c.amount)} ({percent.toFixed(0)}%)</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="h-60 flex items-center justify-center text-gray-400 text-sm">Tidak ada transaksi kategori ini</div>
            )}
          </motion.div>

          {/* Budget Limit vs Current Expense Bar Chart */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="card p-5"
          >
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="font-bold text-gray-900 text-base">Evaluasi Anggaran</h3>
                <p className="text-xs text-gray-400">Bandingkan batas anggaran dengan pemakaian aktual bulan ini</p>
              </div>
              <BarChart3 size={18} className="text-blue-600" />
            </div>

            {budgetData && budgetData.length > 0 ? (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={budgetData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EAE6DF" />
                  <XAxis dataKey="category" tick={{ fontSize: 10, fill: '#78716C' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#78716C' }} axisLine={false} tickLine={false} tickFormatter={(v) => `Rp ${v / 1000}Rb`} />
                  <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                  <Legend />
                  <Bar dataKey="monthlyLimit" name="Batas Limit" fill="#EAE6DF" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="currentUsage" name="Aktual Terpakai" fill="#C5A059" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-60 flex items-center justify-center text-gray-400 text-sm">Belum ada batas anggaran dibuat</div>
            )}
          </motion.div>

          {/* Investment Portfolio Allocation */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="card p-5"
          >
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="font-bold text-gray-900 text-base">Aset Alokasi Investasi</h3>
                <p className="text-xs text-gray-400">Rasio alokasi modal dan nilai portofolio saat ini</p>
              </div>
              <Wallet size={18} className="text-blue-600" />
            </div>

            {investmentTypes.length > 0 ? (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={investmentTypes} margin={{ top: 10, right: 10, left: -20, bottom: 0 }} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#EAE6DF" />
                  <XAxis type="number" tick={{ fontSize: 10, fill: '#78716C' }} axisLine={false} tickLine={false} tickFormatter={(v) => `Rp ${v / 1_000_000}Jt`} />
                  <YAxis dataKey="name" type="category" tick={{ fontSize: 10, fill: '#78716C' }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                  <Legend />
                  <Bar dataKey="amount" name="Modal Investasi" fill="#EAE6DF" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="currentValue" name="Nilai Saat Ini" fill="#DFBA73" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-60 flex items-center justify-center text-gray-400 text-sm">Tidak ada portofolio investasi</div>
            )}
          </motion.div>
        </div>
      )}
    </div>
  );
}
