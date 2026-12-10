import {
  AllocationSettings,
  CashBoxes,
  DailySummaryRecord,
  ExpensePreset,
  FundType,
  PosStoreState,
  SaleAllocation,
  SaleRecord,
} from '../types';

export const STORAGE_KEY = 'myanmar_stationery_pos_v1';

export const DEFAULT_COST_PERCENT = 60;

export const DEFAULT_ALLOCATION: AllocationSettings = {
  expansion: 50,
  savings: 30,
  daily: 20,
};

export interface ShopMixPreset {
  id: string;
  label: string;
  costPercent: number;
  hint: string;
}

export const SHOP_MIX_PRESETS: ShopMixPreset[] = [
  {
    id: 'stationery',
    label: 'စာရေးကိရိယာ အများစု',
    costPercent: 70,
    hint: 'စာအုပ်/ဘောပင် လက်လီအရောင်းများသည့်နေ့ (အရင်း 70%)',
  },
  {
    id: 'balanced',
    label: 'ပုံမှန် ရောနှော',
    costPercent: 60,
    hint: 'စာရေးကိရိယာနှင့် မိတ္တူ မျှတစွာရောင်းရသည့်နေ့ (အရင်း 60%)',
  },
  {
    id: 'photocopy',
    label: 'မိတ္တူ / Print အဓိက',
    costPercent: 35,
    hint: 'မိတ္တူ၊ Print နှင့် Lamination အများစုဖြစ်သည့်နေ့ (အရင်း 35%)',
  },
];

export const REVENUE_LABELS: string[] = [
  'တစ်နေ့တာ ရောင်းရငွေ',
  'မနက်ပိုင်း ရောင်းရငွေ',
  'ညနေပိုင်း ရောင်းရငွေ',
  'မိတ္တူနှင့် Print ဝင်ငွေ',
];

export const EXPENSE_PRESETS: ExpensePreset[] = [
  { id: 'exp-paper', label: 'စက္ကူဖိုး', fund: 'restock' },
  { id: 'exp-ink', label: 'မင်ဘူးဖိုး', fund: 'restock' },
  { id: 'exp-elec', label: 'မီးဖိုး / ရေဖိုး', fund: 'daily' },
  { id: 'exp-snack', label: 'မုန့်ဖိုး / ထမင်းဖိုး', fund: 'daily' },
  { id: 'exp-equip', label: 'ဆိုင်သုံးပစ္စည်းဝယ်', fund: 'expansion' },
];

export const FUND_LABELS: Record<FundType, { title: string; subtitle: string; badge: string }> = {
  restock: {
    title: 'ပစ္စည်းပြန်ဖြည့်ရန် အရင်းဘူး',
    subtitle: 'ပစ္စည်းအရင်းအနှီး ၁၀၀% စုစည်းထားသည့်ဘူး',
    badge: 'အရင်းဘူး',
  },
  expansion: {
    title: 'ဆိုင်တိုးချဲ့ရန်',
    subtitle: 'စက်ပစ္စည်းနှင့် ဆိုင်တိုးချဲ့မှု ရန်ပုံငွေ',
    badge: 'ဆိုင်တိုးချဲ့ရန်',
  },
  savings: {
    title: 'အနာဂတ်စုငွေ',
    subtitle: 'ရေရှည်အတွက် သီးသန့်စုဆောင်းငွေ',
    badge: 'အနာဂတ်စုငွေ',
  },
  daily: {
    title: 'နေ့စဉ်သုံးငွေ',
    subtitle: 'နေ့စဉ် မီးဖိုး၊ မုန့်ဖိုးနှင့် အထွေထွေသုံးငွေ',
    badge: 'နေ့စဉ်သုံးငွေ',
  },
};

export function createInitialState(): PosStoreState {
  return {
    version: 2,
    shopName: 'စာရေးကိရိယာနှင့် မိတ္တူဆိုင်',
    defaultCostPercent: DEFAULT_COST_PERCENT,
    activeSales: [],
    activeExpenses: [],
    cashBoxes: {
      restock: 0,
      expansion: 0,
      savings: 0,
      daily: 0,
    },
    allocationSettings: { ...DEFAULT_ALLOCATION },
    history: [],
  };
}

function normalizeSaleRecord(raw: Record<string, unknown>): SaleRecord {
  const totalRevenue = Number(raw.totalRevenue) || 0;
  const totalCost = Number(raw.totalCost) || 0;
  const netProfit =
    typeof raw.netProfit === 'number' ? raw.netProfit : totalRevenue - totalCost;
  const rawAlloc = (raw.allocation as Partial<SaleAllocation>) || {};
  return {
    id: String(raw.id || generateId()),
    label:
      typeof raw.label === 'string' && raw.label.trim()
        ? raw.label
        : typeof raw.itemName === 'string' && raw.itemName.trim()
          ? raw.itemName
          : 'တစ်နေ့တာ ရောင်းရငွေ',
    totalRevenue,
    totalCost,
    netProfit,
    allocation: {
      restock: Number(rawAlloc.restock) ?? totalCost,
      expansion: Number(rawAlloc.expansion) || 0,
      savings: Number(rawAlloc.savings) || 0,
      daily: Number(rawAlloc.daily) || 0,
    },
    timestamp: String(raw.timestamp || new Date().toISOString()),
    dateKey: String(raw.dateKey || getTodayDateKey()),
  };
}

export function loadPosState(): PosStoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<PosStoreState>;
    const initial = createInitialState();
    const costPct = Number(parsed.defaultCostPercent);
    return {
      version: 2,
      shopName:
        typeof parsed.shopName === 'string' && parsed.shopName.trim()
          ? parsed.shopName
          : initial.shopName,
      defaultCostPercent:
        !Number.isNaN(costPct) && costPct >= 0 && costPct <= 100
          ? costPct
          : DEFAULT_COST_PERCENT,
      activeSales: Array.isArray(parsed.activeSales)
        ? parsed.activeSales.map((s) => normalizeSaleRecord(s as unknown as Record<string, unknown>))
        : [],
      activeExpenses: Array.isArray(parsed.activeExpenses) ? parsed.activeExpenses : [],
      cashBoxes: {
        restock: Number(parsed.cashBoxes?.restock) || 0,
        expansion: Number(parsed.cashBoxes?.expansion) || 0,
        savings: Number(parsed.cashBoxes?.savings) || 0,
        daily: Number(parsed.cashBoxes?.daily) || 0,
      },
      allocationSettings: validateAllocationSettings(parsed.allocationSettings)
        ? parsed.allocationSettings!
        : { ...DEFAULT_ALLOCATION },
      history: Array.isArray(parsed.history)
        ? parsed.history.map((h) => ({
            ...h,
            sales: Array.isArray(h.sales)
              ? h.sales.map((s) => normalizeSaleRecord(s as unknown as Record<string, unknown>))
              : [],
          }))
        : [],
    };
  } catch {
    return createInitialState();
  }
}

export function savePosState(state: PosStoreState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage quota exceeded or unavailable
  }
}

export function validateAllocationSettings(settings?: AllocationSettings | null): boolean {
  if (!settings) return false;
  const { expansion, savings, daily } = settings;
  if (
    typeof expansion !== 'number' ||
    typeof savings !== 'number' ||
    typeof daily !== 'number' ||
    expansion < 0 ||
    savings < 0 ||
    daily < 0
  ) {
    return false;
  }
  return Math.round(expansion + savings + daily) === 100;
}

export function calculateAllocation(
  totalCost: number,
  netProfit: number,
  settings: AllocationSettings
): SaleAllocation {
  const expansion = Math.round((netProfit * settings.expansion) / 100);
  const savings = Math.round((netProfit * settings.savings) / 100);
  const daily = netProfit - expansion - savings;
  return {
    restock: totalCost,
    expansion,
    savings,
    daily,
  };
}

export function recalculateDailySummary(day: DailySummaryRecord): DailySummaryRecord {
  const totalRevenue = day.sales.reduce((s, r) => s + r.totalRevenue, 0);
  const totalCost = day.sales.reduce((s, r) => s + r.totalCost, 0);
  const netProfit = totalRevenue - totalCost;
  const totalExpenses = day.expenses.reduce((s, e) => s + e.amount, 0);
  const allocation = day.sales.reduce(
    (acc, r) => ({
      restock: acc.restock + r.allocation.restock,
      expansion: acc.expansion + r.allocation.expansion,
      savings: acc.savings + r.allocation.savings,
      daily: acc.daily + r.allocation.daily,
    }),
    { restock: 0, expansion: 0, savings: 0, daily: 0 }
  );
  return {
    ...day,
    totalRevenue,
    totalCost,
    netProfit,
    totalExpenses,
    salesCount: day.sales.length,
    allocation,
  };
}

export interface ShopInsight {
  id: string;
  level: 'good' | 'warning' | 'info';
  title: string;
  detail: string;
}

export function buildShopInsights(
  todayRevenue: number,
  todayProfit: number,
  cashBoxes: CashBoxes,
  history: DailySummaryRecord[]
): ShopInsight[] {
  const insights: ShopInsight[] = [];

  if (cashBoxes.daily < 0) {
    insights.push({
      id: 'daily-negative',
      level: 'warning',
      title: 'နေ့စဉ်သုံးငွေဘူး လိုငွေပြနေပါသည်',
      detail: `နေ့စဉ်သုံးငွေဘူးတွင် ${formatKyat(cashBoxes.daily)} ဖြစ်နေပါသည်။ အသုံးစရိတ်လျှော့ချရန် သို့မဟုတ် အခြားငွေဘူးမှ ညှိနှိုင်းလွှဲပြောင်းရန် လိုအပ်ပါသည်။`,
    });
  } else if (cashBoxes.daily > 0 && cashBoxes.daily < 5000 && todayRevenue > 0) {
    insights.push({
      id: 'daily-low',
      level: 'warning',
      title: 'နေ့စဉ်သုံးငွေဘူး လက်ကျန်နည်းနေပါသည်',
      detail: 'မီးဖိုး၊ ရေဖိုးနှင့် အထွေထွေသုံးငွေများအတွက် လက်ကျန် ၅,၀၀၀ ကျပ်အောက် ရောက်နေပါသည်။',
    });
  }

  if (cashBoxes.restock >= 100000) {
    insights.push({
      id: 'restock-ready',
      level: 'good',
      title: 'ပစ္စည်းပြန်ဖြည့်ရန် အရင်းငွေ အဆင်သင့်ရှိနေပါသည်',
      detail: `အရင်းဘူးထဲတွင် ${formatKyat(cashBoxes.restock)} စုမိနေပြီဖြစ်၍ A4 စက္ကူ၊ မင်ဘူးနှင့် ရောင်းကုန်ပစ္စည်းများ ဝယ်ယူဖြည့်တင်းနိုင်ပါသည်။`,
    });
  }

  if (history.length > 0 && todayRevenue > 0) {
    const avgRevenue =
      history.reduce((sum, d) => sum + d.totalRevenue, 0) / history.length;
    const diffPct = avgRevenue > 0 ? Math.round(((todayRevenue - avgRevenue) / avgRevenue) * 100) : 0;
    if (diffPct >= 10) {
      insights.push({
        id: 'above-avg',
        level: 'good',
        title: `ပုံမှန်ပျမ်းမျှထက် +${diffPct}% ရောင်းအားပိုကောင်းနေပါသည်`,
        detail: `ယခင် ပိတ်သိမ်းပြီးရက်များ၏ ပျမ်းမျှရောင်းရငွေ (${formatKyat(avgRevenue)}) ထက် ယနေ့ ပိုမိုရရှိထားပါသည်။`,
      });
    } else if (diffPct <= -15) {
      insights.push({
        id: 'below-avg',
        level: 'info',
        title: `ပုံမှန်ပျမ်းမျှထက် ${Math.abs(diffPct)}% ရောင်းအားလျော့နည်းနေပါသည်`,
        detail: `ယခင် ပျမ်းမျှရောင်းရငွေမှာ ${formatKyat(avgRevenue)} ဖြစ်ပါသည်။ နေ့စဉ်အသုံးစရိတ်ကို ချင့်ချိန်သုံးစွဲရန် အကြံပြုပါသည်။`,
      });
    }
  }

  if (insights.length === 0) {
    if (todayRevenue === 0 && cashBoxes.restock === 0 && cashBoxes.expansion === 0) {
      insights.push({
        id: 'getting-started',
        level: 'info',
        title: 'နေ့စဉ်ငွေစာရင်း စတင်အသုံးပြုနည်း',
        detail:
          'ညနေဆိုင်ပိတ်ချိန် သို့မဟုတ် ရောင်းရငွေရရှိချိန်တွင် "ငွေသွင်း/ခွဲ" စာမျက်နှာ၌ ရောင်းရငွေပမာဏကို ထည့်သွင်းလိုက်ရုံဖြင့် ငွေဘူး ၄ ခုသို့ အလိုအလျောက် ခွဲပေးပါမည်။',
      });
    } else if (todayProfit > 0) {
      insights.push({
        id: 'healthy-flow',
        level: 'good',
        title: 'ငွေစာရင်း စီးဆင်းမှု ကောင်းမွန်နေပါသည်',
        detail: `ယနေ့ အသားတင်အမြတ် ${formatKyat(todayProfit)} ရရှိထားပြီး အရင်းဘူးနှင့် စုငွေဘူးများသို့ စနစ်တကျ ခွဲဝေပြီးဖြစ်ပါသည်။`,
      });
    }
  }

  return insights;
}

export function formatKyat(amount: number): string {
  const rounded = Math.round(amount);
  const sign = rounded < 0 ? '-' : '';
  const absFormatted = Math.abs(rounded).toLocaleString('en-US');
  return `${sign}${absFormatted} ကျပ်`;
}

export function getTodayDateKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatMyanmarDate(dateKey: string): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  const [year, month, day] = parts;
  const monthNames = [
    'ဇန်နဝါရီ',
    'ဖေဖော်ဝါရီ',
    'မတ်',
    'ဧပြီ',
    'မေ',
    'ဇွန်',
    'ဇူလိုင်',
    'ဩဂုတ်',
    'စက်တင်ဘာ',
    'အောက်တိုဘာ',
    'နိုဝင်ဘာ',
    'ဒီဇင်ဘာ',
  ];
  const mIndex = parseInt(month, 10) - 1;
  const mLabel = monthNames[mIndex] || month;
  return `${year} ခုနှစ်၊ ${mLabel} ${parseInt(day, 10)} ရက်`;
}

export function formatTime(isoString: string): string {
  try {
    const d = new Date(isoString);
    return d.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return '';
  }
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function exportHistoryToCsv(state: PosStoreState): string {
  const headers = [
    'အမျိုးအစား',
    'ရက်စွဲ',
    'အချိန်',
    'အကြောင်းအရာ',
    'အရင်း (ကျပ်)',
    'ရောင်းရငွေ / အသုံးစရိတ် (ကျပ်)',
    'အသားတင်အမြတ် (ကျပ်)',
    'ငွေဘူး ခွဲဝေမှု / မှတ်ချက်',
  ];

  const rows: string[][] = [];

  const pushSale = (sale: SaleRecord, status: string) => {
    rows.push([
      `ရောင်းရငွေ (${status})`,
      sale.dateKey,
      formatTime(sale.timestamp),
      sale.label,
      String(sale.totalCost),
      String(sale.totalRevenue),
      String(sale.netProfit),
      `အရင်းဘူး: ${sale.allocation.restock} | တိုးချဲ့: ${sale.allocation.expansion} | စုငွေ: ${sale.allocation.savings} | နေ့စဉ်သုံး: ${sale.allocation.daily}`,
    ]);
  };

  const pushExpense = (exp: PosStoreState['activeExpenses'][number], status: string) => {
    rows.push([
      `အသုံးစရိတ် (${status})`,
      exp.dateKey,
      formatTime(exp.timestamp),
      exp.description,
      '0',
      String(-exp.amount),
      '0',
      FUND_LABELS[exp.fund].badge,
    ]);
  };

  state.activeSales.forEach((s) => pushSale(s, 'ယနေ့'));
  state.activeExpenses.forEach((e) => pushExpense(e, 'ယနေ့'));

  state.history.forEach((day) => {
    day.sales.forEach((s) => pushSale(s, 'စာရင်းပိတ်ပြီး'));
    day.expenses.forEach((e) => pushExpense(e, 'စာရင်းပိတ်ပြီး'));
  });

  const escapeCell = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const csvBody = [headers, ...rows].map((row) => row.map(escapeCell).join(',')).join('\n');
  return `\uFEFF${csvBody}`;
}
