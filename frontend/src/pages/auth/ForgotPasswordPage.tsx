import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import { ArrowLeft, Mail, Send } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { useState } from 'react';

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm<{ email: string }>();

  const mutation = useMutation({
    mutationFn: (data: { email: string }) => api.post('/auth/forgot-password', data),
    onSuccess: () => setSent(true),
    onError: (err: any) => toast.error(err.response?.data?.message || 'Gagal mengirim email'),
  });

  return (
    <div className="min-h-screen bg-bg-secondary flex items-center justify-center p-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <div className="card p-8">
          <Link to="/login" className="flex items-center gap-1.5 text-gray-500 hover:text-gray-700 text-sm mb-6">
            <ArrowLeft size={14} /> Kembali ke Login
          </Link>

          {sent ? (
            <div className="text-center py-4">
              <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Send size={28} className="text-blue-600" />
              </div>
              <h2 className="text-xl font-bold mb-2">Email terkirim!</h2>
              <p className="text-gray-500 text-sm">Periksa email Anda untuk link reset password. Link berlaku 1 jam.</p>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-bold text-gray-900 mb-1">Lupa Password?</h1>
              <p className="text-gray-500 text-sm mb-6">Masukkan email Anda dan kami akan mengirimkan link reset password.</p>

              <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-4">
                <div>
                  <label className="label">Email</label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      {...register('email', { required: 'Email wajib diisi' })}
                      type="email"
                      placeholder="nama@email.com"
                      className={`input input-has-icon-left ${errors.email ? 'input-error' : ''}`}
                    />
                  </div>
                  {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email.message}</p>}
                </div>
                <button type="submit" className="btn btn-primary w-full" disabled={mutation.isPending}>
                  {mutation.isPending ? 'Mengirim...' : 'Kirim Link Reset'}
                </button>
              </form>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}
