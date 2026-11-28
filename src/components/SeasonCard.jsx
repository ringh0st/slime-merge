import LookArt from './LookArt.jsx';
import { STEP_STARS, extraStep, isBehind, seasonTrack, stepOf } from '../game/season.js';

/** How many steps the card shows ahead. */
const SHOWN = 5;

/**
 * The season on the home page as a short path: the next five steps, each with its prize, and a ring round the next
 * one that fills with the stars toward it (owner: the big "STEP 0" box and the bar didn't say what was coming). A tap opens the whole
 * track.
 */
export default function SeasonCard({ season, log, onOpen }) {
  const step = stepOf(log.stars);
  const into = (log.stars - step * STEP_STARS) / STEP_STARS;
  const track = seasonTrack(season.theme);
  // The steps ahead; past the track's end every step is a goo prize.
  const ahead = Array.from({ length: SHOWN }, (_, i) => ({ n: step + 1 + i, reward: track[step + i] ?? extraStep(step + 1 + i) }));
  // Behind the season's pace: stars count double until the player catches up (season.js isBehind).
  const catchUp = isBehind(log, season);
  return (
    <button className="season-card" style={{ '--season': season.theme.color }} onClick={onOpen} aria-label={`${season.theme.name}: step ${step}, ${season.daysLeft} days left. Open the season track`}>
      <span className="season-head">
        <b>{season.theme.name}</b>
        <span className="season-meta">
          {catchUp && (
            <i className="catch-up" title="Stars count double until you catch up">
              ★×2
            </i>
          )}
          <small>{season.daysLeft === 1 ? 'Last day' : `${season.daysLeft} days left`} ›</small>
        </span>
      </span>
      <span className="season-path" aria-hidden="true">
        <span className="season-line" />
        {ahead.map(({ n, reward }, i) => (
          <span key={n} className={`season-node ${i === 0 ? 'next' : ''} ${reward.id ? 'look' : ''}`}>
            <span className="node-prize" style={i === 0 ? { '--p': `${Math.round(into * 360)}deg` } : undefined}>
              <LookArt look={reward} size={reward.id ? 40 : 26} />
            </span>
            <small>{n}</small>
          </span>
        ))}
      </span>
    </button>
  );
}
