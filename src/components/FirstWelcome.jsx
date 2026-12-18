import { useState } from 'react';
import SlimeIcon from './SlimeIcon.jsx';
import Nickname from './Nickname.jsx';
import Account from './Account.jsx';
import AgeAsk from './AgeAsk.jsx';
import GooIcon from './GooIcon.jsx';
import DiceButton from './DiceButton.jsx';
import { GAME_NAME } from '../appInfo.js';
import { randomNickname } from '../nickname.js';
import { signIn } from '../account.js';
import { CHILD_UNDER } from '../age.js';
import { SIGNIN_GIFT } from '../signinGift.js';

/** Little slimes floating round the welcome (tier, size, where). */
const FLOATERS = [
  { tier: 3, size: 46, left: '6%', top: '30%' },
  { tier: 2, size: 40, right: '8%', top: '26%' },
  { tier: 1, size: 34, left: '9%', top: '60%' },
  { tier: 4, size: 44, right: '7%', top: '56%' },
];

/**
 * The very first open (owner's pick from the mocks): the game has already picked a nickname ("Hi! You are Bubbly
 * Bean"), the die rolls another and "Type my own name" types one; one big Play; and "Save your slimes" with Apple
 * and Google and a 500-coin gift. Signing in asks the age first (age.js); a child never sees sign-in.
 * @param onName (name) => refusal or null, as pickName; @param onPlay () => void, on to the game
 */
export default function FirstWelcome({ name, age, onAge, onName, user, canSignIn, onPlay }) {
  const [shown, setShown] = useState(name);
  const [spin, setSpin] = useState(0);
  const [isTyping, setIsTyping] = useState(false);
  // The sign-in tapped while the age isn't known: the age is asked first, then on to it.
  const [askingFor, setAskingFor] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [note, setNote] = useState('');

  const roll = () => {
    setShown(randomNickname());
    setSpin((n) => n + 1);
    setNote('');
  };
  const play = async () => {
    if (shown !== name) {
      setIsSaving(true);
      const refused = await onName(shown);
      setIsSaving(false);
      if (/taken/i.test(refused ?? '')) {
        // Someone has that one: a fresh roll to keep or roll again.
        roll();
        setNote('Someone has that one. Here’s another!');
        return;
      }
      // Offline the name can't be checked: play with the one the game gave (it can be changed later).
    }
    onPlay();
  };

  return (
    <div className="first-welcome" role="dialog" aria-labelledby="first-welcome-title">
      {!askingFor &&
        FLOATERS.map(({ tier, size, ...at }) => (
          <span key={tier} className="first-floater" style={at} aria-hidden="true">
            <SlimeIcon tier={tier} size={size} />
          </span>
        ))}
      <h1 id="first-welcome-title" className="splash-title first-title">
        {[...GAME_NAME].map((letter, i) => (
          <span key={i} style={{ '--i': i }}>
            {letter === ' ' ? '\u00a0' : letter}
          </span>
        ))}
      </h1>
      <p className="splash-tag">Drop. Match. Merge.</p>
      <SlimeIcon tier={5} size={askingFor ? 84 : 132} className="first-hero" />
      {askingFor ? (
        <AgeAsk
          onAge={(years) => {
            setAskingFor(null);
            onAge(years);
            if (years >= CHILD_UNDER) signIn(askingFor);
          }}
          onCancel={() => setAskingFor(null)}
        />
      ) : isTyping ? (
        <Nickname
          name={name}
          age={age}
          onAge={onAge}
          startEditing
          onChange={async (typed) => {
            const refused = await onName(typed);
            if (!refused) onPlay();
            return refused;
          }}
          onCancel={() => setIsTyping(false)}
        />
      ) : (
        <>
          <p className="first-hi">Hi! You are</p>
          <div className="first-name">
            <span key={spin} className="first-name-text" aria-live="polite">
              {shown}
            </span>
            <DiceButton spin={spin} onRoll={roll} />
          </div>
          <p className="welcome-note" role="status">
            {note}
          </p>
          <button type="button" className="link-btn" onClick={() => setIsTyping(true)}>
            {age === 'child' ? 'More names' : 'Type my own name'}
          </button>
        </>
      )}
      {!askingFor && (
        <button className="btn first-play" onClick={play} disabled={isSaving}>
          Play!
        </button>
      )}
      {!askingFor && canSignIn && age !== 'child' && !user && (
        <div className="first-save">
          <span className="first-save-text">
            <b>Save your slimes</b>
            <span className="gift-tag">
              <GooIcon size={18} /> +{SIGNIN_GIFT} coins
            </span>
          </span>
          <Account user={null} onAsk={age ? null : setAskingFor} logosOnly />
        </div>
      )}
    </div>
  );
}
