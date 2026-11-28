// The weekly twist: one jar a week with something different about it (round 2 of the play-test: fresh variety every
// week without building new jars). Any number of tries, a best of the week, and twice the season stars. A week is a
// UTC week from Monday, like the seasons. Physical twists change a copy of the jar; piece twists tell the engine
// (`setTwist`).
import { JARS } from './jars.js';
import { randomFrom } from './random.js';
import { weekOf } from '../daily.js';

export const TWISTS = [
  { id: 'floaty', name: 'Floaty week', text: 'Low gravity: slimes drift down slowly', jar: (j) => ({ ...j, gravity: j.gravity * 0.55, air: j.air * 0.6 }) },
  { id: 'bouncy', name: 'Bouncy week', text: 'Every slime bounces like a ball', jar: (j) => ({ ...j, bounce: Math.min(0.75, j.bounce + 0.45), friction: j.friction * 0.6 }) },
  { id: 'rainbows', name: 'Rainbow week', text: 'Rainbows come often', pieces: { specialChance: 0.3, rainbowShare: 0.85 } },
  { id: 'goldrush', name: 'Gold rush', text: 'Golden slimes everywhere: double points', pieces: { goldenChance: 1 / 25 } },
  { id: 'tiny', name: 'Tiny drops', text: 'Only the three smallest slimes drop', pieces: { biggestDrop: 2 } },
  { id: 'boom', name: 'Boom week', text: 'Bombs come often', pieces: { specialChance: 0.24, rainbowShare: 0.15, bombShare: 0.75 } },
];

/** Jars the twist can come in: the first nine, so every player can play it from the start. */
const TWIST_JARS = JARS.slice(0, 9);

/** This week's key: the Monday's day key. */
export const weekKey = (date = new Date()) => weekOf(date)[0];

/** The week's twist and jar (the jar already changed by a physical twist): { week, twist, jar }. */
export function twistForWeek(week = weekKey()) {
  const r = randomFrom(`twist-${week}`);
  const twist = TWISTS[Math.floor(r() * TWISTS.length)];
  const base = TWIST_JARS[Math.floor(r() * TWIST_JARS.length)];
  return { week, twist, jar: twist.jar ? twist.jar(base) : base };
}

/** The saved twist log ({ week, best, games }), or a fresh one in a new week. */
export const twistLog = (saved, week = weekKey()) => (saved?.week === week ? saved : { week, best: 0, games: 0 });
