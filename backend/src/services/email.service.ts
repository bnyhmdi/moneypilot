import nodemailer from 'nodemailer';

const createTransporter = () => {
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return null;
};

export const sendPasswordResetEmail = async (
  email: string,
  name: string,
  token: string
): Promise<void> => {
  const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password?token=${token}`;

  const transporter = createTransporter();

  if (!transporter) {
    // Fallback: log to console in development
    console.log('\n📧 Password Reset Email (Console Fallback):');
    console.log(`To: ${email}`);
    console.log(`Reset URL: ${resetUrl}`);
    console.log('Configure SMTP in .env to send real emails\n');
    return;
  }

  await transporter.sendMail({
    from: process.env.SMTP_FROM || 'noreply@moneypilot.app',
    to: email,
    subject: 'Reset Password MoneyPilot',
    html: `
      <div style="font-family: Inter, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px;">
        <h1 style="color: #0F172A; font-size: 24px; margin-bottom: 8px;">Reset Password</h1>
        <p style="color: #64748B; margin-bottom: 24px;">Halo ${name},</p>
        <p style="color: #64748B; margin-bottom: 24px;">
          Kami menerima permintaan untuk mereset password akun MoneyPilot Anda.
          Klik tombol di bawah untuk membuat password baru.
        </p>
        <a href="${resetUrl}" 
           style="display: inline-block; background: #2563EB; color: white; padding: 12px 24px; 
                  border-radius: 8px; text-decoration: none; font-weight: 600; margin-bottom: 24px;">
          Reset Password
        </a>
        <p style="color: #64748B; font-size: 14px;">
          Link ini akan kedaluwarsa dalam 1 jam. Jika Anda tidak meminta reset password,
          abaikan email ini.
        </p>
        <hr style="border: none; border-top: 1px solid #E2E8F0; margin: 24px 0;" />
        <p style="color: #94A3B8; font-size: 12px;">MoneyPilot — Platform Manajemen Keuangan Pribadi</p>
      </div>
    `,
  });
};

export const sendOtpEmail = async (
  email: string,
  name: string,
  code: string
): Promise<void> => {
  const transporter = createTransporter();

  if (!transporter) {
    // Fallback: log to console in development
    console.log('\n📧 [EMAIL SIMULATION] MoneyPilot OTP:');
    console.log(`Tujuan: ${email}`);
    console.log(`User: ${name}`);
    console.log(`Kode OTP: ${code}`);
    console.log('---------------------------------------------------\n');
    return;
  }

  await transporter.sendMail({
    from: process.env.SMTP_FROM || 'noreply@moneypilot.app',
    to: email,
    subject: 'Kode OTP Verifikasi Email MoneyPilot',
    html: `
      <div style="font-family: Inter, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px;">
        <h1 style="color: #0F172A; font-size: 24px; margin-bottom: 8px;">Verifikasi Email</h1>
        <p style="color: #64748B; margin-bottom: 24px;">Halo ${name},</p>
        <p style="color: #64748B; margin-bottom: 24px;">
          Gunakan kode OTP di bawah ini untuk memverifikasi alamat email Anda di MoneyPilot:
        </p>
        <div style="background: #F8FAFC; border: 1px solid #E2E8F0; padding: 16px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #C5A059; border-radius: 12px; margin-bottom: 24px;">
          ${code}
        </div>
        <p style="color: #64748B; font-size: 14px;">
          Kode ini berlaku selama 10 menit. Jangan membagikan kode ini kepada siapapun demi keamanan akun Anda.
        </p>
        <hr style="border: none; border-top: 1px solid #E2E8F0; margin: 24px 0;" />
        <p style="color: #94A3B8; font-size: 12px;">MoneyPilot — Platform Manajemen Keuangan Pribadi</p>
      </div>
    `,
  });
};
