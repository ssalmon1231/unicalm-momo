// Chủ file: Tuấn. Lưu sinh viên đang được chọn của một phiên demo (demo_sessions.selected_student_id, 0004)
// để mọi màn hình cùng phiên (iframe trong /split, máy thứ 2 mở ?session=) đổi điện thoại theo qua Realtime.
// Không có Supabase (mock, CI) → chỉ trả ok; các tab đồng bộ qua BroadcastChannel ở client.
import type { ApiResponse } from '@/types';
import type { SelectStudentRequest, SelectStudentResponse } from '@/lib/apiClient';
import { getSupabaseAdmin, hasSupabaseAdmin } from '@/lib/supabaseServer';

export const runtime = 'nodejs';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function meta(startedAt: number, requestId: string) {
  return { source: 'fallback' as const, latencyMs: Date.now() - startedAt, promptVersion: 'none', requestId, guardTripped: false };
}

function fail(status: number, code: 'VALIDATION' | 'NOT_FOUND' | 'INTERNAL', messageVi: string) {
  const res: ApiResponse<SelectStudentResponse> = { ok: false, error: { code, messageVi } };
  return Response.json(res, { status });
}

export async function POST(req: Request) {
  const startedAt = Date.now();
  const requestId = crypto.randomUUID();
  const body = (await req.json().catch(() => ({}))) as Partial<SelectStudentRequest>;
  const { sessionId, studentId } = body;
  if (!sessionId || !UUID_RE.test(sessionId) || (studentId !== null && (!studentId || !UUID_RE.test(studentId)))) {
    return fail(400, 'VALIDATION', 'Mã phiên hoặc mã sinh viên không hợp lệ.');
  }

  if (hasSupabaseAdmin()) {
    const db = getSupabaseAdmin();
    if (studentId) {
      const { data, error } = await db.from('student_profiles').select('id').eq('session_id', sessionId).eq('id', studentId).maybeSingle();
      if (error) { console.error('[demo/select-student]', requestId, error.message); return fail(500, 'INTERNAL', 'Không đổi được sinh viên. Bạn thử lại nhé.'); }
      if (!data) return fail(404, 'NOT_FOUND', 'Không tìm thấy sinh viên trong phiên demo.');
    }
    const { error } = await db.from('demo_sessions')
      .update({ selected_student_id: studentId, last_seen_at: new Date().toISOString() }).eq('id', sessionId);
    if (error) {
      console.error('[demo/select-student]', requestId, error.message);
      return fail(500, 'INTERNAL', 'Không đổi được sinh viên. Bạn kiểm tra đã chạy migration 0004 chưa nhé.');
    }
  }

  const res: ApiResponse<SelectStudentResponse> = { ok: true, data: { sessionId, studentId }, meta: meta(startedAt, requestId) };
  return Response.json(res);
}
