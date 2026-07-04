import { useLocation, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, LogOut, Menu, Search } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useUIStore } from '../../store/uiStore';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { formatRelativeTime } from '../../utils/formatters';
import { useState, useRef, useEffect } from 'react';
import type { Notification } from '../../types';

import { Logo } from './Logo';

const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'Beranda',
  '/transactions': 'Transaksi',
  '/budgets': 'Anggaran',
  '/savings': 'Target Tabungan',
  '/debts': 'Hutang & Piutang',
  '/investments': 'Investasi',
  '/subscriptions': 'Langganan',
  '/calendar': 'Kalender Keuangan',
  '/analytics': 'Analisis',
  '/ai-insight': 'AI Insight',
  '/reports': 'Laporan',
  '/settings': 'Pengaturan',
};

export const Navbar = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { logout, user } = useAuthStore();
  const { toggleSidebar } = useUIStore();
  const { notificationOpen, setNotificationOpen } = useUIStore();
  const notifRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  const title = PAGE_TITLES[pathname] || 'MoneyPilot';

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotificationOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [setNotificationOpen]);

  const { data: notifData } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const res = await api.get('/notifications');
      return res.data.data as { notifications: Notification[]; unreadCount: number };
    },
    refetchInterval: 30000,
  });

  const prevNotifsRef = useRef<string[]>([]);

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    if (!notifData?.notifications) return;

    const unread = notifData.notifications.filter((n) => !n.isRead);

    if (prevNotifsRef.current.length > 0) {
      unread.forEach((n) => {
        if (!prevNotifsRef.current.includes(n.id)) {
          if ('Notification' in window && Notification.permission === 'granted') {
            try {
              new Notification(n.title, {
                body: n.message,
              });
            } catch (err) {
              console.error('Failed to trigger browser notification:', err);
            }
          }
        }
      });
    }

    prevNotifsRef.current = notifData.notifications.map((n) => n.id);
  }, [notifData]);

  const markAllReadMutation = useMutation({
    mutationFn: () => api.post('/notifications/mark-all-read'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: () => api.post('/auth/logout'),
    onSuccess: () => {
      logout();
      navigate('/login');
      toast.success('Berhasil logout');
    },
  });

  const unreadCount = notifData?.unreadCount || 0;

  return (
    <header
      className="glass border-b sticky top-0 z-20"
      style={{ borderBottom: '1px solid rgba(226, 232, 240, 0.8)' }}
    >
      <div className="flex items-center justify-between px-3 sm:px-4 h-12 sm:h-14">
        {/* Left side */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          <Link to="/dashboard" className="flex items-center gap-2 sm:gap-2.5 hover:opacity-80 transition-opacity">
            <Logo iconOnly size={28} />
            <span className="font-bold text-gray-900 text-sm sm:text-lg tracking-tight hidden xs:inline">MoneyPilot</span>
          </Link>
          <span className="text-stone-300 text-base font-normal hidden sm:inline">|</span>
          <h1 className="text-xs sm:text-sm font-semibold text-stone-500 hidden sm:block truncate max-w-[120px] md:max-w-none">{title}</h1>
        </div>

        {/* Page title centered on mobile */}
        <h1 className="sm:hidden text-sm font-bold text-gray-800 absolute left-1/2 -translate-x-1/2">{title}</h1>

        {/* Right side */}
        <div className="flex items-center gap-1">
          {/* Notification bell */}
          <div className="relative" ref={notifRef}>
            <button
              className="btn btn-ghost btn-icon relative"
              onClick={() => setNotificationOpen(!notificationOpen)}
              aria-label="Notifikasi"
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-bold leading-none"
                >
                  {unreadCount > 9 ? '9+' : unreadCount}
                </motion.span>
              )}
            </button>

            {/* Notification panel */}
            <AnimatePresence>
              {notificationOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 top-full mt-2 w-[calc(100vw-2rem)] sm:w-80 card overflow-hidden z-50"
                  style={{ boxShadow: '0 16px 48px rgba(15,23,42,0.12)', maxWidth: '320px' }}
                >
                  <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                    <span className="font-semibold text-sm">Notifikasi</span>
                    {unreadCount > 0 && (
                      <button
                        onClick={() => markAllReadMutation.mutate()}
                        className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                      >
                        Tandai semua dibaca
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {!notifData?.notifications?.length ? (
                      <div className="py-8 text-center text-gray-400 text-sm">
                        <Bell size={24} className="mx-auto mb-2 opacity-40" />
                        Belum ada notifikasi
                      </div>
                    ) : (
                      notifData.notifications.slice(0, 10).map((notif) => (
                        <div
                          key={notif.id}
                          className={`px-4 py-3 border-b border-gray-50 hover:bg-gray-50 transition-colors ${!notif.isRead ? 'bg-blue-50/30' : ''}`}
                        >
                          <div className="flex gap-2">
                            {!notif.isRead && (
                              <div className="w-2 h-2 rounded-full bg-blue-500 mt-1.5 flex-shrink-0" />
                            )}
                            <div className={!notif.isRead ? '' : 'pl-4'}>
                              <p className="text-sm font-medium text-gray-900">{notif.title}</p>
                              <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{notif.message}</p>
                              <p className="text-xs text-gray-400 mt-1">{formatRelativeTime(notif.createdAt)}</p>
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

          {/* Logout — hidden on mobile (use BottomNavbar > Lainnya instead) */}
          <button
            onClick={() => logoutMutation.mutate()}
            className="btn btn-ghost btn-icon text-gray-400 hidden sm:flex"
            title="Logout"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </header>
  );
};
