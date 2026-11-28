import { levelFor } from '../game/level.js';

/**
 * The player's level as one slim bar from this level's number to the next (owner: the badge, bar and "84/120"
 * looked bolted together). The XP numbers are only in the label, for screen readers.
 */
export default function LevelBar({ points }) {
  const { level, have, need } = levelFor(points);
  return (
    <div className="level-bar" role="img" aria-label={`Level ${level}: ${have} of ${need} XP to level ${level + 1}`}>
      <span className="level-num">
        <small>LEVEL</small>
        {level}
      </span>
      <span className="level-track" aria-hidden="true">
        <i style={{ width: `${Math.max(4, (have / need) * 100)}%` }} />
      </span>
      <span className="level-num next">{level + 1}</span>
    </div>
  );
}
