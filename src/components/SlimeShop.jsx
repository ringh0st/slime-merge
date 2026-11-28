import { useState } from 'react';
import GooIcon from './GooIcon.jsx';
import FreezeIcon from './FreezeIcon.jsx';
import LookArt from './LookArt.jsx';
import SlimeIcon from './SlimeIcon.jsx';
import { lookById } from '../game/shop.js';
import { HATS } from '../game/goals.js';
import { FREEZE_PRICE, MAX_FREEZES } from '../daily.js';

const KIND_NAMES = { palette: 'Colors', hat: 'Hats', face: 'Faces' };

/** Days until the shelf changes (next Monday, UTC). */
const daysToMonday = () => 7 - ((new Date().getUTCDay() + 6) % 7);

/**
 * The slime shop: this week's shelf of six looks (round 2 of the play-test: the old shop was bought out by day 16),
 * streak freezes, and the player's own looks to wear. A picture shows each look before buying. Only for show:
 * nothing here changes how the game plays.
 * @param shelf ids on this week's shelf; @param owned ids bought or won; @param worn { palette, face }; @param hat the hat on
 * @param hats every hat the player has (goal hats and owned ones)
 */
export default function SlimeShop({ goo, shelf, owned, worn, hat, hats, freezes, onBuy, onWear, onHat, onBuyFreeze, onClose }) {
  const [isMine, setIsMine] = useState(false);
  const days = daysToMonday();
  const isWorn = (item) => (item.kind === 'palette' ? worn.palette === item.id : item.kind === 'face' ? worn.face === item.id : hat === item.id);
  const mine = {
    palette: [{ id: 'classic', kind: 'palette', name: 'Classic slimes' }, ...owned.map(lookById).filter((item) => item?.kind === 'palette')],
    hat: [{ id: null, kind: 'hat', name: 'No hat' }, ...hats.map((id) => lookById(id) ?? { id, kind: 'hat', name: HATS[id]?.name ?? id })],
    face: [{ id: null, kind: 'face', name: 'Plain face' }, ...owned.map(lookById).filter((item) => item?.kind === 'face')],
  };
  const wear = (item) => (item.kind === 'hat' ? onHat(item.id) : onWear(item));
  return (
    <div className="card shop">
      <h2>Slime shop</h2>
      <p className="goo-balance">
        <GooIcon /> <b>{goo.toLocaleString()}</b> goo
      </p>
      <div className="task-tabs shop-tabs" role="tablist">
        <button role="tab" aria-selected={!isMine} className={!isMine ? 'on' : ''} onClick={() => setIsMine(false)}>
          This week
        </button>
        <button role="tab" aria-selected={isMine} className={isMine ? 'on' : ''} onClick={() => setIsMine(true)}>
          My looks
        </button>
      </div>
      {!isMine ? (
        <>
          <p className="shelf-clock">{days === 1 ? 'New looks tomorrow' : `New looks in ${days} days`}</p>
          <ul className="shop-grid">
            {shelf.map(lookById).map((item) => (
              <li key={item.id} className={owned.includes(item.id) ? 'on' : ''}>
                <span className="shop-art">
                  <LookArt look={item} size={item.kind === 'palette' ? 68 : 84} />
                </span>
                <b>{item.name}</b>
                {owned.includes(item.id) ? (
                  isWorn(item) ? (
                    <span className="chip">Wearing</span>
                  ) : (
                    <button className="btn ghost small" onClick={() => wear(item)}>
                      Wear
                    </button>
                  )
                ) : (
                  <button className="btn small" disabled={goo < item.price} onClick={() => onBuy(item)} aria-label={`Buy ${item.name} for ${item.price} goo`}>
                    <GooIcon /> {item.price.toLocaleString()}
                  </button>
                )}
              </li>
            ))}
          </ul>
          {/* Streak freezes: always for sale, a few held at most */}
          <div className="freeze-offer">
            <FreezeIcon size={40} />
            <span>
              <b>Streak freeze</b>
              <small>Keeps your daily streak if you miss a day · you have {freezes}/{MAX_FREEZES}</small>
            </span>
            <button className="btn small" disabled={goo < FREEZE_PRICE || freezes >= MAX_FREEZES} onClick={onBuyFreeze} aria-label={`Buy a streak freeze for ${FREEZE_PRICE} goo`}>
              <GooIcon /> {FREEZE_PRICE}
            </button>
          </div>
        </>
      ) : (
        Object.entries(mine).map(([kind, items]) => (
          <section key={kind}>
            <h3 className="shop-head">{KIND_NAMES[kind]}</h3>
            <ul className="shop-grid mine">
              {items.map((item) => (
                <li key={item.id ?? 'none'} className={isWorn(item) ? 'on' : ''}>
                  <button className="mine-btn" onClick={() => wear(item)} aria-pressed={isWorn(item)} aria-label={`${item.name}${isWorn(item) ? ', wearing' : ''}`}>
                    {item.kind === 'palette' ? <LookArt look={item} size={60} /> : <SlimeIcon tier={item.kind === 'hat' ? 4 : 5} size={60} hat={item.kind === 'hat' ? item.id : null} face={item.kind === 'face' ? item.id : undefined} />}
                    <small>{item.name}</small>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
      {/* Opened from the tab bar there is no Back: the bar is the way around */}
      {onClose && (
        <button className="btn ghost" onClick={onClose}>
          Back
        </button>
      )}
    </div>
  );
}
