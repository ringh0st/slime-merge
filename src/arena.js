// The Slime Arena (owner's design): two players share one jar and take turns. A turn is 10 seconds: drop as many
// slimes as you like, and every point from merges in your turn (and the moment after, while they settle) is yours.
// Five turns each; the higher total wins. The jar never overflows: it grows (Game.growJar), so a match always lasts
// its five rounds. Players meet by a quick match (anyone waiting) or a five-digit code.
//
// Nothing about a match is stored while it's played: the two games talk through a Supabase Realtime channel, and
// whoever's turn it is runs the jar and sends it to the other, who watches it live. Messages have a type `t`:
//   hello   { id, name, hat }            who I am (sent on joining, and again in answer)
//   start   { seed, first }              the host: the jar's seed and who plays first (an id)
//   live    { jar, score }               the player whose turn it is: their jar now (Game.snapshot), 6 times a second
//   handoff { n, state, points }         the end of turn n: the jar (Game.serialize) and the points it brought
//   emote   { e }                        a quick reaction (one of EMOTES)
//   again   {}                           I want another match
//   ping    {}                           I'm still here (every few seconds)
//   bye     {}                           I left
// The result is saved on the server (supabase/slime_records.sql, slime_arena_*) for the weekly arena board.
import { RealtimeClient } from '@supabase/realtime-js';
import { API_KEY, SERVER_URL, call, nameKey } from './records.js';

export const TURN_MS = 10000;
/** After a turn's 10 seconds, its merges settle for this long and still count for that player. */
export const SETTLE_MS = 1800;
export const ROUNDS = 5;
export const TURNS = ROUNDS * 2;
export const COUNTDOWN_MS = 3000;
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
  const channel = client.channel(`slime-arena-${code}`, { config: { broadcast: { self: false } } });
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
 * @param skip { [id]: when it was passed over } @returns {{ leave() }}; `onPair({ code, isHost, partner })` once paired.
 */
export function findMatch(me, onPair, onStatus, skip = {}) {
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
    const tabs = new BroadcastChannel('slime-arena-lobby');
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
  const channel = client.channel('slime-arena-lobby', { config: { presence: { key: me.id }, broadcast: { self: false } } });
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
