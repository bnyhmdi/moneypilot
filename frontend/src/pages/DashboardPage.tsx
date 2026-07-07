import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  TrendingUp, TrendingDown, PiggyBank,
  BarChart3, CreditCard, Users,
  ArrowUpRight, ArrowDownRight, ChevronRight
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer
} from 'recharts';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { formatCurrency, formatDate, abbreviateNumber, getHealthScore, getCategoryColor } from '../utils/formatters';
import type { DashboardSummary, Transaction, SavingsGoal, Budget } from '../types';
import { FinancialRecordsCard } from '../components/dashboard/FinancialRecordsCard';
import { ProfileCard } from '../components/dashboard/ProfileCard';

const SkeletonCard = () => (
  <div className="stat-card">
    <div className="skeleton h-4 w-24 mb-3" />
    <div className="skeleton h-8 w-32 mb-2" />
    <div className="skeleton h-3 w-20" />
  </div>
);

const StatCard = ({
  label, value, subtitle, icon: Icon, color, trend, delay = 0
}: {
  label: string; value: string; subtitle?: string; icon: React.ElementType;
  color: string; trend?: { value: number; positive: boolean }; delay?: number;
}) => (
  <motion.div
    initial={{ opacity: 0, y: 16 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay, duration: 0.35 }}
    className="stat-card"
  >
    <div className="flex items-start justify-between mb-3">
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center"
        style={{ background: `${color}15` }}
      >
        <Icon size={20} style={{ color }} />
      </div>
      {trend && (
        <div className={`flex items-center gap-0.5 text-xs font-medium ${trend.positive ? 'text-emerald-600' : 'text-red-500'}`}>
          {trend.positive ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
          {Math.abs(trend.value).toFixed(1)}%
        </div>
      )}
    </div>
    <p className="text-xs font-medium text-gray-500 mb-1">{label}</p>
    <p className="text-xl font-bold text-gray-900 truncate">{value}</p>
    {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
  </motion.div>
);

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="card p-3 text-xs" style={{ minWidth: 160 }}>
      <p className="font-semibold text-gray-700 mb-2">{label}</p>
      {payload.map((p: any) => (
        <div key={p.name} className="flex justify-between gap-4">
          <span style={{ color: p.color }}>{p.name === 'income' ? 'Pemasukan' : 'Pengeluaran'}</span>
          <span className="font-semibold">{formatCurrency(p.value)}</span>
        </div>
      ))}
    </div>
  );
};

export default function DashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => {
      const res = await api.get('/dashboard/summary');
      return res.data.data as {
        summary: DashboardSummary;
        recentTransactions: Transaction[];
        savingsGoals: SavingsGoal[];
        budgets: Budget[];
        cashFlowData: Array<{ month: string; income: number; expense: number }>;
        upcomingSubscriptions: any[];
        upcomingDebts: any[];
      };
    },
  });

  const summary = data?.summary;
  const healthInfo = summary ? getHealthScore(summary.healthScore) : null;

  const statCards = summary ? [
    {
      label: 'Pemasukan Bulan Ini',
      value: formatCurrency(summary.totalIncome),
      icon: TrendingUp,
      color: '#10B981',
    },
    {
      label: 'Pengeluaran Bulan Ini',
      value: formatCurrency(summary.totalExpense),
      icon: TrendingDown,
      color: '#EF4444',
    },
    {
      label: 'Total Tabungan',
      value: formatCurrency(summary.totalSavings),
      icon: PiggyBank,
      color: '#8B5CF6',
    },
    {
      label: 'Total Investasi',
      value: formatCurrency(summary.totalInvestments),
      icon: BarChart3,
      color: '#F59E0B',
    },
    {
      label: 'Total Hutang',
      value: formatCurrency(summary.totalDebts),
      icon: CreditCard,
      color: '#EF4444',
    },
    {
      label: 'Total Piutang',
      value: formatCurrency(summary.totalReceivables),
      icon: Users,
      color: '#06B6D4',
    },
  ] : [];

  const cashFlowData = (data?.cashFlowData || []).map(d => ({
    ...d,
    income: Number(d.income) || 0,
    expense: Number(d.expense) || 0,
  }));

  return (
    <div className="page-container space-y-6">
      {/* Main KPI Grid Row (Side-by-side with Profile Card on the right) */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Left Stats Cards Grid */}
        <div className="lg:col-span-3 order-2 lg:order-1 grid grid-cols-2 md:grid-cols-3 gap-3">
          {isLoading
            ? Array(6).fill(0).map((_, i) => <SkeletonCard key={i} />)
            : statCards.map((card, i) => (
                <StatCard key={card.label} {...card} delay={i * 0.04} />
              ))
          }
        </div>

        {/* Right Profile Card */}
        <div className="lg:col-span-1 order-1 lg:order-2">
          <ProfileCard
            netBalance={summary?.netBalance || 0}
            isSummaryLoading={isLoading}
          />
        </div>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Cash flow chart */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="card p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-gray-900">Arus Kas</h3>
              <p className="text-xs text-gray-400 mt-0.5">Pemasukan vs Pengeluaran 6 bulan terakhir</p>
            </div>
            <Link to="/analytics" className="text-xs text-blue-600 hover:text-blue-700 flex items-center gap-1 font-medium">
              Lihat semua <ChevronRight size={12} />
            </Link>
          </div>
          {isLoading ? (
            <div className="skeleton h-60 rounded-xl" />
          ) : cashFlowData.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-gray-400 text-sm">
              Belum ada data transaksi
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={cashFlowData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C5A059" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#C5A059" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D07A50" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#D07A50" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#78716C' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#78716C' }} axisLine={false} tickLine={false} tickFormatter={(v) => abbreviateNumber(v)} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="income" name="income" stroke="#C5A059" strokeWidth={2.5} fill="url(#colorIncome)" dot={false} />
                <Area type="monotone" dataKey="expense" name="expense" stroke="#D07A50" strokeWidth={2.5} fill="url(#colorExpense)" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          )}
          <div className="flex items-center gap-4 mt-3">
            <div className="flex items-center gap-1.5 text-xs text-gray-500">
              <div className="w-3 h-2 rounded" style={{ backgroundColor: '#C5A059' }} /> Pemasukan
            </div>
            <div className="flex items-center gap-1.5 text-xs text-gray-500">
              <div className="w-3 h-2 rounded" style={{ backgroundColor: '#D07A50' }} /> Pengeluaran
            </div>
          </div>
        </motion.div>

        {/* Catatan Finansial */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.32 }}
        >
          <FinancialRecordsCard />
        </motion.div>

        {/* Financial Health Score */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="card p-5 flex flex-col justify-between"
        >
          <h3 className="font-semibold text-gray-900 mb-2">Financial Health</h3>
          {isLoading || !summary ? (
            <div className="skeleton h-full min-h-[220px] rounded-xl" />
          ) : (
            <div className="flex flex-col items-center justify-center flex-1 py-4">
              <div className="relative w-36 h-36 mb-4">
                <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                  <circle cx="60" cy="60" r="50" fill="none" stroke="#F1F5F9" strokeWidth="9" />
                  <circle
                    cx="60" cy="60" r="50" fill="none"
                    stroke={healthInfo?.color}
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={`${(summary.healthScore / 100) * 314} 314`}
                    style={{ transition: 'stroke-dasharray 1s ease' }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-4xl font-extrabold tracking-tight" style={{ color: healthInfo?.color }}>
                    {summary.healthScore}
                  </span>
                  <span className="text-[10px] uppercase font-semibold text-gray-400 mt-0.5">Skor Kesehatan</span>
                </div>
              </div>
              <span
                className="text-xs font-bold px-3 py-1.5 rounded-full shadow-sm border border-stone-200/50 mt-1"
                style={{ color: healthInfo?.color, background: healthInfo?.bgColor }}
              >
                {healthInfo?.label}
              </span>
            </div>
          )}
        </motion.div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Recent transactions */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="lg:col-span-3 card"
        >
          <div className="flex items-center justify-between p-5 border-b border-gray-100">
            <h3 className="font-semibold text-gray-900">Transaksi Terbaru</h3>
            <Link to="/transactions" className="text-xs text-blue-600 hover:text-blue-700 flex items-center gap-1 font-medium">
              Lihat semua <ChevronRight size={12} />
            </Link>
          </div>
          <div>
            {isLoading ? (
              Array(4).fill(0).map((_, i) => (
                <div key={i} className="flex items-center gap-3 p-4 border-b border-gray-50">
                  <div className="skeleton w-9 h-9 rounded-xl" />
                  <div className="flex-1">
                     <div className="skeleton h-3.5 w-24 mb-1.5" />
                     <div className="skeleton h-3 w-16" />
                  </div>
                  <div className="skeleton h-4 w-20" />
                </div>
              ))
            ) : !data?.recentTransactions?.length ? (
              <div className="py-10 text-center text-gray-400 text-sm">
                Belum ada transaksi
              </div>
            ) : (
              data.recentTransactions.map((tx) => (
                <div key={tx.id} className="flex items-center gap-3 px-5 py-3.5 border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-sm flex-shrink-0"
                    style={{ background: `${getCategoryColor(tx.category)}15`, color: getCategoryColor(tx.category) }}
                  >
                    {tx.category.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{tx.category}</p>
                    <p className="text-xs text-gray-400">{tx.note || formatDate(tx.transactionDate)}</p>
                  </div>
                  <span className={`text-sm font-semibold ${tx.type === 'income' ? 'text-emerald-600' : 'text-red-500'}`}>
                    {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                  </span>
                </div>
              ))
            )}
          </div>
        </motion.div>
      </div>

    </div>
  );
}
