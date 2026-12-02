/**
 * API CLIENT — UI chỉ gọi các hàm ở đây, không gọi fetch/Supabase trực tiếp trong component.
 * Chủ file: Vỹ. Bản khởi đầu: chế độ mock đã chạy; chế độ thật gọi POST /api/<route>.
 *
 * - NEXT_PUBLIC_USE_MOCKS=1 → trả mockData sau độ trễ giả 600–1.500ms.
 * - Thêm ?mockFail=<endpoint> lên URL (vd ?mockFail=analyze-sale) để dựng trạng thái lỗi.
 */
import type {
  AnalyzeSaleRequest, AnalyzeSaleResponse, ApiResponse, ApproveInterventionRequest, ApproveInterventionResponse,
  CheckoutCommitRequest, CheckoutCommitResponse, DebtExitRequest, DebtExitResponse, DeleteProfileRequest,
  DeleteProfileResponse, DemoResetRequest, DemoResetResponse, RiskAgentRequest, RiskAgentResponse,
  SaveProfileRequest, SaveProfileResponse, ScanScamRequest, ScanScamResponse,
} from '@/types';
import {
  mockAnalyzeSale, mockAnalyzeSaleUpload, mockApprove, mockCheckoutCancel, mockCheckoutCommit, mockDebtExit,
  mockDemoReset, mockMeta, mockRiskAgent, mockSaveProfile, mockScanScam,
} from './mockData';
import { scamSamples } from './seedData';

/** Chọn sinh viên hiển thị trên điện thoại cho cả phiên demo (null = sinh viên mặc định). Khai báo tại đây, chưa vào hợp đồng types. */
export interface SelectStudentRequest { sessionId: string; studentId: string | null }
export interface SelectStudentResponse { sessionId: string; studentId: string | null }

export const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === '1';

export type Endpoint =
  | 'analyze-sale' | 'checkout/commit' | 'scan-scam' | 'debt-exit' | 'risk-agent' | 'interventions/approve' | 'demo/reset'
  | 'demo/select-student' | 'profile' | 'profile/delete';

function shouldMockFail(endpoint: Endpoint): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('mockFail') === endpoint;
}

async function mock<T>(endpoint: Endpoint, data: T): Promise<ApiResponse<T>> {
  const delay = 600 + Math.floor(Math.random() * 900);
  await new Promise((r) => setTimeout(r, delay));
  if (shouldMockFail(endpoint)) {
    return { ok: false, error: { code: 'INTERNAL', messageVi: 'Có lỗi xảy ra (giả lập). Bạn thử lại nhé.' } };
  }
  return { ok: true, data: structuredClone(data), meta: { ...mockMeta(`mock-${endpoint}`), latencyMs: delay } };
}

async function post<TReq, TRes>(endpoint: Endpoint, body: TReq): Promise<ApiResponse<TRes>> {
  try {
    const res = await fetch(`/api/${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return (await res.json()) as ApiResponse<TRes>;
  } catch {
    return { ok: false, error: { code: 'INTERNAL', messageVi: 'Không kết nối được máy chủ. Bạn kiểm tra mạng rồi thử lại nhé.' } };
  }
}

export const apiClient = {
  analyzeSale(req: AnalyzeSaleRequest) {
    if (USE_MOCKS) {
      const base = req.mode === 'UPLOAD'
        ? (req.confirmedTotal !== undefined
          ? { ...mockAnalyzeSaleUpload, orderTotal: req.confirmedTotal }
          : mockAnalyzeSaleUpload)
        : mockAnalyzeSale;
      return mock('analyze-sale', base);
    }
    return post<AnalyzeSaleRequest, AnalyzeSaleResponse>('analyze-sale', req);
  },
  commitCheckout(req: CheckoutCommitRequest) {
    return USE_MOCKS ? mock('checkout/commit', req.decision === 'PROCEED' ? mockCheckoutCommit : mockCheckoutCancel)
      : post<CheckoutCommitRequest, CheckoutCommitResponse>('checkout/commit', req);
  },
  scanScam(req: ScanScamRequest) {
    if (USE_MOCKS) {
      const text = req.input.kind === 'text' ? req.input.text : '';
      const shipper = scamSamples.find((s) => s.id === 'fake-shipper')!;
      return mock('scan-scam', text === shipper.text ? mockScanScam['fake-shipper'] : mockScanScam['bnpl-cashout']);
    }
    return post<ScanScamRequest, ScanScamResponse>('scan-scam', req);
  },
  debtExit(req: DebtExitRequest) {
    return USE_MOCKS ? mock('debt-exit', mockDebtExit) : post<DebtExitRequest, DebtExitResponse>('debt-exit', req);
  },
  riskAgent(req: RiskAgentRequest) {
    return USE_MOCKS ? mock('risk-agent', mockRiskAgent) : post<RiskAgentRequest, RiskAgentResponse>('risk-agent', req);
  },
  approveIntervention(req: ApproveInterventionRequest) {
    return USE_MOCKS ? mock('interventions/approve', mockApprove)
      : post<ApproveInterventionRequest, ApproveInterventionResponse>('interventions/approve', req);
  },
  selectStudent(req: SelectStudentRequest): Promise<ApiResponse<SelectStudentResponse>> {
    return USE_MOCKS ? mock('demo/select-student', { ...req })
      : post<SelectStudentRequest, SelectStudentResponse>('demo/select-student', req);
  },
  saveProfile(req: SaveProfileRequest) {
    return USE_MOCKS ? mock('profile', mockSaveProfile(req.sessionId, req.input))
      : post<SaveProfileRequest, SaveProfileResponse>('profile', req);
  },
  deleteProfile(req: DeleteProfileRequest) {
    return USE_MOCKS ? mock<DeleteProfileResponse>('profile/delete', { deleted: true })
      : post<DeleteProfileRequest, DeleteProfileResponse>('profile/delete', req);
  },
  resetDemo(req: DemoResetRequest = {}) {
    return USE_MOCKS ? mock('demo/reset', mockDemoReset) : post<DemoResetRequest, DemoResetResponse>('demo/reset', req);
  },
};
