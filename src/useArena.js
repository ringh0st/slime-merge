import { useCallback, useEffect, useRef, useState } from 'react';
import { ANSWER_MS, CONNECT_MS, COUNTDOWN_MS, EMOTES, FEVER_MS, SILENCE_MS, WARN_MS, findMatch, joinMatch, meetRocks, newArenaCode, rocksFor } from './arena.js';
import { bucket, track, trackOnce } from './insights.js';

/** How long a friend who typed a code waits to hear the host. */
const JOIN_WAIT_MS = 30000;

const IDLE = {
  status: 'idle',
  code: null,
  isHost: false,
  foe: null,
  startAt: 0,
  scores: { me: 0, foe: 0 },
  // Rocks on their way to my jar, and when they land; rocks I threw and knocked back, for the screen.
  incoming: 0,
  landsAt: 0,
  thrown: 0,
  knocked: 0,
  outcome: null,
  reason: null,
  problem: null,
  emote: null,
  wantsAgain: false,
  foeWantsAgain: false,
  match: 0,
};
/** The most rocks a real game can throw: at once (a King in a fever with a combo), and within a few seconds. */
const MAX_ROCKS_AT_ONCE = 10;
const MAX_ROCKS_PER_WINDOW = 16;
const ROCK_WINDOW_MS = 10000;
/** How often my jar's picture and score go to the other player. */
const LIVE_MS = 200;

/**
 * A match in the Slime Arena: Slime Attack (arena.js has the rules and the messages).
 * status: 'idle' → 'finding' (quick match) or 'connecting' → 'waiting' → 'countdown' → 'playing' → 'done'.
 * @param me { name, hat }
 * @param jar { begin(seed), stop(), rocks(n), score(), snapshot() }: my own jar, which calls `merged(tier, combo)`
 *   on every merge and `overflowed()` when it overflows (the hook's returned functions)
 */
export function useArena(me, jar) {
  const [arena, setArena] = useState(IDLE);
  const live = useRef({ ...IDLE, id: Math.random().toString(36).slice(2, 10), heard: 0, seed: null });
  const link = useRef(null);
  const lobby = useRef(null);
  // The other player's jar, as last heard (Game.snapshot); the small jar reads it every frame.
  const foeJar = useRef(null);
  const who = useRef(me);
  const control = useRef(jar);
  useEffect(() => {
    who.current = me;
    control.current = jar;
  });

  const set = useCallback((patch) => {
    Object.assign(live.current, patch);
    setArena((now) => ({ ...now, ...patch }));
  }, []);

  const send = (message) => link.current?.send(message);
  // `waiting`: I haven't been told to start yet (so the host sends the start again if it was lost).
  const hello = () => send({ t: 'hello', id: live.current.id, name: who.current.name || 'Player', hat: who.current.hat, waiting: live.current.status === 'waiting' });

  const finish = (outcome, reason) => {
    if (live.current.status === 'done') return;
    control.current.stop();
    // Anonymous counts for the owner's Insights: how matches end, and how long they last.
    if (live.current.status === 'playing') {
      track('arena_end', `${outcome}-${reason}`);
      track('arena_min', bucket((Date.now() - live.current.startAt) / 60000, [1, 2, 3, 5]));
    }
    set({ status: 'done', outcome, reason, incoming: 0 });
  };

  const start = (seed, delay) => {
    const startAt = Date.now() + delay;
    live.current.seed = seed;
    foeJar.current = null;
    set({ status: 'countdown', startAt, scores: { me: 0, foe: 0 }, incoming: 0, landsAt: 0, thrown: 0, knocked: 0, outcome: null, reason: null, wantsAgain: false, foeWantsAgain: false, match: live.current.match + 1 });
  };

  const onMessage = (m) => {
    const s = live.current;
    s.heard = Date.now();
    if (m.t === 'hello') {
      const isNew = !s.foe;
      if (s.foe && s.foe.id !== m.id) return;
      set({ foe: { id: m.id, name: m.name, hat: m.hat } });
      if (isNew) hello();
      if (s.isHost) hostStart(m.waiting);
    } else if (m.t === 'start' && !s.isHost && (s.status === 'waiting' || s.status === 'connecting' || s.status === 'done')) start(m.seed, m.in ?? COUNTDOWN_MS);
    else if (m.t === 'live' && s.status === 'playing') {
      foeJar.current = m.jar ?? null;
      if (typeof m.score === 'number') set({ scores: { ...s.scores, foe: m.score } });
    } else if (m.t === 'attack' && s.status === 'playing' && m.n > 0) {
      // Rocks thrown at me: they land after a warning (a new throw doesn't push back ones already on the way). Only
      // as many as a real game can throw (owner: "faking an Arena win"): at most a King's worth at once (5, 10 in a
      // fever) and 16 in any 10 seconds, so a doctored game can't bury my jar.
      const now = Date.now();
      s.thrownAtMe = (s.thrownAtMe ?? []).filter((t) => now - t.at < ROCK_WINDOW_MS);
      const room = Math.max(0, MAX_ROCKS_PER_WINDOW - s.thrownAtMe.reduce((sum, t) => sum + t.n, 0));
      const n = Math.min(Math.floor(Number(m.n)) || 0, MAX_ROCKS_AT_ONCE, room);
      if (n < 1) return;
      s.thrownAtMe.push({ at: now, n });
      set({ incoming: s.incoming + n, landsAt: s.incoming ? s.landsAt : now + WARN_MS });
    } else if (m.t === 'over' && (s.status === 'playing' || s.status === 'countdown')) {
      set({ scores: { ...s.scores, foe: m.score ?? s.scores.foe } });
      finish('win', 'overflow');
    } else if (m.t === 'emote' && EMOTES.includes(m.e)) set({ emote: { from: 'foe', e: m.e, id: Date.now() } });
    else if (m.t === 'again') {
      set({ foeWantsAgain: true });
      if (s.isHost && s.wantsAgain) rematch();
    } else if (m.t === 'bye') {
      if (s.status === 'playing' || s.status === 'countdown') finish('win', 'left');
      else set({ foe: null, foeWantsAgain: false });
    }
  };

  /**
   * The host starts the match once it's connected and has heard the other player, in whichever order those come
   * (a hello heard a moment before the channel said it was open used to leave both on "Found a player!" for ever).
   * A player still waiting after the start was sent gets it again, with the time left to the start.
   */
  const hostStart = (foeWaiting) => {
    const s = live.current;
    if (!s.foe) return;
    if (s.status === 'waiting') {
      const seed = `arena-${s.code}-${Date.now()}`;
      s.started = { seed };
      send({ t: 'start', seed, in: COUNTDOWN_MS });
      start(seed, COUNTDOWN_MS);
    } else if (foeWaiting && s.status === 'countdown' && s.started) send({ t: 'start', ...s.started, in: Math.max(0, s.startAt - Date.now()) });
  };

  const rematch = () => {
    const s = live.current;
    const seed = `arena-${s.code}-${Date.now()}`;
    s.started = { seed };
    send({ t: 'start', seed, in: COUNTDOWN_MS });
    start(seed, COUNTDOWN_MS);
  };

  /** My jar made a merge: big ones throw rocks, which first knock back rocks on their way to me. */
  const merged = (tier, combo) => {
    const s = live.current;
    if (s.status !== 'playing') return;
    const n = rocksFor(tier, combo, Date.now() - s.startAt > FEVER_MS);
    if (!n) return;
    const met = meetRocks(s.incoming, n);
    if (met.thrown) send({ t: 'attack', n: met.thrown });
    set({ incoming: met.incoming, landsAt: met.incoming ? s.landsAt : 0, thrown: s.thrown + met.thrown, knocked: s.knocked + met.knocked, lastThrow: { n: met.thrown, knocked: met.knocked, id: Date.now() } });
  };

  /** My jar overflowed: I lose. */
  const overflowed = () => {
    const s = live.current;
    if (s.status !== 'playing') return;
    send({ t: 'over', score: control.current.score() });
    set({ scores: { ...s.scores, me: control.current.score() } });
    finish('lose', 'overflow');
  };

  const leaveQuietly = () => {
    link.current?.leave();
    link.current = null;
    lobby.current?.leave();
    lobby.current = null;
  };

  const connect = (code, isHost, partner = null) => {
    link.current?.leave();
    // `partner`: the quick match's other player, passed over next time if they never answer.
    live.current.connectAt = Date.now();
    live.current.partner = partner;
    set({ status: 'connecting', code, isHost, foe: null, problem: null });
    link.current = joinMatch(code, onMessage, (status) => {
      if (status === 'failed') {
        set({ ...IDLE, problem: 'Couldn’t connect. Check your internet and try again.' });
        leaveQuietly();
      } else if (live.current.status === 'connecting') {
        set({ status: 'waiting' });
        live.current.heard = Date.now();
        live.current.connectAt = Date.now();
        hello();
        if (live.current.isHost) hostStart(false);
      }
    });
  };

  // The clock: the countdown, rocks landing, my jar sent live, a silent other player.
  useEffect(() => {
    if (arena.status !== 'connecting' && arena.status !== 'waiting' && arena.status !== 'countdown' && arena.status !== 'playing') return undefined;
    const timer = setInterval(() => {
      const s = live.current;
      const now = Date.now();
      // Joining that takes too long ends with a clear word instead of "Joining…" for ever.
      if (s.status === 'connecting' && now - s.connectAt > CONNECT_MS) {
        leaveQuietly();
        set({ ...IDLE, match: s.match, problem: 'Couldn’t reach the arena. Check your internet and try again.' });
        return;
      }
      // A friend joining by code waits longer than a quick match (the host may be busy sending the code).
      if (s.status === 'waiting' && !s.foe && now - s.connectAt > (s.partner || s.isHost ? ANSWER_MS : JOIN_WAIT_MS)) {
        if (s.partner) {
          // A quick match whose other player never answered: look again, passing them over.
          s.skip = { ...s.skip, [s.partner]: Date.now() };
          findAgain();
        } else if (!s.isHost) {
          leaveQuietly();
          set({ ...IDLE, match: s.match, problem: 'Nobody is waiting with that code. Check it with your friend and try again.' });
        }
        return;
      }
      // Saying hello until the match starts (not only until the other player is heard: their start may be lost).
      if (s.status === 'waiting' && (!s.foe || !s.isHost) && now - (s.helloAt ?? 0) > 700) {
        s.helloAt = now;
        hello();
      }
      if (s.status === 'countdown' && now >= s.startAt) {
        track('arena', s.partner ? 'match_quick' : 'match_code');
        trackOnce('arena_match');
        set({ status: 'playing' });
        control.current.begin(s.seed);
      }
      if (s.status !== 'playing') return;
      if (s.incoming && now >= s.landsAt) {
        control.current.rocks(s.incoming);
        set({ incoming: 0, landsAt: 0 });
      }
      if (now - (s.liveAt ?? 0) > LIVE_MS) {
        s.liveAt = now;
        const score = control.current.score();
        send({ t: 'live', jar: control.current.snapshot(), score });
        if (score !== s.scores.me) set({ scores: { ...s.scores, me: score } });
      }
      if (now - s.heard > SILENCE_MS) finish('win', 'left');
    }, 100);
    return () => clearInterval(timer);
  }, [arena.status]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Waits in the quick-match lobby (again), passing over players who didn't answer (`skip`). */
  function findAgain() {
    leaveQuietly();
    set({ ...IDLE, status: 'finding', match: live.current.match });
    lobby.current = findMatch(
      { id: live.current.id },
      ({ code, isHost, partner }) => {
        lobby.current?.leave();
        lobby.current = null;
        connect(code, isHost, partner);
      },
      (status) => status === 'failed' && set({ ...IDLE, problem: 'Couldn’t reach the arena. Check your internet and try again.' }),
      live.current.skip ?? {},
    );
  }

  // A phone put down or switched to another app (to send the code, say) loses its connection while asleep. Coming
  // back, a player still looking or waiting for the other player joins again at once.
  useEffect(() => {
    const onShow = () => {
      if (document.visibilityState !== 'visible') return;
      const s = live.current;
      if (s.status === 'finding') findAgain();
      else if (s.status === 'waiting' && !s.foe) connect(s.code, s.isHost, s.partner);
    };
    document.addEventListener('visibilitychange', onShow);
    return () => document.removeEventListener('visibilitychange', onShow);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => leaveQuietly, []);

  return {
    arena,
    foeJar,
    me: live.current.id,
    merged,
    overflowed,
    /** Quick match: wait for anyone else looking, then play them. */
    quick() {
      track('arena', 'quick');
      live.current.skip = {};
      findAgain();
    },
    /** Play a friend: open a match with a code to share. */
    host: () => {
      track('arena', 'friend_code');
      connect(newArenaCode(), true);
    },
    join: (code) => {
      track('arena', 'join_code');
      connect(code, false);
    },
    emote(e) {
      send({ t: 'emote', e });
      set({ emote: { from: 'me', e, id: Date.now() } });
    },
    again() {
      set({ wantsAgain: true });
      send({ t: 'again' });
      if (live.current.isHost && live.current.foeWantsAgain) rematch();
    },
    leave() {
      // The goodbye goes out before the line closes (closing at once could lose it: the other player then waited for
      // the silence to tell them they'd won).
      send({ t: 'bye' });
      const line = link.current;
      link.current = null;
      setTimeout(() => line?.leave(), 1500);
      leaveQuietly();
      set({ ...IDLE, match: live.current.match });
    },
  };
}
