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
  | { type: 'UPSERT_PROFILE'; profile: StudentProfile; /** bản server vừa trả (authoritative) → bỏ qua so updatedAt */ force?: boolean }
  | { type: 'UPSERT_ALERT'; alert: RiskAlert }
  | { type: 'UPSERT_INTERVENTION'; intervention: Intervention }
  | { type: 'ADD_TRANSACTION'; transaction: Transaction }
  /** Thay toàn bộ dữ liệu phiên (lần nạp đầu, sau reset). Giữ viewMode/judgeMode/connection. */
  | { type: 'LOAD_SNAPSHOT'; snapshot: DemoSnapshot }
  /** Gộp dữ liệu từ polling: upsert từng dòng, giữ toast. */
  | { type: 'MERGE_SNAPSHOT'; snapshot: DemoSnapshot }
  /** Chọn sinh viên hiển thị trên điện thoại (Workspace chọn → điện thoại theo). null = sinh viên mặc định. */
  | { type: 'SELECT_STUDENT'; studentId: UUID | null }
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

/** demo_sessions có thêm cột selected_student_id (0004) — không đổi hợp đồng types, chỉ đọc thêm. */
export type DemoSessionWithSelection = DemoSession & { selectedStudentId?: UUID | null };

export function selectedStudentIdOf(state: DemoState): UUID | null {
  return (state.session as DemoSessionWithSelection | null)?.selectedStudentId ?? null;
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

/** Thứ tự tiến trình trạng thái: không bao giờ lùi (polling cũ), luôn nhận bước tiến (kể cả khi đồng hồ lệch). */
const ALERT_RANK: Record<RiskAlert['status'], number> = { OPEN: 0, DRAFTED: 1, RESOLVED: 2, DISMISSED: 2 };
const INTERVENTION_RANK: Record<Intervention['status'], number> = { DRAFT: 0, DEPLOYED: 1, CANCELLED: 1 };

function upsert<T extends { id: string | number; updatedAt?: string }>(list: T[], item: T, rank?: (x: T) => number): T[] {
  const i = list.findIndex((x) => x.id === item.id);
  if (i === -1) return [...list, item];
  const prev = list[i];
  const dr = rank ? rank(item) - rank(prev) : 0;
  if (dr < 0) return list;
  // Cùng bậc: so theo thời điểm, không so chuỗi (offset +07:00 và Z khác nhau).
  // Bậc cao hơn: luôn nhận — bản nháp có thể mang giờ demo (12/12) mới hơn giờ thật lúc duyệt.
  if (dr === 0 && prev.updatedAt && item.updatedAt && Date.parse(prev.updatedAt) > Date.parse(item.updatedAt)) return list;
  const next = list.slice();
  next[i] = item;
  return next;
}
function replaceById<T extends { id: string | number }>(list: T[], item: T): T[] {
  return list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];
}
const upsertAlert = (list: RiskAlert[], a: RiskAlert) => upsert(list, a, (x) => ALERT_RANK[x.status] ?? 0);
const upsertIntervention = (list: Intervention[], iv: Intervention) => upsert(list, iv, (x) => INTERVENTION_RANK[x.status] ?? 0);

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
        interventions = upsertIntervention(interventions, iv);
      }
      const known = new Set(state.transactions.map((t) => t.id));
      return {
        ...state,
        session: s.session ? { ...s.session, demoClock: state.session?.demoClock ?? s.session.demoClock } : state.session,
        profiles: s.profiles.reduce((acc, p) => upsert(acc, p), state.profiles),
        alerts: s.alerts.reduce(upsertAlert, state.alerts),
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
      return { ...state, profiles: action.force ? replaceById(state.profiles, action.profile) : upsert(state.profiles, action.profile) };
    case 'UPSERT_ALERT':
      return { ...state, alerts: upsertAlert(state.alerts, action.alert) };
    case 'UPSERT_INTERVENTION': {
      const prev = state.interventions.find((x) => x.id === action.intervention.id);
      const toasts = deployToast(prev, action.intervention, state.toasts);
      return { ...state, interventions: upsertIntervention(state.interventions, action.intervention), toasts };
    }
    case 'ADD_TRANSACTION':
      return state.transactions.some((t) => t.id === action.transaction.id)
        ? state : { ...state, transactions: [...state.transactions, action.transaction] };
    case 'SELECT_STUDENT': {
      if (!state.session || selectedStudentIdOf(state) === action.studentId) return state;
      const session: DemoSessionWithSelection = { ...state.session, selectedStudentId: action.studentId };
      return { ...state, session };
    }
    case 'PUSH_TOAST':
      return state.toasts.some((t) => t.id === action.toast.id) ? state : { ...state, toasts: [...state.toasts, action.toast] };
    case 'DISMISS_TOAST':
      return { ...state, toasts: state.toasts.filter((t) => t.id !== action.id) };
    default:
      return state;
  }
}
