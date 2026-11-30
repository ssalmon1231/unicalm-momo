'use client';
/**
 * DemoProvider + useDemo() (Người 3, task D1-06).
 * Bản khởi đầu: chế độ mock nạp thẳng seedData vào reducer, "Realtime" giả bằng dispatch cục bộ.
 * D3-06/D3-07 sẽ thay bằng Supabase snapshot + useDemoRealtime, giữ nguyên API của useDemo().
 */
import { createContext, useContext, useMemo, useReducer, type ReactNode } from 'react';
import type { DemoState, StudentProfile } from '@/types';
import { demoReducer, initialDemoState, type DemoAction } from '@/lib/demoReducer';
import { apiClient } from '@/lib/apiClient';

interface DemoContextValue {
  state: DemoState;
  dispatch: React.Dispatch<DemoAction>;
  /** Sinh viên hiển thị ở Tab Sinh viên (is_primary) */
  primaryStudent: StudentProfile | null;
  resetDemo: () => Promise<void>;
  jumpToSaleStart: () => void;
  toggleJudgeMode: () => void;
}

const DemoContext = createContext<DemoContextValue | null>(null);

export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(demoReducer, undefined, initialDemoState);

  const value = useMemo<DemoContextValue>(() => ({
    state,
    dispatch,
    primaryStudent: state.profiles.find((p) => p.isPrimary) ?? null,
    resetDemo: async () => {
      const res = await apiClient.resetDemo({ sessionId: state.sessionId ?? undefined });
      dispatch({ type: 'RESET', state: res.ok ? { sessionId: res.data.sessionId } : undefined });
    },
    jumpToSaleStart: () => {
      if (state.session) dispatch({ type: 'SET_CLOCK', demoClock: state.session.saleStart });
    },
    toggleJudgeMode: () => dispatch({ type: 'TOGGLE_JUDGE_MODE' }),
  }), [state]);

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo(): DemoContextValue {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error('useDemo() phải nằm trong <DemoProvider>');
  return ctx;
}
