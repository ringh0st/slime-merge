import { useContext, useEffect, useState } from 'react';
import { MyLook } from '../myLook.js';
import SlimeIcon from './SlimeIcon.jsx';
import crownIcon from '../assets/icons/crown.png';
import goldMedal from '../assets/icons/medal-gold.png';
import silverMedal from '../assets/icons/medal-silver.png';
import bronzeMedal from '../assets/icons/medal-bronze.png';

/** The top three places wear a medal with their number on it. */
const MEDALS = [goldMedal, silverMedal, bronzeMedal];
import { JARS, jarById } from '../game/jars.js';
import { boardTrouble, reportName } from '../records.js';

/** How often a board on screen looks for new scores. */
const REFRESH_MS = 15000;
/** The rows each board showed last (by `watch`), so a board opened again shows them at once while it refreshes. */
const lastRows = new Map();

/**
 * A board of scores: place, the player's slime (their biggest, in their hat), name and score.
 * @param load returns a promise of rows [{ place, name, score, top, hat }]
 * @param watch the list loads again whenever this changes
 * @param mine the player's own name, to mark their row
 * @param empty what to say when nobody is on the board yet
 * @param limit show only the first few rows (the home page's top three)
 * @param crowned a name that wears a small crown (last week's club winner)
 * @param ghosts how many placeholder rows show while it loads (a small board in a card: one, so nothing jumps)
 */
export default function RecordList({ load, watch, mine, empty = 'No records yet. Be the first!', limit = Infinity, crowned = null, ghosts = 4 }) {
  const shownBefore = () => (lastRows.has(watch) ? { status: 'ready', rows: lastRows.get(watch) } : { status: 'loading', rows: [] });
  const [state, setState] = useState(shownBefore);
  // Reporting an unkind name: the row asked about, and the names already reported from this board.
  const [asking, setAsking] = useState(null);
  const [reported, setReported] = useState([]);
  const myLook = useContext(MyLook);
  const isMine = (row) => Boolean(mine) && row.name.toLowerCase() === mine.toLowerCase();

  useEffect(() => {
    let current = true;
    setState(shownBefore());
    // Loads the board; `quietly` keeps what is on screen while the new rows are on their way (no flicker).
    const refresh = (quietly) =>
      load()
        .then((rows) => {
          lastRows.set(watch, rows ?? []);
          if (current) setState({ status: 'ready', rows: rows ?? [] });
        })
        .catch((error) => current && !quietly && setState({ status: 'error', rows: [], message: boardTrouble(error) }));
    refresh(lastRows.has(watch));
    // Other players' scores show up by themselves: the board looks again every few seconds while it is on screen,
    // and the moment the player comes back to the game.
    const timer = setInterval(() => document.hidden || refresh(true), REFRESH_MS);
    const onBack = () => document.hidden || refresh(true);
    document.addEventListener('visibilitychange', onBack);
    window.addEventListener('focus', onBack);
    return () => {
      current = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onBack);
      window.removeEventListener('focus', onBack);
    };
    // `load` is a new function on every render; `watch` says when the list really changes.
  }, [watch]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="record-list" aria-busy={state.status === 'loading'}>
      {state.status === 'loading' && Array.from({ length: Math.min(ghosts, limit) }, (_, i) => <div key={i} className="record-row ghost-row" />)}
      {state.status === 'error' && <p className="sub">{state.message}</p>}
      {state.status === 'ready' && state.rows.length === 0 && <p className="sub record-empty">{empty}</p>}
      {state.status === 'ready' && state.rows.length > 0 && (
        <ol>
          {state.rows.slice(0, limit).map((row) => (
            <li key={row.place} className={`record-row ${row.place <= 3 ? `top top${row.place}` : ''} ${isMine(row) ? 'mine' : ''}`}>
              {row.place <= 3 ? (
                <img className="place medal" src={MEDALS[row.place - 1]} alt={`${row.place}`} />
              ) : (
                <span className="place">{row.place}</span>
              )}
              {isMine(row) && myLook ? (
                <SlimeIcon tier={myLook.tier} golden={myLook.golden} hat={myLook.hat} size={34} />
              ) : (
                <SlimeIcon tier={row.top ?? 3} golden={Boolean(row.golden)} hat={row.hat} size={34} />
              )}
              <span className="who">
                {/* Tapping someone else's name offers to report it (Apple asks for a way to report names on public
                    boards); nothing shows until then, so the boards stay clean (owner) */}
                {isMine(row) ? (
                  <span className="who-name">{row.name}</span>
                ) : (
                  <button className="who-name who-btn" onClick={() => setAsking(asking === row.name ? null : row.name)} aria-expanded={asking === row.name}>
                    {row.name}
                  </button>
                )}
                {/* The jar the score was made in (scores saved before jars were recorded have none). */}
                {row.jar && JARS.some((jar) => jar.id === row.jar) && <small className="jar-tag">{jarById(row.jar).name.replace(' jar', '')}</small>}
                {crowned && crowned.toLowerCase() === row.name.toLowerCase() && (
                  <img src={crownIcon} width="26" height="26" alt="Last week’s winner" className="mini-crown" />
                )}
              </span>
              <span className="pts">{row.score.toLocaleString()}</span>
              {/* A name tapped: a line under the row asks first (round 5: one tap sent it, so a child could report a
                  friend by accident); a name reported shows a tick */}
              {reported.includes(row.name) ? (
                <span className="report-done" role="status" aria-label="Reported, thank you">
                  ✓
                </span>
              ) : (
                asking === row.name && (
                  <span className="report-ask" role="group" aria-label={`Report ${row.name}`}>
                    <span>Is this name rude or unkind?</span>
                    <button
                      className="report-yes"
                      onClick={() => {
                        reportName(row.name);
                        setReported((r) => [...r, row.name]);
                        setAsking(null);
                      }}
                    >
                      Report it
                    </button>
                    <button onClick={() => setAsking(null)}>No</button>
                  </span>
                )
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
