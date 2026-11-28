import { useCallback, useEffect, useRef, useState } from 'react';
import { COUNTDOWN_MS, EMOTES, SETTLE_MS, SILENCE_MS, TURNS, TURN_MS, findMatch, joinMatch, newArenaCode, outcomeOf } from './arena.js';

const IDLE = {
  status: 'idle',
  code: null,
  isHost: false,
  foe: null,
  first: null,
  turn: 0,
  isMine: false,
  phase: null,
  turnEndsAt: 0,
  startAt: 0,
  rounds: [],
  totals: { me: 0, foe: 0 },
  outcome: null,
  reason: null,
  problem: null,
  emote: null,
  wantsAgain: false,
  foeWantsAgain: false,
  match: 0,
};
/** A moment between turns to read "Your turn!" before the clock starts. */
const HANDOVER_MS = 1200;

/**
 * A match in the Slime Arena (arena.js has the rules and the messages).
 * status: 'idle' → 'finding' (quick match) or 'connecting' → 'waiting' → 'countdown' → 'playing' → 'done'.
 * While playing, `phase` is 'ready' (the turn is about to start), 'drop' (10 seconds of dropping) or 'settle' (the
 * last merges count), and `isMine` says whose turn it is.
 * @param me { name, hat }
 * @param jar { begin(seed, state), lock(), points() → points this turn, save() → the jar, snapshot() } on my turns
 */
export function useArena(me, jar) {
  const [arena, setArena] = useState(IDLE);
  const live = useRef({ ...IDLE, id: Math.random().toString(36).slice(2, 10), heard: 0, seed: null });
  const link = useRef(null);
  const lobby = useRef(null);
  // The other player's jar during their turn, as last heard (Game.snapshot); the jar view reads it every frame.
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
  const hello = () => send({ t: 'hello', id: live.current.id, name: who.current.name || 'Player', hat: who.current.hat });
  const ownerOf = (turn) => (turn % 2 === 0 ? live.current.first : live.current.first === live.current.id ? live.current.foe?.id : live.current.id);

  /** A turn begins (`state`: the jar handed over, null for the very first turn). */
  const beginTurn = (turn, state) => {
    const isMine = ownerOf(turn) === live.current.id;
    live.current.handed = state;
    foeJar.current = isMine ? null : foeJar.current;
    set({ turn, isMine, phase: 'ready', turnEndsAt: Date.now() + HANDOVER_MS + TURN_MS });
  };

  const finish = (outcome, reason) => {
    if (live.current.status === 'done') return;
    set({ status: 'done', outcome, reason, phase: null });
  };

  /** The end of a turn: its points join the round it belongs to; after the last turn the match is over. */
  const scoreTurn = (turn, points, mine) => {
    const s = live.current;
    const rounds = [...s.rounds];
    const round = Math.floor(turn / 2);
    rounds[round] = { ...(rounds[round] ?? { me: 0, foe: 0 }), [mine ? 'me' : 'foe']: points };
    const totals = { me: s.totals.me + (mine ? points : 0), foe: s.totals.foe + (mine ? 0 : points) };
    set({ rounds, totals });
    if (turn + 1 >= TURNS) finish(outcomeOf(totals.me, totals.foe), 'rounds');
    else beginTurn(turn + 1, mine ? null : s.handedNext);
  };

  const start = (seed, first, delay) => {
    const startAt = Date.now() + delay;
    live.current.seed = seed;
    foeJar.current = null;
    set({ status: 'countdown', startAt, first, turn: 0, rounds: [], totals: { me: 0, foe: 0 }, outcome: null, reason: null, wantsAgain: false, foeWantsAgain: false, match: live.current.match + 1 });
  };

  const onMessage = (m) => {
    const s = live.current;
    s.heard = Date.now();
    if (m.t === 'hello') {
      const isNew = !s.foe;
      if (s.foe && s.foe.id !== m.id) return;
      set({ foe: { id: m.id, name: m.name, hat: m.hat } });
      if (isNew) hello();
      if (s.isHost && isNew && s.status === 'waiting') {
        const seed = `arena-${s.code}-${Date.now()}`;
        const first = Math.random() < 0.5 ? s.id : m.id;
        send({ t: 'start', seed, first });
        start(seed, first, COUNTDOWN_MS);
      }
    } else if (m.t === 'start' && !s.isHost) start(m.seed, m.first, COUNTDOWN_MS);
    else if (m.t === 'live' && s.status === 'playing' && !s.isMine) foeJar.current = m.jar ?? null;
    else if (m.t === 'handoff' && s.status === 'playing' && !s.isMine && m.n === s.turn) {
      // Their turn is over: its points are theirs, and the jar they left is where my turn starts.
      s.handedNext = m.state;
      scoreTurn(m.n, m.points, false);
    } else if (m.t === 'emote' && EMOTES.includes(m.e)) set({ emote: { from: 'foe', e: m.e, id: Date.now() } });
    else if (m.t === 'again') {
      set({ foeWantsAgain: true });
      if (s.isHost && s.wantsAgain) rematch();
    } else if (m.t === 'bye') {
      if (s.status === 'playing' || s.status === 'countdown') finish('win', 'left');
      else set({ foe: null, foeWantsAgain: false });
    }
  };

  const rematch = () => {
    const s = live.current;
    const seed = `arena-${s.code}-${Date.now()}`;
    // Whoever went second last time goes first now.
    const first = s.first === s.id ? s.foe.id : s.id;
    send({ t: 'start', seed, first });
    start(seed, first, COUNTDOWN_MS);
  };

  const leaveQuietly = () => {
    link.current?.leave();
    link.current = null;
    lobby.current?.leave();
    lobby.current = null;
  };

  const connect = (code, isHost) => {
    link.current?.leave();
    set({ status: 'connecting', code, isHost, foe: null, problem: null });
    link.current = joinMatch(code, onMessage, (status) => {
      if (status === 'failed') {
        set({ ...IDLE, problem: 'Couldn’t connect. Check your internet and try again.' });
        leaveQuietly();
      } else if (live.current.status === 'connecting') {
        set({ status: 'waiting' });
        live.current.heard = Date.now();
        hello();
      }
    });
  };

  // The clock: the countdown, my turn's 10 seconds and its settling, my jar sent live, a silent other player.
  useEffect(() => {
    if (arena.status !== 'waiting' && arena.status !== 'countdown' && arena.status !== 'playing') return undefined;
    const timer = setInterval(() => {
      const s = live.current;
      const now = Date.now();
      if (s.status === 'waiting' && !s.foe && now - (s.helloAt ?? 0) > 700) {
        s.helloAt = now;
        hello();
      }
      if (s.status === 'countdown' && now >= s.startAt) {
        set({ status: 'playing' });
        beginTurn(0, null);
      }
      if (s.status !== 'playing') return;
      if (s.isMine) {
        const dropFrom = s.turnEndsAt - TURN_MS;
        if (s.phase === 'ready' && now >= dropFrom) {
          control.current.begin(s.seed, s.handed);
          set({ phase: 'drop' });
        } else if (s.phase === 'drop') {
          send({ t: 'live', jar: control.current.snapshot() });
          if (now >= s.turnEndsAt) {
            control.current.lock();
            set({ phase: 'settle' });
          }
        } else if (s.phase === 'settle') {
          send({ t: 'live', jar: control.current.snapshot() });
          if (now >= s.turnEndsAt + SETTLE_MS) {
            const points = control.current.points();
            const state = control.current.save();
            send({ t: 'handoff', n: s.turn, state, points });
            scoreTurn(s.turn, points, true);
          }
        }
      } else if (s.phase === 'ready' && now >= s.turnEndsAt - TURN_MS) set({ phase: 'drop' });
      else if (s.phase === 'drop' && now >= s.turnEndsAt) set({ phase: 'settle' });
      // Keep saying hello now and then, so a quiet turn still shows I'm here.
      if (now - (s.pingAt ?? 0) > 3000) {
        s.pingAt = now;
        send({ t: 'ping' });
      }
      if (now - s.heard > SILENCE_MS + (s.isMine ? 0 : SETTLE_MS)) finish('win', 'left');
    }, 150);
    return () => clearInterval(timer);
  }, [arena.status]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => leaveQuietly, []);

  return {
    arena,
    foeJar,
    me: live.current.id,
    /** Quick match: wait for anyone else looking, then play them. */
    quick() {
      leaveQuietly();
      set({ ...IDLE, status: 'finding', match: live.current.match });
      lobby.current = findMatch(
        { id: live.current.id },
        ({ code, isHost }) => {
          lobby.current?.leave();
          lobby.current = null;
          connect(code, isHost);
        },
        (status) => status === 'failed' && set({ ...IDLE, problem: 'Couldn’t reach the arena. Check your internet and try again.' }),
      );
    },
    /** Play a friend: open a match with a code to share. */
    host: () => connect(newArenaCode(), true),
    join: (code) => connect(code, false),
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
      send({ t: 'bye' });
      leaveQuietly();
      set({ ...IDLE, match: live.current.match });
    },
  };
}
