-- daily_tables.sql
-- The Daily Challenge tables and how a day's quiz is saved. Run after schema.sql, then run
-- daily_play.sql and daily_scores.sql. Browsers cannot read or write any of these tables.

create table if not exists public.questions (
  id text primary key check (id ~ '^[A-Za-z0-9_-]{8,64}$'),
  text text not null check (length(text) between 1 and 500),
  category text not null check (length(category) between 1 and 40),
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  explanation text not null default '' check (length(explanation) <= 500)
);
create table if not exists public.question_choices (
  question_id text not null references public.questions (id) on delete cascade,
  choice_number int not null check (choice_number between 1 and 4),
  text text not null check (length(text) between 1 and 200),
  is_correct boolean not null,
  primary key (question_id, choice_number)
);
create unique index if not exists one_correct_choice
  on public.question_choices (question_id) where is_correct;
create table if not exists public.daily_sets (
  quiz_date date primary key,
  created_at timestamptz not null default now()
);
create table if not exists public.daily_set_questions (
  quiz_date date not null references public.daily_sets (quiz_date) on delete cascade,
  position int not null check (position between 1 and 10),
  -- Unique: a question is never used on two days.
  question_id text not null unique references public.questions (id),
  primary key (quiz_date, position)
);
create table if not exists public.daily_attempts (
  id bigint generated always as identity primary key,
  quiz_date date not null references public.daily_sets (quiz_date),
  user_id uuid references auth.users (id) on delete cascade,
  -- A fingerprint of the random code in a guest's browser (never the code itself).
  guest_code_hash text,
  started_as_guest boolean not null,
  created_at timestamptz not null default now(),
  check ((user_id is null) <> (guest_code_hash is null)),
  unique (user_id, quiz_date),
  unique (guest_code_hash, quiz_date)
);
create table if not exists public.daily_answers (
  attempt_id bigint not null references public.daily_attempts (id) on delete cascade,
  position int not null check (position between 1 and 10),
  shown_at timestamptz not null default now(),
  answered_at timestamptz,
  -- Empty when time ran out.
  choice_number int check (choice_number between 1 and 4),
  primary key (attempt_id, position)
);

alter table public.questions enable row level security;
alter table public.question_choices enable row level security;
alter table public.daily_sets enable row level security;
alter table public.daily_set_questions enable row level security;
alter table public.daily_attempts enable row level security;
alter table public.daily_answers enable row level security;
revoke all on public.questions, public.question_choices, public.daily_sets,
  public.daily_set_questions, public.daily_attempts, public.daily_answers
  from anon, authenticated;

-- True if the date is "today" somewhere on Earth, so changing a clock cannot unlock next week.
create or replace function public.is_playable_date(d date)
returns boolean language sql stable set search_path = '' as $$
  select d between ((now() at time zone 'utc') - interval '12 hours')::date
               and ((now() at time zone 'utc') + interval '14 hours')::date;
$$;

create or replace function public.daily_set_exists(d date)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.daily_sets where quiz_date = d);
$$;

-- Saves a day's quiz from candidate questions: 4 easy, 4 medium, 2 hard that were never used.
-- Only the create-daily function (secret key) may call it. The first save for a date wins.
create or replace function public.save_daily_set(d date, candidates jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  chosen jsonb;
  item jsonb;
  place int := 0;
begin
  if not public.is_playable_date(d) then
    raise exception 'BAD_DATE';
  end if;
  insert into public.daily_sets (quiz_date) values (d) on conflict do nothing;
  if not found then
    return;
  end if;
  select jsonb_agg(picked.candidate order by random()) into chosen from (
    select candidate, row_number() over (partition by candidate ->> 'difficulty') as n
    from (
      select distinct on (c ->> 'id') c as candidate
      from jsonb_array_elements(candidates) as c
      where not exists (
        select 1 from public.daily_set_questions used where used.question_id = c ->> 'id')
    ) as unused
  ) as picked
  where n <= case candidate ->> 'difficulty' when 'hard' then 2 else 4 end;
  if coalesce(jsonb_array_length(chosen), 0) <> 10 then
    raise exception 'NOT_ENOUGH_QUESTIONS';
  end if;
  for item in select * from jsonb_array_elements(chosen) loop
    place := place + 1;
    insert into public.questions (id, text, category, difficulty, explanation)
      values (item ->> 'id', item ->> 'text', item ->> 'category', item ->> 'difficulty',
              coalesce(item ->> 'explanation', ''))
      on conflict (id) do nothing;
    insert into public.question_choices (question_id, choice_number, text, is_correct)
      select item ->> 'id', row_number() over (order by random()), choice, is_correct
      from (
        select item ->> 'correct' as choice, true as is_correct
        union all
        select jsonb_array_elements_text(item -> 'wrong'), false
      ) as choices
      on conflict do nothing;
    insert into public.daily_set_questions values (d, place, item ->> 'id');
  end loop;
end;
$$;

revoke all on function public.is_playable_date(date), public.daily_set_exists(date),
  public.save_daily_set(date, jsonb) from public, anon, authenticated;
grant execute on function public.daily_set_exists(date), public.save_daily_set(date, jsonb)
  to service_role;
