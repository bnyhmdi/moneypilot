import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { useAuthStore } from './store/authStore';
import { AppLayout } from './components/layout/AppLayout';
import { LoadingScreen } from './components/ui/LoadingScreen';
import { useEffect, useState, lazy, Suspense } from 'react';

// Auth pages (lazy loaded)
const LoginPage = lazy(() => import('./pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./pages/auth/ResetPasswordPage'));

// App pages (lazy loaded)
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const TransactionsPage = lazy(() => import('./pages/TransactionsPage'));
const BudgetsPage = lazy(() => import('./pages/BudgetsPage'));
const SavingsPage = lazy(() => import('./pages/SavingsPage'));
const DebtsPage = lazy(() => import('./pages/DebtsPage'));
const InvestmentsPage = lazy(() => import('./pages/InvestmentsPage'));
const SubscriptionsPage = lazy(() => import('./pages/SubscriptionsPage'));
const CalendarPage = lazy(() => import('./pages/CalendarPage'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'));
const AIInsightPage = lazy(() => import('./pages/AIInsightPage'));
const ReportsPage = lazy(() => import('./pages/ReportsPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const ExpensesPage = lazy(() => import('./pages/ExpensesPage'));
const HelpPage = lazy(() => import('./pages/HelpPage'));
const NewsPage = lazy(() => import('./pages/NewsPage'));

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

const PublicRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated } = useAuthStore();
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
};

export default function App() {
  const [loading, setLoading] = useState(() => {
    const lastLoad = localStorage.getItem('last_load_time');
    if (lastLoad) {
      const diff = Date.now() - Number(lastLoad);
      if (diff < 60 * 60 * 1000) {
        return false;
      }
    }
    return true;
  });

  useEffect(() => {
    if (loading) {
      const timer = setTimeout(() => {
        setLoading(false);
        localStorage.setItem('last_load_time', Date.now().toString());
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [loading]);

  if (loading) return <LoadingScreen />;

  return (
    <BrowserRouter>
      <AnimatePresence mode="wait">
        <Suspense fallback={null}>
          <Routes>
            {/* Public routes */}
            <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
            <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
            <Route path="/forgot-password" element={<PublicRoute><ForgotPasswordPage /></PublicRoute>} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            {/* Protected routes */}
            <Route path="/" element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="transactions" element={<TransactionsPage />} />
              <Route path="budgets" element={<BudgetsPage />} />
              <Route path="savings" element={<SavingsPage />} />
              <Route path="debts" element={<DebtsPage />} />
              <Route path="investments" element={<InvestmentsPage />} />
              <Route path="subscriptions" element={<SubscriptionsPage />} />
              <Route path="calendar" element={<CalendarPage />} />
              <Route path="analytics" element={<AnalyticsPage />} />
              <Route path="ai-insight" element={<AIInsightPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="expenses" element={<ExpensesPage />} />
              <Route path="help" element={<HelpPage />} />
              <Route path="news" element={<NewsPage />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </Suspense>
      </AnimatePresence>
    </BrowserRouter>
  );
}
