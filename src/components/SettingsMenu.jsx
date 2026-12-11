import { createPortal } from 'react-dom';
import CloseButton from './CloseButton.jsx';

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
 * and How to play. Closes with its ✕ or a tap outside.
 * @param icons the app's line pictures: { moon, music, sound, help }
 */
export default function SettingsMenu({ icons, isNight, onNight, musicOn, onMusic, sfxOn, onSfx, onHowTo, onClose }) {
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
          <SwitchRow icon={icons.moon} label="Night mode" isOn={isNight} onToggle={onNight} />
          <SwitchRow icon={icons.music} label="Music" isOn={musicOn} onToggle={onMusic} />
          <SwitchRow icon={icons.sound} label="Sounds" isOn={sfxOn} onToggle={onSfx} />
        </div>
        <button className="btn ghost settings-howto" onClick={onHowTo}>
          How to play
        </button>
      </div>
    </div>,
    document.body
  );
}
