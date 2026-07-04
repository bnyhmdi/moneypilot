import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Lock, ArrowLeft } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import api from '../../api/axios';
import toast from 'react-hot-toast';

export default function ResetPasswordPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token');

  const { register, handleSubmit, watch, formState: { errors } } = useForm<{ password: string; confirmPassword: string }>();

  const mutation = useMutation({
    mutationFn: (data: { password: string }) => api.post('/auth/reset-password', { token, password: data.password }),
    onSuccess: () => {
      toast.success('Password berhasil diubah. Silakan login.');
      navigate('/login');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Gagal mereset password'),
  });

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500">Token tidak valid.</p>
          <Link to="/forgot-password" className="text-blue-600 mt-2 block">Minta link baru</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-secondary flex items-center justify-center p-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <div className="card p-8">
          <Link to="/login" className="flex items-center gap-1.5 text-gray-500 hover:text-gray-700 text-sm mb-6">
            <ArrowLeft size={14} /> Kembali ke Login
          </Link>
          <h1 className="text-2xl font-bold mb-1">Buat Password Baru</h1>
          <p className="text-gray-500 text-sm mb-6">Masukkan password baru yang kuat untuk akun Anda.</p>

          <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-4">
            <div>
              <label className="label">Password Baru</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  {...register('password', { required: 'Password wajib', minLength: { value: 8, message: 'Minimal 8 karakter' } })}
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Minimal 8 karakter"
                  className={`input input-has-icon-left input-has-icon-right ${errors.password ? 'input-error' : ''}`}
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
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
                  {...register('confirmPassword', {
                    validate: (val) => val === watch('password') || 'Password tidak cocok',
                  })}
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Ulangi password baru"
                  className={`input input-has-icon-left ${errors.confirmPassword ? 'input-error' : ''}`}
                />
              </div>
              {errors.confirmPassword && <p className="text-xs text-red-500 mt-1">{errors.confirmPassword.message}</p>}
            </div>

            <button type="submit" className="btn btn-primary w-full" disabled={mutation.isPending}>
              {mutation.isPending ? 'Menyimpan...' : 'Simpan Password Baru'}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
