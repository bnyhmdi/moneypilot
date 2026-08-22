import { prisma } from '../config/prisma';

export const optimizeDatabase = async () => {
  try {
    console.log('🧹 [DB Maintenance] Memulai pembersihan token & OTP kedaluwarsa...');

    const now = new Date();
    
    const deletedTokens = await prisma.refreshToken.deleteMany({
      where: {
        expiresAt: { lt: now },
      },
    });

    const deletedOtps = await prisma.otpCode.deleteMany({
      where: {
        expiresAt: { lt: now },
      },
    });

    if (deletedTokens.count > 0 || deletedOtps.count > 0) {
      console.log(`🗑️ [DB Maintenance] Dihapus: ${deletedTokens.count} refresh token & ${deletedOtps.count} kode OTP kedaluwarsa.`);
    }
  } catch (err) {
    console.error('❌ [DB Maintenance] Gagal melakukan pembersihan berkala:', err);
  }
};

// Jalankan otomatis setiap 24 jam sekali
export const startDatabaseMaintenanceSchedule = () => {
  // Jalankan 1x saat startup
  optimizeDatabase();

  const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;
  setInterval(() => {
    optimizeDatabase();
  }, TWENTY_FOUR_HOURS);
};
