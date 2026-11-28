// The player's level: it never ends, so there is always a next step (play-test: a month in, every goal was done and
// the game-over card had nothing left to show). Every 100 points over all games is 1 XP; level n needs 50 + 10n XP to
// pass; every level up pays goo, and every fifth more.
export const XP_PER_POINTS = 100;
export const LEVEL_GOO = 40;
export const FIFTH_LEVEL_GOO = 150;

/** The level for a lifetime of points: { level, have, need } (have and need are XP inside this level). */
export function levelFor(lifetimePoints) {
  let xp = Math.floor(lifetimePoints / XP_PER_POINTS);
  let level = 1;
  while (xp >= 50 + 10 * level) {
    xp -= 50 + 10 * level;
    level++;
  }
  return { level, have: xp, need: 50 + 10 * level };
}

/** The goo for going from level `from` up to `to`. */
export function gooForLevels(from, to) {
  let goo = 0;
  for (let level = from + 1; level <= to; level++) goo += level % 5 === 0 ? FIFTH_LEVEL_GOO : LEVEL_GOO;
  return goo;
}
