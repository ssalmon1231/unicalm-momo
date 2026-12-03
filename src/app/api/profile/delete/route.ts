// POST /api/profile/delete — xóa hồ sơ tự khai (seedKey 'self') của phiên.
import type { DeleteProfileResponse } from '@/types';
import { deleteProfileRequestSchema } from '@/lib/schemas';
import { handle } from '../../_lib/http';
import { deleteSelfProfile } from '../../_lib/store';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  return handle(req, deleteProfileRequestSchema, async (body) => {
    const data: DeleteProfileResponse = await deleteSelfProfile(body.sessionId);
    return { data };
  });
}
