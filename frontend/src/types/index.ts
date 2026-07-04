// User
export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  phone?: string;
  isEmailVerified?: boolean;
  isPhoneVerified?: boolean;
  createdAt: string;
  updatedAt: string;
}

// Transaction
export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string;
  userId: string;
  type: TransactionType;
  category: string;
  amount: number;
  note?: string;
  transactionDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface TransactionFilters {
  type?: TransactionType;
  category?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// Budget
export interface Budget {
  id: string;
  userId: string;
  category: string;
  monthlyLimit: number;
  currentUsage: number;
  month: number;
  year: number;
  createdAt: string;
  updatedAt: string;
  remaining?: number;
  usagePercent?: number;
}

// Savings Goal
export interface SavingsGoal {
  id: string;
  userId: string;
  title: string;
  description?: string;
  targetAmount: number;
  currentAmount: number;
  targetDate?: string;
  isCompleted: boolean;
  reminderFrequency?: 'none' | 'daily' | 'weekly' | 'monthly';
  reminderLastSent?: string;
  createdAt: string;
  updatedAt: string;
}

// Debt
export type DebtStatus = 'unpaid' | 'partial' | 'paid';

export interface Debt {
  id: string;
  userId: string;
  title: string;
  creditor?: string;
  amount: number;
  paidAmount: number;
  dueDate?: string;
  status: DebtStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// Receivable
export type ReceivableStatus = 'unpaid' | 'partial' | 'paid';

export interface Receivable {
  id: string;
  userId: string;
  borrowerName: string;
  amount: number;
  paidAmount: number;
  dueDate?: string;
  status: ReceivableStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// Subscription
export type BillingCycle = 'monthly' | 'quarterly' | 'yearly';
export type SubscriptionStatus = 'active' | 'cancelled' | 'paused';

export interface Subscription {
  id: string;
  userId: string;
  serviceName: string;
  amount: number;
  billingCycle: BillingCycle;
  renewalDate: string;
  status: SubscriptionStatus;
  category?: string;
  logoUrl?: string;
  createdAt: string;
  updatedAt: string;
}

// Investment
export type AssetType = 'saham' | 'reksa_dana' | 'obligasi' | 'emas' | 'crypto' | 'deposito' | 'lainnya';

export interface Investment {
  id: string;
  userId: string;
  assetType: AssetType;
  assetName: string;
  amount: number;
  purchaseDate: string;
  currentValue: number;
  notes?: string;
  returnAmount?: number;
  returnPercent?: number;
  createdAt: string;
  updatedAt: string;
}

// Notification
export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

// Dashboard
export interface DashboardSummary {
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  totalSavings: number;
  totalInvestments: number;
  totalDebts: number;
  totalReceivables: number;
  healthScore: number;
}

// API Response
export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
}

// Expense
export interface Expense {
  id: string;
  userId: string;
  category: string;
  amount: number;
  note?: string;
  expenseDate: string;
  createdAt: string;
  updatedAt: string;
}
