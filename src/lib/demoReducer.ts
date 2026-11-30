/**
 * Reducer trạng thái demo (Người 3). Dùng chung cho chế độ mock và Realtime thật.
 * Upsert theo id, bỏ bản cũ hơn theo updatedAt (Realtime và polling có thể giao trùng).
 */
import type {
  ConnectionStatus, DemoState, Intervention, RiskAlert, StudentProfile, ToastMessage, Transaction, ViewMode,
} from '@/types';
import { seedBundle } from './seedData';

export type DemoAction =
  | { type: 'RESET'; state?: Partial<DemoState> }
  | { type: 'SET_VIEW'; viewMode: ViewMode }
  | { type: 'TOGGLE_JUDGE_MODE' }
  | { type: 'SET_CONNECTION'; connection: ConnectionStatus }
  | { type: 'SET_CLOCK'; demoClock: string }
  | { type: 'UPSERT_PROFILE'; profile: StudentProfile }
  | { type: 'UPSERT_ALERT'; alert: RiskAlert }
  | { type: 'UPSERT_INTERVENTION'; intervention: Intervention }
  | { type: 'ADD_TRANSACTION'; transaction: Transaction }
  | { type: 'PUSH_TOAST'; toast: ToastMessage }
  | { type: 'DISMISS_TOAST'; id: string };

export function initialDemoState(): DemoState {
  return {
    sessionId: seedBundle.session.id,
    session: { ...seedBundle.session },
    viewMode: 'split',
    connection: 'live',
    judgeMode: true,
    profiles: structuredClone(seedBundle.profiles),
    transactions: structuredClone(seedBundle.transactions),
    bills: structuredClone(seedBundle.bills),
    alerts: structuredClone(seedBundle.alerts),
    interventions: [],
    toasts: [],
  };
}

function upsert<T extends { id: string | number; updatedAt?: string }>(list: T[], item: T): T[] {
  const i = list.findIndex((x) => x.id === item.id);
  if (i === -1) return [...list, item];
  const prev = list[i];
  if (prev.updatedAt && item.updatedAt && prev.updatedAt > item.updatedAt) return list;
  const next = list.slice();
  next[i] = item;
  return next;
}

export function demoReducer(state: DemoState, action: DemoAction): DemoState {
  switch (action.type) {
    case 'RESET':
      return { ...initialDemoState(), viewMode: state.viewMode, judgeMode: state.judgeMode, ...action.state };
    case 'SET_VIEW':
      return { ...state, viewMode: action.viewMode };
    case 'TOGGLE_JUDGE_MODE':
      return { ...state, judgeMode: !state.judgeMode };
    case 'SET_CONNECTION':
      return { ...state, connection: action.connection };
    case 'SET_CLOCK':
      return state.session ? { ...state, session: { ...state.session, demoClock: action.demoClock } } : state;
    case 'UPSERT_PROFILE':
      return { ...state, profiles: upsert(state.profiles, action.profile) };
    case 'UPSERT_ALERT':
      return { ...state, alerts: upsert(state.alerts, action.alert) };
    case 'UPSERT_INTERVENTION': {
      const prev = state.interventions.find((x) => x.id === action.intervention.id);
      const justDeployed = action.intervention.status === 'DEPLOYED' && prev?.status !== 'DEPLOYED';
      const toastId = `iv-${action.intervention.id}`;
      const toasts = justDeployed && !state.toasts.some((t) => t.id === toastId)
        ? [...state.toasts, { id: toastId, kind: 'intervention' as const, titleVi: 'MoMo vừa kích hoạt gói Hạ cánh mềm cho bạn', bodyVi: action.intervention.studentMessage }]
        : state.toasts;
      return { ...state, interventions: upsert(state.interventions, action.intervention), toasts };
    }
    case 'ADD_TRANSACTION':
      return state.transactions.some((t) => t.id === action.transaction.id)
        ? state : { ...state, transactions: [...state.transactions, action.transaction] };
    case 'PUSH_TOAST':
      return state.toasts.some((t) => t.id === action.toast.id) ? state : { ...state, toasts: [...state.toasts, action.toast] };
    case 'DISMISS_TOAST':
      return { ...state, toasts: state.toasts.filter((t) => t.id !== action.id) };
    default:
      return state;
  }
}
