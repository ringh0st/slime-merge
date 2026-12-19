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
};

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
