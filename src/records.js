import { DB_SCHEMA } from './stage.js';
// Records shared by everyone: scores saved under a name, best of the week, the month and all time.
// The address and key below are public by design; the database only allows the two functions used here
// (supabase/slime_records.sql).
import { store } from './storage.js';
import { isBlockedName } from './nameRules.js';

export const SERVER_URL = 'https://wapxwfpgrijxaclsbwkq.supabase.co';
export const API_URL = `${SERVER_URL}/rest/v1/rpc/`;
export const API_KEY = 'sb_publishable_P96gX4pjrmkFtvrbHGQdRg_6K1eXEtc';
/** The headers of every call: the staging copy asks for its own area of the database (stage.js). */
export const API_HEADERS = { 'Content-Type': 'application/json', apikey: API_KEY, Authorization: `Bearer ${API_KEY}`, ...(DB_SCHEMA ? { 'Content-Profile': DB_SCHEMA, 'Accept-Profile': DB_SCHEMA } : {}) };

export const PERIODS = [
  { id: 'all', label: 'All time' },
  { id: 'month', label: 'Month' },
  { id: 'week', label: 'Week' },
];

/** Why a name can't be used, or null when it's fine. Must match slime_save_score in supabase/slime_records.sql. */
export function nameProblem(name) {
  const tidy = tidyName(name);
  if (tidy.length < 2 || tidy.length > 16) return 'Names are 2 to 16 characters.';
  if (!/^[\p{L}\p{N} ]+$/u.test(tidy)) return 'Letters, numbers and spaces only.';
  if (isBlockedName(tidy)) return 'Let’s pick a friendlier name.';
  return null;
}

export const tidyName = (name) => String(name ?? '').trim().replace(/\s+/g, ' ');

/**
 * This device's secret key for owning nicknames (supabase/slime_records.sql, slime_names): made once, kept on the
 * device and in the player's account, never shown. Only its SHA-256 is stored on the server.
 */
export function nameKey() {
  let key = store.get('slime.nameKey', null);
  if (!key) {
    key = `${crypto.randomUUID()}${crypto.randomUUID()}`.replace(/-/g, '');
    store.set('slime.nameKey', key);
  }
  return key;
}

/**
 * Claims a nickname for this player: true when it's theirs, false when someone else has it. `adopt`: the game
 * claiming the name this device has already been playing under (a name on the boards from before names had owners
 * is then this player's); picking a new name never takes one that's on the boards.
 */
export async function claimName(name, adopt = false) {
  try {
    return (await call('slime_claim_name', { p_name: tidyName(name), p_key: nameKey(), p_adopt: adopt })).ok;
  } catch (error) {
    // A database without names yet (slime_records.sql not run again) lets any name through, as before.
    if (isOldServer(error)) return true;
    throw error;
  }
}

/**
 * Changes the player's nickname: the new name becomes theirs and every score under the old one moves to it, so the
 * boards show one player, not two. True when done, false when someone else has the new name.
 */
export async function renameTo(oldName, newName) {
  try {
    return (await call('slime_rename', { p_old: tidyName(oldName), p_new: tidyName(newName), p_key: nameKey() })).ok;
  } catch (error) {
    // A database without renaming yet: claim the new name, as before.
    if (isOldServer(error)) return claimName(newName);
    throw error;
  }
}

/** Which of these names this player could take (nothing is claimed); null when it can't be checked. */
export async function freeNames(names) {
  try {
    return await call('slime_names_free', { p_names: names.map(tidyName), p_key: nameKey() });
  } catch {
    return null;
  }
}

/** Reports a name on the boards as unkind; quiet when it fails. */
export const reportName = (name) => call('slime_report_name', { p_name: name, p_key: nameKey() }).catch(() => null);
/** The owner's list of reported names: [{ name, reports, reviewed, hidden }], null with a wrong password. */
export const loadReports = (password) => call('slime_reports', { p_password: password }).catch(() => []);

/**
 * The owner acts on a reported name (supabase/slime_name_notices.sql): 'fine' (show it again), 'ask' (hide it and ask
 * the player to pick a new one) or 'rename' (to `newName`, with a message to the player). { ok, notified } or null.
 */
export const nameAction = (password, name, action, newName = null) => call('slime_name_action', { p_password: password, p_name: name, p_action: action, p_new: newName });
/** This player's message about their name: { kind: 'ask', old } or { kind: 'rename', old, new }, or null. */
export const myNameNotice = () => call('slime_my_notice', { p_key: nameKey() }).catch(() => null);
/** The player saw that their name was changed. */
export const nameNoticeSeen = () => call('slime_notice_seen', { p_key: nameKey() }).catch(() => null);

/** Names claimed with an old key now belong to `to` (signing in: the account's key). Quiet when it fails. */
export const moveNames = (from, to) => call('slime_move_names', { p_from: from, p_to: to }).catch(() => {});

export async function call(fn, body) {
  const response = await fetch(API_URL + fn, {
    method: 'POST',
    headers: API_HEADERS,
    body: JSON.stringify(body),
  }).catch(() => {
    throw new Error('You seem to be offline. Try again in a moment.');
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.message || 'Couldn’t reach the records. Try again in a moment.');
  return data;
}

/** The database doesn't know the newer functions yet (supabase/slime_records.sql hasn't been run again). */
const isOldServer = (error) => /could not find|schema cache|does not exist/i.test(error.message);
/** What a board shows when it can't load: never the server's own words (a player saw a raw "schema cache" error). */
export const boardTrouble = (error) => (isOldServer(error) ? 'This board is on its way. Try again later.' : /fetch|network|load failed/i.test(error.message) ? 'Couldn’t reach the records. Check your internet and try again.' : error.message);

/**
 * The top 20 of a period, in the world or in a club: [{ place, name, score, top, hat, jar }].
 * `top` is the biggest slime the player made, `hat` what it wears and `jar` the jar the score was made in (all may
 * be missing).
 */
export async function loadRecords(period, club = null) {
  try {
    return await call('slime_records', { p_period: period, p_club: club });
  } catch (error) {
    if (!isOldServer(error) || club) throw new Error(club ? 'Club boards aren’t ready yet. Try again later.' : error.message);
    return call('slime_records', { p_period: period });
  }
}

/** The top 20 of one daily jar, in the world or in a club. */
export async function loadDaily(day, club = null) {
  try {
    return await call('slime_daily', { p_day: day, p_club: club });
  } catch (error) {
    throw new Error(isOldServer(error) ? 'The daily board isn’t ready yet. Try again later.' : error.message);
  }
}

/*
 * How many people play (supabase/slime_records.sql, slime_days): plain counts per day, nothing personal.
 * Both calls fail silently: counting must never get in a player's way.
 */
/** This device opened the game today; `isNew` on its very first day. */
export const countVisit = (isNew) => call('slime_seen', { p_new: isNew }).catch(() => {});
/** A game was finished. */
export const countGame = () => call('slime_played', { p_fight: false }).catch(() => {});
/** The owner's Insights (supabase/slime_insights.sql): { returns, events }, or null when the password is wrong. */
export const loadInsights = (password) => call('slime_insights', { p_password: password });

/** The numbers for the owner's stats page, or null when the password is wrong. */
export const loadStats = (password) => call('slime_stats', { p_password: password });

/** Last week's winner of a club: { name, score }, or null. */
export async function loadClubWinner(club) {
  try {
    return (await call('slime_club_winner', { p_club: club }))?.[0] ?? null;
  } catch {
    return null;
  }
}

/**
 * Save a score under a name; returns the name as stored.
 * @param extras { club, daily, top, hat }: the club code, the daily jar's day, the biggest slime and its hat
 */
/** The server's ticket for a game that starts (slime_start_game), or null offline. */
export const startGame = () => call('slime_start_game', { p_key: nameKey() }).catch(() => null);

/**
 * The player's picture and hat on every score they own (a server from before this ignores it, and nothing breaks).
 * @param look { tier, golden, hat }
 */
export async function setLook({ tier, golden, hat }) {
  try {
    await call('slime_set_look', { p_key: nameKey(), p_top: tier, p_golden: Boolean(golden), p_hat: hat });
    return true;
  } catch (error) {
    if (isOldServer(error)) return false;
    throw error;
  }
}

export async function saveScore(name, score, { club = null, daily = null, top = null, golden = false, hat = null, jar = null, game = null, drops = null } = {}) {
  const base = { p_name: tidyName(name), p_score: score };
  const extras = { ...base, p_club: club, p_daily: daily, p_top: top, p_hat: hat };
  // A database that hasn't been updated yet doesn't know the newest fields: try without them, newest first.
  const tries = [{ ...extras, p_jar: jar, p_key: nameKey(), p_game: game, p_drops: drops }, { ...extras, p_jar: jar, p_key: nameKey() }, { ...extras, p_jar: jar }, extras, base];
  for (const [i, body] of tries.entries()) {
    try {
      const saved = (await call('slime_save_score', body)).name;
      // A score is saved plain; a golden picture is set on it right after.
      if (golden) setLook({ tier: top, golden, hat }).catch(() => {});
      return saved;
    } catch (error) {
      if (!isOldServer(error) || i === tries.length - 1) throw error;
    }
  }
  return null;
}
