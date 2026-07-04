import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles, Send, HelpCircle, RefreshCw, Brain, TrendingUp,
  Target, CreditCard, Lightbulb, BarChart2, Calendar, PiggyBank,
  AlertTriangle, CheckCircle, ChevronRight
} from 'lucide-react';
import api from '../api/axios';
import toast from 'react-hot-toast';

const PRESETS = [
  { icon: TrendingUp,    text: 'Analisis kondisi keuangan saya secara keseluruhan.' },
  { icon: PiggyBank,     text: 'Bagaimana rasio tabungan saya bulan ini? Apakah sudah ideal?' },
  { icon: BarChart2,     text: 'Analisis detail pengeluaran saya dan cara menguranginya.' },
  { icon: Lightbulb,     text: 'Bagaimana perbandingan pengeluaran saya dibanding bulan lalu?' },
  { icon: CreditCard,    text: 'Analisis kondisi hutang saya dan strategi pelunasannya.' },
  { icon: Target,        text: 'Analisis portofolio investasi saya dan rekomendasikan langkah berikutnya.' },
  { icon: Calendar,      text: 'Buat rencana keuangan 3 bulan ke depan berdasarkan data saya.' },
  { icon: Brain,         text: 'Evaluasi semua anggaran bulanan saya dan identifikasi risikonya.' },
];

const CAPABILITIES = [
  'Analisis Risiko Keuangan',
  'Rekomendasi Langkah Konkret',
  'Skor Kesehatan Keuangan',
  'Tren & Perbandingan',
  'Proyeksi Target Tabungan',
  'Optimasi Portofolio',
];

/** Render rich markdown: ##, **bold**, table, - list */
function renderMarkdown(text: string) {
  const lines = text.split('\n');
  const elements: React.ReactNode[] = [];
  let tableBuffer: string[] = [];

  const flushTable = (key: string) => {
    if (tableBuffer.length < 2) {
      tableBuffer.forEach((l, i) => elements.push(<p key={`t-${key}-${i}`} className="text-sm text-gray-700">{l}</p>));
      tableBuffer = [];
      return;
    }
    const headers = tableBuffer[0].split('|').map(h => h.trim()).filter(Boolean);
    const rows = tableBuffer.slice(2).map(r => r.split('|').map(c => c.trim()).filter(Boolean));
    elements.push(
      <div key={`table-${key}`} className="overflow-x-auto my-3">
        <table className="w-full text-xs border-collapse rounded-xl overflow-hidden">
          <thead>
            <tr style={{ background: 'linear-gradient(135deg, #C5A059, #DFBA73)' }}>
              {headers.map((h, i) => <th key={i} className="text-left px-3 py-2 text-white font-bold">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, ri) => (
              <tr key={ri} className={ri % 2 === 0 ? 'bg-stone-50' : 'bg-white'}>
                {row.map((cell, ci) => <td key={ci} className="px-3 py-2 text-gray-700 border-b border-stone-100">{renderInline(cell)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
    tableBuffer = [];
  };

  lines.forEach((line, i) => {
    // Table row
    if (line.startsWith('|')) {
      tableBuffer.push(line);
      return;
    } else if (tableBuffer.length > 0) {
      flushTable(`${i}`);
    }

    // Heading ##
    if (line.startsWith('## ')) {
      const content = line.replace(/^## /, '');
      elements.push(
        <div key={i} className="mt-4 mb-2 pb-1.5" style={{ borderBottom: '1px solid #EAE6DF' }}>
          <h3 className="text-sm font-bold tracking-wide uppercase" style={{ color: '#8B6914', letterSpacing: '0.04em' }}>
            {renderInline(content)}
          </h3>
        </div>
      );
      return;
    }

    // Empty line
    if (line.trim() === '') {
      elements.push(<div key={i} className="h-1.5" />);
      return;
    }

    // Risk / warning line detection: contains [MENDESAK], [Kritis], [KRITIS], [TINGGI]
    const isUrgent = line.includes('[MENDESAK]') || line.includes('[KRITIS]') || line.includes('[Kritis]');
    const isWarning = line.includes('[Perhatian]') || line.includes('[TINGGI]') || line.includes('[Segera]');
    const isGood = line.includes('[Baik]') || line.includes('[AMAN]');
    const isInfo = line.includes('[Informasi]') || line.includes('[WASPADA]') || line.includes('[SEDANG]') || line.includes('[RENDAH]');

    // Numbered list
    const numMatch = line.match(/^(\d+)\. (.+)/);
    if (numMatch) {
      const bgColor = isUrgent ? '#FEF2F2' : isWarning ? '#FFFBEB' : 'transparent';
      const borderColor = isUrgent ? '#FCA5A5' : isWarning ? '#FCD34D' : 'transparent';
      elements.push(
        <div key={i} className={`flex items-start gap-2.5 text-sm leading-relaxed rounded-lg px-2.5 py-1.5 ${bgColor !== 'transparent' ? 'border-l-2' : ''}`}
          style={{ background: bgColor, borderColor: borderColor }}>
          <span className="font-bold text-xs mt-0.5 w-5 flex-shrink-0 text-right" style={{ color: '#C5A059' }}>{numMatch[1]}.</span>
          <span className="text-gray-700">{renderInline(numMatch[2])}</span>
        </div>
      );
      return;
    }

    // List item - or •
    if (line.startsWith('- ') || line.startsWith('• ')) {
      const content = line.replace(/^[-•] /, '');
      const bgColor = isUrgent ? '#FEF2F2' : isWarning ? '#FFFBEB' : isGood ? '#F0FDF4' : 'transparent';
      const dotColor = isUrgent ? '#EF4444' : isWarning ? '#F59E0B' : isGood ? '#22C55E' : '#C5A059';
      elements.push(
        <div key={i} className={`flex items-start gap-2 text-sm leading-relaxed rounded-lg px-2 py-1 ${isUrgent || isWarning || isGood ? 'border-l-2' : ''}`}
          style={{ background: bgColor, borderLeftColor: dotColor }}>
          <span className="mt-2 w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: dotColor }} />
          <span className="text-gray-700">{renderInline(content)}</span>
        </div>
      );
      return;
    }

    // Normal paragraph
    elements.push(
      <p key={i} className="text-sm text-gray-700 leading-relaxed">
        {renderInline(line)}
      </p>
    );
  });

  if (tableBuffer.length > 0) flushTable('end');

  return elements;
}

function renderInline(text: string): React.ReactNode {
  // **bold**
  const parts = text.split(/\*\*(.*?)\*\*/g);
  return parts.map((part, j) =>
    j % 2 === 1
      ? <strong key={j} className="font-semibold text-gray-900">{part}</strong>
      : part
  );
}

export default function AIInsightPage() {
  const [prompt, setPrompt] = useState('');
  const [response, setResponse] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: async (customPrompt: string) => {
      const res = await api.post('/ai/insights', { prompt: customPrompt });
      return res.data.data as { insight: string };
    },
    onSuccess: (data) => {
      setResponse(data.insight);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal mendapatkan analisis');
    },
  });

  const handleSend = (text: string) => {
    if (!text.trim()) return;
    mutation.mutate(text);
  };

  return (
    <div className="page-container max-w-5xl space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
          <span className="w-8 h-8 rounded-xl flex items-center justify-center shadow-sm" style={{ background: 'linear-gradient(135deg, #C5A059, #DFBA73)' }}>
            <Brain size={16} className="text-white" />
          </span>
          MoneyPilot AI Insight
        </h2>
        <p className="text-sm text-gray-400 mt-1">
          Analisis keuangan mendalam — risiko, rekomendasi, dan langkah aksi berdasarkan data nyata Anda.
        </p>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-stone-200">
        {/* Overlay Under Development */}
        <div className="absolute inset-0 z-20 backdrop-blur-[5px] bg-white/50 flex flex-col items-center justify-center text-center p-6">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200/60 flex items-center justify-center mb-4 shadow-sm">
            <Sparkles size={28} className="animate-pulse" style={{ color: '#C5A059' }} />
          </div>
          <h3 className="text-base font-bold text-gray-900 mb-1.5">Fitur Ini Dalam Tahap Pengembangan</h3>
          <p className="text-xs text-gray-500 max-w-xs leading-relaxed">
            Halaman ini disiapkan untuk pengembangan AI lanjutan. Silakan gunakan menu keuangan lainnya terlebih dahulu.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 opacity-40 pointer-events-none select-none">
        {/* Left: presets */}
        <div className="space-y-4">
          <div className="card p-4 space-y-2">
            <h3 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1 mb-3">
              <HelpCircle size={12} /> Analisis Cepat
            </h3>
            {PRESETS.map((p, i) => {
              const Icon = p.icon;
              return (
                <button
                  key={i}
                  onClick={() => { setPrompt(p.text); handleSend(p.text); }}
                  disabled={mutation.isPending}
                  className="w-full text-left text-xs text-gray-600 hover:text-gray-900 bg-stone-50 hover:bg-amber-50/60 border border-stone-100 hover:border-amber-200 p-2.5 rounded-xl transition-all font-medium leading-relaxed flex items-start gap-2 group disabled:opacity-50"
                >
                  <Icon size={13} className="mt-0.5 flex-shrink-0 text-stone-400 group-hover:text-amber-600 transition-colors" />
                  {p.text}
                </button>
              );
            })}
          </div>

          {/* Capabilities info */}
          <div className="card p-4 space-y-3" style={{ background: 'linear-gradient(135deg, #FAF9F6, #F5F0E8)' }}>
            <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: '#B89047' }}>Kemampuan Analisis</p>
            <div className="space-y-1.5">
              {CAPABILITIES.map(t => (
                <div key={t} className="flex items-center gap-2">
                  <ChevronRight size={10} style={{ color: '#C5A059' }} className="flex-shrink-0" />
                  <span className="text-[11px] text-gray-600 font-medium">{t}</span>
                </div>
              ))}
            </div>
            <div className="pt-1 border-t" style={{ borderColor: '#E5DFD3' }}>
              <p className="text-[10px] text-gray-400 leading-relaxed">
                Dihitung dari data keuangan Anda secara real-time. Tidak ada data dikirim ke server eksternal.
              </p>
            </div>
          </div>
        </div>

        {/* Main panel */}
        <div className="md:col-span-2 flex flex-col space-y-4">
          <div className="card p-5 flex-1 min-h-[480px] flex flex-col">
            {/* Panel header */}
            <div className="flex items-center gap-2.5 pb-3.5 mb-3.5 border-b" style={{ borderColor: '#EAE6DF' }}>
              <div className="w-9 h-9 rounded-xl flex items-center justify-center shadow-sm" style={{ background: 'linear-gradient(135deg, #C5A059, #DFBA73)' }}>
                <Sparkles size={17} className="text-white" />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-gray-900 text-sm">Hasil Analisis</h3>
                <p className="text-[10px] text-gray-400">Mencakup risiko, langkah aksi, dan rekomendasi spesifik</p>
              </div>
              {response && !mutation.isPending && (
                <div className="flex items-center gap-1 text-[10px] font-medium px-2 py-1 rounded-lg" style={{ background: '#F0FDF4', color: '#15803D' }}>
                  <CheckCircle size={10} />
                  Selesai
                </div>
              )}
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto pr-1">
              {mutation.isPending ? (
                <div className="py-8 space-y-4">
                  <div className="flex items-center gap-3 mb-4">
                    {[0, 150, 300].map(delay => (
                      <div key={delay} className="w-2.5 h-2.5 rounded-full animate-bounce" style={{ backgroundColor: '#C5A059', animationDelay: `${delay}ms` }} />
                    ))}
                    <span className="text-xs text-gray-400">Menganalisis data keuangan Anda...</span>
                  </div>
                  {/* Skeleton sections */}
                  <div className="space-y-1">
                    <div className="skeleton h-3 w-32 rounded-md" />
                    <div className="skeleton h-4 rounded-lg" style={{ width: '100%' }} />
                    <div className="skeleton h-4 rounded-lg" style={{ width: '85%' }} />
                    <div className="skeleton h-4 rounded-lg" style={{ width: '92%' }} />
                  </div>
                  <div className="space-y-1 pt-2">
                    <div className="skeleton h-3 w-40 rounded-md" />
                    <div className="skeleton h-4 rounded-lg" style={{ width: '100%' }} />
                    <div className="skeleton h-4 rounded-lg" style={{ width: '78%' }} />
                    <div className="skeleton h-4 rounded-lg" style={{ width: '88%' }} />
                    <div className="skeleton h-4 rounded-lg" style={{ width: '65%' }} />
                  </div>
                  <div className="space-y-1 pt-2">
                    <div className="skeleton h-3 w-36 rounded-md" />
                    <div className="skeleton h-4 rounded-lg" style={{ width: '90%' }} />
                    <div className="skeleton h-4 rounded-lg" style={{ width: '70%' }} />
                  </div>
                </div>
              ) : response ? (
                <AnimatePresence>
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-0.5"
                  >
                    {renderMarkdown(response)}
                  </motion.div>
                </AnimatePresence>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                  <div className="w-20 h-20 rounded-2xl flex items-center justify-center mb-4" style={{ background: 'linear-gradient(135deg, #FAF9F6, #F0EBE0)' }}>
                    <Brain size={36} style={{ color: '#C5A059' }} />
                  </div>
                  <p className="text-sm font-semibold text-gray-700">Pilih analisis atau tulis pertanyaan</p>
                  <p className="text-xs text-gray-400 mt-1.5 max-w-xs leading-relaxed">
                    Setiap analisis mencakup identifikasi risiko, langkah konkret yang harus diambil, dan beberapa rekomendasi spesifik berdasarkan data Anda.
                  </p>
                  <div className="mt-5 grid grid-cols-2 gap-2">
                    {[
                      { icon: AlertTriangle, label: 'Identifikasi Risiko', color: '#EF4444' },
                      { icon: CheckCircle,   label: 'Langkah Aksi',       color: '#22C55E' },
                      { icon: Lightbulb,     label: 'Rekomendasi',        color: '#C5A059' },
                      { icon: BarChart2,     label: 'Data Real-time',     color: '#6366F1' },
                    ].map(({ icon: Icon, label, color }) => (
                      <div key={label} className="flex items-center gap-2 text-xs text-gray-500 bg-stone-50 rounded-lg px-3 py-2">
                        <Icon size={12} style={{ color }} />
                        {label}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Refresh */}
            {response && !mutation.isPending && (
              <div className="pt-3.5 mt-3.5 border-t flex justify-end" style={{ borderColor: '#EAE6DF' }}>
                <button
                  onClick={() => handleSend(prompt || 'Analisis kondisi keuangan saya')}
                  className="btn btn-secondary btn-sm gap-1.5 text-xs"
                >
                  <RefreshCw size={11} /> Hitung Ulang
                </button>
              </div>
            )}
          </div>

          {/* Input */}
          <div className="flex gap-2">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Tanyakan tentang keuangan Anda... (tabungan, hutang, investasi, rencana, dll)"
              className="input text-sm flex-1"
              onKeyDown={(e) => e.key === 'Enter' && handleSend(prompt)}
              disabled={mutation.isPending}
            />
            <button
              onClick={() => handleSend(prompt)}
              disabled={!prompt.trim() || mutation.isPending}
              className="btn btn-primary px-4"
              style={!prompt.trim() || mutation.isPending ? {} : { background: 'linear-gradient(135deg, #C5A059, #B89047)' }}
            >
              <Send size={15} />
            </button>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}
