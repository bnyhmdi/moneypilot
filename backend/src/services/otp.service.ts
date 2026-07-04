export const generateOtpCode = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

export const sendOtpSms = async (
  phone: string,
  code: string
): Promise<void> => {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromNumber = process.env.TWILIO_PHONE_NUMBER;

  if (!accountSid || !authToken || !fromNumber) {
    // Fallback: log to console in development
    console.log('\n📱 [SMS SIMULATION - Configure Twilio in .env for real SMS]:');
    console.log(`Tujuan: ${phone}`);
    console.log(`Pesan: [MoneyPilot] Kode OTP Anda adalah ${code}. Rahasiakan kode ini dan berlaku selama 10 menit.`);
    console.log('---------------------------------------------------\n');
    return;
  }

  try {
    const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;
    const credentials = `${accountSid}:${authToken}`;
    const authHeader = `Basic ${Buffer.from(credentials).toString('base64')}`;

    const bodyParams = new URLSearchParams();
    bodyParams.append('To', phone);
    bodyParams.append('From', fromNumber);
    bodyParams.append('Body', `[MoneyPilot] Kode OTP Anda adalah ${code}. Rahasiakan kode ini dan berlaku selama 10 menit.`);

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': authHeader,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: bodyParams.toString(),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Twilio API error: ${response.status} - ${errText}`);
    }

    console.log(`📱 [REAL SMS] OTP sent successfully to ${phone} via Twilio.`);
  } catch (error) {
    console.error('❌ Gagal mengirim SMS via Twilio:', error);
    throw new Error('Gagal mengirim verifikasi SMS. Hubungi administrator.');
  }
};
