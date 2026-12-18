import { useEffect, useState } from 'react';
import GooIcon from './GooIcon.jsx';
import AgeAsk from './AgeAsk.jsx';
import AskGrownUp from './AskGrownUp.jsx';
import { CHILD_UNDER } from '../age.js';
import FreezeIcon from './FreezeIcon.jsx';
import LookArt from './LookArt.jsx';
import SlimeIcon from './SlimeIcon.jsx';
import LookPreview from './LookPreview.jsx';
import { track } from '../insights.js';
import { lookById } from '../game/shop.js';
import { HATS } from '../game/goals.js';
import { FREEZE_PRICE, MAX_FREEZES } from '../daily.js';
import { GOO_PACKS, extraGooPercent } from '../purchases.js';
import coinStack from '../assets/icons/coin-stack.png';
import coinBag from '../assets/icons/coin-bag.png';
import coinChest from '../assets/icons/coin-chest.png';

/** Each pack's picture grows with it (owner's pick from her icon pack): a stack of coins, a bag, a treasure chest. */
const PACK_ART = [coinStack, coinBag, coinChest];
import { fetchApplePrices } from '../applePurchases.js';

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
export default function SlimeShop({ goo, shelf, owned, worn, hat, hats, freezes, onBuy, onWear, onHat, onBuyFreeze, onEarn, canBuyGoo = false, inApp = false, isSignedIn = false, onSignIn, onBuyGoo, onClose, age = null, onAge }) {
  // A goo pack being opened at the checkout, and what went wrong if it couldn't be.
  const [paying, setPaying] = useState({ id: null, problem: null });
  // A pack tapped before paying: { packId, step }: 'age' while the age isn't known yet (age.js), then for a child
  // 'grown-up' (AskGrownUp; Apple's Ask to Buy then asks the parent), then on to paying.
  const [asking, setAsking] = useState(null);
  const startPack = (packId, group = age) => {
    if (!group) return setAsking({ packId, step: 'age' });
    if (group === 'child') return setAsking({ packId, step: 'grown-up' });
    setAsking(null);
    buyPack(packId);
  };
  const buyPack = async (packId) => {
    setPaying({ id: packId, problem: null });
    const answer = await onBuyGoo(packId);
    setPaying({ id: null, problem: typeof answer === 'string' ? answer : null, note: answer?.note ?? null });
  };
  // In the iPhone app, each pack's price as the App Store shows it (in the player's own currency).
  const [applePrices, setApplePrices] = useState(null);
  // What the App Store answered, shown small under the packs when one is missing (a screenshot then tells why).
  const [appleReport, setAppleReport] = useState(null);
  const [askTick, setAskTick] = useState(0);
  useEffect(() => {
    if (!canBuyGoo || !inApp) return;
    setAppleReport(null);
    fetchApplePrices()
      .then(({ prices, report }) => {
        setApplePrices(prices);
        // The App Store answered without some packs: say so instead of a "…" that never changes.
        if (Object.values(prices).some((price) => !price)) {
          setAppleReport(report);
          setPaying({ id: null, problem: 'The coin packs aren’t ready in the App Store yet. Tap to try again.' });
        } else setPaying({ id: null, problem: null });
      })
      .catch((error) => {
        setAppleReport(`App Store: ${error?.message ?? error}`);
        setPaying({ id: null, problem: 'The App Store isn’t answering right now. Tap to try again.' });
      });
  }, [canBuyGoo, inApp, askTick]);
  /** The price on a pack's button: Apple's in the app ("…" until it loads), the website's otherwise. */
  const priceOf = (pack) => (inApp ? applePrices?.[pack.id] : pack.price);
  const [isMine, setIsMine] = useState(false);
  // Something tapped that costs more than the goo held: { name, price, key } (owner: a grey button said nothing).
  const [short, setShort] = useState(null);
  /** Buys, or (short of goo) shakes the button and says how much more is needed. */
  const tryBuy = (name, price, buy) => {
    if (goo >= price) {
      setShort(null);
      buy();
    } else setShort({ name, price, key: Date.now() });
  };
  // A look tapped to see it up close.
  const [preview, setPreview] = useState(null);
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
      {preview && (
        <LookPreview
          look={preview}
          hat={hat}
          goo={goo}
          isOwned={owned.includes(preview.id)}
          isWorn={isWorn(preview)}
          onBuy={() => onBuy(preview)}
          onEarn={onEarn}
          onWear={() => wear(preview)}
          onClose={() => setPreview(null)}
        />
      )}
      <h2>Slime shop</h2>
      <p className="goo-balance">
        <GooIcon /> <b>{goo.toLocaleString()}</b> coins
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
                <button className="shop-art" onClick={() => track('preview', item.id) || setPreview(item)} aria-label={`See ${item.name} up close`}>
                  <LookArt look={item} size={84} />
                  <i className="shop-zoom" aria-hidden="true">
                    ⤢
                  </i>
                </button>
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
                  <button className={`btn small ${goo < item.price ? 'is-short' : ''}`} onClick={() => tryBuy(item.name, item.price, () => onBuy(item))} aria-label={`Buy ${item.name} for ${item.price} coins`}>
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
              <small>Keeps your streak if you miss a day · {freezes}/{MAX_FREEZES}</small>
            </span>
            {freezes >= MAX_FREEZES ? (
              <span className="freeze-full" aria-label={`Full: ${MAX_FREEZES} of ${MAX_FREEZES} streak freezes`}>
                ✓ Full
              </span>
            ) : (
              <button
                className={`btn small ${goo < FREEZE_PRICE ? 'is-short' : ''}`}
                onClick={() => tryBuy('A streak freeze', FREEZE_PRICE, onBuyFreeze)}
                aria-label={`Buy a streak freeze for ${FREEZE_PRICE} coins`}
              >
                <GooIcon /> {FREEZE_PRICE}
              </button>
            )}
          </div>
          {/* Goo for real money (the website's checkout when signed in, or Apple's in the iPhone app): three packs, a parent's note */}
          {canBuyGoo && (
            <section className="goo-packs" aria-labelledby="goo-packs">
              <h3 className="goo-title" id="goo-packs">
                <GooIcon size={26} />
                <span>Coin packs</span>
                <GooIcon size={26} />
              </h3>
              {asking?.step === 'age' ? (
                <AgeAsk
                  onAge={(years) => {
                    onAge(years);
                    startPack(asking.packId, years < CHILD_UNDER ? 'child' : 'older');
                  }}
                  onCancel={() => setAsking(null)}
                />
              ) : asking?.step === 'grown-up' ? (
                <AskGrownUp
                  onGo={() => {
                    setAsking(null);
                    buyPack(asking.packId);
                  }}
                  onCancel={() => setAsking(null)}
                />
              ) : (
                <ul>
                  {GOO_PACKS.map((pack, i) => (
                    <li key={pack.id} className={i === GOO_PACKS.length - 1 ? 'best' : ''}>
                      {pack.tag && <small className="pack-tag">{pack.tag}</small>}
                      <span className="pack-art" aria-hidden="true">
                        <img src={PACK_ART[i]} alt="" />
                      </span>
                      {extraGooPercent(pack) > 0 && <span className="pack-extra">+{extraGooPercent(pack)}%</span>}
                      <b>
                        {pack.goo.toLocaleString()}
                        <small>coins</small>
                      </b>
                      <button
                        className={`btn small pack-buy ${priceOf(pack) ? '' : 'is-loading'} ${paying.id === pack.id ? 'is-buying' : ''}`}
                        disabled={paying.id != null || !priceOf(pack)}
                        aria-label={priceOf(pack) ? `${pack.goo.toLocaleString()} coins for ${priceOf(pack)}` : `${pack.goo.toLocaleString()} coins, price loading`}
                        onClick={async () => {
                          // The website's checkout needs an account; in the app a guest can buy (the goo stays on the phone).
                          if (!isSignedIn && !inApp) return onSignIn();
                          startPack(pack.id);
                        }}
                      >
                        {paying.id === pack.id ? (
                          <span className="pack-spin" aria-hidden="true">
                            <GooIcon size={24} />
                          </span>
                        ) : (
                          (priceOf(pack) ?? <span className="pack-shimmer" aria-hidden="true" />)
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {paying.note && (
                <p className="buy-note" role="status" onAnimationEnd={() => setPaying((now) => ({ ...now, note: null }))}>
                  {paying.note}
                </p>
              )}
              {paying.problem && (
                <p className="problem" role="alert">
                  {inApp && (!applePrices || Object.values(applePrices).some((price) => !price)) ? (
                    <button type="button" className="link-btn" onClick={() => setAskTick((tick) => tick + 1)}>
                      {paying.problem}
                    </button>
                  ) : (
                    paying.problem
                  )}
                  {appleReport && <small className="apple-report">{appleReport}</small>}
                </p>
              )}
              <small className="parent-note">
                {isSignedIn || age === 'child' ? 'Ask a grown-up before buying. Coins are only for looks.' : inApp ? 'Ask a grown-up before buying. Sign in to keep your coins on every phone.' : 'Sign in to buy coins. Ask a grown-up first.'}
              </small>
            </section>
          )}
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
      {/* Not enough goo: how much more, how close, and a way to earn it */}
      {short && (
        <div className="short-goo" role="alertdialog" aria-label={`Not enough coins for ${short.name}`} key={short.key}>
          <button className="short-close" onClick={() => setShort(null)} aria-label="Close">
            ✕
          </button>
          <p className="short-need">
            <GooIcon size={26} /> <b>{(short.price - goo).toLocaleString()}</b> more
          </p>
          <span className="short-bar" aria-hidden="true">
            <i style={{ width: `${Math.min(100, (goo / short.price) * 100)}%` }} />
          </span>
          <small>
            {goo.toLocaleString()} / {short.price.toLocaleString()} for {short.name}
          </small>
          <button className="btn small" onClick={onEarn}>
            Play to earn
          </button>
        </div>
      )}
      {/* Opened from the tab bar there is no Back: the bar is the way around */}
    </div>
  );
}
