import { useRef, useState } from 'react';
import { JARS, isJarOpen, nextJarProgress } from '../game/jars.js';
import { JAR_RANKS, JAR_STARS, jarRankOf, jarStarsOf } from '../game/goals.js';
import SlimeIcon from './SlimeIcon.jsx';
import { starryPicture } from '../game/starry.js';

/** The little jar picture: the jar's own look with slimes inside (`big`: the one in the card at the top, bobbing). */
function JarArt({ jar, big = false }) {
  return (
    <span className={`jar-mini jar-${jar.id} ${big ? 'jar-hero-art' : ''}`} style={jar.isPainted ? { backgroundImage: `url(${starryPicture()})` } : undefined} aria-hidden="true">
      {big ? (
        <>
          <SlimeIcon tier={2} size={46} className="bob" painted={jar.isPainted} />
          <SlimeIcon tier={6} size={80} className="bob slow" painted={jar.isPainted} />
          <SlimeIcon tier={4} size={60} className="bob" painted={jar.isPainted} />
          <SlimeIcon tier={1} size={34} className="bob slow" painted={jar.isPainted} />
        </>
      ) : (
        <>
          <SlimeIcon tier={3} size={24} painted={jar.isPainted} />
          <SlimeIcon tier={6} size={32} painted={jar.isPainted} />
          <SlimeIcon tier={1} size={18} painted={jar.isPainted} />
        </>
      )}
    </span>
  );
}

/**
 * The jars: a big card for the jar picked (its look, its best score, its six stars and Play), and every jar under
 * it in two shelves, jelly and arcade. Tapping a jar picks it here; Play starts it. A locked jar shows how close it is,
 * and the next one to open says so.
 * @param openGame a game left open: { jar, score } (null for none); Play in another jar asks first (that game ends).
 * @param onPick picks the jar for the home page's Play; @param onStart starts a new game in a jar now
 */
export default function JarPicker({ jarId, lifetimePoints, life, openGame = null, onPick, onStart, onClose }) {
  const [shown, setShown] = useState(() => JARS.find((j) => j.id === jarId) ?? JARS[0]);
  // The jar the player wants to play while a game in another jar is open.
  const [asked, setAsked] = useState(null);
  const heroRef = useRef(null);
  const next = nextJarProgress(lifetimePoints);
  const totalStars = life.jarStars ?? 0;
  const openCount = JARS.filter((j) => isJarOpen(j, lifetimePoints)).length;

  if (asked) {
    return (
      <div className="card jars" role="alertdialog" aria-labelledby="new-game-title">
        <JarArt jar={asked} big />
        <h2 id="new-game-title">New game in the {asked.name}?</h2>
        <p className="sub">
          Your open game in the <b>{openGame.jar.name}</b> ({openGame.score.toLocaleString()} points) will end. Its points are kept.
        </p>
        <button className="btn" onClick={() => onStart(asked.id)} autoFocus>
          Play
        </button>
        <button className="btn ghost" onClick={() => setAsked(null)}>
          Back
        </button>
      </div>
    );
  }

  const isShownOpen = isJarOpen(shown, lifetimePoints);
  const stars = jarStarsOf(life, shown.id);
  const best = life.jarBest?.[shown.id] ?? 0;
  const playedHere = life.jarGames?.[shown.id] ?? 0;
  const play = () => (openGame && openGame.jar.id !== shown.id ? setAsked(shown) : onStart(shown.id));
  const pick = (jar) => {
    setShown(jar);
    // The card at the top shows the jar picked: bring it into view.
    heroRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    if (isJarOpen(jar, lifetimePoints)) onPick(jar.id);
  };

  const shelf = (title, jars) => (
    <section className="jar-shelf" aria-label={title}>
      <h3 className="shop-head">{title}</h3>
      <ul className="jar-grid">
        {jars.map((jar) => {
          const isOpen = isJarOpen(jar, lifetimePoints);
          const isNext = next?.jar.id === jar.id;
          const earned = jarStarsOf(life, jar.id).filter(Boolean).length;
          // A rank past the six stars shows as a colored frame.
          const rank = isOpen ? jarRankOf(life.jarGames?.[jar.id] ?? 0) : null;
          return (
            <li key={jar.id}>
              <button
                className={`jar-tile ${jar.id === shown.id ? 'on' : ''} ${isOpen ? '' : 'locked'} ${isNext ? 'is-next' : ''} ${rank ? `rank-${rank.id}` : ''}`}
                aria-pressed={jar.id === shown.id}
                aria-label={`${jar.name}${isOpen ? `, ${earned} of ${JAR_STARS.length} stars${rank ? `, ${rank.name}` : ''}` : `, locked, ${(jar.unlockAt - lifetimePoints).toLocaleString()} more points`}`}
                onClick={() => pick(jar)}
              >
                <JarArt jar={jar} />
                <b>{jar.name.replace(/ jar$/, '')}</b>
                {isOpen ? (
                  <span className="jar-stars" aria-hidden="true">
                    {jarStarsOf(life, jar.id).map((isEarned, i) => (
                      <i key={i} className={isEarned ? 'on' : ''}>
                        ★
                      </i>
                    ))}
                  </span>
                ) : (
                  <span className="jar-lock-bar" aria-hidden="true">
                    <i style={{ width: `${Math.min(100, (lifetimePoints / jar.unlockAt) * 100)}%` }} />
                  </span>
                )}
                {!isOpen && (
                  <span className="lock" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
                      <rect x="5" y="11" width="14" height="9" rx="2.5" />
                      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                    </svg>
                  </span>
                )}
                {isNext && <span className="next-tag">Next!</span>}
                {rank && (
                  <span className={`rank-badge rank-${rank.id}`} aria-hidden="true">
                    ◆
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );

  return (
    <div className="card jars">
      <h2>Jars</h2>
      <p className="jar-totals">
        <span>
          <b>{openCount}</b>/{JARS.length} open
        </span>
        <span>
          <b>★ {totalStars}</b>/{JARS.length * JAR_STARS.length}
        </span>
      </p>

      {/* The jar picked, big: its look, its best, its stars, and Play */}
      <div className={`jar-hero ${isShownOpen ? '' : 'locked'}`} key={shown.id} ref={heroRef}>
        {/* A little stage in color, so a clear jar never sits white on white (owner) */}
        <div className="jar-stage">
          <JarArt jar={shown} big />
        </div>
        <div className="jar-hero-text">
          <b>{shown.name}</b>
          <small>{shown.blurb}</small>
          {isShownOpen && <small className="jar-hero-best">Best {best.toLocaleString()}</small>}
          {/* The jar's ranks, for games played here: a gem lights at 10, 25, 50 and 100 games */}
          {isShownOpen && (
            <span className="jar-ranks" aria-label={`${playedHere} games played here. Ranks: ${JAR_RANKS.map((r) => `${r.name} at ${r.at} games`).join(', ')}`}>
              {JAR_RANKS.map((r) => (
                <i key={r.id} className={`rank-badge rank-${r.id} ${playedHere >= r.at ? 'on' : ''}`} title={`${r.name}: ${r.at} games`}>
                  ◆<small>{r.at}</small>
                </i>
              ))}
            </span>
          )}
        </div>
        {isShownOpen ? (
          <ul className="jar-star-goals">
            {JAR_STARS.map((star, i) => (
              <li key={star.id} className={stars[i] ? 'on' : ''}>
                <i aria-hidden="true">★</i>
                {star.text}
              </li>
            ))}
          </ul>
        ) : (
          <div className="jar-hero-lock">
            <span className="jar-lock-bar">
              <i style={{ width: `${Math.min(100, (lifetimePoints / shown.unlockAt) * 100)}%` }} />
            </span>
            <small>{(shown.unlockAt - lifetimePoints).toLocaleString()} more points to open it. Points from every game count.</small>
          </div>
        )}
        {isShownOpen && (
          <button className="btn" onClick={play}>
            Play {shown.name}
          </button>
        )}
      </div>

      {shelf('Jelly jars', JARS.filter((j) => !j.isPixel))}
      {shelf('Arcade jars', JARS.filter((j) => j.isPixel))}

      {/* Opened from the tab bar there is no Back: the bar is the way around */}
      {onClose && (
        <button className="btn ghost" onClick={onClose}>
          Back
        </button>
      )}
    </div>
  );
}
