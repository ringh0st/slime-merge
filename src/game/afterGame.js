// What a finished game adds to the longer things: the week's tasks and chest, the season track, the
// weekly twist's best, jar ranks and streak freezes. Pure: the app passes in what is saved and stores what comes back.
import { JAR_RANKS } from './goals.js';
import { SEASON_STARS, addSeasonStars, gameStars, isBehind, seasonAt, seasonLog, stepOf } from './season.js';
import { WEEKLY_CHEST, weeklyAfterGame, weeklyLog } from './weekly.js';
import { twistLog, weekKey } from './twist.js';
import { MAX_FREEZES, addFreezes, dayKey, freezeLog } from '../daily.js';

/** What a freeze is worth when the player already holds as many as they can. */
export const SPARE_FREEZE_GOO = 100;

/**
 * @param saved { season, weekly, freezes, twist, owned } as stored
 * @param game { score, run, jarId (the jar played), starJar (the jar whose stars count, or null), isDaily, isTwist,
 *   streak (the daily streak with this game), tasksDone, allTasks, jarGamesBefore (games in starJar before this one),
 *   habits (habits.js, for sizing a new week's tasks) }
 * @returns { season, weekly, freezes, twist, owned, goo, news } where news is for the game-over card
 */
export function extrasAfterGame(saved, game, date = new Date()) {
  const week = weekKey(date);
  const weekNews = weeklyAfterGame(weeklyLog(saved.weekly, week, game.habits, dayKey(date)), {
    score: game.score,
    // The biggest slime made: the week's "Make a …" task counts it (round 5: it was never passed, so that task
    // could never be done and the week's chest never won).
    top: game.top,
    run: game.run,
    jarId: game.jarId,
    isDaily: game.isDaily,
    isTwist: game.isTwist,
    tasksDone: game.tasksDone,
  });
  let goo = weekNews.goo;
  let freezesGained = weekNews.chest ? WEEKLY_CHEST.freezes : 0;
  // Every 7 days in a row of the daily jar brings a freeze.
  if (game.isDaily && game.streak > 0 && game.streak % 7 === 0) freezesGained += 1;

  // Jar ranks passed in this game, each paying its goo once.
  const ranks = JAR_RANKS.filter((rank) => game.jarGamesBefore < rank.at && game.jarGamesBefore + 1 >= rank.at);
  goo += ranks.reduce((sum, rank) => sum + rank.goo, 0);

  // The weekly twist's best of the week.
  const twistBefore = twistLog(saved.twist, week);
  const twist = game.isTwist ? { ...twistBefore, best: Math.max(twistBefore.best, game.score), games: twistBefore.games + 1 } : saved.twist;

  // Season stars, and the steps they reach.
  const season = seasonAt(date);
  const before = seasonLog(saved.season, season);
  const catchUp = isBehind(before, season);
  const stars = (catchUp ? 2 : 1) * (
    gameStars(game.score, game.isTwist) +
    game.tasksDone * SEASON_STARS.task +
    (game.allTasks ? SEASON_STARS.allTasks : 0) +
    (game.isDaily ? SEASON_STARS.daily : 0) +
    weekNews.done.length * SEASON_STARS.weeklyTask +
    (weekNews.chest ? SEASON_STARS.weeklyChest : 0));
  const owned = [...saved.owned];
  const seasonNews = addSeasonStars(before, stars, season.theme, (id) => owned.includes(id));
  for (const reward of seasonNews.rewards) {
    if (reward.kind === 'goo') goo += reward.n;
    else if (reward.kind === 'freeze') freezesGained += reward.n;
    else if (!owned.includes(reward.id)) owned.push(reward.id);
  }

  // Freezes past the most that can be held pay goo instead (play-test: they were announced and lost).
  const held = freezeLog(saved.freezes).held;
  const freezesKept = Math.min(freezesGained, MAX_FREEZES - held);
  goo += (freezesGained - freezesKept) * SPARE_FREEZE_GOO;

  return {
    season: seasonNews.log,
    weekly: weekNews.log,
    freezes: addFreezes(freezeLog(saved.freezes), freezesKept),
    twist,
    owned,
    goo,
    news: {
      seasonStars: stars,
      catchUp,
      seasonStep: stepOf(seasonNews.log.stars),
      seasonRewards: seasonNews.rewards,
      weeklyDone: weekNews.done,
      weeklyGoo: weekNews.goo,
      chest: weekNews.chest,
      ranks,
      freezesGained: freezesKept,
      twistBest: game.isTwist && game.score > twistBefore.best ? twistBefore.best : null,
    },
  };
}
