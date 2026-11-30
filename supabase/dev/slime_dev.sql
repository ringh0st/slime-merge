-- The staging copy's own area in the Supabase project (made by scripts/make-dev-sql.mjs from the files in
-- supabase/; don't edit by hand). Creates the schema `slime_dev` with the same tables and functions as the real
-- game, so slime.lumipals.app/staging/ never touches real scores, names or counts. Safe to run again.
-- After running it once: Project Settings -> Data API -> Exposed schemas: add `slime_dev`, Save.
create schema if not exists slime_dev;
grant usage on schema slime_dev to anon, authenticated;

-- ============================== slime_records.sql ==============================

-- Slime Merge records: anyone can save a score under a name and see the best of this week, this month and all time,
-- in the whole world or inside a private club (a code friends share), plus one board per daily jar.
-- No accounts. Run in Supabase → SQL Editor (the Lumipals project). Safe to run more than once; run it again after
-- every change to this file.

create table if not exists slime_dev.slime_scores (
  id bigint generated always as identity primary key,
  name text not null,
  score integer not null,
  created_at timestamptz not null default now()
);
-- The club the score was saved in, the daily jar it was played in, and how the player's slime looks on the board.
alter table slime_dev.slime_scores add column if not exists club text;
alter table slime_dev.slime_scores add column if not exists daily date;
alter table slime_dev.slime_scores add column if not exists top smallint;
alter table slime_dev.slime_scores add column if not exists hat text;
-- The jar the score was made in (its id in src/game/jars.js), shown beside the name on the boards.
alter table slime_dev.slime_scores add column if not exists jar text;
-- Who made the score (the owner's hash, slime_names): a rename moves only the player's own scores. Empty for scores
-- saved before names had owners.
alter table slime_dev.slime_scores add column if not exists owner_hash text;
create index if not exists slime_scores_created_at on slime_dev.slime_scores (created_at);
create index if not exists slime_scores_score on slime_dev.slime_scores (score desc);
create index if not exists slime_scores_club on slime_dev.slime_scores (club) where club is not null;
create index if not exists slime_scores_daily on slime_dev.slime_scores (daily) where daily is not null;

-- Nobody reads or writes the table directly: only through the functions below.
alter table slime_dev.slime_scores enable row level security;
revoke all on slime_dev.slime_scores from anon, authenticated;

-- Names the owner hid from every board (a rude name the word list missed).
-- To hide a name, run:    insert into slime_dev.slime_hidden_names (name) values ('the name');
-- To show it again:       delete from slime_dev.slime_hidden_names where name = 'the name';
create table if not exists slime_dev.slime_hidden_names (
  name text primary key,
  created_at timestamptz not null default now()
);
alter table slime_dev.slime_hidden_names enable row level security;
revoke all on slime_dev.slime_hidden_names from anon, authenticated;
-- An earlier report button (removed, then brought back as slime_report_name(text, text) below): its leftovers.
drop function if exists slime_dev.slime_report_name(text);
drop table if exists slime_dev.slime_reports;

-- Whether the owner hid this name.
create or replace function slime_dev._slime_hidden(p_name text)
returns boolean
language sql
stable
security definer
set search_path = slime_dev, public
as $$
  select exists (select 1 from slime_dev.slime_hidden_names h where lower(h.name) = lower(p_name));
$$;

-- Reporting a name (App Store rule for things players make: a filter, a way to report, a way to act). Any player can
-- report a name once; three different players' reports hide it from every board at once, until the owner looks at it
-- on the admin page (?stats) and hides it for good or shows it again.
create table if not exists slime_dev.slime_name_reports (
  name_key text primary key,
  name text not null,
  reports integer not null default 0,
  reviewed boolean not null default false,
  last_at timestamptz not null default now()
);
create table if not exists slime_dev.slime_name_reporters (
  name_key text not null,
  reporter_hash text not null,
  created_at timestamptz not null default now(),
  primary key (name_key, reporter_hash)
);
alter table slime_dev.slime_name_reports enable row level security;
alter table slime_dev.slime_name_reporters enable row level security;
revoke all on slime_dev.slime_name_reports from anon, authenticated;
revoke all on slime_dev.slime_name_reporters from anon, authenticated;

/** How many different players' reports hide a name until the owner looks at it. */
create or replace function slime_dev._slime_report_limit()
returns integer
language sql
immutable
as $$ select 3 $$;

create or replace function slime_dev.slime_report_name(p_name text, p_key text)
returns jsonb
language plpgsql
security definer
set search_path = slime_dev, public
as $$
declare
  v_reporter text := slime_dev._slime_owner(p_key);
  v_key text := slime_dev._slime_name_key(p_name);
  v_count integer;
begin
  if v_reporter is null or char_length(v_key) < 2 then
    raise exception using message = 'Update the game to report a name.';
  end if;
  -- A player can't report their own names, and reports at most 20 names a day.
  if exists (select 1 from slime_dev.slime_names where name_key = v_key and owner_hash = v_reporter) then
    return jsonb_build_object('ok', false);
  end if;
  if (select count(*) from slime_dev.slime_name_reporters where reporter_hash = v_reporter and created_at > now() - interval '1 day') >= 20 then
    return jsonb_build_object('ok', true);
  end if;
  insert into slime_dev.slime_name_reporters (name_key, reporter_hash) values (v_key, v_reporter) on conflict do nothing;
  if not found then
    return jsonb_build_object('ok', true);
  end if;
  insert into slime_dev.slime_name_reports (name_key, name, reports) values (v_key, btrim(p_name), 1)
  on conflict (name_key) do update set reports = slime_dev.slime_name_reports.reports + 1, last_at = now()
  returning reports into v_count;
  -- Enough reports, and the owner hasn't already said the name is fine: hidden until the owner looks at it.
  if v_count >= slime_dev._slime_report_limit()
     and not exists (select 1 from slime_dev.slime_name_reports where name_key = v_key and reviewed)
     and not slime_dev._slime_hidden(p_name) then
    insert into slime_dev.slime_hidden_names (name) values (btrim(p_name)) on conflict do nothing;
  end if;
  return jsonb_build_object('ok', true);
end;
$$;

/** The owner's list of reported names (newest first), or null with a wrong password. */
create or replace function slime_dev.slime_reports(p_password text)
returns jsonb
language plpgsql
security definer
set search_path = slime_dev, public
as $$
begin
  if not slime_dev._slime_admin(p_password) then
    return null;
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('name', r.name, 'reports', r.reports, 'reviewed', r.reviewed, 'hidden', slime_dev._slime_hidden(r.name)) order by r.reviewed, r.last_at desc)
    from slime_dev.slime_name_reports r
  ), '[]'::jsonb);
end;
$$;

/** The owner hides a name from every board (p_hide) or shows it again (and marks it looked at). */
create or replace function slime_dev.slime_moderate(p_password text, p_name text, p_hide boolean)
returns boolean
language plpgsql
security definer
set search_path = slime_dev, public
as $$
begin
  if not slime_dev._slime_admin(p_password) then
    return false;
  end if;
  if p_hide then
    insert into slime_dev.slime_hidden_names (name) values (btrim(p_name)) on conflict do nothing;
  else
    delete from slime_dev.slime_hidden_names where lower(name) = lower(btrim(p_name));
  end if;
  update slime_dev.slime_name_reports set reviewed = true where name_key = slime_dev._slime_name_key(p_name);
  return true;
end;
$$;

-- The Slime Arena's weekly board (src/arena.js): each finished match is reported by each player for themselves,
-- once (by the match's code and their key), under a name they own. 3 points for a win, 1 for a draw. A week runs
-- from Monday (UTC); the week after, the top three can claim a prize once (slime_arena_prize).
create table if not exists slime_dev.slime_arena_scores (
  week date not null,
  owner_hash text not null,
  name text not null,
  points integer not null default 0,
  wins integer not null default 0,
  games integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (week, owner_hash)
);
create table if not exists slime_dev.slime_arena_matches (
  match text not null,
  owner_hash text not null,
  created_at timestamptz not null default now(),
  primary key (match, owner_hash)
);
-- Each player reports their own result (owner: "faking an Arena win"); a match counts on the board only once both
-- players have reported and their results agree (a win and a loss, or two draws). Rows from before count as they were.
alter table slime_dev.slime_arena_matches add column if not exists outcome text;
alter table slime_dev.slime_arena_matches add column if not exists name text;
alter table slime_dev.slime_arena_matches add column if not exists counted boolean not null default true;
create table if not exists slime_dev.slime_arena_prizes (
  week date not null,
  owner_hash text not null,
  place integer not null,
  primary key (week, owner_hash)
);
alter table slime_dev.slime_arena_scores enable row level security;
alter table slime_dev.slime_arena_matches enable row level security;
alter table slime_dev.slime_arena_prizes enable row level security;
revoke all on slime_dev.slime_arena_scores from anon, authenticated;
revoke all on slime_dev.slime_arena_matches from anon, authenticated;
revoke all on slime_dev.slime_arena_prizes from anon, authenticated;

/** The Monday (UTC) of the week holding now, minus `p_back` weeks. */
create or replace function slime_dev._slime_arena_week(p_back integer default 0)
returns date
language sql
stable
as $$
  select (date_trunc('week', now() at time zone 'utc'))::date - 7 * p_back;
$$;

/**
 * A player's result of a match. It waits until the other player's report is in; then, if the two agree (a win
 * and a loss, or two draws), both count on this week's board. A match where they disagree counts for nobody, so a
 * made-up win earns nothing. { saved, counted }.
 */
create or replace function slime_dev.slime_arena_result(p_match text, p_name text, p_key text, p_outcome text)
returns jsonb
language plpgsql
security definer
set search_path = slime_dev, public
as $$
declare
  v_owner text := slime_dev._slime_owner(p_key);
  v_name text := regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g');
  v_other slime_dev.slime_arena_matches;
  v_agree boolean;
  v_row record;
begin
  if v_owner is null or p_outcome not in ('win', 'draw', 'lose') or char_length(coalesce(p_match, '')) not between 5 and 80 then
    return jsonb_build_object('saved', false);
  end if;
  -- Only under a name the player owns (and at most 40 matches a day).
  if not exists (select 1 from slime_dev.slime_names where name_key = slime_dev._slime_name_key(v_name) and owner_hash = v_owner)
     or (select count(*) from slime_dev.slime_arena_matches where owner_hash = v_owner and created_at > now() - interval '1 day') >= 40 then
    return jsonb_build_object('saved', false);
  end if;
  insert into slime_dev.slime_arena_matches (match, owner_hash, outcome, name, counted) values (p_match, v_owner, p_outcome, v_name, false) on conflict do nothing;
  if not found then
    return jsonb_build_object('saved', false);
  end if;
  -- The other player's report, if it's in (never the same player twice).
  select * into v_other from slime_dev.slime_arena_matches
  where match = p_match and owner_hash <> v_owner and not counted and outcome is not null
  limit 1;
  if v_other.match is null then
    return jsonb_build_object('saved', true, 'counted', false);
  end if;
  v_agree := (p_outcome = 'win' and v_other.outcome = 'lose') or (p_outcome = 'lose' and v_other.outcome = 'win') or (p_outcome = 'draw' and v_other.outcome = 'draw');
  update slime_dev.slime_arena_matches set counted = true where match = p_match;
  if not v_agree then
    return jsonb_build_object('saved', true, 'counted', false);
  end if;
  for v_row in select owner_hash, outcome, name from slime_dev.slime_arena_matches where match = p_match loop
    insert into slime_dev.slime_arena_scores (week, owner_hash, name, points, wins, games)
    values (slime_dev._slime_arena_week(), v_row.owner_hash, v_row.name, case v_row.outcome when 'win' then 3 when 'draw' then 1 else 0 end, case when v_row.outcome = 'win' then 1 else 0 end, 1)
    on conflict (week, owner_hash) do update set
      name = excluded.name,
      points = slime_dev.slime_arena_scores.points + excluded.points,
      wins = slime_dev.slime_arena_scores.wins + excluded.wins,
      games = slime_dev.slime_arena_scores.games + 1,
      updated_at = now();
  end loop;
  return jsonb_build_object('saved', true, 'counted', true);
end;
$$;

/** This week's arena board: the top 20 by points (then wins), without hidden names. */
create or replace function slime_dev.slime_arena_board()
returns table (place integer, name text, points integer, wins integer, games integer)
language sql
stable
security definer
set search_path = slime_dev, public
as $$
  select (row_number() over (order by s.points desc, s.wins desc, s.updated_at))::integer, s.name, s.points, s.wins, s.games
  from slime_dev.slime_arena_scores s
  where s.week = slime_dev._slime_arena_week() and not slime_dev._slime_hidden(s.name)
  order by s.points desc, s.wins desc, s.updated_at
  limit 20;
$$;

/** Last week's place for this player if it was in the top three and not claimed yet ({ place }), else null. */
create or replace function slime_dev.slime_arena_prize(p_key text)
returns jsonb
language plpgsql
security definer
set search_path = slime_dev, public
as $$
declare
  v_owner text := slime_dev._slime_owner(p_key);
  v_week date := slime_dev._slime_arena_week(1);
  v_place integer;
begin
  if v_owner is null then
    return null;
  end if;
  select ranked.place into v_place from (
    select s.owner_hash, (row_number() over (order by s.points desc, s.wins desc, s.updated_at))::integer as place
    from slime_dev.slime_arena_scores s
    where s.week = v_week and s.points > 0 and not slime_dev._slime_hidden(s.name)
  ) ranked where ranked.owner_hash = v_owner and ranked.place <= 3;
  if v_place is null then
    return null;
  end if;
  insert into slime_dev.slime_arena_prizes (week, owner_hash, place) values (v_week, v_owner, v_place) on conflict do nothing;
  if not found then
    return null;
  end if;
  return jsonb_build_object('place', v_place);
end;
$$;

-- Earlier versions of the functions (their arguments or results changed).
drop function if exists slime_dev.slime_save_score(text, integer);
drop function if exists slime_dev.slime_records(text);
drop function if exists slime_dev.slime_records(text, text);
drop function if exists slime_dev.slime_daily(date, text);
drop function if exists slime_dev.slime_save_score(text, integer, text, date, integer, text);

-- A club code looks like JELLY-4821. Must match CLUB_CODE in src/club.js.
create or replace function slime_dev._slime_club(p_club text)
returns text
language sql
immutable
as $$
  select case when upper(btrim(coalesce(p_club, ''))) ~ '^[A-Z]{3,8}-[0-9]{2,4}$' then upper(btrim(p_club)) end;
$$;

-- Nicknames belong to whoever claimed them first (owner: anyone could type "Rinny" and show as her on the boards).
-- An owner is a secret key kept on the device (and in the player's account, so every device of an account shares
-- it); only its SHA-256 is stored. A name is claimed when it's picked, or with the first score saved under it.
create extension if not exists pgcrypto with schema extensions;
create table if not exists slime_dev.slime_names (
  name_key text primary key,
  owner_hash text not null,
  claimed_at timestamptz not null default now()
);
create index if not exists slime_names_owner on slime_dev.slime_names (owner_hash);
alter table slime_dev.slime_names enable row level security;
revoke all on slime_dev.slime_names from anon, authenticated;

/** The stored form of an owner's key (null for a missing or too short one). */
create or replace function slime_dev._slime_owner(p_key text)
returns text
language sql
immutable
as $$
  select case when char_length(coalesce(p_key, '')) >= 20 then encode(extensions.digest(p_key, 'sha256'), 'hex') end;
$$;

/** The form names are compared in: lower case, single spaces. */
create or replace function slime_dev._slime_name_key(p_name text)
returns text
language sql
immutable
as $$
  select lower(regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g'));
$$;

/**
 * Claims a name for an owner: 'ok' (now or already theirs) or 'taken' (someone else's). An owner can hold up to 10
 * names; past that the oldest is let go, so nobody can keep many names.
 * A name nobody owns yet but that is already on the boards (scores from before names had owners) is someone's:
 * only `p_adopt` (the game claiming the name its own device has been playing under) takes it, never picking or
 * renaming to it (owner's bug: renaming to a name on the board took that player's place).
 */
drop function if exists slime_dev._slime_claim(text, text);
create or replace function slime_dev._slime_claim(p_name text, p_owner text, p_adopt boolean default false)
returns text
language plpgsql
security definer
set search_path = slime_dev, public
as $$
declare
  v_key text := slime_dev._slime_name_key(p_name);
  v_holder text;
begin
  select owner_hash into v_holder from slime_dev.slime_names where name_key = v_key;
  if v_holder is not null then
    return case when v_holder = p_owner then 'ok' else 'taken' end;
  end if;
  if not p_adopt and exists (select 1 from slime_dev.slime_scores where slime_dev._slime_name_key(name) = v_key) then
    return 'taken';
  end if;
  insert into slime_dev.slime_names (name_key, owner_hash) values (v_key, p_owner) on conflict (name_key) do nothing;
  if not found then
    return 'taken';
  end if;
  delete from slime_dev.slime_names where name_key in (
    select name_key from slime_dev.slime_names where owner_hash = p_owner order by claimed_at desc offset 10
  );
  return 'ok';
end;
$$;

/**
 * Picking a nickname: { ok: true } when it's this player's now, { ok: false } when someone else has it.
 * `p_adopt`: the game opening claims the name this device has been playing under (see _slime_claim).
 */
drop function if exists slime_dev.slime_claim_name(text, text);
create or replace function slime_dev.slime_claim_name(p_name text, p_key text, p_adopt boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = slime_dev, public
as $$
declare
  v_owner text := slime_dev._slime_owner(p_key);
begin
  if v_owner is null then
    raise exception using message = 'Update the game to pick a name.';
  end if;
  return jsonb_build_object('ok', slime_dev._slime_claim(p_name, v_owner, p_adopt) = 'ok');
end;
$$;

/**
 * Which of these names this player could take (for the name form: a mark while typing, and free suggestions when a
 * name is taken): the ones that pass the name rules and are theirs already, or nobody's and not on the boards.
 * At most 8 names a call. Nothing is claimed.
 */
create or replace function slime_dev.slime_names_free(p_names text[], p_key text)
returns text[]
language plpgsql
stable
security definer
set search_path = slime_dev, public
as $$
declare
  v_owner text := slime_dev._slime_owner(p_key);
  v_name text;
  v_key text;
  v_holder text;
  v_free text[] := '{}';
begin
  foreach v_name in array coalesce(p_names[1:8], '{}') loop
    v_name := regexp_replace(btrim(coalesce(v_name, '')), '\s+', ' ', 'g');
    begin
      perform slime_dev._slime_check_name(v_name);
    exception when others then
      continue;
    end;
    v_key := slime_dev._slime_name_key(v_name);
    select owner_hash into v_holder from slime_dev.slime_names where name_key = v_key;
    if (v_holder is not null and v_holder = v_owner)
       or (v_holder is null and not exists (select 1 from slime_dev.slime_scores where slime_dev._slime_name_key(name) = v_key)) then
      v_free := v_free || v_name;
    end if;
  end loop;
  return v_free;
end;
$$;

/** Signing in on another device: names claimed with this device's old key move to the account's key. */
create or replace function slime_dev.slime_move_names(p_from text, p_to text)
returns void
language sql
security definer
set search_path = slime_dev, public
as $$
  update slime_dev.slime_names set owner_hash = slime_dev._slime_owner(p_to)
  where owner_hash = slime_dev._slime_owner(p_from) and slime_dev._slime_owner(p_to) is not null;
$$;

/** Refuses a name that breaks the rules (they must match nameProblem() in src/records.js). */
create or replace function slime_dev._slime_check_name(v_name text)
returns void
language plpgsql
immutable
as $$
declare
  -- The same lists as src/nameRules.js (a test keeps them the same): parts anywhere, whole words.
  v_parts text[] := array['fuck', 'shit', 'bitch', 'cunt', 'dick', 'pussy', 'penis', 'vagina', 'boob', 'porn', 'sex', 'slut', 'whore', 'piss', 'bastard', 'wank', 'twat', 'butthole', 'nude', 'naked', 'horny', 'milf', 'dildo', 'nigg', 'fag', 'retard', 'tranny', 'racis', 'nazi', 'hitler', 'reich', 'fuhrer', 'swastika', 'kkk', 'whitepower', 'holocaust', 'genocide', 'slave', 'rape', 'murder', 'terroris', 'jihad', 'intifada', 'hamas', 'hezbollah', 'taliban', 'alqaeda', 'palestin', 'israel', 'zionis', 'ukrain', 'russia', 'fascis', 'communis', 'netanyahu', 'kamala', 'freegaza', 'freepalestin', 'admin', 'moderator', 'official'];
  v_words text[] := array['kill', 'killer', 'killa', 'cock', 'anal', 'arse', 'ass', 'spic', 'kike', 'chink', 'gook', 'isis', 'idf', 'gaza', 'trump', 'biden', 'putin', 'obama', 'maga', 'zion', 'allahu', 'akbar', 'heil'];
  v_plain text;
begin
  if char_length(v_name) < 2 or char_length(v_name) > 16 then
    raise exception using message = 'Names are 2 to 16 characters.';
  end if;
  if v_name !~ '^[[:alpha:][:digit:] ]+$' then
    raise exception using message = 'Letters, numbers and spaces only.';
  end if;
  v_plain := translate(regexp_replace(lower(v_name), '[[:space:]_.-]', '', 'g'), '0134573@$', 'oieasteas');
  if exists (select 1 from unnest(v_parts) as part where position(part in v_plain) > 0)
     or exists (
       select 1 from regexp_split_to_table(lower(regexp_replace(v_name, '([a-z])([A-Z])', '\1 \2', 'g')), '[[:space:][:digit:]]+') as word
       where word = any (v_words)
     ) then
    raise exception using message = 'Let’s pick a friendlier name.';
  end if;
end;
$$;

/**
 * Changing a nickname (owner: the old name stayed on the boards beside the new one, as if there were two players):
 * the new name is claimed (never one already on the boards), the player's scores under the old name move to it, and
 * the old name is let go. Only the old name's owner moves anything, and only their own scores: the ones saved with
 * their key, and the old ones from before names had owners (the name was theirs, so those were too).
 * { ok: true }, or { ok: false } when the new name is somebody else's.
 */
create or replace function slime_dev.slime_rename(p_old text, p_new text, p_key text)
returns jsonb
language plpgsql
security definer
set search_path = slime_dev, public
as $$
declare
  v_owner text := slime_dev._slime_owner(p_key);
  v_new text := regexp_replace(btrim(coalesce(p_new, '')), '\s+', ' ', 'g');
  v_old_key text := slime_dev._slime_name_key(p_old);
  v_owns_old boolean;
begin
  if v_owner is null then
    raise exception using message = 'Update the game to change your name.';
  end if;
  perform slime_dev._slime_check_name(v_new);
  -- The old name must be this player's for anything to move (a name only spelled differently is the same name).
  v_owns_old := exists (select 1 from slime_dev.slime_names where name_key = v_old_key and owner_hash = v_owner);
  if v_old_key = slime_dev._slime_name_key(v_new) then
    if v_owns_old then
      update slime_dev.slime_scores set name = v_new, owner_hash = v_owner
      where slime_dev._slime_name_key(name) = v_old_key and (owner_hash = v_owner or owner_hash is null);
    end if;
    return jsonb_build_object('ok', v_owns_old);
  end if;
  if slime_dev._slime_claim(v_new, v_owner) = 'taken' then
    return jsonb_build_object('ok', false);
  end if;
  if v_owns_old then
    update slime_dev.slime_scores set name = v_new, owner_hash = v_owner
    where slime_dev._slime_name_key(name) = v_old_key and (owner_hash = v_owner or owner_hash is null);
    delete from slime_dev.slime_names where name_key = v_old_key;
  end if;
  return jsonb_build_object('ok', true);
end;
$$;

-- Game tickets (owner: "fake scores on the boards"): the game asks for a ticket when a game starts, and a score is
-- only taken with the ticket of the game that made it. The server knows when that game really started, so a score
-- must be possible for that time and for the number of slimes dropped: at most 3 drops a second, at most 150 points
-- a drop and 40 a second (real games score about 10–25 a drop and 4–10 a second), with a little room at the start.
-- A made-up 1,000,000 would need a game kept open for about seven hours. Tickets are dropped after 8 days.
create table if not exists slime_dev.slime_games (
  id uuid primary key default gen_random_uuid(),
  owner_hash text,
  started_at timestamptz not null default now()
);
create index if not exists slime_games_started on slime_dev.slime_games (started_at);
alter table slime_dev.slime_games enable row level security;
revoke all on slime_dev.slime_games from anon, authenticated;

/** A ticket for a game that starts now (at most 300 an hour for one player, 5,000 an hour in all). */
create or replace function slime_dev.slime_start_game(p_key text default null)
returns uuid
language plpgsql
security definer
set search_path = slime_dev, public
as $$
declare
  v_owner text := slime_dev._slime_owner(p_key);
  v_id uuid;
begin
  delete from slime_dev.slime_games where started_at < now() - interval '8 days';
  if (select count(*) from slime_dev.slime_games where started_at > now() - interval '1 hour') >= 5000
     or (v_owner is not null and (select count(*) from slime_dev.slime_games where owner_hash = v_owner and started_at > now() - interval '1 hour') >= 300) then
    return null;
  end if;
  insert into slime_dev.slime_games (owner_hash) values (v_owner) returning id into v_id;
  return v_id;
end;
$$;

/** Whether a score is possible for its game: the ticket is real (and this player's), and the score fits the time. */
create or replace function slime_dev._slime_score_ok(p_game uuid, p_owner text, p_score integer, p_drops integer)
returns boolean
language plpgsql
stable
security definer
set search_path = slime_dev, public
as $$
declare
  v_game slime_dev.slime_games;
  v_secs numeric;
begin
  if p_game is null or p_drops is null or p_drops < 1 then
    return false;
  end if;
  select * into v_game from slime_dev.slime_games where id = p_game;
  if v_game.id is null or (v_game.owner_hash is not null and v_game.owner_hash is distinct from p_owner) then
    return false;
  end if;
  v_secs := extract(epoch from now() - v_game.started_at);
  return p_drops <= v_secs * 3 + 5 and p_score <= p_drops * 150 + 2000 and p_score <= v_secs * 40 + 3000;
end;
$$;

-- Save one score. The name rules must match nameProblem() in src/records.js, the hats HAT_IDS in src/game/goals.js and the hats in src/game/shop.js.
drop function if exists slime_dev.slime_save_score(text, integer, text, date, integer, text, text);
drop function if exists slime_dev.slime_save_score(text, integer, text, date, integer, text, text, text);
create or replace function slime_dev.slime_save_score(
  p_name text, p_score integer, p_club text default null, p_daily date default null, p_top integer default null, p_hat text default null,
  p_jar text default null, p_key text default null, p_game uuid default null, p_drops integer default null
)
returns jsonb
language plpgsql
security definer
set search_path = slime_dev, public
as $$
declare
  v_name text := regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g');
  v_club text := slime_dev._slime_club(p_club);
  v_today date := (now() at time zone 'utc')::date;
  -- A daily jar is the UTC day's; a day either side is allowed for clocks and late saves.
  v_daily date := case when p_daily between v_today - 1 and v_today + 1 then p_daily end;
  v_top smallint := case when p_top between 0 and 9 then p_top end;
  v_hat text := case when p_hat in ('top', 'bow', 'party', 'cool', 'flower', 'crown', 'beanie', 'halo', 'star', 'sprout', 'wizard', 'bunny', 'cap', 'tiara', 'pirate', 'goldcrown', 'earmuffs', 'antlers', 'icecrown', 'daisies', 'ladybug', 'petalcrown', 'sunhat', 'snorkel', 'sunburst', 'witch', 'leaf', 'acorncrown', 'chef', 'cowboy', 'beret', 'headphones', 'propeller', 'viking', 'catears', 'froghat', 'unicorn', 'graduation', 'flowerpot', 'antenna', 'champion', 'santa', 'dreidel') then p_hat end;
  v_jar text := case when p_jar ~ '^[a-z]{3,12}$' then p_jar end;
  v_owner text := slime_dev._slime_owner(p_key);
  v_holder text;
begin
  perform slime_dev._slime_check_name(v_name);
  -- Someone else's name can't be used. A game from before keys (no p_key) may still save under a name nobody has
  -- claimed; with a key, the name is claimed now.
  if v_owner is null then
    select owner_hash into v_holder from slime_dev.slime_names where name_key = slime_dev._slime_name_key(v_name);
    if v_holder is not null then
      raise exception using message = 'That name is taken. Pick another one.';
    end if;
  elsif slime_dev._slime_claim(v_name, v_owner) = 'taken' then
    raise exception using message = 'That name is taken. Pick another one.';
  end if;
  if p_score is null or p_score < 1 or p_score > 1000000 or not slime_dev._slime_score_ok(p_game, v_owner, p_score, p_drops) then
    raise exception using message = 'That score can’t be saved.';
  end if;
  -- A double tap on Save, or a flood of saves, changes nothing.
  if exists (select 1 from slime_dev.slime_scores where name = v_name and score = p_score and created_at > now() - interval '1 minute')
     or (select count(*) from slime_dev.slime_scores where created_at > now() - interval '1 minute') >= 60 then
    return jsonb_build_object('saved', false, 'name', v_name);
  end if;
  insert into slime_dev.slime_scores (name, score, club, daily, top, hat, jar, owner_hash) values (v_name, p_score, v_club, v_daily, v_top, v_hat, v_jar, v_owner);
  return jsonb_build_object('saved', true, 'name', v_name);
end;
$$;

-- The top 20 for 'week' (from Monday, UTC), 'month' (from the 1st, UTC) or 'all': each name's best score,
-- in the whole world or, with a club code, among the scores saved in that club.
create or replace function slime_dev.slime_records(p_period text, p_club text default null)
returns table (place integer, name text, score integer, top smallint, hat text, jar text)
language sql
stable
security definer
set search_path = slime_dev, public
as $$
  with best as (
    select distinct on (lower(s.name)) s.name, s.score, s.created_at, s.top, s.hat, s.jar
    from slime_dev.slime_scores s
    where s.created_at >= case p_period
      when 'week' then date_trunc('week', now() at time zone 'utc') at time zone 'utc'
      when 'month' then date_trunc('month', now() at time zone 'utc') at time zone 'utc'
      else '-infinity'::timestamptz
    end
      and (p_club is null or s.club = slime_dev._slime_club(p_club))
      and not slime_dev._slime_hidden(s.name)
    order by lower(s.name), s.score desc, s.created_at
  )
  select (row_number() over (order by best.score desc, best.created_at))::integer, best.name, best.score, best.top, best.hat, best.jar
  from best
  order by best.score desc, best.created_at
  limit 20;
$$;

-- The top 20 of one daily jar: each name's best score that day, in the world or in a club.
create or replace function slime_dev.slime_daily(p_day date, p_club text default null)
returns table (place integer, name text, score integer, top smallint, hat text, jar text)
language sql
stable
security definer
set search_path = slime_dev, public
as $$
  with best as (
    select distinct on (lower(s.name)) s.name, s.score, s.created_at, s.top, s.hat, s.jar
    from slime_dev.slime_scores s
    where s.daily = p_day and (p_club is null or s.club = slime_dev._slime_club(p_club))
      and not slime_dev._slime_hidden(s.name)
    order by lower(s.name), s.score desc, s.created_at
  )
  select (row_number() over (order by best.score desc, best.created_at))::integer, best.name, best.score, best.top, best.hat, best.jar
  from best
  order by best.score desc, best.created_at
  limit 20;
$$;

-- Last week's winner of a club (Monday to Monday, UTC): the name with the best score saved in it, if any.
create or replace function slime_dev.slime_club_winner(p_club text)
returns table (name text, score integer)
language sql
stable
security definer
set search_path = slime_dev, public
as $$
  select s.name, s.score
  from slime_dev.slime_scores s
  where s.club = slime_dev._slime_club(p_club)
    and s.created_at >= (date_trunc('week', now() at time zone 'utc') - interval '7 days') at time zone 'utc'
    and s.created_at < date_trunc('week', now() at time zone 'utc') at time zone 'utc'
    and not slime_dev._slime_hidden(s.name)
  order by s.score desc, s.created_at
  limit 1;
$$;

-- How many people play: one row a day with plain counts. No names, devices or anything personal.
--   new_players  devices that opened the game for the first time that day
--   players      devices that opened the game that day
--   games        games finished that day (fights counted in `fights` too)
create table if not exists slime_dev.slime_days (
  day date primary key,
  new_players integer not null default 0,
  players integer not null default 0,
  games integer not null default 0,
  fights integer not null default 0
);
alter table slime_dev.slime_days enable row level security;
revoke all on slime_dev.slime_days from anon, authenticated;

-- A device opened the game today (the game calls this once a day per device).
create or replace function slime_dev.slime_seen(p_new boolean)
returns void
language sql
security definer
set search_path = slime_dev, public
as $$
  insert into slime_dev.slime_days (day, new_players, players)
  values ((now() at time zone 'utc')::date, case when p_new then 1 else 0 end, 1)
  on conflict (day) do update
    set players = slime_days.players + 1,
        new_players = slime_days.new_players + case when p_new then 1 else 0 end;
$$;

-- A game was finished.
create or replace function slime_dev.slime_played(p_fight boolean)
returns void
language sql
security definer
set search_path = slime_dev, public
as $$
  insert into slime_dev.slime_days (day, games, fights)
  values ((now() at time zone 'utc')::date, 1, case when p_fight then 1 else 0 end)
  on conflict (day) do update
    set games = slime_days.games + 1,
        fights = slime_days.fights + case when p_fight then 1 else 0 end;
$$;

-- The stats page is the owner's only: it needs a password that lives in this table and nowhere else, stored
-- scrambled (bcrypt), never as plain text. Choose your own and set it by running this one line yourself (it is not
-- part of this file on purpose):
--   insert into slime_dev.slime_owner (id, password) values (1, extensions.crypt('your password here', extensions.gen_salt('bf')))
--     on conflict (id) do update set password = excluded.password;
-- Until a password is set, nobody can open the stats. Use a long one (four random words), used nowhere else.
create table if not exists slime_dev.slime_owner (
  id integer primary key check (id = 1),
  password text not null
);
alter table slime_dev.slime_owner enable row level security;
revoke all on slime_dev.slime_owner from anon, authenticated;
-- A password set before it was stored scrambled is scrambled now.
update slime_dev.slime_owner set password = extensions.crypt(password, extensions.gen_salt('bf')) where password !~ '^\$2[aby]\$';

-- Wrong admin passwords: after 10 in 15 minutes (from anywhere), the admin page stays shut for 15 minutes, so
-- guessing is hopeless even from many places at once.
create table if not exists slime_dev.slime_admin_tries (
  at timestamptz not null default now()
);
alter table slime_dev.slime_admin_tries enable row level security;
revoke all on slime_dev.slime_admin_tries from anon, authenticated;

/** Whether this is the owner's password (a wrong one is slow and counted; too many shut the page for a while). */
create or replace function slime_dev._slime_admin(p_password text)
returns boolean
language plpgsql
security definer
set search_path = slime_dev, public
as $$
begin
  delete from slime_dev.slime_admin_tries where at < now() - interval '1 day';
  if (select count(*) from slime_dev.slime_admin_tries where at > now() - interval '15 minutes') >= 10 then
    raise exception using message = 'Too many wrong passwords. Try again in 15 minutes.';
  end if;
  if exists (
    select 1 from slime_dev.slime_owner
    where id = 1 and length(coalesce(p_password, '')) >= 4 and password = extensions.crypt(p_password, password)
  ) then
    return true;
  end if;
  insert into slime_dev.slime_admin_tries default values;
  perform pg_sleep(1);
  return false;
end;
$$;
revoke all on function slime_dev._slime_admin(text) from public;

drop function if exists slime_dev.slime_stats();

-- The numbers for the stats page (open the game with ?stats at the end of its address): totals, the last 30
-- days, and how many different names are on the boards. Null when the password is wrong (after a short wait, so
-- guessing is slow).
create or replace function slime_dev.slime_stats(p_password text)
returns jsonb
language plpgsql
security definer
set search_path = slime_dev, public
as $$
begin
  if not slime_dev._slime_admin(p_password) then
    return null;
  end if;
  return jsonb_build_object(
    'players_ever', (select coalesce(sum(new_players), 0) from slime_dev.slime_days),
    'games_ever', (select coalesce(sum(games), 0) from slime_dev.slime_days),
    'fights_ever', (select coalesce(sum(fights), 0) from slime_dev.slime_days),
    'names', (select count(distinct lower(name)) from slime_dev.slime_scores),
    'counting_since', (select min(day) from slime_dev.slime_days),
    'days', (
      select coalesce(jsonb_agg(to_jsonb(d) order by d.day desc), '[]'::jsonb)
      from (select * from slime_dev.slime_days where day > (now() at time zone 'utc')::date - 30) d
    )
  );
end;
$$;

revoke all on function slime_dev.slime_seen(boolean) from public;
revoke all on function slime_dev.slime_played(boolean) from public;
revoke all on function slime_dev.slime_stats(text) from public;
grant execute on function slime_dev.slime_seen(boolean) to anon, authenticated;
grant execute on function slime_dev.slime_played(boolean) to anon, authenticated;
grant execute on function slime_dev.slime_stats(text) to anon, authenticated;

revoke all on function slime_dev._slime_club(text) from public;
revoke all on function slime_dev._slime_hidden(text) from public;
revoke all on function slime_dev.slime_club_winner(text) from public;
grant execute on function slime_dev.slime_club_winner(text) to anon, authenticated;
revoke all on function slime_dev.slime_save_score(text, integer, text, date, integer, text, text, text, uuid, integer) from public;
revoke all on function slime_dev.slime_start_game(text) from public;
revoke all on function slime_dev._slime_score_ok(uuid, text, integer, integer) from public;
revoke all on function slime_dev._slime_owner(text) from public;
revoke all on function slime_dev._slime_name_key(text) from public;
revoke all on function slime_dev._slime_claim(text, text, boolean) from public;
revoke all on function slime_dev.slime_claim_name(text, text, boolean) from public;
revoke all on function slime_dev.slime_move_names(text, text) from public;
revoke all on function slime_dev._slime_arena_week(integer) from public;
revoke all on function slime_dev.slime_arena_result(text, text, text, text) from public;
revoke all on function slime_dev.slime_arena_board() from public;
revoke all on function slime_dev.slime_arena_prize(text) from public;
grant execute on function slime_dev.slime_arena_result(text, text, text, text) to anon, authenticated;
grant execute on function slime_dev.slime_arena_board() to anon, authenticated;
grant execute on function slime_dev.slime_arena_prize(text) to anon, authenticated;
revoke all on function slime_dev.slime_names_free(text[], text) from public;
grant execute on function slime_dev.slime_names_free(text[], text) to anon, authenticated;
revoke all on function slime_dev._slime_report_limit() from public;
revoke all on function slime_dev.slime_report_name(text, text) from public;
revoke all on function slime_dev.slime_reports(text) from public;
revoke all on function slime_dev.slime_moderate(text, text, boolean) from public;
grant execute on function slime_dev.slime_report_name(text, text) to anon, authenticated;
grant execute on function slime_dev.slime_reports(text) to anon, authenticated;
grant execute on function slime_dev.slime_moderate(text, text, boolean) to anon, authenticated;
revoke all on function slime_dev._slime_check_name(text) from public;
revoke all on function slime_dev.slime_rename(text, text, text) from public;
grant execute on function slime_dev.slime_rename(text, text, text) to anon, authenticated;
grant execute on function slime_dev.slime_claim_name(text, text, boolean) to anon, authenticated;
grant execute on function slime_dev.slime_move_names(text, text) to anon, authenticated;
revoke all on function slime_dev.slime_records(text, text) from public;
revoke all on function slime_dev.slime_daily(date, text) from public;
grant execute on function slime_dev.slime_save_score(text, integer, text, date, integer, text, text, text, uuid, integer) to anon, authenticated;
grant execute on function slime_dev.slime_start_game(text) to anon, authenticated;
grant execute on function slime_dev.slime_records(text, text) to anon, authenticated;
grant execute on function slime_dev.slime_daily(date, text) to anon, authenticated;


-- ============================== slime_accounts.sql ==============================

-- Slime Merge saves for Rinimini Games accounts: the same Google or Apple sign-in as Lumipals (one Supabase project,
-- one account for all the games). Each player's Slime Merge progress is one row, readable and writable only by that
-- player. Run in Supabase -> SQL Editor (any order). Safe to run more than once.
--
-- The progress is looks and goals only (no money, nothing that can be bought), so the game keeps it on the phone and
-- saves a copy here; signing in on another phone combines the two (src/account.js, combineSaves).

create table if not exists slime_dev.slime_saves (
  user_id uuid primary key references auth.users (id) on delete cascade,
  save jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint slime_saves_size check (octet_length(save::text) < 200000)
);

alter table slime_dev.slime_saves enable row level security;

drop policy if exists "Read own slime save" on slime_dev.slime_saves;
create policy "Read own slime save" on slime_dev.slime_saves for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Add own slime save" on slime_dev.slime_saves;
create policy "Add own slime save" on slime_dev.slime_saves for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Change own slime save" on slime_dev.slime_saves;
create policy "Change own slime save" on slime_dev.slime_saves for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant select, insert, update on slime_dev.slime_saves to authenticated;


-- ============================== slime_testers.sql ==============================

-- Testers (owner: "open all jars for my user … only for me"): a player listed here gets every jar open on any device
-- they play on. A tester is matched by the email of the account they're signed in with, or by a nickname they own
-- (the nickname's secret key, see slime_names in slime_records.sql, so nobody else can use it by typing the name).
-- The list is filled by hand in the SQL editor and is never sent to players; the game only asks "am I a tester?".
-- Run after slime_records.sql.
create table if not exists slime_dev.slime_testers (
  email text,
  name text,
  added_at timestamptz not null default now(),
  check (email is not null or name is not null)
);
alter table slime_dev.slime_testers enable row level security;
revoke all on slime_dev.slime_testers from anon, authenticated;

/** Whether this player is a tester: their signed-in account's email, or a nickname their key owns, is on the list. */
create or replace function slime_dev.slime_is_tester(p_key text default null)
returns boolean
language sql
stable
security definer
set search_path = slime_dev, public
as $$
  select exists (
    select 1
    from slime_dev.slime_testers t
    where (t.email is not null and lower(t.email) = lower(coalesce(auth.jwt() ->> 'email', '')))
       or (t.name is not null and exists (
            select 1 from slime_dev.slime_names n
            where n.name_key = slime_dev._slime_name_key(t.name)
              and n.owner_hash = slime_dev._slime_owner(p_key)))
  );
$$;
revoke all on function slime_dev.slime_is_tester(text) from public;
grant execute on function slime_dev.slime_is_tester(text) to anon, authenticated;


-- ============================== slime_name_notices.sql ==============================

-- Acting on a reported name (owner: "an admin tab for the reported names … change it or tell the user to change it
-- … a short message to the user and give them a random name … until they change it"). On the admin page (?stats →
-- Names) each reported name can be:
--   fine     shown again on the boards, marked as looked at
--   ask      hidden from every board, and the player gets a message each time the game opens until they pick a
--            new name (the notice lasts while they still own the old name)
--   rename   changed for them to a random friendly name the admin page picked: their scores move to it, the old
--            name is hidden and let go, and the player gets a message once
-- The player is found by who owns the name (slime_names). A name nobody owns (scores from before names had owners)
-- can only be hidden. Run after slime_records.sql.
create table if not exists slime_dev.slime_name_notices (
  owner_hash text primary key,
  kind text not null check (kind in ('ask', 'rename')),
  old_name text not null,
  new_name text,
  seen boolean not null default false,
  created_at timestamptz not null default now()
);
alter table slime_dev.slime_name_notices enable row level security;
revoke all on slime_dev.slime_name_notices from anon, authenticated;

/** The owner acts on a reported name: 'fine', 'ask' or 'rename' (to p_new). { ok, notified } or null (password). */
create or replace function slime_dev.slime_name_action(p_password text, p_name text, p_action text, p_new text default null)
returns jsonb
language plpgsql
security definer
set search_path = slime_dev, public
as $$
declare
  v_key text := slime_dev._slime_name_key(p_name);
  v_owner text;
  v_new text := regexp_replace(btrim(coalesce(p_new, '')), '\s+', ' ', 'g');
begin
  if not slime_dev._slime_admin(p_password) then
    return null;
  end if;
  select owner_hash into v_owner from slime_dev.slime_names where name_key = v_key;
  update slime_dev.slime_name_reports set reviewed = true where name_key = v_key;
  if p_action = 'fine' then
    delete from slime_dev.slime_hidden_names where lower(name) = lower(btrim(p_name));
    delete from slime_dev.slime_name_notices where owner_hash = v_owner and kind = 'ask' and slime_dev._slime_name_key(old_name) = v_key;
    return jsonb_build_object('ok', true, 'notified', false);
  end if;
  insert into slime_dev.slime_hidden_names (name) values (btrim(p_name)) on conflict do nothing;
  if v_owner is null then
    return jsonb_build_object('ok', true, 'notified', false);
  end if;
  if p_action = 'ask' then
    insert into slime_dev.slime_name_notices (owner_hash, kind, old_name) values (v_owner, 'ask', btrim(p_name))
    on conflict (owner_hash) do update set kind = 'ask', old_name = excluded.old_name, new_name = null, seen = false, created_at = now();
    return jsonb_build_object('ok', true, 'notified', true);
  end if;
  if p_action = 'rename' then
    perform slime_dev._slime_check_name(v_new);
    if slime_dev._slime_claim(v_new, v_owner) = 'taken' then
      return jsonb_build_object('ok', false, 'notified', false);
    end if;
    update slime_dev.slime_scores set name = v_new, owner_hash = v_owner
    where slime_dev._slime_name_key(name) = v_key and (owner_hash = v_owner or owner_hash is null);
    delete from slime_dev.slime_names where name_key = v_key;
    insert into slime_dev.slime_name_notices (owner_hash, kind, old_name, new_name) values (v_owner, 'rename', btrim(p_name), v_new)
    on conflict (owner_hash) do update set kind = 'rename', old_name = excluded.old_name, new_name = excluded.new_name, seen = false, created_at = now();
    return jsonb_build_object('ok', true, 'notified', true);
  end if;
  raise exception using message = 'Unknown action.';
end;
$$;
revoke all on function slime_dev.slime_name_action(text, text, text, text) from public;
grant execute on function slime_dev.slime_name_action(text, text, text, text) to anon, authenticated;

/**
 * The player's message about their name, if any: { kind: 'ask', old } while they still own the name they were asked
 * to change, or { kind: 'rename', old, new } until they've seen it. Null otherwise.
 */
create or replace function slime_dev.slime_my_notice(p_key text)
returns jsonb
language plpgsql
security definer
set search_path = slime_dev, public
as $$
declare
  v_owner text := slime_dev._slime_owner(p_key);
  v_notice slime_dev.slime_name_notices;
begin
  if v_owner is null then
    return null;
  end if;
  select * into v_notice from slime_dev.slime_name_notices where owner_hash = v_owner;
  if v_notice is null then
    return null;
  end if;
  if v_notice.kind = 'ask' then
    if not exists (select 1 from slime_dev.slime_names where name_key = slime_dev._slime_name_key(v_notice.old_name) and owner_hash = v_owner) then
      delete from slime_dev.slime_name_notices where owner_hash = v_owner;
      return null;
    end if;
    return jsonb_build_object('kind', 'ask', 'old', v_notice.old_name);
  end if;
  if v_notice.seen then
    return null;
  end if;
  return jsonb_build_object('kind', 'rename', 'old', v_notice.old_name, 'new', v_notice.new_name);
end;
$$;
revoke all on function slime_dev.slime_my_notice(text) from public;
grant execute on function slime_dev.slime_my_notice(text) to anon, authenticated;

/** The player saw the message that their name was changed. */
create or replace function slime_dev.slime_notice_seen(p_key text)
returns void
language sql
security definer
set search_path = slime_dev, public
as $$
  update slime_dev.slime_name_notices set seen = true where owner_hash = slime_dev._slime_owner(p_key) and kind = 'rename';
$$;
revoke all on function slime_dev.slime_notice_seen(text) from public;
grant execute on function slime_dev.slime_notice_seen(text) to anon, authenticated;


-- ============================== slime_insights.sql ==============================

-- Insights (owner: "what other details can I collect … legal … will benefit me"): anonymous counts of what happens in
-- the game, never who did it. No names, accounts, keys, addresses or device ids are stored: only "on this day, this
-- thing happened N times" (slime_events) and, for coming back, "of the players who first played on this day, N came
-- back the next day / within a week / after a month" (slime_returns). The game sends small batches (src/insights.js);
-- the admin page's Insights tab reads them with the owner's password. Run after slime_records.sql.
create table if not exists slime_dev.slime_events (
  day date not null,
  event text not null,
  detail text not null default '',
  n bigint not null default 0,
  primary key (day, event, detail)
);
create table if not exists slime_dev.slime_returns (
  first_day date not null,
  kind text not null check (kind in ('new', 'd1', 'd7', 'd30')),
  n bigint not null default 0,
  primary key (first_day, kind)
);
-- Limits (owner: "inflating Insights numbers"): a flood of made-up counts can't bury the real ones. At most 3,000
-- events a minute in all, 20,000 of one kind a day, and 300 different details of one kind a day.
create table if not exists slime_dev.slime_count_minutes (
  minute timestamptz primary key,
  n integer not null default 0
);
alter table slime_dev.slime_count_minutes enable row level security;
revoke all on slime_dev.slime_count_minutes from anon, authenticated;
alter table slime_dev.slime_events enable row level security;
alter table slime_dev.slime_returns enable row level security;
revoke all on slime_dev.slime_events from anon, authenticated;
revoke all on slime_dev.slime_returns from anon, authenticated;

/**
 * Counts a batch of events: [{ e, d }] (an event and a detail, short plain words only), at most 50 a call. A
 * coming-back event is { e: 'back', d: 'new' | 'd1' | 'd7' | 'd30', f: the player's first day }.
 */
create or replace function slime_dev.slime_count(p_events jsonb)
returns void
language plpgsql
security definer
set search_path = slime_dev, public
as $$
declare
  v_item jsonb;
  v_today date := (now() at time zone 'utc')::date;
  v_first date;
  v_minute integer;
begin
  if jsonb_typeof(p_events) <> 'array' then
    return;
  end if;
  insert into slime_dev.slime_count_minutes (minute, n) values (date_trunc('minute', now()), least(jsonb_array_length(p_events), 50))
  on conflict (minute) do update set n = slime_count_minutes.n + excluded.n
  returning n into v_minute;
  if v_minute > 3000 then
    return;
  end if;
  delete from slime_dev.slime_count_minutes where minute < now() - interval '1 hour';
  for v_item in select value from jsonb_array_elements(p_events) limit 50 loop
    if coalesce(v_item ->> 'e', '') !~ '^[a-z_]{2,24}$' or coalesce(v_item ->> 'd', '') !~ '^[a-z0-9_.-]{0,32}$' then
      continue;
    end if;
    if v_item ->> 'e' = 'back' then
      begin
        v_first := (v_item ->> 'f')::date;
      exception when others then
        continue;
      end;
      if v_first is null or v_first > v_today or v_first < v_today - 400 or (v_item ->> 'd') not in ('new', 'd1', 'd7', 'd30') then
        continue;
      end if;
      if exists (select 1 from slime_dev.slime_returns where first_day = v_first and kind = v_item ->> 'd' and n >= 20000) then
        continue;
      end if;
      insert into slime_dev.slime_returns (first_day, kind, n) values (v_first, v_item ->> 'd', 1)
      on conflict (first_day, kind) do update set n = slime_returns.n + 1;
    else
      -- Past a kind's daily limits, more of it is let go.
      if exists (select 1 from slime_dev.slime_events where day = v_today and event = v_item ->> 'e' and detail = coalesce(v_item ->> 'd', '') and n >= 20000)
         or (not exists (select 1 from slime_dev.slime_events where day = v_today and event = v_item ->> 'e' and detail = coalesce(v_item ->> 'd', ''))
             and (select count(*) from slime_dev.slime_events where day = v_today and event = v_item ->> 'e') >= 300) then
        continue;
      end if;
      insert into slime_dev.slime_events (day, event, detail, n) values (v_today, v_item ->> 'e', coalesce(v_item ->> 'd', ''), 1)
      on conflict (day, event, detail) do update set n = slime_events.n + 1;
    end if;
  end loop;
end;
$$;
revoke all on function slime_dev.slime_count(jsonb) from public;
grant execute on function slime_dev.slime_count(jsonb) to anon, authenticated;

/**
 * The Insights tab: coming back by first day (the last 45 days), and every event's count over the last 7 and 30
 * days by detail. Null with a wrong password.
 */
create or replace function slime_dev.slime_insights(p_password text)
returns jsonb
language plpgsql
security definer
set search_path = slime_dev, public
as $$
declare
  v_today date := (now() at time zone 'utc')::date;
begin
  if not slime_dev._slime_admin(p_password) then
    return null;
  end if;
  return jsonb_build_object(
    'returns', coalesce((
      select jsonb_agg(jsonb_build_object('day', first_day, 'new', sum_new, 'd1', sum_d1, 'd7', sum_d7, 'd30', sum_d30) order by first_day desc)
      from (
        select first_day,
          sum(n) filter (where kind = 'new') as sum_new,
          sum(n) filter (where kind = 'd1') as sum_d1,
          sum(n) filter (where kind = 'd7') as sum_d7,
          sum(n) filter (where kind = 'd30') as sum_d30
        from slime_dev.slime_returns
        where first_day > v_today - 45
        group by first_day
      ) r
    ), '[]'::jsonb),
    'events', coalesce((
      select jsonb_agg(jsonb_build_object('e', event, 'd', detail, 'week', week, 'month', month) order by event, month desc)
      from (
        select event, detail,
          sum(n) filter (where day > v_today - 7) as week,
          sum(n) as month
        from slime_dev.slime_events
        where day > v_today - 30
        group by event, detail
      ) e
    ), '[]'::jsonb)
  );
end;
$$;
revoke all on function slime_dev.slime_insights(text) from public;
grant execute on function slime_dev.slime_insights(text) to anon, authenticated;


-- The test admin page's password (slime.lumipals.app/staging/?stats); change it if you like.
insert into slime_dev.slime_owner (id, password) values (1, extensions.crypt('test1234', extensions.gen_salt('bf'))) on conflict (id) do update set password = excluded.password;
-- The owner as a tester here too: every jar open when playing as Rinny.
insert into slime_dev.slime_testers (name) select 'Rinny' where not exists (select 1 from slime_dev.slime_testers where name = 'Rinny');
-- The Data API picks up the new area.
notify pgrst, 'reload schema';
