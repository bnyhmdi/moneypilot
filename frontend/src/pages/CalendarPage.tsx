import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, ArrowLeftRight, CreditCard, Repeat, DollarSign } from 'lucide-react';
import api from '../api/axios';
import { formatCurrency, formatDate } from '../utils/formatters';
import type { Transaction, Debt, Receivable, Subscription } from '../types';

interface CalendarEvent {
  id: string;
  type: 'transaction-income' | 'transaction-expense' | 'debt-due' | 'receivable-due' | 'subscription-renewal';
  title: string;
  amount: number;
  date: Date;
  details?: string;
}

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Queries
  const { data: txData, isLoading: txLoading } = useQuery({
    queryKey: ['calendar-transactions', { year, month }],
    queryFn: async () => {
      // Get transactions in current month
      const start = new Date(year, month, 1).toISOString();
      const end = new Date(year, month + 1, 0, 23, 59, 59).toISOString();
      const res = await api.get(`/transactions?startDate=${start}&endDate=${end}&limit=100`);
      return res.data.data.transactions as Transaction[];
    },
  });

  const { data: debtData, isLoading: debtLoading } = useQuery({
    queryKey: ['calendar-debts'],
    queryFn: async () => {
      const res = await api.get('/debts');
      return res.data.data.debts as Debt[];
    },
  });

  const { data: recData, isLoading: recLoading } = useQuery({
    queryKey: ['calendar-receivables'],
    queryFn: async () => {
      const res = await api.get('/receivables');
      return res.data.data.receivables as Receivable[];
    },
  });

  const { data: subData, isLoading: subLoading } = useQuery({
    queryKey: ['calendar-subscriptions'],
    queryFn: async () => {
      const res = await api.get('/subscriptions');
      return res.data.data.subscriptions as Subscription[];
    },
  });

  // Calendar logic
  const getDaysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
  const getFirstDayOfMonth = (y: number, m: number) => {
    // 0 is Sunday, 1 is Monday ... 6 is Saturday. We want 0 to be Monday, so we do:
    const day = new Date(y, m, 1).getDay();
    return day === 0 ? 6 : day - 1; // Align to Monday as start of week
  };

  const daysInMonth = getDaysInMonth(year, month);
  const firstDayIndex = getFirstDayOfMonth(year, month);

  // Generate calendar days grid
  const calendarCells: Array<{ day: number | null; dateString: string | null }> = [];
  
  // Empty cells before first day of month
  for (let i = 0; i < firstDayIndex; i++) {
    calendarCells.push({ day: null, dateString: null });
  }

  // Days of month
  for (let d = 1; d <= daysInMonth; d++) {
    const formattedDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    calendarCells.push({ day: d, dateString: formattedDate });
  }

  // Group events by date
  const events: CalendarEvent[] = [];

  // Transactions events
  if (txData) {
    txData.forEach(tx => {
      events.push({
        id: `tx-${tx.id}`,
        type: tx.type === 'income' ? 'transaction-income' : 'transaction-expense',
        title: `${tx.type === 'income' ? 'Masuk' : 'Keluar'} - ${tx.category}`,
        amount: Number(tx.amount),
        date: new Date(tx.transactionDate),
      });
    });
  }

  // Debt events
  if (debtData) {
    debtData.filter(d => d.dueDate && d.status !== 'paid').forEach(d => {
      events.push({
        id: `debt-${d.id}`,
        type: 'debt-due',
        title: `Bayar Hutang: ${d.title}`,
        amount: Number(d.amount) - Number(d.paidAmount),
        date: new Date(d.dueDate!),
      });
    });
  }

  // Receivable events
  if (recData) {
    recData.filter(r => r.dueDate && r.status !== 'paid').forEach(r => {
      events.push({
        id: `rec-${r.id}`,
        type: 'receivable-due',
        title: `Tagihan Piutang: ${r.borrowerName}`,
        amount: Number(r.amount) - Number(r.paidAmount),
        date: new Date(r.dueDate!),
      });
    });
  }

  // Subscriptions events
  if (subData) {
    subData.filter(s => s.status === 'active').forEach(s => {
      // Find occurrences in the current calendar month
      const sRenewal = new Date(s.renewalDate);
      // Simplify by checking if renewal date falls in current month (or matches day of month)
      if (sRenewal.getMonth() === month && sRenewal.getFullYear() === year) {
        events.push({
          id: `sub-${s.id}`,
          type: 'subscription-renewal',
          title: `Langganan: ${s.serviceName}`,
          amount: Number(s.amount),
          date: sRenewal,
        });
      } else {
        // If it's a monthly subscription, project it onto this month
        if (s.billingCycle === 'monthly') {
          const projectedDate = new Date(year, month, sRenewal.getDate());
          events.push({
            id: `sub-proj-${s.id}`,
            type: 'subscription-renewal',
            title: `Langganan: ${s.serviceName}`,
            amount: Number(s.amount),
            date: projectedDate,
          });
        }
      }
    });
  }

  // Helper to get events for a date string (YYYY-MM-DD)
  const getEventsForDate = (dateString: string) => {
    return events.filter(e => {
      const eDate = e.date.toISOString().split('T')[0];
      return eDate === dateString;
    });
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const [selectedCell, setSelectedCell] = useState<{ date: string; events: CalendarEvent[] } | null>(null);

  const isLoading = txLoading || debtLoading || recLoading || subLoading;

  return (
    <div className="page-container space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Kalender Keuangan</h2>
          <p className="text-sm text-gray-400">Jadwal pemasukan, pengeluaran, jatuh tempo hutang, dan perpanjangan langganan</p>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={prevMonth} className="btn btn-secondary btn-icon btn-sm">
            <ChevronLeft size={16} />
          </button>
          <span className="text-base font-bold text-gray-800 min-w-32 text-center">
            {currentDate.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}
          </span>
          <button onClick={nextMonth} className="btn btn-secondary btn-icon btn-sm">
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-xs font-semibold text-gray-500 bg-white p-3 rounded-xl border border-gray-150">
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded bg-emerald-500" /> Pemasukan
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded bg-red-500" /> Pengeluaran
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded bg-amber-500" /> Hutang Jatuh Tempo
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded bg-blue-500" /> Piutang Jatuh Tempo
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded bg-purple-500" /> Langganan Baru
        </div>
      </div>

      {/* Calendar Grid */}
      {isLoading ? (
        <div className="card p-8 h-96 flex items-center justify-center">
          <div className="spinner" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Main Grid */}
          <div className="lg:col-span-3 card p-4">
            <div className="grid grid-cols-7 gap-1 text-center font-bold text-xs text-gray-400 mb-2 py-1">
              <span>SEN</span>
              <span>SEL</span>
              <span>RAB</span>
              <span>KAM</span>
              <span>JUM</span>
              <span>SAB</span>
              <span>MIN</span>
            </div>

            <div className="grid grid-cols-7 gap-1 bg-gray-50 p-1 rounded-xl">
              {calendarCells.map((cell, idx) => {
                const isToday = cell.dateString === new Date().toISOString().split('T')[0];
                const cellEvents = cell.dateString ? getEventsForDate(cell.dateString) : [];
                
                return (
                  <div
                    key={idx}
                    onClick={() => {
                      if (cell.dateString && cellEvents.length > 0) {
                        setSelectedCell({ date: cell.dateString, events: cellEvents });
                      }
                    }}
                    className={`min-h-20 p-1.5 rounded-lg bg-white border border-gray-100 flex flex-col justify-between transition-all ${
                      cell.day
                        ? 'cursor-pointer hover:bg-blue-50/20 hover:border-blue-200'
                        : 'opacity-0 pointer-events-none'
                    } ${isToday ? 'bg-blue-50/50 border-blue-400 shadow-sm' : ''} ${
                      selectedCell?.date === cell.dateString ? 'bg-blue-50 border-blue-400' : ''
                    }`}
                  >
                    <span className={`text-xs font-bold ${isToday ? 'text-blue-600' : 'text-gray-600'}`}>
                      {cell.day}
                    </span>

                    {/* Event indicators */}
                    <div className="flex flex-col gap-0.5 mt-1 overflow-hidden max-h-12">
                      {cellEvents.slice(0, 3).map(e => {
                        let dotColor = 'bg-gray-400';
                        if (e.type === 'transaction-income') dotColor = 'bg-emerald-500';
                        else if (e.type === 'transaction-expense') dotColor = 'bg-red-500';
                        else if (e.type === 'debt-due') dotColor = 'bg-amber-500';
                        else if (e.type === 'receivable-due') dotColor = 'bg-blue-500';
                        else if (e.type === 'subscription-renewal') dotColor = 'bg-purple-500';

                        return (
                          <div
                            key={e.id}
                            className={`h-1 w-full rounded-full ${dotColor}`}
                            title={`${e.title}: ${formatCurrency(e.amount)}`}
                          />
                        );
                      })}
                      {cellEvents.length > 3 && (
                        <div className="text-[9px] text-gray-400 text-center font-bold">
                          +{cellEvents.length - 3} lainnya
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Details Sidebar */}
          <div className="card p-5 flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-gray-900 text-base mb-4 flex items-center gap-1.5">
                <CalendarIcon size={16} className="text-blue-600" />
                Rincian Tanggal
              </h3>

              {selectedCell ? (
                <div className="space-y-4">
                  <p className="text-xs font-bold text-gray-400 uppercase">
                    {formatDate(selectedCell.date, 'long')}
                  </p>
                  
                  <div className="space-y-2 overflow-y-auto max-h-[300px] pr-1">
                    {selectedCell.events.map(e => {
                      let iconBg = 'bg-gray-100 text-gray-600';
                      let amountColor = 'text-gray-900';
                      let typeLabel = '';
                      
                      if (e.type === 'transaction-income') {
                        iconBg = 'bg-emerald-50 text-emerald-600';
                        amountColor = 'text-emerald-600';
                        typeLabel = 'Pemasukan';
                      } else if (e.type === 'transaction-expense') {
                        iconBg = 'bg-red-50 text-red-600';
                        amountColor = 'text-red-500';
                        typeLabel = 'Pengeluaran';
                      } else if (e.type === 'debt-due') {
                        iconBg = 'bg-amber-50 text-amber-600';
                        amountColor = 'text-amber-600';
                        typeLabel = 'Hutang';
                      } else if (e.type === 'receivable-due') {
                        iconBg = 'bg-blue-50 text-blue-600';
                        amountColor = 'text-blue-600';
                        typeLabel = 'Piutang';
                      } else if (e.type === 'subscription-renewal') {
                        iconBg = 'bg-purple-50 text-purple-600';
                        amountColor = 'text-purple-600';
                        typeLabel = 'Langganan';
                      }

                      return (
                        <div key={e.id} className="flex items-center gap-2.5 p-2.5 rounded-xl bg-gray-50 border border-gray-100">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${iconBg}`}>
                            {e.type.startsWith('transaction') ? (
                              <ArrowLeftRight size={14} />
                            ) : e.type.startsWith('debt') || e.type.startsWith('receivable') ? (
                              <CreditCard size={14} />
                            ) : (
                              <Repeat size={14} />
                            )}
                          </div>
                          
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider leading-none mb-1">{typeLabel}</p>
                            <p className="text-sm font-bold text-gray-900 truncate leading-tight">{e.title}</p>
                          </div>
                          
                          <span className={`text-sm font-bold flex-shrink-0 ${amountColor}`}>
                            {e.type === 'transaction-income' || e.type === 'receivable-due' ? '+' : '-'}{formatCurrency(e.amount)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-center text-gray-400">
                  <CalendarIcon size={32} className="mb-2 text-gray-300" />
                  <p className="text-xs">Klik tanggal yang memiliki penanda acara di kalender untuk melihat rincian.</p>
                </div>
              )}
            </div>

            {selectedCell && (
              <button
                onClick={() => setSelectedCell(null)}
                className="btn btn-secondary btn-sm mt-4 w-full"
              >
                Clear Pilihan
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
