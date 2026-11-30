-- Insights (owner: "what other details can I collect … legal … will benefit me"): anonymous counts of what happens in
-- the game, never who did it. No names, accounts, keys, addresses or device ids are stored: only "on this day, this
-- thing happened N times" (slime_events) and, for coming back, "of the players who first played on this day, N came
-- back the next day / within a week / after a month" (slime_returns). The game sends small batches (src/insights.js);
-- the admin page's Insights tab reads them with the owner's password. Run after slime_records.sql.
create table if not exists public.slime_events (
  day date not null,
  event text not null,
  detail text not null default '',
  n bigint not null default 0,
  primary key (day, event, detail)
);
create table if not exists public.slime_returns (
  first_day date not null,
  kind text not null check (kind in ('new', 'd1', 'd7', 'd30')),
  n bigint not null default 0,
  primary key (first_day, kind)
);
-- Limits (owner: "inflating Insights numbers"): a flood of made-up counts can't bury the real ones. At most 3,000
-- events a minute in all, 20,000 of one kind a day, and 300 different details of one kind a day.
create table if not exists public.slime_count_minutes (
  minute timestamptz primary key,
  n integer not null default 0
);
alter table public.slime_count_minutes enable row level security;
revoke all on public.slime_count_minutes from anon, authenticated;
alter table public.slime_events enable row level security;
alter table public.slime_returns enable row level security;
revoke all on public.slime_events from anon, authenticated;
revoke all on public.slime_returns from anon, authenticated;

/**
 * Counts a batch of events: [{ e, d }] (an event and a detail, short plain words only), at most 50 a call. A
 * coming-back event is { e: 'back', d: 'new' | 'd1' | 'd7' | 'd30', f: the player's first day }.
 */
create or replace function public.slime_count(p_events jsonb)
returns void
language plpgsql
security definer
set search_path = public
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
  insert into public.slime_count_minutes (minute, n) values (date_trunc('minute', now()), least(jsonb_array_length(p_events), 50))
  on conflict (minute) do update set n = slime_count_minutes.n + excluded.n
  returning n into v_minute;
  if v_minute > 3000 then
    return;
  end if;
  delete from public.slime_count_minutes where minute < now() - interval '1 hour';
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
      if exists (select 1 from public.slime_returns where first_day = v_first and kind = v_item ->> 'd' and n >= 20000) then
        continue;
      end if;
      insert into public.slime_returns (first_day, kind, n) values (v_first, v_item ->> 'd', 1)
      on conflict (first_day, kind) do update set n = slime_returns.n + 1;
    else
      -- Past a kind's daily limits, more of it is let go.
      if exists (select 1 from public.slime_events where day = v_today and event = v_item ->> 'e' and detail = coalesce(v_item ->> 'd', '') and n >= 20000)
         or (not exists (select 1 from public.slime_events where day = v_today and event = v_item ->> 'e' and detail = coalesce(v_item ->> 'd', ''))
             and (select count(*) from public.slime_events where day = v_today and event = v_item ->> 'e') >= 300) then
        continue;
      end if;
      insert into public.slime_events (day, event, detail, n) values (v_today, v_item ->> 'e', coalesce(v_item ->> 'd', ''), 1)
      on conflict (day, event, detail) do update set n = slime_events.n + 1;
    end if;
  end loop;
end;
$$;
revoke all on function public.slime_count(jsonb) from public;
grant execute on function public.slime_count(jsonb) to anon, authenticated;

/**
 * The Insights tab: coming back by first day (the last 45 days), and every event's count over the last 7 and 30
 * days by detail. Null with a wrong password.
 */
create or replace function public.slime_insights(p_password text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_today date := (now() at time zone 'utc')::date;
begin
  if not public._slime_admin(p_password) then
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
        from public.slime_returns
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
        from public.slime_events
        where day > v_today - 30
        group by event, detail
      ) e
    ), '[]'::jsonb)
  );
end;
$$;
revoke all on function public.slime_insights(text) from public;
grant execute on function public.slime_insights(text) to anon, authenticated;
