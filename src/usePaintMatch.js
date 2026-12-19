import { useCallback, useEffect, useRef, useState } from 'react';
import { ANSWER_MS, CONNECT_MS, COUNTDOWN_MS, SILENCE_MS, findMatch, joinMatch } from './arena.js';
import { BOT_LEVELS, PAINT, botMove, isFever, matchWinner, paintShare, roundWinner, splashTarget } from './paint.js';
import { DANGER_Y, W } from './game/engine.js';
import { track } from './insights.js';

/**
 * A Paint the Jar match (paint.js has the rules), against the computer or a player found online.
 * status: 'idle' → 'finding' → 'connecting' → 'waiting' (online only) → 'countdown' → 'playing' → 'round' → … → 'done'.
 *
 * Online, one phone (the host, pink) runs the jar and the clock; the other (green) shows the host's jar as it's sent
 * (Game.startPuppet) and sends its own aim and taps. Messages on the match's channel, `t`:
 *   hello { id, name, hat, waiting }   who I am (again and again until the match starts)
 *   start { round, wins, in }          host: a round's countdown starts
 *   state { j, left, share }           host: the jar (Game.paintState), the time left and the color share
 *   round { winner, share, wins, done } host: a round ended (and whether the match did)
 *   aim { x } · drop { x } · swap · arm   the guest's hands
 *   again · ping · bye
 * Leaving a match on purpose (or going silent) gives it to the other player.
 */
const IDLE = {
  status: 'idle',
  mode: null,
  level: 'normal',
  mine: 0,
  isHost: true,
  code: null,
  foe: null,
  round: 1,
  wins: [0, 0],
  share: [0.5, 0.5],
  startAt: 0,
  endsAt: 0,
  lastRound: null,
  outcome: null,
  reason: null,
  problem: null,
  wantsAgain: false,
  foeWantsAgain: false,
};
const LOBBY = 'slime-paint-lobby';
/** How often the host sends the jar, and both a sign of life. */
const STATE_MS = 90;
const PING_MS = 2000;
const AIM_MS = 80;
const OFFLINE = 'Couldn’t reach the arena. Check your internet and try again.';

/** Who won the match, from one side: by rounds won. */
function outcomeFor(wins, mine) {
  const winner = matchWinner(wins) ?? (wins[0] === wins[1] ? null : wins[0] > wins[1] ? 0 : 1);
  return winner == null ? 'draw' : winner === mine ? 'win' : 'lose';
}

export function usePaintMatch(me, gameRef) {
  const [match, setMatch] = useState(IDLE);
  const live = useRef({ ...IDLE, id: Math.random().toString(36).slice(2, 10), heard: 0, n: 0, bot: {}, skip: {} });
  const link = useRef(null);
  const lobby = useRef(null);
  const who = useRef(me);
  useEffect(() => {
    who.current = me;
  });

  const set = useCallback((patch) => {
    Object.assign(live.current, patch);
    setMatch((now) => ({ ...now, ...patch }));
  }, []);
  const send = (message) => link.current?.send(message);
  const game = () => gameRef.current;
  const isOnline = () => live.current.mode === 'online';
  const hello = () => send({ t: 'hello', id: live.current.id, name: who.current.name || 'Player', hat: who.current.hat, waiting: live.current.status === 'waiting' });

  const leaveQuietly = () => {
    link.current?.leave();
    link.current = null;
    lobby.current?.leave();
    lobby.current = null;
  };

  const finish = (outcome, reason) => {
    if (live.current.status === 'done') return;
    game().locked = true;
    track('paint_end', `${live.current.mode}-${outcome}-${reason}`);
    set({ status: 'done', outcome, reason });
  };

  /** Host: a round's countdown starts (and the other phone is told). */
  const beginRound = (round, wins = live.current.wins) => {
    game().locked = true;
    game().startPaint({ me: live.current.mine, record: isOnline() });
    const startAt = Date.now() + COUNTDOWN_MS;
    set({ status: 'countdown', round, wins, startAt, lastRound: null });
    if (isOnline()) send({ t: 'start', round, wins, in: COUNTDOWN_MS });
  };

  const newMatch = () => {
    live.current.n++;
    set({ outcome: null, reason: null, wantsAgain: false, foeWantsAgain: false, share: [0.5, 0.5] });
    beginRound(1, [0, 0]);
  };

  /** A round's result, on both phones; the host starts the next one a moment later. */
  const showRound = ({ winner, share, wins, done }) => {
    game().locked = true;
    set({ status: 'round', lastRound: { winner, share }, wins, share });
    live.current.nextAt = Date.now() + PAINT.nextRoundMs;
    if (done) finish(outcomeFor(wins, live.current.mine), 'rounds');
  };

  const endRound = () => {
    const s = live.current;
    const share = paintShare(game().paintPieces());
    const winner = roundWinner(share);
    const wins = winner == null ? s.wins : s.wins.map((w, i) => (i === winner ? w + 1 : w));
    const result = { winner, share, wins, done: matchWinner(wins) != null || s.round >= PAINT.maxRounds };
    if (isOnline()) send({ t: 'round', ...result });
    showRound(result);
  };

  /** The computer's hands: it looks, picks a drop (or a Paint Splash), slides there and lets go. */
  const botStep = (now, left) => {
    const s = live.current;
    const g = game();
    const owner = 1 - s.mine;
    const level = BOT_LEVELS[s.level] ?? BOT_LEVELS.normal;
    const bot = s.bot;
    if (now < bot.nextAt) return;
    if (!bot.plan) {
      const pieces = g.paintPieces();
      if (g.paint.meter[owner] >= PAINT.splashFull) {
        const target = splashTarget(pieces, owner);
        if (target.gain > 2500 || left < PAINT.feverMs) {
          g.paintArm(owner);
          bot.plan = { x: target.x };
        }
      }
      if (!bot.plan) {
        const move = botMove(pieces, g.paint.next[owner], (tier) => g.radius(tier), owner, { lineY: DANGER_Y, width: W, slip: level.slip });
        if (move.swap) g.paintSwap(owner);
        bot.plan = { x: move.x };
      }
      g.paintAim(owner, bot.plan.x);
      bot.dropAt = now + 380;
    }
    if (now >= bot.dropAt && g.paintDrop(owner)) {
      bot.plan = null;
      bot.nextAt = now + level.gapMs * (0.8 + Math.random() * 0.4) * (isFever(left) ? 0.7 : 1);
    }
  };

  const onMessage = (m) => {
    const s = live.current;
    s.heard = Date.now();
    const g = game();
    if (m.t === 'hello') {
      if (s.foe && s.foe.id !== m.id) return;
      const isNew = !s.foe;
      set({ foe: { id: m.id, name: String(m.name || 'Player').slice(0, 20), hat: m.hat } });
      if (isNew) hello();
      if (s.isHost && s.status === 'waiting') newMatch();
      else if (s.isHost && m.waiting && s.status === 'countdown') send({ t: 'start', round: s.round, wins: s.wins, in: Math.max(0, s.startAt - Date.now()) });
    } else if (m.t === 'start' && !s.isHost) {
      if (m.round === 1 && s.status === 'done') {
        s.n++;
        set({ outcome: null, reason: null, wantsAgain: false, foeWantsAgain: false });
      }
      if (s.status !== 'done') {
        g.locked = true;
        g.startPuppet(s.mine);
      }
      if (s.status !== 'done') set({ status: 'countdown', round: m.round, wins: m.wins, startAt: Date.now() + (m.in ?? COUNTDOWN_MS), lastRound: null });
    } else if (m.t === 'state' && !s.isHost && s.status === 'playing') {
      g.applyPaintState(m.j);
      const endsAt = Date.now() + m.left;
      if (Math.abs(endsAt - s.endsAt) > 300) set({ endsAt });
      if (Math.abs(m.share[0] - s.share[0]) > 0.004) set({ share: m.share });
    } else if (m.t === 'round' && !s.isHost && (s.status === 'playing' || s.status === 'countdown')) showRound(m);
    else if (s.isHost && s.status === 'playing' && !g.locked) {
      // The guest's hands (green).
      const owner = 1 - s.mine;
      const x = Number(m.x);
      if (m.t === 'aim' && Number.isFinite(x)) g.paintAim(owner, x);
      else if (m.t === 'drop' && Number.isFinite(x)) g.paintDrop(owner, x);
      else if (m.t === 'swap') g.paintSwap(owner);
      else if (m.t === 'arm') g.paintArm(owner);
    }
    if (m.t === 'again') {
      set({ foeWantsAgain: true });
      if (s.isHost && s.wantsAgain && s.status === 'done') newMatch();
    } else if (m.t === 'bye') {
      if (s.status === 'countdown' || s.status === 'playing' || s.status === 'round') finish('win', 'left');
      else set({ foeWantsAgain: false, foe: s.status === 'done' ? s.foe : null, foeLeft: true });
    }
  };

  const connect = (code, isHost) => {
    link.current?.leave();
    live.current.connectAt = Date.now();
    set({ status: 'connecting', code, isHost, mine: isHost ? 0 : 1, foe: null, problem: null, foeLeft: false });
    link.current = joinMatch(`paint-${code}`, onMessage, (status) => {
      if (status === 'failed') {
        leaveQuietly();
        set({ ...IDLE, problem: OFFLINE });
      } else if (live.current.status === 'connecting') {
        live.current.heard = Date.now();
        live.current.connectAt = Date.now();
        set({ status: 'waiting' });
        hello();
      }
    });
  };

  function findAgain() {
    leaveQuietly();
    set({ ...IDLE, mode: 'online', status: 'finding' });
    lobby.current = findMatch(
      { id: live.current.id },
      ({ code, isHost, partner }) => {
        lobby.current?.leave();
        lobby.current = null;
        live.current.partner = partner;
        connect(code, isHost);
      },
      (status) => status === 'failed' && set({ ...IDLE, problem: OFFLINE }),
      live.current.skip,
      LOBBY,
    );
  }

  // The clock: countdowns, the round's time, the computer's hands, the host's jar sent out, signs of life.
  useEffect(() => {
    if (!['connecting', 'waiting', 'countdown', 'playing', 'round'].includes(match.status)) return undefined;
    const timer = setInterval(() => {
      const s = live.current;
      const g = game();
      const now = Date.now();
      if (s.status === 'connecting' && now - s.connectAt > CONNECT_MS) {
        leaveQuietly();
        set({ ...IDLE, problem: OFFLINE });
        return;
      }
      if (s.status === 'waiting') {
        if (!s.foe && now - s.connectAt > ANSWER_MS) {
          // The player found never answered: look again, passing them over.
          s.skip[s.partner] = now;
          findAgain();
          return;
        }
        if (now - (s.helloAt ?? 0) > 700) {
          s.helloAt = now;
          hello();
        }
        return;
      }
      if (s.status === 'connecting') return;
      if (isOnline()) {
        if (now - (s.pingAt ?? 0) > PING_MS) {
          s.pingAt = now;
          send({ t: 'ping' });
        }
        if (now - s.heard > SILENCE_MS) {
          finish('win', 'left');
          return;
        }
      }
      if (s.status === 'countdown' && now >= s.startAt) {
        s.bot = { nextAt: now + 900 };
        set({ status: 'playing', endsAt: now + PAINT.roundMs, share: [0.5, 0.5] });
        g.locked = false;
        return;
      }
      if (s.status === 'round' && s.isHost && now >= s.nextAt) {
        beginRound(s.round + 1);
        return;
      }
      if (s.status !== 'playing' || !s.isHost) return;
      const left = s.endsAt - now;
      g.setFever(isFever(left));
      if (s.mode === 'bot') botStep(now, left);
      const share = paintShare(g.paintPieces());
      if (Math.abs(share[0] - s.share[0]) > 0.004) set({ share });
      if (isOnline() && now - (s.stateAt ?? 0) >= STATE_MS) {
        s.stateAt = now;
        send({ t: 'state', j: g.paintState(), left: Math.max(0, left), share });
      }
      if (left <= 0) endRound();
    }, 30);
    return () => clearInterval(timer);
  }, [match.status]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => leaveQuietly, []);

  const isInMatch = () => ['countdown', 'playing', 'round'].includes(live.current.status);
  /** My hands: on the host straight into the jar, on the guest also sent over. */
  const hands = (local, message) => {
    const s = live.current;
    if (s.status !== 'playing') return false;
    if (s.isHost) return local();
    if (message.t === 'aim') {
      local();
      const now = Date.now();
      if (now - (s.aimAt ?? 0) < AIM_MS) return true;
      s.aimAt = now;
    }
    send(message);
    return true;
  };

  return {
    match,
    /** Play the computer at a level of BOT_LEVELS. */
    playBot(level) {
      leaveQuietly();
      track('paint', `bot_${level}`);
      live.current.n++;
      set({ ...IDLE, mode: 'bot', level, foe: { name: 'Computer', bot: true } });
      beginRound(1, [0, 0]);
    },
    /** Find anyone else looking for a Paint the Jar match. */
    quick() {
      track('paint', 'quick');
      live.current.skip = {};
      findAgain();
    },
    aim: (x) => hands(() => game().paintAim(live.current.mine, x), { t: 'aim', x: Math.round(x) }),
    drop(x) {
      if (!live.current.isHost) game().paintAim(live.current.mine, x);
      return hands(() => game().paintDrop(live.current.mine, x), { t: 'drop', x: Math.round(x) });
    },
    swap: () => hands(() => game().paintSwap(live.current.mine), { t: 'swap' }),
    arm: () => hands(() => game().paintArm(live.current.mine), { t: 'arm' }),
    /** Another match: the computer at once; online once both want it. */
    again() {
      const s = live.current;
      if (s.mode === 'bot') return newMatch();
      set({ wantsAgain: true });
      send({ t: 'again' });
      if (s.isHost && s.foeWantsAgain) newMatch();
    },
    /** Leave: in the middle of a match it's lost (online, the other player wins). */
    quit() {
      const wasIn = isInMatch();
      if (isOnline()) send({ t: 'bye' });
      leaveQuietly();
      game().locked = true;
      if (wasIn) finish('lose', 'quit');
      else set({ ...IDLE });
    },
    /** Back to the menu after a match (or from looking). */
    close() {
      if (isOnline()) send({ t: 'bye' });
      leaveQuietly();
      game().locked = true;
      set({ ...IDLE });
    },
    matchId: () => `paint-${live.current.code}-${live.current.n}`,
  };
}
