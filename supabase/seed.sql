-- UniCalm — seed.sql: CHỈ để thử tay trên Supabase Studio.
-- Seed thật của app nằm ở src/lib/seedData.ts và được nạp qua /api/demo/reset → reset_demo_session().
-- File này tạo phiên cố định 00000000-0000-0000-0000-000000000001 với Linh + 1 bill + 1 alert để thử RLS, Realtime và approve_intervention.

select public.reset_demo_session(
  '00000000-0000-0000-0000-000000000001'::uuid,
  jsonb_build_object(
    'profiles', jsonb_build_array(jsonb_build_object(
      'id', '00000000-0000-4000-8000-100000000001', 'session_id', '00000000-0000-0000-0000-000000000001',
      'seed_key', 'linh', 'is_primary', true, 'full_name', 'Nguyễn Thị Linh',
      'school_label', 'Sinh viên năm 2 · ở trọ TP.HCM', 'monthly_allowance', 3500000, 'allowance_day', 1,
      'meal_price', 35000, 'bnpl_due_day', 10, 'credit_limit', 1500000, 'base_credit_limit', 1500000,
      'outstanding_balance', 580000, 'account_state', 'HEALTHY', 'sale_budget_cap', 350000, 'sale_spent', 0,
      'airlock_armed_at', '2026-12-10T00:00:00+07:00', 'locked_categories', '[]'::jsonb,
      'chronic_score', 45, 'consecutive_rollover_months', 0, 'updated_at', now())),
    'transactions', '[]'::jsonb,
    'bills', jsonb_build_array(jsonb_build_object(
      'id', '00000000-0000-4000-8000-300000000001', 'session_id', '00000000-0000-0000-0000-000000000001',
      'student_id', '00000000-0000-4000-8000-100000000001', 'cycle_month', '2026-11-01', 'due_date', '2026-12-10',
      'amount_due', 580000, 'amount_paid', 0, 'respend_72h', 0, 'status', 'OPEN')),
    'alerts', jsonb_build_array(jsonb_build_object(
      'id', '00000000-0000-4000-8000-400000000003', 'session_id', '00000000-0000-0000-0000-000000000001',
      'student_id', '00000000-0000-4000-8000-100000000001', 'alert_type', 'CHRONIC_ROLLOVER', 'severity', 'MEDIUM',
      'chronic_score', 45, 'status', 'OPEN', 'created_at', now(), 'updated_at', now(),
      'metrics', jsonb_build_object('respend72hRatio', 0.04, 'consecutiveRolloverMonths', 0, 'dti', 0.3,
        'utilization', 0.39, 'velocityPerHour', 0, 'velocityBaseline', 1, 'chronicScore', 45,
        'chronicFlag', false, 'projectedDeficitT1', 0)))
  )
);

-- Thử idempotent (D2-09): tạo 1 nháp rồi gọi approve 2 lần, lần 2 phải trả already_deployed = true.
-- insert into interventions(id, session_id, alert_id, student_id, idempotency_key, package, ai_narrative, student_message, ai_source)
-- values ('00000000-0000-4000-8000-500000000001', '00000000-0000-0000-0000-000000000001',
--         '00000000-0000-4000-8000-400000000003', '00000000-0000-4000-8000-100000000001',
--         '00000000-0000-4000-8000-b00000000001', '{}'::jsonb, 'thử', 'thử', 'fallback');
-- select approve_intervention('00000000-0000-0000-0000-000000000001', '00000000-0000-4000-8000-500000000001',
--         '00000000-0000-4000-8000-b00000000001', 'Analyst', 'SOFT_LOCKED', '{"locked_categories":["SHOPPING"]}', 'thử');
