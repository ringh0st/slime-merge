// What the game remembers on this device (localStorage, as JSON). Nothing breaks when storage is unavailable.
// The staging copy keeps its own keys (stage.js), so it never changes the real game's save.
import { STORE_PREFIX } from './stage.js';

export const store = {
  get(key, fallback) {
    try {
      const value = localStorage.getItem(STORE_PREFIX + key);
      return value == null ? fallback : JSON.parse(value);
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(STORE_PREFIX + key, JSON.stringify(value));
    } catch {
      /* storage unavailable */
    }
  },
};
