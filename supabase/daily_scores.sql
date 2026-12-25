-- daily_scores.sql
-- Results, streaks, the public leaderboard, your stats, claiming guest results and nickname
-- rules. Scores are never stored: they are worked out from daily_answers. Run after daily_play.sql.

-- The owner can hide a player from the leaderboard by ticking this in the Table Editor.
alter table public.profiles add column if not exists is_hidden boolean not null default false;

-- One row per answer with whether it was right.
create or replace view public.answer_marks with (security_invoker = true) as
  select a.attempt_id, a.position, q.category, q.difficulty, q.text as question,
    right_choice.text as correct_choice,
    coalesce(a.choice_number = right_choice.choice_number, false) as is_correct,
    a.answered_at, extract(epoch from a.answered_at - a.shown_at) * 1000 as time_ms
  from public.daily_answers a
  join public.daily_attempts t on t.id = a.attempt_id
  join public.daily_set_questions s on s.quiz_date = t.quiz_date and s.position = a.position
  join public.questions q on q.id = s.question_id
  join public.question_choices right_choice
    on right_choice.question_id = q.id and right_choice.is_correct;

-- One row per finished attempt with its score and total time.
create or replace view public.attempt_scores with (security_invoker = true) as
  select t.id, t.quiz_date, t.user_id, t.guest_code_hash, t.started_as_guest,
    count(*) filter (where m.is_correct)::int as score,
    round(sum(m.time_ms))::int as total_ms
  from public.daily_attempts t
  join public.answer_marks m on m.attempt_id = t.id and m.answered_at is not null
  group by t.id
  having count(*) = 10;

revoke all on public.answer_marks, public.attempt_scores from anon, authenticated;

-- Days in a row finished by one player, ending on the given date or the day before.
create or replace function public.streak_of(player uuid, guest_hash text, d date)
returns int language sql stable security definer set search_path = '' as $$
  with days as (
    select quiz_date, quiz_date + (row_number() over (order by quiz_date desc))::int as run
    from public.attempt_scores
    where quiz_date <= d and (user_id = player or guest_code_hash = guest_hash)
  )
  select count(*)::int from days
  where run = (select run from days where quiz_date >= d - 1 order by quiz_date desc limit 1);
$$;

-- The caller's finished quiz, or null if they have not finished that day.
create or replace function public.daily_result(d date, guest_code text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'score', s.score, 'totalTimeMs', s.total_ms,
    'streak', public.streak_of(s.user_id, s.guest_code_hash, d),
    'review', (select jsonb_agg(jsonb_build_object(
        'question', m.question, 'answer', m.correct_choice, 'isCorrect', m.is_correct)
        order by m.position)
      from public.answer_marks m where m.attempt_id = s.id))
  from public.attempt_scores s where s.id = public.my_attempt_id(d, guest_code);
$$;

-- Top 20 of the day plus the caller's own row. Nickname and numbers only: no email, no ID.
-- Only games started while signed in count.
create or replace function public.daily_leaderboard(d date)
returns jsonb language sql stable security definer set search_path = '' as $$
  with ranked as (
    select rank() over (order by s.score desc, s.total_ms) as place, p.nickname, s.score,
      s.total_ms, s.user_id, coalesce(s.user_id = auth.uid(), false) as is_you
    from public.attempt_scores s
    join public.profiles p on p.id = s.user_id and not p.is_hidden
    where s.quiz_date = d and not s.started_as_guest
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'place', place, 'nickname', nickname, 'score', score, 'totalTimeMs', total_ms,
      'streak', public.streak_of(user_id, null, d), 'isYou', is_you)
    order by place, nickname), '[]')
  from (select * from ranked order by place, nickname limit 20) as top
  full join (select * from ranked where is_you) as mine
    using (place, nickname, score, total_ms, user_id, is_you);
$$;

-- Your own numbers across every day you finished.
create or replace function public.my_daily_stats(today date)
returns jsonb language sql stable security definer set search_path = '' as $$
  with mine as (select * from public.attempt_scores where user_id = auth.uid()),
  marks as (
    select m.* from public.answer_marks m join mine on mine.id = m.attempt_id
  )
  select jsonb_build_object(
    'played', (select count(*) from mine),
    'streak', public.streak_of(auth.uid(), null, today),
    'bestScore', (select max(score) from mine),
    'bestTimeMs', (select total_ms from mine order by score desc, total_ms limit 1),
    'byCategory', (select coalesce(jsonb_agg(to_jsonb(c) order by c.name), '[]') from (
      select category as name, count(*) filter (where is_correct) as correct, count(*) as total
      from marks group by category) c),
    'byDifficulty', (select coalesce(jsonb_agg(to_jsonb(f) order by f.name), '[]') from (
      select difficulty as name, count(*) filter (where is_correct) as correct, count(*) as total
      from marks group by difficulty) f),
    'history', (select coalesce(jsonb_agg(jsonb_build_object(
        'date', quiz_date, 'score', score, 'totalTimeMs', total_ms) order by quiz_date desc), '[]')
      from (select * from mine order by quiz_date desc limit 30) recent)
  );
$$;

-- After signing in: moves this browser's guest results to the account. They keep
-- started_as_guest, so they never appear on the leaderboard.
create or replace function public.daily_claim(guest_code text)
returns void language sql security definer set search_path = '' as $$
  update public.daily_attempts guest set user_id = auth.uid(), guest_code_hash = null
  where auth.uid() is not null
    and guest.guest_code_hash = encode(sha256(convert_to(guest_code, 'utf8')), 'hex')
    and not exists (select 1 from public.daily_attempts own
      where own.user_id = auth.uid() and own.quiz_date = guest.quiz_date);
$$;

-- Refuses rude nicknames. Not exhaustive: hide or rename anyone who slips through.
create or replace function public.check_nickname_words()
returns trigger language plpgsql set search_path = '' as $$
begin
  if regexp_replace(lower(new.nickname), '[^a-z]', '', 'g')
     ~ '(fuck|shit|cunt|bitch|whore|slut|nigg|fagg|retard|rapist|asshole|nazi|hitler|porn)' then
    raise exception 'RUDE_NICKNAME' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
drop trigger if exists profiles_nickname_words on public.profiles;
create trigger profiles_nickname_words before insert or update of nickname on public.profiles
  for each row execute function public.check_nickname_words();

revoke all on function public.streak_of(uuid, text, date) from public, anon, authenticated;
revoke all on function public.daily_result(date, text), public.daily_leaderboard(date),
  public.my_daily_stats(date), public.daily_claim(text) from public, anon, authenticated;
grant execute on function public.daily_result(date, text), public.daily_leaderboard(date)
  to anon, authenticated;
grant execute on function public.my_daily_stats(date), public.daily_claim(text) to authenticated;
