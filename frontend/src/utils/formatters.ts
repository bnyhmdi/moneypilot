// Format currency in IDR
export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

// Format number with thousand separator
export const formatNumber = (num: number): string => {
  return new Intl.NumberFormat('id-ID').format(num);
};

// Format date in Indonesian
export const formatDate = (date: string | Date, format: 'short' | 'long' | 'medium' = 'medium'): string => {
  const d = new Date(date);
  if (format === 'short') {
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
  }
  if (format === 'long') {
    return d.toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  }
  return d.toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: '2-digit' });
};

// Get local date string in YYYY-MM-DD format based on user's timezone
export const getLocalDateString = (dateInput?: string | Date): string => {
  const d = dateInput ? new Date(dateInput) : new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Format relative time
export const formatRelativeTime = (date: string | Date): string => {
  const now = new Date();
  const d = new Date(date);
  const diff = now.getTime() - d.getTime();
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 60) return 'Baru saja';
  if (minutes < 60) return `${minutes} menit lalu`;
  if (hours < 24) return `${hours} jam lalu`;
  if (days < 7) return `${days} hari lalu`;
  return formatDate(date, 'short');
};

// Calculate days until date
export const daysUntil = (date: string | Date): number => {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return Math.ceil((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
};

// Calculate ETA for savings goal
export const calculateETA = (currentAmount: number, targetAmount: number, monthlyContribution: number): string => {
  if (currentAmount >= targetAmount) return 'Sudah tercapai!';
  if (monthlyContribution <= 0) return 'Belum ada kontribusi';
  
  const remaining = targetAmount - currentAmount;
  const months = Math.ceil(remaining / monthlyContribution);
  
  if (months < 12) return `${months} bulan lagi`;
  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;
  if (remainingMonths === 0) return `${years} tahun lagi`;
  return `${years} tahun ${remainingMonths} bulan lagi`;
};

// Get health score label and color
export const getHealthScore = (score: number): { label: string; color: string; bgColor: string } => {
  if (score === 0) return { label: 'Belum Ada Data', color: '#78716C', bgColor: '#F5F5F4' };
  if (score >= 90) return { label: 'Sangat Baik', color: '#10B981', bgColor: '#D1FAE5' };
  if (score >= 60) return { label: 'Baik', color: '#3B82F6', bgColor: '#DBEAFE' };
  if (score >= 30) return { label: 'Perlu Diperhatikan', color: '#F59E0B', bgColor: '#FEF3C7' };
  return { label: 'Tidak Baik', color: '#EF4444', bgColor: '#FEE2E2' };
};

// Get category icon color
export const getCategoryColor = (category: string): string => {
  const colors: Record<string, string> = {
    'Makanan': '#DFBA73',
    'Transportasi': '#D07A50',
    'Belanja': '#C5A059',
    'Kesehatan': '#8D7B68',
    'Pendidikan': '#4E4637',
    'Tagihan': '#78716C',
    'Hiburan': '#B89047',
    'Langganan': '#E6C583',
    'Gaji': '#C5A059',
    'Freelance': '#B89047',
    'Bonus': '#E6C583',
    'Investasi': '#DFBA73',
    'Bisnis': '#D07A50',
  };
  return colors[category] || '#94A3B8';
};

// Billing cycle label
export const getBillingCycleLabel = (cycle: string): string => {
  const labels: Record<string, string> = {
    monthly: 'Bulanan',
    quarterly: 'Triwulan',
    yearly: 'Tahunan',
  };
  return labels[cycle] || cycle;
};

// Asset type label
export const getAssetTypeLabel = (type: string): string => {
  const labels: Record<string, string> = {
    saham: 'Saham',
    reksa_dana: 'Reksa Dana',
    obligasi: 'Obligasi',
    emas: 'Emas',
    crypto: 'Crypto',
    deposito: 'Deposito',
    lainnya: 'Lainnya',
  };
  return labels[type] || type;
};

// Status labels
export const getStatusLabel = (status: string): string => {
  const labels: Record<string, string> = {
    unpaid: 'Belum Lunas',
    partial: 'Sebagian',
    paid: 'Lunas',
    active: 'Aktif',
    cancelled: 'Dibatalkan',
    paused: 'Dijeda',
  };
  return labels[status] || status;
};

export const getStatusVariant = (status: string): 'badge-success' | 'badge-warning' | 'badge-danger' | 'badge-gray' => {
  if (['paid', 'active'].includes(status)) return 'badge-success';
  if (['partial', 'paused'].includes(status)) return 'badge-warning';
  if (['unpaid', 'cancelled'].includes(status)) return 'badge-danger';
  return 'badge-gray';
};

// Calculate monthly equivalent for subscriptions
export const getMonthlyAmount = (amount: number, billingCycle: string): number => {
  if (billingCycle === 'yearly') return amount / 12;
  if (billingCycle === 'quarterly') return amount / 3;
  return amount;
};

// Abbreviate large numbers
export const abbreviateNumber = (num: number): string => {
  if (Math.abs(num) >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(1)}M`;
  if (Math.abs(num) >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}Jt`;
  if (Math.abs(num) >= 1_000) return `${(num / 1_000).toFixed(0)}Rb`;
  return String(num);
};

export const INCOME_CATEGORIES = ['Gaji', 'Freelance', 'Bonus', 'Investasi', 'Bisnis', 'Lainnya'];
export const EXPENSE_CATEGORIES = ['Makanan', 'Transportasi', 'Belanja', 'Kesehatan', 'Pendidikan', 'Tagihan', 'Hiburan', 'Langganan', 'Lainnya'];
export const ASSET_TYPES = ['saham', 'reksa_dana', 'obligasi', 'emas', 'crypto', 'deposito', 'lainnya'];
export const BILLING_CYCLES = ['monthly', 'quarterly', 'yearly'];
