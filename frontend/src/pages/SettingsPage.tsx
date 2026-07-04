import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { User as UserIcon, Lock, Trash2, KeyRound, UserCheck, ShieldAlert, Bell } from 'lucide-react';
import { useForm } from 'react-hook-form';
import api from '../api/axios';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

export default function SettingsPage() {
  const navigate = useNavigate();
  const { user: storeUser, setUser, logout } = useAuthStore();
  const [activeSubTab, setActiveSubTab] = useState<'profile' | 'security' | 'notif' | 'danger'>('profile');
  const [permission, setPermission] = useState<NotificationPermission>(
    'Notification' in window ? Notification.permission : 'denied'
  );

  const [avatarBase64, setAvatarBase64] = useState<string | null>(null);
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otpType, setOtpType] = useState<'email' | 'phone'>('email');
  const [otpTarget, setOtpTarget] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [simulatedCode, setSimulatedCode] = useState<string | null>(null);
  const [emailInputValue, setEmailInputValue] = useState(storeUser?.email || '');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      toast.error('Ukuran file maksimal adalah 2MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarBase64(reader.result);
      }
    };
    reader.onerror = () => {
      toast.error('Gagal membaca berkas gambar');
    };
    reader.readAsDataURL(file);
  };

  const requestNotificationAccess = async () => {
    if ('Notification' in window) {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result === 'granted') {
        toast.success('Akses notifikasi diizinkan!');
      } else {
        toast.error('Akses notifikasi ditolak.');
      }
    }
  };

  // React Hook Forms
  const { register: regProfile, handleSubmit: handleProfileSubmit, formState: { errors: profErrors } } = useForm({
    defaultValues: {
      name: storeUser?.name || '',
      phone: storeUser?.phone || '',
    },
  });

  const { register: regPass, handleSubmit: handlePassSubmit, reset: resetPass, formState: { errors: passErrors } } = useForm({
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const { register: regDel, handleSubmit: handleDelSubmit, formState: { errors: delErrors } } = useForm({
    defaultValues: {
      password: '',
    },
  });

  // Mutations
  const updateProfileMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await api.put('/auth/profile', data);
      return res.data.data.user;
    },
    onSuccess: (updatedUser) => {
      setUser(updatedUser);
      toast.success('Profil berhasil diperbarui');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Gagal memperbarui profil'),
  });

  const requestOtpMutation = useMutation({
    mutationFn: async (payload: { type: 'email' | 'phone'; target: string }) => {
      const res = await api.post('/auth/request-otp', payload);
      return res.data;
    },
    onSuccess: (res) => {
      toast.success(res.message);
      if (res._simulatedOtp) {
        setSimulatedCode(res._simulatedOtp);
      } else {
        setSimulatedCode(null);
      }
      setShowOtpModal(true);
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Gagal mengirim OTP'),
  });

  const verifyOtpMutation = useMutation({
    mutationFn: async (payload: { type: 'email' | 'phone'; target: string; code: string }) => {
      const res = await api.post('/auth/verify-otp', payload);
      return res.data.data.user;
    },
    onSuccess: (updatedUser) => {
      setUser(updatedUser);
      toast.success('Verifikasi berhasil!');
      setShowOtpModal(false);
      setOtpCode('');
      setSimulatedCode(null);
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Kode OTP salah atau kedaluwarsa'),
  });

  const onSaveProfile = (data: any) => {
    updateProfileMutation.mutate({
      name: data.name,
      avatar: avatarBase64 !== null ? avatarBase64 : storeUser?.avatar || '',
      phone: data.phone,
    });
  };

  const changePasswordMutation = useMutation({
    mutationFn: async (data: any) => {
      if (data.newPassword !== data.confirmPassword) {
        throw new Error('Konfirmasi password tidak cocok');
      }
      return api.put('/auth/change-password', {
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });
    },
    onSuccess: () => {
      toast.success('Password berhasil diubah');
      resetPass();
    },
    onError: (err: any) => toast.error(err.message || err.response?.data?.message || 'Gagal mengubah password'),
  });

  const deleteAccountMutation = useMutation({
    mutationFn: async (data: any) => {
      return api.delete('/auth/account', { data: { password: data.password } });
    },
    onSuccess: () => {
      logout();
      navigate('/login');
      toast.success('Akun berhasil dihapus. Sampai jumpa!');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Password salah. Gagal menghapus akun'),
  });

  return (
    <div className="page-container max-w-4xl space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-gray-900">Pengaturan</h2>
        <p className="text-sm text-gray-400">Kelola informasi pribadi, ubah keamanan akun, atau hapus akun Anda</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Navigation links */}
        <div className="settings-tabs flex flex-row md:flex-col gap-1 border-b md:border-b-0 md:border-r border-gray-200 pb-3 md:pb-0 md:pr-4">
          <button
            onClick={() => setActiveSubTab('profile')}
            className={`settings-tab-btn flex items-center gap-2 px-3 py-2.5 text-sm font-semibold rounded-xl transition-all ${
              activeSubTab === 'profile'
                ? 'bg-blue-50 text-blue-600 font-bold'
                : 'text-gray-500 hover:bg-gray-50'
            }`}
          >
            <UserIcon size={16} /> Profil Saya
          </button>
          <button
            onClick={() => setActiveSubTab('security')}
            className={`settings-tab-btn flex items-center gap-2 px-3 py-2.5 text-sm font-semibold rounded-xl transition-all ${
              activeSubTab === 'security'
                ? 'bg-blue-50 text-blue-600 font-bold'
                : 'text-gray-500 hover:bg-gray-50'
            }`}
          >
            <Lock size={16} /> Keamanan
          </button>
          <button
            onClick={() => setActiveSubTab('notif')}
            className={`settings-tab-btn flex items-center gap-2 px-3 py-2.5 text-sm font-semibold rounded-xl transition-all ${
              activeSubTab === 'notif'
                ? 'bg-blue-50 text-blue-600 font-bold'
                : 'text-gray-500 hover:bg-gray-50'
            }`}
          >
            <Bell size={16} /> Notifikasi
          </button>
          <button
            onClick={() => setActiveSubTab('danger')}
            className={`settings-tab-btn flex items-center gap-2 px-3 py-2.5 text-sm font-semibold rounded-xl transition-all ${
              activeSubTab === 'danger'
                ? 'bg-red-50 text-red-600 font-bold'
                : 'text-gray-500 hover:bg-gray-50'
            }`}
          >
            <Trash2 size={16} /> Zona Bahaya
          </button>
        </div>

        {/* Content area */}
        <div className="md:col-span-3">
          {activeSubTab === 'profile' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card p-5 space-y-6">
              <h3 className="font-bold text-gray-900 text-base flex items-center gap-1.5 border-b pb-3 mb-2">
                <UserCheck size={18} className="text-blue-600" />
                Informasi Profil
              </h3>

              <form onSubmit={handleProfileSubmit(onSaveProfile)} className="space-y-4">
                <div className="flex items-center gap-4 py-2 border-b pb-4">
                  {avatarBase64 || storeUser?.avatar ? (
                    <img
                      src={avatarBase64 || storeUser?.avatar || ''}
                      alt="Avatar Preview"
                      className="w-16 h-16 rounded-full object-cover border-2 border-slate-200"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-lg border-2 border-slate-200" style={{ background: 'linear-gradient(135deg, #DFBA73, #C5A059)' }}>
                      {storeUser?.name?.charAt(0).toUpperCase() || 'U'}
                    </div>
                  )}
                  <div>
                    <label className="btn btn-secondary btn-sm cursor-pointer">
                      Pilih Foto Profil
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleFileChange}
                      />
                    </label>
                    <p className="text-[10px] text-gray-400 mt-1">Format: JPG, PNG. Maks: 2MB. Mengakses file galeri perangkat.</p>
                  </div>
                </div>

                <div>
                  <label className="label">Nama Lengkap</label>
                  <input
                    {...regProfile('name', { required: true })}
                    type="text"
                    className="input text-sm"
                  />
                  {profErrors.name && <p className="text-xs text-red-500 mt-1">Nama wajib diisi</p>}
                </div>

                <div>
                  <label className="label">Nomor Telepon</label>
                  <input
                    {...regProfile('phone')}
                    type="text"
                    placeholder="Contoh: 08123456789"
                    className="input text-sm"
                  />
                </div>

                <div className="pt-2 border-b pb-4">
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={updateProfileMutation.isPending}
                  >
                    {updateProfileMutation.isPending ? 'Menyimpan...' : 'Simpan Perubahan'}
                  </button>
                </div>
              </form>

              {/* Verification Section */}
              <div className="border-b pb-4 space-y-4">
                <h4 className="font-bold text-gray-900 text-sm flex items-center gap-1.5">
                  <ShieldAlert size={16} className="text-yellow-600" />
                  Verifikasi Kontak & Keamanan
                </h4>
                
                <div className="space-y-4">
                  {/* Email row */}
                  <div>
                    <label className="label flex items-center justify-between">
                      <span>Alamat Email</span>
                      {storeUser?.isEmailVerified ? (
                        <span className="badge badge-success text-[10px] py-0.5 px-2">TERVERIFIKASI</span>
                      ) : (
                        <span className="badge badge-warning text-[10px] py-0.5 px-2">BELUM VERIFIKASI</span>
                      )}
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="email"
                        id="verify-email-input"
                        placeholder="email@baru.com"
                        defaultValue={storeUser?.email || ''}
                        onChange={(e) => setEmailInputValue(e.target.value)}
                        className="input flex-1 text-sm"
                      />
                      {(!storeUser?.isEmailVerified || emailInputValue !== storeUser?.email) && (
                        <button
                          type="button"
                          onClick={() => {
                            setOtpType('email');
                            setOtpTarget(emailInputValue);
                            requestOtpMutation.mutate({ type: 'email', target: emailInputValue });
                          }}
                          className="btn btn-secondary btn-sm"
                          disabled={requestOtpMutation.isPending}
                        >
                          Verifikasi
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Privacy Guarantee Block */}
              <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl flex items-start gap-3 mt-6">
                <ShieldAlert className="text-slate-500 flex-shrink-0 mt-0.5" size={18} />
                <div>
                  <h5 className="font-bold text-xs text-slate-800">Kebijakan Privasi & Jaminan Keamanan</h5>
                  <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                    MoneyPilot menjamin keamanan penuh data keuangan Anda. Semua informasi sensitif disimpan secara aman menggunakan enkripsi database standar industri. Kami berkomitmen untuk melindungi privasi Anda tanpa berbagi data kepada pihak ketiga.
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {activeSubTab === 'security' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card p-5 space-y-6">
              <h3 className="font-bold text-gray-900 text-base flex items-center gap-1.5 border-b pb-3 mb-2">
                <KeyRound size={18} className="text-blue-600" />
                Ubah Password
              </h3>

              <form onSubmit={handlePassSubmit((data) => changePasswordMutation.mutate(data))} className="space-y-4">
                <div>
                  <label className="label">Password Saat Ini</label>
                  <input
                    {...regPass('currentPassword', { required: true, minLength: 8 })}
                    type="password"
                    placeholder="••••••••"
                    className="input"
                  />
                  {passErrors.currentPassword && <p className="text-xs text-red-500 mt-1">Password saat ini wajib diisi (min 8 karakter)</p>}
                </div>

                <div>
                  <label className="label">Password Baru</label>
                  <input
                    {...regPass('newPassword', { required: true, minLength: 8 })}
                    type="password"
                    placeholder="••••••••"
                    className="input"
                  />
                  {passErrors.newPassword && <p className="text-xs text-red-500 mt-1">Password baru wajib diisi (min 8 karakter)</p>}
                </div>

                <div>
                  <label className="label">Konfirmasi Password Baru</label>
                  <input
                    {...regPass('confirmPassword', { required: true, minLength: 8 })}
                    type="password"
                    placeholder="••••••••"
                    className="input"
                  />
                  {passErrors.confirmPassword && <p className="text-xs text-red-500 mt-1">Konfirmasi password baru wajib diisi</p>}
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={changePasswordMutation.isPending}
                  >
                    {changePasswordMutation.isPending ? 'Mengubah...' : 'Ubah Password'}
                  </button>
                </div>
              </form>
            </motion.div>
          )}

          {activeSubTab === 'notif' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card p-5 space-y-6">
              <h3 className="font-bold text-gray-900 text-base flex items-center gap-1.5 border-b pb-3 mb-2">
                <Bell size={18} className="text-blue-600" />
                Akses Notifikasi
              </h3>

              <div className="space-y-4">
                <p className="text-sm text-gray-600">
                  Aktifkan notifikasi browser untuk mendapatkan pengingat menabung secara langsung di perangkat Anda.
                </p>

                <div className="flex items-center justify-between p-4 bg-gray-50 border rounded-2xl">
                  <div>
                    <p className="font-bold text-sm text-gray-900">Status Izin Notifikasi</p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {permission === 'granted'
                        ? 'Izin Diberikan — Anda akan menerima notifikasi browser'
                        : permission === 'denied'
                        ? 'Izin Ditolak — Periksa pengaturan browser Anda untuk mengizinkan'
                        : 'Belum Ditentukan — Silakan klik tombol untuk mengaktifkan'}
                    </p>
                  </div>
                  {permission !== 'granted' ? (
                    <button onClick={requestNotificationAccess} className="btn btn-primary btn-sm">
                      Aktifkan Notifikasi
                    </button>
                  ) : (
                    <span className="badge badge-success">AKTIF</span>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {activeSubTab === 'danger' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card p-5 space-y-6 border-red-200 bg-red-50/10">
              <h3 className="font-bold text-red-600 text-base flex items-center gap-1.5 border-b border-red-100 pb-3 mb-2">
                <ShieldAlert size={18} />
                Hapus Akun Permanen
              </h3>

              <div className="p-3 bg-red-50 border border-red-100 rounded-xl flex items-start gap-2.5 text-xs text-red-800 leading-relaxed">
                <ShieldAlert size={16} className="mt-0.5 flex-shrink-0" />
                <p>
                  <strong>Perhatian:</strong> Tindakan ini bersifat permanen dan tidak dapat dibatalkan. Menghapus akun Anda akan menghapus seluruh data transaksi, anggaran, tabungan, investasi, dan profil Anda secara permanen dari server MoneyPilot.
                </p>
              </div>

              <form onSubmit={handleDelSubmit((data) => deleteAccountMutation.mutate(data))} className="space-y-4">
                <div>
                  <label className="label text-red-700 font-semibold">Masukkan password Anda untuk mengonfirmasi</label>
                  <input
                    {...regDel('password', { required: true })}
                    type="password"
                    placeholder="Masukkan password Anda..."
                    className="input border-red-300 focus:border-red-500 focus:box-shadow-red"
                  />
                  {delErrors.password && <p className="text-xs text-red-500 mt-1">Password wajib diisi untuk menghapus akun</p>}
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="btn btn-danger w-full sm:w-auto"
                    disabled={deleteAccountMutation.isPending}
                  >
                    {deleteAccountMutation.isPending ? 'Menghapus Akun...' : 'Ya, Hapus Akun Saya'}
                  </button>
                </div>
              </form>
            </motion.div>
          )}
        </div>
      </div>

      {/* OTP Verification Modal */}
      <AnimatePresence>
        {showOtpModal && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="card w-full max-w-sm p-6 space-y-4 bg-white"
            >
              <div className="text-center">
                <h3 className="font-bold text-gray-900 text-lg">Verifikasi OTP</h3>
                <p className="text-xs text-gray-500 mt-1">
                  Kode OTP 6-digit telah dikirim ke <span className="font-semibold text-gray-700">{otpTarget}</span>
                </p>
              </div>

              {simulatedCode && (
                <div className="p-3 bg-yellow-50 border border-yellow-100 text-yellow-800 text-xs rounded-xl text-center">
                  <span className="font-bold">Mode Simulasi:</span> Gunakan kode OTP <strong>{simulatedCode}</strong> untuk verifikasi.
                </div>
              )}

              <div>
                <input
                  type="text"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="------"
                  className="input text-center text-xl font-bold tracking-[8px] h-12"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowOtpModal(false);
                    setOtpCode('');
                    setSimulatedCode(null);
                  }}
                  className="btn btn-secondary flex-1"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    verifyOtpMutation.mutate({ type: otpType, target: otpTarget, code: otpCode });
                  }}
                  className="btn btn-primary flex-1"
                  disabled={verifyOtpMutation.isPending || otpCode.length !== 6}
                >
                  {verifyOtpMutation.isPending ? 'Verifikasi...' : 'Verifikasi'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
