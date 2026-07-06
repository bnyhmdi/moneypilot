import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Newspaper, Search, Globe, Calendar, RefreshCw } from 'lucide-react';
import api from '../api/axios';
import { formatDate } from '../utils/formatters';

interface NewsItem {
  title: string;
  link: string;
  description: string;
  pubDate: string;
  image: string;
  source: string;
}

export default function NewsPage() {
  const [searchQuery, setSearchQuery] = useState('');

  const { data: newsItems = [], isLoading, isError, refetch, isRefetching } = useQuery<NewsItem[]>({
    queryKey: ['financial-news'],
    queryFn: async () => {
      const response = await api.get('/news');
      return response.data.data || [];
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const filteredNews = newsItems.filter(
    (item) =>
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="page-container space-y-6 max-w-6xl mx-auto pb-24">
      {/* Header Block */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 shadow-sm">
            <Newspaper size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">Berita Keuangan</h1>
            <p className="text-xs text-stone-500 font-semibold">Kabar pasar & investasi terhangat dari CNBC Indonesia</p>
          </div>
        </div>

        {/* Refresh button & Search bar */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => refetch()}
            disabled={isLoading || isRefetching}
            className="w-10 h-10 rounded-xl bg-white border border-stone-200 flex items-center justify-center text-stone-600 hover:bg-stone-50 transition-colors shadow-sm disabled:opacity-50"
            title="Muat Ulang Berita"
          >
            <RefreshCw size={16} className={isRefetching ? 'animate-spin' : ''} />
          </button>
          
          <div className="relative flex-1 sm:w-64">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" size={16} />
            <input
              type="text"
              placeholder="Cari berita..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input pl-10 pr-4 py-2 w-full text-xs font-semibold"
            />
          </div>
        </div>
      </div>

      {/* Main Grid area */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, idx) => (
            <div key={idx} className="skeleton h-[360px] w-full rounded-3xl" />
          ))}
        </div>
      ) : isError ? (
        <div className="border border-stone-200 bg-white rounded-3xl p-12 text-center max-w-md mx-auto">
          <p className="text-sm font-bold text-stone-700 mb-4">Gagal memuat berita keuangan</p>
          <button
            onClick={() => refetch()}
            className="btn btn-primary btn-sm mx-auto"
          >
            Coba Lagi
          </button>
        </div>
      ) : filteredNews.length === 0 ? (
        <div className="border border-stone-200 bg-white rounded-3xl p-12 text-center max-w-md mx-auto">
          <p className="text-sm font-bold text-stone-500">Tidak ada berita yang cocok dengan pencarian Anda.</p>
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
              {/* Thumbnail image container */}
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
                
                {/* Source tag badge */}
                <span className="absolute top-3 left-3 bg-stone-900/90 text-white font-extrabold text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-lg backdrop-blur-sm">
                  {item.source}
                </span>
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
