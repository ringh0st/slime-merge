/** Fixed flakes (the same on every visit), so the snow looks random but never jumps. */
const FLAKES = Array.from({ length: 34 }, (_, i) => ({
  left: (i * 29 + 5) % 100,
  size: 3 + ((i * 7) % 6),
  delay: -((i * 1.37) % 14).toFixed(2),
  time: (9 + ((i * 0.83) % 7)).toFixed(2),
  drift: ['drift-l2', 'drift-l1', '', 'drift-r1', 'drift-r2'][i % 5],
  blur: i % 4 === 0,
}));

/** Snow falling softly over the background in the winter look; nothing for reduced motion. */
export default function Snowfall() {
  return (
    <span className="snowfall" aria-hidden="true">
      {FLAKES.map((flake, i) => (
        <i
          key={i}
          className={`${flake.blur ? 'far' : ''} ${flake.drift}`.trim() || undefined}
          style={{ left: `${flake.left}%`, width: flake.size, height: flake.size, animationDelay: `${flake.delay}s`, animationDuration: `${flake.time}s` }}
        />
      ))}
    </span>
  );
}
