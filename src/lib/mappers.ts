/**
 * Chuyển đổi DB (snake_case) ↔ TypeScript (camelCase). Chủ file: Tuấn.
 * Tên cột trong supabase/migrations khớp 1-1 với field trong src/types/index.ts,
 * trừ vài ngoại lệ có số (respend_72h ↔ respend72h) khai báo trong EXCEPTIONS.
 */
import type {
  AccountEvent, BnplBill, DemoSession, Intervention, RiskAlert, StudentProfile, Transaction,
} from '@/types';

type Row = Record<string, unknown>;

const EXCEPTIONS_TO_CAMEL: Record<string, string> = { respend_72h: 'respend72h' };
const EXCEPTIONS_TO_SNAKE: Record<string, string> = { respend72h: 'respend_72h' };

const toCamelKey = (k: string) => EXCEPTIONS_TO_CAMEL[k] ?? k.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase());
const toSnakeKey = (k: string) => EXCEPTIONS_TO_SNAKE[k] ?? k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

/** Chỉ đổi khóa cấp 1: cột jsonb (metrics, package) giữ nguyên camelCase như lúc ghi. */
export function rowToCamel<T>(row: Row): T {
  const out: Row = {};
  for (const [k, v] of Object.entries(row)) out[toCamelKey(k)] = v;
  return out as T;
}

export function camelToRow(obj: object): Row {
  const out: Row = {};
  for (const [k, v] of Object.entries(obj)) out[toSnakeKey(k)] = v;
  return out;
}

// bigint của Postgres có thể về dạng string qua một số đường (RPC trả jsonb thì là number).
const num = (v: unknown) => (typeof v === 'string' ? Number(v) : (v as number));

export const mapSession = (r: Row) => rowToCamel<DemoSession>(r);

export function mapProfile(r: Row): StudentProfile {
  const p = rowToCamel<StudentProfile>(r);
  return {
    ...p,
    monthlyAllowance: num(p.monthlyAllowance), mealPrice: num(p.mealPrice), creditLimit: num(p.creditLimit),
    baseCreditLimit: num(p.baseCreditLimit), outstandingBalance: num(p.outstandingBalance),
    saleBudgetCap: num(p.saleBudgetCap), saleSpent: num(p.saleSpent),
    lockedCategories: p.lockedCategories ?? [],
  };
}

export function mapTransaction(r: Row): Transaction {
  const t = rowToCamel<Transaction>(r);
  return { ...t, amount: num(t.amount) };
}

export function mapBill(r: Row): BnplBill {
  const b = rowToCamel<BnplBill>(r);
  return { ...b, amountDue: num(b.amountDue), amountPaid: num(b.amountPaid), respend72h: num(b.respend72h) };
}

export const mapAlert = (r: Row) => rowToCamel<RiskAlert>(r);
export const mapIntervention = (r: Row) => rowToCamel<Intervention>(r);
export const mapAccountEvent = (r: Row) => rowToCamel<AccountEvent>(r);
