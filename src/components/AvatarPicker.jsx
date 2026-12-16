import SlimeIcon from './SlimeIcon.jsx';
import { TIERS } from '../game/tiers.js';

/**
 * Choosing the player's picture on the Me page (owner: "let the user change his avatar and name in the same page"):
 * which slime they are (any slime found so far), whether it is golden (once that slime's golden one is found) and
 * which hat it wears (none, or one they own). Slimes not found yet show as a grey ? so there is something to look
 * forward to. Golden slimes aren't listed one by one: at this size they all looked like the same gold ball (owner:
 * "why so many are the same?"), so one Golden switch turns the chosen slime gold.
 * @param avatar { tier, golden }
 */
export default function AvatarPicker({ avatar, onAvatar, discovered, goldens = [], hats, hat, onHat }) {
  const canGold = goldens.includes(avatar.tier);
  return (
    <div className="avatar-picker">
      <p className="eyebrow">Your slime</p>
      <ul className="avatar-grid" role="radiogroup" aria-label="Your slime">
        {TIERS.map((t, i) => {
          const open = i <= discovered;
          const on = open && i === avatar.tier;
          return (
            <li key={t.name}>
              <button role="radio" aria-checked={on} aria-label={open ? t.name : 'Not found yet'} disabled={!open} className={`avatar-pick ${on ? 'on' : ''}`} onClick={() => onAvatar({ tier: i, golden: avatar.golden && goldens.includes(i) })}>
                {open ? <SlimeIcon tier={i} size={40} /> : <span className="avatar-locked">?</span>}
              </button>
            </li>
          );
        })}
      </ul>
      {goldens.length > 0 && (
        <button
          role="switch"
          aria-checked={avatar.golden}
          disabled={!canGold}
          className={`golden-switch ${avatar.golden ? 'on' : ''}`}
          onClick={() => onAvatar({ tier: avatar.tier, golden: !avatar.golden })}
        >
          <SlimeIcon tier={avatar.tier} golden size={30} />
          <span>{canGold ? 'Golden' : `Find a golden ${TIERS[avatar.tier].name}`}</span>
          <i aria-hidden="true" />
        </button>
      )}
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
