// Plays the whole game with a simple bot, to prove that every zone can be finished in time.
// Run: node tests/playthrough.js [screenshot folder]
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const shots = process.argv[2], b = await chromium.launch();
  const errs = [];
  let bad = 0;
  await Promise.all([[0, false], [0, true], [1, false], [1, true], [2, false], [2, true]].filter(c => !process.env.MISSION || c[0] === process.env.MISSION - 1).flatMap(c => Array(+process.env.RUNS || 1).fill(c)).map(async ([mission, hard]) => {
    const page = await b.newPage({ viewport: { width: 1180, height: 820 } });
    page.on('pageerror', e => errs.push(e.message));
    await page.addInitScript(() => { window.SPY_TEST = true; });
    await page.goto('file://' + path.resolve(__dirname, '../index.html')); await page.waitForTimeout(300);
    await page.evaluate(([m, h]) => { SPY.S.mission = m; SPY.prefs.hard = h; SPY.startMission(); }, [mission, hard]);
    let last = -1, res;
    for (let n = 0; n < 500; n++) {
      res = await page.evaluate(() => {
        const { S, input, step, tile } = SPY, log = [];
        for (let i = 0; i < 90 && S.mode !== 'win' && S.mode !== 'lose'; i++) {
          if (S.mode === 'play') {
            const p = S.p, tx = Math.floor((p.x + 5) / 16), fy = Math.floor((p.y + p.h + 2) / 16);
            const solid = (x, y) => [1, 4, 5, 6].includes(tile(x, y));
            const deep = x => { for (let y = fy; y < 14; y++) if (tile(x, y)) return false; return true; };
            let dir = 1, jump = false, fire = S.foes.some(e => Math.abs(e.x - p.x) < 170 && (e.x - p.x) * p.face > 0 && Math.abs(e.y - p.y) < 40);
            const want = S.items.filter(o => (['elf', 'cardR', 'cardB'].includes(o.type) && !o.free || o.type === 'intel' && !S.puz[o.puz].known) && Math.abs(o.x - p.x) < 260);
            const target = want[0];
            // Under a puzzle block that needs a bump: line up and jump straight up
            const under = o => { const d = o.x + 8 - p.x - 5; dir = Math.abs(d) < 3 ? 0 : Math.sign(d); if (!dir && p.ground) jump = true; };
            let puzzling = false;
            for (const id in S.puz) {
              const z = S.puz[id], bl = S.items.filter(o => o.type === 'block' && o.puz === id);
              if (z.solved || !z.known || z.kind === 'shield' || p.x < bl[0].x - 40 || p.x > bl[bl.length - 1].x + 90) continue;
              let k = z.state.findIndex((v, i) => v !== z.goal[i]);
              if (z.kind === 'lights') k = SPY.lampHint(z);
              under(bl[k]); puzzling = true;
            }
            const boss2 = S.fight && S.boss.type === 'boss2' && S.boss.hp > 0;
            const big = S.fight && ['crack', 'tank', 'zero'].includes(S.boss.type) && S.boss.hp > 0;
            fire = fire || S.items.some(o => o.type === 'mine' && (o.x - p.x) * p.face > 36 && (o.x - p.x) * p.face < 170 && Math.abs(o.y - p.y) < 40);
            if (big) {
              const e = S.boss, L = S.lv.arena, d = e.x + e.w / 2 - p.x - 5, ad = Math.abs(d);
              dir = ad < 75 ? -Math.sign(d) : ad > 130 ? Math.sign(d) : 0; fire = true;
              const ammo = S.items.find(o => ['ammo', 'gold', 'storm', 'cocoa'].includes(o.type) && (o.type === 'ammo' ? p.bombs < 2 : o.type === 'cocoa' ? p.hp < 4 : !p.power) && (o.x - p.x) * d < 0 | ad > 90);
              if (ammo && e.type !== 'crack') { dir = Math.abs(ammo.x - p.x) < 4 ? 0 : Math.sign(ammo.x - p.x); if (Math.abs(ammo.x - p.x) < 20 && ammo.y < p.y - 8) jump = true; }
              if (dir < 0 && p.x < L + 20 || dir > 0 && p.x > L + 445) { dir = Math.sign(d); jump = true; }
              if (e.state === 'dizzy') { dir = ad > 100 ? Math.sign(d) : 0; }
              if (!dir) p.face = Math.sign(d) || 1;
              if (Math.abs(e.vx) > 1.5 && ad < 62 && e.vx * d < 0 && e.y > 90) { jump = true; dir = Math.sign(d); }
              if (e.state === 'beam' && e.st < 40 && e.st > 30 || S.bad.some(o => Math.abs(o.x - p.x) < 32 && Math.abs(o.y - p.y) < 34) || S.items.some(o => o.type === 'mine' && o.fuse && Math.abs(o.x - p.x) < 40)) jump = true;
              if (p.bombs > 0 && S.t % 40 === 0 && ad < 120 && d * p.face > 0) input.bp = true;
            } else if (boss2) {
              const e = S.boss, d = e.x + 24 - p.x;
              if (e.state === 'stun') { dir = Math.abs(d) > 110 || (d > 0) !== (p.face > 0) ? Math.sign(d) : 0; fire = true; }
              else { const o = S.items.find(o => o.type === 'block' && !S.puz.shield.state[o.i]); if (o) { under(o); if (o.i === 1 && p.ground && p.y > 130) { const q = o.x - 20 - p.x; dir = Math.abs(q) < 8 ? 0 : Math.sign(q); jump = !dir; } } }
              if (p.ground && S.bad.some(b => Math.abs(b.x - p.x) < 24 && Math.abs(b.y - p.y) < 40)) dir = dir || 1;
            } else if (puzzling) { /* already decided */ }
            else if (S.fight && S.boss && S.boss.hp > 0) {
              const e = S.boss, d = e.x + 20 - p.x; dir = Math.abs(d) < 90 ? -Math.sign(d) : 0;
              const L = S.lv.arena; if (dir < 0 && p.x < L + 20 || dir > 0 && p.x > L + 440) { dir = Math.sign(d); jump = true; }
              if (!dir) p.face = Math.sign(d); fire = true;
              if (S.bad.some(o => Math.abs(o.x - p.x) < 34 && Math.abs(o.y - p.y) < 30)) jump = true;
            } else if (target && target.x + 9 < p.x && !(target.y > p.y + 40)) dir = -1;
            if (p.ground && !S.fight && !puzzling) {
              const near = S.items.some(o => o.type === 'hook' && Math.hypot(o.x - p.x, o.y - p.y) < 125 && (o.x - p.x) * (dir || 1) > -20);
              if (solid(tx + dir, fy - 1) || solid(tx + dir, fy - 2) || tile(tx + dir, fy - 1) === 3) jump = true;
              if (target && target.y < p.y - 8) for (let u = 2; u < 4; u++) if (tile(tx + 2, fy - u) === 2 || tile(tx + 1, fy - u) === 2) jump = true;
              if (deep(tx + dir) && !p.on) {
                let w = 1; while (w < 12 && deep(tx + dir * w)) w++;
                if (w > 6 && near) jump = true; else if (w > 6) { const m = S.items.find(o => o.type === 'mover' && o.x > p.x - 30 && o.x - p.x < 16); if (!m) dir = 0; } else jump = true;
              }
              if (p.on) { dir = 0; const edge = Math.ceil((p.on.x0 + p.on.span + 48) / 16); if (p.on.x + 48 > edge * 16 - 14) { dir = 1; if (p.x + 10 > p.on.x + 40) jump = true; } else if (p.x < p.on.x + 24) dir = 1; }
              const las = S.items.find(o => o.type === 'laser' && o.x > p.x && o.x - p.x < 34); if (las && (S.t + las.phase) % 170 < 85 || las && (S.t + las.phase) % 170 > 140) dir = 0;
              if (S.bad.some(o => Math.abs(o.x - p.x) < 26 && Math.abs(o.y - p.y) < 20)) jump = true;
            }
            const back = target && !puzzling && target.x + 9 < p.x ? -1 : 1;   // missed something? swing back for it
            if (p.hook) { const o = p.hook.o, a = back * Math.atan2(p.x - 1 - o.x, p.y - o.y - 6), w = back * p.hook.w; dir = back; if (a > .55 && w > 0 && w < .05 || a > .8 || (p.hang = (p.hang || 0) + 1) > 70) { input.jp = true; p.hang = 0; } }
            else if (!p.ground && !S.fight && p.vy > -2.5 && p.coy < 0 && !puzzling) {
              const o = SPY.hookNear(p), wall = [1, 2].some(k => solid(tx + back * k, fy - 1));
              if (o && (o.x - p.x) * back > -16 && (deep(tx + back) || deep(tx) || wall)) input.jp = true;
            }
            if (S.freed) { const o = S.items.find(o => o.type === 'cage' || o.type === 'exit'), d = o.x + 10 - p.x; dir = Math.abs(d) < 6 ? 0 : Math.sign(d); }
            input.l = dir < 0; input.r = dir > 0; input.f = fire;
            if (jump && p.ground) { input.jp = true; input.j = true; } else if (p.vy >= 0) input.j = false;
          }
          step();
        }
        SPY.draw();
        const p = S.p; return { mode: S.mode, zone: S.zone, x: p.x / 16 | 0, y: p.y | 0, w: S.lv.w, hp: p.hp, falls: S.falls, elves: S.elves, keys: Object.keys(S.keys) + '', time: S.time / 60 | 0, boss: S.boss && S.boss.hp };
      });
      if (shots && !hard && mission && n % 5 === 0) await page.screenshot({ path: `${shots}/p${String(n).padStart(3, 0)}.png` });
      if (res.zone !== last) { console.log(`mission ${mission + 1} ${hard ? 'hard' : 'normal'}`, JSON.stringify(res)); last = res.zone; }
      if (res.mode === 'win' || res.mode === 'lose') break;
    }
    console.log('END', `mission ${mission + 1} ${hard ? 'hard' : 'normal'}`, JSON.stringify(res)); if (res.mode !== 'win') bad = 1;
  }));
  if (errs.length) { console.log('ERRORS', errs); bad = 1; }
  await b.close(); process.exit(bad);
})();
