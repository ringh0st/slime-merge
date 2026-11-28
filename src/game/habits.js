// How a player really plays, from their recent games, so the day's and the week's tasks fit them (round 3 of the
// play-test: tasks grew with the lifetime level, so a child playing 2–3 games a day was asked for 5 games and
// 10,000 points and kept failing them). Kept on the device: the last two weeks of finished games.

/** A new player, before there is anything to go by. */
export const NEW_PLAYER = { games: 3, score: 2000, top: 6 };

const KEEP_DAYS = 14;
const LOOK_DAYS = 7;
const DAY_MS = 86400000;

/** The play log with a finished game added: [{ d: day key, s: score, t: biggest slime }], two weeks at most. */
export function withGame(log, day, score, top) {
  const cutoff = new Date(new Date(`${day}T00:00:00Z`).getTime() - KEEP_DAYS * DAY_MS).toISOString().slice(0, 10);
  return [...(log ?? []).filter((game) => game.d >= cutoff), { d: day, s: score, t: top }].slice(-300);
}

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor((sorted.length - 1) / 2)];
};

/**
 * The player's habits over the last week: { games: average games on a day they played, score: their median score,
 * top: their usual biggest slime }. Fewer than 3 games: a new player's.
 */
export function habitsOf(log, today) {
  const cutoff = new Date(new Date(`${today}T00:00:00Z`).getTime() - LOOK_DAYS * DAY_MS).toISOString().slice(0, 10);
  const recent = (log ?? []).filter((game) => game.d >= cutoff && game.d < today);
  if (recent.length < 3) return NEW_PLAYER;
  const days = new Set(recent.map((game) => game.d)).size;
  return { games: recent.length / days, score: median(recent.map((game) => game.s)), top: median(recent.map((game) => game.t)) };
}
