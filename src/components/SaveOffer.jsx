import { useState } from 'react';
import SlimeIcon from './SlimeIcon.jsx';
import Account from './Account.jsx';
import AgeAsk from './AgeAsk.jsx';
import CloseButton from './CloseButton.jsx';

/**
 * Once there's something worth keeping (the third game, or a new jar opened): "Keep your slimes safe" with the Apple
 * and Google buttons, shown once and easy to put away. Only for 13 and older (the age is asked first if not known,
 * age.js); a child never sees it.
 */
export default function SaveOffer({ hat, age, onAge, onDone }) {
  const [isAsking, setIsAsking] = useState(false);
  return (
    <div className="card welcome-card" role="dialog" aria-labelledby="save-offer-title">
      <CloseButton onClick={onDone} label="Not now" />
      <span className="welcome-safe" aria-hidden="true">
        <SlimeIcon tier={6} hat={hat} size={78} className="welcome-slime" />
        <span className="welcome-heart">♥</span>
      </span>
      <h2 id="save-offer-title">Keep your slimes safe</h2>
      <p className="sub">Sign in to save your jars, hats and coins, and play on any phone.</p>
      {isAsking && !age ? (
        <AgeAsk
          onAge={(years) => {
            setIsAsking(false);
            onAge(years);
          }}
          onCancel={() => setIsAsking(false)}
        />
      ) : age === 'child' ? null : (
        <Account user={null} onAsk={age ? null : () => setIsAsking(true)} />
      )}
      <button type="button" className="link-btn" onClick={onDone}>
        Not now
      </button>
    </div>
  );
}
