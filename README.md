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
cp .env.example .env.local   # điền giá trị Người 3 gửi riêng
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
| `SUPABASE_SERVICE_ROLE_KEY` | Người 2, 3 | Chỉ dùng trên server |
| `GEMINI_API_KEY` | Người 2, 3 | Chỉ dùng trên server |
| `GEMINI_FORCE_FALLBACK` | Người 2 | `1` = luôn dùng fallback tất định |

**Không bao giờ commit `.env.local` hay key.** Repo chỉ có `.env.example`.

## Cấu trúc thư mục

```
src/
  app/
    layout.tsx                 # html lang="vi", DemoProvider, TopBar, ToastHost   [Người 3]
    page.tsx                   # ≥1280px → /split, nhỏ hơn → /student
    (student)/                 # Tab Sinh viên trong khung điện thoại               [Người 1]
      student/  sale/  scan/  debt-exit/
    (workspace)/               # Fintech Risk Workspace                              [Người 3]
      workspace/  workspace/alerts/[alertId]/
    split/                     # Workspace trái + điện thoại phải                    [Người 3]
    api/                       # Route AI + nghiệp vụ                                [Người 2]
      demo/reset/  health/     #                                                     [Người 3]
  components/
    ui/                        # Primitive: Button, Card, Modal…                     [Người 1]
    student/                   # Component Tab Sinh viên                             [Người 1]
    workspace/                 # Component Workspace                                 [Người 3]
    shell/                     # TopBar, ViewSwitcher, PhoneFrame, ToastHost…        [Người 3]
    providers/DemoProvider.tsx # useDemo()                                           [Người 3]
  hooks/                       # useDemoRealtime…                                    [Người 3]
  lib/
    apiClient.ts               # UI chỉ gọi qua đây (mock/thật)                      [Người 2]
    seedData.ts  mockData.ts   # Seed tiếng Việt + response mẫu                      [Người 2]
    dominoEngine.ts  stateMachine.ts  gemini.ts  numberGuard.ts  schemas.ts …        [Người 2]
    demoReducer.ts  supabase.ts  mappers.ts                                          [Người 3]
    format.ts  imageCompress.ts                                                      [Người 1]
  types/index.ts               # HỢP ĐỒNG DÙNG CHUNG                                 [Người 2]
supabase/
  migrations/0001_init.sql     # Bảng, index, RLS, publication Realtime
  migrations/0002_functions.sql# reset_demo_session, approve_intervention, commit_checkout
  seed.sql                     # Phiên cố định để thử tay trên Studio
  reset.sql                    # Dọn phiên cũ
docs/prompts/                  # Prompt dán vào Claude cho Người 1 và Người 2
```

## Ai sở hữu file nào

| Người | File |
| --- | --- |
| **Người 1** — Frontend & UX | `src/app/(student)/**`, `src/components/student/**`, `src/components/ui/**`, `src/lib/imageCompress.ts`, `src/lib/format.ts`, `src/app/globals.css` (Tailwind v4: token khai báo bằng `@theme` ở đây, thay cho `tailwind.config.ts`), `public/products/**` |
| **Người 2** — AI Core & Backend | `src/types/index.ts`, `src/lib/{seedData,mockData,apiClient,dominoEngine,stateMachine,gemini,numberGuard,scamRules,reframeTemplates,schemas}.ts`, `src/lib/prompts/**`, `src/lib/fallbacks/**`, `src/app/api/**` (trừ `demo/reset`, `health`), `src/lib/__tests__/**`, `vitest.config.ts` |
| **Người 3** — Ops & Bài nộp | `supabase/**`, `src/lib/{supabase,mappers,demoReducer}.ts`, `src/hooks/**`, `src/components/{providers,shell,workspace}/**`, `src/app/(workspace)/**`, `src/app/split/**`, `src/app/api/{demo/reset,health}/**`, `src/app/layout.tsx`, `package.json`, `vercel.json`, `.github/**`, `.env.example`, `README.md`, `docs/**`, `public/samples/**` |

Luật vàng: UI chỉ gọi `apiClient.*` và `useDemo()`; mọi số tiền do `dominoEngine.ts` tính; mọi chữ trên UI là tiếng Việt.

## Quy trình Git

1. Không ai push thẳng vào `main` (`main` = production, Vercel tự deploy).
2. Mỗi task một nhánh: `n1/<việc>`, `n2/<việc>`, `n3/<việc>`, sống tối đa nửa ngày.
3. Đầu buổi: `git checkout main && git pull && git checkout -b n1/<việc>`.
4. Trước khi mở PR: `git pull --rebase origin main` rồi `npm run lint && npm run typecheck && npm test`.
5. PR tiêu đề có mã task (vd `D2-02 Friction Modal`), dưới ~400 dòng, có link Preview Vercel. PR đụng `src/types/index.ts` cần Người 2 duyệt. CI xanh mới merge, dùng **Squash merge**.

## Supabase

Tạo project ở region Singapore, rồi trong SQL Editor chạy lần lượt `supabase/migrations/0001_init.sql`, `0002_functions.sql`, sau đó `seed.sql` nếu muốn thử tay. Kiểm tra: anon key `select` được, `insert` bị từ chối.

## Công nghệ

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Recharts · Zod 4 · @google/genai (Gemini 2.5 Flash) · Supabase (Postgres, Realtime) · @vercel/functions · Vitest · Vercel (region sin1).

## Tài sản có sẵn, thư viện mã nguồn mở, công cụ AI

_(Người 3 hoàn thiện trước khi nộp — D6-06)_

- Font: Be Vietnam Pro (Google Fonts, SIL Open Font License 1.1).
- Thư viện mã nguồn mở: xem `package.json` (Next.js MIT, React MIT, Tailwind MIT, Recharts MIT, Zod MIT, supabase-js MIT, @google/genai Apache-2.0, Vitest MIT).
- Công cụ AI: Gemini API (tính năng sản phẩm); Claude (hỗ trợ viết code và tài liệu).
