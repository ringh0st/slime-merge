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
create table if not exists public.slime_name_notices (
  owner_hash text primary key,
  kind text not null check (kind in ('ask', 'rename')),
  old_name text not null,
  new_name text,
  seen boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.slime_name_notices enable row level security;
revoke all on public.slime_name_notices from anon, authenticated;

/** The owner acts on a reported name: 'fine', 'ask' or 'rename' (to p_new). { ok, notified } or null (password). */
create or replace function public.slime_name_action(p_password text, p_name text, p_action text, p_new text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_key text := public._slime_name_key(p_name);
  v_owner text;
  v_new text := regexp_replace(btrim(coalesce(p_new, '')), '\s+', ' ', 'g');
begin
  if not exists (select 1 from public.slime_owner where id = 1 and password = p_password and length(p_password) >= 4) then
    perform pg_sleep(1);
    return null;
  end if;
  select owner_hash into v_owner from public.slime_names where name_key = v_key;
  update public.slime_name_reports set reviewed = true where name_key = v_key;
  if p_action = 'fine' then
    delete from public.slime_hidden_names where lower(name) = lower(btrim(p_name));
    delete from public.slime_name_notices where owner_hash = v_owner and kind = 'ask' and public._slime_name_key(old_name) = v_key;
    return jsonb_build_object('ok', true, 'notified', false);
  end if;
  insert into public.slime_hidden_names (name) values (btrim(p_name)) on conflict do nothing;
  if v_owner is null then
    return jsonb_build_object('ok', true, 'notified', false);
  end if;
  if p_action = 'ask' then
    insert into public.slime_name_notices (owner_hash, kind, old_name) values (v_owner, 'ask', btrim(p_name))
    on conflict (owner_hash) do update set kind = 'ask', old_name = excluded.old_name, new_name = null, seen = false, created_at = now();
    return jsonb_build_object('ok', true, 'notified', true);
  end if;
  if p_action = 'rename' then
    perform public._slime_check_name(v_new);
    if public._slime_claim(v_new, v_owner) = 'taken' then
      return jsonb_build_object('ok', false, 'notified', false);
    end if;
    update public.slime_scores set name = v_new, owner_hash = v_owner
    where public._slime_name_key(name) = v_key and (owner_hash = v_owner or owner_hash is null);
    delete from public.slime_names where name_key = v_key;
    insert into public.slime_name_notices (owner_hash, kind, old_name, new_name) values (v_owner, 'rename', btrim(p_name), v_new)
    on conflict (owner_hash) do update set kind = 'rename', old_name = excluded.old_name, new_name = excluded.new_name, seen = false, created_at = now();
    return jsonb_build_object('ok', true, 'notified', true);
  end if;
  raise exception using message = 'Unknown action.';
end;
$$;
revoke all on function public.slime_name_action(text, text, text, text) from public;
grant execute on function public.slime_name_action(text, text, text, text) to anon, authenticated;

/**
 * The player's message about their name, if any: { kind: 'ask', old } while they still own the name they were asked
 * to change, or { kind: 'rename', old, new } until they've seen it. Null otherwise.
 */
create or replace function public.slime_my_notice(p_key text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner text := public._slime_owner(p_key);
  v_notice public.slime_name_notices;
begin
  if v_owner is null then
    return null;
  end if;
  select * into v_notice from public.slime_name_notices where owner_hash = v_owner;
  if v_notice is null then
    return null;
  end if;
  if v_notice.kind = 'ask' then
    if not exists (select 1 from public.slime_names where name_key = public._slime_name_key(v_notice.old_name) and owner_hash = v_owner) then
      delete from public.slime_name_notices where owner_hash = v_owner;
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
revoke all on function public.slime_my_notice(text) from public;
grant execute on function public.slime_my_notice(text) to anon, authenticated;

/** The player saw the message that their name was changed. */
create or replace function public.slime_notice_seen(p_key text)
returns void
language sql
security definer
set search_path = public
as $$
  update public.slime_name_notices set seen = true where owner_hash = public._slime_owner(p_key) and kind = 'rename';
$$;
revoke all on function public.slime_notice_seen(text) from public;
grant execute on function public.slime_notice_seen(text) to anon, authenticated;
