import { useState, useRef, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, ArrowLeftRight, PiggyBank, Target,
  CreditCard, TrendingUp, Repeat, Calendar,
  BarChart3, Sparkles, FileText, Settings,
  LogOut, Menu, X, Calculator, TrendingDown, HelpCircle, Newspaper
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useMutation } from '@tanstack/react-query';
import api from '../../api/axios';
import toast from 'react-hot-toast';

export const BottomNavbar = () => {
  const [showMore, setShowMore] = useState(false);
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const menuRef = useRef<HTMLDivElement>(null);

  const logoutMutation = useMutation({
    mutationFn: () => api.post('/auth/logout'),
    onSuccess: () => {
      logout();
      navigate('/login');
      toast.success('Berhasil logout');
    },
  });

  // Close more menu on click outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMore(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Primary Dock Items (5 tabs)
  const primaryItems = [
    { path: '/dashboard', label: 'Beranda', icon: LayoutDashboard },
    { path: '/transactions', label: 'Transaksi', icon: ArrowLeftRight },
    { path: '/savings', label: 'Tabungan', icon: Target },
    { path: '/expenses', label: 'Pengeluaran', icon: TrendingDown },
    { path: '/news', label: 'Berita', icon: Newspaper },
  ];

  // Secondary Menu Items (opened via "Lainnya")
  const secondaryItems = [
    { path: '/budgets', label: 'Anggaran', icon: PiggyBank },
    { path: '/analytics', label: 'Analisis', icon: BarChart3 },
    { path: '/debts', label: 'Hutang', icon: CreditCard },
    { path: '/investments', label: 'Investasi', icon: TrendingUp },
    { path: '/subscriptions', label: 'Langganan', icon: Repeat },
    { path: '/calendar', label: 'Kalender', icon: Calendar },
    { path: '/reports', label: 'Laporan', icon: FileText },
    { path: '/settings', label: 'Pengaturan', icon: Settings },
    { path: '/help', label: 'Bantuan', icon: HelpCircle },
    { path: '/ai-insight', label: 'AI', icon: Sparkles },
  ];

  // Check if current route is in secondary items to highlight the "Lainnya" tab
  const isSecondaryActive = secondaryItems.some(item => location.pathname === item.path);

  return (
    <div className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] sm:w-[calc(100%-2rem)] max-w-lg px-1 sm:px-2 print:hidden">
      {/* Liquid Glass Dock Container */}
      <div 
        className="glass flex items-center justify-around py-1.5 sm:py-2 px-0.5 sm:px-1 relative"
        style={{
          borderRadius: '20px',
          background: 'rgba(255, 255, 255, 0.72)',
          backdropFilter: 'blur(30px)',
          WebkitBackdropFilter: 'blur(30px)',
          border: '1px solid rgba(255, 255, 255, 0.6)',
          boxShadow: '0 12px 40px rgba(197, 160, 89, 0.15), inset 0 2px 4px rgba(255, 255, 255, 0.9)'
        }}
      >
        {primaryItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className="flex flex-col items-center justify-center flex-1 py-1 text-gray-500 hover:text-gold transition-colors relative"
            >
              <motion.div
                animate={isActive ? { y: -2, scale: 1.1 } : { y: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                className={isActive ? 'text-gold' : 'text-stone-500'}
                style={{ color: isActive ? '#C5A059' : undefined }}
              >
                <Icon size={18} className="sm:w-5 sm:h-5" />
              </motion.div>
              <span 
                className="text-[9px] sm:text-[10px] mt-0.5 font-bold tracking-tight"
                style={{ color: isActive ? '#C5A059' : '#78716C' }}
              >
                {item.label}
              </span>
              {isActive && (
                <motion.div 
                  layoutId="activeTabDot" 
                  className="absolute bottom-0 w-1 h-1 rounded-full" 
                  style={{ backgroundColor: '#C5A059' }} 
                />
              )}
            </NavLink>
          );
        })}

        {/* Lainnya (More) Tab */}
        <button
          onClick={() => setShowMore(!showMore)}
          className="flex flex-col items-center justify-center flex-1 py-1 text-gray-500 hover:text-gold transition-colors relative"
        >
          <motion.div
            animate={showMore || isSecondaryActive ? { y: -3, scale: 1.1 } : { y: 0, scale: 1 }}
            className={showMore || isSecondaryActive ? 'text-gold' : 'text-stone-500'}
            style={{ color: showMore || isSecondaryActive ? '#C5A059' : undefined }}
          >
            <Menu size={20} />
          </motion.div>
          <span 
            className="text-[10px] mt-0.5 font-bold tracking-tight"
            style={{ color: showMore || isSecondaryActive ? '#C5A059' : '#78716C' }}
          >
            Lainnya
          </span>
          {isSecondaryActive && !showMore && (
            <div className="absolute bottom-0 w-1 h-1 rounded-full" style={{ backgroundColor: '#C5A059' }} />
          )}
        </button>

        {/* Secondary Popover Menu */}
        <AnimatePresence>
          {showMore && (
            <motion.div
              ref={menuRef}
              initial={{ opacity: 0, y: 15, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 15, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 350, damping: 28 }}
              className="absolute bottom-16 right-0 left-0 p-4 border border-gray-150 flex flex-col gap-1"
              style={{
                borderRadius: '24px',
                background: 'rgba(255, 255, 255, 0.9)',
                backdropFilter: 'blur(30px)',
                WebkitBackdropFilter: 'blur(30px)',
                border: '1px solid rgba(197, 160, 89, 0.2)',
                boxShadow: '0 12px 40px rgba(197, 160, 89, 0.15)',
              }}
            >
              <div className="flex justify-between items-center px-2 pb-2 border-b border-gray-100 mb-2">
                <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">Navigasi Tambahan</span>
                <button 
                  onClick={() => setShowMore(false)} 
                  className="p-1 rounded-full hover:bg-stone-100 text-stone-400 hover:text-stone-600"
                >
                  <X size={14} />
                </button>
              </div>

              {/* Grid Layout of Items */}
              <div className="grid grid-cols-3 gap-2">
                {secondaryItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = location.pathname === item.path;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={() => setShowMore(false)}
                      className="flex flex-col items-center justify-center p-3 rounded-xl transition-all border border-transparent hover:border-gray-100 hover:bg-stone-50"
                      style={{
                        backgroundColor: isActive ? 'rgba(197, 160, 89, 0.08)' : undefined,
                        borderColor: isActive ? 'rgba(197, 160, 89, 0.2)' : undefined,
                      }}
                    >
                      <Icon size={18} className={isActive ? 'text-gold' : 'text-stone-500'} style={{ color: isActive ? '#C5A059' : undefined }} />
                      <span 
                        className="text-[10px] mt-1 font-bold text-center truncate w-full"
                        style={{ color: isActive ? '#C5A059' : '#44403c' }}
                      >
                        {item.label}
                      </span>
                    </NavLink>
                  );
                })}

                {/* Logout Button in Popover Grid */}
                <button
                  onClick={() => {
                    setShowMore(false);
                    logoutMutation.mutate();
                  }}
                  className="flex flex-col items-center justify-center p-3 rounded-xl hover:bg-red-50 hover:border-red-100 transition-all border border-transparent"
                >
                  <LogOut size={18} className="text-red-500" />
                  <span className="text-[10px] mt-1 font-bold text-red-600 text-center">Keluar</span>
                </button>
              </div>

              {/* User Profil Card inside Menu */}
              <div className="mt-3 pt-3 border-t border-gray-100 flex items-center gap-2.5 px-2">
                <div 
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold"
                  style={{ background: 'linear-gradient(135deg, #DFBA73, #C5A059)' }}
                >
                  {user?.name?.charAt(0).toUpperCase() || 'U'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-stone-800 truncate">{user?.name}</p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
