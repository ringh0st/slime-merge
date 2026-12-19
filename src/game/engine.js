import Matter from 'matter-js';
import { TIERS, ROCK, POINTS, DROP_WEIGHTS, ROCK_TIER, RAINBOW_TIER, BOMB_TIER, tierInfo } from './tiers.js';
import { JARS } from './jars.js';
import { randomFrom } from './random.js';
import { drawSlime } from './draw.js';
import { paintStarrySky, swirlsOf } from './starry.js';
import { sfx } from './audio.js';
import { PAINT, PAINT_COLORS, landsOn, splashGain, stealOwner } from '../paint.js';

const { Engine, Bodies, Body, Composite, Events } = Matter;

// Logical jar size; the canvas is scaled to fit the screen.
export const W = 400;
export const H = 600;
export const DANGER_Y = 100;
/** The sharpest the jar is drawn: 2× is crisp for soft slimes, and on a 3× phone it is about 36% fewer pixels to
 * draw every frame than the old 2.5× (a player's iPhone 16 Pro got hot and lost 7% battery in 8 minutes). */
export const MAX_JAR_DPR = 2;
const DROP_Y = 48;
const STEP = 1000 / 120;
// While nothing in the jar moves (between drops), it is drawn and stepped 20 times a second instead of 60-120: a
// player's iPhone used 7% of its battery in an 8-minute game. Anything moving, or a touch, brings full speed back at once.
const CALM_FRAME_MS = 50;
// Paused (the pause card, or a menu page over the game): the jar is drawn once, then only about once a second, so a
// game left under a menu costs next to nothing (it was drawn 16-30 times a second).
const PAUSED_FRAME_MS = 1000;
// Jar features that never move by themselves; a jar with any other (bubbles, wind, snow, swirls, aliens, a paddle,
// a painted sky…) is always drawn at full speed.
const STILL_FEATURES = new Set(['hasPegs', 'hasWaist', 'hasDivider', 'isRound', 'isUpsideDown', 'isJarOpen', 'isPixel']);
const hasMovingScenery = (jar) => Object.keys(jar).some((key) => /^(has|is)[A-Z]/.test(key) && jar[key] && !STILL_FEATURES.has(key));
const OVER_MS = 2600;
/** The second chance pops every piece whose top is in this upper share of the jar, and at least RESCUE_MIN pieces. */
const RESCUE_SHARE = 0.4;
const RESCUE_MIN = 4;
/** The Starry jar's swirls: how hard they turn a piece inside them (strongest in the middle), small pieces most. */
const SWIRL_PULL = 0.05;
const COMBO_MS = 1200;
// Special pieces: none in the first few drops, one for sure early on (so every game meets them), then about one
// drop in seven.
const SPECIALS_FROM_DROP = 5;
const FIRST_SPECIAL_BY_DROP = 7;
const SPECIAL_CHANCE = 0.14;
/** In a first game, specials and rocks wait this many drops longer. */
const GENTLE_DELAY = 8;
const BOMB_FUSE_MS = 900;
/**
 * A golden slime now and then (play-test: rare finds keep long play exciting): about one drop in 250. Merges with a
 * golden slime are worth double and the gold passes on to the slime they make; every tier made golden is collected.
 */
const GOLDEN_CHANCE = 1 / 250;
const GOLDEN_PASS_ON = 0.35;
const BOMB_REACH = 72;
// Helpers: the player starts with one Shake and one Pop, earns more by scoring, and holds at most three of each.
const HELPER_COST = 350;
const HELPER_CAP = 3;
/**
 * Heat: a game gets harder as it goes, so it lasts a few tense minutes instead of an endless calm middle (play-test:
 * a careful player never overflowed in 400 drops). The first `from` drops stay as they always were; then every
 * `every` drops the heat rises a step, up to `max`: rocks come more often, bigger slimes drop, bombs (which help)
 * get rarer and the helpers fill more slowly.
 */
export const HEAT = { from: 40, every: 30, max: 6 };
export const heatAt = (drops) => (drops < HEAT.from ? 0 : Math.min(HEAT.max, 1 + Math.floor((drops - HEAT.from) / HEAT.every)));
const KIND_OF = { [ROCK_TIER]: 'rock', [RAINBOW_TIER]: 'rainbow', [BOMB_TIER]: 'bomb' };
const ICE = '#BFE9FF';
// The gumball jar's pegs and the hourglass jar's waist (in the tall jar's own measures).
const PEGS = [
  [105, 200],
  [295, 200],
  [200, 285],
];
const PEG_R = 9;
/**
 * The pegs bounce only the smaller slimes: a big one (wider than the gap between a side peg and the wall) passes
 * them, so it can't wedge there and stick above the line (play-test: a Butter got stuck on the left peg).
 */
const PEG_CATEGORY = 0x0002;
const PEG_MAX_R = 40;
const WAIST = { y: 300, r: 120, reach: 78 };
// The windy jar: a gust every few seconds, announced a moment before it blows.
// The twin jar's wall down the middle, the squeeze jar's breathing walls, the magnet jar's pull between twins.
const DIVIDER = { height: 240, thick: 14 };
const SQUEEZE = { reach: 34, seconds: 9 };
const MAGNET = { reach: 130, pull: 0.05 };
const WALL_T = 100;
// The arcade jars. Maze: glowing dots to eat (big ones are worth more). Bricks: a row to smash, which comes back.
// Paddle: a bat that slides from side to side and knocks pieces away.
const DOTS = { cols: 6, rows: 7, top: 170, r: 5, points: 5, bigPoints: 25, backAfter: 10000 };
// The snow jar: snowflakes drift down through the jar; a slime that touches one catches it for points, more for
// each one caught soon after the last (a chain). Now and then the jar gives a snow-globe shake and a flurry falls.
const SNOW = { every: 1900, most: 7, r: 9, fall: 0.035, points: 15, chainStep: 5, chainMs: 3000, globeEvery: 26000, flurry: 6 };
// The snow jar's flake, with its soft blue glow, drawn once and reused: a canvas blur on every flake in every frame
// is one of the most costly things a phone can be asked to draw.
const FLAKE_SPRITE_SIZE = (SNOW.r + 8) * 2;
let flakeCanvas = null;
function flakeSprite() {
  if (flakeCanvas) return flakeCanvas;
  const scale = 3;
  flakeCanvas = document.createElement('canvas');
  flakeCanvas.width = flakeCanvas.height = FLAKE_SPRITE_SIZE * scale;
  const g = flakeCanvas.getContext('2d');
  g.scale(scale, scale);
  g.translate(FLAKE_SPRITE_SIZE / 2, FLAKE_SPRITE_SIZE / 2);
  g.strokeStyle = '#ffffff';
  g.shadowColor = 'rgba(95, 184, 255, 0.9)';
  g.shadowBlur = 3 * scale; // the same glow as before (6 canvas pixels on the 2x jar)
  g.lineWidth = 2.2;
  g.lineCap = 'round';
  for (let arm = 0; arm < 6; arm++) {
    g.rotate(Math.PI / 3);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, -SNOW.r);
    g.moveTo(0, -SNOW.r * 0.55);
    g.lineTo(SNOW.r * 0.3, -SNOW.r * 0.8);
    g.moveTo(0, -SNOW.r * 0.55);
    g.lineTo(-SNOW.r * 0.3, -SNOW.r * 0.8);
    g.stroke();
  }
  return flakeCanvas;
}
const BRICKS = { count: 6, y: 300, h: 22, gap: 4, points: 20, backEvery: 8, colors: ['#ff5d73', '#ff9f43', '#ffd93d', '#6bcb77', '#4d96ff', '#b983ff'] };
// Line jar: a row that is filled from wall to wall clears. Alien jar: a squad marches under the line; land on one
// to squash it.
// Rows clear harder as the heat rises (more cover, held longer), at most once every `every` drops, and each clear
// drops `rocks` rocks: before, a careful player cleared rows forever and a game never ended (play-test).
const ROWS = { first: 30, step: 60, count: 6, need: 0.86, hold: 500, reach: 34, points: 10, bonus: 100, every: 8, rocks: 2 };
const ALIENS = { count: 5, w: 34, h: 24, gap: 26, side: 10, y: 190, drop: 14, maxSteps: 7, speed: 0.045, points: 15, bonus: 150, backAfter: 3500 };
const ALIEN_COLORS = ['#6bff8a', '#4dd4ff', '#ff7ad9', '#ffd93d', '#b983ff'];
// A little pixel critter of our own (11 by 8), with two leg poses for its march.
const ALIEN_ART = [
  ['....XXX....', '..XXXXXXX..', '.XXXXXXXXX.', '.XX..X..XX.', '.XXXXXXXXX.', '..XXXXXXX..', '.X..X.X..X.', 'X...X.X...X'],
  ['....XXX....', '..XXXXXXX..', '.XXXXXXXXX.', '.XX..X..XX.', '.XXXXXXXXX.', '..XXXXXXX..', '..X.X.X.X..', '..X.X.X.X..'],
];
const PADDLE = { y: 235, w: 104, h: 14, from: 62, to: 338, seconds: 6.5 };
const WIND = { every: 6500, warn: 1500, blow: 1900, pull: 0.5 };

/**
 * How far a dropped slime has fallen in this many ms (measured in the paint jar, every 50 ms), for the second phone's
 * early copy of its own drop; after the table it keeps falling at the last speed.
 */
const FALL_TABLE = [0, 4.5, 11.6, 21.1, 33, 47.2, 63.6, 82.1, 102.7, 125.3, 149.7, 176, 204.1, 233.9, 265.4, 298.4, 333, 369.1, 406.5];
export function fallBy(ms) {
  const i = Math.min(FALL_TABLE.length - 2, Math.floor(ms / 50));
  return FALL_TABLE[i] + ((FALL_TABLE[i + 1] - FALL_TABLE[i]) * (ms - i * 50)) / 50;
}

export class Game {
  constructor(canvas, cb = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cb = cb;
    this.scale = 1;
    this.dpr = 1;
    this.jar = JARS[0];
    // The jar's height, how big the slimes are in it, and where the danger line and the waiting slime sit.
    this.h = H;
    this.rScale = 1;
    this.dangerY = DANGER_Y;
    this.dropY = DROP_Y;
    this.tilt = 0;
    // How far the squeeze jar's walls stand in right now, and which twins the magnet jar is pulling together.
    this.inset = 0;
    this.pulls = [];
    this.dots = [];
    this.flakes = [];
    this.bricks = [];
    this.paddle = null;
    this.paddleDir = 1;
    this.aliens = [];
    this.squad = { x: 0, dir: 1, steps: 0, backAt: 0 };
    this.rows = [];
    this.lastRowDrop = -ROWS.every;
    this.rowFlash = null;
    this.gentle = false;
    this.heats = true;
    this.hat = null;
    this.twist = null;
    // The arena (arena.js): `locked` before a match starts and once it's over.
    this.locked = false;
    this.rng = Math.random;
    this.engine = Engine.create({ gravity: { y: this.jar.gravity }, positionIterations: 8, velocityIterations: 6 });
    this.world = this.engine.world;
    this.pending = [];
    this.particles = [];
    this.texts = [];
    this.rings = [];
    this.aimX = W / 2;
    this.last = 0;
    this.acc = 0;
    this.simTime = 0;
    this.renderedAt = 0;
    this.aimedAt = 0;
    this.onStart = (e) => this.onCollide(e, true);
    this.onActive = (e) => this.onCollide(e, false);
    Events.on(this.engine, 'collisionStart', this.onStart);
    Events.on(this.engine, 'collisionActive', this.onActive);
    this.buildWalls();
    this.reset('demo');
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    clearTimeout(this.napTimer);
    Events.off(this.engine, 'collisionStart', this.onStart);
    Events.off(this.engine, 'collisionActive', this.onActive);
    Composite.clear(this.world, false);
    Engine.clear(this.engine);
  }

  /**
   * @param pixelWidth for an arcade jar: the jar is drawn this many pixels wide on a small hidden canvas and copied
   *   up without smoothing, so every pixel shows as a block (0 for the normal smooth drawing)
   */
  resize(cssW, cssH, dpr, pixelWidth = 0) {
    this.wake();
    this.renderedAt = 0;
    this.dpr = dpr;
    this.scale = cssW / W;
    this.canvas.width = Math.round(cssW * dpr);
    this.canvas.height = Math.round(cssH * dpr);
    this.small = null;
    if (pixelWidth) {
      this.small = document.createElement('canvas');
      this.small.width = pixelWidth;
      this.small.height = Math.round((pixelWidth * cssH) / cssW);
    }
  }

  buildWalls() {
    if (this.walls) Composite.remove(this.world, this.walls);
    if (this.bricks?.length) Composite.remove(this.world, this.bricks);
    if (this.aliens?.length) Composite.remove(this.world, this.aliens);
    const T = WALL_T;
    const opts = { isStatic: true, friction: 0.5, restitution: 0.1 };
    // The side the pieces settle on is closed, the other one is open: the floor, or the lid of an upside-down jar.
    const up = this.isUpsideDown;
    const sideY = up ? this.h / 2 + H : this.h / 2 - H;
    this.walls = [
      Bodies.rectangle(W / 2, up ? -T / 2 : this.h + T / 2, W + T * 2, T, opts),
      Bodies.rectangle(-T / 2, sideY, T, H * 3, opts),
      Bodies.rectangle(W + T / 2, sideY, T, H * 3, opts),
    ];
    this.sideWalls = [this.walls[1], this.walls[2]];
    this.inset = 0;
    if (this.jar.hasDivider) {
      // A wall with a round top, so nothing balances on a sharp corner.
      const top = this.h - DIVIDER.height;
      this.walls.push(Bodies.rectangle(W / 2, this.h - DIVIDER.height / 2 + DIVIDER.thick / 4, DIVIDER.thick, DIVIDER.height - DIVIDER.thick / 2, opts));
      this.walls.push(Bodies.circle(W / 2, top + DIVIDER.thick / 2, DIVIDER.thick / 2, opts));
    }
    this.bricks = [];
    this.paddle = null;
    this.aliens = [];
    this.squad = { x: 0, dir: 1, steps: 0, backAt: 0 };
    if (this.jar.hasBricks) this.layBricks();
    if (this.jar.hasAliens) this.sendSquad();
    if (this.jar.hasPaddle) {
      // Slippery and springy, so nothing rides on it: it slides out from under whatever lands there.
      this.paddle = Bodies.rectangle(W / 2, PADDLE.y, PADDLE.w, PADDLE.h, { isStatic: true, friction: 0, restitution: 0.85, chamfer: { radius: PADDLE.h / 2 } });
      this.walls.push(this.paddle);
    }
    if (this.jar.hasPegs) {
      for (const [x, y] of PEGS) {
        const peg = Bodies.circle(x, y, PEG_R, { isStatic: true, friction: 0.05, restitution: 0.9, collisionFilter: { category: PEG_CATEGORY } });
        peg.plugin = { peg: true };
        this.walls.push(peg);
      }
    }
    if (this.jar.hasWaist) {
      // Two round bulges in the side walls leave a narrow middle.
      for (const x of [WAIST.reach - WAIST.r, W - WAIST.reach + WAIST.r]) this.walls.push(Bodies.circle(x, WAIST.y, WAIST.r, { isStatic: true, friction: 0.2, restitution: 0.1 }));
    }
    if (this.jar.isRound) {
      // A round bottom: short flat pieces along a half circle as wide as the jar.
      const R = W / 2;
      const N = 18;
      for (let i = 0; i < N; i++) {
        const a = ((i + 0.5) / N) * Math.PI;
        const piece = Bodies.rectangle(R + Math.cos(a) * (R + 20), this.h - R + Math.sin(a) * (R + 20), 40, (Math.PI * R) / N + 10, opts);
        Body.setAngle(piece, a);
        this.walls.push(piece);
      }
    }
    Composite.add(this.world, this.walls);
  }

  /** The brick jar: put back every brick that is gone and whose place is free. */
  layBricks() {
    const w = (W - BRICKS.gap * (BRICKS.count + 1)) / BRICKS.count;
    const pieces = this.bodies();
    for (let i = 0; i < BRICKS.count; i++) {
      if (this.bricks.some((brick) => brick.plugin.slot === i)) continue;
      const x = BRICKS.gap + w / 2 + i * (w + BRICKS.gap);
      const isFree = pieces.every((b) => Math.abs(b.position.x - x) > w / 2 + b.plugin.r || Math.abs(b.position.y - BRICKS.y) > BRICKS.h / 2 + b.plugin.r);
      if (!isFree) continue;
      const brick = Bodies.rectangle(x, BRICKS.y, w, BRICKS.h, { isStatic: true, friction: 0.4, restitution: 0.2 });
      brick.plugin = { brick: true, slot: i, hits: 0, w };
      this.bricks.push(brick);
      Composite.add(this.world, brick);
    }
  }

  /** The alien jar: a new squad lines up at the top (an alien whose place is taken stays away). */
  sendSquad() {
    this.squad = { x: 0, dir: 1, steps: 0, backAt: 0 };
    const pieces = this.bodies();
    for (let i = 0; i < ALIENS.count; i++) {
      const x = ALIENS.side + ALIENS.w / 2 + i * (ALIENS.w + ALIENS.gap);
      if (pieces.some((b) => Math.abs(b.position.x - x) < ALIENS.w / 2 + b.plugin.r && Math.abs(b.position.y - ALIENS.y) < ALIENS.h / 2 + b.plugin.r)) continue;
      const alien = Bodies.rectangle(x, ALIENS.y, ALIENS.w, ALIENS.h, { isStatic: true, friction: 0.1, restitution: 0.4 });
      alien.plugin = { alien: true, slot: i };
      this.aliens.push(alien);
      Composite.add(this.world, alien);
    }
  }

  /** The squad marches from side to side and steps down a little at each wall. */
  march(dt) {
    const q = this.squad;
    if (!this.aliens.length) {
      if (!q.backAt) q.backAt = this.simTime + ALIENS.backAfter;
      else if (this.simTime >= q.backAt) this.sendSquad();
      return;
    }
    const room = W - 2 * ALIENS.side - (ALIENS.count * ALIENS.w + (ALIENS.count - 1) * ALIENS.gap);
    q.x += q.dir * ALIENS.speed * dt;
    if (q.x < 0 || q.x > room) {
      q.x = Math.max(0, Math.min(room, q.x));
      q.dir = -q.dir;
      q.steps = Math.min(ALIENS.maxSteps, q.steps + 1);
    }
    for (const alien of this.aliens) {
      const x = ALIENS.side + ALIENS.w / 2 + alien.plugin.slot * (ALIENS.w + ALIENS.gap) + q.x;
      Body.setPosition(alien, { x, y: ALIENS.y + q.steps * ALIENS.drop }, true);
    }
  }

  /** A piece touched an alien: it is gone. A real hit from above scores; the last one of a squad pays a bonus. */
  hitAlien(alien, isScored) {
    if (!this.aliens.includes(alien)) return;
    this.aliens = this.aliens.filter((a) => a !== alien);
    Composite.remove(this.world, alien);
    const color = ALIEN_COLORS[alien.plugin.slot];
    this.burst(alien.position.x, alien.position.y, color, 12, 14);
    if (this.mode !== 'play' || !isScored) return;
    this.text(alien.position.x, alien.position.y, `+${ALIENS.points}`, color, 1);
    this.addScore(ALIENS.points);
    sfx.dot(true);
    if (!this.aliens.length) {
      this.text(W / 2, alien.position.y - 30, `+${ALIENS.bonus}`, '#ffd93d', 3);
      this.addScore(ALIENS.bonus);
      sfx.helper();
    }
  }

  /** The line jar: how much of each row is filled; a row filled from wall to wall for a moment clears. */
  checkRows(list) {
    for (let i = 0; i < ROWS.count; i++) {
      const y = this.h - ROWS.first - i * ROWS.step;
      let filled = 0;
      for (const b of list) {
        const dy = Math.abs(b.position.y - y);
        if (dy < b.plugin.r && !b.plugin.merging) filled += 2 * Math.sqrt(b.plugin.r * b.plugin.r - dy * dy);
      }
      const row = (this.rows[i] ??= { y, cover: 0, since: 0 });
      row.y = y;
      const h = this.heat();
      row.cover = Math.min(1, filled / W / Math.min(0.96, ROWS.need + 0.02 * h));
      if (row.cover < 1) row.since = 0;
      else if (!row.since) row.since = this.simTime;
      else if (this.simTime - row.since >= ROWS.hold + 150 * h && this.drops - this.lastRowDrop >= ROWS.every) {
        this.lastRowDrop = this.drops;
        row.since = 0;
        this.clearRow(y, list);
        return;
      }
    }
  }

  clearRow(y, list) {
    let popped = 0;
    for (const b of list) {
      if (Math.abs(b.position.y - y) > ROWS.reach) continue;
      Composite.remove(this.world, b);
      this.burst(b.position.x, b.position.y, b.plugin.frozen ? ICE : tierInfo(b.plugin.tier).color, 10, b.plugin.r);
      if (b.plugin.kind === 'rock') this.run.rocks++;
      popped++;
    }
    this.rowFlash = { y, life: 1 };
    if (this.mode !== 'play') return;
    const points = ROWS.bonus + popped * ROWS.points;
    this.text(W / 2, y, `+${points}`, '#4dd4ff', 4);
    this.addScore(points);
    sfx.line();
    this.cb.onBoom?.();
    // Rocks from the cleared row's dust (the game's own random, so a daily jar stays the same for everyone).
    for (let i = 0; i < ROWS.rocks; i++) {
      const rock = this.spawn(ROCK_TIER, 40 + this.rng() * (W - 80), this.isUpsideDown ? this.h + 20 + i * 40 : -20 - i * 40, { x: 0, y: 2 * this.fall });
      rock.plugin.jv = -1;
    }
  }

  /**
   * Slime Attack (arena.js): rocks the other player threw land in this jar, falling in from the top one after
   * another, spread over the width. A merge beside a rock cracks it (crackRocks).
   */
  throwRocks(n) {
    this.wake();
    if (this.over || n <= 0) return;
    for (let i = 0; i < n; i++) {
      const x = 40 + ((i * 0.618 + Math.random() * 0.3) % 1) * (W - 80);
      const rock = this.spawn(ROCK_TIER, x, -24 - i * 44, { x: 0, y: 3 * this.fall });
      rock.plugin.jv = -1;
    }
    this.text(W / 2, this.dangerY + 40, n > 1 ? `${n} rocks!` : 'A rock!', ROCK.color, 1);
    sfx.rock();
  }

  /** A brick takes a knock; the second one breaks it. */
  hitBrick(brick) {
    if (!this.bricks.includes(brick)) return;
    brick.plugin.hits++;
    const color = BRICKS.colors[brick.plugin.slot];
    if (brick.plugin.hits < 2) {
      this.burst(brick.position.x, brick.position.y, color, 5, 10);
      return;
    }
    this.bricks = this.bricks.filter((b) => b !== brick);
    Composite.remove(this.world, brick);
    this.burst(brick.position.x, brick.position.y, color, 16, 24);
    if (this.mode === 'play') {
      this.text(brick.position.x, brick.position.y, `+${BRICKS.points}`, color, 1);
      this.addScore(BRICKS.points);
      sfx.rock();
    }
  }

  /** Switch to another jar (only between games): its gravity, feel and shape. */
  setJar(jar) {
    this.jar = jar;
    this.layout();
    this.buildWalls();
  }

  /** An upside-down jar: pieces float up, are let go at the bottom and pile under the lid. */
  get isUpsideDown() {
    return Boolean(this.jar.isUpsideDown);
  }

  /** Which way pieces fall (1 down, -1 up). */
  get fall() {
    return this.isUpsideDown ? -1 : 1;
  }

  /** Where the danger line and the waiting slime sit, and which way the jar pulls. */
  layout() {
    const line = Math.round(DANGER_Y * this.rScale);
    const wait = Math.round(DROP_Y * this.rScale);
    this.dangerY = this.isUpsideDown ? this.h - line : line;
    this.dropY = this.isUpsideDown ? this.h - wait : wait;
    this.engine.gravity.x = 0;
    this.engine.gravity.y = this.jar.gravity * this.fall;
    this.setTilt(0);
    this.wind = { nextAt: this.simTime + WIND.every, dir: 1, power: 0, warning: 0 };
  }

  /** The ship jar leans (radians, clockwise); the game's page leans the jar on screen to match. */
  setTilt(angle) {
    if (angle === this.tilt) return;
    this.tilt = angle;
    this.cb.onTilt?.(angle);
  }

  /** How big a piece is in this jar. */
  radius(tier) {
    return tierInfo(tier).r * this.rScale;
  }

  /** What the other player in the arena needs to watch this jar: every piece, and the one waiting to drop. */
  snapshot() {
    return {
      a: Math.round(this.clampAim()),
      c: this.current.tier,
      f: this.current.frozen ? 1 : 0,
      b: this.bodies().map((b) => [b.id, b.plugin.tier, Math.round(b.position.x), Math.round(b.position.y), b.plugin.frozen ? 1 : 0]),
    };
  }

  /** The hat every bigger slime wears (null for none). */
  setHat(hat) {
    this.hat = hat;
  }

  /**
   * The weekly twist's piece rules (twist.js), or null: { specialChance, rainbowShare, bombShare, goldenChance,
   * goldenPassOn, biggestDrop, noDrips }. Set before start or restore.
   */
  setTwist(pieces) {
    this.twist = pieces ?? null;
  }

  /** The heat now (0 when the game doesn't heat up). */
  heat() {
    return this.heats ? heatAt(this.drops) : 0;
  }

  pickTier() {
    // Hotter: fewer of the smallest slimes, more of the biggest that drop.
    const h = this.heat();
    const weights = [DROP_WEIGHTS[0] - 3 * h, DROP_WEIGHTS[1] - 2 * h, DROP_WEIGHTS[2], DROP_WEIGHTS[3] + 2 * h, DROP_WEIGHTS[4] + 3 * h];
    // Tiny drops (a weekly twist): only the smallest slimes; Big drops: no Drips.
    // (From heat 3 Tiny drops lets Jellies drop too, so a game doesn't run twice as long as a normal one.)
    if (this.twist?.biggestDrop != null) weights.splice(this.twist.biggestDrop + 1 + (h >= 3 ? 1 : 0));
    if (this.twist?.noDrips) weights[0] = 0;
    const total = weights.reduce((a, b) => a + b, 0);
    let x = this.rng() * total;
    for (let i = 0; i < weights.length; i++) {
      x -= weights[i];
      if (x < 0) return i;
    }
    return 0;
  }

  /** The piece after the one now waiting: a slime, or now and then a rock or a special. */
  pickPiece() {
    // Rocks start showing up after a while, then every 7th drop.
    // A player's very first game stays plain for a while (`gentle`), so the basics come first.
    const late = this.gentle ? GENTLE_DELAY : 0;
    const h = this.heat();
    if (this.drops >= 18 + late && this.drops % Math.max(3, 7 - h) === 0) return { tier: ROCK_TIER };
    const isDue = !this.hadSpecial && this.drops >= FIRST_SPECIAL_BY_DROP + late;
    const twist = this.twist ?? {};
    // A twist's extra specials thin out as the heat rises (round 3 of the play-test: in Boom week a game went on for
    // 15 minutes; in Rainbow week every game made a King).
    const specialChance = twist.specialChance != null ? Math.max(SPECIAL_CHANCE * 0.6, twist.specialChance - 0.03 * h) : SPECIAL_CHANCE;
    if (this.drops >= SPECIALS_FROM_DROP + late && (this.rng() < specialChance || isDue)) {
      this.hadSpecial = true;
      const pick = this.rng();
      const rainbows = twist.rainbowShare ?? 0.4;
      if (pick < rainbows) return { tier: RAINBOW_TIER };
      if (pick < rainbows + (twist.bombShare ?? 0.3) - 0.05 * h) return { tier: BOMB_TIER };
      return { tier: this.pickTier(), frozen: true };
    }
    const tier = this.pickTier();
    return this.rng() < (twist.goldenChance ?? GOLDEN_CHANCE) ? { tier, golden: true } : { tier };
  }

  bodies() {
    return Composite.allBodies(this.world).filter((b) => b.plugin && b.plugin.kind);
  }

  reset(mode, seed = null) {
    // The random source counts its calls, so a saved game can pick up the same series of pieces (restore).
    const source = randomFrom(seed);
    this.rngCalls = 0;
    this.rng = () => {
      this.rngCalls++;
      return source();
    };
    for (const b of this.bodies()) Composite.remove(this.world, b);
    this.pending.length = 0;
    this.particles.length = 0;
    this.texts.length = 0;
    this.rings.length = 0;
    this.mode = mode;
    this.paint = null;
    this.puppet = null;
    this.score = 0;
    this.drops = 0;
    this.combo = 0;
    this.lastMerge = -1e9;
    this.danger = 0;
    this.reportedDanger = 0;
    this.runMax = 4;
    this.canDrop = true;
    this.pendingDrop = false;
    this.over = false;
    this.paused = false;
    this.nextDemo = 0;
    this.current = { tier: this.pickTier() };
    this.next = { tier: this.pickTier() };
    this.held = null;
    this.canHold = true;
    this.hadSpecial = false;
    this.helpers = { shake: 1, pop: 1 };
    this.charge = 0;
    // The second chance: taken this game (only one), and the jar waiting for the answer.
    this.rescued = false;
    this.asking = false;
    this.nextBubble = 2500;
    this.dots = this.jar.hasDots ? this.freshDots() : [];
    this.flakes = [];
    this.snow = { nextAt: 600, globeAt: SNOW.globeEvery, chain: 0, lastCatch: -1e9 };
    this.rows = [];
    this.lastRowDrop = -ROWS.every;
    this.rowFlash = null;
    if (this.jar.hasAliens) {
      if (this.aliens.length) Composite.remove(this.world, this.aliens);
      this.aliens = [];
      this.sendSquad();
    }
    if (this.jar.hasBricks) {
      if (this.bricks.length) Composite.remove(this.world, this.bricks);
      this.bricks = [];
      this.layBricks();
    }
    this.wind = { nextAt: this.simTime + WIND.every, dir: 1, power: 0, warning: 0 };
    // Counted for the goals (goals.js).
    this.run = { kings: 0, rocks: 0, maxCombo: 0, rainbows: 0 };
    if (mode === 'play') {
      this.cb.onScore?.(0);
      this.cb.onNext?.(this.next);
      this.cb.onDanger?.(0);
      this.cb.onHelpers?.(this.helperState());
    }
  }

  /**
   * Everything needed to continue this game later (a closed tab, a locked phone): the numbers, the pieces waiting
   * and every piece in the jar. Null when there is no game to keep.
   */
  serialize() {
    if (this.mode !== 'play' || this.over) return null;
    return {
      score: this.score,
      drops: this.drops,
      runMax: this.runMax,
      current: this.current,
      next: this.next,
      held: this.held,
      helpers: this.helpers,
      charge: this.charge,
      hadSpecial: this.hadSpecial,
      rescued: this.rescued,
      run: this.run,
      rngCalls: this.rngCalls,
      bodies: this.bodies()
        .filter((b) => !b.plugin.merging)
        .map((b) => [b.plugin.tier, Math.round(b.position.x), Math.round(b.position.y), b.plugin.frozen ? 1 : 0, b.plugin.golden ? 1 : 0]),
    };
  }

  /** Continue a game saved by serialize(). The seed must be the one the game was started with. */
  restore(saved, seed = null) {
    // A saved game heats up like any other.
    this.heats = true;
    this.reset('play', seed);
    for (let i = 0; i < saved.rngCalls; i++) this.rng();
    Object.assign(this, {
      score: saved.score,
      drops: saved.drops,
      runMax: saved.runMax,
      current: saved.current,
      next: saved.next,
      held: saved.held,
      helpers: { ...saved.helpers },
      charge: saved.charge,
      hadSpecial: saved.hadSpecial,
      rescued: Boolean(saved.rescued),
      run: { ...saved.run },
    });
    for (const [tier, x, y, frozen, golden] of saved.bodies) {
      const b = this.spawn(tier, x, y, null, Boolean(frozen));
      if (golden) b.plugin.golden = true;
      // Pieces already lying in the jar: no "just born" grace before they count against the line.
      b.plugin.born = -1e9;
      // A bomb that was waiting to go off starts its fuse again.
      if (b.plugin.kind === 'bomb') b.plugin.fuseAt = this.simTime + BOMB_FUSE_MS;
    }
    this.cb.onScore?.(this.score);
    this.cb.onNext?.(this.next);
    this.cb.onDanger?.(0);
    this.cb.onHelpers?.(this.helperState());
  }

  /** Start a game. With a seed (the daily jar) the same pieces drop for everyone. */
  /** @param heats false for a game that never heats up */
  start(seed = null, { heats = true } = {}) {
    this.heats = heats;
    this.reset('play', seed);
  }

  /**
   * Paint the Jar (paint.js): both players drop into this one jar, pink (0) and green (1). Each aims anywhere along the
   * top (`aim`), has two pieces waiting (`next`: the one in hand and the one after, which they may swap), a short wait
   * between drops and a Paint Splash meter. Plain slimes only, and the jar burps instead of overflowing. `me` is the
   * player on this phone (their aim line is drawn bright). With `record`, everything shown is also written down for the
   * other phone (paintState). The round's clock is the screen's.
   */
  startPaint({ me = 0, record = false } = {}) {
    this.start(null, { heats: false });
    this.puppet = null;
    this.paint = {
      me,
      record,
      next: [
        [this.pickTier(), this.pickTier()],
        [this.pickTier(), this.pickTier()],
      ],
      readyAt: [0, 0],
      fever: false,
      steals: [0, 0],
      meter: [0, 0],
      armed: [false, false],
      aim: [W * 0.3, W * 0.7],
      shownAim: [W * 0.3, W * 0.7],
      splashes: [],
      log: [],
      // Hand moves made (drops, swaps, splashes), for the other phone; drops asked for a moment early, made when ready.
      acts: [0, 0],
      queued: [[], []],
    };
  }

  /** Paint Fever: drops come faster and the Paint Splash meter fills twice as fast (the last seconds of a round). */
  setFever(on) {
    if (this.paint) this.paint.fever = on;
  }

  /** Where a player holds their piece along the top. */
  paintAim(owner, x) {
    const paint = this.paint;
    if (!paint) return;
    const r = this.radius(paint.next[owner][0]);
    paint.aim[owner] = Math.min(W - r - 2, Math.max(r + 2, x));
    if (owner === paint.me) paint.shownAim[owner] = paint.aim[owner];
    this.aimedAt = performance.now();
    this.wake();
  }

  /** A player swaps the piece in hand with the one after it. */
  paintSwap(owner) {
    const paint = this.paint;
    if (!paint || this.locked) return false;
    paint.next[owner].reverse();
    paint.acts[owner]++;
    this.paintAim(owner, paint.aim[owner]);
    this.sound('click');
    return true;
  }

  /** A player with a full meter makes their next drop a Paint Splash. */
  paintArm(owner) {
    const paint = this.paint;
    if (!paint || this.locked || paint.armed[owner] || paint.meter[owner] < PAINT.splashFull) return false;
    paint.armed[owner] = true;
    paint.meter[owner] = 0;
    paint.acts[owner]++;
    this.sound('discover');
    return true;
  }

  /** One player's drop where they aim (or at x); false while that player waits or the round is not on. */
  /** @param early how long before the wait is over a drop may be asked for (and kept); the other phone's drops come
   *  in bunches after a hold-up in the connection, so theirs may wait in a line of a few
   * @param fromLine the next drop of that line, now that it may drop */
  paintDrop(owner, x = null, { early = PAINT.earlyMs, fromLine = false } = {}) {
    this.wake();
    const paint = this.paint;
    if (!paint || this.puppet || this.locked || this.paused) return false;
    if (x != null) this.paintAim(owner, x);
    // A tap a moment before the wait is over (or drops from the other phone that came close together) is kept and
    // dropped as soon as it may be.
    const line = paint.queued[owner];
    if (!fromLine && (this.simTime < paint.readyAt[owner] || line.length)) {
      if (paint.readyAt[owner] - this.simTime > early || line.length >= 3) return false;
      line.push(paint.aim[owner]);
      return true;
    }
    paint.acts[owner]++;
    const [tier] = paint.next[owner];
    const b = this.spawn(tier, paint.aim[owner], this.dropY, { x: 0, y: this.fall });
    b.plugin.owner = owner;
    b.plugin.jv = -1.4;
    if (paint.armed[owner]) {
      paint.armed[owner] = false;
      b.plugin.splash = true;
    }
    this.drops++;
    paint.readyAt[owner] = this.simTime + (paint.fever ? PAINT.feverGapMs : PAINT.dropGapMs);
    paint.next[owner] = [paint.next[owner][1], this.pickTier()];
    this.paintAim(owner, paint.aim[owner]);
    this.sound('drop');
    return true;
  }

  /** A Paint Splash lands: every slime round it takes its color. */
  paintSplash({ x, y, owner }) {
    const color = PAINT_COLORS[owner];
    let taken = 0;
    for (const b of this.bodies()) {
      if (b.plugin.owner == null || Math.hypot(b.position.x - x, b.position.y - y) - b.plugin.r > PAINT.splashR) continue;
      if (b.plugin.owner !== owner) taken++;
      b.plugin.owner = owner;
      b.plugin.j = -0.2;
    }
    this.paint.steals[owner] += taken;
    this.ring(x, y, PAINT.splashR, color);
    this.ring(x, y, PAINT.splashR * 0.6, '#FFFFFF');
    this.burst(x, y, color, 40, PAINT.splashR * 0.5);
    this.text(x, y - 30, taken ? `Splash! ×${taken}` : 'Splash!', color, 2);
    this.sound('rainbow');
    this.cb.onSteal?.(owner);
  }

  /** Each slime's owner, place and size, for the score (paintShare) and the computer's eyes. */
  paintPieces() {
    return this.bodies().map((b) => ({ owner: b.plugin.owner, r: b.plugin.r, tier: b.plugin.tier, x: b.position.x, y: b.position.y }));
  }

  /** The paint jar overflowed: everything over the line pops out with a splash, and play goes on. */
  burp() {
    const popped = this.bodies().filter((b) => (b.position.y - b.plugin.r * this.fall - this.dangerY) * this.fall < 30 * this.rScale);
    for (const b of popped) {
      Composite.remove(this.world, b);
      const color = PAINT_COLORS[b.plugin.owner] ?? tierInfo(b.plugin.tier).color;
      this.burst(b.position.x, b.position.y, color, 14, b.plugin.r);
      this.ring(b.position.x, b.position.y, b.plugin.r, '#FFFFFF');
    }
    this.text(W / 2, this.dangerY + 60 * this.fall, 'Burp!', '#ffd45e', 1);
    this.danger = 0;
    this.reportedDanger = 0;
    this.cb.onDanger?.(0);
    this.sound('line');
    this.cb.onBurp?.(popped.length);
  }

  /** A sound, written down for the other phone too in a recorded paint match. */
  sound(name, ...args) {
    sfx[name]?.(...args);
    if (this.paint?.record) this.paint.log.push(['s', name, ...args]);
  }

  /**
   * The paint jar as the other phone needs it, a few times a second: every slime [id, tier, x, y, owner, splash], the
   * pieces waiting, the waits left, meters, aims, how many hand moves (drops, swaps, splashes) each player has made,
   * Fever, the danger, and what was shown or heard since the last time.
   */
  paintState() {
    const paint = this.paint;
    if (!paint) return null;
    const fx = paint.log;
    paint.log = [];
    return {
      b: this.bodies().map((b) => [b.id, b.plugin.tier, Math.round(b.position.x), Math.round(b.position.y), b.plugin.owner, b.plugin.splash ? 1 : 0]),
      n: paint.next,
      w: paint.readyAt.map((t) => Math.max(0, Math.round(t - this.simTime))),
      m: paint.meter,
      a: paint.armed.map(Number),
      x: paint.aim.map(Math.round),
      q: paint.acts,
      f: paint.fever ? 1 : 0,
      d: Math.round(this.danger),
      fx,
    };
  }

  /**
   * The second phone of an online paint match plays no physics of its own: it shows the host's jar (`paintState`) a
   * moment behind (`clock.delay`: the time between states plus how late they come lately), gliding each slime between
   * the two states around that moment, and plays what was shown and heard there when it's reached. Its own drop shows
   * at once (`puppetDrop`).
   */
  startPuppet(me) {
    this.startPaint({ me });
    this.puppet = new Map();
    this.shots = [];
    this.ghosts = [];
    this.clock = null;
    this.paint.sent = 0;
    this.lastShotAt = 0;
  }

  /** A state from the host, sent at `at` on the host's clock (performance.now there). */
  applyPaintState(state, at) {
    const paint = this.paint;
    if (!paint || !this.puppet || !state) return;
    const now = performance.now();
    // The host's clock against this one: the shortest gap lately is the fastest a message comes; how much later than
    // that most come is the jitter to wait for.
    const c = (this.clock ??= { gaps: [], offset: 0, late: 0, delay: null, rt: -Infinity });
    c.gaps.push(now - at);
    if (c.gaps.length > 50) c.gaps.shift();
    c.offset = Math.min(...c.gaps);
    const lates = c.gaps.map((g) => g - c.offset).sort((p, q) => p - q);
    c.late = lates[Math.floor(lates.length * 0.8)];
    this.lastShotAt = now;
    if (this.shots.length && at <= this.shots.at(-1).at) return;
    this.shots.push({ at, b: state.b, fx: state.fx });

    // The hands: the other player's at once; mine only from a state that has heard all my moves (an older one would
    // put a dropped piece back in my hand for a moment). One that never catches up is taken as it is after a while.
    const me = paint.me;
    const other = 1 - me;
    const isCaughtUp = state.q[me] >= paint.sent || now - paint.sentAt > 1500;
    if (isCaughtUp) paint.sent = state.q[me];
    for (const owner of [other, ...(isCaughtUp ? [me] : [])]) {
      paint.next[owner] = state.n[owner];
      // My own wait is counted here from my tap (the host's count starts when my drop reaches it, and its word of it
      // takes as long again to come back: the wait would grow by the lag both ways). The host lets a drop in a moment
      // early (PAINT.earlyMs), so the two can't drift apart.
      if (owner !== me || now - (paint.sentAt ?? -Infinity) > 3000) paint.readyAt[owner] = this.simTime + state.w[owner];
      paint.meter[owner] = state.m[owner];
      paint.armed[owner] = Boolean(state.a[owner]);
    }
    paint.aim[other] = state.x[other];
    paint.fever = Boolean(state.f);
    this.danger = state.d;
    this.wake();
  }

  /** My own drop on the second phone: it falls at once (and lands on the pile) while the host hears of it. */
  puppetDrop(x) {
    const paint = this.paint;
    if (!paint || !this.puppet || this.locked) return false;
    const me = paint.me;
    if (paint.readyAt[me] - this.simTime > PAINT.earlyMs) return false;
    this.paintAim(me, x);
    const [tier, after] = paint.next[me];
    const b = this.spawn(tier, paint.aim[me], this.dropY);
    Body.setStatic(b, true);
    b.plugin.owner = me;
    b.plugin.jv = -1.4;
    b.plugin.ghost = { at: performance.now(), x: paint.aim[me], splash: paint.armed[me] };
    this.ghosts.push(b);
    paint.readyAt[me] = Math.max(this.simTime, paint.readyAt[me]) + (paint.fever ? PAINT.feverGapMs : PAINT.dropGapMs);
    paint.next[me] = [after, after];
    paint.armed[me] = false;
    this.paintMove();
    sfx.drop();
    return true;
  }

  /** A swap or a Paint Splash on the second phone, shown at once. */
  puppetHand(kind) {
    const paint = this.paint;
    if (!paint || !this.puppet || this.locked) return false;
    const me = paint.me;
    if (kind === 'swap') {
      paint.next[me] = [...paint.next[me]].reverse();
      sfx.click();
    } else {
      if (paint.armed[me] || paint.meter[me] < PAINT.splashFull) return false;
      paint.armed[me] = true;
      paint.meter[me] = 0;
      sfx.discover();
    }
    this.paintMove();
    return true;
  }

  /** One more move of my hand sent to the host. */
  paintMove() {
    this.paint.sent++;
    this.paint.sentAt = performance.now();
  }

  /**
   * Each frame on the second phone: the moment shown on the host's clock moves on (never back), the slimes stand
   * where the states around it put them, what happened by then is shown, and my own drops fall.
   */
  followPuppet(dt) {
    this.simTime += dt;
    const now = performance.now();
    const s = dt / 1000;
    const c = this.clock;
    const shots = this.shots;
    if (c && shots.length) {
      const target = Math.min(600, PAINT.stateMs + c.late + 30);
      c.delay = c.delay == null ? target : c.delay + (target - c.delay) * Math.min(1, s * 2);
      // Behind after a hold-up in the connection: play on at double speed until caught up (a long way behind, after
      // a sleep say, jump to the newest state).
      const want = now - c.offset - c.delay;
      if (want - c.rt > 2000) {
        if (shots.length > 1) shots.splice(0, shots.length - 1);
        c.rt = want;
      } else c.rt += dt * (c.rt > want ? 0.9 : want - c.rt > 100 ? 2 : 1);
      const rt = c.rt;
      while (shots.length > 1 && shots[1].at <= rt) this.showShot(shots.shift());
      const [a, b] = shots;
      if (b) this.placePuppets(a, b, (rt - a.at) / (b.at - a.at));
      else if (rt >= a.at) this.placePuppets(a, a, 0);
    }
    for (const b of this.puppet.values()) {
      const p = b.plugin;
      p.jv += (-340 * p.j - 11 * p.jv) * s;
      p.j = Math.max(-0.25, Math.min(0.25, p.j + p.jv * s));
    }
    this.moveGhosts(now);
  }

  /** What happened in a state, once the moment shown reaches it. */
  showShot(shot) {
    for (const [kind, ...rest] of shot.fx) {
      if (kind === 'r') this.ring(...rest);
      else if (kind === 'p') this.burst(...rest);
      else if (kind === 't') this.text(...rest);
      else if (kind === 's') sfx[rest[0]]?.(...rest.slice(1));
    }
    shot.fx = [];
  }

  /** The slimes of state a, each a part `u` of the way to where state b has it. */
  placePuppets(a, b, u) {
    const k = Math.max(0, Math.min(1, u));
    const next = new Map(b.b.map((e) => [e[0], e]));
    const seen = new Set();
    for (const [id, tier, x, y, owner, splash] of a.b) {
      seen.add(id);
      const to = next.get(id);
      let body = this.puppet.get(id);
      if (body && body.plugin.tier !== tier) {
        Composite.remove(this.world, body);
        body = null;
      }
      if (!body) {
        body = this.spawn(tier, x, y);
        Body.setStatic(body, true);
        body.plugin.j = -0.2;
        this.puppet.set(id, body);
        this.catchGhost(body, owner);
      }
      body.plugin.owner = owner;
      body.plugin.splash = Boolean(splash);
      const px = to ? x + (to[2] - x) * k : x;
      const py = to ? y + (to[3] - y) * k : y;
      Body.setPosition(body, { x: px, y: py });
      // My own drop stays hidden behind its early copy until it has caught up with it.
      const ghost = body.plugin.chasing;
      if (ghost && (py >= ghost.position.y - 4 || performance.now() - body.plugin.chaseAt > 700)) {
        this.dropGhost(ghost);
        body.plugin.chasing = null;
      }
      body.plugin.hidden = Boolean(body.plugin.chasing);
    }
    for (const [id, body] of this.puppet) {
      if (seen.has(id)) continue;
      if (body.plugin.chasing) this.dropGhost(body.plugin.chasing);
      Composite.remove(this.world, body);
      this.puppet.delete(id);
    }
  }

  /** A new slime of mine on the host may be my early drop: it takes over from that copy. */
  catchGhost(body, owner) {
    if (owner !== this.paint.me) return;
    const ghost = this.ghosts.find((g) => !g.plugin.caught && g.plugin.tier === body.plugin.tier && Math.abs(g.plugin.ghost.x - body.position.x) < 30 && body.position.y < g.position.y + 4);
    if (!ghost) return;
    ghost.plugin.caught = true;
    body.plugin.chasing = ghost;
    body.plugin.chaseAt = performance.now();
    body.plugin.hidden = true;
  }

  dropGhost(ghost) {
    Composite.remove(this.world, ghost);
    this.ghosts = this.ghosts.filter((g) => g !== ghost);
  }

  /** My early drops fall the way a slime falls in this jar (FALL_MS) and rest on top of the pile under them. */
  moveGhosts(now) {
    for (const ghost of [...this.ghosts]) {
      const g = ghost.plugin.ghost;
      const age = now - g.at;
      // One the host never made (or that never showed) goes after a while.
      if (age > 1600) {
        this.dropGhost(ghost);
        continue;
      }
      const pr = ghost.plugin.r;
      const pieces = [...this.puppet.values()].filter((b) => !b.plugin.hidden).map((b) => ({ x: b.position.x, y: b.position.y, r: b.plugin.r, tier: b.plugin.tier }));
      const hit = landsOn(pieces, g.x, pr);
      const rest = hit ? hit.y - Math.sqrt(Math.max(0, (hit.r + pr) ** 2 - (hit.x - g.x) ** 2)) : this.h - pr;
      const y = Math.min(this.dropY + fallBy(age), rest);
      if (y === rest && !g.landed) {
        g.landed = true;
        ghost.plugin.jv = 1.2;
      }
      Body.setPosition(ghost, { x: g.x, y });
      const p = ghost.plugin;
      p.jv += (-340 * p.j - 11 * p.jv) * 0.016;
      p.j = Math.max(-0.25, Math.min(0.25, p.j + p.jv * 0.016));
    }
  }

  /** The maze jar's dots: a grid with a big one in each corner. */
  freshDots() {
    const dots = [];
    const stepX = W / DOTS.cols;
    const stepY = (this.h - 40 - DOTS.top) / (DOTS.rows - 1);
    for (let row = 0; row < DOTS.rows; row++) {
      for (let col = 0; col < DOTS.cols; col++) {
        const isBig = (row === 0 || row === DOTS.rows - 1) && (col === 0 || col === DOTS.cols - 1);
        dots.push({ x: stepX / 2 + col * stepX, y: DOTS.top + row * stepY, isBig, backAt: 0 });
      }
    }
    return dots;
  }

  /** A slime that touches a dot eats it. A dot comes back after a while, once nothing lies on it. */
  eatDots(list) {
    for (const dot of this.dots) {
      const touching = list.some((b) => Math.hypot(b.position.x - dot.x, b.position.y - dot.y) < b.plugin.r + DOTS.r);
      if (dot.backAt) {
        if (touching) dot.backAt = Math.max(dot.backAt, this.simTime + 1500);
        else if (this.simTime >= dot.backAt) dot.backAt = 0;
        continue;
      }
      if (!touching) continue;
      dot.backAt = this.simTime + DOTS.backAfter;
      if (this.mode !== 'play') continue;
      const points = dot.isBig ? DOTS.bigPoints : DOTS.points;
      this.addScore(points);
      if (dot.isBig) {
        this.text(dot.x, dot.y, `+${points}`, '#ffd93d', 1);
        this.ring(dot.x, dot.y, 16, '#ffd93d');
      }
      sfx.dot(dot.isBig);
    }
  }

  /** The snow jar: flakes drift down with a sway; slimes catch them; a snow-globe shake now and then. */
  snowfall(list, dt) {
    const snow = this.snow;
    const add = (y = -SNOW.r) => this.flakes.push({ x: 24 + Math.random() * (W - 48), y, phase: Math.random() * 6.28, spin: Math.random() * 6.28, fall: SNOW.fall * (0.8 + Math.random() * 0.5) });
    if (this.simTime >= snow.nextAt && this.flakes.length < SNOW.most) {
      add();
      snow.nextAt = this.simTime + SNOW.every * (0.7 + Math.random() * 0.6);
    }
    // A snow-globe shake: everything jiggles a little and a flurry swirls in.
    if (this.mode === 'play' && !this.over && this.simTime >= snow.globeAt) {
      snow.globeAt = this.simTime + SNOW.globeEvery;
      for (const b of this.bodies()) {
        Body.setVelocity(b, { x: b.velocity.x + (Math.random() - 0.5) * 6, y: b.velocity.y - (1.5 + Math.random() * 2) * this.fall });
        b.plugin.jv += 1.5;
      }
      for (let i = 0; i < SNOW.flurry; i++) add(-SNOW.r - Math.random() * 120);
      this.text(W / 2, this.dangerY + 60, 'Snow globe!', '#9ed8f5', 1);
      sfx.shake();
    }
    for (const flake of this.flakes) {
      flake.y += flake.fall * dt * this.fall;
      flake.x += Math.sin(this.simTime * 0.0016 + flake.phase) * 0.025 * dt;
      flake.spin += dt * 0.0012;
    }
    // Caught by a slime it touches (the slime waiting at the top doesn't count).
    this.flakes = this.flakes.filter((flake) => {
      const catcher = list.find((b) => Math.hypot(b.position.x - flake.x, b.position.y - flake.y) < b.plugin.r + SNOW.r);
      if (catcher) {
        if (this.mode === 'play' && !this.over) {
          snow.chain = this.simTime - snow.lastCatch < SNOW.chainMs ? snow.chain + 1 : 0;
          snow.lastCatch = this.simTime;
          const points = SNOW.points + SNOW.chainStep * Math.min(snow.chain, 6);
          this.addScore(points);
          this.text(flake.x, flake.y, `❄ +${points}`, '#5fb8ff', snow.chain > 1 ? 1 : 0.8);
          this.ring(flake.x, flake.y, 14, '#bfe9ff');
          sfx.dot(snow.chain > 1);
        }
        return false;
      }
      return flake.y < this.h + SNOW.r && flake.y > -400;
    });
  }

  helperState() {
    return { ...this.helpers, charge: this.charge, held: this.held, canHold: this.canHold };
  }

  /** Points fill the helper meter; a full meter gives one more of whichever helper is lower. */
  addScore(points) {
    this.score += points;
    this.cb.onScore?.(this.score);
    this.charge += points / (HELPER_COST * (1 + 0.35 * this.heat()));
    while (this.charge >= 1) {
      this.charge -= 1;
      const kind = this.helpers.shake <= this.helpers.pop ? 'shake' : 'pop';
      if (this.helpers[kind] < HELPER_CAP) {
        this.helpers[kind]++;
        sfx.helper();
      }
    }
    this.cb.onHelpers?.(this.helperState());
  }

  /** Helper: everything in the jar jumps, so slimes that almost touch can meet. */
  shake() {
    this.wake();
    if (this.mode !== 'play' || this.over || this.paused || this.helpers.shake < 1) return false;
    this.helpers.shake--;
    for (const b of this.bodies()) {
      Body.setVelocity(b, { x: b.velocity.x + (Math.random() - 0.5) * 14, y: b.velocity.y - (5 + Math.random() * 5) * this.fall });
      b.plugin.jv += 2;
    }
    sfx.shake();
    this.cb.onHelpers?.(this.helperState());
    return true;
  }

  /** Helper: pop the piece at a point of the jar (no points for it). */
  popAt(x, y) {
    this.wake();
    if (this.mode !== 'play' || this.over || this.paused || this.helpers.pop < 1) return false;
    const hit = this.bodies()
      .map((b) => ({ b, d: Math.hypot(b.position.x - x, b.position.y - y) - b.plugin.r }))
      .filter(({ d }) => d < 10)
      .sort((p, q) => p.d - q.d)[0];
    if (!hit) return false;
    this.helpers.pop--;
    const { b } = hit;
    Composite.remove(this.world, b);
    this.burst(b.position.x, b.position.y, b.plugin.frozen ? ICE : tierInfo(b.plugin.tier).color, 18, b.plugin.r);
    this.ring(b.position.x, b.position.y, b.plugin.r, '#FF7AA8');
    sfx.pop();
    this.cb.onHelpers?.(this.helperState());
    return true;
  }

  /** Helper: put the waiting piece aside, or swap it with the one put aside. Once per drop, free. */
  hold() {
    this.wake();
    if (this.mode !== 'play' || this.over || this.paused || !this.canHold) return false;
    if (this.held) {
      [this.held, this.current] = [this.current, this.held];
    } else {
      this.held = this.current;
      this.current = this.next;
      this.next = this.pickPiece();
      this.cb.onNext?.(this.next);
    }
    this.canHold = false;
    sfx.click();
    this.cb.onHelpers?.(this.helperState());
    return true;
  }

  setPaused(p) {
    this.paused = p;
    this.last = 0;
    this.wake();
  }

  /** Back to drawing every frame at once (after a pause, or anything that must show now). */
  wake() {
    if (!this.napTimer) return;
    clearTimeout(this.napTimer);
    this.napTimer = 0;
    this.renderedAt = 0;
    this.raf = requestAnimationFrame(this.loop);
  }

  setAim(x) {
    this.wake();
    this.aimX = x;
    this.aimedAt = performance.now();
  }

  nudgeAim(dx) {
    this.wake();
    this.aimX = this.clampAim() + dx;
  }

  get heldR() {
    return this.radius(this.current.tier);
  }

  clampAim() {
    const r = this.heldR;
    return Math.min(W - this.inset - r - 2, Math.max(this.inset + r + 2, this.aimX));
  }

  spawn(tier, x, y, vel, frozen = false) {
    const r = this.radius(tier);
    const b = Bodies.circle(x, y, r, {
      restitution: this.jar.bounce,
      friction: this.jar.friction,
      frictionStatic: 0.5,
      frictionAir: this.jar.air,
      density: tier === ROCK_TIER ? 0.004 : 0.0012,
      slop: 0.03,
      ...(this.jar.hasPegs && r > PEG_MAX_R * this.rScale ? { collisionFilter: { category: 0x0001, mask: 0xffff & ~PEG_CATEGORY } } : {}),
    });
    b.plugin = {
      kind: KIND_OF[tier] ?? 'slime',
      tier,
      frozen,
      r,
      born: this.simTime,
      j: 0,
      jv: 0,
      seed: Math.random() * 10,
      blinkAt: performance.now() + 800 + Math.random() * 4000,
      merging: false,
    };
    if (vel) Body.setVelocity(b, vel);
    Composite.add(this.world, b);
    return b;
  }

  drop() {
    this.wake();
    if (this.mode !== 'play' || this.over || this.paused || this.locked || this.paint) return false;
    // A tap during the short wait between drops is kept and dropped the moment it's allowed, so no tap is lost
    // (a fast-tapping child saw "it didn't drop" about one tap in thirteen).
    if (!this.canDrop) {
      this.pendingDrop = true;
      return false;
    }
    this.pendingDrop = false;
    const b = this.spawn(this.current.tier, this.clampAim(), this.dropY, { x: 0, y: this.fall }, Boolean(this.current.frozen));
    if (this.current.golden) {
      b.plugin.golden = true;
      this.run.goldens = [...new Set([...(this.run.goldens ?? []), this.current.tier])];
    }
    b.plugin.jv = -1.4; // stretch as it falls
    this.drops++;
    this.canDrop = false;
    this.dropReadyAt = this.simTime + 480;
    this.current = this.next;
    this.next = this.pickPiece();
    this.canHold = true;
    this.cb.onNext?.(this.next);
    this.cb.onHelpers?.(this.helperState());
    this.cb.onDrop?.(this.drops);
    // The heat rises at set drops: say so once each time (not when a saved game picks up again).
    if (this.heats && heatAt(this.drops) > heatAt(this.drops - 1)) this.cb.onHeat?.(heatAt(this.drops));
    if (this.jar.hasBricks && this.drops % BRICKS.backEvery === 0) this.layBricks();
    sfx.drop();
    return true;
  }

  onCollide(e, isStart) {
    for (const p of e.pairs) {
      const a = p.bodyA;
      const b = p.bodyB;
      const pa = a.plugin;
      const pb = b.plugin;
      if (isStart) {
        // A Paint Splash paints the moment it touches anything.
        for (const [body, plugin] of [[a, pa], [b, pb]]) {
          if (!plugin?.splash || !this.paint || this.puppet) continue;
          plugin.splash = false;
          this.paint.splashes.push({ x: body.position.x, y: body.position.y, owner: plugin.owner });
        }
        const rv = Math.hypot(a.velocity.x - b.velocity.x, a.velocity.y - b.velocity.y);
        const kick = Math.min(rv, 14) * 0.1;
        if (pa?.kind) pa.jv += kick;
        if (pb?.kind) pb.jv += kick;
        // A piece that lands on a brick knocks it.
        if (rv > 1.4) for (const [brick, other] of [[a, pb], [b, pa]]) if (brick.plugin?.brick && other?.kind) this.hitBrick(brick);
        // A piece pings off a peg.
        for (const [peg, other] of [[a, pb], [b, pa]]) {
          if (peg.plugin?.peg && other?.kind && rv > 2) {
            this.ring(peg.position.x, peg.position.y, PEG_R * 1.6, '#ff7aa8');
            if (this.mode === 'play') sfx.peg();
          }
        }
        for (const [alien, other] of [[a, pb], [b, pa]]) if (alien.plugin?.alien && other?.kind) this.hitAlien(alien, rv > 2);
        // A piece that lands on the paddle is batted the way the paddle is going.
        for (const [bat, piece] of [[a, b], [b, a]]) {
          if (bat === this.paddle && piece.plugin?.kind) {
            Body.setVelocity(piece, { x: piece.velocity.x + this.paddleDir * 2.2, y: piece.velocity.y });
            if (this.mode === 'play' && rv > 1.5) sfx.bat();
          }
        }
        // A bomb's fuse starts the moment it touches anything.
        for (const bomb of [pa, pb]) if (bomb?.kind === 'bomb' && !bomb.fuseAt) bomb.fuseAt = this.simTime + BOMB_FUSE_MS;
      }
      if (this.over || !pa?.kind || !pb?.kind || pa.merging || pb.merging || pa.frozen || pb.frozen) continue;
      if (pa.kind === 'slime' && pb.kind === 'slime' && pa.tier === pb.tier) {
        pa.merging = pb.merging = true;
        this.pending.push([a, b]);
      } else if ((pa.kind === 'rainbow' && pb.kind === 'slime') || (pb.kind === 'rainbow' && pa.kind === 'slime')) {
        // A rainbow becomes the slime it touches, and the two merge where that slime is.
        pa.merging = pb.merging = true;
        this.pending.push(pa.kind === 'slime' ? [a, b] : [b, a]);
      }
    }
  }

  processMerges() {
    if (this.paint?.splashes.length) for (const splash of this.paint.splashes.splice(0)) this.paintSplash(splash);
    if (!this.pending.length) return;
    const list = this.pending;
    this.pending = [];
    const play = this.mode === 'play';
    for (const [a, b] of list) {
      const t = a.plugin.tier;
      const withRainbow = b.plugin.kind === 'rainbow';
      const x = withRainbow ? a.position.x : (a.position.x + b.position.x) / 2;
      const y = withRainbow ? a.position.y : (a.position.y + b.position.y) / 2;
      if (withRainbow) {
        this.burst(b.position.x, b.position.y, '#FFD45E', 8, b.plugin.r);
        this.burst(b.position.x, b.position.y, '#7CC8FF', 8, b.plugin.r);
        if (play) {
          this.run.rainbows++;
          sfx.rainbow();
        }
      }
      const vx = (a.velocity.x + b.velocity.x) / 2;
      const vy = (a.velocity.y + b.velocity.y) / 2;
      Composite.remove(this.world, a);
      Composite.remove(this.world, b);
      const color = TIERS[t].color;
      // A golden merge is worth double; the gold passes on to the new slime only now and then (GOLDEN_PASS_ON), so the
      // bigger golden slimes stay rare (play-test: one golden drop collected seven of the ten in one game). Not the
      // game's own random: merges differ from player to player, and the daily jar's pieces must stay the same.
      const golden = Boolean(a.plugin.golden || b.plugin.golden);
      const keepsGold = golden && Math.random() < (this.twist?.goldenPassOn ?? GOLDEN_PASS_ON);
      let gained;
      if (t === TIERS.length - 1) {
        // Two kings: a royal explosion and they vanish.
        this.burst(x, y, color, 40, this.radius(t));
        this.burst(x, y, '#FFE27A', 30, this.radius(t));
        this.ring(x, y, this.radius(t) * 1.4, '#FFE27A');
        gained = 250;
        this.crackRocks(x, y, this.radius(t) * 1.5);
        this.thawNear(x, y, this.radius(t) * 1.5);
        if (play) this.sound('king');
      } else {
        const nt = t + 1;
        // The new slime hops a little, away from the pile.
        const nb = this.spawn(nt, x, y, { x: vx * 0.5, y: (Math.min(vy * this.fall, 0) - 1.5) * this.fall });
        nb.plugin.j = -0.2;
        // Paint the Jar: the merged slime is the newer one's color; one taken from the other player sparkles.
        if (this.paint && a.plugin.owner != null && b.plugin.owner != null) {
          const owner = stealOwner(a.plugin, b.plugin);
          const isSteal = a.plugin.owner !== b.plugin.owner;
          nb.plugin.owner = owner;
          this.paint.meter[owner] = Math.min(PAINT.splashFull, this.paint.meter[owner] + splashGain(nt, isSteal, this.paint.fever));
          if (isSteal) {
            this.paint.steals[owner]++;
            this.ring(x, y, this.radius(nt) * 1.5, PAINT_COLORS[owner]);
            this.burst(x, y, PAINT_COLORS[owner], 18, this.radius(nt));
            this.text(x, y - this.radius(nt) * this.fall, 'Stolen!', PAINT_COLORS[owner], 1);
            this.sound('rainbow');
            this.cb.onSteal?.(owner);
          }
        }
        if (keepsGold) {
          nb.plugin.golden = true;
          this.burst(x, y, '#FFD045', 16, this.radius(nt));
          if (play) {
            this.run.goldens = [...new Set([...(this.run.goldens ?? []), nt])];
            this.cb.onGolden?.(nt);
          }
        }
        this.burst(x, y, color, 10 + t * 2, this.radius(t));
        this.ring(x, y, this.radius(nt), TIERS[nt].color);
        gained = POINTS[nt];
        this.crackRocks(x, y, this.radius(nt));
        this.thawNear(x, y, this.radius(nt));
        if (play && nt === TIERS.length - 1) this.run.kings++;
        if (play && nt > this.runMax) {
          this.runMax = nt;
          this.cb.onDiscover?.(nt);
        }
      }
      if (play) {
        this.combo = this.simTime - this.lastMerge < COMBO_MS ? this.combo + 1 : 1;
        this.lastMerge = this.simTime;
        this.run.maxCombo = Math.max(this.run.maxCombo, this.combo);
        const pts = Math.round(gained * (golden ? 2 : 1) * (1 + (this.combo - 1) * 0.5));
        // Paint the Jar counts color, not points, so no numbers fly up there.
        if (!this.paint) this.text(x, y, `+${pts}`, color, this.combo);
        this.addScore(pts);
        this.cb.onMerge?.(Math.min(t + 1, TIERS.length - 1), this.combo);
        this.sound('merge', t + 1, this.combo);
      }
    }
  }

  crackRocks(x, y, R) {
    // A merge right beside a brick knocks it too.
    for (const brick of [...this.bricks]) {
      if (Math.abs(brick.position.x - x) < brick.plugin.w / 2 + R + 10 && Math.abs(brick.position.y - y) < BRICKS.h / 2 + R + 10) this.hitBrick(brick);
    }
    for (const b of this.bodies()) {
      if (b.plugin.kind !== 'rock') continue;
      if (Math.hypot(b.position.x - x, b.position.y - y) < R + b.plugin.r + 16) {
        Composite.remove(this.world, b);
        this.burst(b.position.x, b.position.y, ROCK.color, 16, b.plugin.r);
        if (this.mode === 'play') {
          this.run.rocks++;
          this.text(b.position.x, b.position.y - 10, '+10', ROCK.color, 1);
          this.addScore(10);
          sfx.rock();
        }
      }
    }
  }

  /** A merge right beside a frozen slime breaks its ice, so it can merge again. */
  thawNear(x, y, R) {
    for (const b of this.bodies()) {
      if (!b.plugin.frozen) continue;
      if (Math.hypot(b.position.x - x, b.position.y - y) < R + b.plugin.r + 16) {
        b.plugin.frozen = false;
        b.plugin.jv += 2;
        this.burst(b.position.x, b.position.y, ICE, 14, b.plugin.r);
        if (this.mode === 'play') sfx.thaw();
      }
    }
  }

  /** A bomb goes off: it pops every piece close to it and pushes the rest away. */
  explode(bomb) {
    const { x, y } = bomb.position;
    Composite.remove(this.world, bomb);
    this.burst(x, y, '#FFB45E', 34, 30);
    this.burst(x, y, '#4A4160', 16, 20);
    const reach = BOMB_REACH * this.rScale;
    this.ring(x, y, reach, '#FFB45E');
    for (const brick of [...this.bricks]) {
      if (Math.hypot(brick.position.x - x, brick.position.y - y) < reach + brick.plugin.w / 2) {
        this.hitBrick(brick);
        this.hitBrick(brick);
      }
    }
    let popped = 0;
    for (const b of this.bodies()) {
      const d = Math.hypot(b.position.x - x, b.position.y - y);
      if (d - b.plugin.r < reach) {
        Composite.remove(this.world, b);
        this.burst(b.position.x, b.position.y, b.plugin.frozen ? ICE : tierInfo(b.plugin.tier).color, 10, b.plugin.r);
        if (b.plugin.kind === 'rock') this.run.rocks++;
        popped++;
      } else if (d < reach * 3) {
        const push = (1 - d / (reach * 3)) * 9;
        Body.setVelocity(b, { x: b.velocity.x + ((b.position.x - x) / d) * push, y: b.velocity.y + ((b.position.y - y) / d) * push });
      }
    }
    if (this.mode === 'play') {
      sfx.boom();
      this.cb.onBoom?.();
      if (popped) {
        this.text(x, y, `+${popped * 5}`, '#FFB45E', 1);
        this.addScore(popped * 5);
      }
    }
  }

  burst(x, y, color, n, r) {
    if (this.paint?.record) this.paint.log.push(['p', Math.round(x), Math.round(y), color, n, Math.round(r)]);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 1.5 + Math.random() * 4.5;
      this.particles.push({
        x: x + Math.cos(a) * r * 0.5,
        y: y + Math.sin(a) * r * 0.5,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 1.5,
        r: 2 + Math.random() * Math.max(2, r * 0.12),
        life: 1,
        color,
      });
    }
  }

  ring(x, y, r, color) {
    if (this.paint?.record) this.paint.log.push(['r', Math.round(x), Math.round(y), Math.round(r), color]);
    this.rings.push({ x, y, r, color, life: 1 });
  }

  text(x, y, s, color, combo) {
    if (this.paint?.record) this.paint.log.push(['t', Math.round(x), Math.round(y), s, color, combo]);
    this.texts.push({ x: Math.min(W - 50, Math.max(50, x)), y: Math.max(40, y), s, color, combo, life: 1 });
  }

  /** The jar is about to overflow and a second chance can be bought: everything holds still until the answer. */
  askRescue() {
    this.asking = true;
    this.canDrop = false;
    this.setPaused(true);
    sfx.warn(1);
    this.cb.onRescueAsk?.();
  }

  /**
   * The second chance (owner: "remove some lines"): the top of the pile pops, every piece whose top is in the upper
   * part of the jar (the same share of the jar in every jar, so it is worth the same everywhere), at least four.
   * The score stays; the popped pieces give no points.
   */
  clearTop() {
    this.wake();
    if (!this.asking) return;
    this.asking = false;
    this.rescued = true;
    const reach = (this.h - Math.round(DANGER_Y * this.rScale)) * RESCUE_SHARE;
    // How far below the danger line each piece's top is (the line is at the bottom in an upside-down jar).
    const pieces = this.bodies()
      .filter((b) => b.plugin.kind !== 'alien' && b.plugin.kind !== 'brick')
      .map((b) => ({ b, d: (b.position.y - b.plugin.r * this.fall - this.dangerY) * this.fall }))
      .sort((p, q) => p.d - q.d);
    const popped = pieces.filter(({ d }, i) => d < reach || i < RESCUE_MIN);
    for (const { b } of popped) {
      Composite.remove(this.world, b);
      this.burst(b.position.x, b.position.y, b.plugin.frozen ? ICE : tierInfo(b.plugin.tier).color, 14, b.plugin.r);
      this.ring(b.position.x, b.position.y, b.plugin.r, '#FFFFFF');
    }
    this.text(W / 2, this.dangerY + 80 * this.fall, 'Second chance!', '#7ee8c7', 1);
    this.danger = 0;
    this.reportedDanger = 0;
    this.cb.onDanger?.(0);
    this.canDrop = true;
    this.dropReadyAt = this.simTime;
    sfx.line();
    this.cb.onBoom?.();
    this.setPaused(false);
  }

  /** No second chance: the game ends as it would have. */
  declineRescue() {
    if (!this.asking) return;
    this.asking = false;
    this.setPaused(false);
    this.gameOver();
  }

  /**
   * The game ends: the jar overflowed, or (`wasLeft`) the player left it from the pause card. A left game still
   * counts, so its score is kept, but there is no sad sound and no game-over card.
   */
  gameOver(wasLeft = false) {
    this.over = true;
    this.canDrop = false;
    for (const b of this.bodies()) b.plugin.dead = true;
    if (!wasLeft) sfx.over();
    this.cb.onGameOver?.(this.score, this.runMax, this.run, wasLeft);
  }

  loop(now) {
    // Paused and already drawn: sleep instead of asking for the next frame.
    if (this.paused && this.renderedAt && now - this.renderedAt < PAUSED_FRAME_MS) {
      this.napTimer = setTimeout(() => {
        this.napTimer = 0;
        this.raf = requestAnimationFrame(this.loop);
      }, PAUSED_FRAME_MS - (now - this.renderedAt));
      return;
    }
    const dt = this.last ? Math.min(50, now - this.last) : 16;
    this.last = now;
    if (!this.paused) {
      if (this.puppet) this.followPuppet(dt);
      else if (!this.over) {
        this.acc += dt;
        let n = 0;
        while (this.acc >= STEP && n < 6) {
          Engine.update(this.engine, STEP);
          this.simTime += STEP;
          this.processMerges();
          this.acc -= STEP;
          n++;
        }
        if (n === 6) this.acc = 0;
        this.tick(dt);
      }
      this.tickFx(dt);
    }
    const isCalm = this.isCalm(now);
    if (now - this.renderedAt >= CALM_FRAME_MS || !isCalm) {
      this.renderedAt = now;
      this.render(now);
    }
    // Calm: no next frame is asked for until the calm frame is due (asking every frame woke the phone 60-120 times a
    // second for nothing and made every CSS animation on the page restyle each time); a tap or a move wakes it at once.
    if (isCalm && !this.paused) {
      this.napTimer = setTimeout(() => {
        this.napTimer = 0;
        this.raf = requestAnimationFrame(this.loop);
      }, CALM_FRAME_MS - 16);
    } else {
      this.raf = requestAnimationFrame(this.loop);
    }
  }

  /** Nothing in the jar moves, nothing flashes and the player isn't aiming: it can be drawn less often. */
  isCalm(now) {
    if (this.paused) return true;
    if (this.paint && !this.locked) return false;
    if (hasMovingScenery(this.jar) || now - this.aimedAt < 400) return false;
    if (this.particles.length || this.texts.length || this.rings.length || this.pending.length || this.rowFlash || this.danger > 0) return false;
    for (const b of this.bodies()) {
      const p = b.plugin;
      if (b.speed > 0.06 || Math.abs(b.angularSpeed) > 0.003 || Math.abs(p.j) > 0.01 || p.fuseAt || p.merging) return false;
    }
    return true;
  }

  tick(dt) {
    const s = dt / 1000;
    const list = this.bodies();
    for (const b of list) {
      const p = b.plugin;
      p.jv += (-340 * p.j - 11 * p.jv) * s;
      p.j = Math.max(-0.25, Math.min(0.25, p.j + p.jv * s));
    }
    if (!this.canDrop && this.simTime >= this.dropReadyAt) {
      this.canDrop = true;
      if (this.pendingDrop) this.drop();
    }
    for (const b of list) if (b.plugin.kind === 'bomb' && b.plugin.fuseAt && this.simTime >= b.plugin.fuseAt) this.explode(b);
    if (this.jar.rocking) {
      // The ship jar rocks like a boat: the pull leans with it, so the pile slides.
      const angle = ((this.jar.rocking.degrees * Math.PI) / 180) * Math.sin((this.simTime / (this.jar.rocking.seconds * 1000)) * Math.PI * 2);
      this.engine.gravity.x = Math.sin(angle) * this.jar.gravity;
      this.engine.gravity.y = Math.cos(angle) * this.jar.gravity;
      // A wave washes past each time the jar rolls through level.
      if (this.mode === 'play' && Math.sign(angle) !== Math.sign(this.tilt) && this.tilt !== 0) sfx.wave();
      this.setTilt(angle);
    }
    if (this.jar.hasWind && this.mode === 'play') this.blow(list, dt);
    if (this.jar.squeezing) {
      // The squeeze jar breathes: both walls come in and go back out, slowly.
      const inset = SQUEEZE.reach * (0.5 - 0.5 * Math.cos((this.simTime / (SQUEEZE.seconds * 1000)) * Math.PI * 2));
      const [left, right] = this.sideWalls;
      Body.setPosition(left, { x: -WALL_T / 2 + inset, y: left.position.y }, true);
      Body.setPosition(right, { x: W + WALL_T / 2 - inset, y: right.position.y }, true);
      if (this.mode === 'play' && inset > SQUEEZE.reach * 0.97 && this.inset <= SQUEEZE.reach * 0.97) sfx.squeeze();
      this.inset = inset;
    }
    if (this.jar.hasMagnet) {
      const before = this.pulls.length;
      this.pullTwins(list, dt);
      // A small zap when a new pair starts to pull (not more than twice a second).
      if (this.mode === 'play' && this.pulls.length > before && this.simTime - (this.lastZap ?? -1e9) > 500) {
        this.lastZap = this.simTime;
        sfx.zap();
      }
    }
    if (this.jar.hasDots) this.eatDots(list);
    if (this.jar.hasSnow) this.snowfall(list, dt);
    if (this.jar.hasSwirls) this.turnSwirls(list, dt);
    if (this.jar.hasAliens) this.march(dt);
    if (this.jar.hasRows && this.mode === 'play') this.checkRows(list);
    if (this.rowFlash && (this.rowFlash.life -= dt / 350) <= 0) this.rowFlash = null;
    if (this.paddle) {
      const swing = Math.sin((this.simTime / (PADDLE.seconds * 1000)) * Math.PI * 2);
      const x = (PADDLE.from + PADDLE.to) / 2 + (swing * (PADDLE.to - PADDLE.from)) / 2;
      this.paddleDir = Math.sign(x - this.paddle.position.x) || 1;
      Body.setPosition(this.paddle, { x, y: PADDLE.y }, true);
    }
    if (this.jar.hasBubbles && this.mode === 'play') {
      // The fish bowl: now and then a bubble lifts one of the small slimes.
      this.nextBubble -= dt;
      if (this.nextBubble <= 0) {
        this.nextBubble = 2200 + Math.random() * 1800;
        const small = list.filter((b) => b.plugin.r < 40 && b.position.y > this.h * 0.5);
        const b = small[Math.floor(Math.random() * small.length)];
        if (b) {
          Body.setVelocity(b, { x: b.velocity.x + (Math.random() - 0.5) * 3, y: -7 - Math.random() * 3 });
          this.ring(b.position.x, b.position.y + b.plugin.r, b.plugin.r * 0.8, '#FFFFFF');
          this.burst(b.position.x, b.position.y + b.plugin.r, '#E8FAFF', 6, b.plugin.r);
        }
      }
    }

    if (this.mode === 'play') {
      let high = false;
      for (const b of list) {
        const p = b.plugin;
        const edge = b.position.y - p.r * this.fall;
        if (this.simTime - p.born > 1500 && !p.merging && (this.isUpsideDown ? edge > this.dangerY : edge < this.dangerY)) high = true;
      }
      this.danger = high ? this.danger + dt : Math.max(0, this.danger - dt * 1.5);
      const lvl = Math.min(1, this.danger / OVER_MS);
      if (Math.abs(lvl - this.reportedDanger) > 0.05 || (lvl === 0 && this.reportedDanger !== 0)) {
        this.reportedDanger = lvl;
        this.cb.onDanger?.(lvl);
      }
      if (this.paint) {
        if (this.danger >= PAINT.burpMs) this.burp();
        for (const owner of [0, 1]) {
          const line = this.paint.queued[owner];
          if (line.length && this.simTime >= this.paint.readyAt[owner]) this.paintDrop(owner, line.shift(), { fromLine: true });
        }
      } else if (this.danger >= OVER_MS) {
        if (this.arena) this.growJar();
        // A second chance, once a game (owner): the jar waits while the player decides (clearTop or gameOver).
        else if (!this.rescued && this.cb.canRescue?.()) this.askRescue();
        else this.gameOver();
      }
    } else if (this.mode === 'demo') {
      // Idle background play behind the menu.
      this.nextDemo -= dt;
      if (this.nextDemo <= 0 && list.length < 16) {
        this.nextDemo = 700;
        const t = Math.floor(Math.random() * 4);
        this.spawn(t, 80 + Math.random() * (W - 160), this.isUpsideDown ? this.h + 40 : -40);
      }
    }
  }

  /** The Starry jar: a piece inside one of the sky's swirls is carried round it, gently. */
  turnSwirls(list, dt) {
    const step = dt / 16;
    for (const s of swirlsOf(this.h)) {
      const reach = s.r;
      for (const b of list) {
        const ox = b.position.x - s.x;
        const oy = b.position.y - s.y;
        const d = Math.hypot(ox, oy);
        if (d > reach || d < 1 || b.plugin.merging) continue;
        const push = SWIRL_PULL * step * (1 - d / reach) * Math.min(1.6, 30 / b.plugin.r);
        Body.setVelocity(b, { x: b.velocity.x - (oy / d) * push * s.dir, y: b.velocity.y + (ox / d) * push * s.dir });
      }
    }
  }

  /** The windy jar: an arrow shows where the next gust will come from, then it pushes everything, small pieces most. */
  blow(list, dt) {
    const w = this.wind;
    const since = this.simTime - w.nextAt;
    if (since < -WIND.warn) {
      w.power = 0;
      w.warning = 0;
    } else if (since < 0) {
      if (!w.warning) w.dir = Math.random() < 0.5 ? -1 : 1;
      w.warning = 1 + since / WIND.warn;
      w.power = 0;
    } else if (since < WIND.blow) {
      if (w.warning) sfx.gust();
      w.warning = 0;
      w.power = Math.sin((since / WIND.blow) * Math.PI);
      for (const b of list) {
        if (b.plugin.r < 40) Body.setVelocity(b, { x: b.velocity.x + w.dir * w.power * 0.05 * (dt / 16.67), y: b.velocity.y });
      }
    } else {
      w.power = 0;
      w.nextAt = this.simTime + WIND.every;
    }
    this.engine.gravity.x = w.dir * w.power * WIND.pull;
  }

  /** The magnet jar: two slimes of the same kind that are close pull toward each other. */
  pullTwins(list, dt) {
    this.pulls = [];
    const f = dt / 16.67;
    const reach = MAGNET.reach * this.rScale;
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (a.plugin.kind !== 'slime' || a.plugin.frozen || a.plugin.merging) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (b.plugin.kind !== 'slime' || b.plugin.tier !== a.plugin.tier || b.plugin.frozen || b.plugin.merging) continue;
        const dx = b.position.x - a.position.x;
        const dy = b.position.y - a.position.y;
        const d = Math.hypot(dx, dy) || 1;
        const gap = d - a.plugin.r - b.plugin.r;
        if (gap > reach) continue;
        const pull = MAGNET.pull * (1 - Math.max(0, gap) / reach) * f;
        Body.setVelocity(a, { x: a.velocity.x + (dx / d) * pull, y: a.velocity.y + (dy / d) * pull });
        Body.setVelocity(b, { x: b.velocity.x - (dx / d) * pull, y: b.velocity.y - (dy / d) * pull });
        this.pulls.push([a, b, 1 - Math.max(0, gap) / reach]);
      }
    }
  }

  tickFx(dt) {
    const f = dt / 16.67;
    for (const p of this.particles) {
      p.vy += 0.18 * f;
      p.x += p.vx * f;
      p.y += p.vy * f;
      p.life -= 0.025 * f;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const r of this.rings) r.life -= 0.04 * f;
    this.rings = this.rings.filter((r) => r.life > 0);
    for (const t of this.texts) {
      t.y -= 0.7 * f;
      t.life -= 0.016 * f;
    }
    this.texts = this.texts.filter((t) => t.life > 0);
  }

  /** A balloon's string: it hangs under the slime and sways. */
  drawString(ctx, b, now) {
    const { x, y } = b.position;
    const r = b.plugin.r;
    const sway = Math.sin(now * 0.003 + b.plugin.seed) * 4 - b.velocity.x * 2;
    ctx.strokeStyle = 'rgba(120, 100, 170, 0.6)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y + r - 1);
    ctx.quadraticCurveTo(x + sway, y + r + 10, x - sway * 0.6, y + r + 14 + r * 0.35);
    ctx.stroke();
  }

  /** What stands in a jar: the gumball jar's pegs, the hourglass jar's waist, the windy jar's gusts. */
  drawFittings(ctx, now) {
    if (this.jar.hasSnow) {
      // Snow piled on the floor of the jar, and the flakes.
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.moveTo(0, this.h);
      for (let x = 0; x <= W; x += 20) ctx.lineTo(x, this.h - 7 - 4 * Math.sin(x * 0.05 + 1));
      ctx.lineTo(W, this.h);
      ctx.fill();
      const sprite = flakeSprite();
      const half = FLAKE_SPRITE_SIZE / 2;
      for (const flake of this.flakes) {
        ctx.save();
        ctx.translate(flake.x, flake.y);
        ctx.rotate(flake.spin);
        ctx.drawImage(sprite, -half, -half, FLAKE_SPRITE_SIZE, FLAKE_SPRITE_SIZE);
        ctx.restore();
      }
    }
    if (this.jar.hasDots) {
      for (const dot of this.dots) {
        if (dot.backAt) continue;
        const r = dot.isBig ? DOTS.r * 2 * (0.85 + 0.15 * Math.sin(now * 0.008)) : DOTS.r;
        ctx.fillStyle = dot.isBig ? '#ffd93d' : '#ffe9a8';
        ctx.fillRect(dot.x - r, dot.y - r, r * 2, r * 2);
      }
    }
    if (this.jar.hasRows) {
      // Each row's line glows brighter the fuller the row is.
      for (const row of this.rows) {
        ctx.fillStyle = `rgba(77, 212, 255, ${0.12 + 0.75 * row.cover * row.cover})`;
        ctx.fillRect(0, row.y - 2, W * Math.max(0.04, row.cover), 4);
        ctx.fillStyle = 'rgba(77, 212, 255, 0.12)';
        ctx.fillRect(0, row.y - 1, W, 2);
      }
      if (this.rowFlash) {
        ctx.fillStyle = `rgba(255, 255, 255, ${0.85 * this.rowFlash.life})`;
        ctx.fillRect(0, this.rowFlash.y - ROWS.reach, W, ROWS.reach * 2);
      }
    }
    for (const alien of this.aliens) {
      const art = ALIEN_ART[Math.floor(now / 380) % 2];
      const cell = ALIENS.w / 11;
      const left = alien.position.x - ALIENS.w / 2;
      const top = alien.position.y - (cell * 8) / 2;
      ctx.fillStyle = ALIEN_COLORS[alien.plugin.slot];
      art.forEach((line, row) => {
        for (let col = 0; col < line.length; col++) if (line[col] === 'X') ctx.fillRect(left + col * cell, top + row * cell, cell + 0.5, cell + 0.5);
      });
    }
    for (const brick of this.bricks) {
      const { x, y } = brick.position;
      const w = brick.plugin.w;
      ctx.fillStyle = BRICKS.colors[brick.plugin.slot];
      ctx.fillRect(x - w / 2, y - BRICKS.h / 2, w, BRICKS.h);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.fillRect(x - w / 2, y - BRICKS.h / 2, w, 5);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.fillRect(x - w / 2, y + BRICKS.h / 2 - 5, w, 5);
      if (brick.plugin.hits) {
        // A crack.
        ctx.strokeStyle = 'rgba(20, 10, 40, 0.8)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x - 10, y - BRICKS.h / 2);
        ctx.lineTo(x + 2, y - 2);
        ctx.lineTo(x - 5, y + 2);
        ctx.lineTo(x + 8, y + BRICKS.h / 2);
        ctx.stroke();
      }
    }
    if (this.paddle) {
      const { x, y } = this.paddle.position;
      ctx.fillStyle = '#f7f7ff';
      ctx.fillRect(x - PADDLE.w / 2, y - PADDLE.h / 2, PADDLE.w, PADDLE.h);
      ctx.fillStyle = '#4dd4ff';
      ctx.fillRect(x - PADDLE.w / 2, y - PADDLE.h / 2, 14, PADDLE.h);
      ctx.fillRect(x + PADDLE.w / 2 - 14, y - PADDLE.h / 2, 14, PADDLE.h);
    }
    if (this.jar.hasDivider) {
      const top = this.h - DIVIDER.height;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.strokeStyle = 'rgba(139, 92, 246, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(W / 2 - DIVIDER.thick / 2 + 1, top + 1, DIVIDER.thick - 2, DIVIDER.height + 20, DIVIDER.thick / 2);
      ctx.fill();
      ctx.stroke();
    }
    if (this.jar.squeezing && this.inset > 0.5) {
      // The walls standing in: frosted glass with a bright inner edge.
      for (const side of [0, 1]) {
        const x = side ? W - this.inset : 0;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.fillRect(x, 0, this.inset, this.h);
        ctx.fillStyle = 'rgba(244, 114, 182, 0.75)';
        ctx.fillRect(side ? x : this.inset - 3, 0, 3, this.h);
      }
    }
    if (this.jar.hasMagnet) {
      // A dotted thread of light between twins that are being pulled together.
      ctx.save();
      ctx.setLineDash([3, 6]);
      ctx.lineCap = 'round';
      ctx.lineDashOffset = -now * 0.03;
      for (const [a, b, power] of this.pulls) {
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.25 + 0.6 * power})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(a.position.x, a.position.y);
        ctx.lineTo(b.position.x, b.position.y);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (this.jar.hasPegs) {
      // A big slime passes the pegs (see PEG_MAX_R). So that doesn't look like a bug, a peg it's passing ducks out of
      // the way: it fades to a faint dashed ring while the slime covers it and comes back once it's clear.
      const passing = this.bodies().filter((b) => !(b.collisionFilter.mask & PEG_CATEGORY));
      this.pegFade ??= PEGS.map(() => 1);
      for (const [i, [x, y]] of PEGS.entries()) {
        const covered = passing.some((b) => Math.hypot(b.position.x - x, b.position.y - y) < (b.circleRadius ?? 0) + PEG_R + 6);
        this.pegFade[i] += ((covered ? 0 : 1) - this.pegFade[i]) * 0.18;
        const shown = this.pegFade[i];
        ctx.save();
        ctx.globalAlpha = 0.35 + 0.65 * shown;
        ctx.fillStyle = `rgba(255, 255, 255, ${shown})`;
        ctx.strokeStyle = '#ff7aa8';
        ctx.lineWidth = 2 + shown;
        if (shown < 0.95) ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(x, y, (PEG_R - 1.5) * (0.75 + 0.25 * shown), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
    if (this.jar.hasWaist) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, this.h);
      ctx.clip();
      for (const x of [WAIST.reach - WAIST.r, W - WAIST.reach + WAIST.r]) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.strokeStyle = 'rgba(224, 178, 60, 0.9)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, WAIST.y, WAIST.r - 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
    if (this.jar.hasWind && this.mode === 'play') {
      const { dir, power, warning } = this.wind;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (warning > 0) {
        // Three arrows at the side the gust comes from, blinking faster as it gets close.
        const blink = 0.45 + 0.55 * Math.abs(Math.sin(now * (0.006 + warning * 0.01)));
        ctx.strokeStyle = `rgba(70, 150, 125, ${blink})`;
        ctx.lineWidth = 5;
        for (let i = 0; i < 3; i++) {
          const x = (dir > 0 ? 22 : W - 22) + dir * i * 16;
          const y = this.h * 0.42;
          ctx.beginPath();
          ctx.moveTo(x - dir * 7, y - 12);
          ctx.lineTo(x + dir * 5, y);
          ctx.lineTo(x - dir * 7, y + 12);
          ctx.stroke();
        }
      }
      if (power > 0) {
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.9 * power})`;
        ctx.lineWidth = 4;
        for (let i = 0; i < 7; i++) {
          const y = 130 + i * ((this.h - 190) / 6) + Math.sin(i * 2.3) * 14;
          const travel = (((now * 0.45 + i * 131) % (W + 160)) + W + 160) % (W + 160);
          const x = dir > 0 ? travel - 80 : W + 80 - travel;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.bezierCurveTo(x + dir * 22, y - 6, x + dir * 44, y + 6, x + dir * 68, y);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  render(now) {
    const target = this.small ?? this.canvas;
    const ctx = this.small ? this.small.getContext('2d') : this.ctx;
    const k = this.small ? this.small.width / W : this.scale * this.dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, target.width, target.height);
    ctx.setTransform(k, 0, 0, k, 0, 0);
    if (this.jar.isPainted) paintStarrySky(ctx, this.h, k, now);

    const lvl = Math.min(1, this.danger / OVER_MS);
    const play = this.mode === 'play';

    // Danger line
    if (play) {
      ctx.save();
      ctx.setLineDash([6, 9]);
      ctx.lineCap = 'round';
      ctx.lineWidth = 2;
      ctx.strokeStyle =
        lvl > 0
          ? `rgba(255,70,110,${0.4 + 0.5 * lvl * (0.5 + 0.5 * Math.sin(now * 0.02))})`
          : this.jar.isPainted
            ? 'rgba(255,246,200,0.75)'
            : 'rgba(130,110,190,0.28)';
      ctx.beginPath();
      ctx.moveTo(14, this.dangerY);
      ctx.lineTo(W - 14, this.dangerY);
      ctx.stroke();
      ctx.restore();
    }

    // Paint the Jar: each player's piece hangs where they aim, faded while they wait; mine with a guide line, and a
    // Paint Splash ready to drop wears a ring of its color.
    if (this.paint && !this.locked) {
      const paint = this.paint;
      for (const owner of [1 - paint.me, paint.me]) {
        const isMine = owner === paint.me;
        if (!isMine) paint.shownAim[owner] += (paint.aim[owner] - paint.shownAim[owner]) * 0.25;
        const x = paint.shownAim[owner];
        const tier = paint.next[owner][0];
        const r = this.radius(tier);
        const isReady = this.simTime >= paint.readyAt[owner];
        const color = PAINT_COLORS[owner];
        if (isMine) {
          ctx.fillStyle = color;
          ctx.globalAlpha = isReady ? 0.55 : 0.2;
          ctx.fillRect(x - 1.5, this.dropY + r, 3, this.h);
          ctx.globalAlpha = 1;
        }
        if (paint.armed[owner]) {
          ctx.strokeStyle = color;
          ctx.lineWidth = 4;
          ctx.setLineDash([7, 6]);
          ctx.lineDashOffset = -now * 0.03;
          ctx.beginPath();
          ctx.arc(x, this.dropY, r + 8 + Math.sin(now * 0.01) * 2, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        drawSlime(ctx, x, this.dropY + Math.sin(now * 0.004 + owner) * 2, r, tier, {
          t: now,
          alpha: (isReady ? 1 : 0.4) * (isMine ? 1 : 0.75),
          px: k,
          lookY: this.fall,
          color,
        });
      }
    }
    // Aim guide + held slime
    if (play && !this.over && !this.paint) {
      const x = this.clampAim();
      const r = this.heldR;
      const up = this.isUpsideDown;
      const g = ctx.createLinearGradient(0, this.dropY, 0, up ? 0 : this.h);
      g.addColorStop(0, 'rgba(255,255,255,0.55)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      if (up) ctx.fillRect(x - 1, 0, 2, this.dropY - r);
      else ctx.fillRect(x - 1, this.dropY + r, 2, this.h);
      drawSlime(ctx, x, this.dropY + Math.sin(now * 0.004) * 2, r, this.current.tier, {
        t: now,
        alpha: this.canDrop ? 1 : 0.35,
        px: k,
        lookY: this.fall,
        frozen: this.current.frozen,
        golden: this.current.golden,
        hat: this.hat,
        painted: this.jar.isPainted,
      });
    }

    this.drawFittings(ctx, now);

    for (const b of this.bodies()) {
      const p = b.plugin;
      if (p.hidden) continue;
      let blink = false;
      if (this.isUpsideDown) this.drawString(ctx, b, now);
      if (now > p.blinkAt) {
        if (now > p.blinkAt + 140) p.blinkAt = now + 2000 + Math.random() * 5000;
        else blink = true;
      }
      drawSlime(ctx, b.position.x, b.position.y, p.r, p.tier, {
        j: p.j,
        t: now,
        seed: p.seed,
        lookX: Math.max(-1, Math.min(1, (this.aimX - b.position.x) / 150)),
        lookY: -0.3 * this.fall,
        blink: blink && !p.dead,
        worried: p.dead || (lvl > 0.15 && (this.dangerY - b.position.y) * this.fall > -140 * this.rScale),
        px: k,
        frozen: p.frozen,
        golden: p.golden,
        hat: this.hat,
        painted: this.jar.isPainted,
        color: p.owner != null ? PAINT_COLORS[p.owner] : undefined,
        // A lit fuse flashes faster and faster.
        fuse: p.fuseAt ? 1 - Math.max(0, p.fuseAt - this.simTime) / BOMB_FUSE_MS : 0,
      });
    }

    for (const r of this.rings) {
      ctx.globalAlpha = r.life;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 4 * r.life;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r * (1 + (1 - r.life) * 0.7), 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (0.5 + p.life * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    for (const t of this.texts) {
      ctx.globalAlpha = Math.min(1, t.life * 2);
      const size = 18 + Math.min(t.combo, 6) * 3;
      ctx.font = `700 ${size}px Fredoka, ui-rounded, system-ui, sans-serif`;
      ctx.lineWidth = 5;
      ctx.strokeStyle = t.color;
      ctx.strokeText(t.s, t.x, t.y);
      ctx.fillStyle = '#fff';
      ctx.fillText(t.s, t.x, t.y);
      if (t.combo > 1) {
        ctx.font = `700 13px Fredoka, ui-rounded, system-ui, sans-serif`;
        ctx.lineWidth = 4;
        ctx.strokeText(`combo ×${t.combo}`, t.x, t.y + 18);
        ctx.fillText(`combo ×${t.combo}`, t.x, t.y + 18);
      }
    }
    ctx.globalAlpha = 1;

    if (this.small) {
      // The arcade look: the small picture, blown up block by block.
      const screen = this.ctx;
      screen.setTransform(1, 0, 0, 1, 0, 0);
      screen.clearRect(0, 0, this.canvas.width, this.canvas.height);
      screen.imageSmoothingEnabled = false;
      screen.drawImage(this.small, 0, 0, this.canvas.width, this.canvas.height);
    }
  }
}
