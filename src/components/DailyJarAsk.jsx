import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { sfx } from '../game/audio.js';
import dailyJarArt from '../assets/home/daily-jar.webp';

/**
 * After the day's gift, an invitation to today's Daily Jar (owner's ask): the jar's picture bounces in with a little
 * chime, its name, and Play or Later. Shown once a day, only while today's jar is still unplayed.
 */
export default function DailyJarAsk({ jarName, onPlay, onLater }) {
  useEffect(() => {
    sfx.invite();
  }, []);
  return createPortal(
    <div className="overlay daily-ask-overlay" onClick={(event) => event.target === event.currentTarget && onLater()}>
      <div className="card small daily-ask" role="dialog" aria-labelledby="daily-ask-title">
        <img className="daily-ask-art" src={dailyJarArt} alt="" />
        <p className="daily-ask-eyebrow">Daily Jar</p>
        <h2 id="daily-ask-title">Today it’s the {jarName}!</h2>
        <p className="sub">One game a day for everyone. Play it for coins and keep your streak.</p>
        <button className="btn" autoFocus onClick={onPlay}>
          Play now
        </button>
        <button className="btn ghost" onClick={onLater}>
          Later
        </button>
      </div>
    </div>,
    document.body,
  );
}
