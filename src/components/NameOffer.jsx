import { useState } from 'react';
import SlimeIcon from './SlimeIcon.jsx';
import Nickname from './Nickname.jsx';
import CloseButton from './CloseButton.jsx';
import { randomNickname } from '../nickname.js';

/**
 * After a new player's first game (owner: ask for the nickname at the start, but research says every screen before
 * the fun loses players, so it comes once they've played): "You're on the board as Bubbly Bean". Keep it, roll
 * another (🎲), or type your own (the age is asked first, age.js; a child rolls instead of typing).
 * @param onName (name) => refusal or null, as pickName; @param onDone (chosen) closes the card (chosen: a name was picked)
 */
export default function NameOffer({ name, hat, age, onAge, onName, onDone }) {
  const [shown, setShown] = useState(name);
  const [isTyping, setIsTyping] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [note, setNote] = useState('');
  const [spin, setSpin] = useState(0);

  const roll = () => {
    setShown(randomNickname());
    setSpin((n) => n + 1);
    setNote('');
  };
  const keep = async () => {
    if (shown === name) return onDone(true);
    setIsSaving(true);
    const refused = await onName(shown);
    setIsSaving(false);
    if (!refused) return onDone(true);
    // Someone got that one first: a fresh roll to try.
    setNote('Someone has that one. Here’s another!');
    setShown(randomNickname());
    setSpin((n) => n + 1);
  };

  return (
    <div className="card welcome-card" role="dialog" aria-labelledby="name-offer-title">
      <CloseButton onClick={onDone} label="Not now" />
      <SlimeIcon tier={5} hat={hat} size={78} className="welcome-slime" />
      <h2 id="name-offer-title">You’re on the board!</h2>
      {isTyping ? (
        <Nickname
          name={name}
          age={age}
          onAge={onAge}
          startEditing
          onChange={async (typed) => {
            const refused = await onName(typed);
            if (!refused) onDone(true);
            return refused;
          }}
          onCancel={() => setIsTyping(false)}
        />
      ) : (
        <>
          <p className="sub">Your slimes play as</p>
          <div className="welcome-name">
            <span key={spin} className="welcome-name-text" aria-live="polite">
              {shown}
            </span>
            <button type="button" className="welcome-dice" onClick={roll} aria-label="Roll another name">
              <span key={spin}>🎲</span>
            </button>
          </div>
          <p className="welcome-note" role="status">
            {note}
          </p>
          <button className="btn" onClick={keep} disabled={isSaving} autoFocus>
            {isSaving ? '…' : 'That’s me!'}
          </button>
          <button type="button" className="link-btn" onClick={() => setIsTyping(true)}>
            {age === 'child' ? 'More names' : 'Type my own name'}
          </button>
        </>
      )}
    </div>
  );
}
