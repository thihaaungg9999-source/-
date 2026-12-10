import React, { useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import {
  AllocationSettings,
  ExpenseRecord,
  FundType,
  SaleRecord,
} from '../types';
import {
  FUND_LABELS,
  REVENUE_LABELS,
  calculateAllocation,
  formatKyat,
  generateId,
  getTodayDateKey,
} from '../utils/posUtils';

interface AdjustSaleModalProps {
  mode: 'sale';
  title: string;
  initialSale?: SaleRecord;
  dateKey?: string;
  allocationSettings: AllocationSettings;
  defaultCostPercent: number;
  showSyncOption?: boolean;
  onSaveSale: (sale: SaleRecord, syncCashBoxes: boolean) => void;
  onClose: () => void;
}

interface AdjustExpenseModalProps {
  mode: 'expense';
  title: string;
  initialExpense?: ExpenseRecord;
  dateKey?: string;
  showSyncOption?: boolean;
  onSaveExpense: (expense: ExpenseRecord, syncCashBoxes: boolean) => void;
  onClose: () => void;
}

export type AdjustRecordModalProps = AdjustSaleModalProps | AdjustExpenseModalProps;

export const AdjustRecordModal: React.FC<AdjustRecordModalProps> = (props) => {
  const isSale = props.mode === 'sale';

  // Sale state
  const [label, setLabel] = useState<string>(
    isSale ? props.initialSale?.label ?? REVENUE_LABELS[0] : ''
  );
  const [revenue, setRevenue] = useState<number>(
    isSale ? props.initialSale?.totalRevenue ?? 0 : 0
  );
  const [cost, setCost] = useState<number>(
    isSale ? props.initialSale?.totalCost ?? 0 : 0
  );

  // Expense state
  const [expDesc, setExpDesc] = useState<string>(
    !isSale ? props.initialExpense?.description ?? '' : ''
  );
  const [expAmount, setExpAmount] = useState<number>(
    !isSale ? props.initialExpense?.amount ?? 0 : 0
  );
  const [expFund, setExpFund] = useState<FundType>(
    !isSale ? props.initialExpense?.fund ?? 'daily' : 'daily'
  );

  const [syncCashBoxes, setSyncCashBoxes] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const fundKeys: FundType[] = ['daily', 'restock', 'expansion', 'savings'];

  const adjustRevenue = (delta: number) => {
    setRevenue((prev) => Math.max(0, prev + delta));
    setErrorMsg('');
  };

  const adjustCost = (delta: number) => {
    setCost((prev) => Math.max(0, prev + delta));
  };

  const adjustExpAmount = (delta: number) => {
    setExpAmount((prev) => Math.max(0, prev + delta));
    setErrorMsg('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (props.mode === 'sale') {
      if (revenue <= 0) {
        setErrorMsg('ရောင်းရငွေ ပမာဏသည် 0 ထက် ကြီးရပါမည်။');
        return;
      }
      const netProfit = revenue - cost;
      const allocation = calculateAllocation(
        cost,
        netProfit,
        props.allocationSettings
      );
      const record: SaleRecord = {
        id: props.initialSale?.id ?? generateId(),
        label: label.trim() || REVENUE_LABELS[0],
        totalRevenue: revenue,
        totalCost: cost,
        netProfit,
        allocation,
        timestamp: props.initialSale?.timestamp ?? new Date().toISOString(),
        dateKey: props.initialSale?.dateKey ?? props.dateKey ?? getTodayDateKey(),
      };
      props.onSaveSale(record, syncCashBoxes);
      props.onClose();
    } else {
      const trimmed = expDesc.trim();
      if (!trimmed) {
        setErrorMsg('အသုံးစရိတ် အကြောင်းအရာ ထည့်သွင်းပါ။');
        return;
      }
      if (expAmount <= 0) {
        setErrorMsg('အသုံးစရိတ် ပမာဏသည် 0 ထက် ကြီးရပါမည်။');
        return;
      }
      const record: ExpenseRecord = {
        id: props.initialExpense?.id ?? generateId(),
        description: trimmed,
        amount: expAmount,
        fund: expFund,
        timestamp: props.initialExpense?.timestamp ?? new Date().toISOString(),
        dateKey: props.initialExpense?.dateKey ?? props.dateKey ?? getTodayDateKey(),
      };
      props.onSaveExpense(record, syncCashBoxes);
      props.onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-xl p-6 pb-8 sm:pb-6 space-y-4"
      >
        <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto sm:hidden" />

        <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-100">
          <h3 className="text-lg font-bold text-slate-900">{props.title}</h3>
          <button
            type="button"
            onClick={props.onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            aria-label="ပိတ်မည်"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {props.mode === 'sale' ? (
          <>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                မှတ်ချက်
              </label>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            {/* Revenue with +/- Quick Adjust Steppers */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">
                ရောင်းရငွေ (ကျပ်)
              </label>
              <input
                type="number"
                min={0}
                inputMode="numeric"
                value={revenue}
                onChange={(e) => {
                  setRevenue(Math.max(0, Math.round(Number(e.target.value) || 0)));
                  setErrorMsg('');
                }}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 font-num font-bold text-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => adjustRevenue(-10000)}
                  className="min-h-[42px] px-2 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-num font-bold text-slate-700 hover:bg-red-50 hover:text-red-700 active:scale-[0.97] inline-flex items-center justify-center gap-0.5"
                >
                  <Minus className="w-3.5 h-3.5" />
                  <span>10,000</span>
                </button>
                <button
                  type="button"
                  onClick={() => adjustRevenue(-1000)}
                  className="min-h-[42px] px-2 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-num font-bold text-slate-700 hover:bg-red-50 hover:text-red-700 active:scale-[0.97] inline-flex items-center justify-center gap-0.5"
                >
                  <Minus className="w-3.5 h-3.5" />
                  <span>1,000</span>
                </button>
                <button
                  type="button"
                  onClick={() => adjustRevenue(1000)}
                  className="min-h-[42px] px-2 py-2 rounded-xl border border-slate-200 bg-teal-50 text-xs font-num font-bold text-teal-800 hover:bg-teal-100 active:scale-[0.97] inline-flex items-center justify-center gap-0.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>1,000</span>
                </button>
                <button
                  type="button"
                  onClick={() => adjustRevenue(10000)}
                  className="min-h-[42px] px-2 py-2 rounded-xl border border-slate-200 bg-teal-50 text-xs font-num font-bold text-teal-800 hover:bg-teal-100 active:scale-[0.97] inline-flex items-center justify-center gap-0.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>10,000</span>
                </button>
              </div>
            </div>

            {/* Cost with +/- Quick Adjust Steppers */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-sm font-medium text-slate-700">
                  ပစ္စည်းအရင်း (ကျပ်)
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setCost(Math.round((revenue * props.defaultCostPercent) / 100))
                  }
                  className="text-xs font-medium text-teal-700 hover:underline"
                >
                  {props.defaultCostPercent}% ဖြင့် တွက်မည်
                </button>
              </div>
              <input
                type="number"
                min={0}
                inputMode="numeric"
                value={cost}
                onChange={(e) =>
                  setCost(Math.max(0, Math.round(Number(e.target.value) || 0)))
                }
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 font-num font-bold text-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => adjustCost(-10000)}
                  className="min-h-[42px] px-2 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-num font-bold text-slate-700 hover:bg-red-50 hover:text-red-700 active:scale-[0.97] inline-flex items-center justify-center gap-0.5"
                >
                  <Minus className="w-3.5 h-3.5" />
                  <span>10,000</span>
                </button>
                <button
                  type="button"
                  onClick={() => adjustCost(-1000)}
                  className="min-h-[42px] px-2 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-num font-bold text-slate-700 hover:bg-red-50 hover:text-red-700 active:scale-[0.97] inline-flex items-center justify-center gap-0.5"
                >
                  <Minus className="w-3.5 h-3.5" />
                  <span>1,000</span>
                </button>
                <button
                  type="button"
                  onClick={() => adjustCost(1000)}
                  className="min-h-[42px] px-2 py-2 rounded-xl border border-slate-200 bg-teal-50 text-xs font-num font-bold text-teal-800 hover:bg-teal-100 active:scale-[0.97] inline-flex items-center justify-center gap-0.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>1,000</span>
                </button>
                <button
                  type="button"
                  onClick={() => adjustCost(10000)}
                  className="min-h-[42px] px-2 py-2 rounded-xl border border-slate-200 bg-teal-50 text-xs font-num font-bold text-teal-800 hover:bg-teal-100 active:scale-[0.97] inline-flex items-center justify-center gap-0.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>10,000</span>
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex items-center justify-between text-xs">
              <span className="text-slate-600">အသားတင်အမြတ်</span>
              <span
                className={`font-num font-bold text-sm ${
                  revenue - cost < 0 ? 'text-red-600' : 'text-teal-700'
                }`}
              >
                {formatKyat(revenue - cost)}
              </span>
            </div>
          </>
        ) : (
          <>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                အသုံးစရိတ် အကြောင်းအရာ
              </label>
              <input
                type="text"
                value={expDesc}
                onChange={(e) => {
                  setExpDesc(e.target.value);
                  setErrorMsg('');
                }}
                placeholder="ဥပမာ - စက္ကူဖိုး၊ မီးဖိုး"
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            {/* Expense Amount with +/- Quick Adjust Steppers */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">
                သုံးစွဲငွေ ပမာဏ (ကျပ်)
              </label>
              <input
                type="number"
                min={0}
                inputMode="numeric"
                value={expAmount}
                onChange={(e) => {
                  setExpAmount(Math.max(0, Math.round(Number(e.target.value) || 0)));
                  setErrorMsg('');
                }}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 font-num font-bold text-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => adjustExpAmount(-5000)}
                  className="min-h-[42px] px-2 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-num font-bold text-slate-700 hover:bg-red-50 hover:text-red-700 active:scale-[0.97] inline-flex items-center justify-center gap-0.5"
                >
                  <Minus className="w-3.5 h-3.5" />
                  <span>5,000</span>
                </button>
                <button
                  type="button"
                  onClick={() => adjustExpAmount(-500)}
                  className="min-h-[42px] px-2 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-num font-bold text-slate-700 hover:bg-red-50 hover:text-red-700 active:scale-[0.97] inline-flex items-center justify-center gap-0.5"
                >
                  <Minus className="w-3.5 h-3.5" />
                  <span>500</span>
                </button>
                <button
                  type="button"
                  onClick={() => adjustExpAmount(500)}
                  className="min-h-[42px] px-2 py-2 rounded-xl border border-slate-200 bg-teal-50 text-xs font-num font-bold text-teal-800 hover:bg-teal-100 active:scale-[0.97] inline-flex items-center justify-center gap-0.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>500</span>
                </button>
                <button
                  type="button"
                  onClick={() => adjustExpAmount(5000)}
                  className="min-h-[42px] px-2 py-2 rounded-xl border border-slate-200 bg-teal-50 text-xs font-num font-bold text-teal-800 hover:bg-teal-100 active:scale-[0.97] inline-flex items-center justify-center gap-0.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>5,000</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                နုတ်ယူမည့် ငွေဘူး
              </label>
              <div className="grid grid-cols-2 gap-2">
                {fundKeys.map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setExpFund(k)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                      expFund === k
                        ? 'border-teal-700 bg-teal-50 text-teal-950'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {FUND_LABELS[k].badge}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {props.showSyncOption && (
          <label className="flex items-start gap-2.5 pt-1 text-xs text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={syncCashBoxes}
              onChange={(e) => setSyncCashBoxes(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
            />
            <span>
              ပြင်ဆင်လိုက်သော ကွာခြားချက်ငွေကို လက်ရှိ ငွေဘူးလက်ကျန်များထဲသို့ပါ တစ်ပါတည်း ညှိနှိုင်းပြောင်းလဲမည်
            </span>
          </label>
        )}

        {errorMsg && (
          <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
            {errorMsg}
          </p>
        )}

        <div className="pt-2 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={props.onClose}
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
  );
};
