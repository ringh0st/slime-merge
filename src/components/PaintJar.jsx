import { useEffect, useRef, useState } from 'react';
import { Game, W, H, MAX_JAR_DPR } from '../game/engine.js';
import { JARS } from '../game/jars.js';
import { PAINT, PAINT_COLORS, isFever, matchWinner, paintShare, roundWinner } from '../paint.js';
import { sfx } from '../game/audio.js';

/** The paint jar: as big as fits under the color bar and over the two players' tap hints. */
function jarSize() {
  const s = Math.max(0.5, Math.min((Math.min(window.innerWidth, 480) - 24) / W, (window.innerHeight - 190) / H, 1));
  return { w: Math.round(W * s), h: Math.round(H * s) };
}

const NAMES = ['Pink', 'Green'];
const COUNT_MS = 3000;

/**
 * Paint the Jar on one phone (the first step of the plan, to test the fun before playing online): two players share
 * the phone and one jar. Pink taps the left half of the jar, Green the right half, both at once; each drop falls
 * where it was tapped. A merge takes the newer slime's color, so dropping onto the other's slimes steals them; the jar
 * burps when it overflows. Best of 3 rounds of 60 s, the last 10 s are Paint Fever (faster drops), and the round goes
 * to the color that covers more of the jar.
 */
export default function PaintJar({ onClose }) {
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const [size, setSize] = useState(jarSize);
  // ready → countdown → playing → round (a round's result) → … → done (the match's result)
  const [status, setStatus] = useState('ready');
  const [round, setRound] = useState(1);
  const [wins, setWins] = useState([0, 0]);
  const [lastRound, setLastRound] = useState(null); // { winner, share }
  const [share, setShare] = useState([0.5, 0.5]);
  const [endsAt, setEndsAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const game = new Game(canvasRef.current, {
      onSteal: () => sfx.rainbow(),
      onBurp: () => sfx.pop(),
    });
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

  const begin = () => {
    sfx.click();
    setEndsAt(Date.now() + COUNT_MS);
    setStatus('countdown');
  };
  const endRound = () => {
    const game = gameRef.current;
    game.locked = true;
    const final = paintShare(game.paintPieces());
    const winner = roundWinner(final);
    const next = winner == null ? wins : wins.map((w, i) => (i === winner ? w + 1 : w));
    setShare(final);
    setWins(next);
    setLastRound({ winner, share: final });
    sfx.discover();
    setStatus(matchWinner(next) != null || round >= PAINT.rounds + 2 ? 'done' : 'round');
  };
  const nextRound = () => {
    setRound((r) => r + 1);
    begin();
  };
  const again = () => {
    setRound(1);
    setWins([0, 0]);
    setLastRound(null);
    setShare([0.5, 0.5]);
    begin();
  };

  // The clock: the countdown, the round's time, Fever and the score bar.
  useEffect(() => {
    if (status !== 'countdown' && status !== 'playing') return undefined;
    const timer = setInterval(() => {
      const t = Date.now();
      setNow(t);
      const game = gameRef.current;
      if (status === 'countdown' && t >= endsAt) {
        game.startPaint();
        game.locked = false;
        setEndsAt(t + PAINT.roundMs);
        setStatus('playing');
        sfx.discover();
        return;
      }
      if (status !== 'playing') return;
      const left = endsAt - t;
      game.setFever(isFever(left));
      setShare(paintShare(game.paintPieces()));
      if (left <= 0) endRound();
    }, 100);
    return () => clearInterval(timer);
  }, [status, endsAt]); // eslint-disable-line react-hooks/exhaustive-deps

  // Pink drops from taps on the left half of the jar, Green from the right half; several fingers at once.
  const onPointerDown = (event) => {
    if (status !== 'playing') return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * W;
    gameRef.current.paintDrop(x < W / 2 ? 0 : 1, x);
  };

  const left = Math.max(0, endsAt - now);
  const fever = status === 'playing' && isFever(left);
  const pct = share.map((s) => Math.round(s * 100));
  const winner = matchWinner(wins) ?? (wins[0] === wins[1] ? null : wins[0] > wins[1] ? 0 : 1);
  return (
    <div className={`paint-jar ${fever ? 'fever' : ''}`} style={{ '--pink': PAINT_COLORS[0], '--green': PAINT_COLORS[1] }}>
      <div className="paint-top">
        <div className="paint-bar" role="img" aria-label={`Pink ${pct[0]}%, Green ${pct[1]}%`}>
          <span className="pink" style={{ width: `${pct[0]}%` }}>
            {pct[0]}%
          </span>
          <span className="green">{pct[1]}%</span>
        </div>
        <div className="paint-info">
          <span className="paint-dots" aria-label={`Round ${round}`}>
            {Array.from({ length: PAINT.rounds }, (_, i) => (
              <i key={i} className={i < wins[0] ? 'pink' : i >= PAINT.rounds - wins[1] ? 'green' : ''} />
            ))}
          </span>
          <b className="paint-clock">{status === 'playing' ? `0:${String(Math.ceil(left / 1000)).padStart(2, '0')}` : `Round ${round}`}</b>
          {fever && <span className="paint-fever">🔥 Paint Fever!</span>}
        </div>
      </div>

      <div className="arena-jar jar paint-jar-box" style={{ width: size.w, height: size.h }} onPointerDown={onPointerDown}>
        <canvas ref={canvasRef} style={{ width: size.w, height: size.h }} />
        <span className="paint-half pink" aria-hidden="true" />
        <span className="paint-half green" aria-hidden="true" />
        {status === 'countdown' && (
          <div className="arena-count" aria-live="polite">
            {Math.max(1, Math.ceil(left / 1000))}
          </div>
        )}
      </div>
      <div className="paint-hands" aria-hidden="true">
        <span className="pink">🩷 Pink taps here</span>
        <span className="green">Green taps here 🟢</span>
      </div>

      {status !== 'countdown' && status !== 'playing' && (
        <div className="paint-card card" role="dialog" aria-label="Paint the Jar">
          {status === 'ready' && (
            <>
              <h2>🎨 Paint the Jar</h2>
              <p className="sub">Test on one phone: Pink taps the left half, Green the right.</p>
              <ul className="arena-rules">
                <li>
                  <b>🎨</b> a merge takes the newest color: steal!
                </li>
                <li>
                  <b>💨</b> too full? the jar burps
                </li>
                <li>
                  <b>🏆</b> most color wins · best of 3
                </li>
              </ul>
              <button className="btn" onClick={begin}>
                Start
              </button>
            </>
          )}
          {status === 'round' && lastRound && (
            <>
              <h2>{lastRound.winner == null ? 'A draw!' : `${NAMES[lastRound.winner]} wins round ${round}!`}</h2>
              <p className="sub">
                {Math.round(lastRound.share[0] * 100)}% · {Math.round(lastRound.share[1] * 100)}%
              </p>
              <button className="btn" onClick={nextRound}>
                Next round
              </button>
            </>
          )}
          {status === 'done' && (
            <>
              <h2>{winner == null ? 'A draw!' : `${NAMES[winner]} wins the match!`}</h2>
              <p className="sub">
                Rounds {wins[0]} – {wins[1]}
              </p>
              <button className="btn" onClick={again}>
                Play again
              </button>
            </>
          )}
          <button className="btn ghost" onClick={onClose}>
            Back
          </button>
        </div>
      )}
    </div>
  );
}
