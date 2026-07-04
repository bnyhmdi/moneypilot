import { prisma } from './config/prisma';
import bcrypt from 'bcryptjs';

async function main() {
  const email = 'moneypilotadmin@gmail.com';
  const name = 'Admin MoneyPilot';
  const password = 'adminmoney123';

  console.log(`Checking if admin user exists: ${email}...`);
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log('Admin user already exists.');
    return;
  }

  console.log('Admin user not found. Creating admin user...');
  const passwordHash = await bcrypt.hash(password, 12);
  const admin = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
    },
  });

  // Create welcome notification for admin
  await prisma.notification.create({
    data: {
      userId: admin.id,
      title: 'Selamat datang di panel admin MoneyPilot! 🚀',
      message: 'Akun admin khusus telah berhasil dibuat. Anda dapat mulai mengelola keuangan Anda sekarang.',
      type: 'welcome',
    },
  });

  console.log('Admin user created successfully.');
}

main()
  .catch((e) => {
    console.error('Failed to seed admin user:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
