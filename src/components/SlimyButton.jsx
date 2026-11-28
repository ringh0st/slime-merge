import { useState } from 'react';

/**
 * The big Play button as a living slime (owner: "something slimy"): it breathes and wobbles, drips from its
 * bottom edge, bubbles rise inside it, a pair of eyes looks around and blinks, and a press squishes it flat before
 * it boings back. Everything extra is decoration (aria-hidden); reduced motion keeps it still.
 */
export default function SlimyButton({ children, onClick, className = '' }) {
  // Restarts the boing on every press.
  const [boing, setBoing] = useState(0);
  return (
    <button
      className={`btn play-big slimy ${boing ? `boing-${boing % 2}` : ''} ${className}`}
      onClick={() => {
        setBoing((n) => n + 1);
        // A moment for the squish to show before the game takes over (none with reduced motion).
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (still) onClick?.();
        else setTimeout(() => onClick?.(), 170);
      }}
    >
      <span className="slimy-inside" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <i key={i} className={`slimy-bubble b${i}`} />
        ))}
      </span>
      <span className="slimy-eyes" aria-hidden="true">
        <i />
        <i />
      </span>
      {[0, 1, 2].map((i) => (
        <span key={i} className={`slimy-drip d${i}`} aria-hidden="true" />
      ))}
      {children}
    </button>
  );
}
