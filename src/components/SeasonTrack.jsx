import LookArt from './LookArt.jsx';
import GooIcon from './GooIcon.jsx';
import { SEASON_STARS, SEASON_STEPS, STEP_STARS, EXTRA_STEP_GOO, seasonTrack, stepOf } from '../game/season.js';
import { lookById } from '../game/shop.js';

/** What a step gives, in a few words (for screen readers and under the big prizes). */
const rewardName = (reward) => (reward.id ? (lookById(reward.id)?.name ?? '') : reward.kind === 'freeze' ? 'Streak freeze' : `${reward.n} goo`);

/**
 * The season's whole track: 25 steps, each with its prize as a picture, the ones won ticked, the step now glowing,
 * and how season stars are earned shown as pictures, not sentences.
 */
export default function SeasonTrack({ season, log, owned, onClose }) {
  const step = stepOf(log.stars);
  const track = seasonTrack(season.theme);
  return (
    <div className="card season-page" style={{ '--season': season.theme.color }}>
      <h2>{season.theme.name}</h2>
      <p className="eyebrow">
        Season {season.number} · {season.daysLeft === 1 ? 'last day' : `${season.daysLeft} days left`}
      </p>
      <ul className="season-earn" aria-label="How to earn season stars">
        <li>
          <b>★1</b> every 1,000 points
        </li>
        <li>
          <b>★{SEASON_STARS.task}</b> a task
        </li>
        <li>
          <b>★{SEASON_STARS.daily}</b> daily jar
        </li>
        <li>
          <b>×2</b> weekly twist
        </li>
      </ul>
      <ol className="season-track">
        {track.map((reward, i) => {
          const n = i + 1;
          const isWon = n <= step;
          const isNow = n === step + 1;
          const wasOwned = reward.id && !isWon && owned.includes(reward.id);
          return (
            <li key={n} className={`${isWon ? 'won' : ''} ${isNow ? 'now' : ''} ${reward.id ? 'look' : ''} ${reward.big ? 'big' : ''}`} aria-label={`Step ${n}: ${rewardName(reward)}${isWon ? ', won' : ''}`}>
              <span className="track-n">{n}</span>
              <span className="track-prize">
                <LookArt look={reward} size={reward.big ? 72 : reward.id ? 54 : reward.kind === 'freeze' ? 48 : 34} />
              </span>
              {reward.id && <small>{wasOwned ? `${rewardName(reward)} · yours` : rewardName(reward)}</small>}
              {isNow && (
                <span className="track-meter" aria-hidden="true">
                  <i style={{ width: `${((log.stars - step * STEP_STARS) / STEP_STARS) * 100}%` }} />
                </span>
              )}
              {isWon && (
                <span className="track-tick" aria-hidden="true">
                  ✓
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <p className="season-after">
        <GooIcon /> After step {SEASON_STEPS}: +{EXTRA_STEP_GOO} goo every step, +{EXTRA_STEP_GOO * 4} every fifth
      </p>
      {onClose && (
        <button className="btn ghost" onClick={onClose}>
          Back
        </button>
      )}
    </div>
  );
}
