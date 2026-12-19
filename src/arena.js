// The Slime Arena: Slime Attack (owner: the 10-second turns in one shared jar weren't fun; she picked this from three
// ideas). Both players play at the same time, each in their own jar, with the same slimes in the same order. Every
// bigger merge throws rocks into the other player's jar (rocksFor: bigger merges and combos throw more). Rocks land
// after a short warning, and a merge of your own while they're on the way knocks some back before they land. A rock
// cracks when a merge happens beside it. Whoever's jar overflows first loses. After FEVER_MS every throw doubles, so a
// match ends in a few minutes. Players meet by a quick match (anyone waiting) or a five-digit code.
//
// Nothing about a match is stored while it's played: the two games talk through a Supabase Realtime channel. Each
// runs its own jar and sends a picture of it now and then, for the small jar the other player watches. Messages
// have a type `t`:
//   hello   { id, name, hat }            who I am (sent on joining, and again in answer)
//   start   { seed, in }                 the host: the jars' seed, and how long until it starts
//   live    { jar, score }               my jar now (Game.snapshot) and my score, a few times a second
//   attack  { n }                        rocks I threw at you
//   over    { score }                    my jar overflowed: you win
//   emote   { e }                        a quick reaction (one of EMOTES)
//   again   {}                           I want another match
//   ping    {}                           I'm still here (every few seconds)
//   bye     {}                           I left
// The result is saved on the server (supabase/slime_records.sql, slime_arena_*) for the weekly arena board.
import { RealtimeClient } from '@supabase/realtime-js';
import { API_KEY, SERVER_URL, call, nameKey } from './records.js';
import { CHANNEL_PREFIX } from './stage.js';

export const COUNTDOWN_MS = 3000;
/** Rocks on their way wait this long before they land: time to see them coming and to knock some back. */
export const WARN_MS = 3000;
/** From this long into a match every throw counts double ("Fever!"), so a match doesn't go on for ever. */
export const FEVER_MS = 100000;
/** Without a sign of life for this long, the other player is taken to have left. */
export const SILENCE_MS = 12000;
/** How long joining may take: reaching the server, and then hearing the other player (owner: stuck on "Joining…"). */
export const CONNECT_MS = 10000;
export const ANSWER_MS = 12000;
/** What a won match pays, and the arena points for a win and a draw. */
export const WIN_GOO = 30;
export const ARENA_POINTS = { win: 3, draw: 1, lose: 0 };
/** The weekly board's prizes for the top three, claimed the week after: goo, and the Champion hat to keep. */
export const WEEKLY_PRIZES = [150, 100, 50];
export const EMOTES = ['😀', '😱', '😎', '👏'];

/**
 * How many rocks a merge throws (by the slime it makes): none up to a Jelly, one for a Puff or a Butter, two for a
 * Gloop or a Mallow, three for a Mochi, four for a King, and one more in a combo of three or more. `isFever` doubles it.
 */
export function rocksFor(tier, combo = 1, isFever = false) {
  const base = [0, 0, 0, 0, 1, 1, 2, 2, 3, 4][tier] ?? 4;
  const n = base + (combo >= 3 ? 1 : 0);
  return isFever ? n * 2 : n;
}

/**
 * Rocks of mine on their way meet rocks I throw: each one I throw knocks one of mine back first, and only the rest
 * fly over. @returns { incoming, thrown } after the meeting
 */
export function meetRocks(incoming, thrown) {
  const knocked = Math.min(incoming, thrown);
  return { incoming: incoming - knocked, thrown: thrown - knocked, knocked };
}

/** A code to share: five digits, easy to say and to type. */
export const newArenaCode = () => String(10000 + Math.floor(Math.random() * 90000));

/** A typed code tidied up, or null when it can't be one. */
export function tidyArenaCode(text) {
  const digits = String(text ?? '').replace(/\D/g, '');
  return digits.length === 5 ? digits : null;
}

/** Who won, from my side. */
export const outcomeOf = (mine, theirs) => (mine > theirs ? 'win' : mine < theirs ? 'lose' : 'draw');

const isLocal = () => import.meta.env.DEV && new URLSearchParams(window.location.search).has('localfight');

/**
 * Joins the channel of a match. `?localfight` (while developing) links two tabs of one browser without the server.
 * @returns {{ send(message), leave() }}
 */
export function joinMatch(code, onMessage, onStatus) {
  if (isLocal()) {
    const tabs = new BroadcastChannel(`slime-arena-${code}`);
    tabs.onmessage = (event) => onMessage(event.data);
    setTimeout(() => onStatus('open'), 50);
    return { send: (message) => tabs.postMessage(message), leave: () => tabs.close() };
  }
  const client = new RealtimeClient(`${SERVER_URL}/realtime/v1`, { params: { apikey: API_KEY } });
  const channel = client.channel(`${CHANNEL_PREFIX}slime-arena-${code}`, { config: { broadcast: { self: false } } });
  channel.on('broadcast', { event: 'arena' }, ({ payload }) => onMessage(payload));
  channel.subscribe((status) => {
    if (status === 'SUBSCRIBED') onStatus('open');
    else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') onStatus('failed');
  });
  return {
    send: (message) => channel.send({ type: 'broadcast', event: 'arena', payload: message }).catch(() => {}),
    leave: () => {
      client.removeChannel(channel).catch(() => {});
      client.disconnect();
    },
  };
}

/** How long a quick-match player has to answer "shall we play?" before they're passed over (a phone asleep, say). */
export const ASK_MS = 3000;
/** A player passed over is tried again after this long (they may have woken up). */
export const SKIP_MS = 20000;

/**
 * Quick match: waits in the arena's lobby with everyone else looking for a match. Each player asks the one who has
 * waited longest "shall we play?" and they pair only once that player answers yes, so a phone that went to sleep (or
 * a tab left open) is passed over after a moment instead of holding everyone up. (Before, players paired by place in
 * the line without asking, and one passed over was passed over for good: two real phones could miss each other for
 * ever. Owner: "I tried on both devices, why is it not finding them?")
 * Messages on the lobby channel: ask { from, to }, yes { from, to }, busy { from, to } (and `here` between local tabs).
 * @param skip { [id]: when it was passed over } @param lobby the lobby's name (Paint the Jar has its own) @returns {{ leave() }}; `onPair({ code, isHost, partner })` once paired.
 */
export function findMatch(me, onPair, onStatus, skip = {}, lobby = 'slime-arena-lobby') {
  let paired = false;
  let asking = null;
  const pairWith = (partner) => {
    if (paired) return;
    paired = true;
    clearTimeout(asking?.timer);
    const [a, b] = [me.id, partner].sort();
    onPair({ code: `${a}-${b}`, isHost: me.id === a, partner });
  };

  let send;
  let waitingIds = () => [];
  /** Asks the player who has waited longest (not passed over lately); a "yes" pairs us. */
  const tryPair = () => {
    if (paired || asking) return;
    const now = Date.now();
    const partner = waitingIds().find((id) => id !== me.id && !(now - (skip[id] ?? -Infinity) < SKIP_MS));
    if (!partner) return;
    asking = {
      to: partner,
      timer: setTimeout(() => {
        skip[partner] = Date.now();
        asking = null;
        tryPair();
      }, ASK_MS),
    };
    send({ t: 'ask', from: me.id, to: partner });
  };
  const onMessage = (m) => {
    if (m.to !== me.id || paired) return;
    if (m.t === 'ask') {
      // A player who isn't asking someone else says yes (also when both asked each other at once); one waiting for
      // another player's answer says busy, and the asker tries again in a moment.
      if (asking && asking.to !== m.from) return send({ t: 'busy', from: me.id, to: m.from });
      send({ t: 'yes', from: me.id, to: m.from });
      pairWith(m.from);
    } else if (m.t === 'yes' && asking?.to === m.from) pairWith(m.from);
    else if (m.t === 'busy' && asking?.to === m.from) {
      clearTimeout(asking.timer);
      asking = null;
    }
  };

  if (isLocal()) {
    const tabs = new BroadcastChannel(lobby);
    const here = new Map();
    send = (message) => tabs.postMessage(message);
    waitingIds = () => [...here.entries()].sort((p, q) => p[1] - q[1]).map(([id]) => id);
    tabs.onmessage = ({ data }) => {
      if (data.t === 'here') {
        if (!here.has(data.id)) send({ t: 'here', id: me.id, at: here.get(me.id) });
        here.set(data.id, data.at);
        tryPair();
      } else onMessage(data);
    };
    setTimeout(() => {
      here.set(me.id, Date.now());
      onStatus('open');
      send({ t: 'here', id: me.id, at: here.get(me.id) });
    }, 50);
    return { leave: () => tabs.close() };
  }
  const client = new RealtimeClient(`${SERVER_URL}/realtime/v1`, { params: { apikey: API_KEY } });
  const channel = client.channel(`${CHANNEL_PREFIX}${lobby}`, { config: { presence: { key: me.id }, broadcast: { self: false } } });
  send = (message) => channel.send({ type: 'broadcast', event: 'lobby', payload: message }).catch(() => {});
  waitingIds = () =>
    Object.entries(channel.presenceState())
      .map(([id, metas]) => ({ id, at: metas[0]?.at ?? 0 }))
      .sort((p, q) => p.at - q.at || (p.id < q.id ? -1 : 1))
      .map((p) => p.id);
  channel.on('broadcast', { event: 'lobby' }, ({ payload }) => onMessage(payload));
  channel.on('presence', { event: 'sync' }, tryPair);
  channel.subscribe((status) => {
    if (status === 'SUBSCRIBED') {
      onStatus('open');
      channel.track({ at: Date.now() });
    } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') onStatus('failed');
  });
  // Now and then look again, for a player passed over who has woken up.
  const again = setInterval(tryPair, 4000);
  return {
    leave: () => {
      paired = true;
      clearInterval(again);
      clearTimeout(asking?.timer);
      client.removeChannel(channel).catch(() => {});
      client.disconnect();
    },
  };
}

/** Saves a finished match for the weekly arena board; quiet when it fails. */
export const saveArenaResult = (match, name, outcome) => call('slime_arena_result', { p_match: match, p_name: name, p_key: nameKey(), p_outcome: outcome }).catch(() => null);

/** This week's arena board: [{ place, name, points, wins, games }]. */
export const loadArenaBoard = () => call('slime_arena_board', {});

/** Last week's prize, if this player was in the top three and hasn't had it yet: { place } or null. */
export const claimArenaPrize = () => call('slime_arena_prize', { p_key: nameKey() }).catch(() => null);
