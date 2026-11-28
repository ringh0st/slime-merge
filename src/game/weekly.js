// Seven tasks a week with a chest for all seven (round 2 of the play-test: the daily tasks were done in a game or two
// and a month in nothing asked for more). A week is a UTC week from Monday. Sizes follow how the player really plays
// (habits.js; round 3: sizes by lifetime level were out of reach for children who play a little), and a week started
// late is shorter, so the first chest can still be won.
import { randomFrom } from './random.js';
import { NEW_PLAYER } from './habits.js';
import { TIERS } from './tiers.js';

export const WEEKLY_TASK_GOO = 40;
/** The chest for all seven. */
export const WEEKLY_CHEST = { goo: 300, freezes: 1 };

const roundTo = (n, step) => Math.max(step, Math.round(n / step) * step);

/**
 * The kinds, each sized from the player's habits (h: games on a day they play, median score) and `days`, the days
 * left in the week (7, or fewer for a week started late), and counted from finished games (`of`).
 */
const KINDS = {
  points: { text: (t) => `Score ${t.n.toLocaleString()} points this week`, size: (h, days) => roundTo(h.games * h.score * 0.7 * Math.min(days, 4), 1000), of: (g) => g.score },
  games: { text: (t) => `Play ${t.n} games`, size: (h, days) => Math.max(3, Math.round(h.games * Math.min(days, 4))), of: () => 1 },
  dailies: { text: (t) => `Play the daily jar on ${t.n === 1 ? 'a day' : `${t.n} days`}`, size: (_h, days) => Math.max(1, Math.min(4, days - 1)), of: (g) => (g.isDaily ? 1 : 0) },
  twist: { text: (t) => `Play the weekly twist ${t.n} times`, size: (h, days) => Math.max(1, Math.min(days, Math.round(h.games))), of: (g) => (g.isTwist ? 1 : 0) },
  // Kept only for weeks already started with it (a saved week still names it); new weeks get big2 instead.
  kings: { text: (t) => `Make ${t.n === 1 ? 'a King' : `${t.n} Kings`}`, size: () => 1, of: (g) => g.run.kings, retired: true },
  // A big slime the player can really make (round 4: "Make a King" blocked most children's chest): a King for those
  // who make them, else one size above their usual biggest, in a game or two.
  big2: {
    text: (t) => `Make a ${TIERS[t.tier].name}${t.n > 1 ? ` in ${t.n} games` : ''}`,
    size: (h, days) => (h.top >= 8.5 && days >= 5 ? 2 : 1),
    tier: (h) => Math.min(9, Math.max(6, Math.round(h.top) + (h.top >= 8.5 ? 0 : 1))),
    of: (g, t) => (g.top >= t.tier ? 1 : 0),
  },
  tasks: { text: (t) => `Finish ${t.n} daily tasks`, size: (_h, days) => Math.max(2, Math.round(Math.min(days, 4) * 2)), of: (g) => g.tasksDone },
  jars: { text: (t) => `Play ${t.n} different jars`, size: (_h, days) => Math.min(4, Math.max(2, days - 2)), of: () => 0, distinct: true },
  big: { text: (t) => `Score ${t.n.toLocaleString()} in one game`, size: (h) => Math.max(1500, roundTo(h.score * 1.3, 500)), of: (g) => g.score, best: true },
  combo: { text: (t) => `Reach a ${t.n}× combo`, size: (h) => (h.score > 3500 ? 6 : 5), of: (g) => g.run.maxCombo, best: true },
  rocks: { text: (t) => `Crack ${t.n} rocks`, size: (h, days) => Math.max(10, Math.round(h.games * Math.min(days, 4) * 4)), of: (g) => g.run.rocks },
};
const KIND_IDS = Object.keys(KINDS).filter((kind) => !KINDS[kind].retired);

/** The week's seven tasks (seven of the ten kinds, the same kinds for everyone), sized to the player. */
export function weeklyTasksFor(week, habits = NEW_PLAYER, daysLeft = 7) {
  const r = randomFrom(`weekly-${week}`);
  // A shuffle by the week's random source (the same in every browser), then the first seven.
  // A week of two days or less leaves out the kinds that need more of a week (round 4: a Saturday starter's first
  // chest was out of reach).
  const kinds = KIND_IDS.filter((kind) => daysLeft > 2 || !['twist', 'big', 'big2'].includes(kind));
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  kinds.length = Math.min(7, kinds.length);
  return kinds.map((kind) => ({ kind, n: KINDS[kind].size(habits, daysLeft), have: 0, ...(KINDS[kind].tier ? { tier: KINDS[kind].tier(habits) } : {}), ...(KINDS[kind].distinct ? { seen: [] } : {}) }));
}

export const weeklyText = (task) => KINDS[task.kind].text(task);
export const weeklyDone = (task) => task.have >= task.n;

const DAY_MS = 86400000;

/**
 * The saved weekly log if it is this week's, else a fresh one sized to the player and to the days left in the week
 * (`today`, a day key: a player who starts on a Saturday gets a short week they can still finish).
 */
export function weeklyLog(saved, week, habits, today = week) {
  if (saved?.week === week) return saved;
  const daysLeft = 7 - Math.max(0, Math.min(6, Math.round((new Date(`${today}T00:00:00Z`) - new Date(`${week}T00:00:00Z`)) / DAY_MS)));
  return { week, tasks: weeklyTasksFor(week, habits, daysLeft), paid: [], chestPaid: false };
}

/**
 * The log after a finished game: { log, goo, done: [texts just finished], chest (true when all seven just got done) }.
 * @param game { score, run, jarId, isDaily, isTwist, tasksDone (daily tasks finished in this game) }
 */
export function weeklyAfterGame(log, game) {
  const tasks = log.tasks.map((task) => {
    const kind = KINDS[task.kind];
    if (kind.distinct) {
      const seen = game.jarId && !task.seen.includes(game.jarId) ? [...task.seen, game.jarId] : task.seen;
      return { ...task, seen, have: seen.length };
    }
    const got = kind.of(game, task);
    return { ...task, have: kind.best ? Math.max(task.have, got) : task.have + got };
  });
  const paid = [...log.paid];
  const done = [];
  tasks.forEach((task, i) => {
    if (weeklyDone(task) && !paid.includes(i)) {
      paid.push(i);
      done.push(weeklyText(task));
    }
  });
  const chest = paid.length === tasks.length && !log.chestPaid;
  return { log: { ...log, tasks, paid, chestPaid: log.chestPaid || chest }, goo: done.length * WEEKLY_TASK_GOO + (chest ? WEEKLY_CHEST.goo : 0), done, chest };
}
