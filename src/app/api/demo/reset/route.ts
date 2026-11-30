// Chủ file: Người 3 — D3-08. Bản khởi đầu trả mock; sẽ gọi RPC reset_demo_session với seedData.
import type { ApiResponse, DemoResetResponse } from '@/types';
import { mockDemoReset } from '@/lib/mockData';

// Region sin1 đặt trong vercel.json (preferredRegion đã deprecated ở Next 16).
export const runtime = 'nodejs';

export async function POST() {
  const body: ApiResponse<DemoResetResponse> = {
    ok: true,
    data: { ...mockDemoReset, seededAt: new Date().toISOString() },
    meta: { source: 'fallback', latencyMs: 0, promptVersion: 'none', requestId: crypto.randomUUID(), guardTripped: false },
  };
  return Response.json(body);
}
