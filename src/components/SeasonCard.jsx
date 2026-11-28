import LookArt from './LookArt.jsx';
import { SEASON_STEPS, STEP_STARS, seasonTrack, stepOf } from '../game/season.js';

/**
 * The season on the home page: its name, the step reached, a bar to the next step, the next prize as a picture and
 * the days left. A tap opens the whole track.
 */
export default function SeasonCard({ season, log, onOpen }) {
  const step = stepOf(log.stars);
  const into = log.stars - step * STEP_STARS;
  const track = seasonTrack(season.theme);
  // The next look on the track (the next step's prize once they're all won).
  const nextLook = track.find((reward, i) => i >= step && reward.id) ?? track[Math.min(step, SEASON_STEPS - 1)];
  return (
    <button className="season-card" style={{ '--season': season.theme.color }} onClick={onOpen} aria-label={`${season.theme.name}: step ${step} of ${SEASON_STEPS}, ${season.daysLeft} days left. Open the season track`}>
      <span className="season-head">
        <b>{season.theme.name}</b>
        <span className="chip">{season.daysLeft === 1 ? 'Last day' : `${season.daysLeft} days left`}</span>
      </span>
      <span className="season-row">
        <span className="season-step" aria-hidden="true">
          <small>STEP</small>
          {Math.min(step, SEASON_STEPS)}
        </span>
        <span className="season-bar" aria-hidden="true">
          <i style={{ width: `${(into / STEP_STARS) * 100}%` }} />
          <small>
            ★ {into}/{STEP_STARS}
          </small>
        </span>
        <span className="season-prize" aria-hidden="true">
          <LookArt look={nextLook} size={46} />
        </span>
      </span>
    </button>
  );
}
