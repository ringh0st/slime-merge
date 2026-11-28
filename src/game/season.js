// Seasons: four weeks each, with a free track of 30 steps (play-test, round 2: a month in, every unlockable was
// gone and nothing new came). Steps fill with season stars from every game, task and daily jar; each step pays goo,
// a streak freeze or one of the season's own looks. Four themes take turns, so each comes back after 16 weeks
// (nothing is "now or never"); a look already owned pays goo instead. Past step 30 every step is a goo chest.
import { dayKey } from '../daily.js';

const DAY_MS = 86400000;
export const SEASON_DAYS = 28;
/** Monday 23 November 2026, the first day of season 1 (UTC, like the daily jar). */
const SEASON_EPOCH = Date.UTC(2026, 10, 23);

export const SEASON_STEPS = 30;
/** Season stars for one step. */
export const STEP_STARS = 15;
/** What a step past the last one pays. */
export const EXTRA_STEP_GOO = 60;
/** What a season look pays instead when it is already owned (its theme came round again). */
export const OWNED_LOOK_GOO = 150;

/** The four themes, in turn. Their looks are drawn in extraArt.js. */
export const SEASON_THEMES = [
  { id: 'snow', name: 'Snow season', color: '#9ED8F5', hats: ['earmuffs', 'antlers', 'icecrown'], face: 'rosy', palette: 'frost' },
  { id: 'bloom', name: 'Bloom season', color: '#FFB3C8', hats: ['daisies', 'ladybug', 'petalcrown'], face: 'hearteyes', palette: 'meadow' },
  { id: 'sunny', name: 'Sunny season', color: '#FFD36E', hats: ['sunhat', 'snorkel', 'sunburst'], face: 'starfreckles', palette: 'tropical' },
  { id: 'harvest', name: 'Harvest season', color: '#F2A15C', hats: ['witch', 'leaf', 'acorncrown'], face: 'catnose', palette: 'harvest' },
];

/** The season holding `date`: { number (1, 2, …), theme, start, end (day keys), daysLeft }. */
export function seasonAt(date = new Date()) {
  const day = Math.floor((Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) - SEASON_EPOCH) / DAY_MS);
  const index = Math.max(0, Math.floor(day / SEASON_DAYS));
  const start = SEASON_EPOCH + index * SEASON_DAYS * DAY_MS;
  return {
    number: index + 1,
    theme: SEASON_THEMES[index % SEASON_THEMES.length],
    start: dayKey(new Date(start)),
    end: dayKey(new Date(start + (SEASON_DAYS - 1) * DAY_MS)),
    daysLeft: Math.max(1, SEASON_DAYS - (day - index * SEASON_DAYS)),
  };
}

/**
 * The 30 steps of a theme's track. Looks at 5, 10, 15, 20 and the big one at 30; freezes at 8 and 22; goo between,
 * growing along the way.
 */
export function seasonTrack(theme) {
  const looks = {
    5: { kind: 'hat', id: theme.hats[0] },
    10: { kind: 'face', id: theme.face },
    15: { kind: 'hat', id: theme.hats[1] },
    20: { kind: 'palette', id: theme.palette },
    30: { kind: 'hat', id: theme.hats[2], big: true },
  };
  return Array.from({ length: SEASON_STEPS }, (_, i) => {
    const step = i + 1;
    if (looks[step]) return looks[step];
    if (step === 8 || step === 22) return { kind: 'freeze', n: 1 };
    if (step === 25) return { kind: 'goo', n: 300 };
    return { kind: 'goo', n: step < 10 ? 40 : step < 20 ? 60 : 80 };
  });
}

/** Season stars a finished game earns: 1 for every 1,000 points (up to 8), twice that in the weekly twist. */
export const gameStars = (score, isTwist = false) => Math.min(8, Math.floor(score / 1000)) * (isTwist ? 2 : 1);
/** Stars for other things done. */
export const SEASON_STARS = { task: 2, allTasks: 3, daily: 4, weeklyTask: 3, weeklyChest: 10 };

/** The saved season log, or a fresh one when a new season has begun. */
export const seasonLog = (saved, season = seasonAt()) => (saved?.number === season.number ? saved : { number: season.number, stars: 0, paid: 0 });

/** The step reached with `stars`. */
export const stepOf = (stars) => Math.floor(stars / STEP_STARS);

/**
 * Adds stars and pays the steps they reach: { log, rewards: [{ step, kind, id?, n?, big?, asGoo? }] }. A look the
 * player already owns pays OWNED_LOOK_GOO instead (asGoo).
 * @param owns (id) => whether a look is already owned
 */
export function addSeasonStars(log, stars, theme, owns) {
  const next = { ...log, stars: log.stars + stars };
  const track = seasonTrack(theme);
  const rewards = [];
  for (let step = log.paid + 1; step <= stepOf(next.stars); step++) {
    const reward = track[step - 1] ?? { kind: 'goo', n: EXTRA_STEP_GOO, extra: true };
    rewards.push(reward.id && owns(reward.id) ? { step, kind: 'goo', n: OWNED_LOOK_GOO, asGoo: reward } : { step, ...reward });
  }
  next.paid = Math.max(log.paid, stepOf(next.stars));
  return { log: next, rewards };
}
