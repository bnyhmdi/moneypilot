import { Outlet, useLocation } from 'react-router-dom';
import { BottomNavbar } from './BottomNavbar';
import { motion, AnimatePresence } from 'framer-motion';

export const AppLayout = () => {
  const location = useLocation();

  return (
    <div className="flex h-screen bg-bg-secondary overflow-hidden">
      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Page content */}
        <main className="flex-1 overflow-y-auto main-content" style={{ paddingBottom: '7rem' }}>
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 12, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.985 }}
              transition={{
                type: 'spring',
                stiffness: 380,
                damping: 32,
              }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Floating iOS Liquid Glass Bottom Dock */}
        <BottomNavbar />
      </div>
    </div>
  );
};
