/**
 * Paint the Jar (a Slime Arena mode, owner's pick): one shared jar, both players drop at the same time in their own
 * color. A merge takes the color of the newest of the two slimes (so dropping onto the other's slimes steals them),
 * an overflowing jar burps instead of ending the game, and each round goes to whoever's color covers more of the jar
 * (by size, r²). Best of 3 rounds of 60 s; the last 10 s are Paint Fever. Pure rules, no DOM.
 */
export const PAINT = {
  roundMs: 60000,
  feverMs: 10000,
  rounds: 3,
  /** The short wait between one player's drops (spam dropping), shorter in Fever. */
  dropGapMs: 700,
  feverGapMs: 400,
  /** How long a slime may stay over the line before the jar burps. */
  burpMs: 1200,
  /** The Paint Splash meter: full at this much (merges fill it by size, steals twice, Fever doubles it). */
  splashFull: 36,
  /** How far a Paint Splash paints, round where it lands. */
  splashR: 75,
  /** Between rounds: the round's result shows this long before the next countdown. */
  nextRoundMs: 3500,
  /** A drop asked for this long before the wait is over is kept and made as soon as it may be. */
  earlyMs: 250,
  /** How often the host sends the jar to the other phone (online). */
  stateMs: 90,
  /** The most rounds a match can take (draws add rounds). */
  maxRounds: 5,
};

/** What a match pays: a win online (and the weekly board's points, ARENA_POINTS), a win against the computer. */
export const PAINT_GOO = { online: 20, bot: 10 };

/**
 * The computer's three levels: how long it waits after a drop before it looks again, how long it takes to slide its
 * slime there, and how often it misses the best drop. (Measured against scripted players: one tapping anywhere, one
 * aiming like a person and a sharp one. Hard was too easy when it waited 0.8 s and took 0.4 s to aim.)
 */
export const BOT_LEVELS = {
  easy: { gapMs: 1800, aimMs: 450, slip: 0.6 },
  normal: { gapMs: 750, aimMs: 300, slip: 0.25 },
  hard: { gapMs: 600, aimMs: 200, slip: 0.08 },
};

/** How much a merge fills the Paint Splash meter: by the new slime's size, twice for a steal, twice in a Fever. */
export const splashGain = (tier, isSteal, isFever) => tier * (isSteal ? 2 : 1) * (isFever ? 2 : 1);

/** Player 0 is pink, player 1 green (the same size per tier, so only the color says whose it is). */
export const PAINT_COLORS = ['#FF8FB8', '#6FD69A'];

/** Who owns a merged slime: whoever owned the newer of the two (the one that landed last). */
export const stealOwner = (a, b) => (b.born > a.born ? b.owner : a.owner);

/** Each player's share of the paint in the jar, 0 to 1, by the slimes' areas: [pink, green]. Empty jar: half each. */
export function paintShare(slimes) {
  const area = [0, 0];
  for (const s of slimes) if (s.owner === 0 || s.owner === 1) area[s.owner] += s.r * s.r;
  const total = area[0] + area[1];
  return total ? [area[0] / total, area[1] / total] : [0.5, 0.5];
}

/** Paint Fever: the last seconds of a round. */
export const isFever = (msLeft) => msLeft > 0 && msLeft <= PAINT.feverMs;

/** The round's winner (0 or 1), or null for a draw (within half a percent). */
export function roundWinner([pink, green]) {
  if (Math.abs(pink - green) < 0.005) return null;
  return pink > green ? 0 : 1;
}

/** The match's winner once someone has won two rounds (best of 3), else null. `wins` is [pink, green]. */
export const matchWinner = (wins) => {
  const need = Math.floor(PAINT.rounds / 2) + 1;
  return wins[0] >= need ? 0 : wins[1] >= need ? 1 : null;
};

/**
 * Where a slime of `tier` dropped at x would land first: the highest slime under it, or the floor (null).
 * `pieces` are { x, y, r, tier, owner } (y grows downward); `pr` is the dropped slime's radius.
 */
export function landsOn(pieces, x, pr) {
  let top = null;
  for (const p of pieces) if (Math.abs(p.x - x) < p.r + pr * 0.8 && (!top || p.y - p.r < top.y - top.r)) top = p;
  return top;
}

/**
 * How good a drop at x is for `owner`: a steal (onto the other player's slime of the same size) best, then a merge
 * with one's own, then a low landing; landing high near the line is poor.
 */
export function dropValue(pieces, x, tier, pr, owner, lineY) {
  const hit = landsOn(pieces, x, pr);
  if (!hit) return 3;
  // Straight onto it is surer than a glancing touch.
  if (hit.tier === tier) return (hit.owner === owner ? 6 + tier : 12 + tier * 3) - Math.abs(hit.x - x) / (hit.r + pr);
  const top = hit.y - hit.r - pr;
  return 2 - Math.max(0, (lineY + 140 - top) / 70);
}

/**
 * The computer's move: which of its two pieces to drop (swap first when the second is better) and where.
 * `slip` is how often it takes a so-so drop instead of the best. @returns { x, swap }
 */
export function botMove(pieces, [now, next], radius, owner, { lineY, width, slip = 0, rng = Math.random }) {
  const options = [];
  for (const [i, tier] of [now, next].entries()) {
    const pr = radius(tier);
    for (let x = pr + 4; x <= width - pr - 4; x += 12) options.push({ x, swap: i === 1, v: dropValue(pieces, x, tier, pr, owner, lineY) - (i === 1 ? 0.5 : 0) });
  }
  options.sort((a, b) => b.v - a.v);
  const pick = rng() < slip ? options[Math.floor(rng() * Math.min(options.length, 12))] : options[0];
  return { x: Math.round(pick.x), swap: pick.swap };
}

/** Where a Paint Splash takes the most of the other player's color: { x, gain } (gain in r², 0 when none). */
export function splashTarget(pieces, owner, R = PAINT.splashR) {
  let best = { x: 200, gain: 0 };
  for (const c of pieces) {
    if (c.owner === owner) continue;
    let gain = 0;
    for (const p of pieces) if (p.owner !== owner && Math.hypot(p.x - c.x, p.y - c.y) - p.r < R) gain += p.r * p.r;
    if (gain > best.gain) best = { x: Math.round(c.x), gain };
  }
  return best;
}
