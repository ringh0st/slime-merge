// The "How to play" demo's little jars: each scene plays itself on a loop, drawn with the game's own slimes, so a
// child sees what to do instead of reading it (owner: "less words … like we did in Lumipals").
import { drawSlime } from './game/draw.js';
import { tierInfo } from './game/tiers.js';

/** The demo jar's size (CSS px) and how big slimes are in it. */
export const DEMO_W = 220;
export const DEMO_H = 250;
const SCALE = 0.75;
/** The King scene's slimes are smaller, so two Mochis fit side by side. */
const KING_SCALE = 0.55;
const LINE_Y = 52;
const FLOOR = DEMO_H - 10;

const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
const fall = (x) => x * x;
/** 0 → 1 over [from, to] ms. */
const span = (t, from, to) => clamp((t - from) / (to - from));
const lerp = (a, b, x) => a + (b - a) * x;
const rOf = (tier, k = SCALE) => tierInfo(tier).r * k;
/** A squash that wobbles out after landing at `at`. */
const wobble = (t, at) => (t < at ? 0 : 0.18 * Math.exp(-(t - at) / 90) * Math.cos((t - at) / 40));

function slime(ctx, x, y, tier, t, opts = {}, k = SCALE) {
  drawSlime(ctx, x, y, tier < 0 ? 15 * k * 1.2 : rOf(tier, k), tier, { t, seed: x * 0.01 + tier, forceHat: true, ...opts });
}

/** The danger line, red and blinking when `alarm`. */
function line(ctx, t, alarm = false) {
  ctx.save();
  ctx.setLineDash([7, 6]);
  ctx.lineWidth = alarm ? 3 : 2;
  ctx.strokeStyle = alarm ? (Math.sin(t / 90) > 0 ? '#ff4d6d' : 'rgba(255,77,109,0.35)') : 'rgba(120,100,160,0.35)';
  ctx.beginPath();
  ctx.moveTo(8, LINE_Y);
  ctx.lineTo(DEMO_W - 8, LINE_Y);
  ctx.stroke();
  ctx.restore();
}

/** A ring of light where a merge popped. */
function pop(ctx, x, y, t, at, r) {
  const k = span(t, at, at + 420);
  if (k <= 0 || k >= 1) return;
  ctx.save();
  ctx.globalAlpha = 1 - k;
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 4 * (1 - k) + 1;
  ctx.beginPath();
  ctx.arc(x, y, r * (1 + k * 1.1), 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.fillStyle = ['#FFD45E', '#FF9CC6', '#7EE8C7', '#7CC8FF'][i % 4];
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * (1.1 + k * 1.4), y + Math.sin(a) * r * (1.1 + k * 1.4), 3.2 * (1 - k) + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Big text that jumps up and fades ("+15", "×2"). */
function burst(ctx, text, x, y, t, at, color = '#6a3fd8', size = 22) {
  const k = span(t, at, at + 900);
  if (k <= 0 || k >= 1) return;
  ctx.save();
  ctx.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
  ctx.font = `700 ${size * (0.8 + 0.3 * Math.min(1, k * 4))}px Fredoka, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#fff';
  ctx.strokeText(text, x, y - k * 34);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y - k * 34);
  ctx.restore();
}

/** A finger under the jar showing the slide. */
function finger(ctx, x, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('👆', x + 4, DEMO_H - 2);
  ctx.restore();
}

const onFloor = (tier, k = SCALE) => FLOOR - rOf(tier, k);

/** The scenes, in order: a few words each and how long one loop takes. */
export const SCENES = [
  {
    words: 'Slide, then let go',
    length: 3600,
    draw(ctx, t) {
      line(ctx, t);
      slime(ctx, 50, onFloor(4), 4, t);
      slime(ctx, 175, onFloor(2), 2, t);
      const x = lerp(60, 118, ease(span(t, 300, 1500)));
      const drop = fall(span(t, 1700, 2150));
      const y = lerp(30, onFloor(3) - 0, drop);
      if (t < 1700) {
        ctx.save();
        ctx.setLineDash([2, 6]);
        ctx.strokeStyle = 'rgba(120,100,160,0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, 30 + rOf(3));
        ctx.lineTo(x, FLOOR);
        ctx.stroke();
        ctx.restore();
      }
      slime(ctx, x, y, 3, t, { j: wobble(t, 2150) });
      finger(ctx, x, t < 1750 ? 1 : 1 - span(t, 1750, 2000));
    },
  },
  {
    words: 'Same + same = bigger',
    length: 3400,
    draw(ctx, t) {
      line(ctx, t);
      const merged = t >= 1150;
      const restX = 84;
      const dropX = 136;
      if (!merged) {
        const slide = ease(span(t, 850, 1150));
        slime(ctx, lerp(restX, 110, slide), onFloor(3), 3, t);
        const y = lerp(30, onFloor(3), fall(span(t, 300, 800)));
        slime(ctx, lerp(dropX, 110, slide), y, 3, t, { j: wobble(t, 800) });
      } else slime(ctx, 110, onFloor(4), 4, t, { j: -wobble(t, 1150) * 1.4 });
      pop(ctx, 110, onFloor(4), t, 1150, rOf(4));
      burst(ctx, '+15', 110, onFloor(4) - rOf(4) - 6, t, 1200);
    },
  },
  {
    words: 'Quick merges = combo',
    length: 4200,
    draw(ctx, t) {
      line(ctx, t);
      // A chain: Dew + Dew → Bubble rolls into a Bubble → Jelly rolls into a Jelly → Puff.
      const steps = [
        { at: 900, tier: 2, x: 40 },
        { at: 1500, tier: 3, x: 105 },
        { at: 2100, tier: 4, x: 172 },
      ];
      const fallen = fall(span(t, 300, 800));
      // The waiting slimes on the floor.
      if (t < steps[0].at) slime(ctx, 40, onFloor(1), 1, t);
      if (t < steps[1].at) slime(ctx, 105 + (t > steps[0].at ? 0 : 0), onFloor(2), 2, t);
      if (t < steps[2].at) slime(ctx, 172, onFloor(3), 3, t);
      if (t < steps[0].at) slime(ctx, 40, lerp(30, onFloor(1) - rOf(1) * 1.4, fallen), 1, t, { j: wobble(t, 800) });
      // The growing slime rolls right from merge to merge.
      steps.forEach((step, i) => {
        const next = steps[i + 1];
        if (t < step.at || (next && t >= next.at)) return;
        const x = next ? lerp(step.x, next.x - rOf(next.tier - 1) * 0.6, ease(span(t, step.at + 150, next.at))) : step.x;
        slime(ctx, x, onFloor(step.tier), step.tier, t, { j: -wobble(t, step.at) });
      });
      steps.forEach((step, i) => {
        pop(ctx, step.x, onFloor(step.tier), t, step.at, rOf(step.tier));
        if (i > 0) burst(ctx, `×${i + 1}`, step.x, onFloor(step.tier) - rOf(step.tier) - 4, t, step.at, '#ff7aa8', 28);
      });
    },
  },
  {
    words: 'Stay under the line',
    length: 3800,
    draw(ctx, t) {
      // A pile that grows until one slime pokes over the line.
      const pile = [
        [36, 4, 0],
        [100, 5, 250],
        [175, 4, 500],
        [60, 3, 750, 1],
        [140, 4, 1000, 1],
        [100, 5, 1350, 2],
      ];
      const tops = [];
      let alarm = false;
      for (const [x, tier, at, level = 0] of pile) {
        if (t < at) continue;
        const restY = onFloor(tier) - level * 70;
        const y = lerp(26, restY, fall(span(t, at, at + 380)));
        tops.push([x, y, tier, at]);
        if (t > at + 380 && restY - rOf(tier) < LINE_Y) alarm = true;
      }
      line(ctx, t, alarm);
      for (const [x, y, tier, at] of tops) slime(ctx, x, y, tier, t, { j: wobble(t, at + 380), worried: alarm });
      if (alarm) burst(ctx, '!', DEMO_W - 22, LINE_Y + 10, t % 1000, 0, '#ff4d6d', 30);
    },
  },
  {
    words: 'Rainbow joins · bomb pops',
    length: 4400,
    draw(ctx, t) {
      line(ctx, t);
      // The rainbow becomes the slime it lands on, and they merge.
      if (t < 1100) {
        slime(ctx, 62, onFloor(4), 4, t);
        slime(ctx, 62, lerp(26, onFloor(4) - rOf(4) - 10, fall(span(t, 200, 900))), -2, t);
      } else slime(ctx, 62, onFloor(5), 5, t, { j: -wobble(t, 1100) });
      pop(ctx, 62, onFloor(5), t, 1100, rOf(5));
      // The bomb lands among small slimes and pops them all.
      const boom = 3000;
      if (t < boom) {
        for (const [x, tier] of [
          [136, 1],
          [172, 2],
          [203, 0],
        ])
          slime(ctx, x, onFloor(tier), tier, t);
        slime(ctx, 172, lerp(26, onFloor(2) - rOf(2) - 12, fall(span(t, 2000, 2600))), -3, t, { fuse: span(t, 2600, boom) });
      }
      if (t >= boom) {
        const k = span(t, boom, boom + 500);
        ctx.save();
        ctx.globalAlpha = 1 - k;
        ctx.fillStyle = '#FFD45E';
        ctx.beginPath();
        ctx.arc(172, onFloor(1), 20 + k * 40, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        burst(ctx, 'POP!', 172, onFloor(1) - 20, t, boom, '#ff7a3d', 26);
      }
    },
  },
  {
    words: 'Grow a King!',
    length: 3600,
    draw(ctx, t) {
      line(ctx, t);
      if (t < 1000) {
        const slide = ease(span(t, 500, 1000));
        slime(ctx, lerp(60, 110, slide), onFloor(8, KING_SCALE), 8, t, {}, KING_SCALE);
        slime(ctx, lerp(160, 110, slide), onFloor(8, KING_SCALE), 8, t, {}, KING_SCALE);
      } else slime(ctx, 110, onFloor(9, KING_SCALE) + 4, 9, t, { j: -wobble(t, 1000) * 1.2 }, KING_SCALE);
      pop(ctx, 110, onFloor(9, KING_SCALE), t, 1000, rOf(9, KING_SCALE));
      burst(ctx, '👑', 110, 60, t, 1100, '#FFD45E', 34);
    },
  },
];
