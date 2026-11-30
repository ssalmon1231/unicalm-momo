/**
 * Supabase phía trình duyệt (anon key, chỉ đọc nhờ RLS). Chủ file: Tuấn.
 * Ghi dữ liệu luôn đi qua API route (service role, xem src/lib/supabaseServer.ts).
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { BnplBill, DemoSession, Intervention, RiskAlert, StudentProfile, Transaction, UUID } from '@/types';
import { USE_MOCKS } from './apiClient';
import { mapAlert, mapBill, mapIntervention, mapProfile, mapSession, mapTransaction } from './mappers';

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

/** true khi có đủ biến Supabase và không bật mock → useDemo chạy chế độ thật (Realtime). */
export const IS_LIVE = !USE_MOCKS && URL.length > 0 && ANON.length > 0;

let browserClient: SupabaseClient | null = null;
export function getSupabaseBrowser(): SupabaseClient | null {
  if (!IS_LIVE) return null;
  browserClient ??= createClient(URL, ANON, {
    auth: { persistSession: false, autoRefreshToken: false },
    realtime: { params: { eventsPerSecond: 20 } },
  });
  return browserClient;
}

export interface SessionSnapshot {
  session: DemoSession | null;
  profiles: StudentProfile[];
  transactions: Transaction[];
  bills: BnplBill[];
  alerts: RiskAlert[];
  interventions: Intervention[];
}

/** Đọc toàn bộ dữ liệu của một phiên demo. Trả null nếu lỗi mạng/DB. */
export async function fetchSessionSnapshot(sessionId: UUID): Promise<SessionSnapshot | null> {
  const sb = getSupabaseBrowser();
  if (!sb) return null;
  const [s, p, t, b, a, i] = await Promise.all([
    sb.from('demo_sessions').select('*').eq('id', sessionId).maybeSingle(),
    sb.from('student_profiles').select('*').eq('session_id', sessionId),
    sb.from('transactions').select('*').eq('session_id', sessionId).order('occurred_at', { ascending: true }),
    sb.from('bnpl_bills').select('*').eq('session_id', sessionId),
    sb.from('risk_alerts').select('*').eq('session_id', sessionId),
    sb.from('interventions').select('*').eq('session_id', sessionId).order('created_at', { ascending: true }),
  ]);
  if (s.error || p.error || t.error || b.error || a.error || i.error) return null;
  return {
    session: s.data ? mapSession(s.data) : null,
    profiles: (p.data ?? []).map(mapProfile),
    transactions: (t.data ?? []).map(mapTransaction),
    bills: (b.data ?? []).map(mapBill),
    alerts: (a.data ?? []).map(mapAlert),
    interventions: (i.data ?? []).map(mapIntervention),
  };
}
