import { useEffect, useState } from 'react';
import {
  History,
  LayoutDashboard,
  PieChart,
  ShoppingCart,
} from 'lucide-react';
import { ConfirmModal } from './components/ConfirmModal';
import { DashboardTab } from './components/DashboardTab';
import { FinanceTab } from './components/FinanceTab';
import { HistoryTab } from './components/HistoryTab';
import { SalesTab } from './components/SalesTab';
import {
  ActiveTab,
  AllocationSettings,
  CashBoxes,
  DailySummaryRecord,
  ExpenseRecord,
  PosStoreState,
  SaleRecord,
} from './types';
import {
  createInitialState,
  formatKyat,
  getTodayDateKey,
  loadPosState,
  savePosState,
} from './utils/posUtils';

interface ConfirmDialogState {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  variant: 'danger' | 'primary';
  onConfirm: () => void;
}

const NAV_ITEMS: Array<{
  id: ActiveTab;
  label: string;
  shortLabel: string;
  icon: typeof LayoutDashboard;
}> = [
  {
    id: 'dashboard',
    label: 'ပင်မစာမျက်နှာ',
    shortLabel: 'ပင်မ',
    icon: LayoutDashboard,
  },
  {
    id: 'sales',
    label: 'ရောင်းရငွေ ထည့်ခွဲရန်',
    shortLabel: 'ငွေသွင်း/ခွဲ',
    icon: ShoppingCart,
  },
  {
    id: 'finance',
    label: 'ငွေကြေးခွဲဝေမှုနှင့် အသုံးစရိတ်',
    shortLabel: 'ခွဲဝေ/သုံး',
    icon: PieChart,
  },
  {
    id: 'history',
    label: 'မှတ်တမ်းဟောင်းနှင့် Backup',
    shortLabel: 'မှတ်တမ်း',
    icon: History,
  },
];

export default function App() {
  const [state, setState] = useState<PosStoreState>(() => loadPosState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [confirmState, setConfirmState] = useState<ConfirmDialogState>({
    isOpen: false,
    title: '',
    message: '',
    confirmLabel: 'အတည်ပြုမည်',
    variant: 'danger',
    onConfirm: () => {},
  });

  useEffect(() => {
    savePosState(state);
  }, [state]);

  const closeConfirm = () => {
    setConfirmState((prev) => ({ ...prev, isOpen: false }));
  };

  // Add Sale -> updates activeSales and cashBoxes atomically
  const handleAddSale = (sale: SaleRecord) => {
    setState((prev) => ({
      ...prev,
      activeSales: [sale, ...prev.activeSales],
      cashBoxes: {
        restock: prev.cashBoxes.restock + sale.allocation.restock,
        expansion: prev.cashBoxes.expansion + sale.allocation.expansion,
        savings: prev.cashBoxes.savings + sale.allocation.savings,
        daily: prev.cashBoxes.daily + sale.allocation.daily,
      },
    }));
  };

  // Update Active Sale -> applies allocation delta to cashBoxes
  const handleUpdateSale = (oldSale: SaleRecord, updatedSale: SaleRecord) => {
    setState((prev) => ({
      ...prev,
      activeSales: prev.activeSales.map((s) => (s.id === oldSale.id ? updatedSale : s)),
      cashBoxes: {
        restock:
          prev.cashBoxes.restock +
          (updatedSale.allocation.restock - oldSale.allocation.restock),
        expansion:
          prev.cashBoxes.expansion +
          (updatedSale.allocation.expansion - oldSale.allocation.expansion),
        savings:
          prev.cashBoxes.savings +
          (updatedSale.allocation.savings - oldSale.allocation.savings),
        daily:
          prev.cashBoxes.daily +
          (updatedSale.allocation.daily - oldSale.allocation.daily),
      },
    }));
  };

  // Delete Sale -> confirmation, then reverse from cashBoxes
  const handleDeleteSale = (sale: SaleRecord) => {
    setConfirmState({
      isOpen: true,
      title: 'ရောင်းရငွေ မှတ်တမ်းဖျက်မည်လား',
      message: `"${sale.label}" (${formatKyat(sale.totalRevenue)}) စာရင်းကို ဖျက်လိုက်ပါက သက်ဆိုင်ရာ ငွေဘူးများထဲမှလည်း ပြန်လည်နုတ်ယူသွားပါမည်။`,
      confirmLabel: 'ဖျက်မည်',
      variant: 'danger',
      onConfirm: () => {
        setState((prev) => ({
          ...prev,
          activeSales: prev.activeSales.filter((s) => s.id !== sale.id),
          cashBoxes: {
            restock: prev.cashBoxes.restock - sale.allocation.restock,
            expansion: prev.cashBoxes.expansion - sale.allocation.expansion,
            savings: prev.cashBoxes.savings - sale.allocation.savings,
            daily: prev.cashBoxes.daily - sale.allocation.daily,
          },
        }));
        closeConfirm();
      },
    });
  };

  // Add Expense -> deducts from selected fund
  const handleAddExpense = (expense: ExpenseRecord) => {
    setState((prev) => ({
      ...prev,
      activeExpenses: [expense, ...prev.activeExpenses],
      cashBoxes: {
        ...prev.cashBoxes,
        [expense.fund]: prev.cashBoxes[expense.fund] - expense.amount,
      },
    }));
  };

  // Update Active Expense -> refunds old and deducts new
  const handleUpdateExpense = (oldExp: ExpenseRecord, updatedExp: ExpenseRecord) => {
    setState((prev) => {
      const nextBoxes = { ...prev.cashBoxes };
      nextBoxes[oldExp.fund] += oldExp.amount;
      nextBoxes[updatedExp.fund] -= updatedExp.amount;
      return {
        ...prev,
        activeExpenses: prev.activeExpenses.map((e) =>
          e.id === oldExp.id ? updatedExp : e
        ),
        cashBoxes: nextBoxes,
      };
    });
  };

  // Delete Expense -> confirmation, then refunds back to fund
  const handleDeleteExpense = (expense: ExpenseRecord) => {
    setConfirmState({
      isOpen: true,
      title: 'အသုံးစရိတ် ဖျက်မည်လား',
      message: `"${expense.description}" (${formatKyat(expense.amount)}) ကို ဖျက်လိုက်ပါက ငွေပမာဏကို သက်ဆိုင်ရာ ငွေဘူးထဲသို့ ပြန်လည်ပေါင်းထည့်ပေးပါမည်။`,
      confirmLabel: 'ဖျက်မည်',
      variant: 'danger',
      onConfirm: () => {
        setState((prev) => ({
          ...prev,
          activeExpenses: prev.activeExpenses.filter((e) => e.id !== expense.id),
          cashBoxes: {
            ...prev.cashBoxes,
            [expense.fund]: prev.cashBoxes[expense.fund] + expense.amount,
          },
        }));
        closeConfirm();
      },
    });
  };

  // Close Day -> archive today's activeSales and activeExpenses into history, keep cashBoxes intact
  const handleCloseDay = () => {
    const todayRev = state.activeSales.reduce((s, r) => s + r.totalRevenue, 0);
    setConfirmState({
      isOpen: true,
      title: 'ယနေ့စာရင်း ပိတ်သိမ်းမည်လား',
      message: `ယနေ့ ရောင်းရငွေ ${formatKyat(todayRev)} နှင့် မှတ်တမ်းများကို မှတ်တမ်းဟောင်းထဲသို့ သိမ်းဆည်းပြီး ယနေ့စာရင်းမျက်နှာပြင်ကို ရှင်းလင်းပါမည်။ ငွေဘူးလက်ကျန်များ မပျောက်ပျက်ဘဲ ဆက်လက်တည်ရှိနေပါမည်။`,
      confirmLabel: 'ပိတ်သိမ်းမည်',
      variant: 'primary',
      onConfirm: () => {
        setState((prev) => {
          const todayKey = getTodayDateKey();
          const totalRevenue = prev.activeSales.reduce((s, r) => s + r.totalRevenue, 0);
          const totalCost = prev.activeSales.reduce((s, r) => s + r.totalCost, 0);
          const netProfit = totalRevenue - totalCost;
          const totalExpenses = prev.activeExpenses.reduce((s, e) => s + e.amount, 0);
          const allocation = prev.activeSales.reduce(
            (acc, r) => ({
              restock: acc.restock + r.allocation.restock,
              expansion: acc.expansion + r.allocation.expansion,
              savings: acc.savings + r.allocation.savings,
              daily: acc.daily + r.allocation.daily,
            }),
            { restock: 0, expansion: 0, savings: 0, daily: 0 }
          );

          const existingIdx = prev.history.findIndex((h) => h.dateKey === todayKey);
          let nextHistory: DailySummaryRecord[];

          if (existingIdx >= 0) {
            const existing = prev.history[existingIdx];
            const merged: DailySummaryRecord = {
              ...existing,
              closedAt: new Date().toISOString(),
              totalRevenue: existing.totalRevenue + totalRevenue,
              totalCost: existing.totalCost + totalCost,
              netProfit: existing.netProfit + netProfit,
              totalExpenses: existing.totalExpenses + totalExpenses,
              salesCount: existing.salesCount + prev.activeSales.length,
              allocation: {
                restock: existing.allocation.restock + allocation.restock,
                expansion: existing.allocation.expansion + allocation.expansion,
                savings: existing.allocation.savings + allocation.savings,
                daily: existing.allocation.daily + allocation.daily,
              },
              sales: [...prev.activeSales, ...existing.sales],
              expenses: [...prev.activeExpenses, ...existing.expenses],
            };
            nextHistory = prev.history.map((h, i) => (i === existingIdx ? merged : h));
          } else {
            const newSummary: DailySummaryRecord = {
              id: `${todayKey}-${Date.now()}`,
              dateKey: todayKey,
              closedAt: new Date().toISOString(),
              totalRevenue,
              totalCost,
              netProfit,
              allocation,
              totalExpenses,
              salesCount: prev.activeSales.length,
              sales: [...prev.activeSales],
              expenses: [...prev.activeExpenses],
            };
            nextHistory = [newSummary, ...prev.history];
          }

          return {
            ...prev,
            activeSales: [],
            activeExpenses: [],
            history: nextHistory,
          };
        });
        closeConfirm();
      },
    });
  };

  // Reset Today -> clear activeSales & activeExpenses and reverse their cashBox impact
  const handleResetDay = () => {
    setConfirmState({
      isOpen: true,
      title: 'ယနေ့စာရင်း ဖျက်၍ ပြန်စမည်လား',
      message:
        'ယနေ့ သွင်းထားသော အရောင်းနှင့် အသုံးစရိတ်များအားလုံးကို ဖျက်သိမ်းပြီး ယနေ့ဝင်/ထွက်ငွေများကို ငွေဘူးများထဲမှ ပြန်နုတ်ပေးပါမည်။ ဤလုပ်ဆောင်ချက်ကို နောက်ပြန်ပြင်၍မရပါ။',
      confirmLabel: 'ဖျက်၍ ပြန်စမည်',
      variant: 'danger',
      onConfirm: () => {
        setState((prev) => {
          const revAlloc = prev.activeSales.reduce(
            (acc, r) => ({
              restock: acc.restock + r.allocation.restock,
              expansion: acc.expansion + r.allocation.expansion,
              savings: acc.savings + r.allocation.savings,
              daily: acc.daily + r.allocation.daily,
            }),
            { restock: 0, expansion: 0, savings: 0, daily: 0 }
          );
          const expRefund = prev.activeExpenses.reduce(
            (acc, e) => ({
              ...acc,
              [e.fund]: acc[e.fund] + e.amount,
            }),
            { restock: 0, expansion: 0, savings: 0, daily: 0 }
          );

          return {
            ...prev,
            activeSales: [],
            activeExpenses: [],
            cashBoxes: {
              restock: prev.cashBoxes.restock - revAlloc.restock + expRefund.restock,
              expansion: prev.cashBoxes.expansion - revAlloc.expansion + expRefund.expansion,
              savings: prev.cashBoxes.savings - revAlloc.savings + expRefund.savings,
              daily: prev.cashBoxes.daily - revAlloc.daily + expRefund.daily,
            },
          };
        });
        closeConfirm();
      },
    });
  };

  const handleUpdateAllocation = (next: AllocationSettings) => {
    setState((prev) => ({
      ...prev,
      allocationSettings: next,
    }));
  };

  const handleUpdateCashBoxes = (next: CashBoxes) => {
    setState((prev) => ({
      ...prev,
      cashBoxes: next,
    }));
  };

  const handleUpdateDefaultCostPercent = (pct: number) => {
    setState((prev) => ({
      ...prev,
      defaultCostPercent: pct,
    }));
  };

  const handleUpdateShopName = (name: string) => {
    setState((prev) => ({ ...prev, shopName: name }));
  };

  const handleUpdateHistoryDay = (
    updatedDay: DailySummaryRecord,
    cashBoxDelta: Partial<CashBoxes>
  ) => {
    setState((prev) => ({
      ...prev,
      history: prev.history.map((h) => (h.id === updatedDay.id ? updatedDay : h)),
      cashBoxes: {
        restock: prev.cashBoxes.restock + (cashBoxDelta.restock || 0),
        expansion: prev.cashBoxes.expansion + (cashBoxDelta.expansion || 0),
        savings: prev.cashBoxes.savings + (cashBoxDelta.savings || 0),
        daily: prev.cashBoxes.daily + (cashBoxDelta.daily || 0),
      },
    }));
  };

  const handleDeleteHistoryDay = (day: DailySummaryRecord) => {
    setConfirmState({
      isOpen: true,
      title: 'မှတ်တမ်းဟောင်း ဖျက်မည်လား',
      message: `${day.dateKey} နေ့စွဲပါ စာရင်းချုပ်မှတ်တမ်းကို ဖျက်သိမ်းပါမည်။ (လက်ရှိ ငွေဘူးလက်ကျန်များကို ထိခိုက်မည်မဟုတ်ပါ။)`,
      confirmLabel: 'ဖျက်မည်',
      variant: 'danger',
      onConfirm: () => {
        setState((prev) => ({
          ...prev,
          history: prev.history.filter((h) => h.id !== day.id),
        }));
        closeConfirm();
      },
    });
  };

  const handleImportState = (imported: PosStoreState) => {
    setConfirmState({
      isOpen: true,
      title: 'Backup ဒေတာ ပြန်သွင်းမည်လား',
      message:
        'ရွေးချယ်ထားသော Backup ဖိုင်ထဲမှ စာရင်းများဖြင့် လက်ရှိစက်ထဲရှိ စာရင်းများကို အစားထိုးပါမည်။ သေချာပါသလား။',
      confirmLabel: 'အစားထိုးသွင်းမည်',
      variant: 'primary',
      onConfirm: () => {
        setState({
          ...createInitialState(),
          ...imported,
        });
        closeConfirm();
      },
    });
  };

  const handleClearAllData = () => {
    setConfirmState({
      isOpen: true,
      title: 'စနစ်တစ်ခုလုံး ရှင်းလင်းမည်လား',
      message:
        'အရောင်းမှတ်တမ်းများ၊ ငွေဘူးလက်ကျန်များနှင့် မှတ်တမ်းဟောင်းများအားလုံးကို အပြီးတိုင် ဖျက်သိမ်းပါမည်။ မဖျက်မီ Backup (Export JSON) သိမ်းထားရန် အကြံပြုပါသည်။',
      confirmLabel: 'အားလုံးဖျက်မည်',
      variant: 'danger',
      onConfirm: () => {
        setState(createInitialState());
        closeConfirm();
      },
    });
  };

  const currentTabTitle = NAV_ITEMS.find((t) => t.id === activeTab)?.label ?? '';
  const todayNetProfit = state.activeSales.reduce((s, r) => s + r.netProfit, 0);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-white border-r border-slate-200 p-5 justify-between">
        <div>
          <div className="pb-5 border-b border-slate-100">
            <h1 className="text-lg font-bold text-slate-900 leading-snug">
              {state.shopName}
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              စာရေးကိရိယာနှင့် မိတ္တူဆိုင် POS
            </p>
          </div>

          <nav className="mt-5 space-y-1.5" aria-label="ပင်မမီနူး">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full min-h-[48px] px-3.5 py-3 rounded-xl text-left text-sm font-semibold flex items-center gap-3 transition-colors ${
                    isActive
                      ? 'bg-teal-700 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Desktop Sidebar Footer Summary */}
        <div className="pt-4 border-t border-slate-100">
          <p className="text-xs text-slate-500">ယနေ့ အသားတင်အမြတ်</p>
          <p
            className={`mt-1 text-lg font-bold font-num tabular-nums ${
              todayNetProfit < 0 ? 'text-red-600' : 'text-teal-700'
            }`}
          >
            {formatKyat(todayNetProfit)}
          </p>
        </div>
      </aside>

      {/* Mobile Compact Top Header (<= 56px, well within 15% sticky budget) */}
      <header className="lg:hidden sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 flex items-center justify-between gap-4">
        <h1 className="text-base font-bold text-slate-900 truncate">
          {currentTabTitle}
        </h1>
        <span className="text-xs font-num font-bold text-teal-700 whitespace-nowrap shrink-0">
          မြတ် {formatKyat(todayNetProfit)}
        </span>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 px-4 py-5 sm:px-6 lg:px-8 lg:py-8 pb-24 lg:pb-10">
        <div className="max-w-6xl mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardTab
              shopName={state.shopName}
              activeSales={state.activeSales}
              activeExpenses={state.activeExpenses}
              cashBoxes={state.cashBoxes}
              allocationSettings={state.allocationSettings}
              history={state.history}
              onGoToSales={() => setActiveTab('sales')}
              onCloseDay={handleCloseDay}
              onResetDay={handleResetDay}
              onUpdateCashBoxes={handleUpdateCashBoxes}
            />
          )}

          {activeTab === 'sales' && (
            <SalesTab
              activeSales={state.activeSales}
              allocationSettings={state.allocationSettings}
              defaultCostPercent={state.defaultCostPercent}
              onUpdateDefaultCostPercent={handleUpdateDefaultCostPercent}
              onAddSale={handleAddSale}
              onUpdateSale={handleUpdateSale}
              onDeleteSale={handleDeleteSale}
            />
          )}

          {activeTab === 'finance' && (
            <FinanceTab
              allocationSettings={state.allocationSettings}
              defaultCostPercent={state.defaultCostPercent}
              cashBoxes={state.cashBoxes}
              activeExpenses={state.activeExpenses}
              onUpdateAllocation={handleUpdateAllocation}
              onAddExpense={handleAddExpense}
              onUpdateExpense={handleUpdateExpense}
              onDeleteExpense={handleDeleteExpense}
            />
          )}

          {activeTab === 'history' && (
            <HistoryTab
              state={state}
              allocationSettings={state.allocationSettings}
              defaultCostPercent={state.defaultCostPercent}
              onUpdateShopName={handleUpdateShopName}
              onDeleteHistoryDay={handleDeleteHistoryDay}
              onUpdateHistoryDay={handleUpdateHistoryDay}
              onImportState={handleImportState}
              onClearAllData={handleClearAllData}
            />
          )}
        </div>
      </main>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
        aria-label="မိုဘိုင်း မီနူး"
      >
        <div className="grid grid-cols-4 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] px-1 transition-colors ${
                  isActive ? 'text-teal-700' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : ''}`} />
                <span className="text-[11px] font-semibold leading-none whitespace-nowrap">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Global Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmState.isOpen}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        variant={confirmState.variant}
        onConfirm={confirmState.onConfirm}
        onCancel={closeConfirm}
      />
    </div>
  );
}
