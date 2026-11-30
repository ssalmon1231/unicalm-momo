-- UniCalm — 0001_init.sql (Blueprint A3). Chủ file: Người 3.
-- Chạy trong Supabase SQL Editor (project region Singapore) hoặc `supabase db push`.
-- Bảng nghiệp vụ đều có session_id → demo_sessions (on delete cascade). Client chỉ đọc; ghi qua API route (service role).

create extension if not exists pgcrypto;

create table public.demo_sessions (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  last_seen_at  timestamptz not null default now(),
  seeded_at     timestamptz not null default now(),
  demo_clock    timestamptz not null default '2026-12-11 23:58:00+07',
  sale_start    timestamptz not null default '2026-12-12 00:00:00+07'
);

create table public.student_profiles (
  id                          uuid primary key default gen_random_uuid(),
  session_id                  uuid not null references public.demo_sessions(id) on delete cascade,
  seed_key                    text not null,              -- 'linh' | 'khoa' | 'thu'
  is_primary                  boolean not null default false, -- sinh viên hiển thị ở Side A
  full_name                   text not null,
  school_label                text not null,
  avatar_url                  text,
  monthly_allowance           bigint not null check (monthly_allowance >= 0),
  allowance_day               smallint not null default 1 check (allowance_day between 1 and 28),
  meal_price                  bigint not null default 35000 check (meal_price > 0),
  bnpl_due_day                smallint not null default 10 check (bnpl_due_day between 1 and 28),
  credit_limit                bigint not null check (credit_limit >= 0),
  base_credit_limit           bigint not null check (base_credit_limit >= 0),
  outstanding_balance         bigint not null default 0 check (outstanding_balance >= 0),
  account_state               text not null default 'HEALTHY'
    check (account_state in ('HEALTHY','AIRLOCK_WARNING','ROLLOVER_RISK','SOFT_LOCKED','DEBT_EXIT_MODE')),
  sale_budget_cap             bigint not null default 0 check (sale_budget_cap >= 0),
  sale_spent                  bigint not null default 0 check (sale_spent >= 0),
  airlock_armed_at            timestamptz,
  locked_categories           text[] not null default '{}',
  cooldown_until              timestamptz,
  chronic_score               smallint not null default 0 check (chronic_score between 0 and 100),
  consecutive_rollover_months smallint not null default 0,
  updated_at                  timestamptz not null default now(),
  unique (session_id, seed_key)
);
create unique index one_primary_student_per_session
  on public.student_profiles(session_id) where is_primary;

create table public.transactions (
  id              uuid primary key default gen_random_uuid(),
  session_id      uuid not null references public.demo_sessions(id) on delete cascade,
  student_id      uuid not null references public.student_profiles(id) on delete cascade,
  occurred_at     timestamptz not null,
  merchant        text not null,
  category        text not null check (category in ('RENT','UTILITIES','FOOD_ESSENTIAL','TRANSPORT','EDUCATION',
                    'SHOPPING','ENTERTAINMENT','FOOD_DELIVERY','BNPL_REPAYMENT','OTHER')),
  amount          bigint not null check (amount > 0),
  payment_method  text not null check (payment_method in ('WALLET','BNPL')),
  is_sale         boolean not null default false,
  source          text not null default 'SEED' check (source in ('SEED','STOREFRONT','UPLOAD')),
  note            text
);
create index on public.transactions(session_id, student_id, occurred_at desc);

create table public.bnpl_bills (
  id              uuid primary key default gen_random_uuid(),
  session_id      uuid not null references public.demo_sessions(id) on delete cascade,
  student_id      uuid not null references public.student_profiles(id) on delete cascade,
  cycle_month     date not null,          -- ngày 1 của tháng sao kê
  due_date        date not null,
  amount_due      bigint not null check (amount_due >= 0),
  amount_paid     bigint not null default 0 check (amount_paid >= 0),
  paid_at         timestamptz,
  respend_72h     bigint not null default 0, -- chi Ví trả sau trong 72h sau paid_at
  status          text not null default 'OPEN'
    check (status in ('OPEN','PAID','OVERDUE','ROLLED_OVER','RESTRUCTURED')),
  unique (student_id, cycle_month)
);

create table public.risk_alerts (
  id              uuid primary key default gen_random_uuid(),
  session_id      uuid not null references public.demo_sessions(id) on delete cascade,
  student_id      uuid not null references public.student_profiles(id) on delete cascade,
  alert_type      text not null check (alert_type in ('CHRONIC_ROLLOVER','SALE_VELOCITY_SPIKE','SCAM_EXPOSURE')),
  severity        text not null check (severity in ('LOW','MEDIUM','HIGH','CRITICAL')),
  chronic_score   smallint not null,
  metrics         jsonb not null,        -- RiskMetrics
  status          text not null default 'OPEN' check (status in ('OPEN','DRAFTED','RESOLVED','DISMISSED')),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index on public.risk_alerts(session_id, status, chronic_score desc);

create table public.interventions (
  id               uuid primary key default gen_random_uuid(),
  session_id       uuid not null references public.demo_sessions(id) on delete cascade,
  alert_id         uuid not null references public.risk_alerts(id) on delete cascade,
  student_id       uuid not null references public.student_profiles(id) on delete cascade,
  idempotency_key  uuid not null,
  status           text not null default 'DRAFT' check (status in ('DRAFT','DEPLOYED','CANCELLED')),
  package          jsonb not null,       -- InterventionPackage (do engine tính)
  ai_narrative     text not null,
  student_message  text not null,
  ai_source        text not null check (ai_source in ('gemini','cache','fallback')),
  approved_by      text,
  deployed_at      timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (session_id, idempotency_key)
);
create unique index one_deployed_per_alert on public.interventions(alert_id) where status = 'DEPLOYED';

create table public.account_events (
  id          bigint generated always as identity primary key,
  session_id  uuid not null references public.demo_sessions(id) on delete cascade,
  student_id  uuid not null references public.student_profiles(id) on delete cascade,
  from_state  text not null,
  to_state    text not null,
  event       text not null,
  reason      text not null,
  created_at  timestamptz not null default now()
);

create table public.ai_cache (            -- toàn cục, không theo phiên
  cache_key      text primary key,
  endpoint       text not null,
  prompt_version text not null,
  response       jsonb not null,
  hit_count      int not null default 0,
  created_at     timestamptz not null default now()
);

-- Realtime
alter publication supabase_realtime add table
  public.student_profiles, public.transactions, public.risk_alerts, public.interventions;

-- ===== RLS cho demo không đăng nhập =====
-- anon đọc được (Realtime cần), không có policy ghi. ai_cache không có policy nào.
alter table public.demo_sessions    enable row level security;
alter table public.student_profiles enable row level security;
alter table public.transactions     enable row level security;
alter table public.bnpl_bills       enable row level security;
alter table public.risk_alerts      enable row level security;
alter table public.interventions    enable row level security;
alter table public.account_events   enable row level security;
alter table public.ai_cache         enable row level security;  -- không có policy nào: anon không đọc được

-- anon chỉ được SELECT (Realtime cần quyền này). Không có policy INSERT/UPDATE/DELETE cho anon.
create policy demo_read on public.demo_sessions    for select to anon using (true);
create policy demo_read on public.student_profiles for select to anon using (true);
create policy demo_read on public.transactions     for select to anon using (true);
create policy demo_read on public.bnpl_bills       for select to anon using (true);
create policy demo_read on public.risk_alerts      for select to anon using (true);
create policy demo_read on public.interventions    for select to anon using (true);
create policy demo_read on public.account_events   for select to anon using (true);
