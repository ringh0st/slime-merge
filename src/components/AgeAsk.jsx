import { useState } from 'react';

/**
 * The age question, asked once before typing a nickname or signing in (see age.js). Neutral on purpose, as the
 * stores ask: a box for the age and OK, nothing hinted and nothing said about what an answer changes. (It was a row
 * of buttons from 3 to 17+ before; the owner tried to type 41, tapped the 4, and was taken for a 4-year-old.)
 * @param onAge (years) => void
 */
export default function AgeAsk({ onAge, onCancel }) {
  const [typed, setTyped] = useState('');
  const years = Number(typed);
  const isAge = /^\d{1,3}$/.test(typed) && years >= 1 && years <= 120;
  return (
    <form
      className="age-ask"
      aria-labelledby="age-ask-title"
      onSubmit={(event) => {
        event.preventDefault();
        if (isAge) onAge(years);
      }}
    >
      <label id="age-ask-title" className="age-title" htmlFor="age-input">
        How old are you?
      </label>
      <div className="age-row">
        <input
          id="age-input"
          className="age-input"
          value={typed}
          onChange={(event) => setTyped(event.target.value.replace(/\D/g, '').slice(0, 3))}
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          enterKeyHint="done"
          placeholder="Age"
          aria-label="Your age in years"
          autoFocus
        />
        <button className="btn save" disabled={!isAge}>
          OK
        </button>
      </div>
      {onCancel && (
        <button type="button" className="btn ghost" onClick={onCancel}>
          Not now
        </button>
      )}
    </form>
  );
}
