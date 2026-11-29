// The daily jar: one jar a day, the same pieces for everyone, one try. A day is a UTC day, so it is the same jar
// all over the world.
import { JARS } from './game/jars.js';
import { randomFrom } from './game/random.js';

const DAY_MS = 86400000;

// The jars the daily jar is picked from: the first seventeen, so a jar added later doesn't change the days already
// picked (the Snow jar isn't a daily jar, and the Starry Night jar came later).
const DAILY_JARS = JARS.filter((jar) => jar.id !== 'snow' && jar.id !== 'starry');
const jarIndexFor = (day) => Math.floor(randomFrom(`jar-${day}`)() * DAILY_JARS.length);

/**
 * Today's daily jar: a different jar every day (play-test: an always-Classic daily jar had nothing new), the same for
 * everyone, never the same two days running; a jar not yet earned can come up too, as a taste of it.
 */
export function jarForDay(day) {
  const yesterday = dayKey(new Date(new Date(`${day}T00:00:00Z`).getTime() - DAY_MS));
  const index = jarIndexFor(day);
  return DAILY_JARS[index === jarIndexFor(yesterday) ? (index + 1) % DAILY_JARS.length : index];
}

export const dayKey = (date = new Date()) => date.toISOString().slice(0, 10);

/** The seven days of the week that holds `today` (Monday first), as day keys. */
export function weekOf(today = new Date()) {
  const monday = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  monday.setTime(monday.getTime() - ((monday.getUTCDay() + 6) % 7) * DAY_MS);
  return Array.from({ length: 7 }, (_, i) => dayKey(new Date(monday.getTime() + i * DAY_MS)));
}

/**
 * The scores of the played days with a new one added, keeping a year: the streak is counted from them, so the
 * 30-day Golden crown can be reached (play-test: three weeks were kept and a streak stopped at 22).
 */
export function withDailyScore(played, day, score) {
  const cutoff = dayKey(new Date(Date.now() - 400 * DAY_MS));
  return Object.fromEntries(Object.entries({ ...played, [day]: score }).filter(([key]) => key >= cutoff));
}

const dayBefore = (day) => dayKey(new Date(new Date(`${day}T00:00:00Z`).getTime() - DAY_MS));

/**
 * How many days in a row the daily jar was played, ending today (or yesterday: today can still be played). A day
 * covered by a streak freeze (`frozen`, day keys) keeps the streak going without adding to it.
 */
export function dailyStreak(played, today = dayKey(), frozen = []) {
  let day = played[today] != null ? today : dayBefore(today);
  let streak = 0;
  while (played[day] != null || frozen.includes(day)) {
    if (played[day] != null) streak += 1;
    day = dayBefore(day);
  }
  return streak;
}

// Streak freezes (round 2 of the play-test: one missed day lost a month-long streak, and most children stop then).
// A freeze covers one missed day by itself. One comes with every 7 days in a row, the weekly chest and the season
// track, and the shop sells them; at most MAX_FREEZES are held.
export const MAX_FREEZES = 3;
export const FREEZE_PRICE = 300;
/** Freezes are only used for a streak worth keeping. */
const FREEZE_FROM_STREAK = 2;

/** The saved freezes ({ held, days }), or none. */
export const freezeLog = (saved) => saved ?? { held: 0, days: [] };

/**
 * Uses freezes for the days missed since the last daily jar, if they save a streak: { log, saved: streak kept (0 when
 * none were used), used }, or { lost: the streak that ended, missed } when there weren't enough freezes. Only the days before today: today can still be played.
 */
export function spendFreezes(played, log, today = dayKey()) {
  const missed = [];
  let day = dayBefore(today);
  // Every missed day back to the last one played (round 4: the count stopped at four, and longer gaps said nothing).
  while (played[day] == null && !log.days.includes(day) && missed.length < 60) {
    missed.push(day);
    day = dayBefore(day);
  }
  if (!missed.length || missed.length >= 60) return { log, saved: 0, used: 0 };
  const streak = dailyStreak(played, day, log.days);
  if (streak < FREEZE_FROM_STREAK) return { log, saved: 0, used: 0 };
  // Not enough freezes for every missed day: the streak ends, and the player is told (play-test: it went silently).
  if (missed.length > log.held) return { log, saved: 0, used: 0, lost: streak, missed: missed.length, endedOn: day };
  const cutoff = dayKey(new Date(Date.now() - 400 * DAY_MS));
  return { log: { held: log.held - missed.length, days: [...log.days.filter((d) => d >= cutoff), ...missed] }, saved: streak, used: missed.length };
}

/** The log with `n` more freezes (up to MAX_FREEZES). */
export const addFreezes = (log, n) => ({ ...log, held: Math.min(MAX_FREEZES, log.held + n) });

/** "22 Nov" for a day key. */
export const dayLabel = (day) => new Date(`${day}T00:00:00Z`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' });

/**
 * Points toward new jars for playing the daily jar, every day (play-test: its only reward was a hat at 3 days):
 * 300 on the first day, 100 more for each day in a row, up to 700.
 */
export const dailyBonus = (streak) => 300 + 100 * Math.min(Math.max(streak, 1) - 1, 4);

/** Once every jar is open, jar points buy nothing: the daily jar pays this much goo more instead (a tenth of them). */
export const dailyGooForJarPoints = (streak) => Math.round(dailyBonus(streak) / 10);
