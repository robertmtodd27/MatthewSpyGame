// Plays the whole game with a simple bot, to prove that every zone can be finished in time.
// Run: node tests/playthrough.js [screenshot folder]
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const shots = process.argv[2], b = await chromium.launch();
  const errs = [];
  let bad = 0;
  await Promise.all([false, true].map(async hard => {
    const page = await b.newPage({ viewport: { width: 1180, height: 820 } });
    page.on('pageerror', e => errs.push(e.message));
    await page.addInitScript(() => { window.SPY_TEST = true; });
    await page.goto('file://' + path.resolve(__dirname, '../index.html')); await page.waitForTimeout(300);
    await page.evaluate(h => { SPY.prefs.hard = h; SPY.startMission(); }, hard);
    let last = -1, res;
    for (let n = 0; n < 400; n++) {
      res = await page.evaluate(() => {
        const { S, input, step, tile } = SPY, log = [];
        for (let i = 0; i < 90 && S.mode !== 'win' && S.mode !== 'lose'; i++) {
          if (S.mode === 'play') {
            const p = S.p, tx = Math.floor((p.x + 5) / 16), fy = Math.floor((p.y + p.h + 2) / 16);
            const solid = (x, y) => [1, 4, 5].includes(tile(x, y));
            const deep = x => { for (let y = fy; y < 14; y++) if (tile(x, y)) return false; return true; };
            let dir = 1, jump = false, fire = S.foes.some(e => Math.abs(e.x - p.x) < 170 && (e.x - p.x) * p.face > 0 && Math.abs(e.y - p.y) < 40);
            const want = S.items.filter(o => ['elf', 'cardR', 'cardB'].includes(o.type) && !o.free && Math.abs(o.x - p.x) < 260);
            const target = want[0];
            if (S.fight && S.boss && S.boss.hp > 0) {
              const e = S.boss, d = e.x + 20 - p.x; dir = Math.abs(d) < 90 ? -Math.sign(d) : 0;
              const L = S.lv.arena; if (dir < 0 && p.x < L + 20 || dir > 0 && p.x > L + 440) { dir = Math.sign(d); jump = true; }
              if (!dir) p.face = Math.sign(d); fire = true;
              if (S.bad.some(o => Math.abs(o.x - p.x) < 34 && Math.abs(o.y - p.y) < 30)) jump = true;
            } else if (target && target.x < p.x - 20 && !(target.y > p.y + 8)) dir = -1;
            if (p.ground && !S.fight) {
              if (solid(tx + dir, fy - 1) || solid(tx + dir, fy - 2) || tile(tx + dir, fy - 1) === 3) jump = true;
              if (target && target.y < p.y - 8) for (let u = 2; u < 4; u++) if (tile(tx + 2, fy - u) === 2 || tile(tx + 1, fy - u) === 2) jump = true;
              if (deep(tx + dir) && !p.on) {
                let w = 1; while (w < 12 && deep(tx + dir * w)) w++;
                if (w > 6) { const m = S.items.find(o => o.type === 'mover' && o.x > p.x - 30 && o.x - p.x < 16); if (!m) dir = 0; } else jump = true;
              }
              if (p.on) { dir = 0; const edge = Math.ceil((p.on.x0 + p.on.span + 48) / 16); if (p.on.x + 48 > edge * 16 - 14) { dir = 1; if (p.x + 10 > p.on.x + 40) jump = true; } else if (p.x < p.on.x + 24) dir = 1; }
              const las = S.items.find(o => o.type === 'laser' && o.x > p.x && o.x - p.x < 34); if (las && (S.t + las.phase) % 170 < 85 || las && (S.t + las.phase) % 170 > 140) dir = 0;
              if (S.bad.some(o => Math.abs(o.x - p.x) < 26 && Math.abs(o.y - p.y) < 20)) jump = true;
            }
            input.l = dir < 0; input.r = dir > 0; input.f = fire;
            if (jump && p.ground) { input.jp = true; input.j = true; } else if (p.vy >= 0) input.j = false;
          }
          step();
        }
        SPY.draw();
        const p = S.p; return { mode: S.mode, zone: S.zone, x: p.x / 16 | 0, y: p.y | 0, w: S.lv.w, hp: p.hp, falls: S.falls, elves: S.elves, keys: Object.keys(S.keys) + '', time: S.time / 60 | 0, boss: S.boss && S.boss.hp };
      });
      if (shots && !hard && n % 5 === 0) await page.screenshot({ path: `${shots}/p${String(n).padStart(3, 0)}.png` });
      if (res.zone !== last) { console.log(hard ? 'hard' : 'normal', JSON.stringify(res)); last = res.zone; }
      if (res.mode === 'win' || res.mode === 'lose') break;
    }
    console.log('END', hard ? 'hard' : 'normal', JSON.stringify(res)); if (res.mode !== 'win') bad = 1;
  }));
  if (errs.length) { console.log('ERRORS', errs); bad = 1; }
  await b.close(); process.exit(bad);
})();
