import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { Eye, EyeOff, ArrowRight, Mail, Lock, User } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import api from '../../api/axios';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';
import { Logo } from '../../components/layout/Logo';

const schema = z.object({
  name: z.string().min(2, 'Nama minimal 2 karakter'),
  email: z.string().email('Email tidak valid'),
  password: z.string().min(8, 'Password minimal 8 karakter'),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: 'Password tidak cocok',
  path: ['confirmPassword'],
});

type FormData = z.infer<typeof schema>;

export default function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuthStore();

  const [needsOtp, setNeedsOtp] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [simulatedCode, setSimulatedCode] = useState<string | null>(null);

  useEffect(() => {
    const pendingEmail = localStorage.getItem('pending_register_email');
    const pendingSimulated = localStorage.getItem('pending_register_simulated');
    if (pendingEmail) {
      setRegisteredEmail(pendingEmail);
      if (pendingSimulated) {
        setSimulatedCode(pendingSimulated);
      } else {
        setSimulatedCode(null);
      }
      setNeedsOtp(true);
    }
  }, []);

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const registerMutation = useMutation({
    mutationFn: (data: FormData) => api.post('/auth/register', data),
    onSuccess: (res) => {
      const { needsVerification, email, _simulatedOtp } = res.data.data;
      if (needsVerification) {
        localStorage.setItem('pending_register_email', email);
        setRegisteredEmail(email);
        if (_simulatedOtp) {
          localStorage.setItem('pending_register_simulated', _simulatedOtp);
          setSimulatedCode(_simulatedOtp);
        } else {
          setSimulatedCode(null);
        }
        setNeedsOtp(true);
        toast.success('Langkah awal berhasil! Silakan masukkan kode OTP email.');
      } else {
        const { user, accessToken } = res.data.data;
        login(user, accessToken);
        toast.success(`Selamat datang di MoneyPilot, ${user.name}! 🎉`);
        navigate('/dashboard');
      }
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Registrasi gagal');
    },
  });

  const verifyMutation = useMutation({
    mutationFn: (payload: { email: string; code: string }) =>
      api.post('/auth/verify-register', payload),
    onSuccess: (res) => {
      localStorage.removeItem('pending_register_email');
      localStorage.removeItem('pending_register_simulated');
      const { user, accessToken } = res.data.data;
      login(user, accessToken);
      toast.success(`Selamat datang di MoneyPilot, ${user.name}! 🎉`);
      navigate('/dashboard');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Kode OTP salah atau kedaluwarsa');
    },
  });

  return (
    <div className="min-h-screen bg-bg-secondary flex">
      {/* Left panel — branding */}
      <motion.div
        initial={{ opacity: 0, x: -40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5 }}
        className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-[#FAF9F6] to-[#EFEBE0] border-r border-[#EAE6DF] p-12 flex-col justify-between relative overflow-hidden"
      >
        {/* Background decorations */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[#C5A059]/5" />
          <div className="absolute -bottom-32 -left-16 w-80 h-80 rounded-full bg-[#C5A059]/5" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full bg-[#C5A059]/3" />
        </div>

        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-16">
            <Logo iconOnly size={44} />
            <span className="text-gray-900 font-bold text-2xl tracking-tight">MoneyPilot</span>
          </div>

          <h2 className="text-4xl font-bold text-gray-900 leading-tight mb-4">
            Kendalikan<br />keuangan Anda<br />dengan <span className="text-gold" style={{ color: '#C5A059' }}>cerdas</span>.
          </h2>
          <p className="text-gray-600 text-lg leading-relaxed">
            Platform manajemen keuangan pribadi yang membantu Anda mencapai kebebasan finansial.
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-2 gap-4">
          {[
            { label: 'Pengguna Aktif', value: '50K+' },
            { label: 'Transaksi Dicatat', value: '2M+' },
            { label: 'Tabungan Terkumpul', value: 'Rp12M+' },
            { label: 'Rating Pengguna', value: '4.9★' },
          ].map(({ label, value }) => (
            <div key={label} className="bg-white/80 border border-gray-200 rounded-2xl p-4 shadow-sm">
              <p className="text-2xl font-bold text-gold" style={{ color: '#C5A059' }}>{value}</p>
              <p className="text-gray-500 text-sm mt-0.5">{label}</p>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Right panel — form */}
      <motion.div
        initial={{ opacity: 0, x: 40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5 }}
        className="flex-1 flex items-center justify-center p-6"
      >
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="flex items-center gap-2.5 mb-8 lg:hidden">
            <Logo iconOnly size={36} />
            <span className="font-bold text-2xl text-gray-900">MoneyPilot</span>
          </div>

          {needsOtp ? (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="mb-6">
                <h1 className="text-2xl font-bold text-gray-900">Verifikasi Email Anda</h1>
                <p className="text-gray-500 mt-1 text-sm">
                  Kami telah mengirimkan kode OTP 6-digit ke <span className="font-bold text-gray-700">{registeredEmail}</span>
                </p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (otpCode.length !== 6) {
                    toast.error('Masukkan 6 digit kode OTP');
                    return;
                  }
                  verifyMutation.mutate({ email: registeredEmail, code: otpCode });
                }}
                className="space-y-4"
              >
                <div>
                  <label className="label">Masukkan Kode OTP</label>
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="123456"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/[^0-9]/g, ''))}
                    className="input text-center text-xl font-bold tracking-[0.7em] py-3.5"
                  />
                  {simulatedCode && (
                    <div className="mt-3 p-3 bg-amber-50 border border-amber-100 rounded-xl">
                      <p className="text-xs text-amber-800 font-medium text-center">
                        Mode Simulasi: Gunakan kode OTP <span className="font-extrabold">{simulatedCode}</span> untuk verifikasi.
                      </p>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  className="btn btn-primary btn-lg w-full mt-2"
                  disabled={verifyMutation.isPending}
                >
                  {verifyMutation.isPending ? (
                    <><div className="spinner w-4 h-4" />Memverifikasi...</>
                  ) : (
                    <>Verifikasi & Masuk</>
                  )}
                </button>
              </form>

              <p className="text-center text-sm mt-4 text-gray-500">
                Salah mengetik email?{' '}
                <button
                  onClick={() => {
                    localStorage.removeItem('pending_register_email');
                    localStorage.removeItem('pending_register_simulated');
                    setNeedsOtp(false);
                  }}
                  className="text-blue-600 font-medium hover:text-blue-700"
                >
                  Kembali
                </button>
              </p>
            </motion.div>
          ) : (
            <>
              <div className="mb-6">
                <h1 className="text-2xl font-bold text-gray-900">Buat akun baru</h1>
                <p className="text-gray-500 mt-1 text-sm">Mulai kelola keuangan Anda hari ini</p>
              </div>

              <form onSubmit={handleSubmit((data) => registerMutation.mutate(data))} className="space-y-4">
                <div>
                  <label className="label">Nama Lengkap</label>
                  <div className="relative">
                    <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      {...register('name')}
                      id="register-name"
                      type="text"
                      placeholder="Nama Anda"
                      className={`input input-has-icon-left ${errors.name ? 'input-error' : ''}`}
                    />
                  </div>
                  {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name.message}</p>}
                </div>

                <div>
                  <label className="label">Email</label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      {...register('email')}
                      id="register-email"
                      type="email"
                      placeholder="nama@email.com"
                      className={`input input-has-icon-left ${errors.email ? 'input-error' : ''}`}
                    />
                  </div>
                  {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email.message}</p>}
                </div>

                <div>
                  <label className="label">Password</label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      {...register('password')}
                      id="register-password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Minimal 8 karakter"
                      className={`input input-has-icon-left input-has-icon-right ${errors.password ? 'input-error' : ''}`}
                    />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password.message}</p>}
                </div>

                <div>
                  <label className="label">Konfirmasi Password</label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      {...register('confirmPassword')}
                      id="register-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Ulangi password"
                      className={`input input-has-icon-left ${errors.confirmPassword ? 'input-error' : ''}`}
                    />
                  </div>
                  {errors.confirmPassword && <p className="text-xs text-red-500 mt-1">{errors.confirmPassword.message}</p>}
                </div>

                <button
                  type="submit"
                  id="register-submit"
                  className="btn btn-primary btn-lg w-full mt-2"
                  disabled={registerMutation.isPending}
                >
                  {registerMutation.isPending ? (
                    <><div className="spinner w-4 h-4" />Mendaftarkan...</>
                  ) : (
                    <>Buat Akun <ArrowRight size={16} /></>
                  )}
                </button>
              </form>

              <p className="text-center text-gray-500 text-sm mt-4">
                Sudah punya akun?{' '}
                <Link to="/login" className="text-blue-600 font-medium hover:text-blue-700">Masuk</Link>
              </p>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}
