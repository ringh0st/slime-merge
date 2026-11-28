// How a player really plays, from their recent games, so the day's and the week's tasks fit them (round 3 of the
// play-test: tasks grew with the lifetime level, so a child playing 2–3 games a day was asked for 5 games and
// 10,000 points and kept failing them). Kept on the device: the last two weeks of finished games.

/** A new player, before there is anything to go by. */
export const NEW_PLAYER = { games: 3, score: 1500, top: 6, rocks: 15, rainbows: 3, combo: 5 };

const KEEP_DAYS = 14;
const LOOK_DAYS = 7;
const DAY_MS = 86400000;

/**
 * The play log with a finished game added: [{ d: day key, s: score, t: biggest slime, r: rocks, w: rainbows,
 * c: best combo }], two weeks at most.
 */
export function withGame(log, day, score, top, run = {}) {
  const cutoff = new Date(new Date(`${day}T00:00:00Z`).getTime() - KEEP_DAYS * DAY_MS).toISOString().slice(0, 10);
  return [...(log ?? []).filter((game) => game.d >= cutoff), { d: day, s: score, t: top, r: run.rocks ?? 0, w: run.rainbows ?? 0, c: run.maxCombo ?? 0 }].slice(-300);
}

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor((sorted.length - 1) / 2)];
};

/**
 * The player's habits over the last week: { games: average games on a day they played, and per game their median
 * score, usual biggest slime, rocks, rainbows and best combo }. Fewer than 3 games: a new player's.
 */
export function habitsOf(log, today) {
  const cutoff = new Date(new Date(`${today}T00:00:00Z`).getTime() - LOOK_DAYS * DAY_MS).toISOString().slice(0, 10);
  const recent = (log ?? []).filter((game) => game.d >= cutoff && game.d < today);
  if (recent.length < 3) return NEW_PLAYER;
  const days = new Set(recent.map((game) => game.d)).size;
  // Games logged before rocks, rainbows and combos were kept count as a new player's.
  const of = (key, fallback) => median(recent.map((game) => game[key] ?? fallback));
  return { games: recent.length / days, score: of('s'), top: of('t'), rocks: of('r', NEW_PLAYER.rocks), rainbows: of('w', NEW_PLAYER.rainbows), combo: of('c', NEW_PLAYER.combo) };
}
