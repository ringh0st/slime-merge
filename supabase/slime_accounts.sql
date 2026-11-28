-- Slime Merge saves for Rinimini Games accounts: the same Google or Apple sign-in as Lumipals (one Supabase project,
-- one account for all the games). Each player's Slime Merge progress is one row, readable and writable only by that
-- player. Run in Supabase -> SQL Editor (any order). Safe to run more than once.
--
-- The progress is looks and goals only (no money, nothing that can be bought), so the game keeps it on the phone and
-- saves a copy here; signing in on another phone combines the two (src/account.js, combineSaves).

create table if not exists public.slime_saves (
  user_id uuid primary key references auth.users (id) on delete cascade,
  save jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint slime_saves_size check (octet_length(save::text) < 200000)
);

alter table public.slime_saves enable row level security;

drop policy if exists "Read own slime save" on public.slime_saves;
create policy "Read own slime save" on public.slime_saves for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Add own slime save" on public.slime_saves;
create policy "Add own slime save" on public.slime_saves for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Change own slime save" on public.slime_saves;
create policy "Change own slime save" on public.slime_saves for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant select, insert, update on public.slime_saves to authenticated;
