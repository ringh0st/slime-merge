import { useEffect, useRef, useState } from 'react';
import SlimeIcon from './SlimeIcon.jsx';
import GooIcon from './GooIcon.jsx';
import GhostJar from './GhostJar.jsx';
import RecordList from './RecordList.jsx';
import PaintJar from './PaintJar.jsx';
import { Game, W, H, DANGER_Y, MAX_JAR_DPR } from '../game/engine.js';
import { JARS } from '../game/jars.js';
import { useArena } from '../useArena.js';
import { ARENA_POINTS, EMOTES, FEVER_MS, WARN_MS, WIN_GOO, loadArenaBoard, tidyArenaCode } from '../arena.js';
import { sfx } from '../game/audio.js';
import { track } from '../insights.js';

/** The arena's jar: as big as fits under the scores and the other player's small jar, at most the usual jar. */
function jarSize() {
  const s = Math.max(0.5, Math.min((Math.min(window.innerWidth, 480) - 24) / W, (window.innerHeight - 290) / H, 1));
  return { w: Math.round(W * s), h: Math.round(H * s) };
}

const HEADLINES = { win: 'You win!', draw: 'A draw!' };
/** The other player's jar, small, beside the scores. */
const MINI_W = 74;

/**
 * The Slime Arena: Slime Attack (arena.js). Find a player or play a friend with a code; then both play at once, each
 * in their own jar, and big merges throw rocks into the other's jar. The other player's jar shows small and live
 * (GhostJar) by the scores; rocks on their way show over my jar with the time left before they land.
 * @param onResult called once per finished match: { outcome, points, match }
 * @param onMatch called with true while a match is on, false otherwise
 */
export default function Arena({ me, onResult, onMatch, onClose }) {
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const [size, setSize] = useState(jarSize);
  const [typed, setTyped] = useState('');
  const [problem, setProblem] = useState(null);
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState(Date.now());
  // Paint the Jar's one-phone test, over the arena (paint.js).
  const [isPainting, setIsPainting] = useState(false);

  const api = useArena(me, {
    begin(seed) {
      const game = gameRef.current;
      game.locked = false;
      game.start(seed, { heats: true });
      sfx.discover();
    },
    stop() {
      gameRef.current.locked = true;
    },
    rocks: (n) => gameRef.current.throwRocks(n),
    score: () => gameRef.current.score,
    snapshot: () => gameRef.current.snapshot(),
  });
  const { arena, foeJar } = api;
  const apiRef = useRef(api);
  apiRef.current = api;

  // The arena's own game: the classic jar (it overflows: that's the end), no twist.
  useEffect(() => {
    const game = new Game(canvasRef.current, {
      onMerge: (tier, combo) => apiRef.current.merged(tier, combo),
      onGameOver: () => apiRef.current.overflowed(),
    });
    game.locked = true;
    game.setTwist(null);
    game.setJar(JARS[0]);
    game.setHat(me.hat);
    gameRef.current = game;
    if (import.meta.env.DEV) window.arenaGame = game;
    const fit = () => {
      const next = jarSize();
      setSize(next);
      game.resize(next.w, next.h, Math.min(window.devicePixelRatio || 1, MAX_JAR_DPR));
    };
    fit();
    window.addEventListener('resize', fit);
    return () => {
      window.removeEventListener('resize', fit);
      game.destroy();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Rocks I throw fly up out of my jar with a whoosh (and the ones knocked back say so).
  const [throwShown, setThrowShown] = useState(null);
  useEffect(() => {
    const t = arena.lastThrow;
    if (!t) return undefined;
    setThrowShown(t);
    if (t.n) sfx.peg?.();
    const timer = setTimeout(() => setThrowShown(null), 1100);
    return () => clearTimeout(timer);
  }, [arena.lastThrow?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // The page around tells when a match is on (it hides the tab bar then).
  const inMatch = arena.status === 'countdown' || arena.status === 'playing' || isPainting;
  useEffect(() => {
    onMatch?.(inMatch);
  }, [inMatch]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => onMatch?.(false), []); // eslint-disable-line react-hooks/exhaustive-deps

  // A clock for the countdown, the rocks' warning and the fever.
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
    onResult({ outcome: arena.outcome, points: arena.scores.me, match: `${arena.code}-${arena.match}` });
  }, [arena.status, arena.match]); // eslint-disable-line react-hooks/exhaustive-deps

  const toJarX = (event) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return ((event.clientX - rect.left) / rect.width) * W;
  };
  const canDrop = arena.status === 'playing';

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
    const timer = setTimeout(() => {
      setIsLongSearch(true);
      track('arena', 'nobody_found');
    }, 15000);
    return () => clearTimeout(timer);
  }, [arena.status]);
  const isMatch = arena.status === 'playing' || arena.status === 'countdown';
  const isFever = arena.status === 'playing' && now - arena.startAt > FEVER_MS;
  const warn = arena.incoming ? Math.max(0, Math.min(1, (arena.landsAt - now) / WARN_MS)) : 0;

  return (
    <div className={`arena ${isMatch ? 'in-match' : ''} ${isFever ? 'fever' : ''}`}>
      {/* The scoreboard during a match: me, the other player's jar small and live, their score */}
      {(isMatch || arena.status === 'done') && arena.foe && (
        <div className="arena-board attack">
          <span className="arena-side">
            <SlimeIcon tier={me.avatar?.tier ?? 3} golden={me.avatar?.golden} hat={me.hat} size={38} />
            <span>
              <small>{me.name || 'You'}</small>
              <b>{arena.scores.me.toLocaleString()}</b>
            </span>
          </span>
          <span className="arena-vs" aria-hidden="true">
            {isFever ? '🔥' : 'VS'}
          </span>
          <span className="arena-side foe">
            <span>
              <small>{foeName}</small>
              <b>{arena.scores.foe.toLocaleString()}</b>
            </span>
            <span className="arena-mini" aria-label={`${foeName}’s jar`}>
              {isMatch ? <GhostJar jarRef={foeJar} hat={arena.foe?.hat} width={MINI_W} height={Math.round((MINI_W * H) / W)} dangerY={DANGER_Y} /> : <SlimeIcon tier={3} hat={arena.foe.hat} size={38} />}
            </span>
          </span>
        </div>
      )}

      {/* Rocks on their way to my jar, with the time left before they land; then rocks I threw */}
      {arena.status === 'playing' && (
        <div className={`arena-turn attack ${arena.incoming ? 'incoming' : ''}`} role="status">
          {arena.incoming ? (
            <>
              <b>
                {'🪨'.repeat(Math.min(arena.incoming, 6))}
                {arena.incoming > 6 ? ` ×${arena.incoming}` : ''} coming!
              </b>
              <span className="arena-clock" aria-hidden="true">
                <i style={{ width: `${warn * 100}%` }} />
              </span>
              <small>Merge big to knock them back</small>
            </>
          ) : (
            <b>{isFever ? 'Fever! Every throw counts double' : 'Merge big to throw rocks!'}</b>
          )}
        </div>
      )}

      {/* My jar */}
      <div className="arena-jar jar" style={{ width: size.w, height: size.h, display: isMatch ? 'block' : 'none' }}>
        <canvas
          ref={canvasRef}
          style={{ width: size.w, height: size.h, display: 'block', touchAction: 'none' }}
          onPointerDown={(event) => canDrop && gameRef.current.setAim(toJarX(event))}
          onPointerMove={(event) => canDrop && gameRef.current.setAim(toJarX(event))}
          onPointerUp={(event) => {
            if (!canDrop) return;
            gameRef.current.setAim(toJarX(event));
            gameRef.current.drop();
          }}
          aria-label={canDrop ? 'Your jar: slide and let go to drop' : 'Your jar'}
        />
        {arena.status === 'countdown' && (
          <div className="arena-count" aria-live="polite">
            {Math.max(1, Math.ceil((arena.startAt - now) / 1000))}
          </div>
        )}
        {throwShown && (
          <span key={throwShown.id} className="arena-throw" aria-hidden="true">
            {throwShown.n ? `${'🪨'.repeat(Math.min(throwShown.n, 5))} → ${foeName}` : ''}
            {throwShown.knocked ? <small>{throwShown.knocked} knocked back!</small> : null}
          </span>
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
          <p className="sub">Slime Attack: whoever’s jar overflows first loses.</p>
          <ul className="arena-rules" aria-label="How a match works">
            <li>
              <b>⚡ Both</b> play at once
            </li>
            <li>
              <b>🪨</b> big merges throw rocks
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
          <button className="btn alt" onClick={() => setIsPainting(true)}>
            🎨 Paint the Jar · test on one phone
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
        </div>
      )}

      {arena.status === 'finding' && (
        <div className="card arena-home">
          <h2>Finding a player…</h2>
          <div className="arena-search" aria-hidden="true">
            <SlimeIcon tier={me.avatar?.tier ?? 3} golden={me.avatar?.golden} hat={me.hat} size={56} />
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
          <p className="sub">
            {arena.reason === 'left' ? '' : arena.outcome === 'win' ? `${foeName}’s jar overflowed.` : 'Your jar overflowed.'} You threw {arena.thrown} {arena.thrown === 1 ? 'rock' : 'rocks'}
            {arena.knocked ? ` and knocked back ${arena.knocked}` : ''}.
          </p>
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
                <b>+{arena.scores.me.toLocaleString()}</b>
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
      {isPainting && <PaintJar onClose={() => setIsPainting(false)} />}
    </div>
  );
}
