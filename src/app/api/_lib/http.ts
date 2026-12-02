// Tiện ích chung cho route API của Người 2: parse + Zod + bọc ApiResponse.
import type { z } from 'zod';
import type { AiSource, ApiError, ApiResponse } from '@/types';
import { zodMessageVi } from '@/lib/schemas';

export class ApiFailure extends Error {
  constructor(public code: ApiError['code'], public messageVi: string, public status = 400) { super(code); }
}

const STATUS: Record<ApiError['code'], number> = {
  VALIDATION: 400, IMAGE_INVALID: 400, NOT_FOUND: 404, CONFLICT: 409, RATE_LIMITED: 429, INTERNAL: 500,
};

export interface HandlerResult<T> { data: T; source?: AiSource; promptVersion?: string; guardTripped?: boolean }

export async function handle<S extends z.ZodType, T>(
  req: Request, schema: S, fn: (body: z.infer<S>) => Promise<HandlerResult<T>>,
): Promise<Response> {
  const started = Date.now();
  const requestId = crypto.randomUUID();
  let raw: unknown;
  try { raw = await req.json(); } catch {
    return fail({ code: 'VALIDATION', messageVi: 'Body phải là JSON hợp lệ.' });
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return fail({ code: 'VALIDATION', messageVi: zodMessageVi(parsed.error), details: parsed.error.issues.slice(0, 5) });
  try {
    const r = await fn(parsed.data);
    const body: ApiResponse<T> = {
      ok: true, data: r.data,
      meta: { source: r.source ?? 'fallback', latencyMs: Date.now() - started, promptVersion: r.promptVersion ?? 'none', requestId, guardTripped: r.guardTripped ?? false },
    };
    return Response.json(body, { headers: { 'x-request-id': requestId } });
  } catch (e) {
    if (e instanceof ApiFailure) return fail({ code: e.code, messageVi: e.messageVi });
    console.error(`[api] ${requestId}`, e);
    return fail({ code: 'INTERNAL', messageVi: 'Có lỗi xảy ra phía máy chủ. Bạn thử lại nhé.' });
  }
}

function fail(error: ApiError): Response {
  const body: ApiResponse<never> = { ok: false, error };
  return Response.json(body, { status: STATUS[error.code] });
}

/** Thời điểm demo: đêm sale 12/12 (đồng hồ demo cố định), trừ khi DEMO_NOW được đặt. */
export function demoNow(): string {
  return process.env.DEMO_NOW || '2026-12-12T00:01:00+07:00';
}

/** Hồ sơ tự khai của người dùng thật (seedKey 'self') — mọi hồ sơ khác là dữ liệu mẫu. */
export function isRealUser(profile: { seedKey: string }): boolean {
  return profile.seedKey === 'self';
}

/** Hồ sơ thật tính theo giờ thực; hồ sơ mẫu giữ đồng hồ demo để bảng A1 ổn định. */
export function nowFor(profile: { seedKey: string }): string {
  return isRealUser(profile) ? new Date().toISOString() : demoNow();
}
