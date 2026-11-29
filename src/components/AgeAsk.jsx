/**
 * The age question, asked once before typing a nickname or signing in (see age.js). Neutral on purpose, as the
 * stores ask: every age is one plain button, none is picked or hinted, and nothing says what an answer changes.
 * @param onAge (years) => void
 */
const AGES = Array.from({ length: 15 }, (_, i) => i + 3);

export default function AgeAsk({ onAge, onCancel }) {
  return (
    <div className="age-ask" role="group" aria-labelledby="age-ask-title">
      <p id="age-ask-title" className="age-title">
        How old are you?
      </p>
      <div className="age-grid">
        {AGES.map((years) => (
          <button key={years} type="button" className="age-btn" onClick={() => onAge(years)}>
            {years === AGES.at(-1) ? `${years}+` : years}
          </button>
        ))}
      </div>
      {onCancel && (
        <button type="button" className="btn ghost" onClick={onCancel}>
          Not now
        </button>
      )}
    </div>
  );
}
