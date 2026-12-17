import { isArenaOpen } from '../stage.js';
import { isInstalled } from '../install.js';
import SlimeIcon from './SlimeIcon.jsx';
import swordIcon from '../assets/icons/sword.png';
import missionIcon from '../assets/icons/mission.png';

const Chevron = (
  <svg
    viewBox="0 0 24 24"
    width="18"
    height="18"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M9 5l7 7-7 7" />
  </svg>
);

/**
 * The More tab (owner's design has Home, Jars, Shop, Top, More): the Slime Arena first, then the player's own page,
 * the slime book, how to play, adding the game to the Home Screen, and the privacy policy.
 * @param open opens a page from here, so its back arrow comes back to More
 */
export default function MorePage({ name, hat, avatar = { tier: 3, golden: false }, onHowTo, open }) {
  const rows = [
    {
      id: 'arena',
      art: <img className="more-icon" src={swordIcon} alt="" />,
      title: 'Slime Arena',
      text: isArenaOpen ? 'Play a friend at the same time · win coins' : 'Coming soon: battle a friend',
    },
    {
      id: 'account',
      art: <SlimeIcon tier={avatar.tier} golden={avatar.golden} size={40} hat={hat} />,
      title: name || 'Me',
      text: 'Your name, your progress, saving it',
    },
    {
      id: 'book',
      art: <SlimeIcon tier={6} size={40} />,
      title: 'Slime book',
      text: 'Every slime and hat you have found',
    },
    {
      id: 'howto',
      art: <img className="more-icon" src={missionIcon} alt="" />,
      title: 'How to play',
      text: 'Drop, match, merge in pictures',
    },
    ...(isInstalled()
      ? []
      : [
          {
            id: 'install',
            art: <span className="more-emoji">📲</span>,
            title: 'Add to Home Screen',
            text: 'Play like an app, full screen',
          },
        ]),
  ];
  return (
    <div className="more-page">
      <h2>More</h2>
      <ul className="more-list">
        {rows.map((row) => (
          <li key={row.id}>
            <button className="more-row" onClick={() => (row.id === 'howto' ? onHowTo() : open(row.id))}>
              <span className="more-art" aria-hidden="true">
                {row.art}
              </span>
              <span className="more-text">
                <b>{row.title}</b>
                <small>{row.text}</small>
              </span>
              {Chevron}
            </button>
          </li>
        ))}
      </ul>
      <a
        className="privacy-link"
        href="https://slime.lumipals.app/privacy.html"
        target="_blank"
        rel="noopener noreferrer"
      >
        Privacy
      </a>
    </div>
  );
}
