import { useState } from 'react';
import GooIcon from './GooIcon.jsx';
import { SIGNIN_GIFT } from '../signinGift.js';
import Account from './Account.jsx';
import AgeAsk from './AgeAsk.jsx';
import { signIn } from '../account.js';
import { CHILD_UNDER } from '../age.js';
import CloseButton from './CloseButton.jsx';

/**
 * Once there's something worth keeping (after the first game for a player who saw the welcome screen; the third game
 * or a new jar for players from before): "Keep your slimes safe!" with the Apple and Google buttons and the 500-coin
 * sign-in gift, shown once and easy to put away. Only for 13 and older (the age is asked first if not known,
 * age.js); a child never sees it.
 */
export default function SaveOffer({ age, onAge, onDone }) {
  const [askingFor, setAskingFor] = useState(null);
  return (
    <div className="card welcome-card" role="dialog" aria-labelledby="save-offer-title">
      <CloseButton onClick={onDone} label="Not now" />
      <span className="gift-big" aria-hidden="true">
        <GooIcon size={46} /> +{SIGNIN_GIFT}
      </span>
      <h2 id="save-offer-title">Keep your slimes safe!</h2>
      <p className="sub">
        Sign in and get <b>{SIGNIN_GIFT} coins</b>.
        <br />
        Play on any phone.
      </p>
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
      ) : age === 'child' ? null : (
        <Account user={null} onAsk={age ? null : setAskingFor} />
      )}
      <button type="button" className="link-btn" onClick={onDone}>
        Later
      </button>
    </div>
  );
}
