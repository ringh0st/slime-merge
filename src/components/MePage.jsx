import SlimeIcon from './SlimeIcon.jsx';
import Nickname from './Nickname.jsx';
import Account from './Account.jsx';
import { levelFor } from '../game/level.js';

/**
 * The player's own page, behind the person button at the top (owner: the nickname and the sign-in in one place, not
 * on the home page): their slime in its hat, the nickname to change, a few numbers, and the Rinimini Games account.
 * @param account { user, isReady } or null (the store apps have no sign-in yet)
 */
export default function MePage({ name, onName, isNameTaken, hat, life, account, onClose }) {
  const { level } = levelFor(life.points);
  return (
    <>
      <div className="card me-page">
        <SlimeIcon tier={5} hat={hat} size={96} />
        <Nickname name={name} onChange={onName} isTaken={isNameTaken} />
        <ul className="me-stats">
          <li>
            <b>{level}</b>
            <small>Level</small>
          </li>
          <li>
            <b>{life.games.toLocaleString()}</b>
            <small>Games</small>
          </li>
          <li>
            <b>{life.best.toLocaleString()}</b>
            <small>Best</small>
          </li>
        </ul>
        {!account && onClose && (
          <button className="btn ghost" onClick={onClose}>
            Back
          </button>
        )}
      </div>
      {account?.isReady && <Account user={account.user} onClose={onClose} />}
    </>
  );
}
