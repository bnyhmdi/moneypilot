import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import App from './App';
import './index.css';
import { registerSW } from 'virtual:pwa-register';
// PWA Auto-Recovery and Version-Management system
try {
  const APP_VERSION = '1.0.3';
  const savedVersion = localStorage.getItem('app_version');

  if (savedVersion !== APP_VERSION) {
    // 1. Unregister all old service workers
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        for (const registration of registrations) {
          registration.unregister();
        }
      });
    }

    // 2. Delete all browser caches
    if ('caches' in window) {
      caches.keys().then((keys) => {
        for (const key of keys) {
          caches.delete(key);
        }
      });
    }

    // 3. Clear storage but preserve user auth session
    const authSession = localStorage.getItem('moneypilot-auth');
    localStorage.clear();
    if (authSession) {
      localStorage.setItem('moneypilot-auth', authSession);
    }

    // 4. Set current version
    localStorage.setItem('app_version', APP_VERSION);

    // 5. Force reload to fetch fresh assets
    window.location.reload();
  }
} catch (e) {
  console.error('Error running self-recovery update:', e);
  localStorage.clear();
  window.location.reload();
}

// Register PWA service worker
registerSW({ immediate: true });

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 1000 * 60 * 5, // 5 minutes
      refetchOnWindowFocus: false,
    },
  },
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#FFFFFF',
            color: '#0F172A',
            border: '1px solid #E2E8F0',
            borderRadius: '12px',
            boxShadow: '0 8px 24px rgba(15,23,42,0.12)',
            fontSize: '14px',
            fontFamily: 'Inter, sans-serif',
            padding: '12px 16px',
          },
          success: {
            iconTheme: { primary: '#10B981', secondary: '#FFFFFF' },
          },
          error: {
            iconTheme: { primary: '#EF4444', secondary: '#FFFFFF' },
          },
        }}
      />
    </QueryClientProvider>
  </React.StrictMode>
);
