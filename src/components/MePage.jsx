import { useState } from 'react';
import SlimeIcon from './SlimeIcon.jsx';
import Nickname from './Nickname.jsx';
import Account from './Account.jsx';
import AgeAsk from './AgeAsk.jsx';
import { signIn } from '../account.js';
import { CHILD_UNDER } from '../age.js';
import AvatarPicker from './AvatarPicker.jsx';
import { levelFor } from '../game/level.js';

/**
 * The player's own page, behind the person button at the top: one card with their slime in its hat, the nickname,
 * a few numbers and, at the bottom, the account (owner: one card, a ✕ to close, no Back buttons; "like a game, not a
 * webpage"). The account part shows to a player 13 or older; before the first sign-in the age is asked (age.js).
 * @param account { user, isReady } or null (no sign-in: the staging copy)
 * @param age 'child' | 'older' | null
 */
export default function MePage({ name, onName, isNameTaken, hat, onHat, hats = [], discovered = 4, avatar = { tier: 3, golden: false }, onAvatar, life, account, age, onAge, onFixAge, onClose }) {
  const { level } = levelFor(life.points);
  const [askingFor, setAskingFor] = useState(null);
  const isSignedIn = Boolean(account?.user);
  const canSignIn = account?.isReady;
  return (
    <div className="card me-page">
      <div className="me-avatar">
        <SlimeIcon tier={avatar.tier} golden={avatar.golden} hat={hat} size={104} />
      </div>
      <Nickname name={name} onChange={onName} isTaken={isNameTaken} age={age} onAge={onAge} />
      <AvatarPicker avatar={avatar} onAvatar={onAvatar} discovered={discovered} goldens={life.goldens ?? []} hats={hats} hat={hat} onHat={onHat} />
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
      {askingFor && !age ? (
        <AgeAsk
          onAge={(years) => {
            setAskingFor(null);
            onAge(years);
            // 13 or older: on to the sign-in they tapped.
            if (years >= CHILD_UNDER) signIn(askingFor);
          }}
          onCancel={() => setAskingFor(null)}
        />
      ) : (
        canSignIn &&
        (isSignedIn || age === 'older' ? (
          <Account user={account.user} />
        ) : (
          !age && <Account user={null} onAsk={setAskingFor} />
        ))
      )}
      {/* The age group as set (only the group is kept, never the age), with Change, once (age.js). */}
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
                setAskingFor(true);
              }}
            >
              Change
            </button>
          )}
        </p>
      )}
    </div>
  );
}
