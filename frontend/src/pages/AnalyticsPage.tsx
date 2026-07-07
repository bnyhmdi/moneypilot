import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { TrendingUp, Calendar } from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import api from '../api/axios';
import { formatCurrency, abbreviateNumber } from '../utils/formatters';
import { FinancialRecordsCard } from '../components/dashboard/FinancialRecordsCard';

export default function AnalyticsPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  // Queries
  const { data: cashFlowData, isLoading } = useQuery({
    queryKey: ['analytics-cashflow'],
    queryFn: async () => {
      const res = await api.get('/analytics/cash-flow?months=12');
      return res.data.data.cashFlow as Array<{ month: string; income: number; expense: number }>;
    },
  });

  return (
    <div className="page-container space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Analisis Keuangan</h2>
          <p className="text-sm text-gray-400">Analisis pengeluaran, pemasukan, pertumbuhan investasi, dan efektivitas anggaran Anda</p>
        </div>

        <div className="flex gap-2 items-center relative min-w-[160px] w-full sm:w-auto">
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
            style={{ maxWidth: '100%', boxSizing: 'border-box', minWidth: '0' }}
            className="input text-xs py-2 px-3 border border-stone-200 rounded-xl bg-white text-gray-800 font-semibold focus:ring-amber-500 focus:border-amber-500 cursor-pointer"
            onClick={(e) => (e.target as HTMLInputElement).showPicker?.()}
            title="Pilih Bulan & Tahun"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="skeleton h-[430px] w-full rounded-xl" />
          <div className="skeleton h-[430px] w-full rounded-xl" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* Cash Flow Area Chart */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="card p-5 flex flex-col justify-between h-full"
          >
            <div>
              <div className="flex justify-between items-center mb-4">
                <div>
                  <h3 className="font-bold text-gray-900 text-base">Arus Kas Tahunan</h3>
                  <p className="text-xs text-gray-400">Pemasukan vs Pengeluaran 12 bulan terakhir</p>
                </div>
                <TrendingUp size={18} className="text-blue-600" />
              </div>

              {cashFlowData && cashFlowData.length > 0 ? (
                <ResponsiveContainer width="100%" height={320}>
                  <AreaChart data={cashFlowData} margin={{ top: 10, right: 10, left: -5, bottom: 0 }}>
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
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#78716C' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: '#78716C' }} axisLine={false} tickLine={false} tickFormatter={(v) => abbreviateNumber(v)} />
                    <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                    <Legend />
                    <Area type="monotone" dataKey="income" name="Pemasukan" stroke="#C5A059" strokeWidth={2.5} fill="url(#colorInc)" />
                    <Area type="monotone" dataKey="expense" name="Pengeluaran" stroke="#D07A50" strokeWidth={2.5} fill="url(#colorExp)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-80 flex items-center justify-center text-gray-400 text-sm">Tidak ada data arus kas</div>
              )}
            </div>
          </motion.div>

          {/* Catatan Finansial */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="h-full"
          >
            <FinancialRecordsCard />
          </motion.div>
        </div>
      )}
    </div>
  );
}
