/**
 * Dựng bản seed cho một phiên demo cụ thể (Tuấn, dùng trong /api/demo/reset).
 * - Thay sessionId của mọi dòng.
 * - Đổi id seed tất định → UUID tất định theo (sessionId, id seed): reset lại cùng phiên giữ nguyên id,
 *   nên Realtime ở tab khác chỉ cần upsert, không có dòng "mồ côi".
 * - updatedAt = thời điểm reset để reducer luôn nhận bản mới hơn.
 */
import { createHash } from 'node:crypto';
import type { SeedBundle, UUID } from '@/types';
import { camelToRow } from './mappers';

export function sessionScopedId(sessionId: UUID, seedId: string): UUID {
  const h = createHash('sha256').update(`${sessionId}:${seedId}`).digest('hex');
  // Định dạng UUID v4 hợp lệ (version 4, variant 10xx)
  const variant = ((parseInt(h[16], 16) & 0x3) | 0x8).toString(16);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-${variant}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

export interface SessionSeedRows {
  profiles: Record<string, unknown>[];
  transactions: Record<string, unknown>[];
  bills: Record<string, unknown>[];
  alerts: Record<string, unknown>[];
}

export function buildSessionSeed(bundle: SeedBundle, sessionId: UUID, nowIso: string): SessionSeedRows {
  const id = (seedId: string) => sessionScopedId(sessionId, seedId);
  return {
    profiles: bundle.profiles.map((p) => camelToRow({ ...p, id: id(p.id), sessionId, updatedAt: nowIso })),
    transactions: bundle.transactions.map((t) => camelToRow({ ...t, id: id(t.id), sessionId, studentId: id(t.studentId) })),
    bills: bundle.bills.map((b) => camelToRow({ ...b, id: id(b.id), sessionId, studentId: id(b.studentId) })),
    alerts: bundle.alerts.map((a) => camelToRow({ ...a, id: id(a.id), sessionId, studentId: id(a.studentId), updatedAt: nowIso })),
  };
}
