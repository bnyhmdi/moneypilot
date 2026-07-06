import { motion } from 'framer-motion';
import { HelpCircle, MessageCircle, Instagram, Globe, Info, Mail } from 'lucide-react';

const TikTokIcon = (props: any) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={props.className}
    style={{ width: props.size || 22, height: props.size || 22 }}
  >
    <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
  </svg>
);

export default function HelpPage() {
  const contactLinks = [
    {
      name: 'WhatsApp Resmi',
      value: '083878963761',
      url: 'https://wa.me/6283878963761',
      color: 'from-emerald-500 to-green-600',
      icon: MessageCircle,
      desc: 'Hubungi kami secara langsung untuk bantuan cepat dan dukungan teknis.'
    },
    {
      name: 'Email Resmi',
      value: 'moneypilotofficial@gmail.com',
      url: 'mailto:moneypilotofficial@gmail.com',
      color: 'from-red-500 to-rose-600',
      icon: Mail,
      desc: 'Kirim surat elektronik untuk pertanyaan resmi atau kerjasama kemitraan.'
    },
    {
      name: 'Instagram',
      value: '@moneypilot.id',
      url: 'https://instagram.com/moneypilot.id',
      color: 'from-pink-500 via-red-500 to-purple-600',
      icon: Instagram,
      desc: 'Ikuti tips pengelolaan keuangan harian dan pembaruan fitur terbaru.'
    },
    {
      name: 'TikTok',
      value: '@moneypilot.id',
      url: 'https://tiktok.com/@moneypilot.id',
      color: 'from-stone-900 to-stone-800',
      icon: TikTokIcon,
      desc: 'Tonton video panduan finansial singkat dan review fitur praktis.'
    }
  ];

  return (
    <div className="page-container space-y-6 max-w-2xl mx-auto pb-24 animate-fadeIn">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 shadow-sm">
          <HelpCircle size={24} />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">Pusat Bantuan</h1>
          <p className="text-xs text-stone-500 font-semibold">Pelajari tentang MoneyPilot dan hubungi tim dukungan kami</p>
        </div>
      </div>

      {/* About Section */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative overflow-hidden border border-stone-200 rounded-3xl p-6 bg-white shadow-sm"
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-amber-100/30 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex items-center gap-2 mb-3 text-amber-600 font-extrabold text-sm uppercase tracking-wider">
          <Info size={16} />
          <span>Tentang MoneyPilot</span>
        </div>
        
        <h2 className="text-lg font-bold text-stone-900 mb-2.5 leading-snug">
          Navigasi Keuangan Pribadi Anda Menuju Masa Depan Stabil
        </h2>
        
        <div className="space-y-3 text-xs text-stone-600 leading-relaxed font-medium">
          <p>
            <strong>MoneyPilot</strong> adalah aplikasi manajemen finansial cerdas yang dirancang untuk membantu Anda 
            merencanakan, melacak, dan mengoptimalkan setiap aspek pengeluaran dan pemasukan harian Anda secara terintegrasi.
          </p>
          <p>
            Melalui fitur interaktif seperti visualisasi rekam data, pencatatan otomatis, pengaturan limit anggaran bulanan, 
            pelacakan target tabungan jangka panjang, monitoring cicilan/hutang, hingga integrasi langganan rutin, 
            MoneyPilot memastikan Anda selalu memiliki kendali penuh atas keputusan keuangan Anda.
          </p>
        </div>
      </motion.div>

      {/* Contact Links Grid */}
      <div className="space-y-4">
        <h3 className="text-xs font-extrabold text-stone-400 uppercase tracking-widest px-1">Saluran Bantuan Resmi</h3>
        
        <div className="grid grid-cols-1 gap-4">
          {contactLinks.map((link, idx) => {
            const Icon = link.icon;
            return (
              <motion.a
                key={link.name}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: idx * 0.1 }}
                className="group block overflow-hidden border border-stone-200 rounded-3xl bg-white p-5 hover:border-amber-300 hover:shadow-md transition-all duration-300 relative"
              >
                <div className="flex items-start gap-4">
                  {/* Icon Badge */}
                  <div className={`w-12 h-12 rounded-2xl bg-gradient-to-tr ${link.color} flex items-center justify-center text-white shadow-md shadow-stone-100 group-hover:scale-105 transition-transform duration-300`}>
                    <Icon size={22} />
                  </div>
                  
                  {/* Text details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-extrabold text-stone-900 group-hover:text-amber-600 transition-colors">
                        {link.name}
                      </span>
                      <span className="text-[10px] font-bold text-stone-400 group-hover:text-stone-600 transition-colors bg-stone-50 px-2 py-0.5 rounded-lg border border-stone-150">
                        {link.value}
                      </span>
                    </div>
                    <p className="text-xs text-stone-500 mt-1 font-semibold leading-relaxed">
                      {link.desc}
                    </p>
                  </div>
                </div>

                {/* Subtle right chevron on hover */}
                <div className="absolute right-4 bottom-4 opacity-0 group-hover:opacity-100 translate-x-2 group-hover:translate-x-0 transition-all text-amber-500">
                  <Globe size={14} />
                </div>
              </motion.a>
            );
          })}
        </div>
      </div>

      {/* Developer Attribution (Only Large Logo with "DIKEMBANGKAN OLEH") */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.4 }}
        className="flex flex-col items-start pt-8 pb-4 px-1"
      >
        <span className="text-[10px] font-extrabold text-stone-400 uppercase tracking-widest block mb-3">
          DIKEMBANGKAN OLEH
        </span>
        <img 
          src="/logo-januarc.png" 
          alt="Januarc Project Logo" 
          className="h-32 w-auto object-contain"
          style={{ filter: 'invert(1) hue-rotate(180deg)' }}
        />
      </motion.div>

      {/* Minimalist License & Copyright at the very bottom */}
      <div className="text-center pt-8 pb-4 text-[9px] font-extrabold text-stone-400 uppercase tracking-widest">
        © 2026 MoneyPilot. Seluruh Hak Cipta Dilindungi.
      </div>
    </div>
  );
}
