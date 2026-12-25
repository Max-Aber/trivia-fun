-- schema.sql
-- The database for accounts. The owner pastes this whole file into Supabase (SQL Editor) and runs
-- it; it is safe to run again. Every table is closed by default: a signed-in player can only reach
-- their own rows, and visitors who are not signed in can reach nothing.

-- One row per player: the nickname other people will see. No name, email or picture here.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null
    check (nickname ~ '^[A-Za-z0-9 _.-]{3,20}$' and nickname = btrim(nickname)),
  created_at timestamptz not null default now()
);
-- Nobody can take a nickname that only differs by capital letters.
create unique index if not exists profiles_nickname_key on public.profiles (lower(nickname));

-- The questions each player has already been shown.
create table if not exists public.seen_questions (
  user_id uuid not null references auth.users (id) on delete cascade,
  question_id text not null check (question_id ~ '^[A-Za-z0-9_-]{8,64}$'),
  seen_at timestamptz not null default now(),
  primary key (user_id, question_id)
);

alter table public.profiles enable row level security;
alter table public.seen_questions enable row level security;

-- Take away everything, then hand back only what the app needs.
revoke all on public.profiles, public.seen_questions from anon, authenticated;
grant select on public.profiles to authenticated;
grant insert (id, nickname), update (nickname) on public.profiles to authenticated;
grant select, delete on public.seen_questions to authenticated;

drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
drop policy if exists "create own profile" on public.profiles;
create policy "create own profile" on public.profiles
  for insert to authenticated with check (id = (select auth.uid()));
drop policy if exists "rename own profile" on public.profiles;
create policy "rename own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists "read own history" on public.seen_questions;
create policy "read own history" on public.seen_questions
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "forget own history" on public.seen_questions;
create policy "forget own history" on public.seen_questions
  for delete to authenticated using (user_id = (select auth.uid()));

-- Adds to the caller's history. Players cannot insert rows directly, so one account can never
-- hold more than 10000 (protects the free database from being filled up).
create or replace function public.remember_questions(question_ids text[])
returns void language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
begin
  if caller is null then
    raise exception 'Not signed in';
  end if;
  if coalesce(cardinality(question_ids), 0) > 10000 then
    raise exception 'Too many questions at once';
  end if;
  insert into public.seen_questions (user_id, question_id)
    select caller, id from unnest(question_ids) as id
    on conflict do nothing;
  delete from public.seen_questions
    where user_id = caller and question_id in (
      select question_id from public.seen_questions
      where user_id = caller order by seen_at desc, question_id offset 10000
    );
end;
$$;

-- The caller's history as one list (avoids the 1000-row limit on ordinary reads).
create or replace function public.my_seen_questions()
returns text[] language sql stable security invoker set search_path = '' as $$
  select coalesce(array_agg(question_id order by seen_at), '{}')
  from public.seen_questions where user_id = (select auth.uid());
$$;

-- Erases the caller's account; their profile and history go with it.
create or replace function public.delete_account()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.remember_questions(text[]) from public, anon;
revoke all on function public.my_seen_questions() from public, anon;
revoke all on function public.delete_account() from public, anon;
grant execute on function public.remember_questions(text[]) to authenticated;
grant execute on function public.my_seen_questions() to authenticated;
grant execute on function public.delete_account() to authenticated;
