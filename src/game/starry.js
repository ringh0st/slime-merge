// The Starry Night jar (owner: "a Van Gogh jar … the bubbles also fit that style"): the jar is painted like the
// famous night sky, in short thick brush strokes that follow the wind, with big swirls that turn, a glowing moon,
// stars wrapped in rings of light, a cypress and a sleeping village at the bottom. The swirls also turn the slimes.
import { randomFrom } from './random.js';

const W = 400;

/** The sky's swirls, in jar units: where each turns, how big it is and which way (1 clockwise, -1 the other way). */
export function swirlsOf(h) {
  return [
    { x: W * 0.3, y: h * 0.36, r: 92, dir: 1 },
    { x: W * 0.7, y: h * 0.56, r: 80, dir: -1 },
  ];
}

const SKY = ['#1d3a82', '#24479a', '#2f5bb0', '#3d6fc4', '#5486d4', '#7aa6e0', '#a7c6ec', '#1a2f6b'];
const LIGHT = ['#f6d65a', '#fbe58a', '#fff3c4', '#e8b93a'];
const STARS = [
  { x: 0.12, y: 0.12, r: 16 },
  { x: 0.48, y: 0.1, r: 13 },
  { x: 0.6, y: 0.27, r: 15 },
  { x: 0.1, y: 0.56, r: 12 },
  { x: 0.9, y: 0.36, r: 13 },
  { x: 0.44, y: 0.6, r: 11 },
  { x: 0.28, y: 0.08, r: 10 },
];
const MOON = { x: 0.84, y: 0.12, r: 22 };

/** Which way the paint flows at a point: the wind across the sky, bent round the swirls. */
function flow(x, y, swirls) {
  let dx = 1;
  let dy = 0.12 * Math.sin(x * 0.02 + y * 0.015);
  for (const s of swirls) {
    const ox = x - s.x;
    const oy = y - s.y;
    const d = Math.hypot(ox, oy);
    const pull = Math.max(0, 1 - d / (s.r * 1.6)) * 2.6;
    dx += (-oy / (d || 1)) * pull * s.dir;
    dy += (ox / (d || 1)) * pull * s.dir;
  }
  const n = Math.hypot(dx, dy) || 1;
  return [dx / n, dy / n];
}

function stroke(ctx, x, y, dx, dy, len, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x - (dx * len) / 2, y - (dy * len) / 2);
  ctx.quadraticCurveTo(x + dy * len * 0.12, y - dx * len * 0.12, x + (dx * len) / 2, y + (dy * len) / 2);
  ctx.stroke();
}

/** Rings of short strokes round a light (a star or the moon). */
function halo(ctx, cx, cy, r, rings, rand) {
  for (let ring = rings; ring >= 1; ring--) {
    const rr = r * (0.5 + ring * 0.42);
    const n = Math.round(rr * 0.75);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rand() * 0.2;
      const color = ring === rings ? SKY[5 + Math.floor(rand() * 2)] : LIGHT[Math.floor(rand() * LIGHT.length)];
      stroke(ctx, cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, -Math.sin(a), Math.cos(a), 7 + rand() * 4, 3, color);
    }
  }
}

/** The still part of the painting, drawn once for each size of the jar. */
function paintStill(h, k) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(W * k);
  canvas.height = Math.round(h * k);
  const ctx = canvas.getContext('2d');
  ctx.scale(k, k);
  ctx.lineCap = 'round';
  const rand = randomFrom('starry-night');
  const swirls = swirlsOf(h);

  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#1a3478');
  g.addColorStop(0.55, '#2c56a6');
  g.addColorStop(0.82, '#3a68b4');
  g.addColorStop(1, '#16264f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, h);

  // The sky: thick strokes everywhere, following the wind and the swirls.
  for (let y = 4; y < h * 0.86; y += 7) {
    for (let x = 4; x < W; x += 9) {
      const px = x + (rand() - 0.5) * 8;
      const py = y + (rand() - 0.5) * 6;
      const [dx, dy] = flow(px, py, swirls);
      stroke(ctx, px, py, dx, dy, 10 + rand() * 8, 3.2 + rand() * 1.6, SKY[Math.floor(rand() * 7)]);
    }
  }
  // The swirls' bright rolls of light.
  for (const s of swirls) {
    for (let ring = 0; ring < 5; ring++) {
      const rr = s.r * (0.25 + ring * 0.17);
      const n = Math.round(rr * 0.5);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const color = ring % 2 ? '#a7c6ec' : rand() < 0.3 ? '#fff3c4' : '#d6e6f6';
        stroke(ctx, s.x + Math.cos(a) * rr, s.y + Math.sin(a) * rr, -Math.sin(a) * s.dir, Math.cos(a) * s.dir, 9 + rand() * 5, 3, color);
      }
    }
  }
  // The moon in its rings of light.
  const mx = MOON.x * W;
  const my = MOON.y * h;
  halo(ctx, mx, my, MOON.r, 4, rand);
  ctx.fillStyle = '#f7c948';
  ctx.beginPath();
  ctx.arc(mx, my, MOON.r * 0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f5bb0';
  ctx.beginPath();
  ctx.arc(mx + MOON.r * 0.4, my - MOON.r * 0.25, MOON.r * 0.66, 0, Math.PI * 2);
  ctx.fill();
  // The stars' rings (their bright middles twinkle, drawn every frame).
  for (const star of STARS) halo(ctx, star.x * W, star.y * h, star.r, 2, rand);

  // The hills and the sleeping village along the bottom.
  const hill = (top, colors) => {
    for (let x = 0; x < W; x += 6) {
      const crest = top + 10 * Math.sin(x * 0.018) + 6 * Math.sin(x * 0.05 + 1);
      for (let y = crest; y < h; y += 5) stroke(ctx, x + rand() * 4, y + rand() * 3, 1, 0.2 * Math.sin(x * 0.03), 9, 3.4, colors[Math.floor(rand() * colors.length)]);
    }
  };
  hill(h * 0.86, ['#22386e', '#2a4580', '#1c2f5e', '#35508c']);
  hill(h * 0.93, ['#1c3a4a', '#244a52', '#1a2f48', '#2e5560']);
  for (let i = 0; i < 9; i++) {
    const x = 70 + i * 34 + rand() * 10;
    const y = h * 0.9 + rand() * 8;
    const w = 14 + rand() * 8;
    ctx.fillStyle = '#2a3a62';
    ctx.fillRect(x, y - 9, w, 11);
    ctx.fillStyle = '#16213f';
    ctx.beginPath();
    ctx.moveTo(x - 2, y - 9);
    ctx.lineTo(x + w / 2, y - 16);
    ctx.lineTo(x + w + 2, y - 9);
    ctx.fill();
    ctx.fillStyle = '#f6d65a';
    ctx.fillRect(x + 3, y - 6, 3, 3);
  }
  // The church spire.
  ctx.fillStyle = '#16213f';
  ctx.beginPath();
  ctx.moveTo(232, h * 0.9 + 2);
  ctx.lineTo(240, h * 0.78);
  ctx.lineTo(248, h * 0.9 + 2);
  ctx.fill();

  // The cypress: a dark flame rising at the left.
  const base = h;
  const top = h * 0.42;
  for (let y = top; y < base; y += 4) {
    const t = (y - top) / (base - top);
    const half = 6 + 26 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.55);
    for (let x = -half; x < half; x += 5) {
      const lean = Math.sin(y * 0.05) * 3;
      stroke(ctx, 40 + x + lean + rand() * 3, y + rand() * 3, 0.25 * Math.sign(x || 1), -1, 11 + rand() * 6, 3.4, ['#14281c', '#1d3a26', '#2a4a2c', '#3a3220', '#10201a'][Math.floor(rand() * 5)]);
    }
  }
  return canvas;
}

let still = null;

/** Paints the sky behind everything in the jar: the still painting, then the turning swirls and twinkling stars. */
export function paintStarrySky(ctx, h, k, now) {
  const key = `${h}:${k}`;
  if (!still || still.key !== key) still = { key, canvas: paintStill(h, k) };
  ctx.drawImage(still.canvas, 0, 0, W, h);
  ctx.save();
  ctx.lineCap = 'round';
  // The swirls turn slowly: a few bright strokes run round each one.
  for (const s of swirlsOf(h)) {
    for (let ring = 0; ring < 3; ring++) {
      const rr = s.r * (0.35 + ring * 0.22);
      for (let i = 0; i < 6; i++) {
        const a = s.dir * now * 0.0006 * (1.3 - ring * 0.25) + (i / 6) * Math.PI * 2 + ring;
        ctx.globalAlpha = 0.75;
        stroke(ctx, s.x + Math.cos(a) * rr, s.y + Math.sin(a) * rr, -Math.sin(a) * s.dir, Math.cos(a) * s.dir, 14, 3.4, ring === 1 ? '#fff3c4' : '#e6f0fb');
      }
    }
  }
  // The stars' bright middles twinkle.
  for (const [i, star] of STARS.entries()) {
    const glow = 0.75 + 0.25 * Math.sin(now * 0.003 + i * 1.7);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff6c8';
    ctx.shadowColor = 'rgba(255, 225, 120, 0.9)';
    ctx.shadowBlur = 10 * glow * k;
    ctx.beginPath();
    ctx.arc(star.x * W, star.y * h, star.r * 0.42 * glow, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

let picture = null;

/** The painting as a still picture (with the stars lit), for the jar's small pictures in the picker. */
export function starryPicture() {
  if (picture) return picture;
  const h = 520;
  const canvas = paintStill(h, 0.7);
  const ctx = canvas.getContext('2d');
  ctx.scale(0.7, 0.7);
  ctx.fillStyle = '#fff6c8';
  for (const star of STARS) {
    ctx.beginPath();
    ctx.arc(star.x * W, star.y * h, star.r * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }
  picture = canvas.toDataURL('image/jpeg', 0.85);
  return picture;
}
