import SlimeIcon from './SlimeIcon.jsx';
import Nickname from './Nickname.jsx';
import Account from './Account.jsx';
import AgeAsk from './AgeAsk.jsx';
import { useState } from 'react';
import { levelFor } from '../game/level.js';

/**
 * The player's own page, behind the person button at the top (owner: the nickname and the sign-in in one place, not
 * on the home page): their slime in its hat, the nickname to change, a few numbers, and the Rinimini Games account.
 * @param account { user, isReady } or null (the store apps have no sign-in yet)
 * @param age 'child' | 'older' | null (age.js): a child sees no sign-in; before the first sign-in the age is asked.
 */
export default function MePage({ name, onName, isNameTaken, hat, life, account, age, onAge, onFixAge, onClose }) {
  const { level } = levelFor(life.points);
  const [isAsking, setIsAsking] = useState(false);
  const isSignedIn = Boolean(account?.user);
  // The sign-in shows to a player known to be 13 or older, or one already signed in.
  const showAccount = account?.isReady && (isSignedIn || age === 'older');
  return (
    <>
      <div className="card me-page">
        <SlimeIcon tier={5} hat={hat} size={96} />
        <Nickname name={name} onChange={onName} isTaken={isNameTaken} age={age} onAge={onAge} />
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
        {!age && isAsking ? (
          <AgeAsk
            onAge={(years) => {
              setIsAsking(false);
              onAge(years);
            }}
            onCancel={() => setIsAsking(false)}
          />
        ) : (
          account?.isReady &&
          !isSignedIn &&
          !age && (
            <button className="btn alt" onClick={() => setIsAsking(true)}>
              Save to an account
            </button>
          )
        )}
        {/* The age group as set (only the group is kept, never the age), with Change: once (age.js). */}
        {age && !isSignedIn && (
          <p className="age-line">
            <span>
              Age: <b>{age === 'child' ? 'under 13' : '13 or older'}</b>
            </span>
            {onFixAge && (
              <button
                className="link-btn"
                onClick={() => {
                  onFixAge();
                  setIsAsking(true);
                }}
              >
                Change
              </button>
            )}
          </p>
        )}
        {!showAccount && onClose && (
          <button className="btn ghost" onClick={onClose}>
            Back
          </button>
        )}
      </div>
      {showAccount && <Account user={account.user} onClose={onClose} />}
    </>
  );
}
