-- UniCalm — 0002_functions.sql (Blueprint A3). Chủ file: Tuấn.
-- Hàm nghiệp vụ chạy trong 1 transaction; chỉ gọi từ server bằng service role.

-- Reset/seed một phiên trong 1 transaction. p_seed sinh từ src/lib/seedData.ts (nguồn sự thật duy nhất).
create or replace function public.reset_demo_session(p_session uuid, p_seed jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
begin
  insert into demo_sessions(id) values (p_session)
    on conflict (id) do update set seeded_at = now(), last_seen_at = now(),
      demo_clock = '2026-12-11 23:58:00+07';
  delete from risk_alerts      where session_id = p_session; -- interventions cascade theo alert
  delete from student_profiles where session_id = p_session; -- transactions, bills, events cascade
  insert into student_profiles select * from jsonb_populate_recordset(null::student_profiles, p_seed->'profiles');
  insert into transactions     select * from jsonb_populate_recordset(null::transactions,     p_seed->'transactions');
  insert into bnpl_bills       select * from jsonb_populate_recordset(null::bnpl_bills,       p_seed->'bills');
  insert into risk_alerts      select * from jsonb_populate_recordset(null::risk_alerts,      p_seed->'alerts');
  return p_session;
end $$;

-- Duyệt gói: idempotent, áp gói vào hồ sơ và ghi sự kiện trong 1 transaction.
create or replace function public.approve_intervention(
  p_session uuid, p_intervention uuid, p_key uuid, p_analyst text,
  p_next_state text, p_profile_patch jsonb, p_reason text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v interventions; v_prev text;
begin
  select * into v from interventions
   where id = p_intervention and session_id = p_session and idempotency_key = p_key for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if v.status = 'DEPLOYED' then
    return jsonb_build_object('already_deployed', true, 'intervention', to_jsonb(v));
  end if;
  update interventions set status = 'DEPLOYED', approved_by = p_analyst,
         deployed_at = now(), updated_at = now() where id = v.id returning * into v;
  select account_state into v_prev from student_profiles where id = v.student_id;
  update student_profiles set
    account_state     = p_next_state,
    sale_budget_cap   = coalesce((p_profile_patch->>'sale_budget_cap')::bigint, sale_budget_cap),
    credit_limit      = coalesce((p_profile_patch->>'credit_limit')::bigint, credit_limit),
    -- array() của tập rỗng là '{}' chứ không phải null → phải kiểm tra khóa, không dùng coalesce
    locked_categories = case when p_profile_patch ? 'locked_categories'
                          then array(select jsonb_array_elements_text(p_profile_patch->'locked_categories'))
                          else locked_categories end,
    cooldown_until    = coalesce((p_profile_patch->>'cooldown_until')::timestamptz, cooldown_until),
    updated_at        = now()
   where id = v.student_id;
  update risk_alerts set status = 'RESOLVED', updated_at = now() where id = v.alert_id;
  insert into account_events(session_id, student_id, from_state, to_state, event, reason)
    values (p_session, v.student_id, v_prev, p_next_state, 'INTERVENTION_DEPLOYED', p_reason);
  return jsonb_build_object('already_deployed', false, 'intervention', to_jsonb(v));
end $$;

revoke all on function public.reset_demo_session(uuid, jsonb) from anon, authenticated;
revoke all on function public.approve_intervention(uuid, uuid, uuid, text, text, jsonb, text) from anon, authenticated;

-- Chốt thanh toán: ghi giao dịch (nếu có), cập nhật hồ sơ, tạo alert (nếu có), ghi sự kiện — 1 transaction.
-- p_next_state, p_sale_spent_delta, p_alert do API route tính bằng stateMachine.transition() + dominoEngine.
-- p_tx / p_alert: jsonb snake_case (mappers.ts), null nếu không có (vd decision = CANCEL).
create or replace function public.commit_checkout(
  p_session uuid, p_student uuid, p_tx jsonb, p_sale_spent_delta bigint,
  p_next_state text, p_profile_patch jsonb, p_alert jsonb, p_event text, p_reason text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_prev text; v_tx transactions; v_alert risk_alerts; v_profile student_profiles;
begin
  select account_state into v_prev from student_profiles
   where id = p_student and session_id = p_session for update;
  if not found then raise exception 'NOT_FOUND'; end if;

  if p_tx is not null then
    insert into transactions
      select * from jsonb_populate_record(null::transactions,
        jsonb_build_object('id', gen_random_uuid(), 'is_sale', false, 'source', 'STOREFRONT')  -- mặc định, p_tx ghi đè được
        || p_tx || jsonb_build_object('session_id', p_session, 'student_id', p_student))
      returning * into v_tx;
  end if;

  update student_profiles set
    account_state       = p_next_state,
    sale_spent          = sale_spent + coalesce(p_sale_spent_delta, 0),
    outstanding_balance = coalesce((p_profile_patch->>'outstanding_balance')::bigint, outstanding_balance),
    chronic_score       = coalesce((p_profile_patch->>'chronic_score')::smallint, chronic_score),
    updated_at          = now()
   where id = p_student
   returning * into v_profile;

  if p_alert is not null then
    insert into risk_alerts
      select * from jsonb_populate_record(null::risk_alerts,
        jsonb_build_object('id', gen_random_uuid(), 'status', 'OPEN', 'created_at', now(), 'updated_at', now())
        || p_alert || jsonb_build_object('session_id', p_session, 'student_id', p_student))
      returning * into v_alert;
  end if;

  if v_prev is distinct from p_next_state then
    insert into account_events(session_id, student_id, from_state, to_state, event, reason)
      values (p_session, p_student, v_prev, p_next_state, p_event, p_reason);
  end if;

  return jsonb_build_object(
    'transaction', case when v_tx.id is null then null else to_jsonb(v_tx) end,
    'profile',     to_jsonb(v_profile),
    'alert',       case when v_alert.id is null then null else to_jsonb(v_alert) end);
end $$;

revoke all on function public.commit_checkout(uuid, uuid, jsonb, bigint, text, jsonb, jsonb, text, text) from anon, authenticated;
