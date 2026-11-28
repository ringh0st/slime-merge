// Three small tasks every day (a UTC day, like the daily jar), the same kinds for everyone and sized to each player, paid in goo, the money of the
// slime shop. Play-test: once every goal was done there was nothing to do today; tasks and goo give a reason every day.
import { randomFrom } from './random.js';
import { TIERS } from './tiers.js';
import { JARS, isJarOpen } from './jars.js';
import { NEW_PLAYER } from './habits.js';

/** Goo for each task, and a bonus for finishing all three. */
export const TASK_GOO = [30, 30, 40];
export const ALL_TASKS_BONUS = 50;

/** Rounded to a friendly number. */
const roundTo = (n, step) => Math.max(step, Math.round(n / step) * step);

/**
 * The kinds of task. `make` builds one from the day's random source (r), the open jars, the player's habits (h,
 * habits.js) and `ease` (below 1 for the day's easy task); `of` says how far a finished game takes it: `best` kinds
 * keep the best single game, the others add up over the day. Sizes come from how the player really plays (round 3 of
 * the play-test), never asking for more games than they usually play plus one.
 */
const KINDS = {
  score: { make: (r, _open, h, ease) => ({ n: Math.max(1000, roundTo(h.score * [0.85, 1, 1.15][Math.floor(r() * 3)] * ease, 250)) }), text: (t) => `Score ${t.n.toLocaleString()} in one game`, best: true, of: (g) => g.score },
  points: { make: (r, _open, h, ease) => ({ n: Math.max(2000, roundTo(h.games * h.score * [0.6, 0.8][Math.floor(r() * 2)] * ease, 500)) }), text: (t) => `Score ${t.n.toLocaleString()} points today`, of: (g) => g.score },
  slime: { make: (r, _open, h, ease) => ({ n: Math.min(8, Math.max(5, Math.round(h.top) - (ease < 1 || r() < 0.4 ? 1 : 0))) }), text: (t) => `Make a ${TIERS[t.n].name}`, best: true, of: (g) => (g.top >= 0 ? g.top : 0), done: (t, have) => have >= t.n },
  // Rocks, rainbows and combos come from the player's own games (round 4: asked by the day, they were all done in the
  // first game): about one and a half games' worth.
  rocks: { make: (r, _open, h, ease) => ({ n: Math.max(6, Math.round(h.rocks * (1.3 + r() * 0.4) * ease)) }), text: (t) => `Crack ${t.n} rocks`, of: (g) => g.run.rocks },
  combo: { make: (r, _open, h, ease) => ({ n: Math.max(4, Math.round(h.combo) + (ease < 1 ? 0 : 1) + Math.floor(r() * 2)) }), text: (t) => `Reach a ${t.n}× combo`, best: true, of: (g) => g.run.maxCombo },
  games: { make: (r, _open, h, ease) => ({ n: Math.min(6, Math.max(2, Math.round(h.games) + (ease < 1 ? -1 : Math.floor(r() * 2)))) }), text: (t) => `Play ${t.n} games`, of: () => 1 },
  rainbow: { make: (_r, _open, h, ease) => ({ n: Math.max(2, Math.round(h.rainbows * 1.5 * ease)) }), text: (t) => `Use ${t.n} rainbows`, of: (g) => g.run.rainbows },
  // The day's fresh things (round 4: a child's first days never found them).
  daily: { make: () => ({ n: 1 }), text: () => 'Play today’s daily jar', of: (g) => (g.isDaily ? 1 : 0) },
  twist: { make: () => ({ n: 1 }), text: () => 'Play the weekly twist', of: (g) => (g.isTwist ? 1 : 0) },
  jar: {
    make: (r, open) => ({ n: 1, jar: open[Math.floor(r() * open.length)].id }),
    text: (t) => `Play a game in the ${JARS.find((j) => j.id === t.jar)?.name ?? 'Classic'}`,
    of: (g, t) => (g.jarId === t.jar ? 1 : 0),
  },
};

/** Today's three tasks (different kinds), from the day, the jars open and the player's habits; the first is easy. */
export function tasksForDay(day, lifetimePoints, habits = NEW_PLAYER) {
  const r = randomFrom(`tasks-${day}`);
  const open = JARS.filter((jar) => isJarOpen(jar, lifetimePoints) && jar.id !== 'classic');
  const kinds = Object.keys(KINDS).filter((kind) => kind !== 'jar' || open.length > 0);
  const picked = [];
  while (picked.length < 3) {
    const kind = kinds[Math.floor(r() * kinds.length)];
    if (!picked.some((t) => t.kind === kind)) picked.push({ kind, ...KINDS[kind].make(r, open, habits, picked.length === 0 ? 0.75 : 1), have: 0 });
  }
  return picked;
}

export const taskText = (task) => KINDS[task.kind].text(task);
export const taskDone = (task) => task.have >= task.n;

/** Today's task log: the saved one if it is today's, else a fresh one. */
export const tasksToday = (saved, day, lifetimePoints, habits) => (saved?.day === day ? saved : { day, tasks: tasksForDay(day, lifetimePoints, habits), paid: [], bonusPaid: false });

/**
 * The log after a finished game, and the goo it earned: { log, goo, finished: [task texts just done], allDone }.
 * @param game { score, top, run, jarId, isDaily, isTwist }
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
