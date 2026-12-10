export type FundType = 'restock' | 'expansion' | 'savings' | 'daily';

export type ActiveTab = 'dashboard' | 'sales' | 'finance' | 'history';

export interface AllocationSettings {
  expansion: number; // default 50%
  savings: number;   // default 30%
  daily: number;     // default 20%
}

export interface SaleAllocation {
  restock: number;
  expansion: number;
  savings: number;
  daily: number;
}

export interface SaleRecord {
  id: string;
  label: string;
  totalCost: number;
  totalRevenue: number;
  netProfit: number;
  allocation: SaleAllocation;
  timestamp: string;
  dateKey: string;
}

export interface ExpenseRecord {
  id: string;
  description: string;
  amount: number;
  fund: FundType;
  timestamp: string;
  dateKey: string;
}

export interface DailySummaryRecord {
  id: string;
  dateKey: string;
  closedAt: string;
  totalRevenue: number;
  totalCost: number;
  netProfit: number;
  allocation: SaleAllocation;
  totalExpenses: number;
  salesCount: number;
  sales: SaleRecord[];
  expenses: ExpenseRecord[];
}

export interface CashBoxes {
  restock: number;
  expansion: number;
  savings: number;
  daily: number;
}

export interface ExpensePreset {
  id: string;
  label: string;
  fund: FundType;
}

export interface PosStoreState {
  version: number;
  shopName: string;
  defaultCostPercent: number;
  activeSales: SaleRecord[];
  activeExpenses: ExpenseRecord[];
  cashBoxes: CashBoxes;
  allocationSettings: AllocationSettings;
  history: DailySummaryRecord[];
}
