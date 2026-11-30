/**
 * Reducer trạng thái demo (Tuấn). Dùng chung cho chế độ mock và Realtime thật.
 * Upsert theo id, bỏ bản cũ hơn theo updatedAt (Realtime và polling có thể giao trùng).
 */
import type {
  BnplBill, ConnectionStatus, DemoSession, DemoState, Intervention, RiskAlert, StudentProfile, ToastMessage, Transaction,
  UUID, ViewMode,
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
  /** Thay toàn bộ dữ liệu phiên (lần nạp đầu, sau reset). Giữ viewMode/judgeMode/connection. */
  | { type: 'LOAD_SNAPSHOT'; snapshot: DemoSnapshot }
  /** Gộp dữ liệu từ polling: upsert từng dòng, giữ toast. */
  | { type: 'MERGE_SNAPSHOT'; snapshot: DemoSnapshot }
  | { type: 'PUSH_TOAST'; toast: ToastMessage }
  | { type: 'DISMISS_TOAST'; id: string };

export interface DemoSnapshot {
  sessionId: UUID;
  session: DemoSession | null;
  profiles: StudentProfile[];
  transactions: Transaction[];
  bills: BnplBill[];
  alerts: RiskAlert[];
  interventions: Intervention[];
}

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
  // So sánh theo thời điểm, không so chuỗi (offset +07:00 và Z khác nhau)
  if (prev.updatedAt && item.updatedAt && Date.parse(prev.updatedAt) > Date.parse(item.updatedAt)) return list;
  const next = list.slice();
  next[i] = item;
  return next;
}

function deployToast(prev: Intervention | undefined, next: Intervention, toasts: ToastMessage[]): ToastMessage[] {
  const justDeployed = next.status === 'DEPLOYED' && prev?.status !== 'DEPLOYED';
  const toastId = `iv-${next.id}`;
  return justDeployed && !toasts.some((t) => t.id === toastId)
    ? [...toasts, { id: toastId, kind: 'intervention' as const, titleVi: 'MoMo vừa kích hoạt gói Hạ cánh mềm cho bạn', bodyVi: next.studentMessage }]
    : toasts;
}

export function demoReducer(state: DemoState, action: DemoAction): DemoState {
  switch (action.type) {
    case 'LOAD_SNAPSHOT': {
      const s = action.snapshot;
      return {
        ...state, sessionId: s.sessionId, session: s.session ?? state.session, profiles: s.profiles,
        transactions: s.transactions, bills: s.bills, alerts: s.alerts, interventions: s.interventions,
      };
    }
    case 'MERGE_SNAPSHOT': {
      const s = action.snapshot;
      if (s.sessionId !== state.sessionId) return state;
      let toasts = state.toasts;
      let interventions = state.interventions;
      for (const iv of s.interventions) {
        toasts = deployToast(interventions.find((x) => x.id === iv.id), iv, toasts);
        interventions = upsert(interventions, iv);
      }
      const known = new Set(state.transactions.map((t) => t.id));
      return {
        ...state,
        session: s.session ? { ...s.session, demoClock: state.session?.demoClock ?? s.session.demoClock } : state.session,
        profiles: s.profiles.reduce((acc, p) => upsert(acc, p), state.profiles),
        alerts: s.alerts.reduce((acc, a) => upsert(acc, a), state.alerts),
        bills: s.bills,
        transactions: [...state.transactions, ...s.transactions.filter((t) => !known.has(t.id))],
        interventions,
        toasts,
      };
    }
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
      const toasts = deployToast(prev, action.intervention, state.toasts);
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
