import { levelFor } from '../game/level.js';

/** The player's level, a bar to the next one, and (on the game-over card) the XP this game added growing in. */
export default function LevelBar({ points, gained = 0 }) {
  const { level, have, need } = levelFor(points);
  const before = Math.max(0, have - Math.floor(gained / 100));
  return (
    <div className="level-bar" role="img" aria-label={`Level ${level}: ${have} of ${need} XP`}>
      <span className="level-badge">
        <small>LV</small>
        {level}
      </span>
      <span className="next-unlock-bar" aria-hidden="true">
        <i className="was" style={{ width: `${(before / need) * 100}%` }} />
        <i className="now" style={{ width: `${(have / need) * 100}%` }} />
      </span>
      <small className="level-xp">
        {have}/{need}
      </small>
    </div>
  );
}
