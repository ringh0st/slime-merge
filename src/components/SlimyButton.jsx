import { useState } from 'react';
import { isWinter } from '../winter.js';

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
// Winter: icicles along the bottom edge (where the drips hang otherwise) and snowflakes drifting down past it.
const ICICLES = [6, 14, 22, 31, 40, 52, 61, 70, 79, 88, 94].map((left, i) => ({ left, long: 10 + ((i * 7) % 4) * 5, wide: 8 + (i % 3) * 3 }));
const FLAKES = Array.from({ length: 10 }, (_, i) => ({ left: (i * 37 + 4) % 96, size: 4 + (i % 4), delay: ((i * 0.61) % 3.4).toFixed(2), time: (2.6 + ((i * 0.47) % 1.6)).toFixed(2) }));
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
  // In winter the slime is frozen (winter.js): a cap of snow, icicles, frost and snowflakes instead of goo and fizz.
  const [frozen] = useState(isWinter);
  return (
    <button
      className={`btn play-big slimy ${frozen ? 'frozen' : ''} ${boing ? `boing-${boing % 2}` : ''} ${className}`}
      onClick={() => {
        setBoing((n) => n + 1);
        // A moment for the squish to show before the game takes over (none with reduced motion).
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (still) onClick?.();
        else setTimeout(() => onClick?.(), 170);
      }}
    >
      {frozen ? (
        <>
          <span className="slimy-inside frost" aria-hidden="true">
            <i className="frost-glint" />
          </span>
          {/* snow lying on top, cut to the button's own rounded shape so it never sticks out past it (owner) */}
          <span className="snow-wrap" aria-hidden="true">
            <svg className="snow-cap" viewBox="0 0 100 14" preserveAspectRatio="none">
              <path d="M0 0 H100 V8 C96 12 92 9 88 11 C84 14 78 9 73 11 C69 13 63 9 58 11 C54 14 47 9 43 11 C38 13 33 9 28 11 C24 14 17 9 13 11 C9 13 4 9 0 11 Z" />
            </svg>
          </span>
          {ICICLES.map((ice, i) => (
            <span key={i} className="icicle" style={{ left: `${ice.left}%`, height: ice.long, width: ice.wide, animationDelay: `${(i * 0.7) % 4}s` }} aria-hidden="true" />
          ))}
          {FLAKES.map((flake, i) => (
            <span key={i} className="button-flake" style={{ left: `${flake.left}%`, width: flake.size, height: flake.size, animationDelay: `${flake.delay}s`, animationDuration: `${flake.time}s` }} aria-hidden="true" />
          ))}
        </>
      ) : (
        <>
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
        </>
      )}
      {children}
    </button>
  );
}
