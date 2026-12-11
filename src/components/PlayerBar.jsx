import { useId } from 'react';
import GooIcon from './GooIcon.jsx';
import SlimeIcon from './SlimeIcon.jsx';

/** A count that fits its pill: 2,340 as it is, 123,400 as 123K. */
const shortCount = (n) => (n < 100000 ? n.toLocaleString('en-US') : `${Math.floor(n / 1000)}K`);

function Star({ size = 21 }) {
  // Each star its own gradient: one inside a hidden part (the name on small phones) can't paint the others.
  const fill = useId();
  return (
    <svg className="bar-star" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <defs>
        <linearGradient id={fill} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFE58A" />
          <stop offset="1" stopColor="#F5B92E" />
        </linearGradient>
      </defs>
      <path
        d="M12 2.6l2.7 5.6 6.1.8c.8.1 1.1 1.1.5 1.6l-4.5 4.2 1.1 6c.1.8-.7 1.4-1.4 1L12 18.9l-5.5 2.9c-.7.4-1.5-.2-1.4-1l1.1-6-4.5-4.2c-.6-.5-.3-1.5.5-1.6l6.1-.8L11 2.6c.4-.7 1.4-.7 1.8 0z"
        fill={`url(#${fill})`}
        stroke="#E9A21A"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <path
        d="M9 7.5c.6-1.1 1.2-1.9 1.9-2.4"
        stroke="#fff7d6"
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
        opacity="0.9"
      />
    </svg>
  );
}

const Gear = (
  <svg
    viewBox="0 0 24 24"
    width="26"
    height="26"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M10.3 3.2h3.4l.5 2.4 1.9 1.1 2.3-.8 1.7 2.9-1.8 1.6v2.2l1.8 1.6-1.7 2.9-2.3-.8-1.9 1.1-.5 2.4h-3.4l-.5-2.4-1.9-1.1-2.3.8-1.7-2.9 1.8-1.6v-2.2L3.9 8.8l1.7-2.9 2.3.8 1.9-1.1z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

/**
 * The bar at the top of the tab pages, like a game's (owner's picture): the player's slime in a ringed circle with
 * their name and level, the stars they've won and the goo they hold in pills (+ on the goo opens the Shop), and one
 * gear for the settings. Tapping the slime or the name opens the Me page; the stars open the Jars tab.
 */
export default function PlayerBar({ name, level, stars, goo, hat, onMe, onStars, onGoo, onSettings }) {
  return (
    <div className="player-bar">
      <button className="player-id" onClick={onMe} aria-label={`Me: ${name}, level ${level}`}>
        <span className="player-avatar" aria-hidden="true">
          <SlimeIcon tier={3} size={40} hat={hat} />
        </span>
        {/* On the narrowest phones the name steps aside and the level sits on the slime's circle. */}
        <span className="avatar-level" aria-hidden="true">
          {level}
        </span>
        <span className="player-text" aria-hidden="true">
          <span className="player-name">{name}</span>
          <span className="player-level">
            <Star size={15} />
            Lv. {level}
          </span>
        </span>
      </button>
      <div className="bar-counts">
        <button className="bar-count stars" onClick={onStars} aria-label={`${stars} stars: see your jars`}>
          <Star />
          <b>{shortCount(stars)}</b>
        </button>
        <button className="bar-count goo" onClick={onGoo} aria-label={`${goo} goo: get more in the shop`}>
          <GooIcon size={22} />
          <b>{shortCount(goo)}</b>
          <span className="bar-plus" aria-hidden="true">
            +
          </span>
        </button>
        <button className="bar-gear" onClick={onSettings} aria-label="Settings">
          {Gear}
        </button>
      </div>
    </div>
  );
}
