// Combining two copies of a player's Slime Merge progress (this phone's and the account's), so signing in never loses
// anything: the higher of each count, every set joined, the later day's tasks. Pure, so it can be tested.
import { countJarStars } from './goals.js';

/** The progress kept in an account: localStorage keys (without the `slime.` prefix). */
export const SAVE_KEYS = ['life', 'best', 'goo', 'owned', 'discovered', 'daily', 'tasks', 'level', 'hat', 'palette', 'face', 'jar', 'name', 'club', 'seenSpecials', 'coached', 'news'];

const maxOf = (a, b) => Math.max(Number(a) || 0, Number(b) || 0);
const union = (a, b) => [...new Set([...(a ?? []), ...(b ?? [])])];
const maxEach = (a = {}, b = {}) => Object.fromEntries(Object.keys({ ...a, ...b }).map((key) => [key, maxOf(a[key], b[key])]));

function combineLife(a = {}, b = {}) {
  const life = { ...b, ...a };
  for (const key of ['points', 'games', 'best', 'kings', 'rocks', 'bestCombo', 'dailies', 'rainbows', 'bestStreak']) life[key] = maxOf(a[key], b[key]);
  life.jarBest = maxEach(a.jarBest, b.jarBest);
  life.jarTop = maxEach(a.jarTop, b.jarTop);
  life.jarStars = countJarStars(life.jarBest, life.jarTop);
  life.goldens = union(a.goldens, b.goldens).sort((x, y) => x - y);
  return life;
}

function combineTasks(a, b) {
  if (!a || !b) return a ?? b ?? null;
  if (a.day !== b.day) return a.day > b.day ? a : b;
  return {
    ...a,
    tasks: a.tasks.map((task, i) => ({ ...task, have: maxOf(task.have, b.tasks[i]?.have) })),
    paid: union(a.paid, b.paid),
    bonusPaid: Boolean(a.bonusPaid || b.bonusPaid),
  };
}

/**
 * This phone's progress (`mine`) and the account's (`theirs`) as one. Choices (hat, colors, jar, name, club) follow
 * this phone when it has them. Goo is the higher of the two, never the sum, so it can't be doubled.
 */
export function combineSaves(mine = {}, theirs = {}) {
  const pick = (key) => mine[key] ?? theirs[key] ?? null;
  return {
    life: combineLife(mine.life, theirs.life),
    best: maxOf(mine.best, theirs.best),
    goo: maxOf(mine.goo, theirs.goo),
    owned: union(mine.owned, theirs.owned),
    discovered: maxOf(mine.discovered, theirs.discovered),
    daily: { ...theirs.daily, ...mine.daily, ...Object.fromEntries(Object.keys({ ...mine.daily, ...theirs.daily }).map((day) => [day, maxOf(mine.daily?.[day], theirs.daily?.[day])])) },
    tasks: combineTasks(mine.tasks, theirs.tasks),
    level: maxOf(mine.level, theirs.level) || 1,
    hat: pick('hat'),
    palette: pick('palette'),
    face: pick('face'),
    jar: pick('jar'),
    name: pick('name'),
    club: pick('club'),
    seenSpecials: union(mine.seenSpecials, theirs.seenSpecials),
    coached: Boolean(mine.coached || theirs.coached),
    news: maxOf(mine.news, theirs.news),
  };
}

/** Does `theirs` hold something `mine` doesn't (so the phone should take the combined copy)? */
export const addsSomething = (mine, theirs) => JSON.stringify(combineSaves(mine, theirs)) !== JSON.stringify(combineSaves(mine, {}));
