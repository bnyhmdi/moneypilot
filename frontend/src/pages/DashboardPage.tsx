import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  TrendingUp, TrendingDown, Wallet, PiggyBank,
  BarChart3, CreditCard, Users, Activity,
  ArrowUpRight, ArrowDownRight, Sparkles, ChevronRight,
  Bell
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer
} from 'recharts';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuthStore } from '../store/authStore';
import { formatCurrency, formatDate, abbreviateNumber, getHealthScore, getCategoryColor, formatRelativeTime } from '../utils/formatters';
import type { Notification } from '../types';
import type { DashboardSummary, Transaction, SavingsGoal, Budget } from '../types';
import { FinancialRecordsCard } from '../components/dashboard/FinancialRecordsCard';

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
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [isExpanded, setIsExpanded] = useState(false);

  // Notifications State & Logic
  const [notificationOpen, setNotificationOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotificationOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const { data: notifData } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const res = await api.get('/notifications');
      return res.data.data as { notifications: Notification[]; unreadCount: number };
    },
    refetchInterval: 30000,
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => api.post('/notifications/mark-all-read'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const unreadCount = notifData?.unreadCount || 0;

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
          {isLoading ? (
            <div className="stat-card h-full flex flex-col items-center justify-center py-8">
              <div className="skeleton h-16 w-16 rounded-full mb-3" />
              <div className="skeleton h-4 w-24 mb-2" />
              <div className="skeleton h-3 w-32" />
            </div>
          ) : (
            <motion.div
              onClick={() => setIsExpanded(true)}
              whileHover={{ scale: 1.02, translateY: -2 }}
              className="card p-6 flex flex-col justify-between items-center text-center cursor-pointer h-full border-[#DFBA73] hover:border-[#C5A059] transition-all duration-300 bg-white"
              style={{
                boxShadow: '0 10px 25px -5px rgba(197, 160, 89, 0.1), inset 0 2px 4px rgba(255,255,255,0.9)',
                minHeight: '220px'
              }}
            >
              {/* Header Info */}
              <div className="flex flex-col items-center w-full relative" ref={notifRef}>
                {/* Avatar with Bell Badge */}
                <div className="relative mb-3">
                  {user?.avatar ? (
                    <img src={user.avatar} alt="Profile" className="w-20 h-20 rounded-full object-cover border-2 border-gold/30 shadow-md" />
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-gold flex items-center justify-center text-2xl font-bold text-gray-900 border-2 border-gold/30 shadow-md" style={{ background: 'linear-gradient(135deg, #DFBA73, #C5A059)' }}>
                      {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
                    </div>
                  )}

                  {/* Circular Notification Bell Button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation(); // Prevent opening profile zoom modal
                      setNotificationOpen(!notificationOpen);
                    }}
                    className="absolute -top-1 -right-1 w-7 h-7 rounded-full bg-white border border-[#DFBA73] shadow-md flex items-center justify-center text-gray-600 hover:text-gold transition-colors z-20"
                  >
                    <Bell size={12} />
                    {unreadCount > 0 && (
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[9px] rounded-full flex items-center justify-center font-bold leading-none"
                      >
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </motion.span>
                    )}
                  </button>
                </div>
                
                {/* Username */}
                <h3 className="font-bold text-gray-900 text-base tracking-tight mb-3 truncate w-full">{user?.name || 'Pengguna'}</h3>

                {/* Notifications Dropdown Panel */}
                <AnimatePresence>
                  {notificationOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      onClick={(e) => e.stopPropagation()} // Prevent opening profile zoom
                      className="absolute left-0 right-0 top-full mt-2 card overflow-hidden z-50 text-left bg-white border border-gray-100 shadow-xl"
                      style={{ 
                        boxShadow: '0 12px 32px rgba(197, 160, 89, 0.15)',
                        borderRadius: '16px'
                      }}
                    >
                      <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-gray-100 bg-stone-50">
                        <span className="font-bold text-xs text-gray-900">Notifikasi</span>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              markAllReadMutation.mutate();
                            }}
                            className="text-[10px] text-blue-600 hover:text-blue-700 font-bold"
                          >
                            Baca Semua
                          </button>
                        )}
                      </div>
                      <div className="max-h-60 overflow-y-auto">
                        {!notifData?.notifications?.length ? (
                          <div className="py-8 text-center text-gray-400 text-xs">
                            <Bell size={16} className="mx-auto mb-1.5 opacity-40" />
                            Belum ada notifikasi
                          </div>
                        ) : (
                          notifData.notifications.slice(0, 5).map((notif) => (
                            <div
                              key={notif.id}
                              className={`px-3.5 py-2.5 border-b border-gray-50 hover:bg-gray-50 transition-colors ${!notif.isRead ? 'bg-blue-50/20' : ''}`}
                            >
                              <div className="flex gap-2">
                                {!notif.isRead && (
                                  <div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 flex-shrink-0" />
                                )}
                                <div className={!notif.isRead ? '' : 'pl-3.5'}>
                                  <p className="text-xs font-bold text-gray-900 leading-tight">{notif.title}</p>
                                  <p className="text-[10px] text-gray-500 mt-0.5 leading-normal line-clamp-2">{notif.message}</p>
                                  <p className="text-[9px] text-gray-400 mt-1">{formatRelativeTime(notif.createdAt)}</p>
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Inset Balance Well (Professional structured look) */}
              <div className="w-full mt-4 p-3 bg-stone-50 border border-stone-100 rounded-xl">
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Saldo Bersih Anda</p>
                <p 
                  className={`text-lg font-extrabold mt-1 truncate ${
                    (summary?.netBalance || 0) >= 0 ? 'text-[#C5A059]' : 'text-red-500'
                  }`}
                >
                  {formatCurrency(summary?.netBalance || 0)}
                </p>
              </div>

              {/* Footer action badge */}
              <div className="mt-4 text-[10px] font-bold text-gold uppercase tracking-wider bg-[#C5A059]/10 px-3 py-1 rounded-full" style={{ color: '#C5A059' }}>
                Buka Profil
              </div>
            </motion.div>
          )}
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
                <CartesianGrid strokeDasharray="3 3" stroke="#EAE6DF" />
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

      {/* Profile Detail Zoom Modal */}
      <AnimatePresence>
        {isExpanded && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 350 }}
              className="card bg-white p-8 max-w-sm w-full flex flex-col items-center text-center shadow-2xl relative"
              style={{ width: '70%', maxWidth: '380px' }}
            >
              {/* Large Avatar */}
              {user?.avatar ? (
                <img src={user.avatar} alt="Profile" className="w-28 h-28 rounded-full object-cover border-4 border-gold/40 shadow-lg mb-4" />
              ) : (
                <div className="w-28 h-28 rounded-full bg-gold flex items-center justify-center text-4xl font-bold text-gray-900 border-4 border-gold/40 shadow-lg mb-4" style={{ background: 'linear-gradient(135deg, #DFBA73, #C5A059)' }}>
                  {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
                </div>
              )}

              {/* Username */}
              <h2 className="text-xl font-bold text-gray-900 mb-6">{user?.name || 'Pengguna'}</h2>

              {/* Action Buttons */}
              <div className="w-full flex flex-col items-center gap-3">
                <button
                  onClick={() => {
                    setIsExpanded(false);
                    navigate('/settings');
                  }}
                  className="btn btn-primary w-full"
                >
                  Pengaturan
                </button>
                <button
                  onClick={() => setIsExpanded(false)}
                  className="text-xs font-bold text-gray-400 hover:text-gray-600 transition-colors py-2 uppercase tracking-wider"
                >
                  Kembali
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
