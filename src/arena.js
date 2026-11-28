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

/**
 * Quick match: waits in the arena's lobby with everyone else looking for a match. Players there are paired in the
 * order they came (first with second, third with fourth…); each pair's match code comes from their two ids, so both
 * find it without a word. @returns {{ leave() }}; `onPair({ code, isHost })` once paired.
 */
export function findMatch(me, onPair, onStatus, skip = []) {
  if (isLocal()) {
    // Two local tabs: the first to look waits, the second pairs with it.
    const tabs = new BroadcastChannel('slime-arena-lobby');
    let paired = false;
    tabs.onmessage = (event) => {
      if (paired || event.data.id === me.id || skip.includes(event.data.id)) return;
      paired = true;
      const [a, b] = [me.id, event.data.id].sort();
      if (event.data.t === 'looking') tabs.postMessage({ t: 'looking', id: me.id });
      onPair({ code: `${a}-${b}`, isHost: me.id === a, partner: event.data.id });
    };
    setTimeout(() => {
      onStatus('open');
      tabs.postMessage({ t: 'looking', id: me.id });
    }, 50);
    return { leave: () => tabs.close() };
  }
  const client = new RealtimeClient(`${SERVER_URL}/realtime/v1`, { params: { apikey: API_KEY } });
  const channel = client.channel('slime-arena-lobby', { config: { presence: { key: me.id } } });
  let paired = false;
  channel.on('presence', { event: 'sync' }, () => {
    if (paired) return;
    // Players who didn't answer before (`skip`: a tab left open in the background, say) are passed over.
    const waiting = Object.entries(channel.presenceState())
      .filter(([id]) => !skip.includes(id))
      .map(([id, metas]) => ({ id, at: metas[0]?.at ?? 0 }))
      .sort((p, q) => p.at - q.at || (p.id < q.id ? -1 : 1));
    const mine = waiting.findIndex((p) => p.id === me.id);
    const partner = mine < 0 ? null : waiting[mine % 2 === 0 ? mine + 1 : mine - 1];
    if (!partner) return;
    paired = true;
    const [a, b] = [me.id, partner.id].sort();
    onPair({ code: `${a}-${b}`, isHost: me.id === a, partner: partner.id });
  });
  channel.subscribe((status) => {
    if (status === 'SUBSCRIBED') {
      onStatus('open');
      channel.track({ at: Date.now() });
    } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') onStatus('failed');
  });
  return {
    leave: () => {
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
