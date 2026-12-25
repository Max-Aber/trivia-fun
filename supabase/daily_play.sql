-- daily_play.sql
-- Playing the Daily Challenge. The server hands out one question at a time without its answer or
-- its ID, times it, and checks the answer. Run after daily_tables.sql.

-- The caller's attempt for a date: by account when signed in, otherwise by guest code.
create or replace function public.my_attempt_id(d date, guest_code text)
returns bigint language sql stable security definer set search_path = '' as $$
  select id from public.daily_attempts
  where quiz_date = d and case
    when auth.uid() is not null then user_id = auth.uid()
    else guest_code_hash = encode(sha256(convert_to(guest_code, 'utf8')), 'hex')
  end;
$$;

-- "none", "playing" or "finished".
create or replace function public.daily_status(d date, guest_code text)
returns text language sql stable security definer set search_path = '' as $$
  select case
    when public.my_attempt_id(d, guest_code) is null then 'none'
    when (select count(answered_at) from public.daily_answers
          where attempt_id = public.my_attempt_id(d, guest_code)) = 10 then 'finished'
    else 'playing'
  end;
$$;

-- Starts today's attempt (once). Fails with NO_SET until the day's quiz has been saved.
create or replace function public.daily_start(d date, guest_code text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_playable_date(d) then
    raise exception 'BAD_DATE';
  end if;
  if not public.daily_set_exists(d) then
    raise exception 'NO_SET';
  end if;
  -- Forget guests who never signed up and have not played for 7 days.
  delete from public.daily_attempts old where old.guest_code_hash is not null and not exists (
    select 1 from public.daily_attempts recent
    where recent.guest_code_hash = old.guest_code_hash
      and recent.created_at > now() - interval '7 days');
  if public.my_attempt_id(d, guest_code) is not null then
    return;
  end if;
  if auth.uid() is null then
    if guest_code is null or length(guest_code) not between 20 and 64 then
      raise exception 'BAD_GUEST';
    end if;
    -- A ceiling so a script cannot fill the free database.
    if (select count(*) from public.daily_attempts
        where quiz_date = d and started_as_guest) >= 5000 then
      raise exception 'BUSY';
    end if;
  end if;
  insert into public.daily_attempts (quiz_date, user_id, guest_code_hash, started_as_guest)
    values (d, auth.uid(),
      case when auth.uid() is null
        then encode(sha256(convert_to(guest_code, 'utf8')), 'hex') end,
      auth.uid() is null)
    on conflict do nothing;
end;
$$;

-- The next question to answer, or null when all 10 are done. Its timer starts the first time.
create or replace function public.daily_question(d date, guest_code text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  attempt bigint := public.my_attempt_id(d, guest_code);
  place int;
begin
  if attempt is null then
    raise exception 'NO_ATTEMPT';
  end if;
  select count(answered_at) + 1 into place
    from public.daily_answers where attempt_id = attempt;
  if place > 10 then
    return null;
  end if;
  insert into public.daily_answers (attempt_id, position) values (attempt, place)
    on conflict do nothing;
  return (
    select jsonb_build_object(
      'position', place, 'question', q.text, 'category', q.category,
      'difficulty', q.difficulty,
      'choices', (select jsonb_agg(c.text order by c.choice_number)
                  from public.question_choices c where c.question_id = q.id),
      'secondsLeft', greatest(0, ceil(20 - extract(epoch from now() - a.shown_at))))
    from public.daily_set_questions s
    join public.questions q on q.id = s.question_id
    join public.daily_answers a on a.attempt_id = attempt and a.position = place
    where s.quiz_date = d and s.position = place);
end;
$$;

-- Records the answer to the question on screen (null = time ran out) and says what was right.
create or replace function public.daily_answer(d date, guest_code text, choice int)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  attempt bigint := public.my_attempt_id(d, guest_code);
  current_answer public.daily_answers;
  is_late boolean;
begin
  select * into current_answer from public.daily_answers
    where attempt_id = attempt and answered_at is null for update;
  if not found then
    raise exception 'NO_QUESTION';
  end if;
  -- 20 seconds, plus 3 for a slow connection.
  is_late := now() > current_answer.shown_at + interval '23 seconds';
  update public.daily_answers
    set answered_at = least(now(), shown_at + interval '20 seconds'),
        choice_number = case when is_late then null else choice end
    where attempt_id = attempt and position = current_answer.position;
  return (
    select jsonb_build_object(
      'correctChoice', c.text, 'explanation', q.explanation,
      'isCorrect', not is_late and coalesce(choice = c.choice_number, false),
      'isTimeUp', is_late or choice is null)
    from public.daily_set_questions s
    join public.questions q on q.id = s.question_id
    join public.question_choices c on c.question_id = q.id and c.is_correct
    where s.quiz_date = d and s.position = current_answer.position);
end;
$$;

revoke all on function public.my_attempt_id(date, text) from public, anon, authenticated;
revoke all on function public.daily_status(date, text), public.daily_start(date, text),
  public.daily_question(date, text), public.daily_answer(date, text, int) from public;
grant execute on function public.daily_status(date, text), public.daily_start(date, text),
  public.daily_question(date, text), public.daily_answer(date, text, int)
  to anon, authenticated;
