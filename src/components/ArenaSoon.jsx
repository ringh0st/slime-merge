import SlimeIcon from './SlimeIcon.jsx';

/** The slimes in the little jar: each hops on its own beat (the delay), the middle one wears the player's hat. */
const HOPPERS = [
  { tier: 3, size: 58, delay: 0 },
  { tier: 6, size: 86, delay: 0.35 },
  { tier: 2, size: 48, delay: 0.7 },
];

/**
 * The Arena tab while the Arena is still being made (stage.js, isArenaOpen): three slimes hop and squish in a little
 * jar, a rock now and then flies over them, and it says the Arena is coming soon and what it will be.
 */
export default function ArenaSoon({ hat }) {
  return (
    <div className="card arena-soon">
      <div className="soon-jar" aria-hidden="true">
        <span className="soon-rock">🪨</span>
        {HOPPERS.map((slime, i) => (
          <span key={i} className="soon-hop" style={{ animationDelay: `${slime.delay}s` }}>
            <SlimeIcon tier={slime.tier} size={slime.size} hat={i === 1 ? hat : null} />
          </span>
        ))}
        <span className="soon-floor" />
      </div>
      <h2>Slime Arena</h2>
      <p className="soon-badge">Coming soon…</p>
      <p className="sub">Play a friend at the same time. Big merges throw rocks into their jar, and the first jar to overflow loses!</p>
    </div>
  );
}
