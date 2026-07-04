import { Outlet, useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';
import { BottomNavbar } from './BottomNavbar';
import { motion } from 'framer-motion';

export const AppLayout = () => {
  const location = useLocation();

  return (
    <div className="flex h-screen bg-bg-secondary overflow-hidden">
      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Navbar */}
        <Navbar />

        {/* Page content */}
        <main className="flex-1 overflow-y-auto main-content" style={{ paddingBottom: '7rem' }}>
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
          >
            <Outlet />
          </motion.div>
        </main>

        {/* Floating iOS Liquid Glass Bottom Dock */}
        <BottomNavbar />
      </div>
    </div>
  );
};
