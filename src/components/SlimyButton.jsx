import { useState } from 'react';

/** The fizz's colors: the slimes' own (owner: "like a soda with colorful bubbles"). */
const FIZZ = ['#FF9CC6', '#7EE8C7', '#FFD45E', '#7CC8FF', '#FFAE73', '#C9B6FF'];

// Fixed positions, sizes and timings (the same on every visit), so the fizz looks random but never jumps.
const INSIDE = Array.from({ length: 16 }, (_, i) => ({
  left: (i * 37 + 7) % 94 + 3,
  size: 4 + ((i * 5) % 6),
  delay: ((i * 0.53) % 3.2).toFixed(2),
  time: (2.2 + ((i * 0.37) % 1.6)).toFixed(2),
  color: FIZZ[i % FIZZ.length],
}));
const ABOVE = Array.from({ length: 9 }, (_, i) => ({
  left: (i * 41 + 11) % 86 + 7,
  size: 5 + ((i * 3) % 6),
  delay: ((i * 0.71) % 3.6).toFixed(2),
  time: (2.8 + ((i * 0.43) % 1.4)).toFixed(2),
  color: FIZZ[(i + 2) % FIZZ.length],
}));
const bubbleStyle = (b) => ({ left: `${b.left}%`, width: b.size, height: b.size, '--fizz': b.color, animationDelay: `${b.delay}s`, animationDuration: `${b.time}s` });

/**
 * The big Play button as a slimy soda (owner: "something slimy", then "like the button is a soda with colorful
 * bubbles"): it breathes and wobbles, drips from its bottom edge, colorful fizz rises inside it and floats up out of
 * the top to pop, and a press squishes it flat before it boings back. Everything extra is decoration (aria-hidden);
 * reduced motion keeps it still.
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
        {INSIDE.map((b, i) => (
          <i key={i} className="slimy-fizz" style={bubbleStyle(b)} />
        ))}
      </span>
      {[0, 1, 2].map((i) => (
        <span key={i} className={`slimy-drip d${i}`} aria-hidden="true" />
      ))}
      {ABOVE.map((b, i) => (
        <span key={i} className="slimy-float" style={bubbleStyle(b)} aria-hidden="true" />
      ))}
      {children}
    </button>
  );
}
