import SlimeIcon from './SlimeIcon.jsx';
import { PALETTES, SHOP_ITEMS } from '../game/shop.js';

/** A goo drop, the shop's money. */
export const GooIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <path d="M12 3c3 4.2 6 7.6 6 11a6 6 0 0 1-12 0c0-3.4 3-6.8 6-11z" fill="#4fd6a8" stroke="#2a9d78" strokeWidth="1.6" />
    <circle cx="9.6" cy="13.4" r="1.4" fill="#fff" opacity="0.8" />
  </svg>
);

/**
 * The slime shop: palettes and face extras, bought with goo and worn at once. A picture shows each look before
 * buying. Only for show: nothing here changes how the game plays.
 * @param owned ids bought; @param worn { palette, face }
 */
export default function SlimeShop({ goo, owned, worn, onBuy, onWear, onClose }) {
  const items = [{ id: 'classic', kind: 'palette', name: 'Classic slimes', price: 0 }, ...SHOP_ITEMS.filter((i) => i.kind === 'palette'), { id: null, kind: 'face', name: 'Plain face', price: 0 }, ...SHOP_ITEMS.filter((i) => i.kind === 'face')];
  const isOwned = (item) => item.price === 0 || owned.includes(item.id);
  const isWorn = (item) => (item.kind === 'palette' ? worn.palette === item.id : worn.face === item.id);
  return (
    <div className="card shop">
      <h2>Slime shop</h2>
      <p className="goo-balance">
        <GooIcon /> <b>{goo.toLocaleString()}</b> goo
      </p>
      <p className="sub">Earn goo with the daily tasks and the daily jar. Looks only: the game plays the same.</p>
      {['palette', 'face'].map((kind) => (
        <section key={kind}>
          <h3 className="shop-head">{kind === 'palette' ? 'Colors' : 'Faces'}</h3>
          <ul className="shop-grid">
            {items
              .filter((item) => item.kind === kind)
              .map((item) => (
                <li key={item.id ?? 'plain'} className={isWorn(item) ? 'on' : ''}>
                  <span className="shop-art" aria-hidden="true">
                    {kind === 'palette' ? (
                      [2, 5, 8].map((tier) => <SlimeIcon key={tier} tier={tier} size={tier === 5 ? 52 : 38} color={PALETTES[item.id][tier]} face={null} />)
                    ) : (
                      <SlimeIcon tier={5} size={84} face={item.id} />
                    )}
                  </span>
                  <b>{item.name}</b>
                  {isWorn(item) ? (
                    <span className="chip">Wearing</span>
                  ) : isOwned(item) ? (
                    <button className="btn ghost small" onClick={() => onWear(item)}>
                      Wear
                    </button>
                  ) : (
                    <button className="btn small" disabled={goo < item.price} onClick={() => onBuy(item)} aria-label={`Buy ${item.name} for ${item.price} goo`}>
                      <GooIcon /> {item.price}
                    </button>
                  )}
                </li>
              ))}
          </ul>
        </section>
      ))}
      {/* Opened from the tab bar there is no Back: the bar is the way around */}
      {onClose && (
        <button className="btn ghost" onClick={onClose}>
          Back
        </button>
      )}
    </div>
  );
}
