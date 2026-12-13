import SlimeIcon from './SlimeIcon.jsx';
import { TIERS } from '../game/tiers.js';

/**
 * Choosing the player's picture on the Me page (owner: "let the user change his avatar and name in the same page"):
 * which slime they are (any slime found so far, or a golden one) and which hat it wears (none, or one they own).
 * Slimes not found yet show as a grey ? so there is something to look forward to.
 * @param avatar { tier, golden }
 */
export default function AvatarPicker({ avatar, onAvatar, discovered, goldens = [], hats, hat, onHat }) {
  const picks = [
    ...TIERS.map((t, i) => ({ tier: i, golden: false, name: t.name, open: i <= discovered })),
    ...goldens.map((i) => ({ tier: i, golden: true, name: `Golden ${TIERS[i].name}`, open: true })),
  ];
  return (
    <div className="avatar-picker">
      <p className="eyebrow">Your slime</p>
      <ul className="avatar-grid" role="radiogroup" aria-label="Your slime">
        {picks.map((p) => {
          const on = p.open && p.tier === avatar.tier && p.golden === avatar.golden;
          return (
            <li key={`${p.tier}${p.golden ? 'g' : ''}`}>
              <button role="radio" aria-checked={on} aria-label={p.open ? p.name : 'Not found yet'} disabled={!p.open} className={`avatar-pick ${on ? 'on' : ''}`} onClick={() => onAvatar({ tier: p.tier, golden: p.golden })}>
                {p.open ? <SlimeIcon tier={p.tier} golden={p.golden} size={40} /> : <span className="avatar-locked">?</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="eyebrow">Hat</p>
      <ul className="avatar-grid" role="radiogroup" aria-label="Hat">
        {[null, ...hats].map((id) => (
          <li key={id ?? 'none'}>
            <button role="radio" aria-checked={hat === id} aria-label={id ?? 'No hat'} className={`avatar-pick ${hat === id ? 'on' : ''}`} onClick={() => onHat(id)}>
              {id ? <SlimeIcon tier={avatar.tier} golden={avatar.golden} hat={id} size={40} /> : <span className="avatar-none">∅</span>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
