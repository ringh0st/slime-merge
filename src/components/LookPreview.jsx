import { createPortal } from 'react-dom';
import GooIcon from './GooIcon.jsx';
import SlimeIcon from './SlimeIcon.jsx';
import { PALETTES } from '../game/shop.js';

/** Every slime from Drip to King, for a color set's preview. */
const CHAIN = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/**
 * A shop look up close before buying (owner: some looks, like the silly tongue, were too small to see in the shop):
 * a face or a hat big on a slime and smaller on two others, a color set on every slime from Drip to King. Buy (or
 * Wear, once owned) from here too; short of goo, it says how much more and offers a game.
 * @param look the shop item; @param hat the hat the player wears now (shown with a face, so it's seen as it will be)
 */
export default function LookPreview({ look, hat, goo, isOwned, isWorn, onBuy, onWear, onEarn, onClose }) {
  const big = look.kind === 'palette' ? (
    <span className="preview-chain">
      {CHAIN.map((tier) => (
        <SlimeIcon key={tier} tier={tier} size={tier < 5 ? 46 : 62} color={PALETTES[look.id]?.[tier]} face={null} />
      ))}
    </span>
  ) : (
    <span className="preview-trio">
      {[3, 6, 8].map((tier) => (
        <SlimeIcon key={tier} tier={tier} size={tier === 6 ? 200 : 78} face={look.kind === 'face' ? look.id : undefined} hat={look.kind === 'hat' ? look.id : hat} />
      ))}
    </span>
  );
  const isShort = goo < look.price;
  return createPortal(
    <div className="overlay look-preview" onClick={onClose}>
      <div className="card small preview-card" role="dialog" aria-labelledby="preview-title" onClick={(event) => event.stopPropagation()}>
        <div className="preview-stage">{big}</div>
        <h2 id="preview-title">{look.name}</h2>
        {isOwned ? (
          <button className="btn" disabled={isWorn} onClick={onWear}>
            {isWorn ? 'Wearing it' : 'Wear it'}
          </button>
        ) : isShort ? (
          <>
            <p className="sub">
              <GooIcon /> {look.price.toLocaleString()} · you need {(look.price - goo).toLocaleString()} more goo
            </p>
            <button className="btn" onClick={onEarn}>
              Play for goo
            </button>
          </>
        ) : (
          <button className="btn" onClick={onBuy} aria-label={`Buy ${look.name} for ${look.price} goo`}>
            Buy · <GooIcon /> {look.price.toLocaleString()}
          </button>
        )}
        <button className="btn ghost" autoFocus onClick={onClose}>
          Back
        </button>
      </div>
    </div>,
    document.body,
  );
}
