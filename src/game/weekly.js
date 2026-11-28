// Seven tasks a week with a chest for all seven (round 2 of the play-test: the daily tasks were done in a game or two
// and a month in nothing asked for more). A week is a UTC week from Monday. Sizes grow with the player's level, so a
// long-time player still has something to reach for.
import { randomFrom } from './random.js';
import { levelFor } from './level.js';

export const WEEKLY_TASK_GOO = 40;
/** The chest for all seven. */
export const WEEKLY_CHEST = { goo: 300, freezes: 1 };

/** The kinds, each counted from finished games (`of`) and the week's other doings. */
const KINDS = {
  points: { text: (t) => `Score ${t.n.toLocaleString()} points this week`, sizes: [20000, 40000, 70000], of: (g) => g.score },
  games: { text: (t) => `Play ${t.n} games`, sizes: [10, 15, 25], of: () => 1 },
  dailies: { text: (t) => `Play the daily jar on ${t.n} days`, sizes: [3, 4, 5], of: (g) => (g.isDaily ? 1 : 0) },
  twist: { text: (t) => `Play the weekly twist ${t.n} times`, sizes: [2, 3, 5], of: (g) => (g.isTwist ? 1 : 0) },
  kings: { text: (t) => `Make ${t.n === 1 ? 'a King' : `${t.n} Kings`}`, sizes: [1, 2, 3], of: (g) => g.run.kings },
  tasks: { text: (t) => `Finish ${t.n} daily tasks`, sizes: [6, 9, 12], of: (g) => g.tasksDone },
  jars: { text: (t) => `Play ${t.n} different jars`, sizes: [3, 4, 6], of: () => 0, distinct: true },
  big: { text: (t) => `Score ${t.n.toLocaleString()} in one game`, sizes: [3000, 4500, 6000], of: (g) => g.score, best: true },
  combo: { text: (t) => `Reach a ${t.n}× combo`, sizes: [5, 6, 7], of: (g) => g.run.maxCombo, best: true },
  rocks: { text: (t) => `Crack ${t.n} rocks`, sizes: [25, 40, 60], of: (g) => g.run.rocks },
};
const KIND_IDS = Object.keys(KINDS);

/** How big the week's tasks are for this player: 0 below level 8, 1 to level 20, 2 after. */
const sizeFor = (points) => {
  const { level } = levelFor(points);
  return level < 8 ? 0 : level < 20 ? 1 : 2;
};

/** The week's seven tasks (seven of the ten kinds, the same for everyone at a size), from the week's Monday. */
export function weeklyTasksFor(week, points) {
  const r = randomFrom(`weekly-${week}`);
  // A shuffle by the week's random source (the same in every browser), then the first seven.
  const kinds = [...KIND_IDS];
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  kinds.length = 7;
  const size = sizeFor(points);
  return kinds.map((kind) => ({ kind, n: KINDS[kind].sizes[size], have: 0, ...(KINDS[kind].distinct ? { seen: [] } : {}) }));
}

export const weeklyText = (task) => KINDS[task.kind].text(task);
export const weeklyDone = (task) => task.have >= task.n;

/** The saved weekly log if it is this week's, else a fresh one. */
export const weeklyLog = (saved, week, points) => (saved?.week === week ? saved : { week, tasks: weeklyTasksFor(week, points), paid: [], chestPaid: false });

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
    const got = kind.of(game);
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
