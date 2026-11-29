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

/**
 * What the prize card says under the prize: a holiday wish with a look, a new year's wish on the last door, and then
 * what comes next: more doors waiting, the next one tomorrow, or every door done (round 5: it always said "tomorrow").
 */
function prizeLine(door, opened, upTo, today) {
  const wish = door.holiday === 'hanukkah' ? 'Happy Hanukkah! ' : door.holiday === 'christmas' ? 'Merry Christmas! ' : '';
  const more = DOORS.some((d) => d.day <= upTo && d.day !== door.day && !opened.includes(d.day));
  const isNewYear = today.year >= NEW_YEAR;
  const next = more
    ? 'More doors are waiting for you.'
    : opened.length >= DOORS.length || isNewYear
      ? `That's every door. Happy ${NEW_YEAR}!`
      : 'Come back tomorrow for the next door.';
  if (door.look) return `${wish}A new look for your slimes, plus ${door.goo} goo. ${next}`;
  if (door.day === 31) return isNewYear ? `Happy ${NEW_YEAR}! ${more ? next : ''}` : `Happy New Year! See you in ${NEW_YEAR}.`;
  return next;
}

/** Hanukkah's doors carry a menorah: eight candles, one more lit each night, and the helper candle (shamash) in the
    middle, standing taller and always lit. */
function Candles({ day }) {
  const lit = day - HANUKKAH.first + 1;
  const candles = Array.from({ length: 8 }, (_, i) => <i key={i} className={i >= 8 - lit ? 'lit' : ''} />);
  return (
    <span className="door-candles" aria-hidden="true">
      {candles.slice(0, 4)}
      <i className="lit shamash" />
      {candles.slice(4)}
    </span>
  );
}

/**
 * The winter countdown: December's 31 doors under a night sky with snow and northern lights, counting down to the
 * new year. Today's door glows; a tap swings it open and the prize pops out. Missed doors can still be opened.
 * @param saved the calendar log ({ year, opened }); @param today the player's date ({ year, month, day })
 * @param onOpen (day) => the door it opened, or null; @param preview the owner's look ahead: nothing is kept
 */
export default function WinterCalendar({ saved, today, onOpen, onWear, preview = false, onClose }) {
  const { opened } = calendarLog(saved);
  const upTo = openableUpTo(today);
  // The door just opened, for its prize card, and doors opened in this visit (they swing open on screen).
  const [shown, setShown] = useState(null);
  const [swinging, setSwinging] = useState([]);
  const [isWorn, setIsWorn] = useState(false);
  const left = daysToNewYear(today);
  const collected = DOORS.filter((door) => opened.includes(door.day)).reduce((sum, door) => sum + door.goo, 0);

  const open = (door) => {
    if (door.day > upTo || opened.includes(door.day)) return;
    if (!onOpen(door.day)) return;
    setSwinging((s) => [...s, door.day]);
    // The door swings first, then the prize card.
    setTimeout(() => {
      setIsWorn(false);
      setShown(door);
    }, 650);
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
            <p className="sub">{prizeLine(shown, opened, upTo, today)}</p>
            {shown.look && !preview && (
              <button
                className="btn alt"
                disabled={isWorn}
                onClick={() => {
                  onWear(lookById(shown.look));
                  setIsWorn(true);
                }}
              >
                {isWorn ? 'Wearing it!' : 'Wear it now'}
              </button>
            )}
            <button className="btn ghost" autoFocus onClick={() => setShown(null)}>
              {preview ? 'Nice (preview)' : 'Collect'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
