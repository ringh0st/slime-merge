// Slime Merge is for all ages (owner), so it follows the stores' rules for children (Google Play's Families policy,
// Apple's Kids rules, COPPA): a player is asked their birthday (month and year) once, with a neutral question, before
// anything that needs it (signing in, buying coins, typing a nickname). Only the group is kept on the device, never the age itself:
// 'child' (under 13) or 'older'. A child picks a nickname from friendly words instead of typing one, and doesn't
// see sign-in or goo for real money.
import { store } from './storage.js';

const KEY = 'slime.age';
export const CHILD_UNDER = 13;

/** 'child' | 'older' | null (not asked yet). */
export const ageGroup = () => {
  const kept = store.get(KEY, null);
  return kept === 'child' || kept === 'older' ? kept : null;
};

/**
 * The age in whole years from a birthday's month (1–12) and year. The day isn't asked, so a birthday in this month
 * counts as not had yet (never older than the player is).
 */
export function ageFromBirthday(month, year, today = new Date()) {
  const thisMonth = today.getMonth() + 1;
  return today.getFullYear() - year - (thisMonth <= month ? 1 : 0);
}

/** Keeps the group for an age in years and returns it. */
export function keepAge(years) {
  const group = years < CHILD_UNDER ? 'child' : 'older';
  store.set(KEY, group);
  return group;
}

/**
 * A wrong answer can be fixed once (owner typed 41, the old buttons took the 4): the age is asked again. After that
 * it stays, so a child can't keep trying ages until the limits go away.
 */
export const canFixAge = () => !store.get('slime.ageFixed', false);
export function forgetAge() {
  store.set('slime.ageFixed', true);
  store.set(KEY, null);
}
