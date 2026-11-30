// Chủ file: Người 3 — D3-08. Vercel Cron gọi để giữ ấm.
// Region sin1 đặt trong vercel.json (preferredRegion đã deprecated ở Next 16).
export const runtime = 'nodejs';

export function GET() {
  return Response.json({ ok: true, time: new Date().toISOString() });
}
