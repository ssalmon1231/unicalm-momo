'use client';
/**
 * useDemoRealtime (Tuấn, D3-07): nghe postgres_changes của MỘT phiên demo (lọc session_id),
 * tự rơi về polling 4 giây khi kênh Realtime lỗi/chưa lên, và nạp lại toàn bộ khi phiên bị reset.
 */
import { useEffect, useRef } from 'react';
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js';
import type { UUID } from '@/types';
import type { DemoAction, DemoSnapshot } from '@/lib/demoReducer';
import { fetchSessionSnapshot, getSupabaseBrowser, IS_LIVE } from '@/lib/supabase';
import { mapAlert, mapIntervention, mapProfile, mapTransaction } from '@/lib/mappers';

const POLL_MS = 4000;
const SUBSCRIBE_TIMEOUT_MS = 6000;

type Row = Record<string, unknown>;

export async function loadSnapshot(sessionId: UUID): Promise<DemoSnapshot | null> {
  const snap = await fetchSessionSnapshot(sessionId);
  return snap ? { sessionId, ...snap } : null;
}

export function useDemoRealtime(sessionId: UUID | null, dispatch: React.Dispatch<DemoAction>) {
  const seededAtRef = useRef<string | null>(null);

  useEffect(() => {
    const sb = getSupabaseBrowser();
    if (!IS_LIVE || !sb || !sessionId) return;

    let disposed = false;
    let pollTimer: ReturnType<typeof setInterval> | null = null;

    const reloadAll = async () => {
      const snap = await loadSnapshot(sessionId);
      if (disposed || !snap) return;
      seededAtRef.current = snap.session?.seededAt ?? null;
      dispatch({ type: 'LOAD_SNAPSHOT', snapshot: snap });
    };

    const pollOnce = async () => {
      const snap = await loadSnapshot(sessionId);
      if (disposed) return;
      if (!snap) { dispatch({ type: 'SET_CONNECTION', connection: 'offline' }); return; }
      const seededAt = snap.session?.seededAt ?? null;
      if (seededAtRef.current && seededAt && Date.parse(seededAt) !== Date.parse(seededAtRef.current)) {
        seededAtRef.current = seededAt;
        dispatch({ type: 'LOAD_SNAPSHOT', snapshot: snap });
      } else {
        seededAtRef.current = seededAt;
        dispatch({ type: 'MERGE_SNAPSHOT', snapshot: snap });
      }
      if (pollTimer) dispatch({ type: 'SET_CONNECTION', connection: 'polling' });
    };

    const startPolling = () => {
      if (pollTimer || disposed) return;
      dispatch({ type: 'SET_CONNECTION', connection: 'polling' });
      void pollOnce();
      pollTimer = setInterval(() => void pollOnce(), POLL_MS);
    };
    const stopPolling = () => {
      if (pollTimer) clearInterval(pollTimer);
      pollTimer = null;
    };

    const onRow = (table: string) => (payload: RealtimePostgresChangesPayload<Row>) => {
      if (payload.eventType === 'DELETE') return; // reset phiên → xử lý qua demo_sessions
      const row = payload.new as Row;
      switch (table) {
        case 'student_profiles': dispatch({ type: 'UPSERT_PROFILE', profile: mapProfile(row) }); break;
        case 'risk_alerts': dispatch({ type: 'UPSERT_ALERT', alert: mapAlert(row) }); break;
        case 'interventions': dispatch({ type: 'UPSERT_INTERVENTION', intervention: mapIntervention(row) }); break;
        case 'transactions': dispatch({ type: 'ADD_TRANSACTION', transaction: mapTransaction(row) }); break;
      }
    };

    const filter = `session_id=eq.${sessionId}`;
    const channel = sb.channel(`demo-${sessionId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'student_profiles', filter }, onRow('student_profiles'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'risk_alerts', filter }, onRow('risk_alerts'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'interventions', filter }, onRow('interventions'))
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'transactions', filter }, onRow('transactions'))
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'demo_sessions', filter: `id=eq.${sessionId}` },
        (payload: RealtimePostgresChangesPayload<Row>) => {
          const row = payload.new as Row;
          const seededAt = row.seeded_at as string | undefined;
          if (seededAt && seededAtRef.current && Date.parse(seededAt) !== Date.parse(seededAtRef.current)) { void reloadAll(); return; }
          // Sinh viên được chọn ở Workspace (0004) → điện thoại ở mọi màn hình cùng phiên đổi theo.
          if ('selected_student_id' in row) dispatch({ type: 'SELECT_STUDENT', studentId: (row.selected_student_id as UUID | null) ?? null });
        });

    dispatch({ type: 'SET_CONNECTION', connection: 'connecting' });
    const fallbackTimer = setTimeout(startPolling, SUBSCRIBE_TIMEOUT_MS);

    channel.subscribe((status) => {
      if (disposed) return;
      if (status === 'SUBSCRIBED') {
        clearTimeout(fallbackTimer);
        stopPolling();
        dispatch({ type: 'SET_CONNECTION', connection: 'live' });
        void pollOnce().then(() => !disposed && dispatch({ type: 'SET_CONNECTION', connection: 'live' })); // bắt kịp thay đổi trong lúc chưa nghe
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        clearTimeout(fallbackTimer);
        startPolling();
      }
    });

    return () => {
      disposed = true;
      clearTimeout(fallbackTimer);
      stopPolling();
      void sb.removeChannel(channel);
    };
  }, [sessionId, dispatch]);

}
