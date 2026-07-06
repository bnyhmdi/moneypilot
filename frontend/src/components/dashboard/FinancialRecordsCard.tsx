import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft, ChevronRight, Eye, EyeOff,
  TrendingUp, TrendingDown, HelpCircle,
  Utensils, Car, ShoppingBag, HeartPulse,
  GraduationCap, FileText, Tv, Briefcase,
  Laptop, Gift
} from 'lucide-react';
import api from '../../api/axios';
import { formatCurrency } from '../../utils/formatters';

// Map kategori ke ikon Lucide
const CATEGORY_ICONS: Record<string, any> = {
  // Pengeluaran
  'Makanan': Utensils,
  'Transportasi': Car,
  'Belanja': ShoppingBag,
  'Kesehatan': HeartPulse,
  'Pendidikan': GraduationCap,
  'Tagihan': FileText,
  'Hiburan': Tv,
  'Lainnya': HelpCircle,
  // Pemasukan
  'Gaji': Briefcase,
  'Freelance': Laptop,
  'Bonus': Gift,
  'Investasi': TrendingUp,
};

// Map warna kategori khusus untuk Catatan Finansial agar bervariasi dan kaya warna (menjawab request user)
const CATEGORY_COLORS: Record<string, string> = {
  // Pengeluaran
  'Makanan': '#EF4444',       // Merah
  'Transportasi': '#3B82F6',  // Biru
  'Belanja': '#EC4899',       // Pink
  'Kesehatan': '#10B981',     // Hijau
  'Pendidikan': '#8B5CF6',    // Violet / Ungu
  'Tagihan': '#F59E0B',       // Amber / Kuning
  'Hiburan': '#D946EF',       // Fuchsia
  'Lainnya': '#6B7280',       // Gray
  // Pemasukan
  'Gaji': '#16A34A',          // Hijau Tua
  'Freelance': '#06B6D4',     // Cyan
  'Bonus': '#F97316',         // Oranye
  'Investasi': '#4F46E5',     // Indigo
  'Bisnis': '#8B5CF6',        // Ungu
};

const getLocalCategoryColor = (category: string) => CATEGORY_COLORS[category] || '#94A3B8';

export const FinancialRecordsCard = () => {
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [currentSlide, setCurrentSlide] = useState(0); // 0: Cashflow, 1: Pemasukan, 2: Pengeluaran
  const [hideAmount, setHideAmount] = useState(false);
  const [clickedCategory, setClickedCategory] = useState<{ name: string; amount: number } | null>(null);

  // Format tanggal untuk query API
  const startDate = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-01`;
  const endDate = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${new Date(selectedYear, selectedMonth, 0).getDate()}`;

  // Fetch dari model Transaction dan model Expense sekaligus, gabungkan datanya (menjawab request user)
  const { data: combinedData, isLoading } = useQuery({
    queryKey: ['financial-records-combined', { startDate, endDate }],
    queryFn: async () => {
      const [txRes, expRes] = await Promise.all([
        api.get(`/transactions?limit=1000&startDate=${startDate}&endDate=${endDate}`),
        api.get(`/expenses?limit=1000&startDate=${startDate}&endDate=${endDate}`)
      ]);

      const txs = (txRes.data.data.transactions || []).map((t: any) => ({
        id: t.id,
        type: t.type as 'income' | 'expense',
        category: t.category,
        amount: Number(t.amount),
        date: t.transactionDate
      }));

      const exps = (expRes.data.data.expenses || []).map((e: any) => ({
        id: e.id,
        type: 'expense' as const,
        category: e.category,
        amount: Number(e.amount),
        date: e.expenseDate
      }));

      return [...txs, ...exps];
    },
  });

  const transactions = combinedData || [];

  // Kalkulasi data keuangan
  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    const expenseCategoriesMap = new Map<string, number>();
    const incomeCategoriesMap = new Map<string, number>();

    transactions.forEach(tx => {
      const amt = Number(tx.amount);
      if (tx.type === 'income') {
        income += amt;
        incomeCategoriesMap.set(tx.category, (incomeCategoriesMap.get(tx.category) || 0) + amt);
      } else {
        expense += amt;
        expenseCategoriesMap.set(tx.category, (expenseCategoriesMap.get(tx.category) || 0) + amt);
      }
    });

    const cashflow = income - expense;

    const expenseCategories = Array.from(expenseCategoriesMap.entries()).map(([name, val]) => ({
      name,
      amount: val,
    })).sort((a, b) => b.amount - a.amount);

    const incomeCategories = Array.from(incomeCategoriesMap.entries()).map(([name, val]) => ({
      name,
      amount: val,
    })).sort((a, b) => b.amount - a.amount);

    return {
      income,
      expense,
      cashflow,
      expenseCategories,
      incomeCategories,
    };
  }, [transactions]);

  // Fungsi navigasi slide
  const nextSlide = () => {
    setClickedCategory(null);
    setCurrentSlide((prev) => (prev + 1) % 3);
  };
  const prevSlide = () => {
    setClickedCategory(null);
    setCurrentSlide((prev) => (prev - 1 + 3) % 3);
  };

  // Posisi absolute untuk icon-icon di sekeliling lingkaran (w-40 h-40 = 160px, pusat cx=80, cy=80)
  const getIconCoordinates = (index: number, total: number, radius = 62) => {
    const angle = (index / total) * 2 * Math.PI - Math.PI / 2;
    const x = 80 + radius * Math.cos(angle);
    const y = 80 + radius * Math.sin(angle);
    return { left: `${x}px`, top: `${y}px` };
  };

  // Render lingkaran progress SVG segmen warna-warni untuk pengeluaran (radius 52, keliling 326.7)
  const renderSegmentedCircle = () => {
    const categories = totals.expenseCategories;
    if (categories.length === 0) {
      return <circle cx="60" cy="60" r="52" fill="none" stroke="#F1F5F9" strokeWidth="8" />;
    }

    let accumulatedPercent = 0;
    return categories.map((cat) => {
      const percentage = (cat.amount / totals.expense) * 100;
      const strokeDash = `${(percentage / 100) * 326.7} 326.7`;
      const strokeOffset = -((accumulatedPercent / 100) * 326.7);
      accumulatedPercent += percentage;

      return (
        <circle
          key={cat.name}
          cx="60"
          cy="60"
          r="52"
          fill="none"
          stroke={getLocalCategoryColor(cat.name)}
          strokeWidth="8"
          strokeDasharray={strokeDash}
          strokeDashoffset={strokeOffset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dasharray 1s ease, stroke-dashoffset 1s ease' }}
        />
      );
    });
  };

  // Render lingkaran progress SVG segmen warna-warni untuk pemasukan
  const renderSegmentedCircleIncome = () => {
    const categories = totals.incomeCategories;
    if (categories.length === 0) {
      return <circle cx="60" cy="60" r="52" fill="none" stroke="#F1F5F9" strokeWidth="8" />;
    }

    let accumulatedPercent = 0;
    return categories.map((cat) => {
      const percentage = (cat.amount / totals.income) * 100;
      const strokeDash = `${(percentage / 100) * 326.7} 326.7`;
      const strokeOffset = -((accumulatedPercent / 100) * 326.7);
      accumulatedPercent += percentage;

      return (
        <circle
          key={cat.name}
          cx="60"
          cy="60"
          r="52"
          fill="none"
          stroke={getLocalCategoryColor(cat.name)}
          strokeWidth="8"
          strokeDasharray={strokeDash}
          strokeDashoffset={strokeOffset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dasharray 1s ease, stroke-dashoffset 1s ease' }}
        />
      );
    });
  };

  const slideContent = useMemo(() => {
    switch (currentSlide) {
      case 0: // 1. CASHFLOW (Urutan Utama)
      default:
        const totalSum = totals.income + totals.expense;
        const expensePercent = totalSum > 0 ? (totals.expense / totalSum) * 100 : 0;
        const incomePercent = totalSum > 0 ? 100 - expensePercent : 0;

        return {
          title: 'Total Cashflow',
          amount: totals.cashflow,
          color: totals.cashflow >= 0 ? '#16A34A' : '#EF4444', // Pemasukan hijau, pengeluaran merah
          circleContent: (
            <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
              <circle cx="60" cy="60" r="52" fill="none" stroke="#F1F5F9" strokeWidth="8" />
              {totalSum > 0 && (
                <>
                  {/* Hijau untuk Pemasukan */}
                  <circle
                    cx="60" cy="60" r="52" fill="none"
                    stroke="#16A34A"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={`${(incomePercent / 100) * 326.7} 326.7`}
                    style={{ transition: 'stroke-dasharray 1s ease' }}
                  />
                  {/* Merah untuk Pengeluaran */}
                  <circle
                    cx="60" cy="60" r="52" fill="none"
                    stroke="#EF4444"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={`${(expensePercent / 100) * 326.7} 326.7`}
                    strokeDashoffset={-((incomePercent / 100) * 326.7)}
                    style={{ transition: 'stroke-dasharray 1s ease' }}
                  />
                </>
              )}
            </svg>
          ),
          icons: [
            // Ikon Panah Masuk (Hijau - Kanan)
            <div key="income-arrow" className="absolute z-10" style={{ left: '142px', top: '80px', transform: 'translate(-50%, -50%)' }}>
              <AnimatePresence>
                {clickedCategory?.name === 'Pemasukan' && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.85, y: 5 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.85, y: 5 }}
                    className="absolute -top-12 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[10px] py-1 px-2.5 rounded-lg shadow-md border border-slate-700 pointer-events-none whitespace-nowrap flex flex-col items-center justify-center font-semibold tracking-wide"
                  >
                    <span className="text-[8px] text-gray-400 uppercase tracking-widest">Pemasukan</span>
                    <span className="text-white mt-0.5">{hideAmount ? 'Rp ••••••' : formatCurrency(totals.income)}</span>
                    <div className="w-1.5 h-1.5 bg-slate-900 rotate-45 absolute -bottom-0.75 left-1/2 -translate-x-1/2 border-r border-b border-slate-700" />
                  </motion.div>
                )}
              </AnimatePresence>
              <button
                type="button"
                onClick={() => setClickedCategory(clickedCategory?.name === 'Pemasukan' ? null : { name: 'Pemasukan', amount: totals.income })}
                className={`w-7 h-7 rounded-full flex items-center justify-center border shadow bg-white border-stone-200 text-emerald-600 transition-all duration-200 hover:scale-110 active:scale-95 ${
                  clickedCategory?.name === 'Pemasukan' ? 'bg-emerald-50 border-emerald-400 scale-105' : ''
                }`}
                title="Pemasukan"
              >
                <TrendingUp size={12} />
              </button>
            </div>,
            // Ikon Panah Keluar (Merah - Kiri)
            <div key="expense-arrow" className="absolute z-10" style={{ left: '18px', top: '80px', transform: 'translate(-50%, -50%)' }}>
              <AnimatePresence>
                {clickedCategory?.name === 'Pengeluaran' && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.85, y: 5 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.85, y: 5 }}
                    className="absolute -top-12 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[10px] py-1 px-2.5 rounded-lg shadow-md border border-slate-700 pointer-events-none whitespace-nowrap flex flex-col items-center justify-center font-semibold tracking-wide"
                  >
                    <span className="text-[8px] text-gray-400 uppercase tracking-widest">Pengeluaran</span>
                    <span className="text-white mt-0.5">{hideAmount ? 'Rp ••••••' : formatCurrency(totals.expense)}</span>
                    <div className="w-1.5 h-1.5 bg-slate-900 rotate-45 absolute -bottom-0.75 left-1/2 -translate-x-1/2 border-r border-b border-slate-700" />
                  </motion.div>
                )}
              </AnimatePresence>
              <button
                type="button"
                onClick={() => setClickedCategory(clickedCategory?.name === 'Pengeluaran' ? null : { name: 'Pengeluaran', amount: totals.expense })}
                className={`w-7 h-7 rounded-full flex items-center justify-center border shadow bg-white border-stone-200 text-red-500 transition-all duration-200 hover:scale-110 active:scale-95 ${
                  clickedCategory?.name === 'Pengeluaran' ? 'bg-red-50 border-red-400 scale-105' : ''
                }`}
                title="Pengeluaran"
              >
                <TrendingDown size={12} />
              </button>
            </div>
          ],
        };

      case 1: // 2. PEMASUKAN (Slide Kedua)
        return {
          title: 'Total Pemasukan',
          amount: totals.income,
          color: '#16A34A', // Pemasukan hijau
          circleContent: (
            <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
              <circle cx="60" cy="60" r="52" fill="none" stroke="#F1F5F9" strokeWidth="8" />
              {renderSegmentedCircleIncome()}
            </svg>
          ),
          icons: totals.incomeCategories.map((cat, idx) => {
            const IconComponent = CATEGORY_ICONS[cat.name] || HelpCircle;
            const coords = getIconCoordinates(idx, totals.incomeCategories.length, 62);
            const isSelected = clickedCategory?.name === cat.name;

            return (
              <div key={cat.name} className="absolute z-10" style={{ ...coords, transform: 'translate(-50%, -50%)' }}>
                <AnimatePresence>
                  {isSelected && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.85, y: 5 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.85, y: 5 }}
                      className="absolute -top-12 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[10px] py-1 px-2.5 rounded-lg shadow-md border border-slate-700 pointer-events-none whitespace-nowrap flex flex-col items-center justify-center font-semibold tracking-wide"
                      style={{ fontFamily: "'Inter', sans-serif" }}
                    >
                      <span className="text-[8px] text-gray-400 uppercase tracking-widest">{cat.name}</span>
                      <span className="text-white mt-0.5">{hideAmount ? 'Rp ••••••' : formatCurrency(cat.amount)}</span>
                      <div className="w-1.5 h-1.5 bg-slate-900 rotate-45 absolute -bottom-0.75 left-1/2 -translate-x-1/2 border-r border-b border-slate-700" />
                    </motion.div>
                  )}
                </AnimatePresence>

                <button
                  type="button"
                  onClick={() => setClickedCategory(isSelected ? null : cat)}
                  className={`w-7 h-7 rounded-full flex items-center justify-center border shadow-sm transition-all duration-200 hover:scale-110 active:scale-95 ${
                    isSelected 
                      ? 'bg-emerald-100 border-emerald-400 text-emerald-600 scale-105' 
                      : 'bg-white border-stone-200 text-stone-500'
                  }`}
                  style={{ borderColor: isSelected ? undefined : getLocalCategoryColor(cat.name) }}
                  title={cat.name}
                >
                  <IconComponent size={12} style={{ color: isSelected ? undefined : getLocalCategoryColor(cat.name) }} />
                </button>
              </div>
            );
          }),
        };

      case 2: // 3. PENGELUARAN (Slide Ketiga)
        return {
          title: 'Total Pengeluaran',
          amount: totals.expense,
          color: '#EF4444', // Pengeluaran merah
          circleContent: (
            <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
              <circle cx="60" cy="60" r="52" fill="none" stroke="#F1F5F9" strokeWidth="8" />
              {renderSegmentedCircle()}
            </svg>
          ),
          icons: totals.expenseCategories.map((cat, idx) => {
            const IconComponent = CATEGORY_ICONS[cat.name] || HelpCircle;
            const coords = getIconCoordinates(idx, totals.expenseCategories.length, 62);
            const isSelected = clickedCategory?.name === cat.name;

            return (
              <div key={cat.name} className="absolute z-10" style={{ ...coords, transform: 'translate(-50%, -50%)' }}>
                <AnimatePresence>
                  {isSelected && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.85, y: 5 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.85, y: 5 }}
                      className="absolute -top-12 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[10px] py-1 px-2.5 rounded-lg shadow-md border border-slate-700 pointer-events-none whitespace-nowrap flex flex-col items-center justify-center font-semibold tracking-wide"
                      style={{ fontFamily: "'Inter', sans-serif" }}
                    >
                      <span className="text-[8px] text-gray-400 uppercase tracking-widest">{cat.name}</span>
                      <span className="text-white mt-0.5">{hideAmount ? 'Rp ••••••' : formatCurrency(cat.amount)}</span>
                      <div className="w-1.5 h-1.5 bg-slate-900 rotate-45 absolute -bottom-0.75 left-1/2 -translate-x-1/2 border-r border-b border-slate-700" />
                    </motion.div>
                  )}
                </AnimatePresence>

                <button
                  type="button"
                  onClick={() => setClickedCategory(isSelected ? null : cat)}
                  className={`w-7 h-7 rounded-full flex items-center justify-center border shadow-sm transition-all duration-200 hover:scale-110 active:scale-95 ${
                    isSelected 
                      ? 'bg-rose-100 border-rose-400 text-rose-600 scale-105' 
                      : 'bg-white border-stone-200 text-stone-500'
                  }`}
                  style={{ borderColor: isSelected ? undefined : getLocalCategoryColor(cat.name) }}
                  title={cat.name}
                >
                  <IconComponent size={12} style={{ color: isSelected ? undefined : getLocalCategoryColor(cat.name) }} />
                </button>
              </div>
            );
          }),
        };
    }
  }, [currentSlide, totals, clickedCategory, hideAmount]);

  return (
    <div className="card p-5 flex flex-col justify-between h-full min-h-[400px] overflow-visible">
      {/* Card Header */}
      <div className="flex items-center justify-between border-b border-stone-100 pb-3 mb-4">
        <h3 className="font-bold text-gray-900 text-base">Catatan Finansial</h3>
        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Cashflow</span>
      </div>

      {isLoading ? (
        <div className="skeleton h-64 w-full rounded-xl" />
      ) : (
        <div className="flex flex-col flex-1 w-full overflow-visible">
          {/* Kalender Bulan Native (Bebas Tumpang Tindih Ikon) */}
          <div className="w-full mb-5 relative">
            <input
              type="month"
              value={`${selectedYear}-${String(selectedMonth).padStart(2, '0')}`}
              onChange={(e) => {
                if (e.target.value) {
                  const [y, m] = e.target.value.split('-');
                  setSelectedMonth(Number(m));
                  setSelectedYear(Number(y));
                  setClickedCategory(null);
                }
              }}
              style={{ maxWidth: '100%', boxSizing: 'border-box', minWidth: '0' }}
              className="input w-full text-xs py-2 px-3 border border-stone-200 rounded-xl bg-white text-gray-800 font-semibold focus:ring-amber-500 focus:border-amber-500 cursor-pointer"
              onClick={(e) => (e.target as HTMLInputElement).showPicker?.()}
              title="Pilih Bulan & Tahun"
            />
          </div>

          {/* Lingkaran Progress Menengah (w-40 h-40) dengan Ikon Timbul */}
          <div className="flex justify-center w-full mb-6 mt-4">
            <div className="relative w-40 h-40 overflow-visible">
              {/* Ikon-ikon Timbul */}
              {slideContent.icons}

              {/* Lingkaran SVG */}
              <div className="w-full h-full p-0.5">
                {slideContent.circleContent}
              </div>

              {/* Area Teks Tengah Lingkaran (Selalu Pemasukan/Pengeluaran Total) */}
              <div className="absolute inset-0 flex flex-col items-center justify-center p-2 text-center">
                <span className="text-[9px] font-extrabold text-stone-400 uppercase tracking-wider mb-0.5">
                  {slideContent.title}
                </span>
                
                <span 
                  className="text-[13px] font-extrabold mb-2 truncate max-w-[110px]"
                  style={{ color: slideContent.color }}
                >
                  {hideAmount ? 'Rp ••••••' : formatCurrency(slideContent.amount)}
                </span>

                {/* Tombol Hide/Show Saldo */}
                <button
                  type="button"
                  onClick={() => setHideAmount(!hideAmount)}
                  className="w-6 h-6 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-500 hover:bg-stone-200 transition-colors shadow-sm"
                  title={hideAmount ? 'Lihat Saldo' : 'Sembunyikan Saldo'}
                >
                  {hideAmount ? <Eye size={10} /> : <EyeOff size={10} />}
                </button>
              </div>
            </div>
          </div>

          {/* Navigasi Slide & Dots */}
          <div className="flex items-center justify-between w-full mt-auto pt-2 px-2">
            <button
              type="button"
              onClick={prevSlide}
              className="w-7 h-7 rounded-full bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center hover:bg-blue-100 transition-colors shadow-sm"
            >
              <ChevronLeft size={14} />
            </button>

            {/* Dots */}
            <div className="flex gap-2">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    currentSlide === idx ? 'w-4 bg-slate-800' : 'w-1.5 bg-stone-200'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={nextSlide}
              className="w-7 h-7 rounded-full bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center hover:bg-blue-100 transition-colors shadow-sm"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
