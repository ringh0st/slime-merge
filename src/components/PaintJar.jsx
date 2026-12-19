import { useEffect, useRef, useState } from 'react';
import SlimeIcon from './SlimeIcon.jsx';
import GooIcon from './GooIcon.jsx';
import { Game, W, H, MAX_JAR_DPR } from '../game/engine.js';
import { JARS } from '../game/jars.js';
import { BOT_LEVELS, PAINT, PAINT_COLORS, PAINT_GOO, isFever } from '../paint.js';
import { ARENA_POINTS } from '../arena.js';
import { usePaintMatch } from '../usePaintMatch.js';
import { sfx } from '../game/audio.js';

/** The paint jar: as big as fits between the color bar and the tray of the player's tools. */
function jarSize() {
  const s = Math.max(0.5, Math.min((Math.min(window.innerWidth, 480) - 24) / W, (window.innerHeight - 250) / H, 1));
  return { w: Math.round(W * s), h: Math.round(H * s) };
}

const LEVEL_NAMES = { easy: 'Easy', normal: 'Normal', hard: 'Hard' };
const IN_MATCH = ['countdown', 'playing', 'round'];

/**
 * Paint the Jar (paint.js, usePaintMatch.js): a match against the computer or a player found online, in one shared jar.
 * Slide along the jar to aim and let go to drop. Drop onto the other player's slime of the same size to steal it, swap
 * the piece in hand for the next one, and fill the 🎨 meter for a Paint Splash that paints everything round where it
 * lands. Best of 3 rounds of 60 s; the last 10 s are Paint Fever. ✕ leaves (the other player wins).
 * @param onResult once per finished match: { outcome, points, match, goo, ranked }
 */
export default function PaintJar({ me, onResult, onClose }) {
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const [size, setSize] = useState(jarSize);
  const [now, setNow] = useState(() => Date.now());
  const [hud, setHud] = useState(null);
  const [isAsking, setIsAsking] = useState(false);
  const [isLongSearch, setIsLongSearch] = useState(false);
  const holding = useRef(false);
  const api = usePaintMatch(me, gameRef);
  const { match } = api;

  useEffect(() => {
    const game = new Game(canvasRef.current, { onBurp: () => sfx.pop() });
    game.locked = true;
    game.setTwist(null);
    game.setJar(JARS[0]);
    gameRef.current = game;
    if (import.meta.env.DEV) window.paintGame = game;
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
  }, []);

  // The clock and my tools (pieces, meter) as the jar has them, a few times a second.
  useEffect(() => {
    if (!IN_MATCH.includes(match.status)) return undefined;
    const timer = setInterval(() => {
      setNow(Date.now());
      const paint = gameRef.current.paint;
      if (!paint) return setHud(null);
      const game = gameRef.current;
      const mine = paint.me;
      // The second phone online: nothing heard from the jar for a while.
      const isSlow = Boolean(game.puppet && game.lastShotAt && !game.locked && performance.now() - game.lastShotAt > 1000);
      setHud({ next: paint.next[mine][1], meter: paint.meter[mine], armed: paint.armed[mine], isSlow });
    }, 100);
    return () => clearInterval(timer);
  }, [match.status]);

  // A finished match is reported once: goo for a win, and online the weekly board's points.
  const reported = useRef(null);
  useEffect(() => {
    if (match.status !== 'done') return;
    const id = api.matchId() + match.mode;
    if (reported.current === id) return;
    reported.current = id;
    sfx[match.outcome === 'win' ? 'discover' : 'click']?.();
    const ranked = match.mode === 'online';
    onResult({ outcome: match.outcome, points: 0, match: api.matchId(), goo: match.outcome === 'win' ? PAINT_GOO[match.mode] : 0, ranked });
  }, [match.status]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setIsLongSearch(false);
    if (match.status !== 'finding') return undefined;
    const timer = setTimeout(() => setIsLongSearch(true), 15000);
    return () => clearTimeout(timer);
  }, [match.status]);

  const toJarX = (event) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return ((event.clientX - rect.left) / rect.width) * W;
  };
  // Slide to aim, let go to drop (a mouse aims as it moves).
  const onPointerDown = (event) => {
    holding.current = true;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    api.aim(toJarX(event));
  };
  const onPointerMove = (event) => {
    if (holding.current || event.pointerType === 'mouse') api.aim(toJarX(event));
  };
  const onPointerUp = (event) => {
    if (!holding.current) return;
    holding.current = false;
    api.drop(toJarX(event));
  };

  const mine = match.mine;
  const foe = 1 - mine;
  const foeName = match.foe?.name ?? 'Player';
  const isIn = IN_MATCH.includes(match.status);
  const left = Math.max(0, match.endsAt - now);
  const fever = match.status === 'playing' && isFever(left);
  const pct = match.share.map((s) => Math.round(s * 100));
  const names = mine === 0 ? ['You', foeName] : [foeName, 'You'];
  const colors = { '--pink': PAINT_COLORS[0], '--green': PAINT_COLORS[1], '--mine': PAINT_COLORS[mine] };
  const meter = hud ? Math.min(1, hud.meter / PAINT.splashFull) : 0;
  const canSplash = match.status === 'playing' && hud && !hud.armed && meter >= 1;
  const outcomeLine = match.reason === 'left' ? `${foeName} left: you win!` : match.reason === 'quit' ? 'You left the match' : match.reason === 'away' ? 'You were away too long'  : match.outcome === 'win' ? 'You win!' : match.outcome === 'lose' ? `${foeName} wins` : 'A draw!';
  const goo = match.outcome === 'win' ? PAINT_GOO[match.mode] : 0;

  return (
    <div className={`paint-jar ${fever ? 'fever' : ''} ${isIn ? 'in-match' : ''}`} style={colors}>
      {isIn && (
        <div className="paint-top">
          <div className="paint-bar" role="img" aria-label={`${names[0]} ${pct[0]}%, ${names[1]} ${pct[1]}%`}>
            <span className="pink" style={{ width: `${pct[0]}%` }}>
              {pct[0]}%
            </span>
            <span className="green">{pct[1]}%</span>
          </div>
          <div className="paint-info">
            <button className="paint-quit" onClick={() => setIsAsking(true)} aria-label="Leave the match">
              ✕
            </button>
            <span className="paint-name pink">{names[0]}</span>
            <span className="paint-dots" aria-label={`Rounds: ${names[0]} ${match.wins[0]}, ${names[1]} ${match.wins[1]}`}>
              {Array.from({ length: PAINT.rounds }, (_, i) => (
                <i key={i} className={i < match.wins[0] ? 'pink' : i >= PAINT.rounds - match.wins[1] ? 'green' : ''} />
              ))}
            </span>
            <b className="paint-clock">{fever ? '🔥' : ''}{match.status === 'playing' ? `0:${String(Math.ceil(left / 1000)).padStart(2, '0')}` : `Round ${match.round}`}</b>
            <span className="paint-name green">{names[1]}</span>
          </div>
        </div>
      )}

      <div className="arena-jar jar paint-jar-box" style={{ width: size.w, height: size.h, display: isIn ? 'block' : 'none' }} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={() => (holding.current = false)}>
        <canvas ref={canvasRef} style={{ width: size.w, height: size.h }} aria-label="The jar: slide to aim, let go to drop" />
        {match.status === 'countdown' && (
          <div className="arena-count" aria-live="polite">
            {Math.max(1, Math.ceil((match.startAt - now) / 1000))}
          </div>
        )}
        {fever && <span className="paint-fever">🔥 Paint Fever!</span>}
        {hud?.isSlow && match.status === 'playing' && (
          <span className="paint-slow" role="status">
            📶 Slow connection…
          </span>
        )}
      </div>

      {/* My tools: the piece after this one (tap to swap) and the Paint Splash meter */}
      {isIn && (
        <div className="paint-tray">
          <button className="paint-swap" onClick={api.swap} disabled={match.status !== 'playing'} aria-label="Swap for the next slime">
            {hud && <SlimeIcon tier={hud.next} size={44} color={PAINT_COLORS[mine]} />}
            <span aria-hidden="true">⇄</span>
          </button>
          <button className={`paint-splash ${canSplash ? 'ready' : ''} ${hud?.armed ? 'armed' : ''}`} style={{ '--fill': `${meter * 360}deg` }} onClick={api.arm} disabled={!canSplash} aria-label={hud?.armed ? 'Paint Splash ready: drop it' : canSplash ? 'Paint Splash' : 'Paint Splash: merge to fill'}>
            <span aria-hidden="true">🎨</span>
          </button>
        </div>
      )}

      {match.status === 'round' && match.lastRound && (
        <div className="paint-card card paint-round" role="status">
          <h2>{match.lastRound.winner == null ? 'Round draw!' : match.lastRound.winner === mine ? `You win round ${match.round}!` : `${foeName} wins round ${match.round}`}</h2>
          <p className="sub">
            {Math.round(match.lastRound.share[mine] * 100)}% · {Math.round(match.lastRound.share[foe] * 100)}%
          </p>
          <span className="paint-next" aria-hidden="true">
            <i />
          </span>
        </div>
      )}

      {isAsking && isIn && (
        <div className="paint-card card" role="dialog" aria-label="Leave the match?">
          <h2>Leave the match?</h2>
          <p className="sub">{foeName} wins it.</p>
          <button className="btn" onClick={() => setIsAsking(false)}>
            Keep playing
          </button>
          <button
            className="btn ghost"
            onClick={() => {
              setIsAsking(false);
              api.quit();
            }}
          >
            Leave
          </button>
        </div>
      )}

      {match.status === 'idle' && (
        <div className="card arena-home paint-home">
          <h2>🎨 Paint the Jar</h2>
          <p className="sub">One jar, two colors. Most color wins!</p>
          <ul className="paint-how" aria-label="How to win">
            <li>
              <b>🎯</b> Drop on their slime of the same size: <em>it’s yours!</em>
            </li>
            <li>
              <b>⇄</b> Swap for your next slime
            </li>
            <li>
              <b>🎨</b> Merge to fill the Splash: it paints everything round it
            </li>
          </ul>
          <button className="btn" onClick={api.quick}>
            Play someone online
          </button>
          <p className="paint-or">or play the computer</p>
          <div className="paint-levels">
            {Object.keys(BOT_LEVELS).map((level) => (
              <button key={level} className="btn alt" onClick={() => api.playBot(level)}>
                {LEVEL_NAMES[level]}
              </button>
            ))}
          </div>
          <p className="hint always">
            Win online: <GooIcon /> {PAINT_GOO.online} + 🏆 {ARENA_POINTS.win} · win vs computer: <GooIcon /> {PAINT_GOO.bot}
          </p>
          {match.problem && (
            <p className="problem" role="alert">
              {match.problem}
            </p>
          )}
          <button className="btn ghost" onClick={onClose}>
            Back
          </button>
        </div>
      )}

      {['finding', 'connecting', 'waiting'].includes(match.status) && (
        <div className="card arena-home paint-home">
          <h2>{match.status === 'finding' ? 'Finding a player…' : 'Found a player!'}</h2>
          <div className="arena-search" aria-hidden="true">
            <SlimeIcon tier={3} size={56} color={PAINT_COLORS[0]} />
            <span className="arena-dots">
              <i />
              <i />
              <i />
            </span>
            <SlimeIcon tier={3} size={56} color={PAINT_COLORS[1]} />
          </div>
          {isLongSearch && (
            <>
              <p className="sub" role="status">
                Nobody is free right now. Play the computer meanwhile?
              </p>
              <button className="btn" onClick={() => api.playBot('normal')}>
                Play the computer
              </button>
            </>
          )}
          <button className="btn ghost" onClick={api.close}>
            Cancel
          </button>
        </div>
      )}

      {match.status === 'done' && (
        <div className="card arena-home paint-home arena-done">
          <h2>{outcomeLine}</h2>
          <p className="sub">
            Rounds {match.wins[mine]} – {match.wins[foe]}
          </p>
          {match.outcome !== 'lose' && (
            <ul className="over-rewards arena-rewards">
              {goo > 0 && (
                <li>
                  <span>
                    <span className="tile-art">
                      <GooIcon size={26} />
                    </span>
                    <b>+{goo}</b>
                  </span>
                </li>
              )}
              {match.mode === 'online' && (
                <li>
                  <span>
                    <span className="tile-art">🏆</span>
                    <b>+{ARENA_POINTS[match.outcome]}</b>
                  </span>
                </li>
              )}
            </ul>
          )}
          {match.mode === 'bot' ? (
            <button className="btn" onClick={api.again}>
              Play again
            </button>
          ) : match.reason === 'rounds' && match.foe && !match.foeLeft ? (
            <button className="btn" onClick={api.again} disabled={match.wantsAgain}>
              {match.wantsAgain ? 'Waiting…' : match.foeWantsAgain ? 'Play again! They’re ready' : 'Play again'}
            </button>
          ) : (
            <button className="btn" onClick={api.quick}>
              Find another player
            </button>
          )}
          <button className="btn ghost" onClick={api.close}>
            Back
          </button>
        </div>
      )}
    </div>
  );
}
