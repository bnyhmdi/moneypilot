import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import { useAuthStore } from '../../store/authStore';
import { formatCurrency, formatRelativeTime } from '../../utils/formatters';
import type { Notification } from '../../types';

interface ProfileCardProps {
  netBalance: number;
  isSummaryLoading: boolean;
}

export const ProfileCard = ({ netBalance, isSummaryLoading }: ProfileCardProps) => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [isExpanded, setIsExpanded] = useState(false);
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

  // Isolate notification fetching inside ProfileCard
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

  if (isSummaryLoading) {
    return (
      <div className="stat-card h-full flex flex-col items-center justify-center py-8">
        <div className="skeleton h-16 w-16 rounded-full mb-3" />
        <div className="skeleton h-4 w-24 mb-2" />
        <div className="skeleton h-3 w-32" />
      </div>
    );
  }

  return (
    <>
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
              netBalance >= 0 ? 'text-[#C5A059]' : 'text-red-500'
            }`}
          >
            {formatCurrency(netBalance)}
          </p>
        </div>

        {/* Footer action badge */}
        <div className="mt-4 text-[10px] font-bold text-gold uppercase tracking-wider bg-[#C5A059]/10 px-3 py-1 rounded-full" style={{ color: '#C5A059' }}>
          Buka Profil
        </div>
      </motion.div>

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
    </>
  );
};
