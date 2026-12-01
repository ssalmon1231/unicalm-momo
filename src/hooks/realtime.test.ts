// Test phần Tuấn: reducer (upsert/snapshot/toast), mappers, seed theo phiên.
import { describe, expect, it } from 'vitest';
import { demoReducer, initialDemoState, selectedStudentIdOf, type DemoSnapshot } from '@/lib/demoReducer';
import { camelToRow, mapBill, mapProfile, rowToCamel } from '@/lib/mappers';
import { buildSessionSeed, sessionScopedId } from '@/lib/seedForSession';
import { mockDraftIntervention } from '@/lib/mockData';
import { seedBundle } from '@/lib/seedData';

const SID = '11111111-2222-4333-8444-555555555555';

describe('demoReducer', () => {
  it('nhận bản cập nhật mới hơn dù khác offset múi giờ', () => {
    const s = initialDemoState();
    const p = s.profiles[0];
    const newer = { ...p, accountState: 'DEBT_EXIT_MODE' as const, updatedAt: '2026-12-11T17:00:00Z' }; // = 00:00 +07 ngày 12
    const next = demoReducer(s, { type: 'UPSERT_PROFILE', profile: newer });
    expect(next.profiles.find((x) => x.id === p.id)?.accountState).toBe('DEBT_EXIT_MODE');
    const stale = { ...p, accountState: 'HEALTHY' as const, updatedAt: '2026-12-11T16:00:00Z' };
    const after = demoReducer(next, { type: 'UPSERT_PROFILE', profile: stale });
    expect(after.profiles.find((x) => x.id === p.id)?.accountState).toBe('DEBT_EXIT_MODE');
  });

  it('bật toast đúng 1 lần khi gói chuyển sang DEPLOYED (Realtime và polling giao trùng)', () => {
    let s = demoReducer(initialDemoState(), { type: 'UPSERT_INTERVENTION', intervention: mockDraftIntervention });
    expect(s.toasts).toHaveLength(0);
    const deployed = { ...mockDraftIntervention, status: 'DEPLOYED' as const, updatedAt: '2026-12-12T00:05:00+07:00' };
    s = demoReducer(s, { type: 'UPSERT_INTERVENTION', intervention: deployed });
    const snap: DemoSnapshot = {
      sessionId: s.sessionId!, session: s.session, profiles: s.profiles, transactions: s.transactions,
      bills: s.bills, alerts: s.alerts, interventions: [deployed],
    };
    s = demoReducer(s, { type: 'MERGE_SNAPSHOT', snapshot: snap });
    expect(s.toasts.filter((t) => t.kind === 'intervention')).toHaveLength(1);
  });

  it('LOAD_SNAPSHOT thay dữ liệu, MERGE_SNAPSHOT của phiên khác bị bỏ qua', () => {
    const s = initialDemoState();
    const snap: DemoSnapshot = { sessionId: SID, session: null, profiles: [], transactions: [], bills: [], alerts: [], interventions: [] };
    expect(demoReducer(s, { type: 'MERGE_SNAPSHOT', snapshot: snap })).toBe(s);
    const loaded = demoReducer(s, { type: 'LOAD_SNAPSHOT', snapshot: snap });
    expect(loaded.sessionId).toBe(SID);
    expect(loaded.profiles).toHaveLength(0);
  });
});

describe('mappers', () => {
  it('đổi khóa 2 chiều, kể cả respend_72h', () => {
    const bill = seedBundle.bills[1];
    const row = camelToRow(bill);
    expect(row).toHaveProperty('respend_72h', 60_000);
    expect(row).toHaveProperty('student_id', bill.studentId);
    expect(mapBill(row)).toEqual(bill);
  });
  it('bigint dạng chuỗi được đổi sang số', () => {
    const row = camelToRow(seedBundle.profiles[0]);
    const p = mapProfile({ ...row, credit_limit: '1500000' });
    expect(p.creditLimit).toBe(1_500_000);
    expect(rowToCamel<{ lockedCategories: string[] }>(row).lockedCategories).toEqual([]);
  });
});

describe('buildSessionSeed', () => {
  const seed = buildSessionSeed(seedBundle, SID, '2026-11-30T15:00:00.000Z');
  it('id tất định theo phiên, khác giữa các phiên', () => {
    expect(sessionScopedId(SID, 'x')).toBe(sessionScopedId(SID, 'x'));
    expect(sessionScopedId(SID, 'x')).not.toBe(sessionScopedId('22222222-2222-4222-8222-222222222222', 'x'));
    expect(sessionScopedId(SID, 'x')).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
  it('mọi dòng thuộc phiên mới và khóa ngoại trỏ đúng hồ sơ', () => {
    const ids = new Set(seed.profiles.map((p) => p.id));
    for (const rows of [seed.transactions, seed.bills, seed.alerts]) {
      for (const r of rows) {
        expect(r.session_id).toBe(SID);
        expect(ids.has(r.student_id as string)).toBe(true);
      }
    }
    expect(seed.profiles.filter((p) => p.is_primary)).toHaveLength(1);
    expect(seed.profiles.every((p) => p.updated_at === '2026-11-30T15:00:00.000Z')).toBe(true);
  });
});

describe('cập nhật ngay sau Approve (không cần tải lại trang)', () => {
  it('nhận DEPLOYED/RESOLVED dù bản nháp mang giờ demo 12/12 mới hơn giờ thật lúc duyệt', () => {
    const draft = { ...mockDraftIntervention, status: 'DRAFT' as const, updatedAt: '2026-12-12T00:01:00+07:00' };
    let s = demoReducer(initialDemoState(), { type: 'UPSERT_INTERVENTION', intervention: draft });
    const alert = s.alerts.find((a) => a.id === draft.alertId) ?? s.alerts[0];
    s = demoReducer(s, { type: 'UPSERT_ALERT', alert: { ...alert, status: 'DRAFTED', updatedAt: '2026-12-12T00:01:00+07:00' } });
    // DB đặt updated_at = now() (giờ thật 01/12) khi duyệt
    s = demoReducer(s, { type: 'UPSERT_INTERVENTION', intervention: { ...draft, status: 'DEPLOYED', updatedAt: '2026-12-01T08:00:00Z' } });
    s = demoReducer(s, { type: 'UPSERT_ALERT', alert: { ...alert, status: 'RESOLVED', updatedAt: '2026-12-01T08:00:00Z' } });
    expect(s.interventions.find((i) => i.id === draft.id)?.status).toBe('DEPLOYED');
    expect(s.alerts.find((a) => a.id === alert.id)?.status).toBe('RESOLVED');
    // Polling cũ giao lại bản DRAFT/DRAFTED (giờ demo) → không được lùi
    s = demoReducer(s, { type: 'UPSERT_INTERVENTION', intervention: draft });
    s = demoReducer(s, { type: 'UPSERT_ALERT', alert: { ...alert, status: 'DRAFTED', updatedAt: '2026-12-12T00:01:00+07:00' } });
    expect(s.interventions.find((i) => i.id === draft.id)?.status).toBe('DEPLOYED');
    expect(s.alerts.find((a) => a.id === alert.id)?.status).toBe('RESOLVED');
  });

  it('UPSERT_PROFILE force nhận bản server trả về dù updatedAt cũ hơn', () => {
    const s = initialDemoState();
    const p = { ...s.profiles[1], updatedAt: '2026-12-12T00:01:00+07:00' };
    const s1 = demoReducer(s, { type: 'UPSERT_PROFILE', profile: p });
    const fromServer = { ...p, accountState: 'SOFT_LOCKED' as const, updatedAt: '2026-12-01T08:00:00Z' };
    expect(demoReducer(s1, { type: 'UPSERT_PROFILE', profile: fromServer }).profiles[1].accountState).toBe(p.accountState);
    expect(demoReducer(s1, { type: 'UPSERT_PROFILE', profile: fromServer, force: true }).profiles[1].accountState).toBe('SOFT_LOCKED');
  });
});

describe('điện thoại theo sinh viên được chọn', () => {
  it('SELECT_STUDENT lưu vào session và giữ qua MERGE_SNAPSHOT có selectedStudentId', () => {
    const s = initialDemoState();
    const khoa = s.profiles.find((p) => p.seedKey === 'khoa')!;
    expect(selectedStudentIdOf(s)).toBeNull();
    const s1 = demoReducer(s, { type: 'SELECT_STUDENT', studentId: khoa.id });
    expect(selectedStudentIdOf(s1)).toBe(khoa.id);
    const snap: DemoSnapshot = {
      sessionId: s1.sessionId!, session: s1.session, profiles: s1.profiles, transactions: s1.transactions,
      bills: s1.bills, alerts: s1.alerts, interventions: [],
    };
    expect(selectedStudentIdOf(demoReducer(s1, { type: 'MERGE_SNAPSHOT', snapshot: snap }))).toBe(khoa.id);
    expect(selectedStudentIdOf(demoReducer(s1, { type: 'SELECT_STUDENT', studentId: null }))).toBeNull();
  });
});
