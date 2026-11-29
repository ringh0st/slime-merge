// Slime Merge is for all ages (owner), so it follows the stores' rules for children (Google Play's Families policy,
// Apple's Kids rules, COPPA): a player is asked their age once, with a neutral question, before anything that needs
// it (typing a nickname, signing in). Only the group is kept on the device, never the age itself:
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

/** Keeps the group for an age in years and returns it. */
export function keepAge(years) {
  const group = years < CHILD_UNDER ? 'child' : 'older';
  store.set(KEY, group);
  return group;
}
