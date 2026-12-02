import { useEffect, useState } from 'react';
import { freeNames, nameProblem, tidyName } from '../records.js';
import { randomNickname } from '../nickname.js';
import AgeAsk from './AgeAsk.jsx';

/** Friendly words for suggestions when a name is taken ("Rini" → "Rini Star", "Rini 27"…). */
const ADD_ONS = ['Star', 'Mochi', 'Jelly', 'Bubbles', 'Sparkle', 'Puff', 'Gloop', 'Sunny'];

/** Names like `base` to suggest, each within 16 characters (a few with a number, a few with a friendly word). */
function nearNames(base) {
  const numbers = Array.from({ length: 4 }, () => String(2 + Math.floor(Math.random() * 98)));
  const words = [...ADD_ONS].sort(() => Math.random() - 0.5).slice(0, 4);
  return [...words.map((word) => `${base.slice(0, 15 - word.length)} ${word}`), ...numbers.map((n) => `${base.slice(0, 15 - n.length)} ${n}`)];
}

/**
 * The player's nickname: the name their scores show under on every board. A chip that says it (or asks for one);
 * tapping it opens a small form. Once a nickname is set, scores save by themselves after each game.
 * A name belongs to whoever took it first (owner: names must be unique), so the form says while typing whether a
 * name is free (✓) or someone else's, and a taken name brings up a few free names like it, one tap each. A name
 * found taken later turns the chip pink and asks for a new one.
 * The first time, the player's age is asked (age.js): a child (under 13) rolls a name from friendly words instead
 * of typing one, so nobody under 13 can put their real name or anything else on a public board.
 * @param age 'child' | 'older' | null; @param onAge (years) => void, keeps the answer
 */
export default function Nickname({ name, onChange, isTaken = false, age = 'older', onAge, startEditing = false, onCancel = null }) {
  // `startEditing`: opens straight on the form (the first-game name card); `onCancel` is told when it's closed.
  const [isEditing, setIsEditing] = useState(startEditing);
  const [typed, setTyped] = useState(name);
  const [problem, setProblem] = useState(null);
  const [isChecking, setIsChecking] = useState(false);
  // Whether the name typed is free: 'free' | 'taken' | null (not checked, or the player's own name).
  const [free, setFree] = useState(null);
  // Free names like a taken one, offered as one-tap choices.
  const [suggestions, setSuggestions] = useState([]);

  /** Looks for free names like a taken one. */
  const suggestFor = async (taken) => {
    const list = await freeNames(nearNames(taken));
    setSuggestions((list ?? []).slice(0, 3));
  };

  // While typing: a short pause, then the server says if the name is free (nothing is claimed yet).
  const tidy = tidyName(typed);
  const isOwnName = tidy.toLowerCase() === (name ?? '').toLowerCase();
  useEffect(() => {
    if (!isEditing || isOwnName || nameProblem(tidy)) return undefined;
    let current = true;
    const timer = setTimeout(() => {
      freeNames([tidy]).then((list) => {
        if (!current || !list) return;
        setFree(list.length ? 'free' : 'taken');
        if (!list.length) suggestFor(tidy);
      });
    }, 450);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [tidy, isEditing, isOwnName]);

  // A name is checked with the server first: one somebody else has can't be used (onChange says why).
  const save = async (value) => {
    const issue = nameProblem(value);
    if (issue) return setProblem(issue);
    setIsChecking(true);
    const refused = await onChange(tidyName(value));
    setIsChecking(false);
    if (refused) {
      setProblem(refused);
      if (/taken/i.test(refused)) {
        setFree('taken');
        suggestFor(tidyName(value));
      }
      return;
    }
    setProblem(null);
    setSuggestions([]);
    setFree(null);
    setIsEditing(false);
  };
  const submit = (event) => {
    event.preventDefault();
    save(typed);
  };

  const cancel = () => {
    setTyped(name);
    setProblem(null);
    setSuggestions([]);
    setFree(null);
    setIsEditing(false);
    onCancel?.();
  };

  if (!isEditing) {
    return (
      <button
        className={`name-chip ${name ? '' : 'ask'} ${isTaken ? 'taken' : ''}`}
        onClick={() => {
          setTyped(age === 'child' ? randomNickname() : name);
          setIsEditing(true);
          // A name somebody else got first: the form opens with free names like it.
          if (isTaken && name) suggestFor(name);
        }}
      >
        {name && isTaken ? (
          <>
            <b>{name}</b> is someone else’s · pick a new name
          </>
        ) : name ? (
          <>
            Playing as <b>{name}</b>
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-label="Change">
              <path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" />
            </svg>
          </>
        ) : (
          'Pick your nickname'
        )}
      </button>
    );
  }

  if (!age) return <AgeAsk onAge={onAge} onCancel={cancel} />;

  if (age === 'child') {
    return (
      <div className="save-score name-form name-roll">
        <span className="roll-name" aria-live="polite">
          {typed || name}
        </span>
        <button
          type="button"
          className="btn ghost roll-btn"
          aria-label="Roll a new name"
          onClick={() => {
            setTyped(randomNickname());
            setFree(null);
            setProblem(null);
          }}
        >
          🎲
        </button>
        <button type="button" className="btn save" disabled={isChecking || isOwnName} onClick={() => save(typed)}>
          {isChecking ? '…' : 'Save'}
        </button>
        {name && (
          <button type="button" className="btn ghost cancel" onClick={cancel} aria-label="Cancel">
            ✕
          </button>
        )}
        <p className={`name-status ${problem ? 'bad' : ''}`} role="status" aria-live="polite">
          {problem ? 'Someone has that one. Roll again!' : 'Tap 🎲 for a new name.'}
        </p>
      </div>
    );
  }

  const shown = isOwnName || nameProblem(tidy) ? null : free;
  return (
    // Escape or the ✕ puts the name back as it was (the only way out used to be Save).
    <form className="save-score name-form" onSubmit={submit} onKeyDown={(event) => event.key === 'Escape' && cancel()}>
      <span className={`name-field ${shown ?? ''}`}>
        <input
          value={typed}
          onChange={(event) => {
            setTyped(event.target.value);
            setFree(null);
            setProblem(null);
          }}
          placeholder="Your nickname"
          aria-label="Your nickname"
          aria-describedby="name-status"
          maxLength={16}
          autoComplete="nickname"
          enterKeyHint="done"
          autoFocus
        />
        {shown && (
          <i className="name-mark" aria-hidden="true">
            {shown === 'free' ? '✓' : '✗'}
          </i>
        )}
      </span>
      <button className="btn save" disabled={isChecking || shown === 'taken'}>
        {isChecking ? '…' : 'Save'}
      </button>
      {name && (
        <button type="button" className="btn ghost cancel" onClick={cancel} aria-label="Cancel">
          ✕
        </button>
      )}
      <p id="name-status" className={`name-status ${shown === 'taken' || problem ? 'bad' : ''}`} role="status" aria-live="polite">
        {problem ?? (shown === 'taken' ? `${tidy} is someone else’s name.` : shown === 'free' ? `${tidy} is free!` : '')}
      </p>
      {suggestions.length > 0 && (shown === 'taken' || problem) && (
        <div className="name-suggestions">
          <small>Free names like it:</small>
          {suggestions.map((suggestion) => (
            <button
              type="button"
              key={suggestion}
              className="name-suggestion"
              onClick={() => {
                setTyped(suggestion);
                setFree('free');
                save(suggestion);
              }}
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}
    </form>
  );
}
