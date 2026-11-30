// Chủ file: Tuấn — D3-08. Tạo mới / reset một phiên demo bằng RPC reset_demo_session (1 transaction).
// Không có Supabase (dev mock, CI) → trả dữ liệu mock để UI vẫn chạy.
import type { ApiResponse, DemoResetRequest, DemoResetResponse } from '@/types';
import { mockDemoReset } from '@/lib/mockData';
import { seedBundle } from '@/lib/seedData';
import { buildSessionSeed } from '@/lib/seedForSession';
import { getSupabaseAdmin, hasSupabaseAdmin } from '@/lib/supabaseServer';

// Region sin1 đặt trong vercel.json (preferredRegion đã deprecated ở Next 16).
export const runtime = 'nodejs';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function meta(startedAt: number, requestId: string) {
  return { source: 'fallback' as const, latencyMs: Date.now() - startedAt, promptVersion: 'none', requestId, guardTripped: false };
}

export async function POST(req: Request) {
  const startedAt = Date.now();
  const requestId = crypto.randomUUID();
  const body = (await req.json().catch(() => ({}))) as DemoResetRequest;

  if (body.sessionId !== undefined && !UUID_RE.test(body.sessionId)) {
    const res: ApiResponse<DemoResetResponse> = { ok: false, error: { code: 'VALIDATION', messageVi: 'Mã phiên demo không hợp lệ.' } };
    return Response.json(res, { status: 400 });
  }

  if (!hasSupabaseAdmin()) {
    const res: ApiResponse<DemoResetResponse> = {
      ok: true, data: { ...mockDemoReset, seededAt: new Date().toISOString() }, meta: meta(startedAt, requestId),
    };
    return Response.json(res);
  }

  const sessionId = body.sessionId ?? crypto.randomUUID();
  const nowIso = new Date().toISOString();
  const seed = buildSessionSeed(seedBundle, sessionId, nowIso);
  const { error } = await getSupabaseAdmin().rpc('reset_demo_session', { p_session: sessionId, p_seed: seed });
  if (error) {
    console.error('[demo/reset]', requestId, error.message);
    const res: ApiResponse<DemoResetResponse> = {
      ok: false, error: { code: 'INTERNAL', messageVi: 'Không reset được dữ liệu demo. Bạn thử lại nhé.', details: { requestId } },
    };
    return Response.json(res, { status: 500 });
  }

  const res: ApiResponse<DemoResetResponse> = {
    ok: true,
    data: {
      sessionId,
      seededAt: nowIso,
      counts: { profiles: seed.profiles.length, transactions: seed.transactions.length, bills: seed.bills.length, alerts: seed.alerts.length },
    },
    meta: meta(startedAt, requestId),
  };
  return Response.json(res);
}
