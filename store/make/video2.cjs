const { chromium } = require('playwright');
const fs = require('fs');
const OUT = __dirname;
const xs = [0.3, 0.7, 0.5, 0.2, 0.8, 0.45, 0.6, 0.35, 0.75, 0.25, 0.55, 0.65];
async function clip(b, name, before, act) {
  const ctx = await b.newContext({ viewport: { width: 443, height: 960 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript({ path: OUT + '/seed.js' });
  const p = await ctx.newPage();
  await p.goto('http://localhost:5300/'); await p.waitForTimeout(5000);
  await before(p);
  const cdp = await ctx.newCDPSession(p);
  const frames = [];
  cdp.on('Page.screencastFrame', (f) => { frames.push({ t: f.metadata.timestamp, data: f.data }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 886, maxHeight: 1920 });
  await act(p);
  await cdp.send('Page.stopScreencast');
  let list = '';
  frames.forEach((f, i) => {
    const file = `${OUT}/frames/${name}${String(i).padStart(5, '0')}.jpg`;
    fs.writeFileSync(file, Buffer.from(f.data, 'base64'));
    list += `file '${file}'\nduration ${(i + 1 < frames.length ? frames[i + 1].t - f.t : 1 / 30).toFixed(4)}\n`;
  });
  fs.writeFileSync(`${OUT}/${name}.txt`, list);
  console.log(name, frames.length, (frames.at(-1).t - frames[0].t).toFixed(1));
  await ctx.close();
}
const drops = async (p, n, gap, shift = 0) => { for (let i = 0; i < n; i++) { await p.touchscreen.tap(60 + 320 * xs[(i + shift) % xs.length], 400); await p.waitForTimeout(gap); } };
(async () => {
  const b = await chromium.launch();
  await clip(b, 'a', async () => {}, async (p) => {
    await p.waitForTimeout(1800);
    await p.getByRole('button', { name: /Play Classic/ }).first().tap(); await p.waitForTimeout(900);
    await drops(p, 30, 420); await p.waitForTimeout(700);
  });
  await clip(b, 'b', async (p) => { await p.locator('nav button, nav a').filter({ hasText: 'Jars' }).first().tap(); await p.waitForTimeout(1200); }, async (p) => {
    await p.waitForTimeout(500);
    await p.evaluate(() => {
      let e = [...document.querySelectorAll('*')].find((n) => n.textContent.trim() === 'Jelly jars' || n.textContent.trim() === 'JELLY JARS');
      let s = e; while (s && !(s.scrollHeight > s.clientHeight + 20 && /(auto|scroll)/.test(getComputedStyle(s).overflowY))) s = s.parentElement;
      (s || document.scrollingElement).scrollBy({ top: e.getBoundingClientRect().top - 90, behavior: 'smooth' });
    });
    await p.waitForTimeout(1600);
  });
  await clip(b, 'c', async (p) => {
    await p.locator('nav button, nav a').filter({ hasText: 'Jars' }).first().tap(); await p.waitForTimeout(800);
    await p.getByRole('button', { name: /Starry/ }).first().tap(); await p.waitForTimeout(600);
    await p.getByRole('button', { name: /Play Starry/ }).first().tap(); await p.waitForTimeout(1500);
  }, async (p) => { await drops(p, 22, 380, 3); await p.waitForTimeout(900); });
  await b.close();
})();
