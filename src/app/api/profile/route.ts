// POST /api/profile — lưu/sửa hồ sơ tự khai của người dùng thật (seedKey 'self'). Bắt buộc đồng ý.
import { z } from 'zod';
import type { SaveProfileResponse } from '@/types';
import { saveProfileRequestSchema } from '@/lib/schemas';
import { ApiFailure, handle } from '../_lib/http';
import { saveSelfProfile } from '../_lib/store';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  return handle(req, z.unknown(), async (body) => {
    const parsed = saveProfileRequestSchema.safeParse(body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      throw new ApiFailure('VALIDATION', issue?.message ?? 'Dữ liệu gửi lên chưa hợp lệ.');
    }
    const { sessionId, input } = parsed.data;
    const data: SaveProfileResponse = await saveSelfProfile(sessionId, input, new Date().toISOString());
    return { data };
  });
}
