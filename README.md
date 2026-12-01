# UniCalm

Trợ lý tài chính và chống lừa đảo cho sinh viên dùng Ví trả sau, kèm **Fintech Risk Workspace** cho đội vận hành rủi ro. Bài dự thi MoMo Tech Contest (chủ đề Trợ lý AI + Chống lừa đảo).

- **Tab Sinh viên:** Auto-Airlock (ngân sách sale tự khóa), chặn thanh toán + Modal ma sát 30 giây, biểu đồ Domino 3 tháng, Khiên chống lừa đảo, Thoát nợ.
- **Tab Workspace:** Radar bão Sale 0h00, Copilot soạn gói Hạ cánh mềm, Approve & Deploy đồng bộ realtime sang Tab Sinh viên.
- Mọi con số do engine TypeScript tất định tính; Gemini chỉ làm phần ngôn ngữ (đọc ảnh, giải mã FOMO, mổ xẻ lừa đảo, viết lý lẽ).

> Tài liệu thiết kế đầy đủ: *UniCalm — Blueprint kiến trúc & Kế hoạch* và *Phân công & hướng dẫn cho 3 người* (link trong nhóm).

## Chạy trên máy

Cần Node.js 20 LTS trở lên và Git.

```bash
git clone <link repo>
cd unicalm
npm install
cp .env.example .env.local   # điền giá trị Tuấn gửi riêng
npm run dev                  # http://localhost:3000
```

Đặt `NEXT_PUBLIC_USE_MOCKS=1` để làm việc với dữ liệu giả lập (không cần Supabase/Gemini). Thêm `?mockFail=analyze-sale` (hoặc endpoint khác) lên URL để thử trạng thái lỗi.

| Lệnh | Việc |
| --- | --- |
| `npm run dev` | Chạy dev server |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest |
| `npm run build` | Build production |

CI (GitHub Actions) chạy đủ 4 bước lint, typecheck, test, build cho mỗi PR.

## Biến môi trường

| Biến | Ai cần | Ghi chú |
| --- | --- | --- |
| `NEXT_PUBLIC_USE_MOCKS` | Cả 3 | `1` = mock, `0` = API thật |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Cả 3 | Anon key chỉ đọc được (RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | Vỹ, Tuấn | Chỉ dùng trên server |
| `GEMINI_API_KEY` | Vỹ, Tuấn | Chỉ dùng trên server |
| `GEMINI_FORCE_FALLBACK` | Vỹ | `1` = luôn dùng fallback tất định |

**Không bao giờ commit `.env.local` hay key.** Repo chỉ có `.env.example`.

## Cấu trúc thư mục

```
src/
  app/
    layout.tsx                 # html lang="vi", DemoProvider, TopBar, ToastHost   [Tuấn]
    page.tsx                   # ≥1280px → /split, nhỏ hơn → /student
    (student)/                 # Tab Sinh viên trong khung điện thoại               [Hào]
      student/  sale/  scan/  debt-exit/
    (workspace)/               # Fintech Risk Workspace                              [Tuấn]
      workspace/  workspace/alerts/[alertId]/
    split/                     # Workspace trái + điện thoại phải                    [Tuấn]
    api/                       # Route AI + nghiệp vụ                                [Vỹ]
      demo/reset/  health/     #                                                     [Tuấn]
  components/
    ui/                        # Primitive: Button, Card, Modal…                     [Hào]
    student/                   # Component Tab Sinh viên                             [Hào]
    workspace/                 # Component Workspace                                 [Tuấn]
    shell/                     # TopBar, ViewSwitcher, PhoneFrame, ToastHost…        [Tuấn]
    providers/DemoProvider.tsx # useDemo()                                           [Tuấn]
  hooks/                       # useDemoRealtime…                                    [Tuấn]
  lib/
    apiClient.ts               # UI chỉ gọi qua đây (mock/thật)                      [Vỹ]
    seedData.ts  mockData.ts   # Seed tiếng Việt + response mẫu                      [Vỹ]
    dominoEngine.ts  stateMachine.ts  gemini.ts  numberGuard.ts  schemas.ts …        [Vỹ]
    demoReducer.ts  supabase.ts  supabaseServer.ts  seedForSession.ts  mappers.ts    [Tuấn]
    format.ts  imageCompress.ts                                                      [Hào]
  types/index.ts               # HỢP ĐỒNG DÙNG CHUNG                                 [Vỹ]
supabase/
  migrations/0001_init.sql     # Bảng, index, RLS, publication Realtime
  migrations/0002_functions.sql# reset_demo_session, approve_intervention, commit_checkout
  migrations/0003_realtime_sessions.sql # Realtime cho demo_sessions (reset đồng bộ mọi tab)
  migrations/0004_grants_selection.sql  # GRANT cho project mới, cột selected_student_id, publication đủ bảng
  seed.sql                     # Phiên cố định để thử tay trên Studio
  reset.sql                    # Dọn phiên cũ
docs/prompts/                  # Prompt dán vào Claude cho Hào và Vỹ
```

## Ai sở hữu file nào

| Người | File |
| --- | --- |
| **Hào (Người 1)** — Frontend & UX | `src/app/(student)/**`, `src/components/student/**`, `src/components/ui/**`, `src/lib/imageCompress.ts`, `src/lib/format.ts`, `src/app/globals.css` (Tailwind v4: token khai báo bằng `@theme` ở đây, thay cho `tailwind.config.ts`), `public/products/**` |
| **Vỹ (Người 2)** — AI Core & Backend | `src/types/index.ts`, `src/lib/{seedData,mockData,apiClient,dominoEngine,stateMachine,gemini,numberGuard,scamRules,reframeTemplates,schemas}.ts`, `src/lib/prompts/**`, `src/lib/fallbacks/**`, `src/app/api/**` (trừ `demo/reset`, `demo/select-student`, `health`), `src/lib/__tests__/**`, `vitest.config.ts` |
| **Tuấn (Người 3)** — Ops & Bài nộp | `supabase/**`, `src/lib/{supabase,supabaseServer,seedForSession,mappers,demoReducer}.ts`, `src/hooks/**`, `src/components/{providers,shell,workspace}/**`, `src/app/(workspace)/**`, `src/app/split/**`, `src/app/api/{demo/reset,demo/select-student,health}/**`, `src/app/layout.tsx`, `package.json`, `vercel.json`, `.github/**`, `.env.example`, `README.md`, `docs/**`, `public/samples/**` |

Luật vàng: UI chỉ gọi `apiClient.*` và `useDemo()`; mọi số tiền do `dominoEngine.ts` tính; mọi chữ trên UI là tiếng Việt.

## Quy trình Git

1. Không ai push thẳng vào `main` (`main` = production, Vercel tự deploy).
2. Mỗi task một nhánh: `n1/<việc>`, `n2/<việc>`, `n3/<việc>`, sống tối đa nửa ngày.
3. Đầu buổi: `git checkout main && git pull && git checkout -b n1/<việc>`.
4. Trước khi mở PR: `git pull --rebase origin main` rồi `npm run lint && npm run typecheck && npm test`.
5. PR tiêu đề có mã task (vd `D2-02 Friction Modal`), dưới ~400 dòng, có link Preview Vercel. PR đụng `src/types/index.ts` cần Vỹ duyệt. CI xanh mới merge, dùng **Squash merge**.

## Supabase

1. Tạo project ở region **Singapore** (`ap-southeast-1`).
2. SQL Editor → chạy lần lượt `supabase/migrations/0001_init.sql`, `0002_functions.sql`, `0003_realtime_sessions.sql`, `0004_grants_selection.sql`. File 0004 cấp quyền schema `public` cho `anon`/`service_role` (project mới thiếu sẽ bị 401), thêm cột `demo_sessions.selected_student_id` (điện thoại theo sinh viên được chọn) và bảo đảm publication Realtime đủ bảng; chạy lại nhiều lần không sao. (`seed.sql` chỉ để thử tay trên Studio, app không cần.)
3. Database → Publications → `supabase_realtime`: kiểm tra có đủ 5 bảng `demo_sessions`, `student_profiles`, `transactions`, `risk_alerts`, `interventions` (các file SQL đã thêm sẵn).
4. Project Settings → API: lấy `Project URL`, `anon` key, `service_role` key.
5. Kiểm tra: anon key `select` được, `insert` bị từ chối.

**Phiên demo (session-scoped):** mỗi trình duyệt tự tạo một phiên riêng lần đầu mở app (gọi `/api/demo/reset`, lưu `session_id` vào localStorage), nên nhiều giám khảo mở cùng lúc không đè dữ liệu nhau. Muốn 2 thiết bị dùng chung một phiên (vd laptop mở Workspace, điện thoại mở Tab Sinh viên): thêm `?session=<id>` vào URL. Nút **Reset Demo Data** seed lại đúng phiên đang mở, mọi tab cùng phiên tự nạp lại.

**Realtime:** client nghe `postgres_changes` lọc theo `session_id`. Nếu kênh lỗi hoặc 6 giây chưa kết nối, tự chuyển sang polling 4 giây (chấm trên TopBar chuyển vàng "Đang đồng bộ (polling)").

**Chế độ chạy:** `NEXT_PUBLIC_USE_MOCKS=0` **và** có `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` → dữ liệu thật. Thiếu một trong hai → tự ở chế độ mock (TopBar hiện nhãn "Mock").

## Vercel

1. Import repo trên Vercel, framework Next.js (tự nhận). Region `sin1` đã đặt trong `vercel.json`.
2. Settings → Environment Variables (Production + Preview): `NEXT_PUBLIC_USE_MOCKS=0`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `GEMINI_FORCE_FALLBACK=0`.
3. Biến `NEXT_PUBLIC_*` được nhúng lúc build: đổi giá trị xong phải **Redeploy**.
4. Kiểm tra sau deploy: `/api/health` trả `ok: true`; mở `/split`, chấm TopBar xanh "Realtime"; Supabase → Table Editor → `demo_sessions` có dòng mới.

## Công nghệ

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Recharts · Zod 4 · @google/genai (Gemini 2.5 Flash) · Supabase (Postgres, Realtime) · @vercel/functions · Vitest · Vercel (region sin1).

## Tài sản có sẵn, thư viện mã nguồn mở, công cụ AI

_(Tuấn hoàn thiện trước khi nộp — D6-06)_

- Font: Be Vietnam Pro (Google Fonts, SIL Open Font License 1.1).
- Thư viện mã nguồn mở: xem `package.json` (Next.js MIT, React MIT, Tailwind MIT, Recharts MIT, Zod MIT, supabase-js MIT, @google/genai Apache-2.0, Vitest MIT).
- Công cụ AI: Gemini API (tính năng sản phẩm); Claude (hỗ trợ viết code và tài liệu).
