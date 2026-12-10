import React, { useRef, useState } from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  Download,
  Edit3,
  FileSpreadsheet,
  History,
  Plus,
  Save,
  Store,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  AllocationSettings,
  CashBoxes,
  DailySummaryRecord,
  ExpenseRecord,
  PosStoreState,
  SaleRecord,
} from '../types';
import {
  FUND_LABELS,
  exportHistoryToCsv,
  formatKyat,
  formatMyanmarDate,
  formatTime,
  getTodayDateKey,
  recalculateDailySummary,
} from '../utils/posUtils';
import { AdjustRecordModal } from './AdjustRecordModal';

interface HistoryTabProps {
  state: PosStoreState;
  allocationSettings: AllocationSettings;
  defaultCostPercent: number;
  onUpdateShopName: (name: string) => void;
  onDeleteHistoryDay: (day: DailySummaryRecord) => void;
  onUpdateHistoryDay: (
    updatedDay: DailySummaryRecord,
    cashBoxDelta: Partial<CashBoxes>
  ) => void;
  onImportState: (imported: PosStoreState) => void;
  onClearAllData: () => void;
}

type ModalTarget =
  | { type: 'edit-sale'; day: DailySummaryRecord; sale: SaleRecord }
  | { type: 'add-sale'; day: DailySummaryRecord }
  | { type: 'edit-expense'; day: DailySummaryRecord; expense: ExpenseRecord }
  | { type: 'add-expense'; day: DailySummaryRecord };

export const HistoryTab: React.FC<HistoryTabProps> = ({
  state,
  allocationSettings,
  defaultCostPercent,
  onUpdateShopName,
  onDeleteHistoryDay,
  onUpdateHistoryDay,
  onImportState,
  onClearAllData,
}) => {
  const [dateFilter, setDateFilter] = useState('');
  const [expandedDayId, setExpandedDayId] = useState<string | null>(null);
  const [shopNameDraft, setShopNameDraft] = useState(state.shopName);
  const [shopSaved, setShopSaved] = useState(false);
  const [importError, setImportError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [modalTarget, setModalTarget] = useState<ModalTarget | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filteredHistory = dateFilter
    ? state.history.filter((d) => d.dateKey === dateFilter)
    : state.history;

  const totalHistoricalRevenue = state.history.reduce((s, d) => s + d.totalRevenue, 0);
  const totalHistoricalProfit = state.history.reduce((s, d) => s + d.netProfit, 0);

  const handleSaveShopName = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = shopNameDraft.trim();
    if (!trimmed) return;
    onUpdateShopName(trimmed);
    setShopSaved(true);
    window.setTimeout(() => setShopSaved(false), 2500);
  };

  const triggerDownload = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const json = JSON.stringify(state, null, 2);
    triggerDownload(
      json,
      `stationery-pos-backup-${getTodayDateKey()}.json`,
      'application/json;charset=utf-8'
    );
    setStatusMessage('JSON Backup ဖိုင် ဒေါင်းလုဒ်ဆွဲပြီးပါပြီ။');
    window.setTimeout(() => setStatusMessage(''), 3000);
  };

  const handleExportCsv = () => {
    const csv = exportHistoryToCsv(state);
    triggerDownload(
      csv,
      `stationery-pos-records-${getTodayDateKey()}.csv`,
      'text/csv;charset=utf-8'
    );
    setStatusMessage('CSV (Excel) ဖိုင် ထုတ်ယူပြီးပါပြီ။');
    window.setTimeout(() => setStatusMessage(''), 3000);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError('');
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as PosStoreState;
        if (
          !parsed ||
          typeof parsed !== 'object' ||
          !parsed.cashBoxes ||
          !Array.isArray(parsed.history) ||
          !Array.isArray(parsed.activeSales)
        ) {
          setImportError('ဖိုင်ပုံစံ မမှန်ကန်ပါ။ ဤစနစ်မှ ထုတ်ထားသော JSON Backup ဖိုင်ကိုသာ ရွေးချယ်ပါ။');
          return;
        }
        onImportState(parsed);
      } catch {
        setImportError('JSON ဖိုင်ကို ဖတ်၍မရပါ။ ဖိုင်ပျက်စီးနေနိုင်ပါသည်။');
      } finally {
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }
    };
    reader.readAsText(file);
  };

  const handleDeleteSaleFromHistory = (day: DailySummaryRecord, sale: SaleRecord) => {
    const nextDay = recalculateDailySummary({
      ...day,
      sales: day.sales.filter((s) => s.id !== sale.id),
    });
    onUpdateHistoryDay(nextDay, {
      restock: -sale.allocation.restock,
      expansion: -sale.allocation.expansion,
      savings: -sale.allocation.savings,
      daily: -sale.allocation.daily,
    });
  };

  const handleDeleteExpenseFromHistory = (day: DailySummaryRecord, exp: ExpenseRecord) => {
    const nextDay = recalculateDailySummary({
      ...day,
      expenses: day.expenses.filter((e) => e.id !== exp.id),
    });
    onUpdateHistoryDay(nextDay, {
      [exp.fund]: exp.amount,
    });
  };

  return (
    <div className="space-y-6">
      {/* Backup & Shop Settings Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="pb-3 border-b border-slate-100">
            <h2 className="text-lg font-bold text-slate-900">
              ဒေတာ Backup နှင့် ပြန်လည်သွင်းယူခြင်း
            </h2>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              စာရင်းများအားလုံးကို ဖုန်းထဲတွင် အလိုအလျောက် သိမ်းဆည်းထားပါသည်။ APK အသစ်တင်ခြင်း သို့မဟုတ် ဖုန်းပြောင်းခြင်းများအတွက် Backup ဖိုင် ထုတ်ယူသိမ်းဆည်းထားနိုင်ပါသည်။
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={handleExportJson}
              className="min-h-[50px] px-4 py-3 rounded-xl bg-teal-700 text-white font-semibold text-sm hover:bg-teal-800 active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Export JSON</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="min-h-[50px] px-4 py-3 rounded-xl bg-slate-900 text-white font-semibold text-sm hover:bg-slate-800 active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4 shrink-0" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[50px] px-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-800 font-semibold text-sm hover:bg-slate-50 active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Upload className="w-4 h-4 shrink-0" />
              <span>Import JSON</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              className="hidden"
            />
          </div>

          {statusMessage && (
            <p className="text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-xl px-4 py-2.5">
              {statusMessage}
            </p>
          )}

          {importError && (
            <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
              {importError}
            </p>
          )}
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4">
          <form onSubmit={handleSaveShopName} className="space-y-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Store className="w-4 h-4 text-teal-700 shrink-0" />
              <span>ဆိုင်အမည် သတ်မှတ်ရန်</span>
            </h2>
            <div className="flex gap-2">
              <input
                type="text"
                value={shopNameDraft}
                onChange={(e) => setShopNameDraft(e.target.value)}
                placeholder="ဆိုင်အမည် ထည့်ပါ"
                className="flex-1 min-w-0 min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
              <button
                type="submit"
                className="min-h-[46px] px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 inline-flex items-center gap-1.5 shrink-0"
              >
                <Save className="w-4 h-4" />
                <span>သိမ်းမည်</span>
              </button>
            </div>
            {shopSaved && (
              <p className="text-xs text-teal-700 font-medium">
                ဆိုင်အမည် ပြောင်းလဲပြီးပါပြီ။
              </p>
            )}
          </form>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
            <span className="text-xs text-slate-500">
              ဒေတာအားလုံးကို အစမှ ပြန်စလိုပါက
            </span>
            <button
              type="button"
              onClick={onClearAllData}
              className="min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 border border-red-200 whitespace-nowrap"
            >
              စာရင်းအားလုံး ဖျက်မည်
            </button>
          </div>
        </section>
      </div>

      {/* Historical Daily Summaries */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <History className="w-5 h-5 text-teal-700 shrink-0" />
              <span>ရက်စွဲအလိုက် မှတ်တမ်းဟောင်းများ ({state.history.length} ရက်)</span>
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              စုစုပေါင်း ရောင်းရငွေ:{' '}
              <span className="font-num font-bold text-slate-900">
                {formatKyat(totalHistoricalRevenue)}
              </span>
              {' · '}
              စုစုပေါင်း အမြတ်:{' '}
              <span className="font-num font-bold text-teal-700">
                {formatKyat(totalHistoricalProfit)}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex items-center">
              <Calendar className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="min-h-[44px] pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-800 font-num focus:outline-none focus:ring-2 focus:ring-teal-600"
                aria-label="ရက်စွဲဖြင့် ရှာရန်"
              />
            </div>
            {dateFilter && (
              <button
                type="button"
                onClick={() => setDateFilter('')}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                အားလုံးပြမည်
              </button>
            )}
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="py-12 text-center">
            <History className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="mt-3 text-sm font-medium text-slate-600">
              {dateFilter
                ? 'ရွေးချယ်ထားသော ရက်စွဲအတွက် မှတ်တမ်းမရှိပါ။'
                : 'ပိတ်သိမ်းထားသော နေ့စဉ်မှတ်တမ်းဟောင်း မရှိသေးပါ။'}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              ပင်မစာမျက်နှာမှ &quot;ယနေ့စာရင်း ပိတ်သိမ်းမည်&quot; ကို နှိပ်ပါက ဤနေရာတွင် နေ့စဉ်မှတ်တမ်းအဖြစ် သိမ်းဆည်းပေးပါမည်။
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 mt-2">
            {filteredHistory.map((day) => {
              const isExpanded = expandedDayId === day.id;
              return (
                <div key={day.id} className="py-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <p className="text-base font-bold text-slate-900">
                        {formatMyanmarDate(day.dateKey)}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 font-num">
                        အရောင်း {day.salesCount} ကြိမ် · အသုံးစရိတ် {day.expenses.length} ကြိမ် · ပိတ်ချိန် {formatTime(day.closedAt)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                      <div className="text-left sm:text-right">
                        <p className="text-xs text-slate-500">ရောင်းရငွေ</p>
                        <p className="text-sm font-bold text-slate-900 font-num tabular-nums">
                          {formatKyat(day.totalRevenue)}
                        </p>
                      </div>
                      <div className="text-left sm:text-right">
                        <p className="text-xs text-slate-500">အသားတင်အမြတ်</p>
                        <p className="text-sm font-bold text-teal-700 font-num tabular-nums">
                          {formatKyat(day.netProfit)}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 ml-auto sm:ml-0">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedDayId(isExpanded ? null : day.id)
                          }
                          className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1 whitespace-nowrap"
                        >
                          <span>{isExpanded ? 'ပိတ်မည်' : 'အသေးစိတ်'}</span>
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteHistoryDay(day)}
                          className="min-h-[44px] min-w-[44px] rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center transition-colors"
                          aria-label={`${day.dateKey} မှတ်တမ်းဖျက်မည်`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-4 rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-4">
                      {/* Summary Numbers */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                        <div>
                          <span className="text-slate-500">အရင်း စုစုပေါင်း</span>
                          <p className="font-bold text-slate-900 font-num mt-0.5">
                            {formatKyat(day.totalCost)}
                          </p>
                        </div>
                        <div>
                          <span className="text-slate-500">ဆိုင်တိုးချဲ့ရန်</span>
                          <p className="font-bold text-slate-900 font-num mt-0.5">
                            {formatKyat(day.allocation.expansion)}
                          </p>
                        </div>
                        <div>
                          <span className="text-slate-500">အနာဂတ်စုငွေ</span>
                          <p className="font-bold text-slate-900 font-num mt-0.5">
                            {formatKyat(day.allocation.savings)}
                          </p>
                        </div>
                        <div>
                          <span className="text-slate-500">နေ့စဉ်သုံး / အသုံးစရိတ်</span>
                          <p className="font-bold text-slate-900 font-num mt-0.5">
                            {formatKyat(day.allocation.daily)} / -{formatKyat(day.totalExpenses)}
                          </p>
                        </div>
                      </div>

                      {/* Sales list with +/- Adjust & Delete */}
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <h4 className="text-xs font-bold text-slate-700">
                            အရောင်းစာရင်း ({day.sales.length})
                          </h4>
                          <button
                            type="button"
                            onClick={() => setModalTarget({ type: 'add-sale', day })}
                            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 inline-flex items-center gap-1 whitespace-nowrap"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>အရောင်းထပ်တိုးမည်</span>
                          </button>
                        </div>

                        {day.sales.length === 0 ? (
                          <p className="text-xs text-slate-400 bg-white rounded-lg border border-slate-200 px-3 py-3 text-center">
                            အရောင်းစာရင်း မရှိပါ
                          </p>
                        ) : (
                          <div className="divide-y divide-slate-200/70 bg-white rounded-lg border border-slate-200 px-3">
                            {day.sales.map((s) => (
                              <div
                                key={s.id}
                                className="py-2.5 flex items-center justify-between gap-2 text-xs"
                              >
                                <div className="min-w-0">
                                  <span className="font-semibold text-slate-900 block truncate">
                                    {s.label}
                                  </span>
                                  <span className="text-slate-500 font-num">
                                    {formatKyat(s.totalRevenue)} · အရင်း {formatKyat(s.totalCost)} · မြတ်{' '}
                                    <span className="text-teal-700 font-semibold">
                                      {formatKyat(s.netProfit)}
                                    </span>
                                  </span>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setModalTarget({ type: 'edit-sale', day, sale: s })
                                    }
                                    className="min-h-[40px] px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 font-medium hover:bg-slate-100 inline-flex items-center gap-1 whitespace-nowrap"
                                    title="အလျှော့အတိုး ပြင်ဆင်ရန်"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                    <span>တိုး/လျှော့</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteSaleFromHistory(day, s)}
                                    className="min-h-[40px] min-w-[40px] rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center"
                                    aria-label="ဖျက်မည်"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Expenses list with +/- Adjust & Delete */}
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <h4 className="text-xs font-bold text-slate-700">
                            အသုံးစရိတ်စာရင်း ({day.expenses.length})
                          </h4>
                          <button
                            type="button"
                            onClick={() => setModalTarget({ type: 'add-expense', day })}
                            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 inline-flex items-center gap-1 whitespace-nowrap"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>အသုံးစရိတ်ထပ်တိုးမည်</span>
                          </button>
                        </div>

                        {day.expenses.length === 0 ? (
                          <p className="text-xs text-slate-400 bg-white rounded-lg border border-slate-200 px-3 py-3 text-center">
                            အသုံးစရိတ်စာရင်း မရှိပါ
                          </p>
                        ) : (
                          <div className="divide-y divide-slate-200/70 bg-white rounded-lg border border-slate-200 px-3">
                            {day.expenses.map((e) => (
                              <div
                                key={e.id}
                                className="py-2.5 flex items-center justify-between gap-2 text-xs"
                              >
                                <div className="min-w-0">
                                  <span className="font-semibold text-slate-900 block truncate">
                                    {e.description}
                                  </span>
                                  <span className="text-slate-500">
                                    {FUND_LABELS[e.fund].badge} ·{' '}
                                    <span className="font-bold text-red-600 font-num">
                                      -{formatKyat(e.amount)}
                                    </span>
                                  </span>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setModalTarget({ type: 'edit-expense', day, expense: e })
                                    }
                                    className="min-h-[40px] px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 font-medium hover:bg-slate-100 inline-flex items-center gap-1 whitespace-nowrap"
                                    title="အလျှော့အတိုး ပြင်ဆင်ရန်"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                    <span>တိုး/လျှော့</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteExpenseFromHistory(day, e)}
                                    className="min-h-[40px] min-w-[40px] rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center"
                                    aria-label="ဖျက်မည်"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Adjust / Add History Record Modal */}
      {modalTarget && (modalTarget.type === 'edit-sale' || modalTarget.type === 'add-sale') && (
        <AdjustRecordModal
          mode="sale"
          title={
            modalTarget.type === 'edit-sale'
              ? 'အရောင်းစာရင်း အလျှော့အတိုး ပြင်ရန်'
              : 'မှတ်တမ်းဟောင်းထဲသို့ အရောင်းထပ်တိုးရန်'
          }
          initialSale={modalTarget.type === 'edit-sale' ? modalTarget.sale : undefined}
          dateKey={modalTarget.day.dateKey}
          allocationSettings={allocationSettings}
          defaultCostPercent={defaultCostPercent}
          showSyncOption
          onSaveSale={(savedSale, syncCashBoxes) => {
            const { day } = modalTarget;
            let nextSales: SaleRecord[];
            let delta: Partial<CashBoxes> = {};
            if (modalTarget.type === 'edit-sale') {
              const old = modalTarget.sale;
              nextSales = day.sales.map((s) => (s.id === old.id ? savedSale : s));
              if (syncCashBoxes) {
                delta = {
                  restock: savedSale.allocation.restock - old.allocation.restock,
                  expansion: savedSale.allocation.expansion - old.allocation.expansion,
                  savings: savedSale.allocation.savings - old.allocation.savings,
                  daily: savedSale.allocation.daily - old.allocation.daily,
                };
              }
            } else {
              nextSales = [savedSale, ...day.sales];
              if (syncCashBoxes) {
                delta = {
                  restock: savedSale.allocation.restock,
                  expansion: savedSale.allocation.expansion,
                  savings: savedSale.allocation.savings,
                  daily: savedSale.allocation.daily,
                };
              }
            }
            onUpdateHistoryDay(
              recalculateDailySummary({ ...day, sales: nextSales }),
              delta
            );
          }}
          onClose={() => setModalTarget(null)}
        />
      )}

      {modalTarget &&
        (modalTarget.type === 'edit-expense' || modalTarget.type === 'add-expense') && (
          <AdjustRecordModal
            mode="expense"
            title={
              modalTarget.type === 'edit-expense'
                ? 'အသုံးစရိတ် အလျှော့အတိုး ပြင်ရန်'
                : 'မှတ်တမ်းဟောင်းထဲသို့ အသုံးစရိတ်ထပ်တိုးရန်'
            }
            initialExpense={
              modalTarget.type === 'edit-expense' ? modalTarget.expense : undefined
            }
            dateKey={modalTarget.day.dateKey}
            showSyncOption
            onSaveExpense={(savedExp, syncCashBoxes) => {
              const { day } = modalTarget;
              let nextExpenses: ExpenseRecord[];
              const delta: Partial<CashBoxes> = {};
              if (modalTarget.type === 'edit-expense') {
                const old = modalTarget.expense;
                nextExpenses = day.expenses.map((e) => (e.id === old.id ? savedExp : e));
                if (syncCashBoxes) {
                  delta[old.fund] = (delta[old.fund] || 0) + old.amount;
                  delta[savedExp.fund] = (delta[savedExp.fund] || 0) - savedExp.amount;
                }
              } else {
                nextExpenses = [savedExp, ...day.expenses];
                if (syncCashBoxes) {
                  delta[savedExp.fund] = -savedExp.amount;
                }
              }
              onUpdateHistoryDay(
                recalculateDailySummary({ ...day, expenses: nextExpenses }),
                delta
              );
            }}
            onClose={() => setModalTarget(null)}
          />
        )}
    </div>
  );
};
