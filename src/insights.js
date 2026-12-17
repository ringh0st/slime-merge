// Insights (supabase/slime_insights.sql): anonymous counts of what happens in the game, for the owner's admin page.
// Nothing here says who the player is: an event is a short word and a detail (a jar, a look, a step), counted per
// day on the server. Events wait in a small queue and go in batches (every 2 minutes, and when the app is hidden: each send wakes the phone's radio for several seconds, so fewer, bigger batches save battery). Coming
// back is counted by the day the player first played, once each for the next day, the first week and a month on.
import { API_HEADERS, API_URL } from './records.js';
import { store } from './storage.js';
import { APP_VERSION } from './appInfo.js';
import { isNative } from './native.js';

const QUEUE_MAX = 200;
const SEND_EVERY = 120000;
const queue = [];
const isOn = import.meta.env.PROD;

/** A word the server takes: lower case letters, digits and _ . - (at most 32). */
const plain = (text) =>
  String(text ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9_.-]+/g, '_')
    .slice(0, 32);

/** Counts one event (e.g. track('buy', 'tongue')). */
export function track(event, detail = '') {
  if (!isOn || queue.length >= QUEUE_MAX) return;
  queue.push({ e: event, d: plain(detail) });
}

/** Counts a first time once per device (the first-steps funnel: track('step', 'first_game') and so on). */
export function trackOnce(step) {
  const done = store.get('slime.steps', []);
  if (done.includes(step)) return;
  store.set('slime.steps', [...done, step]);
  track('step', step);
}

/** A number in a few buckets, so counts stay readable (minutes, streak days…). */
export function bucket(n, edges) {
  const i = edges.findIndex((edge) => n < edge);
  return i < 0 ? `${edges.at(-1)}+` : i === 0 ? `<${edges[0]}` : `${edges[i - 1]}-${edges[i]}`;
}

function send(useBeacon = false) {
  if (!queue.length) return;
  const body = JSON.stringify({ p_events: queue.splice(0, 50) });
  const url = `${API_URL}slime_count`;
  fetch(url, { method: 'POST', headers: API_HEADERS, body, keepalive: useBeacon }).catch(() => {});
  if (queue.length) send(useBeacon);
}

const dayOf = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/**
 * Once when the game opens: the platform and version, and coming back (the first day is kept on the device; the
 * next day, a day in the first week after that, and 30 days on each count once). A new device also says its
 * language and time zone, for which languages would help.
 */
export function startInsights() {
  if (!isOn) return;
  const platform = isNative ? (/android/i.test(navigator.userAgent) ? 'android' : 'ios') : 'web';
  track('open', platform);
  track('version', `${platform}-${APP_VERSION}`);
  const today = dayOf(new Date());
  let first = store.get('slime.firstDay', null);
  const sent = store.get('slime.backSent', []);
  const back = (kind) => {
    if (sent.includes(kind)) return;
    sent.push(kind);
    queue.push({ e: 'back', d: kind, f: first });
  };
  if (!first) {
    first = today;
    store.set('slime.firstDay', first);
    back('new');
    track('lang', navigator.language);
    track('zone', Intl.DateTimeFormat().resolvedOptions().timeZone);
  }
  const days = Math.round((new Date(today) - new Date(first)) / 86400000);
  if (days === 1) back('d1');
  if (days >= 2 && days <= 7) back('d7');
  if (days >= 30) back('d30');
  store.set('slime.backSent', sent);
  // Errors: what broke, where (no more than a few a visit).
  let errors = 0;
  const onError = (message) => {
    if (errors++ < 5) {
      track('error', message);
      track('error_where', `${platform}-${APP_VERSION}`);
    }
  };
  window.addEventListener('error', (event) => onError(event.message));
  window.addEventListener('unhandledrejection', (event) => onError(event.reason?.message ?? 'rejection'));
  setInterval(() => send(), SEND_EVERY);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && send(true));
}
