-- Testers (owner: "open all jars for my user … only for me"): a player listed here gets every jar open on any device
-- they play on. A tester is matched by the email of the account they're signed in with, or by a nickname they own
-- (the nickname's secret key, see slime_names in slime_records.sql, so nobody else can use it by typing the name).
-- The list is filled by hand in the SQL editor and is never sent to players; the game only asks "am I a tester?".
-- Run after slime_records.sql.
create table if not exists public.slime_testers (
  email text,
  name text,
  added_at timestamptz not null default now(),
  check (email is not null or name is not null)
);
alter table public.slime_testers enable row level security;
revoke all on public.slime_testers from anon, authenticated;

/** Whether this player is a tester: their signed-in account's email, or a nickname their key owns, is on the list. */
create or replace function public.slime_is_tester(p_key text default null)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.slime_testers t
    where (t.email is not null and lower(t.email) = lower(coalesce(auth.jwt() ->> 'email', '')))
       or (t.name is not null and exists (
            select 1 from public.slime_names n
            where n.name_key = public._slime_name_key(t.name)
              and n.owner_hash = public._slime_owner(p_key)))
  );
$$;
revoke all on function public.slime_is_tester(text) from public;
grant execute on function public.slime_is_tester(text) to anon, authenticated;
