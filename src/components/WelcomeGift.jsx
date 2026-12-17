import { useEffect, useRef, useState } from 'react';
import { GiftBurst } from './WinterCalendar.jsx';
import LookArt from './LookArt.jsx';
import { sfx } from '../game/audio.js';
import { lookById } from '../game/shop.js';
import coin from '../assets/icons/coin.png';
import chestWood from '../assets/icons/chest-wood.png';
import chestWoodOpen from '../assets/icons/chest-wood-open.png';
import chestSilver from '../assets/icons/chest-silver.png';
import chestSilverOpen from '../assets/icons/chest-silver-open.png';
import chestGold from '../assets/icons/chest-gold.png';
import chestGoldOpen from '../assets/icons/chest-gold-open.png';
import chestLuck from '../assets/icons/chest-luck.png';
import chestLuckOpen from '../assets/icons/chest-luck-open.png';
import chestPremium from '../assets/icons/chest-premium.png';
import chestPremiumOpen from '../assets/icons/chest-premium-open.png';
import chestSpecial from '../assets/icons/chest-special.png';
import chestSpecialOpen from '../assets/icons/chest-special-open.png';

/** The day's gift is a treasure chest, a different one each day (owner's pick from her Shop icon pack): shut until tapped, then open. */
const CHESTS = [
  { whole: chestWood, box: chestWoodOpen },
  { whole: chestSilver, box: chestSilverOpen },
  { whole: chestGold, box: chestGoldOpen },
  { whole: chestLuck, box: chestLuckOpen },
  { whole: chestPremium, box: chestPremiumOpen },
  { whole: chestSpecial, box: chestSpecialOpen },
];

/** The coins that burst out round the big one: [angle in degrees, how far]. */
const SPRAY = [-150, -120, -90, -60, -30, -170, -10, -135, -45].map((a, i) => [a, 92 + (i % 3) * 22]);

const isCalm = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Counts up to `n` once it starts, ticking as it goes. */
function useCountUp(n, delay) {
  const [shown, setShown] = useState(isCalm() ? n : 0);
  useEffect(() => {
    if (isCalm()) return undefined;
    let frame;
    let ticked = 0;
    const startAt = performance.now() + delay;
    const step = (now) => {
      const t = Math.min(1, Math.max(0, (now - startAt) / 700));
      const value = Math.round(n * (1 - (1 - t) ** 3));
      setShown(value);
      if (Math.floor(t * 6) > ticked) {
        ticked = Math.floor(t * 6);
        sfx.coinTick();
      }
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [n, delay]);
  return shown;
}

/** "+N" running up from zero; it mounts as the gift opens, so the count starts then. */
function CountUp({ n, delay }) {
  return <>+{useCountUp(n, delay)}</>;
}

/** Collect: a handful of coins fly from the prize into the coin counter at the top, which bounces as they land. */
function flyCoinsHome(from) {
  const target = document.querySelector('.bar-count.goo .goo-icon');
  if (!target || !from || isCalm()) return 0;
  const a = from.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  const count = 7;
  for (let i = 0; i < count; i++) {
    const img = document.createElement('img');
    img.src = coin;
    img.className = 'flying-coin';
    img.style.left = `${a.left + a.width / 2 - 20}px`;
    img.style.top = `${a.top + a.height / 2 - 20}px`;
    document.body.appendChild(img);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + b.height / 2 - (a.top + a.height / 2);
    const wobble = (i - count / 2) * 26;
    img
      .animate(
        [
          { transform: 'translate(0, 0) scale(1)', opacity: 1 },
          { transform: `translate(${dx * 0.35 + wobble}px, ${dy * 0.2 - 40}px) scale(1.1)`, opacity: 1, offset: 0.35 },
          { transform: `translate(${dx}px, ${dy}px) scale(0.45)`, opacity: 0.9 },
        ],
        { duration: 620, delay: i * 55, easing: 'cubic-bezier(0.5, 0, 0.75, 0.4)', fill: 'forwards' },
      )
      .finished.then(() => {
        img.remove();
        sfx.coinTick();
        const pill = document.querySelector('.bar-count.goo');
        pill?.classList.remove('coin-bump');
        void pill?.offsetWidth;
        pill?.classList.add('coin-bump');
      });
  }
  return 620 + count * 55;
}

/**
 * The gift waiting when the app opens (owner: so players don't miss the day's calendar door): after the opening
 * screen, today's chest drops in and wiggles until it's tapped; it pops open and the prize bursts out with
 * no words (owner: "less texts, more animation and fun"): a spray of coins, a big one and the count running up (or the
 * new look). A tap anywhere sends the coins flying into the counter at the top, then the Daily Jar invitation follows.
 * @param door the door it opens; @param onOpened pays the door; @param onDone once the coins are home
 */
export default function WelcomeGift({ door, onOpened, onDone }) {
  const prizeRef = useRef(null);
  const [isLeaving, setIsLeaving] = useState(false);
  const look = door.look && lookById(door.look);
  const collect = () => {
    if (isLeaving) return;
    setIsLeaving(true);
    const wait = flyCoinsHome(prizeRef.current);
    setTimeout(onDone, wait + 150);
  };
  return (
    <GiftBurst door={door} art={CHESTS[door.day % CHESTS.length]} bare waitForTap onOpened={onOpened} onClose={collect}>
      <div className={`gift-prize ${isLeaving ? 'leaving' : ''}`} ref={prizeRef} onClick={collect}>
        <span className="gift-spray" aria-hidden="true">
          {SPRAY.map(([angle, far], i) => (
            <img key={i} src={coin} alt="" style={{ '--a': `${angle}deg`, '--far': `${far}px`, animationDelay: `${0.62 + i * 0.03}s` }} />
          ))}
        </span>
        {look ? <LookArt look={look} size={120} /> : <img className="gift-prize-coin" src={coin} alt="" />}
        <b id="prize-title" className="gift-prize-count" aria-label={look ? `${look.name} and ${door.goo} coins` : `${door.goo} coins`}>
          <CountUp n={door.goo} delay={700} />
        </b>
      </div>
      {/* No button to see (owner: "just tapping is enough"): a tap anywhere collects; this one is for keyboards and screen readers. */}
      <button className="gift-collect" autoFocus onClick={collect} disabled={isLeaving}>
        Collect
      </button>
    </GiftBurst>
  );
}
