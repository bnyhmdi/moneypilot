import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Newspaper, Search, Globe, Calendar, RefreshCw, TrendingUp, Coins, Sparkles } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, YAxis } from 'recharts';
import api from '../api/axios';
import { formatDate } from '../utils/formatters';

interface NewsItem {
  title: string;
  link: string;
  description: string;
  pubDate: string;
  image: string;
  source: string;
  category: string;
}

interface TickerItem {
  symbol: string;
  name: string;
  currency: string;
  price: number;
  change: number;
  changePercent: number;
}

// Helper to generate simulated stock price data for charting
const generateSimulatedHistory = (prevClose: number, currentPrice: number, pointsCount = 15) => {
  const history = [];
  const step = (currentPrice - prevClose) / (pointsCount - 1);
  for (let i = 0; i < pointsCount; i++) {
    // Add some small random noise to make it look like a real stock chart (up and down)
    const baseValue = prevClose + step * i;
    const noise = i > 0 && i < pointsCount - 1 ? (Math.random() - 0.5) * (currentPrice * 0.001) : 0;
    history.push({ value: baseValue + noise });
  }
  return history;
};

export default function NewsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'saham' | 'crypto' | 'gold'>('all');

  // Timeframe states
  const [ihsgTimeframe, setIhsgTimeframe] = useState<'1d' | '5d' | '1mo' | '6mo' | '1y'>('1d');
  const [usdTimeframe, setUsdTimeframe] = useState<'1d' | '5d' | '1mo' | '6mo' | '1y'>('1d');

  // Displayed chart data states
  const [ihsgHistory, setIhsgHistory] = useState<{ time: number; value: number }[]>([]);
  const [usdHistory, setUsdHistory] = useState<{ time: number; value: number }[]>([]);

  // Simulated live ticking prices state
  const [livePrices, setLivePrices] = useState<{ [key: string]: { price: number; change: number; changePercent: number } }>({});

  // Fetch news query
  const { data: newsItems = [], isLoading: isLoadingNews, isError: isErrorNews, refetch: refetchNews, isRefetching: isRefetchingNews } = useQuery<NewsItem[]>({
    queryKey: ['financial-news'],
    queryFn: async () => {
      const response = await api.get('/news');
      return response.data.data || [];
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Fetch tickers query (price info)
  const { data: tickers = [], isLoading: isLoadingTickers, refetch: refetchTickers, isRefetching: isRefetchingTickers } = useQuery<TickerItem[]>({
    queryKey: ['financial-tickers'],
    queryFn: async () => {
      const response = await api.get('/news/ticker');
      return response.data.data || [];
    },
    refetchInterval: 60 * 1000, // 1 minute polling
    staleTime: 30 * 1000,
  });

  // Fetch IHSG historical chart
  const { data: ihsgChartData = [], isLoading: isLoadingIhsgChart } = useQuery({
    queryKey: ['financial-chart', '^JKSE', ihsgTimeframe],
    queryFn: async () => {
      const response = await api.get('/news/chart', {
        params: { symbol: '^JKSE', range: ihsgTimeframe }
      });
      return response.data.data || [];
    },
    staleTime: 5 * 60 * 1000,
  });

  // Fetch USD/IDR historical chart
  const { data: usdChartData = [], isLoading: isLoadingUsdChart } = useQuery({
    queryKey: ['financial-chart', 'IDR=X', usdTimeframe],
    queryFn: async () => {
      const response = await api.get('/news/chart', {
        params: { symbol: 'IDR=X', range: usdTimeframe }
      });
      return response.data.data || [];
    },
    staleTime: 5 * 60 * 1000,
  });

  // Sync historical chart queries to display states
  useEffect(() => {
    if (ihsgChartData && ihsgChartData.length > 0) {
      setIhsgHistory(ihsgChartData);
    }
  }, [ihsgChartData]);

  useEffect(() => {
    if (usdChartData && usdChartData.length > 0) {
      setUsdHistory(usdChartData);
    }
  }, [usdChartData]);

  // Sync ticker prices
  useEffect(() => {
    if (tickers && tickers.length > 0) {
      const newPrices: typeof livePrices = {};
      tickers.forEach((t) => {
        newPrices[t.name] = {
          price: t.price,
          change: t.change,
          changePercent: t.changePercent,
        };
      });
      setLivePrices((prev) => {
        return { ...prev, ...newPrices };
      });
    }
  }, [tickers]);

  // Live ticking simulator interval
  useEffect(() => {
    const interval = setInterval(() => {
      setLivePrices((prev) => {
        const next = { ...prev };
        let updated = false;

        Object.keys(next).forEach((name) => {
          const item = next[name];
          if (!item) return;

          // Tiny fluctuation (max 0.04% change per tick for more visible wiggles)
          const pct = (Math.random() - 0.5) * 0.0008;
          const delta = item.price * pct;
          const newPrice = item.price + delta;
          const newChange = item.change + delta;
          const prevClose = newPrice - newChange;
          const newPercent = prevClose > 0 ? (newChange / prevClose) * 100 : 0;

          next[name] = {
            price: newPrice,
            change: newChange,
            changePercent: newPercent,
          };
          updated = true;

          // Push the live tick update to the last item in the history chart array ONLY for 1d timeframe
          if (name === 'IHSG' && ihsgTimeframe === '1d') {
            setIhsgHistory((history) => {
              if (history.length === 0) return history;
              const nextHistory = [...history];
              nextHistory[nextHistory.length - 1] = { 
                ...nextHistory[nextHistory.length - 1],
                value: newPrice 
              };
              return nextHistory;
            });
          } else if (name === 'USD/IDR' && usdTimeframe === '1d') {
            setUsdHistory((history) => {
              if (history.length === 0) return history;
              const nextHistory = [...history];
              nextHistory[nextHistory.length - 1] = { 
                ...nextHistory[nextHistory.length - 1],
                value: newPrice 
              };
              return nextHistory;
            });
          }
        });

        return updated ? next : prev;
      });
    }, 1500); // Tick every 1.5 seconds

    return () => clearInterval(interval);
  }, [ihsgTimeframe, usdTimeframe]);

  const refetchAll = () => {
    refetchNews();
    refetchTickers();
  };

  const isRefetchingAll = isRefetchingNews || isRefetchingTickers;
  const isGlobalLoading = isLoadingNews || isLoadingTickers;

  // Filter news by active tab and search query
  const filteredNews = newsItems
    .filter((item) => {
      if (activeTab === 'all') return true;
      return item.category === activeTab;
    })
    .filter(
      (item) =>
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase())
    );

  const timeframes = [
    { id: '1d', label: '1D' },
    { id: '5d', label: '7D' },
    { id: '1mo', label: '1M' },
    { id: '6mo', label: '6M' },
    { id: '1y', label: '1Y' },
  ] as const;

  return (
    <div className="page-container space-y-6 max-w-6xl mx-auto pb-24">
      {/* Header Block */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 shadow-sm">
            <Newspaper size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">Berita & Tren Pasar</h1>
            <p className="text-xs text-stone-500 font-semibold">Pantau pergerakan harga pasar dan berita keuangan terhangat secara real-time</p>
          </div>
        </div>

        {/* Global Refresh Button */}
        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button
            onClick={refetchAll}
            disabled={isGlobalLoading || isRefetchingAll}
            className="btn btn-secondary btn-sm gap-2 h-10 px-4 flex items-center shadow-sm disabled:opacity-50 text-xs font-bold"
            title="Muat Ulang Semua Data"
          >
            <RefreshCw size={14} className={isRefetchingAll ? 'animate-spin' : ''} />
            <span>Segarkan</span>
          </button>
        </div>
      </div>

      {/* Real-time Ticker Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {isLoadingTickers ? (
          [...Array(2)].map((_, idx) => (
            <div key={idx} className="skeleton h-[224px] w-full rounded-3xl animate-pulse" />
          ))
        ) : (
          tickers.map((ticker) => {
            const tickerData = livePrices[ticker.name] || {
              price: ticker.price,
              change: ticker.change,
              changePercent: ticker.changePercent,
            };
            const isPositive = tickerData.change >= 0;
            const isIHSG = ticker.name === 'IHSG';
            const chartData = isIHSG ? ihsgHistory : usdHistory;
            const activeTf = isIHSG ? ihsgTimeframe : usdTimeframe;
            const setActiveTf = isIHSG ? setIhsgTimeframe : setUsdTimeframe;
            const isLoadingChart = isIHSG ? isLoadingIhsgChart : isLoadingUsdChart;
            const gradientId = `gradient-${ticker.symbol.replace('^', '')}`;

            return (
              <motion.div
                key={ticker.symbol}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white border border-stone-200 rounded-3xl p-5 md:p-6 flex flex-col justify-between shadow-sm hover:border-amber-300 hover:shadow-md transition-all duration-300 h-56 relative overflow-hidden"
              >
                {/* Card Top: Text Data */}
                <div className="flex justify-between items-start z-10">
                  <div className="flex flex-col space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-stone-500 uppercase tracking-widest">
                        {ticker.name}
                      </span>
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded-md flex items-center gap-0.5 shrink-0 ${
                        isPositive 
                          ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' 
                          : 'bg-rose-50 text-rose-600 border border-rose-100'
                      }`}>
                        {isPositive ? '▲' : '▼'} {Math.abs(tickerData.changePercent).toFixed(2)}%
                      </span>
                    </div>
                    
                    <span className="text-2xl md:text-3xl font-extrabold text-stone-900 tracking-tight leading-none">
                      {ticker.currency === 'IDR' ? (
                        `Rp ${Math.round(tickerData.price).toLocaleString('id-ID')}`
                      ) : (
                        `$${tickerData.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                      )}
                    </span>
                  </div>

                  {/* Timeframe Select Pills */}
                  <div className="flex flex-col items-end gap-1.5">
                    <div className="flex bg-stone-100/90 rounded-lg p-0.5 border border-stone-200/40">
                      {timeframes.map((tf) => (
                        <button
                          key={tf.id}
                          onClick={() => setActiveTf(tf.id)}
                          className={`px-2 py-1 text-[9px] font-black rounded-md transition-all duration-150 ${
                            activeTf === tf.id
                              ? 'bg-white text-stone-900 shadow-sm border border-stone-200/50'
                              : 'text-stone-400 hover:text-stone-700'
                          }`}
                        >
                          {tf.label}
                        </button>
                      ))}
                    </div>
                    <span className={`text-[10px] font-semibold ${isPositive ? 'text-emerald-500' : 'text-rose-500'}`}>
                      {isPositive ? '+' : ''}{tickerData.change.toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} {activeTf === '1d' ? 'hari ini' : ''}
                    </span>
                  </div>
                </div>

                {/* Card Bottom: Mountain Area Chart */}
                {isLoadingChart ? (
                  <div className="w-full h-24 mt-2 flex items-center justify-center">
                    <div className="w-5 h-5 rounded-full border-2 border-stone-200 border-t-amber-500 animate-spin" />
                  </div>
                ) : (
                  <div className="w-full h-24 mt-2 relative z-0">
                    {(() => {
                      const values = chartData.map((d) => d.value).filter(v => v !== null && v !== undefined);
                      const min = values.length > 0 ? Math.min(...values) : 0;
                      const max = values.length > 0 ? Math.max(...values) : 100;
                      const range = max - min;
                      // Calculate dynamic padding so fluctuations are visually clear and zoomed in (range is zoomed)
                      const padding = range === 0 ? min * 0.005 || 1 : range * 0.05;
                      const yDomain = [min - padding, max + padding];

                      return (
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={chartData} margin={{ top: 5, right: 0, left: 0, bottom: 0 }}>
                            <defs>
                              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor={isPositive ? '#10B981' : '#EF4444'} stopOpacity={0.25}/>
                                <stop offset="95%" stopColor={isPositive ? '#10B981' : '#EF4444'} stopOpacity={0.0}/>
                              </linearGradient>
                            </defs>
                            {/* Hide YAxis but specify domain to crop graph area and show spikes */}
                            <YAxis domain={yDomain} hide={true} />
                            <Area
                              type="monotone"
                              dataKey="value"
                              stroke={isPositive ? '#10B981' : '#EF4444'}
                              strokeWidth={2.5}
                              fillOpacity={1}
                              fill={`url(#${gradientId})`}
                              isAnimationActive={false}
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      );
                    })()}
                  </div>
                )}
              </motion.div>
            );
          })
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-2 border-t border-stone-200/60">
        {/* Category Tabs */}
        <div className="flex border-b border-stone-200/80 gap-1 overflow-x-auto pb-px scrollbar-none">
          {[
            { id: 'all', label: 'Semua Berita', icon: Newspaper },
            { id: 'saham', label: 'Saham & Bursa', icon: TrendingUp },
            { id: 'crypto', label: 'Qrypto', icon: Coins },
            { id: 'gold', label: 'Emas & Komoditas', icon: Sparkles }
          ].map((tab) => {
            const IconComponent = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-1.5 px-4 py-2.5 border-b-2 font-bold text-xs transition-all duration-200 whitespace-nowrap outline-none ${
                  isActive
                    ? 'border-amber-500 text-amber-600'
                    : 'border-transparent text-stone-500 hover:text-stone-700 hover:border-stone-200'
                }`}
              >
                <IconComponent size={14} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-64">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" size={16} />
          <input
            type="text"
            placeholder="Cari berita di kategori ini..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input pl-10 pr-4 py-2 w-full text-xs font-semibold"
          />
        </div>
      </div>

      {/* Main Grid Area */}
      {isLoadingNews ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, idx) => (
            <div key={idx} className="skeleton h-[360px] w-full rounded-3xl" />
          ))}
        </div>
      ) : isErrorNews ? (
        <div className="border border-stone-200 bg-white rounded-3xl p-12 text-center max-w-md mx-auto">
          <p className="text-sm font-bold text-stone-700 mb-4">Gagal memuat berita keuangan</p>
          <button
            onClick={() => refetchNews()}
            className="btn btn-primary btn-sm mx-auto"
          >
            Coba Lagi
          </button>
        </div>
      ) : filteredNews.length === 0 ? (
        <div className="border border-stone-200 bg-white rounded-3xl p-12 text-center max-w-md mx-auto">
          <p className="text-sm font-bold text-stone-500">Tidak ada berita yang cocok dengan pencarian atau filter Anda.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredNews.map((item, idx) => (
            <motion.a
              key={item.link + idx}
              href={item.link}
              target="_blank"
              rel="noopener noreferrer"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: Math.min(idx * 0.05, 0.4) }}
              className="group block overflow-hidden border border-stone-200 rounded-3xl bg-white hover:border-amber-300 hover:shadow-md transition-all duration-300 flex flex-col h-full relative"
            >
              {/* Thumbnail Image Container */}
              <div className="h-44 w-full overflow-hidden bg-stone-100 relative">
                {item.image ? (
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-amber-100 to-orange-100 flex items-center justify-center text-amber-500">
                    <Newspaper size={36} />
                  </div>
                )}
                
                {/* Source & Category badges */}
                <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 max-w-[80%]">
                  <span className="bg-stone-900/90 text-white font-extrabold text-[8px] uppercase tracking-wider px-2 py-0.5 rounded-md backdrop-blur-sm">
                    {item.source}
                  </span>
                  <span className={`font-extrabold text-[8px] uppercase tracking-wider px-2 py-0.5 rounded-md backdrop-blur-sm text-white ${
                    item.category === 'crypto'
                      ? 'bg-blue-600/90'
                      : item.category === 'saham'
                      ? 'bg-emerald-600/90'
                      : item.category === 'gold'
                      ? 'bg-amber-600/90'
                      : 'bg-stone-600/90'
                  }`}>
                    {item.category === 'crypto'
                      ? 'Qrypto'
                      : item.category === 'saham'
                      ? 'Saham'
                      : item.category === 'gold'
                      ? 'Emas & Komo'
                      : 'Pasar'}
                  </span>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2.5">
                  {/* Date metadata */}
                  <div className="flex items-center gap-1.5 text-stone-400 font-semibold text-[10px]">
                    <Calendar size={12} />
                    <span>{formatDate(item.pubDate, 'medium')}</span>
                  </div>

                  {/* Title */}
                  <h3 className="text-sm font-extrabold text-stone-900 line-clamp-3 leading-snug group-hover:text-amber-600 transition-colors">
                    {item.title}
                  </h3>

                  {/* Description snippet */}
                  <p className="text-[11px] text-stone-500 font-semibold line-clamp-3 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                {/* Read more footer trigger */}
                <div className="flex items-center gap-1.5 text-[10px] font-extrabold text-amber-500 uppercase tracking-wider group-hover:translate-x-1 transition-transform duration-300 pt-2 shrink-0">
                  <span>Baca Selengkapnya</span>
                  <Globe size={12} />
                </div>
              </div>
            </motion.a>
          ))}
        </div>
      )}
    </div>
  );
}
