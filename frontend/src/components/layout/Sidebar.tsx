import { NavLink, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, ArrowLeftRight, PiggyBank, Target,
  CreditCard, TrendingUp, Repeat, Calendar,
  BarChart3, Sparkles, FileText, Settings,
  ChevronLeft, ChevronRight, X,
} from 'lucide-react';
import { useUIStore } from '../../store/uiStore';
import { useAuthStore } from '../../store/authStore';
import { useQuery, useMutation } from '@tanstack/react-query';
import api from '../../api/axios';
import toast from 'react-hot-toast';

const navItems = [
  { path: '/dashboard', label: 'Beranda', icon: LayoutDashboard },
  { path: '/transactions', label: 'Transaksi', icon: ArrowLeftRight },
  { path: '/budgets', label: 'Anggaran', icon: PiggyBank },
  { path: '/savings', label: 'Target Tabungan', icon: Target },
  { path: '/debts', label: 'Hutang & Piutang', icon: CreditCard },
  { path: '/investments', label: 'Investasi', icon: TrendingUp },
  { path: '/subscriptions', label: 'Langganan', icon: Repeat },
  { path: '/calendar', label: 'Kalender', icon: Calendar },
  { path: '/analytics', label: 'Analisis', icon: BarChart3 },
  { path: '/ai-insight', label: 'AI Insight', icon: Sparkles },
  { path: '/reports', label: 'Laporan', icon: FileText },
];

export const Sidebar = () => {
  const { sidebarOpen, setSidebarOpen } = useUIStore();
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const logoutMutation = useMutation({
    mutationFn: () => api.post('/auth/logout'),
    onSuccess: () => {
      logout();
      navigate('/login');
      toast.success('Berhasil logout');
    },
  });

  const { data: notifData } = useQuery({
    queryKey: ['notifications-count'],
    queryFn: async () => {
      const res = await api.get('/notifications');
      return res.data.data;
    },
    refetchInterval: 30000,
  });

  const unreadCount = notifData?.unreadCount || 0;

  return (
    <>
      {/* Mobile overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            className="fixed inset-0 bg-black/30 z-30 lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <motion.div
        className="fixed left-0 top-0 h-full z-40 flex flex-col glass border-r border-white/50"
        style={{ borderRight: '1px solid rgba(226, 232, 240, 0.8)' }}
        animate={{ width: sidebarOpen ? 240 : 68, x: 0 }}
        initial={{ width: 240, x: 0 }}
        transition={{ type: 'spring', stiffness: 400, damping: 35 }}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          <AnimatePresence>
            {sidebarOpen && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.15 }}
              >
                <Link to="/dashboard" className="flex items-center gap-2.5 hover:opacity-80 transition-opacity">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'linear-gradient(135deg, #DFBA73, #C5A059)' }}>
                    <svg width="16" height="16" viewBox="0 0 32 32" fill="none">
                      <path d="M6 24L12 16L18 19L26 10" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                      <circle cx="26" cy="10" r="2" fill="white"/>
                      <path d="M6 28H26" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
                    </svg>
                  </div>
                  <span className="font-bold text-gray-900 text-base tracking-tight">MoneyPilot</span>
                </Link>
              </motion.div>
            )}
          </AnimatePresence>

          {!sidebarOpen && (
            <Link to="/dashboard" className="w-8 h-8 rounded-lg flex items-center justify-center mx-auto flex-shrink-0 hover:opacity-80 transition-opacity" style={{ background: 'linear-gradient(135deg, #DFBA73, #C5A059)' }}>
              <svg width="16" height="16" viewBox="0 0 32 32" fill="none">
                <path d="M6 24L12 16L18 19L26 10" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                <circle cx="26" cy="10" r="2" fill="white"/>
                <path d="M6 28H26" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
              </svg>
            </Link>
          )}

          {sidebarOpen && (
            <button
              onClick={() => setSidebarOpen(false)}
              className="btn btn-ghost btn-icon text-gray-400"
            >
              <ChevronLeft size={16} />
            </button>
          )}
        </div>

        {/* Nav items */}
        <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-0.5">
          {navItems.map(({ path, label, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) =>
                `sidebar-nav-item ${isActive ? 'active' : ''} ${!sidebarOpen ? 'justify-center' : ''}`
              }
              title={!sidebarOpen ? label : undefined}
            >
              <div className="relative flex-shrink-0">
                <Icon size={18} />
                {path === '/ai-insight' && !sidebarOpen && (
                  <span className="absolute -top-1 -right-1 w-1.5 h-1.5 bg-blue-500 rounded-full" />
                )}
              </div>
              <AnimatePresence>
                {sidebarOpen && (
                  <motion.span
                    initial={{ opacity: 0, x: -5 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -5 }}
                    transition={{ duration: 0.15 }}
                    className="truncate"
                  >
                    {label}
                  </motion.span>
                )}
              </AnimatePresence>
            </NavLink>
          ))}
        </nav>

        {/* User info */}
        <div className="border-t border-gray-100 p-2">
          <div className={`flex items-center gap-2 p-2 rounded-xl mt-1 ${!sidebarOpen ? 'justify-center' : ''}`}>
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt="Profile"
                className="w-8 h-8 rounded-full object-cover flex-shrink-0 border border-slate-200"
              />
            ) : (
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-semibold flex-shrink-0"
                style={{ background: 'linear-gradient(135deg, #2563EB, #7C3AED)' }}
              >
                {user?.name?.charAt(0).toUpperCase() || 'U'}
              </div>
            )}
            <AnimatePresence>
              {sidebarOpen && (
                <motion.div
                  initial={{ opacity: 0, x: -5 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -5 }}
                  className="flex-1 min-w-0"
                >
                  <p className="text-sm font-semibold text-gray-900 truncate">{user?.name}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Toggle button (collapsed state) */}
        {!sidebarOpen && (
          <div className="p-2">
            <button
              onClick={() => setSidebarOpen(true)}
              className="btn btn-ghost btn-icon w-full text-gray-400"
              title="Buka sidebar"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </motion.div>

      {/* Spacer for layout */}
      <motion.div
        animate={{ width: sidebarOpen ? 240 : 68 }}
        transition={{ type: 'spring', stiffness: 400, damping: 35 }}
        className="flex-shrink-0 hidden lg:block"
      />
    </>
  );
};
