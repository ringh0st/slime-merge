import { useEffect, useState } from 'react';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'back', '0', 'ok'];

/**
 * The age question, asked once before typing a nickname or signing in (see age.js). Neutral on purpose, as the
 * stores ask: nothing hinted and nothing said about what an answer changes. The age is tapped in on chunky number
 * keys and shows in a big bubble (owner: the text box looked like a form); it takes the whole number before OK, so
 * 41 can't be taken for 4 (the owner tapped 4 on the old row of age buttons). A keyboard can type it too.
 * @param onAge (years) => void
 */
export default function AgeAsk({ onAge, onCancel }) {
  const [typed, setTyped] = useState('');
  const years = Number(typed);
  const isAge = /^\d{1,3}$/.test(typed) && years >= 1 && years <= 120;

  const press = (key) => {
    if (key === 'ok') return isAge && onAge(years);
    if (key === 'back') return setTyped((t) => t.slice(0, -1));
    setTyped((t) => (t === '0' ? key : (t + key).slice(0, 3)));
  };
  useEffect(() => {
    const onKey = (event) => {
      if (/^\d$/.test(event.key)) press(event.key);
      else if (event.key === 'Backspace') press('back');
      else if (event.key === 'Enter') press('ok');
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="age-ask" role="group" aria-labelledby="age-ask-title">
      <p id="age-ask-title" className="age-title">
        How old are you?
      </p>
      <span key={typed} className={`age-bubble ${typed ? '' : 'empty'}`} aria-live="polite" aria-label={typed ? `${typed} years` : 'No age yet'}>
        {typed || '?'}
      </span>
      <div className="age-keys">
        {KEYS.map((key) => (
          <button
            key={key}
            type="button"
            className={`age-key ${key === 'ok' ? 'ok' : ''} ${key === 'back' ? 'back' : ''}`}
            disabled={key === 'ok' ? !isAge : key === 'back' ? !typed : false}
            onClick={() => press(key)}
            aria-label={key === 'ok' ? 'OK' : key === 'back' ? 'Delete' : key}
          >
            {key === 'ok' ? '✓' : key === 'back' ? '⌫' : key}
          </button>
        ))}
      </div>
      {onCancel && (
        <button type="button" className="link-btn" onClick={onCancel}>
          Not now
        </button>
      )}
    </div>
  );
}
