import { prisma } from '../config/prisma';

export const optimizeDatabase = async () => {
  try {
    console.log('🧹 [DB Maintenance] Memulai optimasi database...');

    // 1. Jalankan PRAGMA SQLite untuk performa & hemat ruang
    console.log('⚡ [DB Maintenance] Menyetel PRAGMA SQLite (WAL & Auto-Vacuum)...');
    await prisma.$executeRawUnsafe('PRAGMA journal_mode=WAL;');
    await prisma.$executeRawUnsafe('PRAGMA auto_vacuum=INCREMENTAL;');

    // 2. Pembersihan Token & OTP yang sudah kedaluwarsa (Expired)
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

    console.log(`🗑️ [DB Maintenance] Menghapus ${deletedTokens.count} refresh token kedaluwarsa.`);
    console.log(`🗑️ [DB Maintenance] Menghapus ${deletedOtps.count} kode OTP kedaluwarsa.`);

    // 3. Lakukan VACUUM untuk mengembalikan ruang kosong ke disk sistem file
    console.log('📦 [DB Maintenance] Menjalankan SQLite VACUUM (Pemampatan Ukuran File)...');
    await prisma.$executeRawUnsafe('VACUUM;');

    console.log('✅ [DB Maintenance] Database berhasil dioptimalkan dan ruang kosong dibebaskan!\n');
  } catch (err) {
    console.error('❌ [DB Maintenance] Gagal melakukan optimasi database:', err);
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
