import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { sfx } from '../game/audio.js';
import { haptic } from '../native.js';
import GooIcon from './GooIcon.jsx';
import LookArt from './LookArt.jsx';
import Snowfall from './Snowfall.jsx';
import SlimeIcon from './SlimeIcon.jsx';
import { DOORS, NEW_YEAR, calendarLog, daysToNewYear, openableUpTo } from '../game/calendar.js';
import { lookById } from '../game/shop.js';

/** The little picture inside an opened door, or the prize card: goo, or a look with its goo beside it. */
export function Prize({ door, size }) {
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
export function prizeLine(door, opened, upTo, today) {
  const wish = door.holiday === 'hanukkah' ? 'Happy Hanukkah! ' : door.holiday === 'christmas' ? 'Merry Christmas! ' : '';
  const more = DOORS.some((d) => d.day <= upTo && d.day !== door.day && !opened.includes(d.day));
  const isNewYear = today.year >= NEW_YEAR;
  const next = more
    ? 'More doors are waiting for you.'
    : opened.length >= DOORS.length || isNewYear
      ? `That's every door. Happy ${NEW_YEAR}!`
      : 'Come back tomorrow for the next door.';
  if (door.look) return `${wish}A new look for your slimes, plus ${door.goo} coins. ${next}`;
  if (door.day === 31) return isNewYear ? `Happy ${NEW_YEAR}! ${more ? next : ''}` : `Happy New Year! See you in ${NEW_YEAR}.`;
  return next;
}

/** Hanukkah's doors carry one little slime glowing like a candle (owner: no menorah, "just one light slime"). */
function LightSlime() {
  return (
    <span className="door-light" aria-hidden="true">
      <SlimeIcon tier={1} size={20} color="#ffe9a0" />
    </span>
  );
}

/** The present's colors: icy for a plain day, blue and silver for Hanukkah, red and green for Christmas, gold for the eve. */
const WRAPS = {
  plain: ['#7cc4ff', '#3a7fe0', '#ffd45e'],
  hanukkah: ['#6aa8ff', '#2d5fc4', '#e9eef7'],
  christmas: ['#ff6b7a', '#c4283c', '#3fbf7f'],
  newyear: ['#ffd45e', '#e69a12', '#ffffff'],
};

/** A wrapped present: a box, a lid with a bow, ribbons; `isOpen` throws the lid off. */
function Present({ holiday, isOpen }) {
  const [box, deep, ribbon] = WRAPS[holiday] ?? WRAPS.plain;
  return (
    <svg className={`present ${isOpen ? 'open' : ''}`} viewBox="0 0 200 200" width="190" height="190" aria-hidden="true">
      {/* A soft shadow drawn in, not a filter: a filter on a moving picture is redrawn every frame and stutters on phones */}
      <ellipse className="present-shadow" cx="100" cy="192" rx="66" ry="7" fill="#000" opacity=".28" />
      <g className="present-box">
        <rect x="30" y="86" width="140" height="100" rx="14" fill={box} stroke={deep} strokeWidth="6" />
        <rect x="88" y="86" width="24" height="100" fill={ribbon} />
        <rect x="30" y="86" width="140" height="22" fill={deep} opacity=".25" />
      </g>
      <g className="present-lid">
        <rect x="20" y="62" width="160" height="34" rx="10" fill={box} stroke={deep} strokeWidth="6" />
        <rect x="88" y="62" width="24" height="34" fill={ribbon} />
        <path d="M100 62 C80 30 52 34 58 50 C62 62 86 62 100 62 C114 62 138 62 142 50 C148 34 120 30 100 62Z" fill={ribbon} stroke={deep} strokeWidth="5" strokeLinejoin="round" />
        <circle cx="100" cy="60" r="9" fill={ribbon} stroke={deep} strokeWidth="5" />
      </g>
    </svg>
  );
}

/** Confetti: a handful of bits in winter colors flying out from the middle. */
const CONFETTI = Array.from({ length: 26 }, (_, i) => ({
  angle: (i / 26) * 360 + (i % 3) * 7,
  far: 120 + (i % 5) * 34,
  color: ['#ffe08a', '#ff8ec4', '#7cc4ff', '#6fe6bd', '#ffffff'][i % 5],
  delay: (i % 4) * 0.03,
}));

/**
 * Opening a door (owner: "a better gift opening effect"): the screen dims, a wrapped present drops in and wiggles,
 * then bursts open (lid off, light rays, confetti, a jingle) and the prize rises out big, with the words and buttons
 * under it. A tap on the present opens it at once; reduced motion skips straight to the prize.
 * `waitForTap` (the gift waiting when the app opens): the present keeps wiggling under "Tap to open!" until it's
 * tapped, so the opening is the player's own (and the tap lets the phone play its sound); `onOpened` runs then.
 * `art`: { whole, box, lid? }, a picture from the owner's icon pack in place of the drawn present: `whole` until it opens, then the open
 * `box` (a chest) stays under the prize, with the `lid` flying off if it has one. `bare`: the prize floats on its own, without a card (the opening gift).
 */
export function GiftBurst({ door, children, onClose, waitForTap = false, onOpened, art, bare = false }) {
  const isCalm = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const [stage, setStage] = useState(isCalm && !waitForTap ? 'open' : 'drop');
  useEffect(() => {
    if (stage !== 'drop') return undefined;
    const wiggle = setTimeout(() => sfx.giftWiggle(), 650);
    const open = waitForTap ? null : setTimeout(() => setStage('open'), 1300);
    return () => {
      clearTimeout(wiggle);
      clearTimeout(open);
    };
  }, [stage, waitForTap]);
  useEffect(() => {
    if (stage !== 'open') return;
    onOpened?.();
    sfx.giftOpen();
    haptic('success');
  }, [stage]); // eslint-disable-line react-hooks/exhaustive-deps
  // While the present is up, the calendar behind it (northern lights, snow) rests: hidden under the dark, it still
  // cost the phone frames, and the present is what should move smoothly.
  useEffect(() => {
    document.body.classList.add('gift-open');
    return () => document.body.classList.remove('gift-open');
  }, []);
  // Drawn at the top of the page, over everything (the calendar card's own animation would trap a fixed overlay).
  return createPortal(
    <div className={`overlay cal-reveal gift-burst ${stage} ${waitForTap ? 'waiting' : ''}`} onClick={() => (stage === 'drop' ? setStage('open') : onClose())}>
      {waitForTap && stage === 'drop' && (
        <button className="gift-tap" autoFocus onClick={(event) => (event.stopPropagation(), setStage('open'))}>
          <b>A gift is waiting!</b>
          <span>Tap to open</span>
        </button>
      )}
      <div className="gift-stage" aria-hidden={stage === 'drop'}>
        <span className="prize-rays" aria-hidden="true" />
        <span className="gift-confetti" aria-hidden="true">
          {CONFETTI.map((bit, i) => (
            <i key={i} style={{ '--a': `${bit.angle}deg`, '--far': `${bit.far}px`, '--c': bit.color, animationDelay: `${bit.delay}s` }} />
          ))}
        </span>
        {art ? (
          <span className={`present present-art ${stage === 'open' ? 'open' : ''}`} aria-hidden="true">
            {stage === 'open' ? (
              <>
                <img className="present-art-box" src={art.box} alt="" />
                {art.lid && <img className="present-art-lid" src={art.lid} alt="" />}
              </>
            ) : (
              <img src={art.whole} alt="" />
            )}
          </span>
        ) : (
          <Present holiday={door.holiday} isOpen={stage === 'open'} />
        )}
        {stage === 'open' && (
          <div className={bare ? 'prize-card bare' : 'card small prize-card'} role="dialog" aria-labelledby="prize-title" onClick={(event) => event.stopPropagation()}>
            {children}
          </div>
        )}
      </div>
    </div>,
    document.body,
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
    }, 450);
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
        <div className="cal-meter" role="img" aria-label={`${collected} of 1,000 coins collected`}>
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
                aria-label={`December ${door.day}${isOpen ? `, opened: ${door.goo} coins${door.look ? ` and ${lookById(door.look).name}` : ''}` : isReady ? ', ready to open' : ', not yet'}`}
              >
                <span className="door-inside" aria-hidden="true">
                  <Prize door={door} size={door.day === 31 ? 48 : 34} />
                  {isOpen && <small className="door-day">{door.day}</small>}
                </span>
                <span className="door-front" aria-hidden="true">
                  {door.holiday === 'hanukkah' && <LightSlime />}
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

      {shown && (
        <GiftBurst door={shown} onClose={() => setShown(null)}>
          <p className="cal-eyebrow">December {shown.day}</p>
          <div className="prize-big">
            <Prize door={shown} size={96} />
          </div>
          <h2 id="prize-title">{shown.look ? lookById(shown.look).name : `+${shown.goo} coins`}</h2>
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
        </GiftBurst>
      )}
    </div>
  );
}
