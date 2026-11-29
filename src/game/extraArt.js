// More looks for the slimes: season prizes and shop hats, face extras and palettes. Drawn like the hats and
// faces in draw.js: hats take (ctx, r) with the origin at the slime's centre (the head's top is near y = -r),
// faces take (ctx, ex, er, fy, ink).

const TAU = Math.PI * 2;

/** A soft outline in a deeper shade of the piece's own color. */
function edge(ctx, r, color, k = 0.04) {
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, r * k);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
}

function circle(ctx, x, y, rad) {
  ctx.beginPath();
  ctx.arc(x, y, rad, 0, TAU);
}

function starPath(ctx, x, y, outer, inner, points = 5, turn = 0) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = -Math.PI / 2 + turn + (i * Math.PI) / points;
    const d = i % 2 ? inner : outer;
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.closePath();
}

function heartPath(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.95);
  ctx.bezierCurveTo(x - s * 1.25, y + s * 0.05, x - s * 0.85, y - s * 0.95, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.85, y - s * 0.95, x + s * 1.25, y + s * 0.05, x, y + s * 0.95);
  ctx.closePath();
}

/** A four-pointed twinkle. */
function twinkle(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.quadraticCurveTo(x, y, x + s, y);
  ctx.quadraticCurveTo(x, y, x, y + s);
  ctx.quadraticCurveTo(x, y, x - s, y);
  ctx.quadraticCurveTo(x, y, x, y - s);
  ctx.fill();
}

function daisy(ctx, r, x, y, s) {
  ctx.fillStyle = '#FFFFFF';
  edge(ctx, r, '#E2D6C8', 0.025);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55, s * 0.42, s * 0.2, a, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = '#FFC531';
  ctx.strokeStyle = '#E09A1A';
  circle(ctx, x, y, s * 0.3);
  ctx.fill();
  ctx.stroke();
}

function acorn(ctx, r, x, y, s, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  // The nut, then its cap with a little stalk.
  ctx.fillStyle = '#D9A15B';
  edge(ctx, r, '#A9702F', 0.03);
  ctx.beginPath();
  ctx.ellipse(0, s * 0.15, s * 0.42, s * 0.55, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#F0C88A';
  ctx.beginPath();
  ctx.ellipse(-s * 0.14, s * 0.22, s * 0.1, s * 0.22, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#8A5A33';
  edge(ctx, r, '#6B4224', 0.03);
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.22, s * 0.52, s * 0.28, 0, Math.PI, 0);
  ctx.quadraticCurveTo(0, -s * 0.08, -s * 0.52, -s * 0.22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#B07A4C';
  ctx.lineWidth = Math.max(0.6, r * 0.015);
  for (const dx of [-0.25, 0, 0.25]) {
    ctx.beginPath();
    ctx.moveTo(s * (dx - 0.1), -s * 0.4);
    ctx.lineTo(s * (dx + 0.1), -s * 0.18);
    ctx.stroke();
  }
  ctx.strokeStyle = '#6B4224';
  ctx.lineWidth = Math.max(1, r * 0.035);
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.48);
  ctx.quadraticCurveTo(s * 0.05, -s * 0.65, s * 0.18, -s * 0.7);
  ctx.stroke();
  ctx.restore();
}

/** An oak leaf (wavy edged), its stem at the origin, pointing up. */
function oakLeaf(ctx, r, x, y, s, tilt, fill, deep) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = fill;
  edge(ctx, r, deep, 0.03);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  const lobes = 3;
  for (let i = 0; i <= lobes; i++) {
    const t = i / lobes;
    const w = s * 0.38 * Math.sin(Math.PI * (0.15 + t * 0.8));
    ctx.quadraticCurveTo(-w * 1.35, -s * (t + 0.12), -w * 0.75, -s * (t + 0.3) * 0.98);
  }
  ctx.lineTo(0, -s * 1.3);
  for (let i = lobes; i >= 0; i--) {
    const t = i / lobes;
    const w = s * 0.38 * Math.sin(Math.PI * (0.15 + t * 0.8));
    ctx.quadraticCurveTo(w * 1.35, -s * (t + 0.12), w * 0.75, -s * t * 0.98);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, s * 0.05);
  ctx.lineTo(0, -s * 1.1);
  ctx.stroke();
  ctx.restore();
}

/** One ice crystal: a tall diamond with a lit facet, standing on (x, y). */
function crystal(ctx, r, x, y, w, h, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-w, -h * 0.35);
  ctx.lineTo(0, -h);
  ctx.lineTo(w, -h * 0.35);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, -h, 0, 0);
  g.addColorStop(0, '#F4FCFF');
  g.addColorStop(1, '#9ED8F5');
  ctx.fillStyle = g;
  ctx.fill();
  edge(ctx, r, '#5FA8D6', 0.03);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.moveTo(0, -h * 0.08);
  ctx.lineTo(-w * 0.72, -h * 0.37);
  ctx.lineTo(0, -h * 0.9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export const EXTRA_HATS = {
  /** The Champion laurel (the arena's weekly top three): a golden laurel wreath round the head, a ruby in front. */
  champion(ctx, r) {
    ctx.save();
    const leaf = (x, y, angle, size) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 0.42, size, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };
    ctx.lineWidth = Math.max(1, r * 0.03);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const t = i / 4;
        const angle = Math.PI * (0.62 + 0.36 * t);
        const x = side * Math.cos(angle) * r * 0.78 * -1;
        const y = -Math.sin(angle) * r * 0.86 - r * 0.32;
        const g = ctx.createLinearGradient(x - r * 0.1, y - r * 0.1, x + r * 0.1, y + r * 0.1);
        g.addColorStop(0, '#FFE58A');
        g.addColorStop(1, '#E3A51E');
        ctx.fillStyle = g;
        ctx.strokeStyle = '#B97A12';
        leaf(x, y, side * (0.35 + t * 0.9), r * (0.17 - t * 0.02));
      }
    }
    // the ruby in front
    ctx.fillStyle = '#FF5C8A';
    ctx.strokeStyle = '#C13A64';
    ctx.beginPath();
    ctx.arc(0, -r * 1.12, r * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath();
    ctx.arc(-r * 0.035, -r * 1.15, r * 0.035, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
  // ---- Season: Snow ----
  earmuffs(ctx, r) {
    ctx.save();
    edge(ctx, r, '#D96A8C', 0.04);
    ctx.lineWidth = Math.max(2, r * 0.13);
    ctx.strokeStyle = '#D96A8C';
    ctx.beginPath();
    ctx.arc(0, -r * 0.18, r * 0.9, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    ctx.lineWidth = Math.max(1, r * 0.07);
    ctx.strokeStyle = '#FF9CBC';
    ctx.stroke();
    for (const sx of [-1, 1]) {
      const cx = sx * r * 0.9;
      const cy = -r * 0.32;
      // A fluffy muff: a ring of puffs round a soft middle.
      ctx.fillStyle = '#FFFFFF';
      edge(ctx, r, '#E7D3DD', 0.03);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU;
        circle(ctx, cx + Math.cos(a) * r * 0.17, cy + Math.sin(a) * r * 0.17, r * 0.11);
        ctx.fill();
        ctx.stroke();
      }
      circle(ctx, cx, cy, r * 0.2);
      ctx.fill();
      ctx.fillStyle = '#FFE3EE';
      circle(ctx, cx + sx * r * 0.02, cy + r * 0.02, r * 0.12);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      circle(ctx, cx - r * 0.05, cy - r * 0.06, r * 0.04);
      ctx.fill();
    }
    ctx.restore();
  },
  antlers(ctx, r) {
    ctx.save();
    for (const sx of [-1, 1]) {
      const x0 = sx * r * 0.3;
      const y0 = -r * 0.86;
      edge(ctx, r, '#7A4E2E', 0.15);
      const branch = () => {
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(x0 + sx * r * 0.05, y0 - r * 0.35, x0 + sx * r * 0.28, y0 - r * 0.6);
        ctx.moveTo(x0 + sx * r * 0.06, y0 - r * 0.28);
        ctx.quadraticCurveTo(x0 - sx * r * 0.02, y0 - r * 0.45, x0 - sx * r * 0.04, y0 - r * 0.58);
        ctx.moveTo(x0 + sx * r * 0.16, y0 - r * 0.47);
        ctx.quadraticCurveTo(x0 + sx * r * 0.32, y0 - r * 0.42, x0 + sx * r * 0.4, y0 - r * 0.32);
        ctx.stroke();
      };
      branch();
      edge(ctx, r, '#B9845A', 0.09);
      branch();
    }
    // A tiny bell on a green bow at the front.
    ctx.fillStyle = '#5FB86B';
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(sx * r * 0.1, -r * 0.92, r * 0.1, r * 0.055, sx * 0.4, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = '#F2484B';
    edge(ctx, r, '#B82E35', 0.03);
    ctx.beginPath();
    ctx.moveTo(-r * 0.09, -r * 0.8);
    ctx.quadraticCurveTo(-r * 0.1, -r * 0.95, 0, -r * 0.96);
    ctx.quadraticCurveTo(r * 0.1, -r * 0.95, r * 0.09, -r * 0.8);
    ctx.quadraticCurveTo(r * 0.13, -r * 0.76, 0, -r * 0.75);
    ctx.quadraticCurveTo(-r * 0.13, -r * 0.76, -r * 0.09, -r * 0.8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFC531';
    circle(ctx, 0, -r * 0.73, r * 0.035);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    circle(ctx, -r * 0.035, -r * 0.88, r * 0.022);
    ctx.fill();
    ctx.restore();
  },
  icecrown(ctx, r) {
    ctx.save();
    ctx.shadowColor = 'rgba(140,215,255,0.9)';
    ctx.shadowBlur = r * 0.35;
    // Crystals from the sides in to the tall middle one.
    const spikes = [
      [-0.5, 0.1, 0.34, -0.45],
      [0.5, 0.1, 0.34, 0.45],
      [-0.36, 0.11, 0.5, -0.25],
      [0.36, 0.11, 0.5, 0.25],
      [-0.18, 0.12, 0.6, -0.1],
      [0.18, 0.12, 0.6, 0.1],
      [0, 0.15, 0.8, 0],
    ];
    for (const [x, w, h, tilt] of spikes) crystal(ctx, r, r * x, -r * 0.86, r * w, r * h, tilt);
    ctx.shadowColor = 'transparent';
    // A frosted band with ice gems.
    ctx.fillStyle = '#E4F6FF';
    edge(ctx, r, '#5FA8D6', 0.03);
    ctx.beginPath();
    ctx.roundRect(-r * 0.58, -r * 0.94, r * 1.16, r * 0.16, r * 0.08);
    ctx.fill();
    ctx.stroke();
    for (const [x, c] of [[-0.34, '#8FD3FF'], [0, '#C7B8FF'], [0.34, '#8FD3FF']]) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(r * x, -r * 0.93);
      ctx.lineTo(r * (x + 0.06), -r * 0.86);
      ctx.lineTo(r * x, -r * 0.79);
      ctx.lineTo(r * (x - 0.06), -r * 0.86);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = 'rgba(255,255,255,0.9)';
    ctx.shadowBlur = r * 0.15;
    twinkle(ctx, r * 0.3, -r * 1.48, r * 0.1);
    twinkle(ctx, -r * 0.62, -r * 1.22, r * 0.07);
    twinkle(ctx, r * 0.68, -r * 1.1, r * 0.06);
    ctx.restore();
  },

  // ---- Season: Bloom ----
  daisies(ctx, r) {
    ctx.save();
    edge(ctx, r, '#5FA84E', 0.05);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.88, Math.PI * 1.16, Math.PI * 1.84);
    ctx.stroke();
    ctx.fillStyle = '#7ED957';
    for (const a of [1.26, 1.5, 1.74]) {
      const t = Math.PI * a;
      ctx.beginPath();
      ctx.ellipse(Math.cos(t) * r * 0.9, Math.sin(t) * r * 0.9, r * 0.1, r * 0.045, t + 0.9, 0, TAU);
      ctx.fill();
    }
    const n = 5;
    for (let i = 0; i < n; i++) {
      const t = Math.PI * (1.18 + (0.64 * i) / (n - 1));
      const big = i === 2 ? 1.2 : 1;
      daisy(ctx, r, Math.cos(t) * r * 0.88, Math.sin(t) * r * 0.88, r * 0.17 * big);
    }
    ctx.restore();
  },
  ladybug(ctx, r) {
    ctx.save();
    ctx.translate(r * 0.1, -r * 0.92);
    ctx.rotate(0.12);
    const s = r * 0.4;
    // Legs and antennae first, under the shell.
    edge(ctx, r, '#3A2A3E', 0.035);
    for (const sx of [-1, 1])
      for (const dy of [-0.05, 0.12]) {
        ctx.beginPath();
        ctx.moveTo(sx * s * 0.6, -s * dy);
        ctx.lineTo(sx * s * 1.05, s * (0.12 - dy * 0.6));
        ctx.stroke();
      }
    ctx.fillStyle = '#3A2A3E';
    ctx.beginPath();
    ctx.ellipse(-s * 0.95, -s * 0.22, s * 0.36, s * 0.3, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-s * 1.15, -s * 0.4);
    ctx.quadraticCurveTo(-s * 1.3, -s * 0.8, -s * 1.5, -s * 0.78);
    ctx.moveTo(-s * 1.0, -s * 0.45);
    ctx.quadraticCurveTo(-s * 1.0, -s * 0.85, -s * 0.85, -s * 0.95);
    ctx.stroke();
    circle(ctx, -s * 1.5, -s * 0.78, s * 0.08);
    ctx.fill();
    circle(ctx, -s * 0.85, -s * 0.95, s * 0.08);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    circle(ctx, -s * 1.08, -s * 0.28, s * 0.09);
    ctx.fill();
    // The red shell, its split and spots.
    ctx.fillStyle = '#F2484B';
    edge(ctx, r, '#B82E35', 0.035);
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.85, s * 0.68, 0, Math.PI, 0);
    ctx.quadraticCurveTo(0, s * 0.14, -s * 0.85, 0);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.66);
    ctx.lineTo(0, s * 0.06);
    ctx.stroke();
    ctx.fillStyle = '#3A2A3E';
    for (const [x, y, d] of [[-0.45, -0.3, 0.14], [0.42, -0.34, 0.14], [-0.22, -0.55, 0.09], [0.25, -0.1, 0.1], [-0.6, -0.05, 0.08]]) {
      circle(ctx, s * x, s * y, s * d);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.ellipse(-s * 0.3, -s * 0.5, s * 0.16, s * 0.07, -0.5, 0, TAU);
    ctx.fill();
    ctx.restore();
  },
  petalcrown(ctx, r) {
    ctx.save();
    ctx.shadowColor = 'rgba(255,160,190,0.7)';
    ctx.shadowBlur = r * 0.25;
    // Back row of peach petals, front row of pink, fanning out from the head.
    const row = (n, spread, len, wid, fill, deep, baseY) => {
      for (let i = 0; i < n; i++) {
        const a = -spread / 2 + (spread * i) / (n - 1);
        ctx.save();
        ctx.translate(Math.sin(a) * r * 0.5, baseY);
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-wid, -len * 0.3, -wid * 0.8, -len * 0.9, 0, -len);
        ctx.bezierCurveTo(wid * 0.8, -len * 0.9, wid, -len * 0.3, 0, 0);
        ctx.fillStyle = fill;
        ctx.fill();
        edge(ctx, r, deep, 0.03);
        ctx.stroke();
        ctx.restore();
      }
    };
    row(6, 1.9, r * 0.6, r * 0.2, '#FFC6A0', '#E8936A', -r * 0.8);
    ctx.shadowColor = 'transparent';
    row(5, 1.5, r * 0.5, r * 0.19, '#FF9CC6', '#E0679A', -r * 0.82);
    // A band of little pearls holds the petals.
    ctx.fillStyle = '#FFE7A8';
    edge(ctx, r, '#E0A94A', 0.025);
    for (let i = 0; i < 7; i++) {
      const x = -r * 0.48 + (r * 0.96 * i) / 6;
      circle(ctx, x, -r * 0.86 + Math.abs(x / r) * r * 0.12, r * 0.065);
      ctx.fill();
      ctx.stroke();
    }
    // A flower in the middle.
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU - Math.PI / 2;
      circle(ctx, Math.cos(a) * r * 0.09, -r * 1.12 + Math.sin(a) * r * 0.09, r * 0.08);
      ctx.fill();
    }
    ctx.fillStyle = '#FFC531';
    circle(ctx, 0, -r * 1.12, r * 0.065);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    twinkle(ctx, -r * 0.58, -r * 1.36, r * 0.07);
    twinkle(ctx, r * 0.62, -r * 1.3, r * 0.08);
    ctx.restore();
  },

  // ---- Season: Sunny ----
  sunhat(ctx, r) {
    ctx.save();
    const straw = '#F2D08A';
    const deep = '#C99A4A';
    ctx.fillStyle = straw;
    edge(ctx, r, deep, 0.035);
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.82, r * 1.0, r * 0.2, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.46, -r * 0.84);
    ctx.bezierCurveTo(-r * 0.5, -r * 1.4, r * 0.5, -r * 1.4, r * 0.46, -r * 0.84);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Woven straw lines on the brim.
    ctx.strokeStyle = 'rgba(201,154,74,0.55)';
    ctx.lineWidth = Math.max(0.6, r * 0.02);
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.82, r * 0.78, r * 0.13, 0, 0, Math.PI);
    ctx.stroke();
    for (const y of [-1.15, -1.02]) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.44, r * y);
      ctx.quadraticCurveTo(0, r * (y - 0.04), r * 0.44, r * y);
      ctx.stroke();
    }
    // The ribbon with its tails and a flower.
    ctx.fillStyle = '#FF8FA8';
    edge(ctx, r, '#D9607E', 0.03);
    ctx.beginPath();
    ctx.moveTo(-r * 0.47, -r * 0.86);
    ctx.quadraticCurveTo(0, -r * 0.8, r * 0.47, -r * 0.86);
    ctx.lineTo(r * 0.465, -r * 0.98);
    ctx.quadraticCurveTo(0, -r * 0.92, -r * 0.465, -r * 0.98);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      circle(ctx, r * 0.3 + Math.cos(a) * r * 0.07, -r * 0.92 + Math.sin(a) * r * 0.07, r * 0.065);
      ctx.fill();
    }
    ctx.fillStyle = '#FFC531';
    circle(ctx, r * 0.3, -r * 0.92, r * 0.05);
    ctx.fill();
    ctx.restore();
  },
  snorkel(ctx, r) {
    ctx.save();
    // The tube up the side first, so the strap sits over it.
    edge(ctx, r, '#3BA6A0', 0.13);
    ctx.beginPath();
    ctx.moveTo(r * 0.66, -r * 0.58);
    ctx.quadraticCurveTo(r * 0.88, -r * 0.62, r * 0.86, -r * 1.0);
    ctx.lineTo(r * 0.82, -r * 1.42);
    ctx.stroke();
    edge(ctx, r, '#63D3C8', 0.075);
    ctx.stroke();
    ctx.fillStyle = '#FF8A5C';
    edge(ctx, r, '#D9603A', 0.03);
    ctx.beginPath();
    ctx.roundRect(r * 0.72, -r * 1.56, r * 0.2, r * 0.18, r * 0.06);
    ctx.fill();
    ctx.stroke();
    // The strap round the head.
    edge(ctx, r, '#2F8F8A', 0.09);
    ctx.beginPath();
    ctx.moveTo(-r * 0.92, -r * 0.42);
    ctx.quadraticCurveTo(0, -r * 0.66, r * 0.92, -r * 0.42);
    ctx.stroke();
    // The mask, pushed up on the forehead.
    ctx.fillStyle = '#FF8A5C';
    edge(ctx, r, '#D9603A', 0.035);
    ctx.beginPath();
    ctx.roundRect(-r * 0.5, -r * 0.84, r * 1.0, r * 0.42, r * 0.17);
    ctx.fill();
    ctx.stroke();
    const glass = ctx.createLinearGradient(0, -r * 0.78, 0, -r * 0.48);
    glass.addColorStop(0, '#E8FBFF');
    glass.addColorStop(1, '#8EDBEA');
    ctx.fillStyle = glass;
    edge(ctx, r, '#5DB7C7', 0.025);
    ctx.beginPath();
    ctx.roundRect(-r * 0.42, -r * 0.77, r * 0.84, r * 0.28, r * 0.12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.moveTo(-r * 0.3, -r * 0.52);
    ctx.lineTo(-r * 0.14, -r * 0.74);
    ctx.lineTo(-r * 0.04, -r * 0.74);
    ctx.lineTo(-r * 0.2, -r * 0.52);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },
  sunburst(ctx, r) {
    ctx.save();
    const cy = -r * 0.92;
    ctx.shadowColor = 'rgba(255,190,50,0.85)';
    ctx.shadowBlur = r * 0.35;
    // Rays: long and short in turn, fanning over the top of the head.
    const n = 11;
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (1.08 + (0.84 * i) / (n - 1));
      const long = i % 2 === 0;
      const len = r * (long ? 0.62 : 0.42);
      const w = r * (long ? 0.11 : 0.085);
      const c = Math.cos(a);
      const s = Math.sin(a);
      ctx.beginPath();
      ctx.moveTo(c * r * 0.2 - s * w, cy + s * r * 0.2 + c * w);
      ctx.lineTo(c * (r * 0.2 + len), cy + s * (r * 0.2 + len));
      ctx.lineTo(c * r * 0.2 + s * w, cy + s * r * 0.2 - c * w);
      ctx.closePath();
      ctx.fillStyle = long ? '#FFC531' : '#FFA63D';
      ctx.fill();
      edge(ctx, r, long ? '#E0951A' : '#E07D1A', 0.025);
      ctx.stroke();
    }
    ctx.shadowColor = 'transparent';
    // The sun itself, with a sleepy smile.
    const g = ctx.createRadialGradient(-r * 0.06, cy - r * 0.08, r * 0.02, 0, cy, r * 0.3);
    g.addColorStop(0, '#FFF3B0');
    g.addColorStop(1, '#FFC531');
    ctx.fillStyle = g;
    edge(ctx, r, '#E0951A', 0.035);
    circle(ctx, 0, cy, r * 0.27);
    ctx.fill();
    ctx.stroke();
    edge(ctx, r, '#B8701A', 0.03);
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(sx * r * 0.09, cy - r * 0.02, r * 0.04, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, cy + r * 0.04, r * 0.07, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,120,90,0.5)';
    for (const sx of [-1, 1]) {
      circle(ctx, sx * r * 0.16, cy + r * 0.07, r * 0.04);
      ctx.fill();
    }
    ctx.restore();
  },

  // ---- Season: Harvest ----
  witch(ctx, r) {
    ctx.save();
    const fill = '#8E63C9';
    const deep = '#6A43A3';
    ctx.fillStyle = fill;
    edge(ctx, r, deep, 0.035);
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.84, r * 0.8, r * 0.16, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    // A bendy cone, its tip flopping to one side.
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, -r * 0.86);
    ctx.quadraticCurveTo(-r * 0.28, -r * 1.35, -r * 0.05, -r * 1.6);
    ctx.quadraticCurveTo(r * 0.2, -r * 1.85, r * 0.52, -r * 1.62);
    ctx.quadraticCurveTo(r * 0.22, -r * 1.55, r * 0.18, -r * 1.35);
    ctx.quadraticCurveTo(r * 0.24, -r * 1.05, r * 0.42, -r * 0.86);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // A little star dangling from the tip.
    ctx.fillStyle = '#FFC531';
    edge(ctx, r, '#E0951A', 0.025);
    starPath(ctx, r * 0.56, -r * 1.58, r * 0.1, r * 0.045);
    ctx.fill();
    ctx.stroke();
    // The orange band and a gold buckle.
    ctx.fillStyle = '#FF9F45';
    edge(ctx, r, '#D9742A', 0.03);
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, -r * 0.88);
    ctx.quadraticCurveTo(0, -r * 0.82, r * 0.42, -r * 0.88);
    ctx.lineTo(r * 0.38, -r * 1.02);
    ctx.quadraticCurveTo(0, -r * 0.96, -r * 0.38, -r * 1.02);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#FFD45E';
    ctx.lineWidth = Math.max(1.2, r * 0.045);
    ctx.beginPath();
    ctx.roundRect(-r * 0.1, -r * 1.02, r * 0.2, r * 0.16, r * 0.03);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.16, -r * 1.25, r * 0.04, r * 0.12, 0.25, 0, TAU);
    ctx.fill();
    ctx.restore();
  },
  leaf(ctx, r) {
    ctx.save();
    // A big maple leaf lying over the head, stem curling up.
    const pts = [];
    const lobes = [
      [0, 1.0],
      [0.32, 0.55],
      [0.55, 0.9],
      [0.78, 0.45],
      [1.0, 0.62],
    ];
    ctx.translate(0, -r * 0.86);
    ctx.scale(1, 0.62);
    for (const side of [1, -1]) {
      const list = side === 1 ? lobes : [...lobes].reverse();
      for (const [t, d] of list) {
        const a = -Math.PI / 2 + side * t * Math.PI * 0.62;
        pts.push([Math.cos(a) * r * 0.78 * d, Math.sin(a) * r * 0.78 * d + r * 0.1]);
      }
    }
    const g = ctx.createLinearGradient(-r * 0.7, 0, r * 0.7, 0);
    g.addColorStop(0, '#FF9F45');
    g.addColorStop(0.55, '#F57A3D');
    g.addColorStop(1, '#E85A3A');
    ctx.fillStyle = g;
    edge(ctx, r, '#B9452A', 0.04);
    ctx.beginPath();
    ctx.moveTo(0, r * 0.32);
    for (let i = 0; i < pts.length; i++) {
      const [x, y] = pts[i];
      const [px, py] = i === 0 ? [0, r * 0.32] : pts[i - 1];
      // Each lobe tip gets a softly scalloped edge leading to it.
      ctx.quadraticCurveTo((px + x) / 2 * 0.72, (py + y) / 2 * 0.72 + r * 0.04, x, y);
    }
    ctx.quadraticCurveTo(pts[pts.length - 1][0] * 0.4, r * 0.3, 0, r * 0.32);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(185,69,42,0.7)';
    ctx.lineWidth = Math.max(0.8, r * 0.03);
    for (const [t, d] of lobes) {
      for (const side of [1, -1]) {
        if (t === 0 && side === -1) continue;
        const a = -Math.PI / 2 + side * t * Math.PI * 0.62;
        ctx.beginPath();
        ctx.moveTo(0, r * 0.25);
        ctx.lineTo(Math.cos(a) * r * 0.62 * d, Math.sin(a) * r * 0.62 * d + r * 0.1);
        ctx.stroke();
      }
    }
    ctx.restore();
    ctx.save();
    edge(ctx, r, '#8A4A2A', 0.06);
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.0);
    ctx.quadraticCurveTo(r * 0.02, -r * 1.26, r * 0.16, -r * 1.32);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.3, -r * 1.04, r * 0.12, r * 0.04, -0.3, 0, TAU);
    ctx.fill();
    ctx.restore();
  },
  acorncrown(ctx, r) {
    ctx.save();
    ctx.shadowColor = 'rgba(255,190,80,0.7)';
    ctx.shadowBlur = r * 0.25;
    // Oak leaves fanning behind, acorns standing in front.
    for (const [x, tilt, fill, deep] of [
      [-0.48, -0.9, '#C7A13A', '#94742A'],
      [-0.26, -0.45, '#E07A3A', '#B0552A'],
      [0.26, 0.45, '#E07A3A', '#B0552A'],
      [0.48, 0.9, '#C7A13A', '#94742A'],
      [0, 0, '#8FB04A', '#647F30'],
    ])
      oakLeaf(ctx, r, r * x, -r * 0.86, r * 0.42, tilt, fill, deep);
    ctx.shadowColor = 'transparent';
    // A golden band.
    const g = ctx.createLinearGradient(0, -r * 0.98, 0, -r * 0.8);
    g.addColorStop(0, '#FFE58A');
    g.addColorStop(1, '#E8A92A');
    ctx.fillStyle = g;
    edge(ctx, r, '#B8801A', 0.03);
    ctx.beginPath();
    ctx.roundRect(-r * 0.56, -r * 0.96, r * 1.12, r * 0.16, r * 0.08);
    ctx.fill();
    ctx.stroke();
    acorn(ctx, r, -r * 0.34, -r * 1.12, r * 0.24, -0.25);
    acorn(ctx, r, r * 0.34, -r * 1.12, r * 0.24, 0.25);
    acorn(ctx, r, 0, -r * 1.24, r * 0.3, 0);
    ctx.fillStyle = '#FFFFFF';
    twinkle(ctx, -r * 0.6, -r * 1.42, r * 0.07);
    twinkle(ctx, r * 0.55, -r * 1.55, r * 0.08);
    ctx.restore();
  },

  // ---- Shop hats ----
  // ---- The December calendar (calendar.js) ----
  santa(ctx, r) {
    ctx.save();
    // The red cap flops over to one side, with a white pom-pom at the tip.
    ctx.fillStyle = '#E8414B';
    edge(ctx, r, '#A92A36', 0.04);
    ctx.beginPath();
    ctx.moveTo(-r * 0.62, -r * 0.86);
    ctx.quadraticCurveTo(-r * 0.4, -r * 1.75, r * 0.2, -r * 1.62);
    ctx.quadraticCurveTo(r * 0.62, -r * 1.55, r * 0.78, -r * 1.12);
    ctx.quadraticCurveTo(r * 0.5, -r * 1.3, r * 0.45, -r * 1.02);
    ctx.lineTo(r * 0.62, -r * 0.86);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.2, -r * 1.35, r * 0.14, r * 0.07, -0.5, 0, TAU);
    ctx.fill();
    // The fluffy white brim.
    ctx.fillStyle = '#FFFFFF';
    edge(ctx, r, '#E2D6DC', 0.03);
    ctx.beginPath();
    ctx.roundRect(-r * 0.72, -r * 1.0, r * 1.44, r * 0.26, r * 0.13);
    ctx.fill();
    ctx.stroke();
    for (const x of [-0.5, -0.2, 0.1, 0.4]) {
      ctx.fillStyle = 'rgba(226,214,220,0.8)';
      circle(ctx, r * x, -r * 0.87, r * 0.035);
      ctx.fill();
    }
    ctx.fillStyle = '#FFFFFF';
    edge(ctx, r, '#E2D6DC', 0.03);
    circle(ctx, r * 0.8, -r * 1.08, r * 0.15);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  },
  dreidel(ctx, r) {
    ctx.save();
    // A little spinning top standing on the head, tilted, with its letter and a gold handle.
    ctx.translate(r * 0.08, -r * 1.2);
    ctx.rotate(0.18);
    ctx.fillStyle = '#4F8FE0';
    edge(ctx, r, '#2E5FA8', 0.04);
    ctx.beginPath();
    ctx.moveTo(-r * 0.34, -r * 0.26);
    ctx.lineTo(r * 0.34, -r * 0.26);
    ctx.lineTo(r * 0.34, r * 0.06);
    ctx.quadraticCurveTo(r * 0.3, r * 0.2, 0, r * 0.36);
    ctx.quadraticCurveTo(-r * 0.3, r * 0.2, -r * 0.34, r * 0.06);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(-r * 0.28, -r * 0.22, r * 0.1, r * 0.3);
    // The letter (a gold "nun").
    ctx.strokeStyle = '#FFD45E';
    ctx.lineWidth = Math.max(1.2, r * 0.07);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.06, -r * 0.14);
    ctx.lineTo(r * 0.06, -r * 0.14);
    ctx.lineTo(r * 0.06, r * 0.04);
    ctx.lineTo(-r * 0.06, r * 0.04);
    ctx.stroke();
    // The handle on top.
    ctx.fillStyle = '#FFD45E';
    edge(ctx, r, '#C9962A', 0.03);
    ctx.beginPath();
    ctx.roundRect(-r * 0.07, -r * 0.5, r * 0.14, r * 0.26, r * 0.05);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  },
  chef(ctx, r) {
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    edge(ctx, r, '#D9D0E0', 0.04);
    // The puffy top: three puffs and a middle one.
    for (const [x, y, d] of [[-0.3, -1.3, 0.3], [0.3, -1.3, 0.3], [0, -1.48, 0.33]]) {
      circle(ctx, r * x, r * y, r * d);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.roundRect(-r * 0.46, -r * 1.34, r * 0.92, r * 0.4, r * 0.06);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(-r * 0.5, -r * 1.02, r * 1.0, r * 0.22, r * 0.07);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(200,190,210,0.7)';
    ctx.lineWidth = Math.max(0.8, r * 0.025);
    for (const x of [-0.22, 0, 0.22]) {
      ctx.beginPath();
      ctx.moveTo(r * x, -r * 1.06);
      ctx.lineTo(r * x * 1.1, -r * 1.3);
      ctx.stroke();
    }
    ctx.restore();
  },
  cowboy(ctx, r) {
    ctx.save();
    const fill = '#C98B52';
    const deep = '#94603A';
    ctx.fillStyle = fill;
    edge(ctx, r, deep, 0.04);
    // The brim, turned up at both sides.
    ctx.beginPath();
    ctx.moveTo(-r * 0.98, -r * 1.04);
    ctx.quadraticCurveTo(-r * 0.85, -r * 0.8, -r * 0.4, -r * 0.8);
    ctx.quadraticCurveTo(0, -r * 0.76, r * 0.4, -r * 0.8);
    ctx.quadraticCurveTo(r * 0.85, -r * 0.8, r * 0.98, -r * 1.04);
    ctx.quadraticCurveTo(r * 0.75, -r * 0.88, r * 0.4, -r * 0.92);
    ctx.lineTo(-r * 0.4, -r * 0.92);
    ctx.quadraticCurveTo(-r * 0.75, -r * 0.88, -r * 0.98, -r * 1.04);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // The crown with a dent on top.
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, -r * 0.9);
    ctx.quadraticCurveTo(-r * 0.48, -r * 1.3, -r * 0.3, -r * 1.42);
    ctx.quadraticCurveTo(-r * 0.12, -r * 1.36, 0, -r * 1.3);
    ctx.quadraticCurveTo(r * 0.12, -r * 1.36, r * 0.3, -r * 1.42);
    ctx.quadraticCurveTo(r * 0.48, -r * 1.3, r * 0.42, -r * 0.9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7A4A2A';
    ctx.beginPath();
    ctx.moveTo(-r * 0.44, -r * 0.94);
    ctx.lineTo(r * 0.44, -r * 0.94);
    ctx.lineTo(r * 0.45, -r * 1.06);
    ctx.lineTo(-r * 0.45, -r * 1.06);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFC531';
    edge(ctx, r, '#D69A12', 0.02);
    starPath(ctx, 0, -r * 1.0, r * 0.09, r * 0.04);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.24, -r * 1.22, r * 0.05, r * 0.12, 0.2, 0, TAU);
    ctx.fill();
    ctx.restore();
  },
  beret(ctx, r) {
    ctx.save();
    ctx.translate(-r * 0.08, -r * 0.88);
    ctx.rotate(-0.18);
    ctx.fillStyle = '#E8566A';
    edge(ctx, r, '#B93A4E', 0.04);
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.1, r * 0.66, r * 0.26, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#C9425A';
    ctx.beginPath();
    ctx.roundRect(-r * 0.46, r * 0.02, r * 0.92, r * 0.1, r * 0.05);
    ctx.fill();
    ctx.fillStyle = '#E8566A';
    ctx.beginPath();
    ctx.roundRect(-r * 0.03, -r * 0.46, r * 0.06, r * 0.14, r * 0.03);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.28, -r * 0.2, r * 0.18, r * 0.06, -0.15, 0, TAU);
    ctx.fill();
    ctx.restore();
  },
  headphones(ctx, r) {
    ctx.save();
    // The band over the head.
    edge(ctx, r, '#3E9C8E', 0.16);
    ctx.beginPath();
    ctx.arc(0, -r * 0.12, r * 0.98, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
    edge(ctx, r, '#5FC9B8', 0.09);
    ctx.stroke();
    // Cups at the sides with soft cushions.
    for (const sx of [-1, 1]) {
      ctx.fillStyle = '#FFFFFF';
      edge(ctx, r, '#D9D0E0', 0.03);
      ctx.beginPath();
      ctx.roundRect(sx * r * 0.92 - r * 0.1, -r * 0.46, r * 0.2, r * 0.56, r * 0.1);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FF8FA8';
      edge(ctx, r, '#D9607E', 0.035);
      ctx.beginPath();
      ctx.roundRect(sx * r * 1.02 - r * 0.13, -r * 0.5, r * 0.26, r * 0.64, r * 0.13);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      circle(ctx, sx * r * 1.02, -r * 0.18, r * 0.06);
      ctx.fill();
    }
    ctx.restore();
  },
  propeller(ctx, r) {
    ctx.save();
    // A four-color beanie.
    const colors = ['#FF6B6B', '#FFD45E', '#5FC9B8', '#FF9F45'];
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.66);
      ctx.arc(0, -r * 0.66, r * 0.6, Math.PI + (i * Math.PI) / 4, Math.PI + ((i + 1) * Math.PI) / 4);
      ctx.closePath();
      ctx.fillStyle = colors[i];
      ctx.fill();
    }
    edge(ctx, r, '#C9504E', 0.035);
    ctx.beginPath();
    ctx.arc(0, -r * 0.66, r * 0.6, Math.PI, 0);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = '#5A8FD9';
    edge(ctx, r, '#3E6BB0', 0.03);
    ctx.beginPath();
    ctx.roundRect(-r * 0.64, -r * 0.76, r * 1.28, r * 0.15, r * 0.07);
    ctx.fill();
    ctx.stroke();
    // The stalk and the propeller.
    edge(ctx, r, '#8A8FA8', 0.06);
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.24);
    ctx.lineTo(0, -r * 1.44);
    ctx.stroke();
    for (const [sx, c, d] of [[-1, '#FF6B6B', '#C9504E'], [1, '#5FC9B8', '#3E9C8E']]) {
      ctx.fillStyle = c;
      edge(ctx, r, d, 0.03);
      ctx.beginPath();
      ctx.ellipse(sx * r * 0.26, -r * 1.46 + sx * r * 0.03, r * 0.27, r * 0.08, sx * 0.12, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#FFD45E';
    edge(ctx, r, '#E0A92A', 0.03);
    circle(ctx, 0, -r * 1.46, r * 0.07);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  },
  viking(ctx, r) {
    ctx.save();
    // Little round horns curling up from the sides.
    for (const sx of [-1, 1]) {
      ctx.fillStyle = '#FFF1D6';
      edge(ctx, r, '#C9A46A', 0.04);
      ctx.beginPath();
      ctx.moveTo(sx * r * 0.42, -r * 0.84);
      ctx.bezierCurveTo(sx * r * 0.95, -r * 0.8, sx * r * 0.98, -r * 1.2, sx * r * 0.8, -r * 1.42);
      ctx.bezierCurveTo(sx * r * 0.76, -r * 1.2, sx * r * 0.66, -r * 1.08, sx * r * 0.44, -r * 1.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(201,164,106,0.75)';
      ctx.lineWidth = Math.max(0.8, r * 0.03);
      for (const [x1, y1, x2, y2] of [[0.6, -0.86, 0.58, -1.08], [0.74, -0.9, 0.7, -1.12], [0.84, -1.02, 0.77, -1.2]]) {
        ctx.beginPath();
        ctx.moveTo(sx * r * x1, r * y1);
        ctx.lineTo(sx * r * x2, r * y2);
        ctx.stroke();
      }
    }
    // The helmet dome.
    const g = ctx.createLinearGradient(0, -r * 1.36, 0, -r * 0.8);
    g.addColorStop(0, '#E6EBF2');
    g.addColorStop(1, '#AEB8C8');
    ctx.fillStyle = g;
    edge(ctx, r, '#7F8AA0', 0.04);
    ctx.beginPath();
    ctx.arc(0, -r * 0.8, r * 0.56, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFC531';
    edge(ctx, r, '#D69A12', 0.03);
    ctx.beginPath();
    ctx.roundRect(-r * 0.6, -r * 0.92, r * 1.2, r * 0.16, r * 0.06);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-r * 0.07, -r * 1.36, r * 0.14, r * 0.46, r * 0.05);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF3B0';
    for (const x of [-0.42, -0.22, 0.22, 0.42]) {
      circle(ctx, r * x, -r * 0.84, r * 0.035);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.3, -r * 1.1, r * 0.06, r * 0.13, 0.5, 0, TAU);
    ctx.fill();
    ctx.restore();
  },
  catears(ctx, r) {
    ctx.save();
    for (const sx of [-1, 1]) {
      ctx.save();
      ctx.translate(sx * r * 0.42, -r * 0.8);
      ctx.rotate(sx * 0.32);
      ctx.fillStyle = '#5A4766';
      edge(ctx, r, '#3E2F4A', 0.04);
      ctx.beginPath();
      ctx.moveTo(-r * 0.26, 0);
      ctx.quadraticCurveTo(-r * 0.2, -r * 0.36, -r * 0.03, -r * 0.5);
      ctx.quadraticCurveTo(r * 0.03, -r * 0.53, r * 0.06, -r * 0.48);
      ctx.quadraticCurveTo(r * 0.22, -r * 0.3, r * 0.26, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFB3CF';
      ctx.beginPath();
      ctx.moveTo(-r * 0.15, -r * 0.04);
      ctx.quadraticCurveTo(-r * 0.1, -r * 0.28, 0, -r * 0.38);
      ctx.quadraticCurveTo(r * 0.12, -r * 0.24, r * 0.15, -r * 0.04);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // The headband the ears sit on.
    edge(ctx, r, '#3E2F4A', 0.1);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.9, Math.PI * 1.2, Math.PI * 1.8);
    ctx.stroke();
    edge(ctx, r, '#5A4766', 0.05);
    ctx.stroke();
    ctx.restore();
  },
  froghat(ctx, r) {
    ctx.save();
    const fill = '#7ED36A';
    const deep = '#4E9F3D';
    // Eyes on top, then the head-shaped hat.
    for (const sx of [-1, 1]) {
      ctx.fillStyle = fill;
      edge(ctx, r, deep, 0.04);
      circle(ctx, sx * r * 0.3, -r * 1.24, r * 0.22);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-r * 0.64, -r * 0.78);
    ctx.bezierCurveTo(-r * 0.66, -r * 1.22, r * 0.66, -r * 1.22, r * 0.64, -r * 0.78);
    ctx.quadraticCurveTo(0, -r * 0.7, -r * 0.64, -r * 0.78);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.stroke();
    for (const sx of [-1, 1]) {
      ctx.fillStyle = '#FFFFFF';
      circle(ctx, sx * r * 0.3, -r * 1.26, r * 0.14);
      ctx.fill();
      ctx.fillStyle = '#2A1D3A';
      circle(ctx, sx * r * 0.3 + r * 0.02, -r * 1.25, r * 0.08);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      circle(ctx, sx * r * 0.3 - r * 0.01, -r * 1.29, r * 0.03);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,110,150,0.55)';
      ctx.beginPath();
      ctx.ellipse(sx * r * 0.38, -r * 0.92, r * 0.08, r * 0.045, 0, 0, TAU);
      ctx.fill();
    }
    edge(ctx, r, '#2F6B28', 0.035);
    ctx.beginPath();
    ctx.moveTo(-r * 0.22, -r * 0.98);
    ctx.quadraticCurveTo(0, -r * 0.86, r * 0.22, -r * 0.98);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.4, -r * 1.02, r * 0.08, r * 0.04, -0.4, 0, TAU);
    ctx.fill();
    ctx.restore();
  },
  unicorn(ctx, r) {
    ctx.save();
    // The mane: curls in soft pastels falling down one side.
    for (const [x, y, d, c, e] of [
      [0.22, -0.92, 0.17, '#FF9CC6', '#E0679A'],
      [0.44, -0.8, 0.16, '#C9A8FF', '#9A78D9'],
      [0.62, -0.62, 0.15, '#8FE0C9', '#4FB89C'],
      [0.76, -0.4, 0.13, '#FFD45E', '#E0A92A'],
      [0.04, -0.98, 0.14, '#C9A8FF', '#9A78D9'],
    ]) {
      ctx.fillStyle = c;
      edge(ctx, r, e, 0.03);
      circle(ctx, r * x, r * y, r * d);
      ctx.fill();
      ctx.stroke();
    }
    // The horn, spiralled, leaning a little.
    ctx.translate(-r * 0.12, -r * 0.88);
    ctx.rotate(-0.12);
    const g = ctx.createLinearGradient(-r * 0.12, 0, r * 0.12, 0);
    g.addColorStop(0, '#FFF6D6');
    g.addColorStop(1, '#FFD45E');
    ctx.fillStyle = g;
    edge(ctx, r, '#E0A92A', 0.035);
    ctx.beginPath();
    ctx.moveTo(-r * 0.13, 0);
    ctx.quadraticCurveTo(-r * 0.06, -r * 0.4, 0, -r * 0.66);
    ctx.quadraticCurveTo(r * 0.06, -r * 0.4, r * 0.13, 0);
    ctx.quadraticCurveTo(0, r * 0.04, -r * 0.13, 0);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = Math.max(0.8, r * 0.025);
    for (const t of [0.18, 0.34, 0.5]) {
      const w = r * 0.13 * (1 - t * 1.25);
      ctx.beginPath();
      ctx.moveTo(-w, -r * 0.66 * t + r * 0.03);
      ctx.lineTo(w, -r * 0.66 * t - r * 0.04);
      ctx.stroke();
    }
    ctx.restore();
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    twinkle(ctx, -r * 0.42, -r * 1.42, r * 0.08);
    ctx.restore();
  },
  graduation(ctx, r) {
    ctx.save();
    const fill = '#3A3550';
    const deep = '#262236';
    // The cap under the board.
    ctx.fillStyle = fill;
    edge(ctx, r, deep, 0.035);
    ctx.beginPath();
    ctx.moveTo(-r * 0.46, -r * 0.82);
    ctx.lineTo(-r * 0.42, -r * 1.08);
    ctx.lineTo(r * 0.42, -r * 1.08);
    ctx.lineTo(r * 0.46, -r * 0.82);
    ctx.quadraticCurveTo(0, -r * 0.74, -r * 0.46, -r * 0.82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // The flat board, seen a little from above.
    ctx.fillStyle = '#4A4466';
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.36);
    ctx.lineTo(r * 0.82, -r * 1.14);
    ctx.lineTo(0, -r * 0.94);
    ctx.lineTo(-r * 0.82, -r * 1.14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Its tassel.
    ctx.strokeStyle = '#FFC531';
    ctx.lineWidth = Math.max(1, r * 0.035);
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.15);
    ctx.lineTo(r * 0.5, -r * 1.06);
    ctx.lineTo(r * 0.56, -r * 0.72);
    ctx.stroke();
    ctx.fillStyle = '#FFC531';
    edge(ctx, r, '#D69A12', 0.025);
    circle(ctx, 0, -r * 1.15, r * 0.06);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(r * 0.52, -r * 0.76);
    ctx.lineTo(r * 0.6, -r * 0.76);
    ctx.lineTo(r * 0.64, -r * 0.5);
    ctx.lineTo(r * 0.48, -r * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  },
  flowerpot(ctx, r) {
    ctx.save();
    // The sprout first, so the pot's rim sits over its stem.
    edge(ctx, r, '#4E9F3D', 0.06);
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.2);
    ctx.quadraticCurveTo(r * 0.04, -r * 1.42, 0, -r * 1.6);
    ctx.stroke();
    for (const sx of [-1, 1]) {
      ctx.fillStyle = '#7ED957';
      edge(ctx, r, '#4E9F3D', 0.03);
      ctx.beginPath();
      ctx.ellipse(sx * r * 0.17, -r * 1.44 - (sx > 0 ? r * 0.06 : 0), r * 0.17, r * 0.085, sx * -0.5, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#FF8FA8';
    edge(ctx, r, '#D9607E', 0.03);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      circle(ctx, Math.cos(a) * r * 0.07, -r * 1.64 + Math.sin(a) * r * 0.07, r * 0.065);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#FFD45E';
    circle(ctx, 0, -r * 1.64, r * 0.05);
    ctx.fill();
    // The pot.
    ctx.fillStyle = '#E0855A';
    edge(ctx, r, '#B05E3A', 0.035);
    ctx.beginPath();
    ctx.moveTo(-r * 0.24, -r * 1.08);
    ctx.lineTo(-r * 0.18, -r * 0.84);
    ctx.quadraticCurveTo(0, -r * 0.8, r * 0.18, -r * 0.84);
    ctx.lineTo(r * 0.24, -r * 1.08);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EE9A6E';
    ctx.beginPath();
    ctx.roundRect(-r * 0.3, -r * 1.22, r * 0.6, r * 0.15, r * 0.05);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(-r * 0.16, -r * 1.04, r * 0.06, r * 0.14);
    ctx.restore();
  },
  antenna(ctx, r) {
    ctx.save();
    for (const [sx, c, d] of [[-1, '#9BE85A', '#5FB02A'], [1, '#FF8FC4', '#D95A98']]) {
      edge(ctx, r, '#6FA84E', 0.06);
      ctx.beginPath();
      ctx.moveTo(sx * r * 0.2, -r * 0.9);
      ctx.quadraticCurveTo(sx * r * 0.18, -r * 1.25, sx * r * 0.44, -r * 1.42);
      ctx.stroke();
      ctx.save();
      ctx.shadowColor = c;
      ctx.shadowBlur = r * 0.25;
      ctx.fillStyle = c;
      edge(ctx, r, d, 0.035);
      circle(ctx, sx * r * 0.46, -r * 1.48, r * 0.13);
      ctx.fill();
      ctx.restore();
      edge(ctx, r, d, 0.035);
      circle(ctx, sx * r * 0.46, -r * 1.48, r * 0.13);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      circle(ctx, sx * r * 0.46 - r * 0.045, -r * 1.53, r * 0.04);
      ctx.fill();
    }
    ctx.fillStyle = '#B8C2D6';
    edge(ctx, r, '#8A95AE', 0.03);
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(sx * r * 0.2, -r * 0.9, r * 0.09, r * 0.05, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  },
};

export const EXTRA_FACES = {
  // ---- The December calendar ----
  carrotnose(ctx, ex, er, fy) {
    // A snowman's carrot nose between the eyes and the mouth, big enough to read at a glance.
    const y = fy + er * 0.6;
    ctx.fillStyle = '#FF8A2A';
    ctx.strokeStyle = '#B9551A';
    ctx.lineWidth = Math.max(1, er * 0.2);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-er * 0.2, y - er * 0.55);
    ctx.quadraticCurveTo(er * 1.8, y - er * 0.2, er * 2.9, y + er * 0.15);
    ctx.quadraticCurveTo(er * 1.7, y + er * 0.35, -er * 0.2, y + er * 0.5);
    ctx.quadraticCurveTo(-er * 0.6, y, -er * 0.2, y - er * 0.55);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(185,85,26,0.75)';
    for (const x of [0.7, 1.4]) {
      ctx.beginPath();
      ctx.moveTo(er * x, y - er * 0.3);
      ctx.lineTo(er * (x + 0.15), y + er * 0.12);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(er * 0.5, y - er * 0.25, er * 0.45, er * 0.1, -0.1, 0, Math.PI * 2);
    ctx.fill();
  },
  // ---- Season ----
  rosy(ctx, ex, er, fy) {
    for (const sx of [-1, 1]) {
      const cx = sx * (ex + er * 1.25);
      const cy = fy + er * 1.4;
      ctx.fillStyle = 'rgba(255,85,125,0.55)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, er * 1.1, er * 0.8, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      circle(ctx, cx - er * 0.38, cy - er * 0.25, er * 0.22);
      ctx.fill();
    }
  },
  hearteyes(ctx, ex, er, fy) {
    for (const sx of [-1, 1]) {
      const cx = sx * ex;
      const cy = fy - er * 0.15;
      heartPath(ctx, cx, cy, er * 1.75);
      ctx.fillStyle = '#FF4F8B';
      ctx.fill();
      ctx.strokeStyle = '#D92E6A';
      ctx.lineWidth = Math.max(0.8, er * 0.16);
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.ellipse(cx - er * 0.6, cy - er * 0.42, er * 0.32, er * 0.2, -0.6, 0, TAU);
      ctx.fill();
    }
  },
  starfreckles(ctx, ex, er, fy) {
    ctx.fillStyle = '#FFC531';
    ctx.strokeStyle = '#D69A12';
    ctx.lineWidth = Math.max(0.6, er * 0.1);
    ctx.lineJoin = 'round';
    for (const sx of [-1, 1])
      for (const [x, y, s] of [[1.0, 0.55, 0.55], [ex / er + 0.9, 1.35, 0.5], [ex / er + 2.0, 0.95, 0.45]]) {
        starPath(ctx, sx * er * x, fy + er * y, er * s, er * s * 0.45, 5, sx * 0.2);
        ctx.fill();
        ctx.stroke();
      }
  },
  catnose(ctx, ex, er, fy, ink) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(1, er * 0.32);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // An ω mouth wide enough to take in the smile under it.
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(sx * er * 0.48, fy + er * 1.0, er * 0.48, 0.05 * Math.PI, 0.95 * Math.PI);
      ctx.stroke();
    }
    ctx.fillStyle = '#FF8FB1';
    ctx.strokeStyle = '#D95A86';
    ctx.lineWidth = Math.max(0.6, er * 0.12);
    ctx.beginPath();
    ctx.moveTo(-er * 0.4, fy + er * 0.5);
    ctx.quadraticCurveTo(0, fy + er * 0.38, er * 0.4, fy + er * 0.5);
    ctx.quadraticCurveTo(er * 0.1, fy + er * 0.98, 0, fy + er * 1.0);
    ctx.quadraticCurveTo(-er * 0.1, fy + er * 0.98, -er * 0.4, fy + er * 0.5);
    ctx.fill();
    ctx.stroke();
  },

  // ---- Shop ----
  mustache(ctx, ex, er, fy) {
    const y = fy + er * 1.0;
    ctx.fillStyle = '#5A3A2E';
    ctx.strokeStyle = '#5A3A2E';
    ctx.lineCap = 'round';
    for (const sx of [-1, 1]) {
      // A plump lobe out to the side, then a curl rolling up at its end.
      ctx.beginPath();
      ctx.moveTo(0, y - er * 0.25);
      ctx.bezierCurveTo(sx * er * 0.6, y - er * 0.75, sx * er * 1.7, y - er * 0.45, sx * er * 2.1, y - er * 0.05);
      ctx.bezierCurveTo(sx * er * 1.6, y + er * 0.5, sx * er * 0.6, y + er * 0.55, 0, y + er * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = Math.max(1, er * 0.32);
      ctx.beginPath();
      ctx.moveTo(sx * er * 1.95, y);
      ctx.bezierCurveTo(sx * er * 2.6, y - er * 0.1, sx * er * 2.75, y - er * 0.75, sx * er * 2.35, y - er * 0.85);
      ctx.bezierCurveTo(sx * er * 2.05, y - er * 0.9, sx * er * 1.95, y - er * 0.55, sx * er * 2.2, y - er * 0.45);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(sx * er * 0.95, y - er * 0.28, er * 0.4, er * 0.1, sx * -0.15, 0, TAU);
      ctx.fill();
    }
  },
  monocle(ctx, ex, er, fy) {
    const cx = ex;
    const cy = fy;
    const rad = er * 1.65;
    ctx.strokeStyle = '#D69A12';
    ctx.lineWidth = Math.max(0.8, er * 0.12);
    ctx.lineCap = 'round';
    // The chain, swinging down from the rim.
    ctx.setLineDash([er * 0.18, er * 0.22]);
    ctx.beginPath();
    ctx.moveTo(cx + rad * 0.7, cy + rad * 0.7);
    ctx.quadraticCurveTo(cx + er * 2.6, fy + er * 4.2, cx + er * 1.0, fy + er * 4.6);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    circle(ctx, cx, cy, rad);
    ctx.fill();
    ctx.strokeStyle = '#D69A12';
    ctx.lineWidth = Math.max(1.2, er * 0.32);
    ctx.stroke();
    ctx.strokeStyle = '#FFD45E';
    ctx.lineWidth = Math.max(0.6, er * 0.16);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = Math.max(0.6, er * 0.14);
    ctx.beginPath();
    ctx.arc(cx, cy, rad * 0.72, Math.PI * 1.1, Math.PI * 1.4);
    ctx.stroke();
  },
  bandage(ctx, ex, er, fy) {
    ctx.save();
    ctx.translate(-(ex + er * 1.35), fy + er * 1.45);
    ctx.rotate(-0.45);
    ctx.fillStyle = '#F6CFA6';
    ctx.strokeStyle = '#D9A47A';
    ctx.lineWidth = Math.max(0.6, er * 0.12);
    ctx.beginPath();
    ctx.roundRect(-er * 1.25, -er * 0.42, er * 2.5, er * 0.84, er * 0.4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FBE6D0';
    ctx.beginPath();
    ctx.roundRect(-er * 0.42, -er * 0.3, er * 0.84, er * 0.6, er * 0.12);
    ctx.fill();
    ctx.fillStyle = '#D9A47A';
    for (const sx of [-1, 1])
      for (const dy of [-0.14, 0.14]) {
        circle(ctx, sx * er * 0.82, er * dy, er * 0.07);
        ctx.fill();
      }
    ctx.restore();
  },
  roundglasses(ctx, ex, er, fy, ink) {
    const rad = er * 1.6;
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(0.9, er * 0.2);
    ctx.lineCap = 'round';
    for (const sx of [-1, 1]) {
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      circle(ctx, sx * ex, fy, rad);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(sx * (ex + rad), fy - er * 0.2);
      ctx.lineTo(sx * (ex + rad + er * 0.9), fy - er * 0.5);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-(ex - rad), fy - er * 0.25);
    ctx.quadraticCurveTo(0, fy - er * 0.75, ex - rad, fy - er * 0.25);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = Math.max(0.6, er * 0.14);
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(sx * ex, fy, rad * 0.72, Math.PI * 1.15, Math.PI * 1.4);
      ctx.stroke();
    }
  },
  heartcheeks(ctx, ex, er, fy) {
    for (const sx of [-1, 1]) {
      const cx = sx * (ex + er * 1.3);
      const cy = fy + er * 1.35;
      heartPath(ctx, cx, cy, er * 1.0);
      ctx.fillStyle = '#FF6F9C';
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      circle(ctx, cx - er * 0.4, cy - er * 0.25, er * 0.17);
      ctx.fill();
    }
  },
  stareyes(ctx, ex, er, fy) {
    ctx.fillStyle = '#FFD45E';
    ctx.strokeStyle = '#FFF6C8';
    ctx.lineWidth = Math.max(0.5, er * 0.08);
    ctx.lineJoin = 'round';
    for (const sx of [-1, 1]) {
      starPath(ctx, sx * ex + er * 0.05, fy + er * 0.1, er * 0.72, er * 0.32);
      ctx.fill();
      ctx.stroke();
    }
  },
};

/** Ten slime colors each, Drip to King. */
export const EXTRA_PALETTES = {
  // The December calendar: Hanukkah's blue, white, silver and gold; Christmas red, green and gold.
  hanukkah: ['#EAF2FF', '#C9DCFF', '#A6C4FA', '#7FA8F0', '#DDE3EE', '#5F8FE8', '#B8C2D6', '#4A78D6', '#FFE08A', '#F5C542'],
  holly: ['#FFE4E4', '#FF9E9E', '#9EDC9A', '#FF6B6B', '#66C27A', '#F2C14E', '#E8414B', '#3FA45F', '#C8263A', '#FFD45E'],
  // Season
  frost: ['#E6F7FF', '#C4EBFF', '#A3DDFA', '#B9C8FF', '#D6C4FF', '#8FD0F0', '#A6E8E4', '#7FB8F0', '#B3A8F5', '#7FE0FF'],
  meadow: ['#E8F7C4', '#C9EE9A', '#FFE58A', '#FFC4D6', '#A6E07A', '#F7D2F0', '#7FCF6A', '#FFB37A', '#5FBF7F', '#FF8FA8'],
  tropical: ['#FFF0A0', '#FFD06A', '#8FF0C8', '#FF9F7A', '#5FE0C0', '#FFB0D0', '#B4E85A', '#FF7F8A', '#3FCFB0', '#FF9F3A'],
  harvest: ['#FFE8B8', '#FFD08A', '#F7B864', '#E8A55A', '#D9C26A', '#F2965A', '#C9A96B', '#E07A5A', '#B8C45A', '#E8B830'],
  // Shop
  mint: ['#E4FFF4', '#C6F8E6', '#A8F0D8', '#8AE6C9', '#6EDABA', '#B8F0A8', '#56CCAB', '#9FE0D0', '#44BE9E', '#7FF0C0'],
  peach: ['#FFE8DA', '#FFCBAE', '#FFA987', '#FFD9A8', '#FF8F72', '#FFBFA0', '#F7A06A', '#FFB0B0', '#F28468', '#FFA65C'],
  berry: ['#FFE0EE', '#FFC0DC', '#F5A0C8', '#E88AC0', '#D980C8', '#FF8FB0', '#C775C9', '#F27AA0', '#B86AC2', '#E8508A'],
  lava: ['#FFE6A0', '#FFD070', '#FFB650', '#FF9C48', '#FF8248', '#FF6E4A', '#F2604E', '#E8A040', '#E05A5A', '#FFC23A'],
  honey: ['#FFF7D6', '#FFEDB0', '#FFE28A', '#FFD666', '#FFC94A', '#F7D080', '#F2B83A', '#E8C060', '#E0A530', '#FFB020'],
  coral: ['#FFE2DC', '#FFBFB2', '#FF9E8E', '#FFCFA8', '#FF7F74', '#FFB2B8', '#F56A6A', '#FFA584', '#E85A6E', '#FF5E78'],
  lilac: ['#F6EEFF', '#EADCFF', '#DDC8FF', '#D0B6FF', '#C4A6FA', '#E3B8F5', '#B898F0', '#D6A8E8', '#A98AE8', '#C77EF0'],
  jungle: ['#E2F5B0', '#C5EA80', '#A8DC62', '#8CCB56', '#74BD5C', '#C9D45A', '#5FB06A', '#A6C870', '#4CA878', '#E8C24A'],
  bubblegum: ['#FFE8F6', '#FFD0EC', '#FFB8E2', '#FFA2DA', '#FF8FD2', '#FFC0F0', '#F57FCC', '#FFAAC8', '#E870C8', '#FF6FB8'],
  seaglass: ['#E4F7F2', '#C8EEE6', '#ACE3DA', '#93D6CE', '#B4E0C8', '#7FC9C4', '#C8E6B8', '#6CBCB8', '#9ED4D8', '#5FC4A8'],
  moonlight: ['#F4F2FF', '#E2E0F5', '#D0D2EE', '#C0C8E8', '#D8CCE8', '#B0BCE0', '#E8E0C8', '#A6B2DA', '#C4B8E0', '#F2E6A8'],
  cocoa: ['#F7E8D8', '#EED6BE', '#E5C4A4', '#DCB28C', '#D3A078', '#E8C090', '#C99068', '#D8A878', '#BF8460', '#E8B060'],
  rainbow: ['#FF8A8A', '#FFAE6A', '#FFD95E', '#C2E85A', '#7EDB7A', '#5ED6C0', '#6EC8F5', '#8FA8FF', '#C29AFF', '#FF8FCF'],
};


