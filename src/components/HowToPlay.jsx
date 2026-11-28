import { useRef, useState } from 'react';
import DemoJar from './DemoJar.jsx';
import { SCENES } from '../howtoScenes.js';

/**
 * How to play, in pictures (owner: "less words … not about reading a lot, like we did in Lumipals"): six little
 * jars that play themselves, a few words under each. Swipe or tap Next; it opens by itself the first time and from
 * the "?" any time after.
 * @param onDone closes it (`play` true from the last slide's Play button)
 */
export default function HowToPlay({ onDone }) {
  const [at, setAt] = useState(0);
  const touch = useRef(null);
  const isLast = at === SCENES.length - 1;
  const go = (step) => setAt((n) => Math.min(SCENES.length - 1, Math.max(0, n + step)));
  return (
    <div
      className="card howto-demo"
      role="dialog"
      aria-label="How to play"
      onTouchStart={(e) => {
        touch.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - (touch.current ?? e.changedTouches[0].clientX);
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(1);
        if (e.key === 'ArrowLeft') go(-1);
      }}
    >
      <button className="howto-skip" onClick={() => onDone(false)} aria-label="Close how to play">
        ✕
      </button>
      <div className="howto-stage" key={at}>
        <DemoJar scene={SCENES[at]} />
      </div>
      <p className="howto-words" aria-live="polite">
        {SCENES[at].words}
      </p>
      <div className="howto-dots" aria-hidden="true">
        {SCENES.map((scene, i) => (
          <button key={scene.words} className={i === at ? 'on' : ''} tabIndex={-1} onClick={() => setAt(i)} />
        ))}
      </div>
      <div className="howto-nav">
        {at > 0 && (
          <button className="btn ghost" onClick={() => go(-1)} aria-label="Back">
            ‹
          </button>
        )}
        {isLast ? (
          <button className="btn" onClick={() => onDone(true)}>
            Play!
          </button>
        ) : (
          <button className="btn" onClick={() => go(1)}>
            Next ›
          </button>
        )}
      </div>
    </div>
  );
}
