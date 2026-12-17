const { chromium } = require('playwright');
const S = __dirname;
const shots = [
  ['1-play', 'g-Classic.png', 'Drop. Merge.<br>Grow the King!', 'Squishy slime puzzle fun', 0],
  ['2-home', 's-home.png', 'Cute slimes,<br>no ads', 'Just tap Play and relax', 0],
  ['3-starry', 'g-Starry.png', 'Play inside<br>Starry Night', 'A painted sky that swirls', 0],
  ['4-gift', 's-gift.png', 'A gift<br>every day', 'Open a chest full of coins', 0],
  ['5-jars', 's-jars.png', '19 magical jars', 'Honey, space, snow and more', 0],
  ['6-shop', 's-shop.png', 'Dress up<br>your slimes', 'New looks every week', 0],
];
(async () => {
  const b = await chromium.launch();
  const go = async (w, h, params, out) => {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.goto('file://' + S + '/compose.html?' + new URLSearchParams({ w, h, ...params }));
    await p.waitForLoadState('networkidle'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    await p.screenshot({ path: out }); await p.close();
  };
  require('fs').mkdirSync(S + '/out/screenshots-6.9', { recursive: true }); require('fs').mkdirSync(S + '/out/screenshots-6.3', { recursive: true });
  for (const [name, img, t, s, mascot] of shots) {
    const params = { mode: 'shot', img, t, s, ...(mascot ? { mascot: 1 } : {}) };
    await go(1320, 2868, params, `${S}/out/screenshots-6.9/${name}.png`);
    await go(1206, 2622, params, `${S}/out/screenshots-6.3/${name}.png`);
  }
  await go(3840, 1646, { mode: 'header' }, `${S}/out/header-3840x1646.png`);
  await go(3840, 2560, { mode: 'search' }, `${S}/out/search-results-3840x2560.png`);
  await b.close();
})();
