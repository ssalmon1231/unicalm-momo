/**
 * DOMINO ENGINE — mọi con số tiền/ngày/bữa/điểm của UniCalm được tính ở đây.
 * Chủ file: Người 2. Hàm thuần: không I/O, không Date.now() (nhận `now` qua tham số).
 *
 * Quy ước: tiền là số nguyên VND, làm tròn cuối bằng Math.floor. Ngân sách sale làm tròn xuống
 * bội 10.000đ, hạn mức bội 50.000đ. Ngày theo Asia/Ho_Chi_Minh dạng 'YYYY-MM-DD'.
 * Test vàng: src/lib/__tests__/dominoEngine.test.ts (bảng A1).
 */
import type {
  AccountState, BnplBill, DominoMonth, DominoResult, DominoScenario, FinancialSnapshot, ISODate,
  InterventionPackage, MealEquivalent, MicroCut, MonthLabel, Order, RiskMetrics, SafeToSpendPlan,
  Severity, SpendCategory, StudentProfile, Transaction, VND,
} from '@/types';

export const ENGINE_CONFIG = {
  alphaByState: {
    HEALTHY: 0.35, AIRLOCK_WARNING: 0.25, ROLLOVER_RISK: 0.15, SOFT_LOCKED: 0, DEBT_EXIT_MODE: 0.1,
  } satisfies Record<AccountState, number>,
  mealPrice: 35_000,
  mealsPerDay: 2,
  rolloverFeeRate: 0.05,
  recurringMinMonths: 2,
  recurringMaxVariance: 0.15,
  airlockLeadHours: 48,
  chronicRespendThreshold: 0.7,
  rolloverMonthThreshold: 0.5,
  limitStepPct: 0.15,
  limitStepPctHigh: 0.2,
  limitFloor: 300_000,
  cooldownHours: 48,
  bufferMealDays: 3,
  defaultDueDay: 10,
  essentialCategories: ['RENT', 'UTILITIES', 'FOOD_ESSENTIAL', 'TRANSPORT', 'EDUCATION'] as SpendCategory[],
  /** Nhóm có thể là chi phí cố định định kỳ (F). TRANSPORT/EDUCATION tính vào V (bảng A1). */
  fixedCategories: ['RENT', 'UTILITIES', 'FOOD_ESSENTIAL'] as SpendCategory[],
  microCutPriority: ['ENTERTAINMENT', 'SHOPPING', 'FOOD_DELIVERY', 'OTHER'] as SpendCategory[],
} as const;

// ---------------------------------------------------------------------------
// Tiện ích ngày (Asia/Ho_Chi_Minh = UTC+7, không có giờ mùa hè)
// ---------------------------------------------------------------------------
const VN_OFFSET_MS = 7 * 3600 * 1000;

/** 'YYYY-MM-DD' theo giờ Việt Nam. */
export function vnDate(at: string | Date): ISODate {
  const t = typeof at === 'string' ? Date.parse(at) : at.getTime();
  return new Date(t + VN_OFFSET_MS).toISOString().slice(0, 10);
}
/** 'YYYY-MM' của tháng chứa ngày, cộng thêm `add` tháng. */
export function addMonths(ym: string, add: number): string {
  const [y, m] = ym.split('-').map(Number);
  const idx = y * 12 + (m - 1) + add;
  return `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, '0')}`;
}
export function daysInMonth(ym: string): number {
  const [y, m] = ym.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}
const pad2 = (n: number) => String(n).padStart(2, '0');

function median(xs: number[]): number {
  if (xs.length === 0) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

// ---------------------------------------------------------------------------
// 1. Chi phí cố định, D, V, H
// ---------------------------------------------------------------------------
export interface RecurringCost {
  merchant: string; category: SpendCategory; monthlyAmount: VND;
  /** Ngày trừ tiền trong tháng; null = chi nhiều lần trong tháng → chia đều theo ngày. */
  usualDay: number | null;
}

/** 3 tháng trọn vẹn trước tháng của `now` (vd now = 12/12 → 09, 10, 11). */
export function lookbackMonths(now: string): string[] {
  const cur = vnDate(now).slice(0, 7);
  return [addMonths(cur, -3), addMonths(cur, -2), addMonths(cur, -1)];
}

export function inferRecurringFixedCosts(txns: Transaction[], now: string): RecurringCost[] {
  const months = lookbackMonths(now);
  const groups = new Map<string, { merchant: string; category: SpendCategory; byMonth: Map<string, { sum: number; days: number[] }> }>();
  for (const t of txns) {
    if (!(ENGINE_CONFIG.fixedCategories as readonly string[]).includes(t.category)) continue;
    const d = vnDate(t.occurredAt);
    const ym = d.slice(0, 7);
    if (!months.includes(ym)) continue;
    const key = `${t.merchant}|${t.category}`;
    if (!groups.has(key)) groups.set(key, { merchant: t.merchant, category: t.category, byMonth: new Map() });
    const g = groups.get(key)!;
    if (!g.byMonth.has(ym)) g.byMonth.set(ym, { sum: 0, days: [] });
    const m = g.byMonth.get(ym)!;
    m.sum += t.amount;
    m.days.push(Number(d.slice(8, 10)));
  }
  const out: RecurringCost[] = [];
  for (const g of groups.values()) {
    if (g.byMonth.size < ENGINE_CONFIG.recurringMinMonths) continue;
    const sums = [...g.byMonth.values()].map((m) => m.sum);
    const med = median(sums);
    if (med <= 0) continue;
    if (sums.some((s) => Math.abs(s - med) / med > ENGINE_CONFIG.recurringMaxVariance)) continue;
    const counts = [...g.byMonth.values()].map((m) => m.days.length);
    const allDays = [...g.byMonth.values()].flatMap((m) => m.days);
    out.push({
      merchant: g.merchant, category: g.category, monthlyAmount: Math.floor(med),
      usualDay: median(counts) > 1 ? null : Math.floor(median(allDays)),
    });
  }
  return out.sort((a, b) => b.monthlyAmount - a.monthlyAmount);
}

export interface Disposable {
  allowance: VND; fixedCosts: VND; disposable: VND; variableEssentials: VND; habitualBnpl: VND;
  recurring: RecurringCost[];
}

export function computeDisposable(profile: Pick<StudentProfile, 'monthlyAllowance'>, txns: Transaction[], now: string): Disposable {
  const months = lookbackMonths(now);
  const recurring = inferRecurringFixedCosts(txns, now);
  const fixedKeys = new Set(recurring.map((r) => `${r.merchant}|${r.category}`));
  const F = recurring.reduce((s, r) => s + r.monthlyAmount, 0);
  const vByMonth = months.map(() => 0);
  const hByMonth = months.map(() => 0);
  for (const t of txns) {
    const i = months.indexOf(vnDate(t.occurredAt).slice(0, 7));
    if (i < 0) continue;
    const essential = (ENGINE_CONFIG.essentialCategories as readonly string[]).includes(t.category);
    if (essential && !fixedKeys.has(`${t.merchant}|${t.category}`)) vByMonth[i] += t.amount;
    if (t.paymentMethod === 'BNPL' && !t.isSale) hByMonth[i] += t.amount;
  }
  const A = profile.monthlyAllowance;
  return {
    allowance: A, fixedCosts: F, disposable: Math.max(0, A - F),
    variableEssentials: Math.floor(median(vByMonth)), habitualBnpl: Math.floor(median(hByMonth)),
    recurring,
  };
}

// ---------------------------------------------------------------------------
// 2. Airlock cap
// ---------------------------------------------------------------------------
export function computeAirlockCap(disposable: VND, state: AccountState, baseClosingT: VND): VND {
  const alpha = ENGINE_CONFIG.alphaByState[state];
  const raw = alpha * disposable - Math.max(0, -baseClosingT);
  return Math.max(0, Math.floor(raw / 10_000) * 10_000);
}

// ---------------------------------------------------------------------------
// 3. Domino 3 tháng
// ---------------------------------------------------------------------------
export interface DominoInput {
  now: string;
  allowance: VND;
  recurring: RecurringCost[];
  variableEssentials: VND;
  habitualBnpl: VND;
  /** Bill Ví trả sau đến hạn trong tháng T (chưa trả). */
  dueThisMonth: VND;
  /** Số dư đầu tháng T (mặc định 0). */
  openingT?: VND;
  allowanceDay?: number;
  dueDay?: number;
  /** Đơn mua bằng Ví trả sau trong tháng T (0 nếu không mua). */
  purchase: VND;
  installmentMonths?: 1 | 3 | 6;
}

/** Chia P thành n kỳ: mỗi kỳ floor(P/n), phần dư cộng vào kỳ cuối. */
export function splitInstallments(principal: VND, n: number): VND[] {
  const each = Math.floor(principal / n);
  const parts = Array.from({ length: n }, () => each);
  parts[n - 1] += principal - each * n;
  return parts;
}

const LABELS: MonthLabel[] = ['T', 'T+1', 'T+2'];

function simulate(input: DominoInput, purchase: VND): DominoScenario {
  const F = input.recurring.reduce((s, r) => s + r.monthlyAmount, 0);
  const A = input.allowance;
  const V = input.variableEssentials;
  const H = input.habitualBnpl;
  const n = input.installmentMonths ?? 1;
  const parts = purchase > 0 ? splitInstallments(purchase, n) : [];
  const startYm = vnDate(input.now).slice(0, 7);

  let opening = input.openingT ?? 0;
  let due = input.dueThisMonth;
  let fee = 0;
  let totalFee = 0;
  const months: DominoMonth[] = [];
  for (let m = 0; m < 3; m++) {
    const ym = addMonths(startYm, m);
    const closing = opening + A - F - V - due;
    const deficit = Math.max(0, -closing);
    const zero = findZeroBalanceDay({
      ym, opening, allowance: A, allowanceDay: input.allowanceDay ?? 1, recurring: input.recurring,
      variableEssentials: V, bnplDue: due, dueDay: input.dueDay ?? ENGINE_CONFIG.defaultDueDay,
    });
    months.push({
      label: LABELS[m], monthStart: `${ym}-01`, opening, inflow: A, fixedCosts: F, variableEssentials: V,
      bnplDue: due, rolloverFee: fee, closing, deficit, zeroBalanceDay: zero,
    });
    totalFee += fee;
    // Tháng sau: P_m (kỳ góp phát sinh từ đơn ở tháng T) + H + gối đầu phần thiếu kèm phí.
    const nextPurchase = parts[m] ?? 0;
    const rolled = Math.floor(deficit * (1 + ENGINE_CONFIG.rolloverFeeRate));
    fee = rolled - deficit;
    due = nextPurchase + H + rolled;
    opening = Math.max(0, closing);
  }
  return { months: months as DominoScenario['months'], totalRolloverCost: totalFee };
}

export function simulateDomino(input: DominoInput): DominoResult {
  const withPurchase = simulate(input, input.purchase);
  const withoutPurchase = simulate(input, 0);
  const first = withPurchase.months.find((m) => m.zeroBalanceDay !== null);
  return {
    withPurchase, withoutPurchase,
    firstZeroBalance: first
      ? { label: first.label, date: `${first.monthStart.slice(0, 8)}${pad2(first.zeroBalanceDay!)}` }
      : null,
  };
}

// ---------------------------------------------------------------------------
// 4. Ngày chạm 0đ trong một tháng (mô phỏng từng ngày)
// ---------------------------------------------------------------------------
export interface DailySimInput {
  ym: string; opening: VND; allowance: VND; allowanceDay: number; recurring: RecurringCost[];
  variableEssentials: VND; bnplDue: VND; dueDay: number;
}

/** Số dư cuối từng ngày (index 0 = ngày 1). */
export function dailyBalances(input: DailySimInput): VND[] {
  const days = daysInMonth(input.ym);
  // Chi hằng ngày = V + các khoản cố định chi nhiều lần trong tháng; chia đều, phần dư dồn ngày cuối.
  const spread = input.variableEssentials + input.recurring.filter((r) => r.usualDay === null).reduce((s, r) => s + r.monthlyAmount, 0);
  const perDay = Math.floor(spread / days);
  const lastDayExtra = spread - perDay * days;
  const clampDay = (d: number) => Math.min(Math.max(1, d), days);
  let bal = input.opening;
  const out: VND[] = [];
  for (let d = 1; d <= days; d++) {
    if (d === clampDay(input.allowanceDay)) bal += input.allowance;
    for (const r of input.recurring) if (r.usualDay !== null && clampDay(r.usualDay) === d) bal -= r.monthlyAmount;
    if (d === clampDay(input.dueDay)) bal -= input.bnplDue;
    bal -= perDay + (d === days ? lastDayExtra : 0);
    out.push(bal);
  }
  return out;
}

/** Ngày đầu tiên (1–31) số dư < 0, null nếu cả tháng không âm. */
export function findZeroBalanceDay(input: DailySimInput): number | null {
  const i = dailyBalances(input).findIndex((b) => b < 0);
  return i < 0 ? null : i + 1;
}

// ---------------------------------------------------------------------------
// 5. Quy đổi bữa ăn
// ---------------------------------------------------------------------------
export function toMealEquivalent(amount: VND, mealPrice: VND = ENGINE_CONFIG.mealPrice): MealEquivalent {
  const a = Math.max(0, amount);
  return {
    amount: a, mealPrice,
    meals: Math.floor(a / mealPrice),
    days: Math.floor(a / (mealPrice * ENGINE_CONFIG.mealsPerDay)),
  };
}

// ---------------------------------------------------------------------------
// 6. Safe-to-spend + micro-cuts
// ---------------------------------------------------------------------------
export interface SafeToSpendInput {
  now: string;
  /** Số dư ví hiện tại. */
  balance: VND;
  /** Chi cố định còn phải trả từ hôm nay đến cuối tháng. */
  remainingFixed: VND;
  /** Bill Ví trả sau đến hạn trước cuối tháng. */
  bnplDueBeforeMonthEnd: VND;
  mealPrice: VND;
  /** Thiếu hụt dự kiến tháng T+1 (R_{T+1}). */
  projectedDeficit: VND;
  /** Ngày đến hạn của tháng sau (mặc định 10). */
  dueDay?: number;
  /** Chi tiêu 3 tháng gần nhất để tính mức chi mỗi ngày theo nhóm. */
  txns: Transaction[];
}

export function computeSafeToSpend(input: SafeToSpendInput): SafeToSpendPlan {
  const today = vnDate(input.now);
  const ym = today.slice(0, 7);
  const day = Number(today.slice(8, 10));
  const daysRemaining = daysInMonth(ym) - day + 1;
  const buffer = ENGINE_CONFIG.bufferMealDays * ENGINE_CONFIG.mealsPerDay * input.mealPrice;
  const free = input.balance - input.remainingFixed - input.bnplDueBeforeMonthEnd - buffer;
  const daily = Math.max(0, Math.floor(free / (daysRemaining * 1000)) * 1000);
  // Số ngày từ hôm nay đến ngày đến hạn tháng sau.
  const dueDay = input.dueDay ?? ENGINE_CONFIG.defaultDueDay;
  const daysToDue = daysRemaining + dueDay - 1;
  const requiredCutPerDay = input.projectedDeficit > 0 ? Math.ceil(input.projectedDeficit / daysToDue) : 0;
  return {
    dailySafeToSpend: daily, daysRemaining, requiredCutPerDay,
    microCuts: buildMicroCuts(requiredCutPerDay, dailySpendByCategory(input.txns, input.now)),
  };
}

/** Chi trung bình mỗi ngày theo nhóm trong 3 tháng gần nhất (làm tròn xuống 1.000đ). */
export function dailySpendByCategory(txns: Transaction[], now: string): Partial<Record<SpendCategory, VND>> {
  const months = lookbackMonths(now);
  const totalDays = months.reduce((s, ym) => s + daysInMonth(ym), 0);
  const sums: Partial<Record<SpendCategory, number>> = {};
  for (const t of txns) {
    if (!months.includes(vnDate(t.occurredAt).slice(0, 7))) continue;
    if (t.category === 'BNPL_REPAYMENT') continue;
    sums[t.category] = (sums[t.category] ?? 0) + t.amount;
  }
  const out: Partial<Record<SpendCategory, VND>> = {};
  for (const [c, s] of Object.entries(sums)) out[c as SpendCategory] = Math.floor(s / totalDays / 1000) * 1000;
  return out;
}

export function buildMicroCuts(requiredPerDay: VND, dailyByCategory: Partial<Record<SpendCategory, VND>>): MicroCut[] {
  const cuts: MicroCut[] = [];
  let left = requiredPerDay;
  for (const category of ENGINE_CONFIG.microCutPriority) {
    if (left <= 0) break;
    const currentDaily = dailyByCategory[category] ?? 0;
    if (currentDaily <= 0) continue;
    const saving = Math.min(currentDaily, left);
    cuts.push({ category, currentDaily, targetDaily: currentDaily - saving, savingPerDay: saving });
    left -= saving;
  }
  return cuts;
}

// ---------------------------------------------------------------------------
// 7. Giảm hạn mức theo bậc
// ---------------------------------------------------------------------------
export function computeSteppedLimit(limit: VND, chronicScore: number, rolloverMonths: number) {
  const stepPct = chronicScore >= 70 || rolloverMonths >= 2 ? ENGINE_CONFIG.limitStepPctHigh : ENGINE_CONFIG.limitStepPct;
  const toLimit = Math.max(ENGINE_CONFIG.limitFloor, Math.floor((limit * (1 - stepPct)) / 50_000) * 50_000);
  return { fromLimit: limit, toLimit, stepPct };
}

// ---------------------------------------------------------------------------
// 8. Điểm chronic
// ---------------------------------------------------------------------------
export interface ChronicInput { respend72hRatio: number; consecutiveRolloverMonths: number; dti: number; utilization: number; velocityPerHour: number; velocityBaseline: number }

export function computeChronicScore(m: ChronicInput): { chronicScore: number; chronicFlag: boolean; severity: Severity; levelVi: string } {
  const base = Math.max(1, m.velocityBaseline);
  const raw = 0.35 * Math.min(1, m.respend72hRatio / ENGINE_CONFIG.chronicRespendThreshold)
    + 0.25 * Math.min(1, m.consecutiveRolloverMonths / 3)
    + 0.2 * Math.min(1, Math.max(0, m.dti))
    + 0.1 * Math.min(1, Math.max(0, m.utilization))
    + 0.1 * Math.min(1, m.velocityPerHour / (5 * base));
  const chronicScore = Math.max(0, Math.min(100, Math.round(100 * raw)));
  return {
    chronicScore,
    chronicFlag: m.respend72hRatio > ENGINE_CONFIG.chronicRespendThreshold,
    severity: chronicScore >= 85 ? 'CRITICAL' : chronicScore >= 70 ? 'HIGH' : chronicScore >= 40 ? 'MEDIUM' : 'LOW',
    levelVi: chronicScore >= 85 ? 'Nghiêm trọng' : chronicScore >= 70 ? 'Cao' : chronicScore >= 40 ? 'Trung bình' : 'Thấp',
  };
}

// ---------------------------------------------------------------------------
// Ghép lại cho route: snapshot + domino từ hồ sơ, giao dịch, bill
// ---------------------------------------------------------------------------
export interface StudentFinance {
  disp: Disposable; snapshot: FinancialSnapshot; dueThisMonth: VND; baseClosingT: VND;
}

/** Bill Ví trả sau còn phải trả, đến hạn trong tháng của `now`. */
export function dueInMonth(bills: BnplBill[], now: string): VND {
  const ym = vnDate(now).slice(0, 7);
  return bills
    .filter((b) => b.dueDate.slice(0, 7) === ym && b.status !== 'PAID')
    .reduce((s, b) => s + Math.max(0, b.amountDue - b.amountPaid), 0);
}

export function buildFinance(profile: StudentProfile, txns: Transaction[], bills: BnplBill[], now: string): StudentFinance {
  const disp = computeDisposable(profile, txns, now);
  const dueThisMonth = dueInMonth(bills, now);
  const baseClosingT = disp.allowance - disp.fixedCosts - disp.variableEssentials - dueThisMonth;
  const cap = computeAirlockCap(disp.disposable, profile.accountState, baseClosingT);
  return {
    disp, dueThisMonth, baseClosingT,
    snapshot: {
      monthlyAllowance: disp.allowance, recurringFixedCosts: disp.fixedCosts, disposableAllowance: disp.disposable,
      variableEssentials: disp.variableEssentials, habitualBnpl: disp.habitualBnpl,
      alpha: ENGINE_CONFIG.alphaByState[profile.accountState],
      saleBudgetCap: cap, saleSpent: profile.saleSpent, saleBudgetRemaining: Math.max(0, cap - profile.saleSpent),
    },
  };
}

export function dominoForOrder(profile: StudentProfile, fin: StudentFinance, now: string, order: Pick<Order, 'total' | 'installmentMonths'> | null): DominoResult {
  return simulateDomino({
    now, allowance: fin.disp.allowance, recurring: fin.disp.recurring, variableEssentials: fin.disp.variableEssentials,
    habitualBnpl: fin.disp.habitualBnpl, dueThisMonth: fin.dueThisMonth, allowanceDay: profile.allowanceDay,
    dueDay: profile.bnplDueDay, purchase: order?.total ?? 0, installmentMonths: order?.installmentMonths ?? 1,
  });
}

/** Tổng giỏ hàng tính lại từ item (không tin tổng client gửi). */
export function orderTotal(items: Pick<Order, 'items'>['items']): VND {
  return items.reduce((s, i) => s + i.price * i.qty, 0);
}

// ---------------------------------------------------------------------------
// Gói can thiệp (engine sinh, Gemini chỉ chọn)
// ---------------------------------------------------------------------------
export function buildInterventionCandidates(
  profile: StudentProfile, metrics: RiskMetrics, disposable: VND, principal: VND,
): InterventionPackage[] {
  const softLock = { categories: ['SHOPPING', 'ENTERTAINMENT'] as SpendCategory[], durationDays: 7 };
  const capFor = (alpha: number) => Math.floor((alpha * disposable) / 10_000) * 10_000;
  const step = computeSteppedLimit(profile.creditLimit, metrics.chronicScore, metrics.consecutiveRolloverMonths);
  const pkgs: InterventionPackage[] = [
    { airlock: { alpha: 0.15, newSaleBudgetCap: capFor(0.15) }, categorySoftLock: { ...softLock, categories: [...softLock.categories] },
      limitStep: null, installmentSplit: null, cooldownHours: ENGINE_CONFIG.cooldownHours },
    { airlock: null, categorySoftLock: { ...softLock, categories: [...softLock.categories] },
      limitStep: step, installmentSplit: null, cooldownHours: ENGINE_CONFIG.cooldownHours },
  ];
  if (principal > 0) {
    pkgs.push({
      airlock: { alpha: 0.1, newSaleBudgetCap: capFor(0.1) }, categorySoftLock: { ...softLock, categories: [...softLock.categories] },
      limitStep: null,
      installmentSplit: { principal, months: 3, monthlyAmount: Math.floor(principal / 3), feeWaived: true },
      cooldownHours: ENGINE_CONFIG.cooldownHours,
    });
  }
  return pkgs;
}

/** Chọn gói tất định khi không có Gemini: chronicFlag → C, score ≥ 70 → B, còn lại A. */
export function fallbackPackageIndex(metrics: RiskMetrics, count: number): number {
  if (metrics.chronicFlag && count >= 3) return 2;
  if (metrics.chronicScore >= 70) return 1;
  if (metrics.projectedDeficitT1 > 0 && count >= 3) return 2;
  return 0;
}
