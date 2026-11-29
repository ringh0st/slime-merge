// The winter countdown (owner): a calendar of December's 31 days, counting down to the new year. Each day a door
// opens with goo (10 to 100, 1,000 in all), and five days hold a look too: a snowman nose on the 1st, two
// Hanukkah gifts during its eight days, two Christmas gifts on the 24th and 25th, and New Year's Eve pays 100.
// Doors open by the player's own date; one missed can still be opened later, until the 7th of January, so everyone
// can collect it all. Pure, so it can be tested.

export const CALENDAR_YEAR = 2026;
/** The new year it counts down to. */
export const NEW_YEAR = CALENDAR_YEAR + 1;
/** Doors still waiting can be opened until this day of January. */
const LAST_JANUARY_DAY = 7;
/** Hanukkah 2026: the first candle is lit on the evening of the 4th, so its eight days are the 5th to the 12th. */
export const HANUKKAH = { first: 5, last: 12 };

/** What each door holds: goo, a look (`look`, an id in shop.js) and which holiday it is (for its picture). */
export const DOORS = [
  { day: 1, goo: 60, look: 'carrotnose' },
  { day: 2, goo: 15 },
  { day: 3, goo: 20 },
  { day: 4, goo: 25 },
  { day: 5, goo: 30, look: 'hanukkah', holiday: 'hanukkah' },
  { day: 6, goo: 20, holiday: 'hanukkah' },
  { day: 7, goo: 15, holiday: 'hanukkah' },
  { day: 8, goo: 30, holiday: 'hanukkah' },
  { day: 9, goo: 20, holiday: 'hanukkah' },
  { day: 10, goo: 25, holiday: 'hanukkah' },
  { day: 11, goo: 15, holiday: 'hanukkah' },
  { day: 12, goo: 55, look: 'dreidel', holiday: 'hanukkah' },
  { day: 13, goo: 20 },
  { day: 14, goo: 30 },
  { day: 15, goo: 15 },
  { day: 16, goo: 25 },
  { day: 17, goo: 20 },
  { day: 18, goo: 30 },
  { day: 19, goo: 15 },
  { day: 20, goo: 50 },
  { day: 21, goo: 20 },
  { day: 22, goo: 25 },
  { day: 23, goo: 30 },
  { day: 24, goo: 60, look: 'santa', holiday: 'christmas' },
  { day: 25, goo: 100, look: 'holly', holiday: 'christmas' },
  { day: 26, goo: 30 },
  { day: 27, goo: 20 },
  { day: 28, goo: 25 },
  { day: 29, goo: 30 },
  { day: 30, goo: 25 },
  { day: 31, goo: 100, holiday: 'newyear' },
];

/** The player's own date as { year, month (1–12), day }. */
export const localDate = (date = new Date()) => ({ year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() });

/** Is the calendar on the home page now: all of December, and into January while doors are still waiting. */
export function isCalendarTime(today, opened = []) {
  if (today.year === CALENDAR_YEAR && today.month === 12) return true;
  return today.year === NEW_YEAR && today.month === 1 && today.day <= LAST_JANUARY_DAY && opened.length < DOORS.length;
}

/** The last door that can be opened today (0 before December, 31 from New Year's Eve on). */
export function openableUpTo(today) {
  if (today.year > CALENDAR_YEAR) return isCalendarTime(today) ? DOORS.length : 0;
  if (today.year < CALENDAR_YEAR || today.month < 12) return 0;
  return today.day;
}

/** The saved calendar for this year ({ year, opened: [days] }). */
export const calendarLog = (saved) => (saved?.year === CALENDAR_YEAR ? saved : { year: CALENDAR_YEAR, opened: [] });

/** Doors that can be opened now and still wait. */
export const doorsWaiting = (saved, today) => {
  const { opened } = calendarLog(saved);
  return DOORS.filter((door) => door.day <= openableUpTo(today) && !opened.includes(door.day));
};

/** Opens a door: the new log and what it held, or null when it can't be opened (not yet, or already open). */
export function openDoor(saved, day, today) {
  const log = calendarLog(saved);
  const door = DOORS.find((d) => d.day === day);
  if (!door || day > openableUpTo(today) || log.opened.includes(day)) return null;
  return { log: { year: log.year, opened: [...log.opened, day].sort((a, b) => a - b) }, door };
}

/** Days left until the new year, counted from the player's date in December. */
export const daysToNewYear = (today) => (today.year === CALENDAR_YEAR && today.month === 12 ? 32 - today.day : 0);
