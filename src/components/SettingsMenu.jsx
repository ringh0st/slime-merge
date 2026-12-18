import { createPortal } from 'react-dom';
import CloseButton from './CloseButton.jsx';
import { CandyMoon, CandyMusic, CandySound } from './CandyIcons.jsx';
import bookArt from '../assets/icons/book.png';
import AccountBlock from './AccountBlock.jsx';

/** One row: a picture, its name and a switch that slides on and off. */
function SwitchRow({ icon, label, isOn, onToggle }) {
  return (
    <button className={`setting-row ${isOn ? 'is-on' : ''}`} role="switch" aria-checked={isOn} onClick={onToggle}>
      <span className="setting-icon" aria-hidden="true">
        {icon}
      </span>
      <span className="setting-label">{label}</span>
      <span className="setting-switch" aria-hidden="true" />
    </button>
  );
}

/**
 * The gear's pop-up (the top bar keeps only the gear, like a game's): night mode, music and sound effects as switches,
 * How to play and the account (sign in, sign out, delete; owner's ask). Closes with its ✕ or a tap outside.
 * @param account { user, isReady } or null (no sign-in: the staging copy)
 */
export default function SettingsMenu({ isNight, onNight, musicOn, onMusic, sfxOn, onSfx, onHowTo, account = null, age = null, onAge, onFixAge, onClose }) {
  return createPortal(
    <div className="overlay settings-overlay" onClick={onClose}>
      <div
        className="card small settings-card"
        role="dialog"
        aria-labelledby="settings-title"
        onClick={(event) => event.stopPropagation()}
      >
        <CloseButton onClick={onClose} />
        <h2 id="settings-title">Settings</h2>
        <div className="setting-rows">
          <SwitchRow icon={CandyMoon} label="Night mode" isOn={isNight} onToggle={onNight} />
          <SwitchRow icon={CandyMusic} label="Music" isOn={musicOn} onToggle={onMusic} />
          <SwitchRow icon={CandySound} label="Sounds" isOn={sfxOn} onToggle={onSfx} />
        </div>
        <button className="btn settings-howto" onClick={onHowTo}>
          <img src={bookArt} alt="" />
          How to play
        </button>
        {account && (
          <div className="settings-account">
            <AccountBlock account={account} age={age} onAge={onAge} onFixAge={onFixAge} />
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
