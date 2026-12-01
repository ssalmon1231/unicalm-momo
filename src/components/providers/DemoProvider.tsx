'use client';
/**
 * DemoProvider + useDemo() (Tuấn, D1-06 / D3-06 / D3-07).
 * - Chế độ mock (NEXT_PUBLIC_USE_MOCKS=1 hoặc thiếu biến Supabase): nạp seedData, "Realtime" = dispatch cục bộ.
 * - Chế độ thật: mỗi trình duyệt có một phiên demo riêng (session_id lưu localStorage, hoặc ?session=<id>
 *   để 2 thiết bị dùng chung), nạp snapshot từ Supabase rồi nghe Realtime qua useDemoRealtime.
 * API của useDemo() chỉ được THÊM, không đổi (Hào đang dùng).
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react';
import type {
  ApiResponse, ApproveInterventionResponse, DemoState, Intervention, RiskAgentResponse, StudentProfile, UUID,
} from '@/types';
import { demoReducer, initialDemoState, selectedStudentIdOf, type DemoAction } from '@/lib/demoReducer';
import { apiClient } from '@/lib/apiClient';
import { IS_LIVE } from '@/lib/supabase';
import { loadSnapshot, useDemoRealtime } from '@/hooks/useDemoRealtime';

const SESSION_KEY = 'unicalm.sessionId';
/** Đồng bộ tức thì giữa các tab/iframe cùng trình duyệt (vd điện thoại trong /split), không chờ Realtime. */
type BroadcastMsg = { type: 'select'; studentId: UUID | null } | { type: 'refresh' };
const channelName = (sessionId: UUID) => `unicalm-demo-${sessionId}`;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface DemoContextValue {
  state: DemoState;
  dispatch: React.Dispatch<DemoAction>;
  /** Sinh viên hiển thị ở Tab Sinh viên: sinh viên đang được chọn trong phiên, mặc định là is_primary. */
  primaryStudent: StudentProfile | null;
  /** id sinh viên đang được chọn cho cả phiên (null = mặc định is_primary). */
  selectedStudentId: UUID | null;
  /** Đổi sinh viên trên điện thoại: cập nhật ngay tại chỗ, các tab/iframe cùng trình duyệt, và máy khác cùng ?session=. */
  selectStudent: (studentId: UUID | null) => void;
  /** true = đang dùng Supabase thật (Realtime), false = mock */
  isLive: boolean;
  resetDemo: () => Promise<void>;
  jumpToSaleStart: () => void;
  toggleJudgeMode: () => void;
  /** Gọi Risk Agent soạn gói Hạ cánh mềm cho một cảnh báo; cập nhật state ngay khi có kết quả. */
  draftIntervention: (alertId: UUID) => Promise<ApiResponse<RiskAgentResponse>>;
  /** Approve & Deploy. Idempotent: đang chờ thì trả lại cùng promise; đã DEPLOYED thì server trả alreadyDeployed. */
  approveIntervention: (intervention: Intervention, analystName?: string) => Promise<ApiResponse<ApproveInterventionResponse>>;
}

const DemoContext = createContext<DemoContextValue | null>(null);

function initState(): DemoState {
  const s = initialDemoState();
  // Chế độ thật: chưa có phiên cho tới khi bootstrap xong (tránh gọi API với id seed).
  return IS_LIVE ? { ...s, sessionId: null, connection: 'connecting' } : s;
}

function readSessionId(): UUID | null {
  const fromUrl = new URLSearchParams(window.location.search).get('session');
  if (fromUrl && UUID_RE.test(fromUrl)) return fromUrl;
  const stored = window.localStorage.getItem(SESSION_KEY);
  return stored && UUID_RE.test(stored) ? stored : null;
}

export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(demoReducer, undefined, initState);
  const stateRef = useRef(state);
  useEffect(() => { stateRef.current = state; }, [state]);
  const approving = useRef(new Map<UUID, Promise<ApiResponse<ApproveInterventionResponse>>>());

  /** Reset (hoặc tạo mới khi sessionId = undefined) rồi nạp snapshot. */
  const resetAndLoad = useCallback(async (sessionId: UUID | undefined) => {
    const res = await apiClient.resetDemo({ sessionId });
    if (!res.ok) {
      dispatch({ type: 'SET_CONNECTION', connection: 'offline' });
      dispatch({ type: 'PUSH_TOAST', toast: { id: `reset-${Date.now()}`, kind: 'error', titleVi: 'Không tải được dữ liệu demo', bodyVi: res.error.messageVi } });
      return;
    }
    window.localStorage.setItem(SESSION_KEY, res.data.sessionId);
    const snap = await loadSnapshot(res.data.sessionId);
    if (snap) dispatch({ type: 'LOAD_SNAPSHOT', snapshot: snap });
  }, []);

  // Bootstrap chế độ thật: dùng lại phiên cũ nếu còn dữ liệu, không thì tạo phiên mới.
  useEffect(() => {
    if (!IS_LIVE) return;
    let cancelled = false;
    (async () => {
      const existing = readSessionId();
      if (existing) {
        const snap = await loadSnapshot(existing);
        if (cancelled) return;
        if (snap && snap.session && snap.profiles.length > 0) {
          window.localStorage.setItem(SESSION_KEY, existing);
          dispatch({ type: 'LOAD_SNAPSHOT', snapshot: snap });
          return;
        }
        await resetAndLoad(existing); // phiên đã bị dọn (reset.sql) hoặc id từ URL chưa có → seed lại đúng id đó
        return;
      }
      await resetAndLoad(undefined);
    })();
    return () => { cancelled = true; };
  }, [resetAndLoad]);

  useDemoRealtime(IS_LIVE ? state.sessionId : null, dispatch);

  /** Nạp lại dữ liệu phiên và gộp (không chờ Realtime/polling) — dùng sau Approve. */
  const refreshNow = useCallback(async () => {
    const sessionId = stateRef.current.sessionId;
    if (!IS_LIVE || !sessionId) return;
    const snap = await loadSnapshot(sessionId);
    if (snap) dispatch({ type: 'MERGE_SNAPSHOT', snapshot: snap });
  }, []);

  const bcRef = useRef<BroadcastChannel | null>(null);
  useEffect(() => {
    if (!state.sessionId || typeof BroadcastChannel === 'undefined') return;
    const bc = new BroadcastChannel(channelName(state.sessionId));
    bc.onmessage = (e: MessageEvent<BroadcastMsg>) => {
      if (e.data?.type === 'select') dispatch({ type: 'SELECT_STUDENT', studentId: e.data.studentId });
      else if (e.data?.type === 'refresh') void refreshNow();
    };
    bcRef.current = bc;
    return () => { bc.close(); if (bcRef.current === bc) bcRef.current = null; };
  }, [state.sessionId, refreshNow]);
  const broadcast = useCallback((msg: BroadcastMsg) => bcRef.current?.postMessage(msg), []);

  const selectStudent = useCallback((studentId: UUID | null) => {
    if (selectedStudentIdOf(stateRef.current) === studentId) return;
    dispatch({ type: 'SELECT_STUDENT', studentId });
    broadcast({ type: 'select', studentId });
    const sessionId = stateRef.current.sessionId;
    if (!IS_LIVE || !sessionId) return;
    void apiClient.selectStudent({ sessionId, studentId }).then((res) => {
      if (!res.ok) dispatch({ type: 'PUSH_TOAST', toast: { id: `select-${Date.now()}`, kind: 'error', titleVi: 'Chưa đồng bộ được sinh viên sang máy khác', bodyVi: res.error.messageVi } });
    });
  }, [broadcast]);

  const resetDemo = useCallback(async () => {
    if (IS_LIVE) {
      await resetAndLoad(stateRef.current.sessionId ?? undefined);
      return;
    }
    const res = await apiClient.resetDemo({ sessionId: stateRef.current.sessionId ?? undefined });
    dispatch({ type: 'RESET', state: res.ok ? { sessionId: res.data.sessionId } : undefined });
  }, [resetAndLoad]);

  const draftIntervention = useCallback(async (alertId: UUID): Promise<ApiResponse<RiskAgentResponse>> => {
    const sessionId = stateRef.current.sessionId;
    if (!sessionId) return { ok: false, error: { code: 'CONFLICT', messageVi: 'Phiên demo đang tải, bạn đợi một chút nhé.' } };
    const res = await apiClient.riskAgent({ sessionId, alertId });
    if (res.ok) {
      dispatch({ type: 'UPSERT_INTERVENTION', intervention: res.data.intervention });
      const alert = stateRef.current.alerts.find((a) => a.id === alertId);
      if (alert && alert.status === 'OPEN') {
        dispatch({ type: 'UPSERT_ALERT', alert: { ...alert, status: 'DRAFTED', updatedAt: new Date().toISOString() } });
      }
    }
    return res;
  }, []);

  const approveIntervention = useCallback((intervention: Intervention, analystName = 'Chuyên viên rủi ro (demo)') => {
    const inflight = approving.current.get(intervention.id);
    if (inflight) return inflight;
    const sessionId = stateRef.current.sessionId ?? intervention.sessionId;
    const p = (async () => {
      const res = await apiClient.approveIntervention({
        sessionId, interventionId: intervention.id, idempotencyKey: intervention.idempotencyKey, analystName,
      });
      if (res.ok) {
        dispatch({ type: 'UPSERT_INTERVENTION', intervention: res.data.intervention });
        dispatch({ type: 'UPSERT_PROFILE', profile: res.data.profile, force: true });
        const alert = stateRef.current.alerts.find((a) => a.id === res.data.intervention.alertId);
        if (alert) dispatch({ type: 'UPSERT_ALERT', alert: { ...alert, status: 'RESOLVED', updatedAt: new Date().toISOString() } });
        // Không chờ Realtime: nạp lại ngay ở tab này và báo các tab/iframe cùng trình duyệt nạp lại.
        broadcast({ type: 'refresh' });
        void refreshNow();
      }
      return res;
    })().finally(() => approving.current.delete(intervention.id));
    approving.current.set(intervention.id, p);
    return p;
  }, [broadcast, refreshNow]);

  const selectedStudentId = selectedStudentIdOf(state);
  const value = useMemo<DemoContextValue>(() => ({
    state,
    dispatch,
    primaryStudent: (selectedStudentId && state.profiles.find((p) => p.id === selectedStudentId))
      || state.profiles.find((p) => p.isPrimary) || null,
    selectedStudentId,
    selectStudent,
    isLive: IS_LIVE,
    resetDemo,
    jumpToSaleStart: () => {
      if (state.session) dispatch({ type: 'SET_CLOCK', demoClock: state.session.saleStart });
    },
    toggleJudgeMode: () => dispatch({ type: 'TOGGLE_JUDGE_MODE' }),
    draftIntervention,
    approveIntervention,
  }), [state, selectedStudentId, selectStudent, resetDemo, draftIntervention, approveIntervention]);

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo(): DemoContextValue {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error('useDemo() phải nằm trong <DemoProvider>');
  return ctx;
}
