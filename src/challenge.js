// Challenge a friend without being online together: a link holds a game's seed, jar, score and the player's name.
// The friend plays the same slimes in the same jar and sees the score to beat; then can send one back. No server.

/** A fresh seed for a normal game, so it can be shared as a challenge. */
export const newGameSeed = () => `g-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;

const tidy = (name) => String(name ?? '').replace(/[^\p{L}\p{N} ]/gu, '').slice(0, 16).trim() || 'A friend';

/** The link to share: the game's address with #c=seed~jar~score~name. */
export function challengeLink({ seed, jarId, score, name }) {
  const base = window.location.href.split('#')[0].split('?')[0];
  return `${base}#c=${[seed, jarId, score, tidy(name)].map(encodeURIComponent).join('~')}`;
}

/** A challenge from the address (or null), read once when the game opens. */
export function challengeFromLink(hash = window.location.hash) {
  const match = /^#c=([^~]+)~([a-z]+)~(\d{1,7})~(.+)$/.exec(hash);
  if (!match) return null;
  const [, seed, jarId, score, name] = match.map((part) => decodeURIComponent(part));
  return { seed, jarId, score: Number(score), name: tidy(name) };
}
