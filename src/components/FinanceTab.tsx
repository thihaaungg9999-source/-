import React, { useState } from 'react';
import {
  Check,
  Edit3,
  Minus,
  Percent,
  Plus,
  Receipt,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  AllocationSettings,
  CashBoxes,
  ExpenseRecord,
  FundType,
} from '../types';
import {
  DEFAULT_ALLOCATION,
  EXPENSE_PRESETS,
  FUND_LABELS,
  calculateAllocation,
  formatKyat,
  formatTime,
  generateId,
  getTodayDateKey,
} from '../utils/posUtils';
import { AdjustRecordModal } from './AdjustRecordModal';

interface FinanceTabProps {
  allocationSettings: AllocationSettings;
  defaultCostPercent: number;
  cashBoxes: CashBoxes;
  activeExpenses: ExpenseRecord[];
  onUpdateAllocation: (next: AllocationSettings) => void;
  onAddExpense: (expense: ExpenseRecord) => void;
  onUpdateExpense: (oldExp: ExpenseRecord, updatedExp: ExpenseRecord) => void;
  onDeleteExpense: (expense: ExpenseRecord) => void;
}

export const FinanceTab: React.FC<FinanceTabProps> = ({
  allocationSettings,
  defaultCostPercent,
  cashBoxes,
  activeExpenses,
  onUpdateAllocation,
  onAddExpense,
  onUpdateExpense,
  onDeleteExpense,
}) => {
  const [draftAlloc, setDraftAlloc] = useState<AllocationSettings>(allocationSettings);
  const [allocSaved, setAllocSaved] = useState(false);

  const [expDesc, setExpDesc] = useState('');
  const [expAmountStr, setExpAmountStr] = useState('');
  const [expFund, setExpFund] = useState<FundType>('daily');
  const [expError, setExpError] = useState('');
  const [expToast, setExpToast] = useState('');
  const [editingExpense, setEditingExpense] = useState<ExpenseRecord | null>(null);

  const allocTotal =
    (Number(draftAlloc.expansion) || 0) +
    (Number(draftAlloc.savings) || 0) +
    (Number(draftAlloc.daily) || 0);
  const isAllocValid =
    allocTotal === 100 &&
    draftAlloc.expansion >= 0 &&
    draftAlloc.savings >= 0 &&
    draftAlloc.daily >= 0;

  // Live 100,000 MMK revenue split example using draft allocation + default cost %
  const sampleRevenue = 100000;
  const sampleCost = Math.round((sampleRevenue * defaultCostPercent) / 100);
  const sampleProfit = sampleRevenue - sampleCost;
  const sampleSplit = calculateAllocation(
    sampleCost,
    sampleProfit,
    isAllocValid ? draftAlloc : allocationSettings
  );

  const handleSaveAllocation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAllocValid) return;
    onUpdateAllocation({
      expansion: Number(draftAlloc.expansion) || 0,
      savings: Number(draftAlloc.savings) || 0,
      daily: Number(draftAlloc.daily) || 0,
    });
    setAllocSaved(true);
    window.setTimeout(() => setAllocSaved(false), 2500);
  };

  const handleResetAllocDefault = () => {
    setDraftAlloc({ ...DEFAULT_ALLOCATION });
    onUpdateAllocation({ ...DEFAULT_ALLOCATION });
    setAllocSaved(true);
    window.setTimeout(() => setAllocSaved(false), 2500);
  };

  const handleAddExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = expDesc.trim();
    const amount = Math.round(Number(expAmountStr) || 0);
    if (!trimmed) {
      setExpError('အသုံးစရိတ် အကြောင်းအရာ ထည့်သွင်းပါ။');
      return;
    }
    if (amount <= 0) {
      setExpError('ငွေပမာဏကို မှန်ကန်စွာ ထည့်သွင်းပါ။');
      return;
    }

    const record: ExpenseRecord = {
      id: generateId(),
      description: trimmed,
      amount,
      fund: expFund,
      timestamp: new Date().toISOString(),
      dateKey: getTodayDateKey(),
    };

    onAddExpense(record);
    setExpDesc('');
    setExpAmountStr('');
    setExpError('');
    setExpToast(`"${trimmed}" (${formatKyat(amount)}) နုတ်ယူပြီးပါပြီ`);
    window.setTimeout(() => setExpToast(''), 2500);
  };

  const fundKeys: FundType[] = ['daily', 'restock', 'expansion', 'savings'];
  const totalTodayExpenses = activeExpenses.reduce((s, e) => s + e.amount, 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Profit Allocation Settings */}
      <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Percent className="w-5 h-5 text-teal-700 shrink-0" />
              <span>အမြတ်ခွဲဝေမှု ရာခိုင်နှုန်း</span>
            </h2>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              ပစ္စည်းအရင်း ၁၀၀% ကို <strong className="text-slate-900">အရင်းဘူး</strong> ထဲသို့ အလိုအလျောက် ခွဲထားပြီး{' '}
              <strong className="text-teal-700">အသားတင်အမြတ်</strong> တစ်ခုတည်းကိုသာ အောက်ပါအတိုင်း ၃ ပိုင်း ခွဲဝေပေးပါသည်။
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveAllocation} className="space-y-4">
          {/* Visual Allocation Bar */}
          <div>
            <div className="flex items-center justify-between text-xs font-medium mb-1.5">
              <span className="text-slate-600">စုစုပေါင်း ရာခိုင်နှုန်း</span>
              <span
                className={`font-num font-bold ${
                  isAllocValid ? 'text-teal-700' : 'text-red-600'
                }`}
              >
                {allocTotal}% / 100%
              </span>
            </div>
            <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden flex">
              <div
                style={{ width: `${Math.min(100, Math.max(0, draftAlloc.expansion))}%` }}
                className="bg-teal-700 transition-all"
              />
              <div
                style={{ width: `${Math.min(100, Math.max(0, draftAlloc.savings))}%` }}
                className="bg-slate-700 transition-all"
              />
              <div
                style={{ width: `${Math.min(100, Math.max(0, draftAlloc.daily))}%` }}
                className="bg-amber-500 transition-all"
              />
            </div>
          </div>

          {/* 3 Inputs with +/- steppers */}
          <div className="space-y-3">
            {[
              { key: 'expansion' as const, label: 'ဆိုင်တိုးချဲ့ရန် (%)', def: 'မူလ 50%' },
              { key: 'savings' as const, label: 'အနာဂတ်စုငွေ (%)', def: 'မူလ 30%' },
              { key: 'daily' as const, label: 'နေ့စဉ်အသုံးစရိတ် (%)', def: 'မူလ 20%' },
            ].map((item) => (
              <div key={item.key}>
                <label
                  htmlFor={`pct-${item.key}`}
                  className="flex items-center justify-between text-sm font-medium text-slate-700 mb-1"
                >
                  <span>{item.label}</span>
                  <span className="text-xs text-slate-500">{item.def}</span>
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setDraftAlloc((prev) => ({
                        ...prev,
                        [item.key]: Math.max(0, prev[item.key] - 5),
                      }))
                    }
                    className="min-h-[46px] min-w-[48px] rounded-xl border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100 flex items-center justify-center active:scale-[0.96]"
                    aria-label={`${item.label} 5% လျှော့မည်`}
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    id={`pct-${item.key}`}
                    type="number"
                    min={0}
                    max={100}
                    value={draftAlloc[item.key]}
                    onChange={(e) =>
                      setDraftAlloc((prev) => ({
                        ...prev,
                        [item.key]: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                      }))
                    }
                    className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-center text-slate-900 font-num font-semibold text-base focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraftAlloc((prev) => ({
                        ...prev,
                        [item.key]: Math.min(100, prev[item.key] + 5),
                      }))
                    }
                    className="min-h-[46px] min-w-[48px] rounded-xl border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100 flex items-center justify-center active:scale-[0.96]"
                    aria-label={`${item.label} 5% တိုးမည်`}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Real-world Example Preview per 100,000 MMK Revenue */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2 text-xs">
            <p className="font-semibold text-slate-700">
              နမူနာ — ရောင်းရငွေ {formatKyat(sampleRevenue)} ရပါက (အရင်း {defaultCostPercent}%)
            </p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-slate-600 font-num tabular-nums">
              <span>အရင်းဘူး:</span>
              <span className="text-right font-bold text-slate-900">
                {formatKyat(sampleSplit.restock)}
              </span>
              <span>ဆိုင်တိုးချဲ့ရန်:</span>
              <span className="text-right font-bold text-teal-700">
                {formatKyat(sampleSplit.expansion)}
              </span>
              <span>အနာဂတ်စုငွေ:</span>
              <span className="text-right font-bold text-slate-900">
                {formatKyat(sampleSplit.savings)}
              </span>
              <span>နေ့စဉ်သုံးငွေ:</span>
              <span className="text-right font-bold text-slate-900">
                {formatKyat(sampleSplit.daily)}
              </span>
            </div>
          </div>

          {!isAllocValid && (
            <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
              ရာခိုင်နှုန်း ၃ ခုပေါင်းသည် 100% အတိအကျ ဖြစ်ရပါမည် (လက်ရှိ: {allocTotal}%)။
            </p>
          )}

          {allocSaved && (
            <div className="flex items-center gap-2 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-xl px-3.5 py-2.5">
              <Check className="w-4 h-4 shrink-0" />
              <span>အမြတ်ခွဲဝေမှု ရာခိုင်နှုန်း သိမ်းဆည်းပြီးပါပြီ</span>
            </div>
          )}

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="submit"
              disabled={!isAllocValid}
              className="flex-1 min-h-[48px] px-4 py-3 rounded-xl bg-teal-700 text-white font-semibold text-sm hover:bg-teal-800 disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98] transition-all"
            >
              သတ်မှတ်ချက် သိမ်းဆည်းမည်
            </button>
            <button
              type="button"
              onClick={handleResetAllocDefault}
              className="min-h-[48px] px-3.5 py-3 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap"
              title="50% / 30% / 20% သို့ ပြန်ထားမည်"
            >
              <RotateCcw className="w-4 h-4" />
              <span>မူလအတိုင်း</span>
            </button>
          </div>
        </form>
      </section>

      {/* Right Column: Expense Tracker + Today's Expenses List */}
      <div className="lg:col-span-7 space-y-5">
        <section className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="pb-3 border-b border-slate-100">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Receipt className="w-5 h-5 text-red-600 shrink-0" />
              <span>အသုံးစရိတ် မှတ်တမ်းသွင်းရန်</span>
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              နေ့စဉ် မီးဖိုး၊ စက္ကူဖိုး၊ မုန့်ဖိုး စသည်တို့ကို သက်ဆိုင်ရာ ငွေဘူးမှ တိုက်ရိုက်နုတ်ယူ မှတ်တမ်းတင်နိုင်ပါသည်။
            </p>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {EXPENSE_PRESETS.map((ep) => (
              <button
                key={ep.id}
                type="button"
                onClick={() => {
                  setExpDesc(ep.label);
                  setExpFund(ep.fund);
                  setExpError('');
                }}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 hover:bg-slate-100 active:scale-[0.98] transition-all"
              >
                {ep.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleAddExpenseSubmit} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="exp-desc"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  အသုံးစရိတ် အကြောင်းအရာ
                </label>
                <input
                  id="exp-desc"
                  type="text"
                  value={expDesc}
                  onChange={(e) => {
                    setExpDesc(e.target.value);
                    setExpError('');
                  }}
                  placeholder="ဥပမာ - စက္ကူဖိုး၊ မီးဖိုး၊ မုန့်ဖိုး"
                  className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-900 text-base placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div>
                <label
                  htmlFor="exp-amount"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  သုံးစွဲငွေ ပမာဏ (ကျပ်)
                </label>
                <input
                  id="exp-amount"
                  type="number"
                  min={1}
                  inputMode="numeric"
                  value={expAmountStr}
                  onChange={(e) => {
                    setExpAmountStr(e.target.value);
                    setExpError('');
                  }}
                  placeholder="0"
                  className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-900 font-num text-base focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            </div>

            <div>
              <span className="block text-sm font-medium text-slate-700 mb-2">
                မည်သည့်ငွေဘူးမှ နုတ်ယူမည်နည်း
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {fundKeys.map((key) => {
                  const active = expFund === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setExpFund(key)}
                      className={`min-h-[56px] p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-2 ${
                        active
                          ? 'border-teal-700 bg-teal-50/70 text-teal-950'
                          : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800'
                      }`}
                    >
                      <span className="text-xs sm:text-sm font-semibold">
                        {FUND_LABELS[key].badge}
                      </span>
                      <span
                        className={`text-xs font-num font-bold tabular-nums ${
                          cashBoxes[key] < 0 ? 'text-red-600' : 'text-slate-600'
                        }`}
                      >
                        {formatKyat(cashBoxes[key])}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {expError && (
              <p className="text-sm font-medium text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
                {expError}
              </p>
            )}

            {expToast && (
              <div className="flex items-center gap-2 text-sm font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-xl px-4 py-2.5">
                <Check className="w-4 h-4 shrink-0" />
                <span>{expToast}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-slate-900 text-white font-bold text-sm hover:bg-slate-800 active:scale-[0.98] transition-all"
            >
              အသုံးစရိတ် နုတ်ယူမှတ်တမ်းတင်မည်
            </button>
          </form>
        </section>

        {/* Today's Expenses List */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <h3 className="text-base font-bold text-slate-900">
              ယနေ့ အသုံးစရိတ်များ ({activeExpenses.length})
            </h3>
            <span className="text-sm font-bold text-red-600 font-num tabular-nums">
              -{formatKyat(totalTodayExpenses)}
            </span>
          </div>

          {activeExpenses.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              ယနေ့အတွက် အသုံးစရိတ် မရှိသေးပါ။
            </p>
          ) : (
            <div className="divide-y divide-slate-100 mt-1">
              {activeExpenses.map((exp) => (
                <div
                  key={exp.id}
                  className="py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {exp.description}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {FUND_LABELS[exp.fund].badge} ·{' '}
                      <span className="font-num">{formatTime(exp.timestamp)}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-sm font-bold text-red-600 font-num tabular-nums mr-1">
                      -{formatKyat(exp.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditingExpense(exp)}
                      className="min-h-[44px] px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap"
                      aria-label={`${exp.description} တိုး/လျှော့ ပြင်မည်`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>တိုး/လျှော့</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteExpense(exp)}
                      className="min-h-[44px] min-w-[44px] rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center transition-colors"
                      aria-label={`${exp.description} ဖျက်မည်`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {editingExpense && (
        <AdjustRecordModal
          mode="expense"
          title="အသုံးစရိတ် အလျှော့အတိုး ပြင်ရန်"
          initialExpense={editingExpense}
          onSaveExpense={(updatedExp) => onUpdateExpense(editingExpense, updatedExp)}
          onClose={() => setEditingExpense(null)}
        />
      )}
    </div>
  );
};
