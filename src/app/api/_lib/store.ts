/**
 * Lớp dữ liệu cho route của Người 2.
 * - Có NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY → đọc/ghi Supabase (RPC trong 0002_functions.sql).
 * - Không có → kho trong bộ nhớ khởi tạo từ seedData (mỗi sessionId một bản sao), để API chạy được khi chưa có DB.
 */
import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  AccountEventType, AccountState, BnplBill, Intervention, InterventionPackage, RiskAlert, StudentProfile, Transaction,
} from '@/types';
import { seedBundle } from '@/lib/seedData';
import { ApiFailure } from './http';

// ---------- camelCase ↔ snake_case (chỉ cấp 1; metrics/package giữ nguyên JSON camelCase) ----------
// Cùng quy ước với src/lib/mappers.ts của Người 3 (ngoại lệ respend_72h). Khi nhánh n3 vào main có thể đổi sang mappers.ts.
const TO_CAMEL: Record<string, string> = { respend_72h: 'respend72h' };
const TO_SNAKE: Record<string, string> = { respend72h: 'respend_72h' };
const toSnake = (k: string) => TO_SNAKE[k] ?? k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
const toCamel = (k: string) => TO_CAMEL[k] ?? k.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase());
/** Cột bigint tiền có thể về dạng string → ép số. */
const MONEY_COLS = new Set(['monthly_allowance', 'meal_price', 'credit_limit', 'base_credit_limit', 'outstanding_balance',
  'sale_budget_cap', 'sale_spent', 'amount', 'amount_due', 'amount_paid', 'respend_72h']);
export function rowToCamel<T>(row: Record<string, unknown>): T {
  const o: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) o[toCamel(k)] = MONEY_COLS.has(k) && typeof v === 'string' ? Number(v) : v;
  if ('locked_categories' in row && !row.locked_categories) o.lockedCategories = [];
  return o as T;
}
export function objToSnake(obj: object): Record<string, unknown> {
  const o: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) o[toSnake(k)] = v;
  return o;
}

let admin: SupabaseClient | null | undefined;
function db(): SupabaseClient | null {
  if (admin !== undefined) return admin;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  admin = url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
  return admin;
}
export const hasDb = () => db() !== null;

// ---------- Kho trong bộ nhớ ----------
interface MemSession { profiles: StudentProfile[]; transactions: Transaction[]; bills: BnplBill[]; alerts: RiskAlert[]; interventions: Intervention[] }
const mem = new Map<string, MemSession>();
function memSession(sessionId: string): MemSession {
  let s = mem.get(sessionId);
  if (!s) {
    const clone = structuredClone(seedBundle);
    const withSid = <T extends { sessionId: string }>(xs: T[]) => xs.map((x) => ({ ...x, sessionId }));
    s = { profiles: withSid(clone.profiles), transactions: withSid(clone.transactions), bills: withSid(clone.bills), alerts: withSid(clone.alerts), interventions: [] };
    mem.set(sessionId, s);
  }
  return s;
}
export function resetMemory() { mem.clear(); }
/** Không có Supabase → dùng kho bộ nhớ (mọi sessionId, kể cả phiên seed cố định của mock). */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const inMemory = (_sessionId: string) => !hasDb();

function check<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

// ---------- Đọc ----------
export interface StudentBundle { profile: StudentProfile; transactions: Transaction[]; bills: BnplBill[] }

export async function getStudentBundle(sessionId: string, studentId: string): Promise<StudentBundle> {
  if (inMemory(sessionId)) {
    const s = memSession(sessionId);
    const profile = s.profiles.find((p) => p.id === studentId);
    if (!profile) throw new ApiFailure('NOT_FOUND', 'Không tìm thấy hồ sơ sinh viên trong phiên demo.');
    return { profile, transactions: s.transactions.filter((t) => t.studentId === studentId), bills: s.bills.filter((b) => b.studentId === studentId) };
  }
  const c = db()!;
  const [p, t, b] = await Promise.all([
    c.from('student_profiles').select('*').eq('session_id', sessionId).eq('id', studentId).maybeSingle(),
    c.from('transactions').select('*').eq('session_id', sessionId).eq('student_id', studentId),
    c.from('bnpl_bills').select('*').eq('session_id', sessionId).eq('student_id', studentId),
  ]);
  const prow = check(p);
  if (!prow) throw new ApiFailure('NOT_FOUND', 'Không tìm thấy hồ sơ sinh viên trong phiên demo.');
  return {
    profile: rowToCamel<StudentProfile>(prow),
    transactions: (check(t) ?? []).map((r: Record<string, unknown>) => rowToCamel<Transaction>(r)),
    bills: (check(b) ?? []).map((r: Record<string, unknown>) => rowToCamel<BnplBill>(r)),
  };
}

export async function getAlert(sessionId: string, alertId: string): Promise<RiskAlert> {
  if (inMemory(sessionId)) {
    const a = memSession(sessionId).alerts.find((x) => x.id === alertId);
    if (!a) throw new ApiFailure('NOT_FOUND', 'Không tìm thấy cảnh báo.');
    return a;
  }
  const row = check(await db()!.from('risk_alerts').select('*').eq('session_id', sessionId).eq('id', alertId).maybeSingle());
  if (!row) throw new ApiFailure('NOT_FOUND', 'Không tìm thấy cảnh báo.');
  return rowToCamel<RiskAlert>(row);
}

// ---------- Ghi ----------
export interface CommitParams {
  sessionId: string; studentId: string; tx: Omit<Transaction, 'id' | 'sessionId' | 'studentId'> | null;
  saleSpentDelta: number; nextState: AccountState; profilePatch: { outstandingBalance?: number; chronicScore?: number };
  alert: Omit<RiskAlert, 'id' | 'sessionId' | 'studentId' | 'status' | 'createdAt' | 'updatedAt'> | null;
  event: AccountEventType; reason: string; now: string;
}
export async function commitCheckout(p: CommitParams): Promise<{ transaction: Transaction | null; profile: StudentProfile; alert: RiskAlert | null }> {
  if (inMemory(p.sessionId)) {
    const s = memSession(p.sessionId);
    const profile = s.profiles.find((x) => x.id === p.studentId);
    if (!profile) throw new ApiFailure('NOT_FOUND', 'Không tìm thấy hồ sơ sinh viên trong phiên demo.');
    let transaction: Transaction | null = null;
    if (p.tx) { transaction = { ...p.tx, id: crypto.randomUUID(), sessionId: p.sessionId, studentId: p.studentId }; s.transactions.push(transaction); }
    Object.assign(profile, {
      accountState: p.nextState, saleSpent: profile.saleSpent + p.saleSpentDelta,
      outstandingBalance: p.profilePatch.outstandingBalance ?? profile.outstandingBalance,
      chronicScore: p.profilePatch.chronicScore ?? profile.chronicScore, updatedAt: p.now,
    });
    let alert: RiskAlert | null = null;
    if (p.alert) { alert = { ...p.alert, id: crypto.randomUUID(), sessionId: p.sessionId, studentId: p.studentId, status: 'OPEN', createdAt: p.now, updatedAt: p.now }; s.alerts.push(alert); }
    return { transaction, profile: { ...profile }, alert };
  }
  const res = check(await db()!.rpc('commit_checkout', {
    p_session: p.sessionId, p_student: p.studentId, p_tx: p.tx ? objToSnake(p.tx) : null, p_sale_spent_delta: p.saleSpentDelta,
    p_next_state: p.nextState, p_profile_patch: objToSnake(p.profilePatch), p_alert: p.alert ? objToSnake(p.alert) : null,
    p_event: p.event, p_reason: p.reason,
  })) as { transaction: Record<string, unknown> | null; profile: Record<string, unknown>; alert: Record<string, unknown> | null };
  return {
    transaction: res.transaction ? rowToCamel<Transaction>(res.transaction) : null,
    profile: rowToCamel<StudentProfile>(res.profile),
    alert: res.alert ? rowToCamel<RiskAlert>(res.alert) : null,
  };
}

/** Lưu bản nháp; trùng (sessionId, idempotencyKey) → trả bản đã có. */
export async function saveDraftIntervention(iv: Intervention): Promise<Intervention> {
  if (inMemory(iv.sessionId)) {
    const s = memSession(iv.sessionId);
    const existing = s.interventions.find((x) => x.idempotencyKey === iv.idempotencyKey);
    if (existing) return existing;
    s.interventions.push(iv);
    const a = s.alerts.find((x) => x.id === iv.alertId);
    if (a && a.status === 'OPEN') { a.status = 'DRAFTED'; a.updatedAt = iv.updatedAt; }
    return iv;
  }
  const c = db()!;
  const res = await c.from('interventions').upsert(objToSnake(iv), { onConflict: 'session_id,idempotency_key', ignoreDuplicates: true }).select('*');
  let row = (check(res) as Record<string, unknown>[] | null)?.[0];
  if (!row) row = check(await c.from('interventions').select('*').eq('session_id', iv.sessionId).eq('idempotency_key', iv.idempotencyKey).single());
  await c.from('risk_alerts').update({ status: 'DRAFTED', updated_at: iv.updatedAt }).eq('id', iv.alertId).eq('status', 'OPEN');
  return rowToCamel<Intervention>(row!);
}

export async function getIntervention(sessionId: string, id: string): Promise<Intervention> {
  if (inMemory(sessionId)) {
    const iv = memSession(sessionId).interventions.find((x) => x.id === id);
    if (!iv) throw new ApiFailure('NOT_FOUND', 'Không tìm thấy gói can thiệp. Bạn bấm soạn gói lại nhé.');
    return iv;
  }
  const row = check(await db()!.from('interventions').select('*').eq('session_id', sessionId).eq('id', id).maybeSingle());
  if (!row) throw new ApiFailure('NOT_FOUND', 'Không tìm thấy gói can thiệp. Bạn bấm soạn gói lại nhé.');
  return rowToCamel<Intervention>(row);
}

export interface ApproveParams {
  sessionId: string; interventionId: string; idempotencyKey: string; analystName: string; nextState: AccountState;
  profilePatch: { saleBudgetCap?: number; creditLimit?: number; lockedCategories?: string[]; cooldownUntil?: string };
  reason: string; now: string; pkg: InterventionPackage;
}
export async function approveIntervention(p: ApproveParams): Promise<{ intervention: Intervention; profile: StudentProfile; alreadyDeployed: boolean }> {
  if (inMemory(p.sessionId)) {
    const s = memSession(p.sessionId);
    const iv = s.interventions.find((x) => x.id === p.interventionId && x.idempotencyKey === p.idempotencyKey);
    if (!iv) throw new ApiFailure('NOT_FOUND', 'Không tìm thấy gói can thiệp. Bạn bấm soạn gói lại nhé.');
    const profile = s.profiles.find((x) => x.id === iv.studentId)!;
    if (iv.status === 'DEPLOYED') return { intervention: { ...iv }, profile: { ...profile }, alreadyDeployed: true };
    Object.assign(iv, { status: 'DEPLOYED', approvedBy: p.analystName, deployedAt: p.now, updatedAt: p.now, package: p.pkg });
    Object.assign(profile, {
      accountState: p.nextState,
      saleBudgetCap: p.profilePatch.saleBudgetCap ?? profile.saleBudgetCap,
      creditLimit: p.profilePatch.creditLimit ?? profile.creditLimit,
      lockedCategories: p.profilePatch.lockedCategories ?? profile.lockedCategories,
      cooldownUntil: p.profilePatch.cooldownUntil ?? profile.cooldownUntil,
      updatedAt: p.now,
    });
    const a = s.alerts.find((x) => x.id === iv.alertId);
    if (a) { a.status = 'RESOLVED'; a.updatedAt = p.now; }
    return { intervention: { ...iv }, profile: { ...profile }, alreadyDeployed: false };
  }
  const c = db()!;
  const before = await getIntervention(p.sessionId, p.interventionId);
  if (before.status !== 'DEPLOYED' && JSON.stringify(before.package) !== JSON.stringify(p.pkg)) {
    await c.from('interventions').update({ package: p.pkg }).eq('id', p.interventionId).eq('status', 'DRAFT');
  }
  let res: { already_deployed: boolean; intervention: Record<string, unknown> };
  try {
    res = check(await c.rpc('approve_intervention', {
      p_session: p.sessionId, p_intervention: p.interventionId, p_key: p.idempotencyKey, p_analyst: p.analystName,
      p_next_state: p.nextState, p_profile_patch: objToSnake(p.profilePatch), p_reason: p.reason,
    }));
  } catch (e) {
    if (e instanceof Error && e.message.includes('NOT_FOUND')) throw new ApiFailure('NOT_FOUND', 'Không tìm thấy gói can thiệp. Bạn bấm soạn gói lại nhé.');
    throw e;
  }
  const intervention = rowToCamel<Intervention>(res.intervention);
  const prow = check(await c.from('student_profiles').select('*').eq('id', intervention.studentId).single());
  return { intervention, profile: rowToCamel<StudentProfile>(prow as unknown as Record<string, unknown>), alreadyDeployed: res.already_deployed };
}

/** Cập nhật hồ sơ khi sinh viên chấp nhận kế hoạch Thoát nợ (kèm sự kiện trạng thái). */
export async function acceptDebtExit(sessionId: string, profile: StudentProfile, patch: Partial<StudentProfile>, event: AccountEventType, reason: string, now: string): Promise<StudentProfile> {
  if (inMemory(sessionId)) {
    const p = memSession(sessionId).profiles.find((x) => x.id === profile.id)!;
    Object.assign(p, patch, { updatedAt: now });
    return { ...p };
  }
  const c = db()!;
  const row = check(await c.from('student_profiles').update({ ...objToSnake(patch), updated_at: now }).eq('id', profile.id).eq('session_id', sessionId).select('*').single());
  if (patch.accountState && patch.accountState !== profile.accountState) {
    await c.from('account_events').insert({ session_id: sessionId, student_id: profile.id, from_state: profile.accountState, to_state: patch.accountState, event, reason });
  }
  return rowToCamel<StudentProfile>(row as unknown as Record<string, unknown>);
}
