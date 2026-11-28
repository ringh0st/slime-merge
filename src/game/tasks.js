// Three small tasks every day (a UTC day, like the daily jar), the same for everyone, paid in goo, the money of the
// slime shop. Play-test: once every goal was done there was nothing to do today; tasks and goo give a reason every day.
import { randomFrom } from './random.js';
import { TIERS } from './tiers.js';
import { JARS, isJarOpen } from './jars.js';
import { levelFor } from './level.js';

/** Goo for each task, and a bonus for finishing all three. */
export const TASK_GOO = [30, 30, 40];
export const ALL_TASKS_BONUS = 50;

/**
 * The kinds of task. `make` builds one from the day's random source (r) and the open jars; `progress` says how far a
 * finished game takes it: `best` kinds keep the best single game, the others add up over the day.
 */
// `big` is 0 for a new player, 1 from level 10, 2 from level 20 (round 2 of the play-test: the tasks were done in the
// first game or two and taught nothing a month in).
const KINDS = {
  score: { make: (r, _open, big) => ({ n: [1500, 2000, 2500][Math.floor(r() * 3)] + 1000 * big }), text: (t) => `Score ${t.n.toLocaleString()} in one game`, best: true, of: (g) => g.score },
  points: { make: (r, _open, big) => ({ n: [4000, 6000][Math.floor(r() * 2)] + 4000 * big }), text: (t) => `Score ${t.n.toLocaleString()} points today`, of: (g) => g.score },
  slime: { make: (r, _open, big) => ({ n: Math.min(8, 6 + big + Math.floor(r() * 3)) }), text: (t) => `Make a ${TIERS[t.n].name}`, best: true, of: (g) => (g.top >= 0 ? g.top : 0), done: (t, have) => have >= t.n },
  rocks: { make: (r, _open, big) => ({ n: 6 + 5 * big + Math.floor(r() * 5) }), text: (t) => `Crack ${t.n} rocks`, of: (g) => g.run.rocks },
  combo: { make: (r, _open, big) => ({ n: 4 + big + Math.floor(r() * 2) }), text: (t) => `Reach a ${t.n}× combo`, best: true, of: (g) => g.run.maxCombo },
  games: { make: (r, _open, big) => ({ n: 3 + big + Math.floor(r() * 2) }), text: (t) => `Play ${t.n} games`, of: () => 1 },
  rainbow: { make: (_r, _open, big) => ({ n: 2 + big }), text: (t) => `Use ${t.n} rainbows`, of: (g) => g.run.rainbows },
  jar: {
    make: (r, open) => ({ n: 1, jar: open[Math.floor(r() * open.length)].id }),
    text: (t) => `Play a game in the ${JARS.find((j) => j.id === t.jar)?.name ?? 'Classic'}`,
    of: (g, t) => (g.jarId === t.jar ? 1 : 0),
  },
};

/** Today's three tasks (different kinds), from the day and the jars this player has open. */
export function tasksForDay(day, lifetimePoints) {
  const r = randomFrom(`tasks-${day}`);
  const open = JARS.filter((jar) => isJarOpen(jar, lifetimePoints) && jar.id !== 'classic');
  const kinds = Object.keys(KINDS).filter((kind) => kind !== 'jar' || open.length > 0);
  const { level } = levelFor(lifetimePoints);
  const big = level < 10 ? 0 : level < 20 ? 1 : 2;
  const picked = [];
  while (picked.length < 3) {
    const kind = kinds[Math.floor(r() * kinds.length)];
    if (!picked.some((t) => t.kind === kind)) picked.push({ kind, ...KINDS[kind].make(r, open, big), have: 0 });
  }
  return picked;
}

export const taskText = (task) => KINDS[task.kind].text(task);
export const taskDone = (task) => task.have >= task.n;

/** Today's task log: the saved one if it is today's, else a fresh one. */
export const tasksToday = (saved, day, lifetimePoints) => (saved?.day === day ? saved : { day, tasks: tasksForDay(day, lifetimePoints), paid: [], bonusPaid: false });

/**
 * The log after a finished game, and the goo it earned: { log, goo, finished: [task texts just done], allDone }.
 * @param game { score, top, run, jarId } (jarId null for the daily jar or a fight: those still count, but not for a jar task)
 */
export function tasksAfterGame(log, game) {
  const tasks = log.tasks.map((task) => {
    const got = KINDS[task.kind].of(game, task);
    return { ...task, have: KINDS[task.kind].best ? Math.max(task.have, got) : task.have + got };
  });
  const paid = [...log.paid];
  let goo = 0;
  const finished = [];
  tasks.forEach((task, i) => {
    if (taskDone(task) && !paid.includes(i)) {
      paid.push(i);
      goo += TASK_GOO[i];
      finished.push({ text: taskText(task), goo: TASK_GOO[i] });
    }
  });
  const allDone = paid.length === tasks.length && !log.bonusPaid;
  if (allDone) goo += ALL_TASKS_BONUS;
  return { log: { ...log, tasks, paid, bonusPaid: log.bonusPaid || allDone }, goo, finished, allDone };
}
