import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { prisma } from '../config/prisma';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from '../config/jwt';
import { AuthRequest } from '../middleware/auth.middleware';
import { createError } from '../middleware/error.middleware';
import { sendPasswordResetEmail, sendOtpEmail } from '../services/email.service';
import { generateOtpCode, sendOtpSms } from '../services/otp.service';

const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  path: '/',
};

export const register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      throw createError('Nama, email, dan password wajib diisi', 400);
    }

    if (password.length < 8) {
      throw createError('Password minimal 8 karakter', 400);
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      throw createError('Email sudah terdaftar', 409);
    }

    const existingName = await prisma.user.findFirst({ where: { name } });
    if (existingName) {
      throw createError('Nama pengguna sudah digunakan', 400);
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { 
        name, 
        email, 
        passwordHash,
        isEmailVerified: false,
      },
      select: { id: true, name: true, email: true, phone: true, isEmailVerified: true, isPhoneVerified: true, avatar: true, createdAt: true },
    });

    const code = generateOtpCode();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await prisma.otpCode.create({
      data: {
        userId: user.id,
        type: 'email',
        target: email,
        code,
        expiresAt,
      },
    });

    // Send OTP email
    await sendOtpEmail(email, name, code);

    const isRealEmailConfigured = !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
    const showSimulation = !isRealEmailConfigured;

    res.status(201).json({
      success: true,
      message: 'Registrasi awal berhasil. Silakan masukkan kode OTP yang dikirim ke email Anda.',
      data: {
        needsVerification: true,
        email: user.email,
        ...((process.env.NODE_ENV === 'development' && showSimulation) && { _simulatedOtp: code })
      },
    });
  } catch (err) {
    next(err);
  }
};

export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      throw createError('Email dan password wajib diisi', 400);
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw createError('Email atau password salah', 401);
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      throw createError('Email atau password salah', 401);
    }

    const accessToken = generateAccessToken({ userId: user.id, email: user.email });
    const refreshTokenValue = generateRefreshToken({ userId: user.id, email: user.email });

    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        token: refreshTokenValue,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    res.cookie('refreshToken', refreshTokenValue, REFRESH_COOKIE_OPTIONS);

    res.json({
      success: true,
      message: 'Login berhasil',
      data: {
        user: { id: user.id, name: user.name, email: user.email, phone: user.phone, isEmailVerified: user.isEmailVerified, isPhoneVerified: user.isPhoneVerified, avatar: user.avatar, createdAt: user.createdAt },
        accessToken,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const logout = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const token = req.cookies.refreshToken;
    if (token) {
      await prisma.refreshToken.deleteMany({ where: { token } });
    }
    res.clearCookie('refreshToken', { path: '/' });
    res.json({ success: true, message: 'Logout berhasil' });
  } catch (err) {
    next(err);
  }
};

export const refreshToken = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const token = req.cookies.refreshToken || req.body.refreshToken;
    if (!token) {
      throw createError('Refresh token diperlukan', 401);
    }

    const payload = verifyRefreshToken(token);
    const storedToken = await prisma.refreshToken.findUnique({ where: { token } });

    if (!storedToken || storedToken.expiresAt < new Date()) {
      throw createError('Refresh token tidak valid atau kedaluwarsa', 401);
    }

    const user = await prisma.user.findUnique({ where: { id: payload.userId } });
    if (!user) {
      throw createError('Pengguna tidak ditemukan', 401);
    }

    // Rotate refresh token
    await prisma.refreshToken.delete({ where: { token } });
    const newRefreshToken = generateRefreshToken({ userId: user.id, email: user.email });
    const newAccessToken = generateAccessToken({ userId: user.id, email: user.email });

    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        token: newRefreshToken,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    res.cookie('refreshToken', newRefreshToken, REFRESH_COOKIE_OPTIONS);

    res.json({
      success: true,
      data: { accessToken: newAccessToken },
    });
  } catch (err) {
    next(err);
  }
};

export const forgotPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { email } = req.body;
    if (!email) {
      throw createError('Email wajib diisi', 400);
    }

    const user = await prisma.user.findUnique({ where: { email } });
    // Always return success to prevent email enumeration
    if (!user) {
      res.json({ success: true, message: 'Jika email terdaftar, link reset password telah dikirim' });
      return;
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    await prisma.passwordReset.create({
      data: {
        userId: user.id,
        token: resetToken,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
      },
    });

    await sendPasswordResetEmail(email, user.name, resetToken);

    res.json({ success: true, message: 'Jika email terdaftar, link reset password telah dikirim' });
  } catch (err) {
    next(err);
  }
};

export const resetPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { token, password } = req.body;

    if (!token || !password) {
      throw createError('Token dan password baru wajib diisi', 400);
    }

    if (password.length < 8) {
      throw createError('Password minimal 8 karakter', 400);
    }

    const resetRecord = await prisma.passwordReset.findUnique({ where: { token } });

    if (!resetRecord || resetRecord.used || resetRecord.expiresAt < new Date()) {
      throw createError('Token reset password tidak valid atau kedaluwarsa', 400);
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await prisma.$transaction([
      prisma.user.update({ where: { id: resetRecord.userId }, data: { passwordHash } }),
      prisma.passwordReset.update({ where: { token }, data: { used: true } }),
      prisma.refreshToken.deleteMany({ where: { userId: resetRecord.userId } }),
    ]);

    res.json({ success: true, message: 'Password berhasil diubah' });
  } catch (err) {
    next(err);
  }
};

export const getProfile = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: { id: true, name: true, email: true, phone: true, isEmailVerified: true, isPhoneVerified: true, avatar: true, createdAt: true, updatedAt: true },
    });

    if (!user) {
      throw createError('Pengguna tidak ditemukan', 404);
    }

    res.json({ success: true, data: { user } });
  } catch (err) {
    next(err);
  }
};

export const updateProfile = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { name, avatar, phone } = req.body;

    if (!name) {
      throw createError('Nama wajib diisi', 400);
    }

    const user = await prisma.user.update({
      where: { id: req.user!.userId },
      data: { 
        name, 
        ...(avatar !== undefined && { avatar }),
        ...(phone !== undefined && { phone })
      },
      select: { id: true, name: true, email: true, phone: true, isEmailVerified: true, isPhoneVerified: true, avatar: true, updatedAt: true },
    });

    res.json({ success: true, message: 'Profil berhasil diperbarui', data: { user } });
  } catch (err) {
    next(err);
  }
};

export const changePassword = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      throw createError('Password saat ini dan password baru wajib diisi', 400);
    }

    if (newPassword.length < 8) {
      throw createError('Password baru minimal 8 karakter', 400);
    }

    const user = await prisma.user.findUnique({ where: { id: req.user!.userId } });
    if (!user) {
      throw createError('Pengguna tidak ditemukan', 404);
    }

    const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isValid) {
      throw createError('Password saat ini salah', 400);
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });

    res.json({ success: true, message: 'Password berhasil diubah' });
  } catch (err) {
    next(err);
  }
};

export const deleteAccount = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { password } = req.body;

    if (!password) {
      throw createError('Password wajib diisi untuk menghapus akun', 400);
    }

    const user = await prisma.user.findUnique({ where: { id: req.user!.userId } });
    if (!user) {
      throw createError('Pengguna tidak ditemukan', 404);
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      throw createError('Password salah', 400);
    }

    await prisma.user.delete({ where: { id: user.id } });
    res.clearCookie('refreshToken', { path: '/' });

    res.json({ success: true, message: 'Akun berhasil dihapus' });
  } catch (err) {
    next(err);
  }
};

export const requestOtp = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { type, target } = req.body;

    if (!type || !target) {
      throw createError('Tipe dan target verifikasi wajib diisi', 400);
    }

    if (type === 'email') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(target)) {
        throw createError('Format email tidak valid', 400);
      }
      
      const existingUser = await prisma.user.findFirst({
        where: { email: target, NOT: { id: userId } }
      });
      if (existingUser) {
        throw createError('Email sudah terdaftar pada akun lain', 400);
      }
    } else if (type === 'phone') {
      const phoneRegex = /^[0-9+]{8,15}$/;
      if (!phoneRegex.test(target)) {
        throw createError('Format nomor telepon tidak valid', 400);
      }

      const existingUser = await prisma.user.findFirst({
        where: { phone: target, NOT: { id: userId } }
      });
      if (existingUser) {
        throw createError('Nomor telepon sudah terdaftar pada akun lain', 400);
      }
    } else {
      throw createError('Tipe verifikasi tidak valid (harus email atau phone)', 400);
    }

    const code = generateOtpCode();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await prisma.otpCode.deleteMany({
      where: { userId, type }
    });

    await prisma.otpCode.create({
      data: {
        userId,
        type,
        target,
        code,
        expiresAt
      }
    });

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw createError('Pengguna tidak ditemukan', 404);

    if (type === 'email') {
      await sendOtpEmail(target, user.name, code);
    } else {
      await sendOtpSms(target, code);
    }

    const isRealEmailConfigured = !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
    const isRealSmsConfigured = !!(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_PHONE_NUMBER);
    
    const showSimulation = (type === 'email' && !isRealEmailConfigured) || (type === 'phone' && !isRealSmsConfigured);

    res.json({
      success: true,
      message: `Kode OTP berhasil dikirim ke ${target}`,
      ...((process.env.NODE_ENV === 'development' && showSimulation) && { _simulatedOtp: code })
    });
  } catch (err) {
    next(err);
  }
};

export const verifyOtp = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { type, target, code } = req.body;

    if (!type || !target || !code) {
      throw createError('Tipe, target, dan kode OTP wajib diisi', 400);
    }

    const otpRecord = await prisma.otpCode.findFirst({
      where: {
        userId,
        type,
        target,
        code,
        expiresAt: { gte: new Date() }
      }
    });

    if (!otpRecord) {
      throw createError('Kode OTP tidak valid atau telah kedaluwarsa', 400);
    }

    if (type === 'email') {
      await prisma.user.update({
        where: { id: userId },
        data: {
          email: target,
          isEmailVerified: true
        }
      });
    } else if (type === 'phone') {
      await prisma.user.update({
        where: { id: userId },
        data: {
          phone: target,
          isPhoneVerified: true
        }
      });
    }

    await prisma.otpCode.delete({
      where: { id: otpRecord.id }
    });

    await prisma.otpCode.deleteMany({
      where: {
        userId,
        expiresAt: { lt: new Date() }
      }
    });

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, phone: true, isEmailVerified: true, isPhoneVerified: true, avatar: true, updatedAt: true }
    });

    res.json({
      success: true,
      message: `${type === 'email' ? 'Email' : 'Nomor telepon'} berhasil diverifikasi dan diperbarui`,
      data: { user }
    });
  } catch (err) {
    next(err);
  }
};

export const verifyRegisterOtp = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { email, code } = req.body;

    if (!email || !code) {
      throw createError('Email dan kode OTP wajib diisi', 400);
    }

    const otpRecord = await prisma.otpCode.findFirst({
      where: {
        target: email,
        type: 'email',
        code,
        expiresAt: { gte: new Date() }
      }
    });

    if (!otpRecord) {
      throw createError('Kode OTP salah atau telah kedaluwarsa', 400);
    }

    // Set user as verified
    const user = await prisma.user.update({
      where: { id: otpRecord.userId },
      data: { isEmailVerified: true },
      select: { id: true, name: true, email: true, phone: true, isEmailVerified: true, isPhoneVerified: true, avatar: true, createdAt: true }
    });

    // Clean up OTPs
    await prisma.otpCode.deleteMany({
      where: { userId: user.id, type: 'email' }
    });

    // Create welcome notification
    await prisma.notification.create({
      data: {
        userId: user.id,
        title: 'Selamat datang di MoneyPilot! 🎉',
        message: 'Mulai kelola keuangan Anda dengan lebih cerdas. Tambahkan transaksi pertama Anda sekarang.',
        type: 'welcome',
      },
    });

    // Generate tokens
    const accessToken = generateAccessToken({ userId: user.id, email: user.email });
    const refreshTokenValue = generateRefreshToken({ userId: user.id, email: user.email });

    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        token: refreshTokenValue,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    res.cookie('refreshToken', refreshTokenValue, REFRESH_COOKIE_OPTIONS);

    res.json({
      success: true,
      message: 'Registrasi dan verifikasi berhasil',
      data: {
        user,
        accessToken,
      },
    });
  } catch (err) {
    next(err);
  }
};
