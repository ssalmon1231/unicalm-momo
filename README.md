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
  migrations/0005_keep_self_profile.sql # cột consent_at + reset không xóa hồ sơ tự khai ('self')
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
2. SQL Editor → chạy lần lượt `supabase/migrations/0001_init.sql`, `0002_functions.sql`, `0003_realtime_sessions.sql`, `0004_grants_selection.sql`, `0005_keep_self_profile.sql`. File 0004 cấp quyền schema `public` cho `anon`/`service_role` (project mới thiếu sẽ bị 401), thêm cột `demo_sessions.selected_student_id` (điện thoại theo sinh viên được chọn) và bảo đảm publication Realtime đủ bảng; file 0005 thêm cột `student_profiles.consent_at` và sửa `reset_demo_session` để không xóa hồ sơ tự khai (`seed_key = 'self'`). Chạy lại nhiều lần không sao. (`seed.sql` chỉ để thử tay trên Studio, app không cần.)
3. Database → Publications → `supabase_realtime`: kiểm tra có đủ 5 bảng `demo_sessions`, `student_profiles`, `transactions`, `risk_alerts`, `interventions` (các file SQL đã thêm sẵn).
4. Project Settings → API: lấy `Project URL`, `anon` key, `service_role` key.
5. Kiểm tra: anon key `select` được, `insert` bị từ chối.

**Phiên demo (session-scoped):** mỗi trình duyệt tự tạo một phiên riêng lần đầu mở app (gọi `/api/demo/reset`, lưu `session_id` vào localStorage), nên nhiều giám khảo mở cùng lúc không đè dữ liệu nhau. Muốn 2 thiết bị dùng chung một phiên (vd laptop mở Workspace, điện thoại mở Tab Sinh viên): thêm `?session=<id>` vào URL. Nút **Nạp lại hồ sơ mẫu** seed lại đúng phiên đang mở (hồ sơ tự khai `self` được giữ nguyên), mọi tab cùng phiên tự nạp lại.

**Realtime:** client nghe `postgres_changes` lọc theo `session_id`. Nếu kênh lỗi hoặc 6 giây chưa kết nối, tự chuyển sang polling 4 giây (chấm trên TopBar chuyển vàng "Đang đồng bộ (polling)").

**Chế độ chạy:** `NEXT_PUBLIC_USE_MOCKS=0` **và** có `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` → dữ liệu thật. Thiếu một trong hai → tự ở chế độ mock (TopBar hiện nhãn "Mock").

## Vercel

1. Import repo trên Vercel, framework Next.js (tự nhận). Region `sin1` đã đặt trong `vercel.json`.
2. Settings → Environment Variables (Production + Preview): `NEXT_PUBLIC_USE_MOCKS=0`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `GEMINI_FORCE_FALLBACK=0`.
3. Biến `NEXT_PUBLIC_*` được nhúng lúc build: đổi giá trị xong phải **Redeploy**.
4. Kiểm tra sau deploy: `/api/health` trả `ok: true`; mở `/split`, chấm TopBar xanh "Realtime"; Supabase → Table Editor → `demo_sessions` có dòng mới.

## Nguồn dữ liệu & cơ sở pháp lý

- **Dữ liệu do người dùng tự nhập, kèm đồng ý.** Hồ sơ tài chính (tên gọi, trợ cấp hằng tháng, tiền trọ, điện nước, ăn uống, hạn mức và dư nợ ví trả sau) do chính người dùng gõ vào form "Tạo hồ sơ của tôi"; ảnh giỏ hàng và tin nhắn cần kiểm tra do người dùng tự tải lên. App **chỉ lưu khi người dùng tick ô đồng ý** (ô không tick sẵn, thiếu đồng ý thì server từ chối bằng lỗi `VALIDATION`); thời điểm đồng ý ghi vào `student_profiles.consent_at`. Mục đích duy nhất: phân tích chi tiêu và cảnh báo rủi ro cho chính người dùng trong khuôn khổ cuộc thi MoMo Tech Contest.
- **Quyền xóa.** Nút "Xóa hồ sơ của tôi" (tab Sinh viên, có modal xác nhận) gọi `POST /api/profile/delete`: xóa hồ sơ và mọi dữ liệu sinh ra từ hồ sơ đó (giao dịch, hoá đơn, cảnh báo, gói can thiệp). Xóa là mất, không khôi phục. Dữ liệu lưu trên Supabase project ở Singapore tới hết **11/12/2026**, không bán và không chia sẻ cho bên thứ ba.
- **Ảnh không được lưu.** Ảnh giỏ hàng chỉ được nén ở trình duyệt rồi gửi qua Gemini để đọc món/giá; server không ghi ảnh xuống Supabase hay đĩa. Không có chỗ nào yêu cầu số tài khoản, CCCD, mật khẩu hay OTP — app khuyên dùng biệt danh thay tên thật.
- **Hồ sơ mẫu là dữ liệu giả lập.** Các hồ sơ Linh, Khoa, Thư cùng toàn bộ giao dịch, hoá đơn, cảnh báo đi kèm là dữ liệu hư cấu viết cho demo (`src/lib/seedData.ts`), không phải người thật và không lấy từ đâu cả. Khi xem hồ sơ mẫu, tab Sinh viên luôn hiện banner "dữ liệu mô phỏng".
- **AI là Google Gemini.** Các phần ngôn ngữ (đọc ảnh giỏ hàng, giải mã FOMO, mổ xẻ tin nhắn lừa đảo, soạn lý lẽ) gọi Gemini qua `@google/genai` (`src/lib/gemini.ts`, prompt trong `src/lib/prompts/`). Mọi con số tiền — ngân sách an toàn, Domino 3 tháng, cảnh báo — do engine TypeScript tất định tính (`src/lib/dominoEngine.ts`), AI không được tự bịa số. Khi thiếu key, Gemini lỗi hoặc quá hạn (8s, 12s cho ảnh), app trả lời bằng câu soạn sẵn tất định và ghi rõ nguồn trong `meta.source` (`gemini` hay `fallback`).

## Công nghệ

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Recharts · Zod 4 · @google/genai (Gemini 3.5 Flash Lite) · Supabase (Postgres, Realtime) · @vercel/functions · Vitest · Vercel (region sin1).

## Tài sản có sẵn, thư viện mã nguồn mở, công cụ AI

- **Font:** Be Vietnam Pro (Google Fonts, SIL Open Font License 1.1), nhúng qua `next/font`.
- **Thư viện mã nguồn mở:** Next.js (MIT), React (MIT), Tailwind CSS v4 (MIT), Recharts (MIT), Zod (MIT), @supabase/supabase-js (MIT), @google/genai (Apache-2.0), @vercel/functions (Apache-2.0), Vitest (MIT), ESLint (MIT). Danh sách đầy đủ + phiên bản: `package.json`.
- **Hình ảnh:** không dùng ảnh/illustration tải từ ngoài. Toàn bộ hình sản phẩm, biểu tượng và họa tiết là SVG do nhóm tự vẽ trong `src/components/**` (xem `ProductCard.tsx`). Tên sản phẩm trong sàn sale là hư cấu, không dùng thương hiệu thật.
- **Dữ liệu:** không dùng bộ dữ liệu nào của bên thứ ba; số liệu demo do nhóm tự đặt (`src/lib/seedData.ts`), dữ liệu người dùng do chính người dùng nhập (xem mục *Nguồn dữ liệu & cơ sở pháp lý*).
- **Công cụ AI:** Google Gemini API (`gemini-3.5-flash-lite`) là tính năng của sản phẩm; Claude và Mistral Vibe hỗ trợ viết code, rà soát và viết tài liệu trong quá trình làm.
