import GooIcon from './GooIcon.jsx';
import SlimeIcon from './SlimeIcon.jsx';
import smallStar from '../assets/home/star-icon.svg';
import star from '../assets/home/star-icon1.svg';
import plus from '../assets/home/plus-icon.svg';
import gear from '../assets/home/gear-icon.svg';

/** A count that fits its pill: 2,340 as it is, 123,400 as 123K. */
const shortCount = (n) => (n < 100000 ? n.toLocaleString('en-US') : `${Math.floor(n / 1000)}K`);

/**
 * The bar at the top of the tab pages, from the owner's Figma design: the player's slime in a ringed circle with
 * their name and level, the stars they've won and the goo they hold in pills (+ on the goo opens the Shop), and one
 * gear for the settings. Tapping the slime or the name opens the Me page; the stars open the Jars tab.
 */
export default function PlayerBar({ name, level, stars, goo, hat, avatar = { tier: 3, golden: false }, onMe, onStars, onGoo, onSettings }) {
  return (
    <div className="player-bar">
      <button className="player-id" onClick={onMe} aria-label={`Me: ${name}, level ${level}`}>
        <span className="player-avatar" aria-hidden="true">
          <SlimeIcon tier={avatar.tier} golden={avatar.golden} size={38} hat={hat} />
        </span>
        {/* On the narrowest phones the name steps aside and the level sits on the slime's circle. */}
        <span className="avatar-level" aria-hidden="true">
          {level}
        </span>
        <span className="player-text" aria-hidden="true">
          <span className="player-name">{name}</span>
          <span className="player-level">
            <img src={smallStar} alt="" />
            Lv. {level}
          </span>
        </span>
      </button>
      <div className="bar-counts">
        <button className="bar-count stars" onClick={onStars} aria-label={`${stars} stars: see your jars`}>
          <img src={star} alt="" aria-hidden="true" />
          <b>{shortCount(stars)}</b>
        </button>
        <button className="bar-count goo" onClick={onGoo} aria-label={`${goo} goo: get more in the shop`}>
          <GooIcon size={19} />
          <b>{shortCount(goo)}</b>
          <span className="bar-plus" aria-hidden="true">
            <img src={plus} alt="" />
          </span>
        </button>
        <button className="bar-gear" onClick={onSettings} aria-label="Settings">
          <img src={gear} alt="" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
