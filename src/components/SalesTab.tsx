import React, { useState } from 'react';
import {
  Banknote,
  Calculator,
  Check,
  ChevronDown,
  ChevronUp,
  Edit3,
  Minus,
  PieChart,
  Plus,
  Trash2,
} from 'lucide-react';
import { AllocationSettings, SaleRecord } from '../types';
import {
  REVENUE_LABELS,
  SHOP_MIX_PRESETS,
  calculateAllocation,
  formatKyat,
  formatTime,
  generateId,
  getTodayDateKey,
} from '../utils/posUtils';
import { AdjustRecordModal } from './AdjustRecordModal';

interface SalesTabProps {
  activeSales: SaleRecord[];
  allocationSettings: AllocationSettings;
  defaultCostPercent: number;
  onUpdateDefaultCostPercent: (pct: number) => void;
  onAddSale: (sale: SaleRecord) => void;
  onUpdateSale: (oldSale: SaleRecord, updatedSale: SaleRecord) => void;
  onDeleteSale: (sale: SaleRecord) => void;
}

type EntryMode = 'auto_percent' | 'manual_cost';

export const SalesTab: React.FC<SalesTabProps> = ({
  activeSales,
  allocationSettings,
  defaultCostPercent,
  onUpdateDefaultCostPercent,
  onAddSale,
  onUpdateSale,
  onDeleteSale,
}) => {
  const [entryMode, setEntryMode] = useState<EntryMode>('auto_percent');
  const [revenueStr, setRevenueStr] = useState<string>('');
  const [manualCostStr, setManualCostStr] = useState<string>('');
  const [costPercentDraft, setCostPercentDraft] = useState<number>(defaultCostPercent);
  const [label, setLabel] = useState<string>(REVENUE_LABELS[0]);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [savedToast, setSavedToast] = useState<string>('');
  const [editingSale, setEditingSale] = useState<SaleRecord | null>(null);

  // Optional Cash + KPay Drawer Counter helper
  const [showDrawerCalc, setShowDrawerCalc] = useState<boolean>(false);
  const [drawerCashStr, setDrawerCashStr] = useState<string>('');
  const [digitalPayStr, setDigitalPayStr] = useState<string>('');
  const [openingFloatStr, setOpeningFloatStr] = useState<string>('');
  const [middaySpentStr, setMiddaySpentStr] = useState<string>('');

  const calcCash = Math.max(0, Math.round(Number(drawerCashStr) || 0));
  const calcDigital = Math.max(0, Math.round(Number(digitalPayStr) || 0));
  const calcFloat = Math.max(0, Math.round(Number(openingFloatStr) || 0));
  const calcMidday = Math.max(0, Math.round(Number(middaySpentStr) || 0));
  const calculatedDrawerRevenue = Math.max(
    0,
    calcCash + calcDigital - calcFloat + calcMidday
  );

  const revenue = Math.max(0, Math.round(Number(revenueStr) || 0));
  const safeCostPercent = Math.max(0, Math.min(100, Number(costPercentDraft) || 0));

  const computedCost =
    entryMode === 'auto_percent'
      ? Math.round((revenue * safeCostPercent) / 100)
      : Math.max(0, Math.round(Number(manualCostStr) || 0));

  const computedProfit = revenue - computedCost;
  const previewAllocation = calculateAllocation(
    computedCost,
    computedProfit,
    allocationSettings
  );

  // Effective % of total revenue for clarity in auto_percent mode
  const profitRatio = Math.max(0, 100 - safeCostPercent);
  const effExpPct = Math.round((profitRatio * allocationSettings.expansion) / 100);
  const effSavPct = Math.round((profitRatio * allocationSettings.savings) / 100);
  const effDailyPct = Math.max(0, profitRatio - effExpPct - effSavPct);

  const handleCostPercentChange = (nextPct: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(nextPct)));
    setCostPercentDraft(clamped);
    onUpdateDefaultCostPercent(clamped);
  };

  const handleApplyDrawerTotal = () => {
    if (calculatedDrawerRevenue <= 0) return;
    setRevenueStr(String(calculatedDrawerRevenue));
    setErrorMsg('');
    setShowDrawerCalc(false);
  };

  const handleSaveRevenue = (e: React.FormEvent) => {
    e.preventDefault();
    if (revenue <= 0) {
      setErrorMsg('ဒီနေ့ ရောင်းရငွေ ပမာဏကို ထည့်သွင်းပါ။');
      return;
    }

    const finalLabel = label.trim() || REVENUE_LABELS[0];
    const record: SaleRecord = {
      id: generateId(),
      label: finalLabel,
      totalRevenue: revenue,
      totalCost: computedCost,
      netProfit: computedProfit,
      allocation: previewAllocation,
      timestamp: new Date().toISOString(),
      dateKey: getTodayDateKey(),
    };

    onAddSale(record);
    setRevenueStr('');
    setManualCostStr('');
    setErrorMsg('');
    setSavedToast(
      `${formatKyat(revenue)} ကို ငွေဘူး ၄ ခုထဲသို့ ခွဲဝေထည့်သွင်းပြီးပါပြီ`
    );
    window.setTimeout(() => setSavedToast(''), 3000);
  };

  const todayTotalRevenue = activeSales.reduce((s, r) => s + r.totalRevenue, 0);
  const todayTotalCost = activeSales.reduce((s, r) => s + r.totalCost, 0);
  const todayTotalProfit = activeSales.reduce((s, r) => s + r.netProfit, 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left / Top Column: Direct Revenue Entry & Auto-Split Calculator */}
      <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
        <div className="pb-3 border-b border-slate-100">
          <h2 className="text-lg font-bold text-slate-900">
            ဒီနေ့ ရောင်းရငွေ ထည့်သွင်းခွဲဝေရန်
          </h2>
          <p className="mt-1 text-xs text-slate-600 leading-relaxed">
            ပစ္စည်းတစ်ခုချင်း ထည့်ရန်မလိုဘဲ ရောင်းရငွေ စုစုပေါင်းကို ထည့်လိုက်ရုံဖြင့် အရင်းအနှီးနှင့် အသုံးစရိတ်/စုငွေဘူးများထဲသို့ အလိုအလျောက် ခွဲဝေပေးပါမည်။
          </p>
        </div>

        {/* Collapsible Cash + KPay Drawer Counter */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70">
          <button
            type="button"
            onClick={() => setShowDrawerCalc((v) => !v)}
            className="w-full min-h-[46px] px-4 py-2.5 flex items-center justify-between gap-2 text-left text-xs sm:text-sm font-semibold text-slate-800 hover:bg-slate-100/70 rounded-xl transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              <Calculator className="w-4 h-4 text-teal-700 shrink-0" />
              <span>ငွေပုံး + KPay/Wave တိုက်စစ် တွက်စက် (ရောင်းရငွေရှာရန်)</span>
            </span>
            {showDrawerCalc ? (
              <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
            )}
          </button>

          {showDrawerCalc && (
            <div className="px-4 pb-4 pt-2 border-t border-slate-200 space-y-3">
              <p className="text-xs text-slate-500">
                ညနေပိုင်း ငွေသားနှင့် KPay ရငွေများကို ထည့်တွက်ပြီး တကယ်ရောင်းရငွေကို အလိုအလျောက် တွက်ပေးပါမည်။
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ငွေပုံးထဲရှိ ငွေသား (ကျပ်)
                  </label>
                  <input
                    type="number"
                    min={0}
                    inputMode="numeric"
                    value={drawerCashStr}
                    onChange={(e) => setDrawerCashStr(e.target.value)}
                    placeholder="0"
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-num text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    KPay / WavePay ဝင်ငွေ (ကျပ်)
                  </label>
                  <input
                    type="number"
                    min={0}
                    inputMode="numeric"
                    value={digitalPayStr}
                    onChange={(e) => setDigitalPayStr(e.target.value)}
                    placeholder="0"
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-num text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    မနက်ပိုင်း အမ်းငွေ (နုတ်မည်)
                  </label>
                  <input
                    type="number"
                    min={0}
                    inputMode="numeric"
                    value={openingFloatStr}
                    onChange={(e) => setOpeningFloatStr(e.target.value)}
                    placeholder="0"
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-num text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    နေ့ခင်း ပုံးထဲမှ သုံးထားငွေ (ပေါင်းမည်)
                  </label>
                  <input
                    type="number"
                    min={0}
                    inputMode="numeric"
                    value={middaySpentStr}
                    onChange={(e) => setMiddaySpentStr(e.target.value)}
                    placeholder="0"
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-num text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
                <div>
                  <span className="text-xs text-slate-500">တွက်ချက်ရရှိသော ရောင်းရငွေ</span>
                  <p className="text-base font-bold text-teal-700 font-num tabular-nums">
                    {formatKyat(calculatedDrawerRevenue)}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={calculatedDrawerRevenue <= 0}
                  onClick={handleApplyDrawerTotal}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
                >
                  ဤပမာဏကို ရောင်းရငွေထဲထည့်မည်
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Mode Toggle */}
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => {
              setEntryMode('auto_percent');
              setErrorMsg('');
            }}
            className={`min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
              entryMode === 'auto_percent'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            ရောင်းရငွေမှ % ဖြင့် ခွဲမည်
          </button>
          <button
            type="button"
            onClick={() => {
              setEntryMode('manual_cost');
              setErrorMsg('');
            }}
            className={`min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
              entryMode === 'manual_cost'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            အရင်းငွေ တိုက်ရိုက်ထည့်မည်
          </button>
        </div>

        <form onSubmit={handleSaveRevenue} className="space-y-4">
          {/* Revenue Input with +/- Quick Adjust */}
          <div>
            <label
              htmlFor="daily-revenue-input"
              className="block text-sm font-semibold text-slate-800 mb-1.5"
            >
              ဒီနေ့ စုစုပေါင်း ရောင်းရငွေ (ကျပ်)
            </label>
            <input
              id="daily-revenue-input"
              type="number"
              min={0}
              inputMode="numeric"
              value={revenueStr}
              onChange={(e) => {
                setRevenueStr(e.target.value);
                setErrorMsg('');
              }}
              placeholder="ဥပမာ - 150000"
              className="w-full min-h-[54px] px-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-900 font-num font-bold text-xl placeholder:font-normal placeholder:text-base placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
            <div className="mt-2 grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = Math.max(0, revenue - 10000);
                  setRevenueStr(next === 0 ? '' : String(next));
                  setErrorMsg('');
                }}
                className="min-h-[42px] px-2 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-num font-bold text-slate-700 hover:bg-red-50 hover:text-red-700 active:scale-[0.97] inline-flex items-center justify-center gap-0.5"
              >
                <Minus className="w-3.5 h-3.5" />
                <span>10,000</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = Math.max(0, revenue - 1000);
                  setRevenueStr(next === 0 ? '' : String(next));
                  setErrorMsg('');
                }}
                className="min-h-[42px] px-2 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-num font-bold text-slate-700 hover:bg-red-50 hover:text-red-700 active:scale-[0.97] inline-flex items-center justify-center gap-0.5"
              >
                <Minus className="w-3.5 h-3.5" />
                <span>1,000</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRevenueStr(String(revenue + 1000));
                  setErrorMsg('');
                }}
                className="min-h-[42px] px-2 py-2 rounded-xl border border-slate-200 bg-teal-50 text-xs font-num font-bold text-teal-800 hover:bg-teal-100 active:scale-[0.97] inline-flex items-center justify-center gap-0.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>1,000</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRevenueStr(String(revenue + 10000));
                  setErrorMsg('');
                }}
                className="min-h-[42px] px-2 py-2 rounded-xl border border-slate-200 bg-teal-50 text-xs font-num font-bold text-teal-800 hover:bg-teal-100 active:scale-[0.97] inline-flex items-center justify-center gap-0.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>10,000</span>
              </button>
            </div>
          </div>

          {/* Mode-specific Cost Input */}
          {entryMode === 'auto_percent' ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="cost-pct-input"
                  className="text-sm font-semibold text-slate-800"
                >
                  ယနေ့ ရောင်းအားအမျိုးအစား (အရင်း %)
                </label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleCostPercentChange(costPercentDraft - 5)}
                    className="min-h-[40px] min-w-[40px] rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 flex items-center justify-center"
                    aria-label="အရင်း % 5% လျှော့မည်"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    id="cost-pct-input"
                    type="number"
                    min={0}
                    max={100}
                    value={costPercentDraft}
                    onChange={(e) => handleCostPercentChange(Number(e.target.value))}
                    className="w-16 min-h-[40px] px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-center font-num font-bold text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                  <button
                    type="button"
                    onClick={() => handleCostPercentChange(costPercentDraft + 5)}
                    className="min-h-[40px] min-w-[40px] rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 flex items-center justify-center"
                    aria-label="အရင်း % 5% တိုးမည်"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                  <span className="text-sm font-bold text-slate-600 ml-0.5">%</span>
                </div>
              </div>

              {/* Shop-Mix Smart Presets */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {SHOP_MIX_PRESETS.map((mix) => {
                  const active = costPercentDraft === mix.costPercent;
                  return (
                    <button
                      key={mix.id}
                      type="button"
                      onClick={() => handleCostPercentChange(mix.costPercent)}
                      className={`min-h-[54px] p-2.5 rounded-xl border text-left transition-colors ${
                        active
                          ? 'bg-teal-700 text-white border-teal-700'
                          : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <span className="block text-xs font-semibold leading-snug">
                        {mix.label}
                      </span>
                      <span
                        className={`block text-[11px] font-num mt-0.5 ${
                          active ? 'text-teal-100' : 'text-slate-500'
                        }`}
                      >
                        အရင်း {mix.costPercent}% / မြတ် {100 - mix.costPercent}%
                      </span>
                    </button>
                  );
                })}
              </div>

              <p className="text-xs text-slate-500">
                ရောင်းရငွေ၏ <span className="font-num font-semibold">{safeCostPercent}%</span> ကို အရင်းဘူးထဲသို့ ထည့်ပြီး ကျန်{' '}
                <span className="font-num font-semibold">{profitRatio}%</span> အမြတ်ကို ဆိုင်တိုးချဲ့ / စုငွေ / နေ့စဉ်သုံး ၃ ပိုင်း ခွဲပေးပါမည်။
              </p>
            </div>
          ) : (
            <div>
              <label
                htmlFor="manual-cost-input"
                className="block text-sm font-semibold text-slate-800 mb-1.5"
              >
                ပစ္စည်းအရင်း စုစုပေါင်း (ကျပ်)
              </label>
              <input
                id="manual-cost-input"
                type="number"
                min={0}
                inputMode="numeric"
                value={manualCostStr}
                onChange={(e) => setManualCostStr(e.target.value)}
                placeholder="အရင်းငွေ မသိပါက 0 ထားနိုင်ပါသည်"
                className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-900 font-num font-semibold text-base placeholder:font-normal placeholder:text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          )}

          {/* Optional Note / Shift Label */}
          <div>
            <label
              htmlFor="revenue-note-input"
              className="block text-xs font-medium text-slate-600 mb-1.5"
            >
              မှတ်ချက် (ရွေးချယ်နိုင်သည်)
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {REVENUE_LABELS.map((presetLabel) => (
                <button
                  key={presetLabel}
                  type="button"
                  onClick={() => setLabel(presetLabel)}
                  className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-medium border transition-colors ${
                    label === presetLabel
                      ? 'border-teal-700 bg-teal-50 text-teal-900'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {presetLabel}
                </button>
              ))}
            </div>
            <input
              id="revenue-note-input"
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="တစ်နေ့တာ ရောင်းရငွေ"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          {/* Live 4-Box Allocation Preview */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200">
              <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <PieChart className="w-4 h-4 text-teal-700" />
                <span>ငွေဘူး ၄ ခုသို့ ခွဲဝေမည့် ပမာဏ</span>
              </span>
              <span
                className={`text-xs font-num font-bold ${
                  computedProfit < 0 ? 'text-red-600' : 'text-teal-700'
                }`}
              >
                အသားတင်အမြတ်: {formatKyat(computedProfit)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-lg bg-white border border-slate-200 p-3">
                <span className="text-slate-500">
                  ပစ္စည်းအရင်းဘူး
                  {entryMode === 'auto_percent' && (
                    <span className="font-num"> ({safeCostPercent}%)</span>
                  )}
                </span>
                <p className="mt-1 text-sm font-bold text-slate-900 font-num tabular-nums">
                  {formatKyat(previewAllocation.restock)}
                </p>
              </div>
              <div className="rounded-lg bg-white border border-slate-200 p-3">
                <span className="text-slate-500">
                  ဆိုင်တိုးချဲ့ရန်
                  <span className="font-num">
                    {' '}
                    ({entryMode === 'auto_percent' ? `ရောင်းငွေ ${effExpPct}%` : `မြတ် ${allocationSettings.expansion}%`})
                  </span>
                </span>
                <p className="mt-1 text-sm font-bold text-teal-700 font-num tabular-nums">
                  {formatKyat(previewAllocation.expansion)}
                </p>
              </div>
              <div className="rounded-lg bg-white border border-slate-200 p-3">
                <span className="text-slate-500">
                  အနာဂတ်စုငွေ
                  <span className="font-num">
                    {' '}
                    ({entryMode === 'auto_percent' ? `ရောင်းငွေ ${effSavPct}%` : `မြတ် ${allocationSettings.savings}%`})
                  </span>
                </span>
                <p className="mt-1 text-sm font-bold text-slate-900 font-num tabular-nums">
                  {formatKyat(previewAllocation.savings)}
                </p>
              </div>
              <div className="rounded-lg bg-white border border-slate-200 p-3">
                <span className="text-slate-500">
                  နေ့စဉ်သုံးငွေ
                  <span className="font-num">
                    {' '}
                    ({entryMode === 'auto_percent' ? `ရောင်းငွေ ${effDailyPct}%` : `မြတ် ${allocationSettings.daily}%`})
                  </span>
                </span>
                <p className="mt-1 text-sm font-bold text-slate-900 font-num tabular-nums">
                  {formatKyat(previewAllocation.daily)}
                </p>
              </div>
            </div>
          </div>

          {errorMsg && (
            <p className="text-sm font-medium text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
              {errorMsg}
            </p>
          )}

          {savedToast && (
            <div className="flex items-center gap-2 text-sm font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-xl px-4 py-2.5">
              <Check className="w-4 h-4 shrink-0" />
              <span>{savedToast}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full min-h-[52px] px-6 py-3.5 rounded-xl bg-teal-700 text-white font-bold text-base hover:bg-teal-800 active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2"
          >
            <Banknote className="w-5 h-5 shrink-0" />
            <span>ငွေဘူးများထဲသို့ ခွဲဝေထည့်မည်</span>
          </button>
        </form>
      </section>

      {/* Right / Bottom Column: Today's Recorded Revenue Entries */}
      <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5">
        <div className="pb-4 border-b border-slate-100">
          <h2 className="text-lg font-bold text-slate-900">
            ယနေ့ ထည့်သွင်းထားသော ရောင်းရငွေများ ({activeSales.length})
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-num">
            ရောင်းရငွေ: <span className="font-semibold text-slate-900">{formatKyat(todayTotalRevenue)}</span>
            {' · '}
            အရင်း: <span className="font-semibold text-slate-700">{formatKyat(todayTotalCost)}</span>
            {' · '}
            အမြတ်: <span className="font-semibold text-teal-700">{formatKyat(todayTotalProfit)}</span>
          </p>
        </div>

        {activeSales.length === 0 ? (
          <div className="py-12 text-center">
            <Banknote className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="mt-3 text-sm font-medium text-slate-600">
              ယနေ့အတွက် ရောင်းရငွေ မထည့်ရသေးပါ
            </p>
            <p className="mt-1 text-xs text-slate-400">
              ဒီနေ့ ရောင်းရငွေ စုစုပေါင်းကို ထည့်လိုက်ပါက အရင်းနှင့် အမြတ်ဘူးများထဲသို့ အလိုအလျောက် ခွဲပေးပါမည်။
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 mt-1">
            {activeSales.map((sale) => (
              <div key={sale.id} className="py-4 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm sm:text-base font-bold text-slate-900 truncate">
                      {sale.label}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 font-num">
                      {formatTime(sale.timestamp)} · အရင်း {formatKyat(sale.totalCost)} · မြတ်{' '}
                      <span className="text-teal-700 font-semibold">
                        {formatKyat(sale.netProfit)}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-sm sm:text-base font-bold text-slate-900 font-num tabular-nums mr-1">
                      {formatKyat(sale.totalRevenue)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditingSale(sale)}
                      className="min-h-[44px] px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap"
                      aria-label={`${sale.label} တိုး/လျှော့ ပြင်မည်`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>တိုး/လျှော့</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSale(sale)}
                      className="min-h-[44px] min-w-[44px] rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center transition-colors"
                      aria-label={`${sale.label} စာရင်းဖျက်မည်`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Compact 4-way split breakdown */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] bg-slate-50 rounded-lg p-2.5 font-num tabular-nums">
                  <div>
                    <span className="text-slate-500 block">အရင်းဘူး</span>
                    <span className="font-semibold text-slate-800">
                      {formatKyat(sale.allocation.restock)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">ဆိုင်တိုးချဲ့</span>
                    <span className="font-semibold text-teal-700">
                      {formatKyat(sale.allocation.expansion)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">အနာဂတ်စုငွေ</span>
                    <span className="font-semibold text-slate-800">
                      {formatKyat(sale.allocation.savings)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">နေ့စဉ်သုံး</span>
                    <span className="font-semibold text-slate-800">
                      {formatKyat(sale.allocation.daily)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {editingSale && (
        <AdjustRecordModal
          mode="sale"
          title="ရောင်းရငွေ အလျှော့အတိုး ပြင်ရန်"
          initialSale={editingSale}
          allocationSettings={allocationSettings}
          defaultCostPercent={defaultCostPercent}
          onSaveSale={(updatedSale) => onUpdateSale(editingSale, updatedSale)}
          onClose={() => setEditingSale(null)}
        />
      )}
    </div>
  );
};
