import { useState } from 'react';
import GooIcon from './GooIcon.jsx';
import LookArt from './LookArt.jsx';
import Snowfall from './Snowfall.jsx';
import { DOORS, HANUKKAH, NEW_YEAR, calendarLog, daysToNewYear, openableUpTo } from '../game/calendar.js';
import { lookById } from '../game/shop.js';

/** The little picture inside an opened door, or the prize card: goo, or a look with its goo beside it. */
function Prize({ door, size }) {
  const look = door.look && lookById(door.look);
  return (
    <span className="door-prize">
      {look ? <LookArt look={look} size={size} /> : <GooIcon size={size * 0.62} />}
      <b>
        {look && <GooIcon size={size * 0.22} />}+{door.goo}
      </b>
    </span>
  );
}

/** Hanukkah's doors carry a row of candles, one more lit each night. */
function Candles({ day }) {
  const lit = day - HANUKKAH.first + 1;
  return (
    <span className="door-candles" aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => (
        <i key={i} className={i < lit ? 'lit' : ''} />
      ))}
    </span>
  );
}

/**
 * The winter countdown: December's 31 doors under a night sky with snow and northern lights, counting down to the
 * new year. Today's door glows; a tap swings it open and the prize pops out. Missed doors can still be opened.
 * @param saved the calendar log ({ year, opened }); @param today the player's date ({ year, month, day })
 * @param onOpen (day) => the door it opened, or null; @param preview the owner's look ahead: nothing is kept
 */
export default function WinterCalendar({ saved, today, onOpen, preview = false, onClose }) {
  const { opened } = calendarLog(saved);
  const upTo = openableUpTo(today);
  // The door just opened, for its prize card, and doors opened in this visit (they swing open on screen).
  const [shown, setShown] = useState(null);
  const [swinging, setSwinging] = useState([]);
  const left = daysToNewYear(today);
  const collected = DOORS.filter((door) => opened.includes(door.day)).reduce((sum, door) => sum + door.goo, 0);

  const open = (door) => {
    if (door.day > upTo || opened.includes(door.day)) return;
    if (!onOpen(door.day)) return;
    setSwinging((s) => [...s, door.day]);
    // The door swings first, then the prize card.
    setTimeout(() => setShown(door), 650);
  };

  return (
    <div className="card winter-cal">
      <header className="cal-sky">
        <span className="aurora" aria-hidden="true" />
        <Snowfall />
        <p className="cal-eyebrow">Winter countdown{preview ? ' · preview' : ''}</p>
        <h2 className="cal-year" aria-label={`Counting down to ${NEW_YEAR}`}>
          {String(NEW_YEAR)
            .split('')
            .map((digit, i) => (
              <span key={i} style={{ animationDelay: `${i * 0.12}s` }}>
                {digit}
              </span>
            ))}
        </h2>
        <p className="cal-left">{left > 1 ? `${left} days to go` : left === 1 ? 'Tonight!' : `Happy ${NEW_YEAR}!`}</p>
        <div className="cal-meter" role="img" aria-label={`${collected} of 1,000 goo collected`}>
          <span style={{ width: `${collected / 10}%` }} />
          <b>
            <GooIcon size={16} /> {collected.toLocaleString()} / 1,000
          </b>
        </div>
      </header>

      <ol className="cal-grid">
        {DOORS.map((door) => {
          const isOpen = opened.includes(door.day);
          const isReady = !isOpen && door.day <= upTo;
          const isToday = today.month === 12 && door.day === today.day;
          const state = isOpen ? 'open' : isReady ? 'ready' : 'locked';
          return (
            <li key={door.day} className={`cal-cell ${door.day === 31 ? 'eve' : ''}`}>
              <button
                className={`cal-door ${state} ${isToday ? 'today' : ''} ${door.holiday ?? ''} ${swinging.includes(door.day) ? 'swing' : ''} tint-${door.day % 5}`}
                onClick={() => open(door)}
                disabled={state === 'locked'}
                aria-label={`December ${door.day}${isOpen ? `, opened: ${door.goo} goo${door.look ? ` and ${lookById(door.look).name}` : ''}` : isReady ? ', ready to open' : ', not yet'}`}
              >
                <span className="door-inside" aria-hidden="true">
                  <Prize door={door} size={door.day === 31 ? 48 : 34} />
                </span>
                <span className="door-front" aria-hidden="true">
                  {door.holiday === 'hanukkah' && <Candles day={door.day} />}
                  {door.look && <i className="door-bow" />}
                  <b>{door.day}</b>
                  {door.day === 31 && <small>New Year’s Eve ✦ {NEW_YEAR}</small>}
                  {state === 'locked' && <i className="door-flake">❄</i>}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <p className="hint always">A new door every day of December. Missed one? It waits for you until January 7.</p>
      {onClose && (
        <button className="btn ghost" onClick={onClose}>
          Back
        </button>
      )}

      {shown && (
        <div className="overlay cal-reveal" onClick={() => setShown(null)}>
          <div className="card small prize-card" role="dialog" aria-labelledby="prize-title" onClick={(e) => e.stopPropagation()}>
            <span className="prize-rays" aria-hidden="true" />
            <p className="cal-eyebrow">December {shown.day}</p>
            <div className="prize-big">
              <Prize door={shown} size={96} />
            </div>
            <h2 id="prize-title">{shown.look ? lookById(shown.look).name : `+${shown.goo} goo`}</h2>
            <p className="sub">
              {shown.look
                ? `${shown.holiday === 'hanukkah' ? 'Happy Hanukkah! ' : shown.holiday === 'christmas' ? 'Merry Christmas! ' : ''}Yours to wear, from the shop's My looks. Plus ${shown.goo} goo.`
                : shown.day === 31
                  ? `Happy New Year! See you in ${NEW_YEAR}.`
                  : 'Come back tomorrow for the next door.'}
            </p>
            <button className="btn" autoFocus onClick={() => setShown(null)}>
              {preview ? 'Nice (preview)' : 'Collect'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
