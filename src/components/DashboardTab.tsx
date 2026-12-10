import React, { useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowLeftRight,
  ArrowRight,
  Banknote,
  CheckCircle2,
  Edit3,
  Info,
  Minus,
  Plus,
  PlusCircle,
  RotateCcw,
  Wallet,
  X,
} from 'lucide-react';
import {
  AllocationSettings,
  CashBoxes,
  DailySummaryRecord,
  ExpenseRecord,
  FundType,
  SaleRecord,
} from '../types';
import {
  FUND_LABELS,
  buildShopInsights,
  formatKyat,
  formatMyanmarDate,
  formatTime,
  getTodayDateKey,
} from '../utils/posUtils';

interface DashboardTabProps {
  shopName: string;
  activeSales: SaleRecord[];
  activeExpenses: ExpenseRecord[];
  cashBoxes: CashBoxes;
  allocationSettings: AllocationSettings;
  history: DailySummaryRecord[];
  onGoToSales: () => void;
  onCloseDay: () => void;
  onResetDay: () => void;
  onUpdateCashBoxes: (next: CashBoxes) => void;
}

export const DashboardTab: React.FC<DashboardTabProps> = ({
  shopName,
  activeSales,
  activeExpenses,
  cashBoxes,
  allocationSettings,
  history,
  onGoToSales,
  onCloseDay,
  onResetDay,
  onUpdateCashBoxes,
}) => {
  const [editingBoxes, setEditingBoxes] = useState(false);
  const [draftBoxes, setDraftBoxes] = useState<CashBoxes>(cashBoxes);

  // Inter-box transfer modal
  const [showTransfer, setShowTransfer] = useState(false);
  const [fromFund, setFromFund] = useState<FundType>('savings');
  const [toFund, setToFund] = useState<FundType>('daily');
  const [transferAmountStr, setTransferAmountStr] = useState('');
  const [transferError, setTransferError] = useState('');

  const todayRevenue = activeSales.reduce((sum, s) => sum + s.totalRevenue, 0);
  const todayCost = activeSales.reduce((sum, s) => sum + s.totalCost, 0);
  const todayProfit = todayRevenue - todayCost;
  const todayExpenses = activeExpenses.reduce((sum, e) => sum + e.amount, 0);

  const todayAllocated = activeSales.reduce(
    (acc, s) => ({
      expansion: acc.expansion + s.allocation.expansion,
      savings: acc.savings + s.allocation.savings,
      daily: acc.daily + s.allocation.daily,
    }),
    { expansion: 0, savings: 0, daily: 0 }
  );

  const totalCashOnHand =
    cashBoxes.restock + cashBoxes.expansion + cashBoxes.savings + cashBoxes.daily;

  const insights = buildShopInsights(todayRevenue, todayProfit, cashBoxes, history);

  const openEditBoxes = () => {
    setDraftBoxes({ ...cashBoxes });
    setEditingBoxes(true);
  };

  const handleSaveBoxes = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateCashBoxes({
      restock: Number(draftBoxes.restock) || 0,
      expansion: Number(draftBoxes.expansion) || 0,
      savings: Number(draftBoxes.savings) || 0,
      daily: Number(draftBoxes.daily) || 0,
    });
    setEditingBoxes(false);
  };

  const handleTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.round(Number(transferAmountStr) || 0);
    if (fromFund === toFund) {
      setTransferError('ပေးပို့မည့်ဘူးနှင့် လက်ခံမည့်ဘူး မတူညီရပါ။');
      return;
    }
    if (amt <= 0) {
      setTransferError('လွှဲပြောင်းမည့် ငွေပမာဏကို မှန်ကန်စွာ ထည့်ပါ။');
      return;
    }
    onUpdateCashBoxes({
      ...cashBoxes,
      [fromFund]: cashBoxes[fromFund] - amt,
      [toFund]: cashBoxes[toFund] + amt,
    });
    setTransferAmountStr('');
    setTransferError('');
    setShowTransfer(false);
  };

  const todayDateLabel = formatMyanmarDate(getTodayDateKey());
  const fundKeys: FundType[] = ['restock', 'expansion', 'savings', 'daily'];

  return (
    <div className="space-y-6">
      {/* Header Banner Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-5">
        <div>
          <p className="text-xs font-medium text-slate-500">
            {todayDateLabel} · ယနေ့စာရင်းချုပ်
          </p>
          <h2 className="mt-1 text-xl sm:text-2xl font-bold text-slate-900 text-balance">
            {shopName}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            ယနေ့ ငွေသွင်း <span className="font-num font-semibold text-slate-900">{activeSales.length}</span> ကြိမ်
            {' · '}
            အသုံးစရိတ် <span className="font-num font-semibold text-slate-900">{activeExpenses.length}</span> ကြိမ်
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onGoToSales}
            className="min-h-[48px] flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-teal-700 text-white font-semibold text-sm hover:bg-teal-800 active:scale-[0.98] transition-all whitespace-nowrap"
          >
            <PlusCircle className="w-4 h-4 shrink-0" />
            <span>ရောင်းရငွေ ထည့်ခွဲမည်</span>
          </button>
        </div>
      </div>

      {/* 4 Today Summary Cards */}
      <section aria-label="ယနေ့ ငွေစာရင်း အကျဉ်းချုပ်">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-slate-600">
                စုစုပေါင်း ရောင်းရငွေ
              </span>
              <Banknote className="w-4 h-4 text-teal-700 shrink-0" />
            </div>
            <div className="mt-3">
              <p className="text-2xl font-bold text-slate-900 font-num tabular-nums">
                {formatKyat(todayRevenue)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                ယနေ့ ထည့်သွင်းထားသည့် ရောင်းရငွေ
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-slate-600">
                ပစ္စည်းအရင်း စုစုပေါင်း
              </span>
              <Archive className="w-4 h-4 text-slate-500 shrink-0" />
            </div>
            <div className="mt-3">
              <p className="text-2xl font-bold text-slate-900 font-num tabular-nums">
                {formatKyat(todayCost)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                အရင်းဘူးသို့ အလိုအလျောက် ခွဲထည့်ပြီး
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-slate-600">
                အသားတင် အမြတ်
              </span>
              <Wallet className="w-4 h-4 text-teal-700 shrink-0" />
            </div>
            <div className="mt-3">
              <p
                className={`text-2xl font-bold font-num tabular-nums ${
                  todayProfit < 0 ? 'text-red-600' : 'text-teal-700'
                }`}
              >
                {formatKyat(todayProfit)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                ရောင်းရငွေ − ပစ္စည်းအရင်း
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-slate-600">
                ယနေ့ အမြတ်ခွဲဝေမှု
              </span>
              <span className="text-xs font-num text-slate-500">
                {allocationSettings.expansion}/{allocationSettings.savings}/{allocationSettings.daily}%
              </span>
            </div>
            <div className="mt-3 space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600">
                  ဆိုင်တိုးချဲ့ ({allocationSettings.expansion}%)
                </span>
                <span className="font-semibold text-slate-900 font-num tabular-nums">
                  {formatKyat(todayAllocated.expansion)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600">
                  အနာဂတ်စုငွေ ({allocationSettings.savings}%)
                </span>
                <span className="font-semibold text-slate-900 font-num tabular-nums">
                  {formatKyat(todayAllocated.savings)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600">
                  နေ့စဉ်သုံး ({allocationSettings.daily}%)
                </span>
                <span className="font-semibold text-slate-900 font-num tabular-nums">
                  {formatKyat(todayAllocated.daily)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Smart Shop Financial Insights */}
      {insights.length > 0 && (
        <section
          aria-label="ငွေစာရင်း အကြံပြုချက်များ"
          className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
        >
          <h3 className="text-sm font-bold text-slate-900">
            ဆိုင်ငွေစာရင်း အကြံပြုချက်နှင့် သတိပေးချက်
          </h3>
          <div className="divide-y divide-slate-100">
            {insights.map((ins) => (
              <div key={ins.id} className="py-2.5 first:pt-0 last:pb-0 flex items-start gap-3">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                    ins.level === 'warning'
                      ? 'bg-amber-50 text-amber-700'
                      : ins.level === 'good'
                        ? 'bg-teal-50 text-teal-700'
                        : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {ins.level === 'warning' ? (
                    <AlertTriangle className="w-4 h-4" />
                  ) : ins.level === 'good' ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <Info className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">{ins.title}</p>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{ins.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Day Closing / Reset Actions */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            နေ့စဉ်စာရင်း ပိတ်သိမ်းခြင်းနှင့် ပြန်စခြင်း
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            ဆိုင်ပိတ်ချိန်တွင် ယနေ့စာရင်းကို မှတ်တမ်းဟောင်းထဲသို့ သိမ်းဆည်းပြီး နောက်တစ်နေ့အတွက် ရှင်းလင်းနိုင်ပါသည်။
            {todayExpenses > 0 && (
              <>
                {' '}
                (ယနေ့ အသုံးစရိတ်: <span className="font-num font-semibold text-red-600">{formatKyat(todayExpenses)}</span>)
              </>
            )}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onCloseDay}
            disabled={activeSales.length === 0 && activeExpenses.length === 0}
            className="min-h-[48px] px-5 py-3 rounded-xl bg-slate-900 text-white font-semibold text-sm hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Archive className="w-4 h-4 shrink-0" />
            <span>ယနေ့စာရင်း ပိတ်သိမ်းမည်</span>
          </button>

          <button
            type="button"
            onClick={onResetDay}
            disabled={activeSales.length === 0 && activeExpenses.length === 0}
            className="min-h-[48px] px-4 py-3 rounded-xl border border-slate-200 bg-white text-slate-700 font-medium text-sm hover:bg-red-50 hover:text-red-700 hover:border-red-200 disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span>ယနေ့စာရင်း ပြန်စမည်</span>
          </button>
        </div>
      </div>

      {/* Current Cash Box Balances */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              လက်ရှိ ငွေဘူးလက်ကျန်များ
            </h3>
            <p className="text-sm text-slate-600 mt-0.5">
              စုစုပေါင်း လက်ကျန်ငွေ:{' '}
              <span className="font-num font-bold text-teal-700">
                {formatKyat(totalCashOnHand)}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setTransferError('');
                setShowTransfer(true);
              }}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-medium text-sm hover:bg-slate-50 active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <ArrowLeftRight className="w-4 h-4 shrink-0" />
              <span>ဘူးချင်းလွှဲမည်</span>
            </button>

            <button
              type="button"
              onClick={openEditBoxes}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-medium text-sm hover:bg-slate-50 active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Edit3 className="w-4 h-4 shrink-0" />
              <span>လက်ကျန်ငွေ ညှိမည်</span>
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {fundKeys.map((key) => {
            const meta = FUND_LABELS[key];
            const val = cashBoxes[key];
            return (
              <div
                key={key}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">{meta.title}</p>
                  <p className="text-xs text-slate-500 mt-1">{meta.subtitle}</p>
                </div>
                <p
                  className={`mt-4 text-xl font-bold font-num tabular-nums ${
                    val < 0 ? 'text-red-600' : 'text-slate-900'
                  }`}
                >
                  {formatKyat(val)}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent Today Revenue Entries */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5">
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-100">
          <h3 className="text-base font-bold text-slate-900">
            ယနေ့ ခွဲဝေထည့်သွင်းမှုများ
          </h3>
          <button
            type="button"
            onClick={onGoToSales}
            className="min-h-[40px] px-3 py-1.5 text-sm font-medium text-teal-700 hover:text-teal-800 inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>အားလုံးကြည့်ရန်</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {activeSales.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm text-slate-500">
              ယနေ့အတွက် ရောင်းရငွေ စာရင်းမသွင်းရသေးပါ။
            </p>
            <button
              type="button"
              onClick={onGoToSales}
              className="mt-3 min-h-[44px] px-5 py-2.5 rounded-xl bg-teal-50 text-teal-800 font-semibold text-sm hover:bg-teal-100 transition-colors"
            >
              ဒီနေ့ ရောင်းရငွေ ထည့်ခွဲမည်
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {activeSales.slice(0, 5).map((sale) => (
              <div
                key={sale.id}
                className="py-3.5 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {sale.label}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 font-num">
                    အရင်း {formatKyat(sale.totalCost)} · {formatTime(sale.timestamp)}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-bold text-slate-900 font-num tabular-nums">
                    {formatKyat(sale.totalRevenue)}
                  </p>
                  <p className="text-xs text-teal-700 font-num tabular-nums">
                    မြတ် {formatKyat(sale.netProfit)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Cash Box Adjustment Modal */}
      {editingBoxes && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-boxes-title"
        >
          <form
            onSubmit={handleSaveBoxes}
            className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-xl p-6 pb-8 sm:pb-6"
          >
            <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-4 sm:hidden" />
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-100">
              <h3 id="edit-boxes-title" className="text-lg font-bold text-slate-900">
                ငွေဘူးလက်ကျန်များ ညှိနှိုင်းရန်
              </h3>
              <button
                type="button"
                onClick={() => setEditingBoxes(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                aria-label="ပိတ်မည်"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="mt-3 text-xs text-slate-600">
              ဆိုင်စဖွင့်ချိန်တွင် ရှိပြီးသား မူလလက်ကျန်ငွေများ သို့မဟုတ် ပြင်ဆင်လိုသည့် ငွေဘူးပမာဏကို ထည့်သွင်းနိုင်ပါသည်။
            </p>

            <div className="mt-4 space-y-4">
              {fundKeys.map((key) => (
                <div key={key} className="space-y-1.5">
                  <label className="block text-sm font-medium text-slate-700">
                    {FUND_LABELS[key].title} (ကျပ်)
                  </label>
                  <input
                    type="number"
                    value={draftBoxes[key]}
                    onChange={(e) =>
                      setDraftBoxes((prev) => ({
                        ...prev,
                        [key]: Number(e.target.value),
                      }))
                    }
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 font-num font-bold text-base focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                  <div className="grid grid-cols-4 gap-1.5">
                    {[-10000, -1000, 1000, 10000].map((delta) => (
                      <button
                        key={delta}
                        type="button"
                        onClick={() =>
                          setDraftBoxes((prev) => ({
                            ...prev,
                            [key]: prev[key] + delta,
                          }))
                        }
                        className={`min-h-[38px] px-1.5 py-1.5 rounded-lg border text-xs font-num font-bold inline-flex items-center justify-center gap-0.5 active:scale-[0.97] ${
                          delta < 0
                            ? 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-red-50 hover:text-red-700'
                            : 'border-slate-200 bg-teal-50 text-teal-800 hover:bg-teal-100'
                        }`}
                      >
                        {delta < 0 ? (
                          <Minus className="w-3 h-3" />
                        ) : (
                          <Plus className="w-3 h-3" />
                        )}
                        <span>{Math.abs(delta).toLocaleString('en-US')}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setEditingBoxes(false)}
                className="min-h-[48px] px-4 py-3 rounded-xl border border-slate-200 bg-white text-slate-700 font-medium text-sm hover:bg-slate-50"
              >
                မလုပ်တော့ပါ
              </button>
              <button
                type="submit"
                className="min-h-[48px] px-4 py-3 rounded-xl bg-teal-700 text-white font-semibold text-sm hover:bg-teal-800"
              >
                သိမ်းဆည်းမည်
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Inter-Box Transfer Modal */}
      {showTransfer && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="transfer-boxes-title"
        >
          <form
            onSubmit={handleTransferSubmit}
            className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-xl p-6 pb-8 sm:pb-6"
          >
            <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-4 sm:hidden" />
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-100">
              <h3 id="transfer-boxes-title" className="text-lg font-bold text-slate-900">
                ငွေဘူးအချင်းချင်း လွှဲပြောင်းရန်
              </h3>
              <button
                type="button"
                onClick={() => setShowTransfer(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                aria-label="ပိတ်မည်"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="mt-3 text-xs text-slate-600">
              ငွေဘူးတစ်ခုမှ ပိုလျှံငွေကို အခြားလိုအပ်သော ငွေဘူးထဲသို့ ပြောင်းရွှေ့နိုင်ပါသည်။
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  မည်သည့်ဘူးမှ ထုတ်ယူမည်နည်း
                </label>
                <select
                  value={fromFund}
                  onChange={(e) => {
                    setFromFund(e.target.value as FundType);
                    setTransferError('');
                  }}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                >
                  {fundKeys.map((k) => (
                    <option key={k} value={k}>
                      {FUND_LABELS[k].badge} ({formatKyat(cashBoxes[k])})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  မည်သည့်ဘူးသို့ ထည့်မည်နည်း
                </label>
                <select
                  value={toFund}
                  onChange={(e) => {
                    setToFund(e.target.value as FundType);
                    setTransferError('');
                  }}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                >
                  {fundKeys.map((k) => (
                    <option key={k} value={k}>
                      {FUND_LABELS[k].badge} ({formatKyat(cashBoxes[k])})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  လွှဲပြောင်းမည့် ပမာဏ (ကျပ်)
                </label>
                <input
                  type="number"
                  min={1}
                  inputMode="numeric"
                  value={transferAmountStr}
                  onChange={(e) => {
                    setTransferAmountStr(e.target.value);
                    setTransferError('');
                  }}
                  placeholder="ဥပမာ - 10000"
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 font-num text-base focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              {transferError && (
                <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                  {transferError}
                </p>
              )}
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setShowTransfer(false)}
                className="min-h-[48px] px-4 py-3 rounded-xl border border-slate-200 bg-white text-slate-700 font-medium text-sm hover:bg-slate-50"
              >
                မလုပ်တော့ပါ
              </button>
              <button
                type="submit"
                className="min-h-[48px] px-4 py-3 rounded-xl bg-teal-700 text-white font-semibold text-sm hover:bg-teal-800"
              >
                လွှဲပြောင်းမည်
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
