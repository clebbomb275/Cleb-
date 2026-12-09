import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
const URL = process.env.URL || 'http://localhost:4173/';
const OUT = process.env.OUT || '.';
const run = async (vp, tag, shots) => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: vp, deviceScaleFactor: 1 });
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await pg.goto(URL); await pg.evaluate(() => localStorage.clear()); await pg.reload();
  const click = async sel => { await pg.locator(sel).first().click(); await pg.waitForTimeout(60); };
  if (shots) await pg.screenshot({ path: `${OUT}/${tag}-title.png` });
  await click('[data-act=teams]'); await click('[data-act=pickTeam]');
  for (let i = 0; i < 3; i++) {
    if (shots && i === 0) await pg.screenshot({ path: `${OUT}/${tag}-draft.png`, fullPage: true });
    await click('[data-act=draft]');
    if (await pg.locator('.sheet').count()) { if (shots) await pg.screenshot({ path: `${OUT}/${tag}-place.png` }); await click('.sheet [data-act=draft]'); }
  }
  if (shots) await pg.screenshot({ path: `${OUT}/${tag}-pregame.png`, fullPage: true });
  await click('[data-act=playBall]');
  let n = 0, shotMid = false; const t0 = Date.now();
  while (Date.now() - t0 < 240000) { n++;
    if (await pg.locator('[data-act=endGame]').count()) break;
    const play = pg.locator('[data-act=play]:not([disabled])');
    if (await play.count()) {
      if (shots && !shotMid && n > 8) { await pg.screenshot({ path: `${OUT}/${tag}-game.png`, fullPage: true }); shotMid = true; }
      const hand = pg.locator('.gcard:not([disabled])'); const k = await hand.count();
      if (k > 1 && n % 3 === 0) await hand.nth(1).click();
      await pg.locator('[data-act=play]').click().catch(() => {});
    }
    await pg.waitForTimeout(150);
  }
  if (shots) await pg.screenshot({ path: `${OUT}/${tag}-final.png` });
  console.error(tag, 'loop', n, 'ms', Date.now() - t0, await pg.locator('.score').first().innerText().catch(() => '?'));
  await click('[data-act=endGame]');
  if (shots) await pg.screenshot({ path: `${OUT}/${tag}-results.png`, fullPage: true });
  await click('[data-act=afterResults]');
  const office = await pg.locator('h2:has-text("Front office")').count();
  if (shots && office) await pg.screenshot({ path: `${OUT}/${tag}-office.png`, fullPage: true });
  const dump = await pg.evaluate(() => { const r = JSON.parse(localStorage.getItem("dd-run") || "{}"); return Object.values(r.players || {}).filter(p => p.levelUps).map(p => [p.id, p.xp, p.level, p.levelUps]); }); console.error(tag, JSON.stringify(dump));
  const overflow = await pg.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  await b.close();
  return { tag, steps: n, office: !!office, overflow, errs };
};
const res = [await run({ width: 390, height: 844 }, 'phone', true), await run({ width: 360, height: 740 }, 'small', false), await run({ width: 1280, height: 800 }, 'desk', true)];
console.log(JSON.stringify(res, null, 1));
if (res.some(r => r.errs.length || r.overflow || !r.office)) process.exit(1);
