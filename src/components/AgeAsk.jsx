import { useEffect, useRef, useState } from 'react';
import { ageFromBirthday } from '../age.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ROW = 44;

/**
 * One spinning wheel (like the phone's own picker): it starts on its blank label ("Month", "Year"), so nothing is
 * picked for the player. Scroll or flick it, tap a row, or use the arrow keys.
 * @param items [{ value, label }]; the first is the blank label (value null)
 */
function Wheel({ label, items, onPick }) {
  const ref = useRef(null);
  const [at, setAt] = useState(0);
  const settle = useRef(0);
  const go = (index, smooth = true) => {
    const i = Math.max(0, Math.min(items.length - 1, index));
    ref.current?.scrollTo({ top: i * ROW, behavior: smooth ? 'smooth' : 'auto' });
  };
  useEffect(() => {
    onPick(items[at].value);
  }, [at]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div
      className="bday-wheel"
      ref={ref}
      tabIndex={0}
      role="listbox"
      aria-label={label}
      aria-activedescendant={`${label}-${at}`}
      onScroll={(event) => {
        const top = event.currentTarget.scrollTop;
        clearTimeout(settle.current);
        settle.current = setTimeout(() => setAt(Math.round(top / ROW)), 60);
      }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowDown') go(at + 1);
        else if (event.key === 'ArrowUp') go(at - 1);
        else return;
        event.preventDefault();
      }}
    >
      {items.map((item, i) => (
        <div
          key={item.label}
          id={`${label}-${i}`}
          role="option"
          aria-selected={i === at}
          className={`bday-row ${i === at ? 'on' : ''} ${item.value == null ? 'blank' : ''}`}
          onClick={() => go(i)}
        >
          {item.label}
        </div>
      ))}
    </div>
  );
}

/**
 * The age question, asked once before signing in, buying coins or typing a nickname (see age.js). The birthday's
 * month and year on two wheels (owner's pick, the way big games ask), and the game works the age out. Neutral on
 * purpose, as the stores ask: both wheels start blank, nothing is hinted, and only the age group is kept.
 * @param onAge (years) => void
 */
export default function AgeAsk({ onAge, onCancel }) {
  const [month, setMonth] = useState(null);
  const [year, setYear] = useState(null);
  const thisYear = new Date().getFullYear();
  const months = [{ value: null, label: 'Month' }, ...MONTHS.map((name, i) => ({ value: i + 1, label: name }))];
  const years = [{ value: null, label: 'Year' }, ...Array.from({ length: 100 }, (_, i) => ({ value: thisYear - i, label: String(thisYear - i) }))];
  const isPicked = month != null && year != null;
  return (
    <div className="age-ask" role="group" aria-labelledby="age-ask-title">
      <p id="age-ask-title" className="age-title">
        When is your birthday?
      </p>
      <div className="bday">
        <span className="bday-band" aria-hidden="true" />
        <Wheel label="Month" items={months} onPick={setMonth} />
        <Wheel label="Year" items={years} onPick={setYear} />
      </div>
      <button type="button" className="btn age-ok" disabled={!isPicked} onClick={() => onAge(ageFromBirthday(month, year))}>
        OK
      </button>
      {onCancel && (
        <button type="button" className="link-btn" onClick={onCancel}>
          Not now
        </button>
      )}
    </div>
  );
}
