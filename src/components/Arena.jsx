import { useEffect, useRef, useState } from 'react';
import SlimeIcon from './SlimeIcon.jsx';
import GooIcon from './GooIcon.jsx';
import GhostJar from './GhostJar.jsx';
import RecordList from './RecordList.jsx';
import { Game, W, H, DANGER_Y } from '../game/engine.js';
import { JARS } from '../game/jars.js';
import { useArena } from '../useArena.js';
import { ARENA_POINTS, EMOTES, ROUNDS, TURN_MS, WIN_GOO, loadArenaBoard, tidyArenaCode } from '../arena.js';
import { sfx } from '../game/audio.js';

/** The arena's jar: as big as fits under the scores, at most the usual jar. */
function jarSize() {
  const s = Math.max(0.5, Math.min((Math.min(window.innerWidth, 480) - 24) / W, (window.innerHeight - 250) / H, 1));
  return { w: Math.round(W * s), h: Math.round(H * s) };
}

const HEADLINES = { win: 'You win!', draw: 'A draw!' };

/**
 * The Slime Arena (arena.js): find a player or play a friend with a code, then take turns in one shared jar, ten
 * seconds a turn, five rounds. On my turns the jar is a game of my own; on theirs I watch theirs live (GhostJar).
 * @param onResult called once per finished match: { outcome, points, match }
 * @param onMatch called with true while a match is on, false otherwise
 */
export default function Arena({ me, onResult, onMatch, onClose }) {
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const startScore = useRef(0);
  const [size, setSize] = useState(jarSize);
  const [typed, setTyped] = useState('');
  const [problem, setProblem] = useState(null);
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [liveScore, setLiveScore] = useState(0);

  const api = useArena(me, {
    begin(seed, state) {
      const game = gameRef.current;
      game.locked = false;
      if (state) game.restore(state, seed);
      else game.start(seed, { heats: true });
      startScore.current = game.score;
      setLiveScore(0);
      sfx.discover();
    },
    lock() {
      gameRef.current.locked = true;
    },
    points: () => gameRef.current.score - startScore.current,
    save: () => gameRef.current.serialize(),
    snapshot: () => gameRef.current.snapshot(),
  });
  const { arena, foeJar } = api;

  // The arena's own game: the classic jar, never overflowing (it grows), no twist.
  useEffect(() => {
    const game = new Game(canvasRef.current, { onScore: (score) => setLiveScore(score - startScore.current) });
    game.arena = true;
    game.locked = true;
    game.setTwist(null);
    game.setJar(JARS[0]);
    game.setHat(me.hat);
    gameRef.current = game;
    const fit = () => {
      const next = jarSize();
      setSize(next);
      game.resize(next.w, next.h, Math.min(window.devicePixelRatio || 1, 2.5));
    };
    fit();
    window.addEventListener('resize', fit);
    return () => {
      window.removeEventListener('resize', fit);
      game.destroy();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // The page around tells when a match is on (it hides the tab bar then).
  const inMatch = arena.status === 'countdown' || arena.status === 'playing';
  useEffect(() => {
    onMatch?.(inMatch);
  }, [inMatch]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => onMatch?.(false), []); // eslint-disable-line react-hooks/exhaustive-deps

  // A clock for the turn bar and the countdown.
  useEffect(() => {
    if (arena.status !== 'countdown' && arena.status !== 'playing') return undefined;
    const timer = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(timer);
  }, [arena.status]);

  // A finished match is reported once (goo, level points and the weekly board are App's).
  const reported = useRef(0);
  useEffect(() => {
    if (arena.status !== 'done' || reported.current === arena.match) return;
    reported.current = arena.match;
    sfx[arena.outcome === 'win' ? 'discover' : 'click']?.();
    onResult({ outcome: arena.outcome, points: arena.totals.me, match: `${arena.code}-${arena.match}` });
  }, [arena.status, arena.match]); // eslint-disable-line react-hooks/exhaustive-deps

  const toJarX = (event) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return ((event.clientX - rect.left) / rect.width) * W;
  };
  const canDrop = arena.status === 'playing' && arena.isMine && arena.phase === 'drop';

  const join = (event) => {
    event.preventDefault();
    const code = tidyArenaCode(typed);
    if (!code) return setProblem('A code is five numbers.');
    setProblem(null);
    api.join(code);
  };
  const share = async () => {
    const text = `Play me in the Slime Arena! Open Slime Merge, tap Arena, then Join and type ${arena.code}\n${window.location.href.split('#')[0].split('?')[0]}`;
    try {
      if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        setCopied(true);
      }
    } catch {
      /* the share sheet was closed */
    }
  };

  const foeName = arena.foe?.name ?? 'Player';
  // Quick match with nobody free: after a while, offer to play a friend with a code instead (round 5: a child
  // could wait on "Finding a player…" for ever).
  const [isLongSearch, setIsLongSearch] = useState(false);
  useEffect(() => {
    setIsLongSearch(false);
    if (arena.status !== 'finding') return undefined;
    const timer = setTimeout(() => setIsLongSearch(true), 15000);
    return () => clearTimeout(timer);
  }, [arena.status]);
  const isMatch = arena.status === 'playing' || arena.status === 'countdown';
  const round = Math.min(ROUNDS, Math.floor(arena.turn / 2) + 1);
  const left = Math.max(0, arena.turnEndsAt - now);
  const share10 = arena.phase === 'drop' ? Math.min(1, left / TURN_MS) : arena.phase === 'ready' ? 1 : 0;

  return (
    <div className={`arena ${isMatch ? 'in-match' : ''}`}>
      {/* The scoreboard during a match: both players, their totals, the round dots */}
      {(isMatch || arena.status === 'done') && arena.foe && (
        <div className="arena-board">
          <span className={`arena-side ${arena.isMine && isMatch ? 'active' : ''}`}>
            <SlimeIcon tier={5} hat={me.hat} size={38} />
            <span>
              <small>{me.name || 'You'}</small>
              <b>{(arena.totals.me + (arena.isMine && arena.phase !== 'ready' && isMatch ? liveScore : 0)).toLocaleString()}</b>
            </span>
          </span>
          <span className="arena-rounds" aria-label={`Round ${round} of ${ROUNDS}`}>
            {Array.from({ length: ROUNDS }, (_, i) => (
              <i key={i} className={i < round - (isMatch ? 1 : 0) || arena.status === 'done' ? 'done' : i === round - 1 ? 'now' : ''} />
            ))}
          </span>
          <span className={`arena-side foe ${!arena.isMine && isMatch ? 'active' : ''}`}>
            <span>
              <small>{foeName}</small>
              <b>{arena.totals.foe.toLocaleString()}</b>
            </span>
            <SlimeIcon tier={3} hat={arena.foe.hat} size={38} />
          </span>
        </div>
      )}

      {/* Whose turn, and the turn's clock */}
      {arena.status === 'playing' && (
        <div className={`arena-turn ${arena.isMine ? 'mine' : ''}`} role="status">
          <b>{arena.phase === 'settle' ? 'Time!' : arena.isMine ? (arena.phase === 'ready' ? 'Your turn!' : 'Drop!') : `${foeName}’s turn`}</b>
          {arena.phase === 'drop' && <span className="arena-secs">{Math.ceil(left / 1000)}</span>}
          <span className="arena-clock" aria-hidden="true">
            <i style={{ width: `${share10 * 100}%` }} />
          </span>
        </div>
      )}

      {/* The shared jar: mine on my turns, theirs (live) on theirs */}
      <div className="arena-jar jar" style={{ width: size.w, height: size.h, display: isMatch ? 'block' : 'none' }}>
        <canvas
          ref={canvasRef}
          style={{ width: size.w, height: size.h, display: arena.isMine ? 'block' : 'none', touchAction: 'none' }}
          onPointerDown={(event) => canDrop && gameRef.current.setAim(toJarX(event))}
          onPointerMove={(event) => canDrop && gameRef.current.setAim(toJarX(event))}
          onPointerUp={(event) => {
            if (!canDrop) return;
            gameRef.current.setAim(toJarX(event));
            gameRef.current.drop();
          }}
          aria-label={canDrop ? 'The jar: slide and let go to drop' : 'The jar'}
        />
        {!arena.isMine && isMatch && <GhostJar jarRef={foeJar} hat={arena.foe?.hat} width={size.w} height={size.h} dangerY={DANGER_Y} />}
        {arena.status === 'countdown' && (
          <div className="arena-count" aria-live="polite">
            {Math.max(1, Math.ceil((arena.startAt - now) / 1000))}
          </div>
        )}
        {arena.emote && (
          <span key={arena.emote.id} className={`arena-emote ${arena.emote.from}`} aria-hidden="true">
            {arena.emote.e}
          </span>
        )}
      </div>
      {isMatch && (
        <div className="arena-emotes">
          {EMOTES.map((e) => (
            <button key={e} onClick={() => api.emote(e)} aria-label={`Send ${e}`}>
              {e}
            </button>
          ))}
          <button className="arena-quit" onClick={api.leave}>
            Leave
          </button>
        </div>
      )}

      {arena.status === 'idle' && (
        <div className="card arena-home">
          <h2>Slime Arena</h2>
          <ul className="arena-rules" aria-label="How a match works">
            <li>
              <b>⏱ 10s</b> a turn
            </li>
            <li>
              <b>5</b> rounds each
            </li>
            <li>
              <b>
                <GooIcon /> {WIN_GOO}
              </b>
              for a win
            </li>
          </ul>
          <button className="btn" onClick={api.quick}>
            Quick match
          </button>
          <button className="btn alt" onClick={api.host}>
            Play a friend
          </button>
          <form className="save-score" onSubmit={join}>
            <input value={typed} onChange={(event) => setTyped(event.target.value)} placeholder="Friend’s code" aria-label="Friend’s code" inputMode="numeric" maxLength={7} autoComplete="off" enterKeyHint="go" />
            <button className="btn save">Join</button>
          </form>
          {(problem || arena.problem) && (
            <p className="problem" role="alert">
              {problem || arena.problem}
            </p>
          )}
          <h3 className="shop-head">This week</h3>
          <RecordList load={() => loadArenaBoard().then((rows) => (rows ?? []).map((row) => ({ ...row, score: row.points, top: 5 })))} watch="arena" mine={me.name} empty="No matches yet this week. Be the first!" limit={10} />
          <p className="hint always">
            {ARENA_POINTS.win} points a win, {ARENA_POINTS.draw} a draw · new board every Monday · the top 3 win a prize
          </p>
          {onClose && (
            <button className="btn ghost" onClick={onClose}>
              Back
            </button>
          )}
        </div>
      )}

      {arena.status === 'finding' && (
        <div className="card arena-home">
          <h2>Finding a player…</h2>
          <div className="arena-search" aria-hidden="true">
            <SlimeIcon tier={5} hat={me.hat} size={56} />
            <span className="arena-dots">
              <i />
              <i />
              <i />
            </span>
            <SlimeIcon tier={3} size={56} />
          </div>
          {isLongSearch && (
            <>
              <p className="sub" role="status">
                Nobody is free right now. Play a friend instead: you get a code to send them.
              </p>
              <button
                className="btn"
                onClick={() => {
                  api.leave();
                  api.host();
                }}
              >
                Play a friend
              </button>
            </>
          )}
          <button className="btn ghost" onClick={api.leave}>
            {isLongSearch ? 'Stop looking' : 'Cancel'}
          </button>
        </div>
      )}

      {(arena.status === 'connecting' || arena.status === 'waiting') && (
        <div className="card arena-home">
          <h2>{arena.isHost && arena.code?.length === 5 ? 'Your code' : arena.status === 'connecting' ? 'Connecting…' : arena.code?.length === 5 ? 'Joining…' : 'Found a player!'}</h2>
          {arena.isHost && arena.code?.length === 5 && (
            <>
              <div className="club-code">{arena.code}</div>
              <p className="sub" role="status">
                Waiting for your friend…
              </p>
              <button className="btn" onClick={share}>
                {copied ? 'Copied!' : 'Send the code'}
              </button>
            </>
          )}
          <button className="btn ghost" onClick={api.leave}>
            Cancel
          </button>
        </div>
      )}

      {arena.status === 'done' && (
        <div className="card arena-home arena-done">
          <h2>{arena.reason === 'left' ? `${foeName} left: you win!` : arena.outcome === 'lose' ? `${foeName} wins` : HEADLINES[arena.outcome]}</h2>
          <ul className="arena-rounds-table" aria-label="Rounds">
            <li className="arena-rounds-head" aria-hidden="true">
              <small />
              <small>You</small>
              <small>{foeName}</small>
            </li>
            {arena.rounds.map((r, i) => (
              <li key={i}>
                <small>{i + 1}</small>
                <b className={r.me > r.foe ? 'won' : ''}>{r.me.toLocaleString()}</b>
                <b className={r.foe > r.me ? 'won' : ''}>{(r.foe ?? 0).toLocaleString()}</b>
              </li>
            ))}
          </ul>
          <ul className="over-rewards arena-rewards">
            {arena.outcome === 'win' && (
              <li>
                <span>
                  <span className="tile-art">
                    <GooIcon size={26} />
                  </span>
                  <b>+{WIN_GOO}</b>
                </span>
              </li>
            )}
            <li>
              <span>
                <span className="tile-art">🏆</span>
                <b>+{ARENA_POINTS[arena.outcome]}</b>
              </span>
            </li>
            <li>
              <span>
                <span className="tile-art tile-lv">LV</span>
                <b>+{arena.totals.me.toLocaleString()}</b>
              </span>
            </li>
          </ul>
          {arena.foe && arena.reason !== 'left' ? (
            <button className="btn" onClick={api.again} disabled={arena.wantsAgain}>
              {arena.wantsAgain ? 'Waiting…' : arena.foeWantsAgain ? 'Play again! They’re ready' : 'Play again'}
            </button>
          ) : (
            <button className="btn" onClick={api.quick}>
              Quick match
            </button>
          )}
          <button className="btn ghost" onClick={api.leave}>
            Back to the arena
          </button>
        </div>
      )}
    </div>
  );
}
