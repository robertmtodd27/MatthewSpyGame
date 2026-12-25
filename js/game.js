// Agent Matthew: Save Christmas. Game loop, physics, enemies, drawing and touch controls.
{
const $ = id => document.getElementById(id);
const canvas = $('game'), g = canvas.getContext('2d');
const H = 216, CAM_Y = 8, TIME = 300 * 60;            // 5 minutes at 60 steps a second
const RUN = 1.7, JUMP = -5.2, GRAV = .22;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let W = 384;

const prefs = { hair: 0, skin: 0, hard: false, mute: false, best: 0, tag: 'MAT', board: null };
try { Object.assign(prefs, JSON.parse(localStorage.getItem('agent-matthew') || '{}')); } catch (e) { /* private mode */ }
const save = () => { try { localStorage.setItem('agent-matthew', JSON.stringify(prefs)); } catch (e) { /* private mode */ } };
if (!prefs.board || typeof prefs.board !== 'object') prefs.board = prefs.best ? { '0n': [{ n: 'MAT', t: prefs.best }] } : {};  // keep the record from the first version
if (!/^[A-Z]{3}$/.test(prefs.tag)) prefs.tag = 'MAT';
prefs.hair = HAIRS[prefs.hair] ? prefs.hair : 0; prefs.skin = SKINS[prefs.skin] ? prefs.skin : 0;

const S = { mode: 'intro', mission: 0, puz: {}, t: 0, zone: 0, time: TIME, gifts: 0, falls: 0, beaten: 0, lv: null, p: null, foes: [], shots: [], bad: [], items: [], bits: [], flakes: [], cam: 0, shake: 0, keys: {}, elves: 0, boss: null, msg: '', msgT: 0 };
const input = { l: false, r: false, j: false, f: false, jp: false };
let tiles = [], bgs = [];
const rnd = (a, b) => a + Math.random() * (b - a);
for (let i = 0; i < 70; i++) S.flakes.push({ x: Math.random() * 480, y: Math.random() * H, v: rnd(.3, .9), s: Math.random() < .3 ? 2 : 1 });

// ---------- Screens ----------
const SCREENS = ['title', 'brief', 'card', 'pause', 'lose', 'win', 'scores'];
function show(name) {
  for (const s of SCREENS) $(s).hidden = s !== name;
  $('pad').hidden = $('pauseBtn').hidden = S.mode !== 'play';
  releaseAll();
}
function go(mode, screen) { S.mode = mode; S.t = 0; show(screen); }
function toTitle() { go('title', 'title'); Sound.hurry = false; Sound.play('menu'); }

function startMission() {
  Object.assign(S, { time: TIME, gifts: 0, falls: 0, beaten: 0 });
  enterZone(MISSIONS[S.mission].first);
}
function enterZone(i) {
  S.zone = i;
  if (!tiles[i]) { tiles[i] = buildTiles(i); bgs[i] = buildBG(i); }
  const lv = S.lv = loadZone(i);
  S.foes = []; S.items = []; S.shots = []; S.bad = []; S.bits = []; S.keys = {}; S.elves = 0; S.boss = null; S.msgT = 0; S.cam = 0; S.fight = false; S.freed = false;
  S.puz = lv.puz; S.needs = ['cardR', 'cardB'].filter(k => lv.ents.some(e => e.type === k)); S.hookTips = 3;
  for (const e of lv.ents) spawn(e);
  S.p = { x: 40, y: 120, w: 10, h: 21, vx: 0, vy: 0, face: 1, ground: false, coy: 0, buf: 0, hp: 5, inv: 0, lock: 0, run: 0, shoot: 0, cool: 0, power: 0, on: null, hook: null, hookCd: 0, fling: 0, safe: { x: 40, y: 120 }, check: { x: 40, y: 120 } };
  $('cardName').textContent = ZONES[i].name; $('cardGoal').textContent = ZONES[i].goal;
  go('card', 'card'); Sound.play('zone', i);
}
const SIZE = { goon: [12, 18], nut: [12, 18], drone: [14, 11], boss: [40, 46], peng: [12, 14], boss2: [48, 34] };
function spawn(e) {
  const o = { ...e, t: Math.random() * 60 | 0 };
  if (SIZE[e.type]) {
    [o.w, o.h] = SIZE[e.type]; o.y = e.y - o.h; o.vx = 0; o.vy = 0; o.face = -1; o.flash = 0; o.home = o.x; o.homeY = o.y;
    o.hp = { goon: 1, nut: prefs.hard ? 3 : 2, drone: 1, peng: 1, boss: prefs.hard ? 30 : 20, boss2: prefs.hard ? 24 : 18 }[e.type]; o.max = o.hp;
    if (e.type === 'boss') { o.state = 'rest'; o.st = 60; S.boss = o; }
    if (e.type === 'boss2') { o.state = 'fly'; o.st = 120; o.hot = 0; S.boss = o; }
    S.foes.push(o); return;
  }
  const sz = { gift: [11, 10], cocoa: [11, 11], cane: [11, 11], cardR: [13, 9], cardB: [13, 9], elf: [18, 24], check: [10, 32], exit: [22, 36], door: [16, 64], laser: [6, 300], mover: [48, 8], cage: [30, 40], sign: [16, 18], hook: [12, 12], block: [16, 16], intel: [22, 26] }[e.type];
  [o.w, o.h] = sz; o.y = e.y - o.h;
  if (e.type === 'gift') o.skin = (e.x / 8 | 0) % 4;
  if (e.type === 'mover') { o.y = e.y; o.x0 = o.x; o.span = e.tx * 16; o.t = 0; o.dx = 0; }
  if (e.type === 'laser') o.x += 5;
  if (e.type === 'block') o.y = e.y;
  S.items.push(o);
}

// ---------- Helpers ----------
const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const tile = (tx, ty) => { const { w, grid } = S.lv; if (tx < 0 || tx >= w) return SOLID; if (ty >= ROWS) return 0; return grid[Math.max(0, ty)][tx]; };
const hard = t => t === SOLID || t === BELT_L || t === BELT_R;
const doorAt = b => S.items.find(d => d.type === 'door' && !d.open && hit(b, d));
function blocked(b) {
  for (let ty = Math.floor(b.y / 16); ty <= Math.floor((b.y + b.h - .01) / 16); ty++)
    for (let tx = Math.floor(b.x / 16); tx <= Math.floor((b.x + b.w - .01) / 16); tx++) if (hard(tile(tx, ty))) return true;
  return !!doorAt(b);
}
function moveX(o, dx) {
  o.x += dx; if (!dx || !blocked(o)) return false;
  o.x = dx > 0 ? Math.floor((o.x + o.w) / 16) * 16 - o.w : Math.floor(o.x / 16) * 16 + 16;
  return true;
}
// Returns the tile landed on, 'top' for a bumped head, or 0
function moveY(o, dy) {
  const foot = o.y + o.h; o.y += dy;
  if (dy < 0) { if (o.y > -40 && blocked(o)) { o.y = Math.floor(o.y / 16) * 16 + 16; return 'top'; } return 0; }
  const ty = Math.floor((o.y + o.h) / 16);
  let land = 0;
  for (let tx = Math.floor(o.x / 16); tx <= Math.floor((o.x + o.w - .01) / 16); tx++) {
    const t = tile(tx, ty);
    if (hard(t)) land = t; else if (t === PLAT && foot <= ty * 16 + .01 && !land) land = PLAT;
  }
  if (land) o.y = ty * 16 - o.h;
  return land;
}
function puff(x, y, col, n = 8, sp = 1.8) { for (let i = 0; i < n; i++) S.bits.push({ x, y, vx: rnd(-sp, sp), vy: rnd(-sp - .6, sp * .4), c: Array.isArray(col) ? col[i % col.length] : col, l: rnd(18, 38), s: Math.random() < .4 ? 3 : 2 }); }
function say(m, t = 110) { S.msg = m; S.msgT = t; }
const shake = n => { if (!calm) S.shake = n; };

function hurt(dir) {
  const p = S.p; if (p.inv > 0) return;
  p.hp--; p.inv = 100; p.lock = 12; p.vx = dir * 2; p.vy = -2.6; p.on = p.hook = null; Sound.fx('hurt'); shake(5);
  if (p.hp <= 0) {
    S.time = Math.max(1, S.time - 600); S.falls++; p.hp = 5; p.x = p.check.x; p.y = p.check.y; p.vx = p.vy = 0; p.inv = 150; p.safe = { ...p.check }; S.bad = [];
    if (S.boss && S.fight) { S.fight = false; Object.assign(S.boss, { x: S.boss.home, y: S.boss.homeY, vx: 0, vy: 0, state: S.boss.type === 'boss2' ? 'fly' : 'rest', st: 90, hot: 0 }); if (S.puz.shield) S.puz.shield.state = [0, 0]; }
    say('BACK TO THE FLAG! -10 SEC', 130);
  }
}
function beat(e) {
  e.dead = true; S.beaten++; Sound.fx('poof'); const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
  puff(cx, cy, e.type === 'goon' ? ['#fff', '#b9cdf0'] : ['#ffd34d', '#e0304a', '#fff'], 16, 2.4);
}

// ---------- One 1/60 s step ----------
function step() {
  S.t++;
  if (S.shake > 0) S.shake--;
  if (S.mode === 'intro') { if (S.t > 250) toTitle(); return; }
  if (S.mode === 'card') { if (S.t > 110) { go('play', null); } return; }
  if (S.mode === 'win') { stepWin(); return; }
  if (S.mode !== 'play') return;

  S.time--;
  if (S.time <= 0) return lose();
  if (S.time <= 1800 && S.time % 60 === 0) { Sound.fx('tock'); Sound.hurry = true; }
  if (S.time === 3600) say('ONE MINUTE LEFT!');
  if (S.msgT > 0) S.msgT--;
  stepItems(); stepPlayer(); stepFoes(); stepShots();
  S.bits = S.bits.filter(b => { b.x += b.vx; b.y += b.vy; b.vy += .09; return --b.l > 0; });
  const p = S.p, max = S.lv.w * 16 - W;
  const goal = S.fight ? Math.min(max, S.lv.arena + (480 - W) * Math.min(1, Math.max(0, (p.x - S.lv.arena - 60) / 360))) : Math.max(0, Math.min(max, p.x - W * .42 + p.face * 26));
  S.cam += (goal - S.cam) * .09;
}

function stepPlayer() {
  const p = S.p;
  if (p.hookCd > 0) p.hookCd--;
  if (p.inv > 0) p.inv--; if (p.cool > 0) p.cool--; if (p.shoot > 0) p.shoot--; if (p.power > 0) p.power--;
  const dir = p.lock > 0 ? 0 : (input.r ? 1 : 0) - (input.l ? 1 : 0);
  if (p.lock > 0) p.lock--;
  else if (dir) { const cap = p.fling ? 2.6 : RUN; p.vx = Math.max(-cap, Math.min(cap, p.vx + dir * .2)); p.face = dir; }
  else if (p.fling) p.vx *= .99;
  else p.vx = Math.abs(p.vx) < .18 ? 0 : p.vx - Math.sign(p.vx) * .18;
  p.run = dir && p.ground ? p.run + 1 : 0;

  // Grapple watch: tap jump in the air near a ring to swing, tap again to let go
  if (p.ground) p.fling = 0;
  if (p.hook) { if (input.jp) { input.jp = false; letGo(p, dir); } else { swing(p, dir); fire(p); return; } }
  else if (input.jp && !p.ground && p.coy <= 1 && p.lock === 0) { const o = hookNear(p); if (o) { input.jp = false; grab(p, o); return; } }

  // Forgiving jumps: works just before landing and just after leaving a ledge
  if (input.jp) { p.buf = 9; input.jp = false; }
  p.coy = p.ground ? 8 : p.coy - 1;
  if (p.buf > 0) { p.buf--; if (p.coy > 0) { p.vy = JUMP; p.coy = 0; p.buf = 0; p.ground = false; p.on = null; Sound.fx('jump'); puff(p.x + 5, p.y + p.h, '#fff', 4, 1); } }
  if (!input.j && p.vy < -2 && p.lock === 0 && !p.fling) p.vy += .3;
  p.vy = Math.min(5, p.vy + GRAV);

  if (p.on) { moveX(p, p.on.dx); }
  if (moveX(p, p.vx)) p.vx = 0;
  const foot = p.y + p.h, land = moveY(p, p.vy);
  p.ground = false; p.on = null;
  if (land === 'top') { p.vy = 0; bump(p); }
  else if (land) {
    p.vy = 0; p.ground = true;
    if (land === BELT_R) moveX(p, .7); if (land === BELT_L) moveX(p, -.55);
    const tx = Math.floor((p.x + 5) / 16), ty = Math.floor((p.y + p.h) / 16);
    if (tile(tx, ty) && [-1, 0, 1].every(d => hard(tile(tx + d, ty)) && tile(tx + d, ty - 1) !== SPIKE) && !S.items.some(i => i.type === 'laser' && Math.abs(i.x - p.x) < 24)) p.safe = { x: tx * 16 + 3, y: p.y };
  } else if (p.vy >= 0) for (const m of S.items) if (m.type === 'mover' && p.x + p.w > m.x && p.x < m.x + m.w && foot <= m.y + 2 && p.y + p.h >= m.y) { p.y = m.y - p.h; p.vy = 0; p.ground = true; p.on = m; }

  for (const [ox, oy] of [[2, p.h - 3], [p.w - 2, p.h - 3]]) if (tile(Math.floor((p.x + ox) / 16), Math.floor((p.y + oy) / 16)) === SPIKE) hurt(-p.face);
  if (S.fight) p.x = Math.max(S.lv.arena + 4, p.x);
  if (p.y > ROWS * 16 + 20) { const s = p.safe; p.inv = 0; hurt(0); if (p.hp !== 5 || S.msgT < 129) { p.x = s.x; p.y = s.y; } p.vx = p.vy = 0; p.lock = 0; }

  fire(p);
}
function fire(p) {
  if (input.f && p.cool === 0) {
    p.cool = 13; p.shoot = 8; Sound.fx('shoot');
    for (const vy of p.power ? [-.7, 0, .7] : [0]) S.shots.push({ x: p.x + (p.face > 0 ? 12 : -10), y: p.y + 10, w: 8, h: 5, vx: p.face * 5, vy, l: 42 });
  }
}

const hookNear = p => {
  let best = null, bd = 112;
  for (const o of S.items) if (o.type === 'hook' && !(p.hookCd > 0 && o === p.lastHook)) {
    const dx = o.x + 6 - p.x - 5, dy = o.y + 6 - p.y, d = Math.hypot(dx, dy) - dx * p.face * .25; if (dy < 6 && Math.hypot(dx, dy) < 112 && d < bd) { bd = d; best = o; }
  }
  return best;
};
function grab(p, o) {
  const dx = p.x + 5 - o.x - 6, dy = Math.max(4, p.y - o.y - 6), L = Math.hypot(dx, dy), a = Math.atan2(dx, dy);
  p.hook = { o, L, w: (p.vx * Math.cos(a) - p.vy * Math.sin(a) * .4) / L }; p.on = null; p.run = 0; Sound.fx('hook');
  if (S.hookTips-- > 0) say('TAP JUMP TO LET GO', 80);
}
function letGo(p, dir) {
  const h = p.hook, a = Math.atan2(p.x + 5 - h.o.x - 6, p.y - h.o.y - 6), v = h.w * h.L * Math.cos(a) * 1.25, s = dir || Math.sign(v) || p.face;
  p.vx = s * Math.max(2, Math.min(2.6, Math.abs(v))); p.vy = -3.9; p.fling = 1; p.lastHook = h.o; p.hookCd = 30; p.hook = null; p.coy = 0; p.buf = 0; Sound.fx('jump');
}
function swing(p, dir) {
  const h = p.hook, ox = h.o.x + 6, oy = h.o.y + 6; let a = Math.atan2(p.x + 5 - ox, p.y - oy);
  h.L += Math.max(-1.8, Math.min(1.8, h.o.len - h.L));
  h.w += -GRAV * Math.sin(a) / h.L + (dir ? dir * .0012 : Math.sign(h.w) * .0004); h.w = Math.max(-.075, Math.min(.075, h.w)); a += h.w;
  if (Math.abs(a) > 1.2) { a = Math.sign(a) * 1.2; h.w = 0; }
  const nx = ox + Math.sin(a) * h.L - 5, ny = oy + Math.cos(a) * h.L;
  if (dir) p.face = dir; p.vx = p.vy = 0; p.ground = false;
  if (moveX(p, nx - p.x)) h.w *= -.5;
  const land = moveY(p, ny - p.y); if (land && land !== 'top') { p.hook = null; p.ground = true; }
}

// Bumping a puzzle block from below
function bump(p) {
  const o = S.items.find(o => o.type === 'block' && p.x + 5 >= o.x - 3 && p.x + 5 <= o.x + 19 && Math.abs(p.y - o.y - 16) < 4); if (!o) return;
  const z = S.puz[o.puz]; if (z.solved || o.hop > 0) return;
  o.hop = 12; Sound.fx('bump'); const s = z.state;
  if (z.kind === 'code') s[o.i] = (s[o.i] + 1) % 4;
  else if (z.kind === 'shield') { if (!S.fight || S.boss.state === 'stun') return; s[o.i] = 1; if (s.every(Boolean)) stun(S.boss); else say('ONE MORE POWER BLOCK!'); return; }
  else for (const k of [o.i - 1, o.i, o.i + 1]) if (k in s) s[k] ^= 1;
  if (s.every((v, i) => v === z.goal[i])) { z.solved = true; Sound.fx('power'); say('LOCK CRACKED!'); for (const b of S.items) if (b.type === 'block' && b.puz === o.puz) puff(b.x + 8, b.y + 8, ['#ffd34d', '#5fe3ff'], 8); }
}
const doorTip = need => {
  const z = S.puz[need]; if (!z) return 'FIND THE KEYCARD';
  return z.kind === 'lights' ? 'LIGHT UP ALL 3 LAMPS' : z.known ? 'BUMP BLOCKS TO MATCH THE CODE' : 'GO BACK: FIND THE SECRET CODE';
};

function stepItems() {
  const p = S.p;
  for (const o of S.items) {
    o.t++; if (o.hop > 0) o.hop--;
    if (o.type === 'hook' || o.type === 'block') continue;
    if (o.type === 'mover') { const nx = o.x0 + o.span * (1 - Math.cos(o.t / 85)) / 2; o.dx = nx - o.x; o.x = nx; continue; }
    if (o.type === 'laser') { o.live = (S.t + o.phase) % 170 < 80; if (o.live && hit(p, o)) hurt(p.x + 5 < o.x + 3 ? -1 : 1); continue; }
    if (o.type === 'door') {
      const ok = o.need === 'elves' ? S.elves >= 3 : S.puz[o.need] ? S.puz[o.need].solved : S.keys[o.need];
      if (!o.open && Math.abs(p.x - o.x) < 34) { if (ok) { o.open = 1; Sound.fx('door'); } else if (S.msgT < 5) say(o.need === 'elves' ? `FREE ${3 - S.elves} MORE ELF${S.elves < 2 ? 'S' : ''}`.replace('ELFS', 'ELVES') : doorTip(o.need)); }
      if (o.open && o.open < 64) o.open += 2; continue;
    }
    if (o.type === 'cage') { if (S.freed && o.y < (ROWS - 4) * 16 - o.h) { o.y += 1.2; } else if (S.freed && hit(p, o)) return win(); continue; }
    if (!hit(p, o)) continue;
    const cx = o.x + o.w / 2, cy = o.y + o.h / 2;
    if (o.type === 'gift') { o.gone = 1; S.gifts++; Sound.fx('gift'); puff(cx, cy, '#ffd34d', 5, 1.2); if (S.gifts % 10 === 0 && p.hp < 5) { p.hp++; say('10 GIFTS! +1 HEART'); } }
    if (o.type === 'cocoa' && p.hp < 5) { o.gone = 1; p.hp = Math.min(5, p.hp + 2); Sound.fx('power'); say('HOT COCOA! +2 HEARTS'); }
    if (o.type === 'cane') { o.gone = 1; p.power = 900; Sound.fx('power'); say('TRIPLE SNOW BLASTER!'); }
    if (o.type === 'cardR' || o.type === 'cardB') { o.gone = 1; S.keys[o.type] = 1; Sound.fx('power'); say(o.type === 'cardR' ? 'RED KEYCARD!' : 'BLUE KEYCARD!'); }
    if (o.type === 'intel' && !S.puz[o.puz].known) { S.puz[o.puz].known = true; Sound.fx('power'); say('SECRET CODE FOUND!'); }
    if (o.type === 'elf' && !o.free) { o.free = 1; S.elves++; Sound.fx('power'); puff(cx, cy, ['#2fae5b', '#ffd34d'], 14); say(`ELF RESCUED! ${S.elves}/3`); }
    if (o.type === 'check' && !o.lit) { o.lit = 1; p.check = { x: o.x, y: o.y + o.h - p.h }; Sound.fx('check'); say('CHECKPOINT!', 70); }
    if (o.type === 'exit') { Sound.fx('door'); return enterZone(S.zone + 1); }
  }
  S.items = S.items.filter(o => !o.gone);
}

function throwAt(e, kind, vx, vy = 0) { S.bad.push({ kind, x: e.x + e.w / 2 - 4, y: e.y + (kind === 'wave' ? e.h - 12 : e.type === 'boss' ? 14 : 6), w: kind === 'wave' ? 10 : 6, h: kind === 'wave' ? 12 : 6, vx, vy, l: 150 }); }
const floorAhead = (e, d) => hard(tile(Math.floor((e.x + (d > 0 ? e.w + 2 : -2)) / 16), Math.floor((e.y + e.h + 4) / 16)));

function stepFoes() {
  const p = S.p, fast = prefs.hard ? 1.35 : 1;
  for (const e of S.foes) {
    if (e.type === 'boss') { stepBoss(e, fast); continue; }
    if (e.type === 'boss2') { stepBoss2(e, fast); continue; }
    if (Math.abs(e.x - S.cam - W / 2) > W / 2 + 60) continue;
    e.t++; if (e.flash > 0) e.flash--;
    const dx = p.x - e.x, near = Math.abs(dx) < 130 && Math.abs(p.y - e.y) < 36;
    if (e.type === 'drone') {
const nx = e.x + Math.max(-.6, Math.min(.6, dx * .02)) * fast;
      // Drones stay near home and never follow out over a pit
      if ((Math.abs(nx - e.home) < 90 || Math.abs(nx - e.home) < Math.abs(e.x - e.home)) && tile(Math.floor((nx + (dx > 0 ? e.w : 0)) / 16), ROWS - 1)) e.x = nx;
      e.y = e.homeY + Math.sin(e.t / 22) * 9; e.face = dx > 0 ? 1 : -1;
      if (e.t % Math.round(130 / fast) === 0 && Math.abs(dx) < 90 && !p.on) throwAt(e, 'coal', dx * .008, .4);
    } else {
      e.vy = Math.min(5, e.vy + GRAV); if (moveY(e, e.vy)) e.vy = 0;
      if (e.type === 'peng') {      // waddles, then belly-slides at the hero
        if (e.wait > 0) e.wait--;
        if (e.aim > 0) { if (--e.aim === 0) e.slide = 55; }
        else if (e.slide > 0) { e.slide--; if (!floorAhead(e, e.face) || moveX(e, e.face * 2.1 * fast)) e.slide = 0; if (!e.slide) e.wait = 80 / fast; }
        else if (near && !(e.wait > 0)) { e.face = dx > 0 ? 1 : -1; e.aim = 34; }
        else if (!floorAhead(e, e.face) || moveX(e, e.face * .4) || Math.abs(e.x - e.home) > 40 && Math.sign(e.x - e.home) === e.face) e.face *= -1;
      } else if (e.type === 'goon') {
        if (e.aim > 0) { if (--e.aim === 0) { throwAt(e, 'snow', e.face * 1.7 * fast); e.wait = 110 / fast; } }
        else {
          if (e.wait > 0) e.wait--;
          if (near && !(e.wait > 0)) { e.face = dx > 0 ? 1 : -1; e.aim = 38; }
          else { const v = e.face * .4; if (!floorAhead(e, e.face) || moveX(e, v) || Math.abs(e.x - e.home) > 40 && Math.sign(e.x - e.home) === e.face) e.face *= -1; }
        }
      } else {
        if (near) e.face = dx > 0 ? 1 : -1;
        if (!floorAhead(e, e.face) || moveX(e, e.face * (near ? .8 : .4) * fast)) { if (!near) e.face *= -1; }
      }
    }
    if (hit(p, e)) {
      if (p.vy > .6 && p.y + p.h < e.y + e.h * .6) { p.vy = input.j ? -4.6 : -3.4; e.hp -= 2; e.flash = 6; if (e.hp <= 0) beat(e); else Sound.fx('hit'); }
      else hurt(p.x < e.x ? -1 : 1);
    }
  }
  S.foes = S.foes.filter(e => !e.dead);
}

function stepBoss(e, fast) {
  const p = S.p;
  if (!S.fight) { if (p.x > S.lv.arena + 50) { S.fight = true; say('BARON HUMBUG!', 150); Sound.play('boss', 3); } return; }
  if (e.hot > 0) e.hot--;
  const rage = e.hp <= e.max / 2 ? 1.35 : 1, dx = p.x + 5 - (e.x + e.w / 2), left = S.lv.arena + 6, right = S.lv.w * 16 - 6 - e.w;
  e.t++; if (e.flash > 0) e.flash--; e.st--;
  e.vy = Math.min(6, e.vy + GRAV); const air = e.vy !== GRAV, landed = moveY(e, e.vy);
  if (landed) {
    if (e.state === 'jump' && air) { Sound.fx('slam'); shake(10); throwAt(e, 'wave', 1.7 * fast); throwAt(e, 'wave', -1.7 * fast); e.state = 'rest'; e.st = 75 / rage; e.vx = 0; }
    e.vy = 0;
  }
  if (e.state === 'walk') e.vx = Math.sign(dx) * .55 * fast * rage;
  if (e.st <= 0 && e.state !== 'jump') {
    if (e.state === 'rest') { e.n = (e.n || 0) + 1; e.state = ['walk', 'aim', 'crouch'][e.n % 3]; e.st = { walk: 80, aim: 40, crouch: 32 }[e.state]; e.vx = 0; }
    else if (e.state === 'aim') { const d = Math.sign(dx) || 1; for (const k of rage > 1 ? [.7, 1.3, 1.9, 2.4] : [.9, 1.5, 2.1]) throwAt(e, 'coal', d * k, -2.6); Sound.fx('shoot'); e.state = 'rest'; e.st = 70 / rage; }
    else if (e.state === 'crouch') { e.state = 'jump'; e.vy = -5.4; e.vx = Math.max(-1.8, Math.min(1.8, dx / 52)); }
    else { e.state = 'rest'; e.st = 50 / rage; e.vx = 0; }
  }
  e.x = Math.max(left, Math.min(right, e.x + e.vx));
  if (hit(p, e)) { if (!(e.hot > 0) && p.vy > .6 && p.y + p.h < e.y + 16) { stompBoss(e); } else hurt(dx < 0 ? -1 : 1); }
}
// One good stomp, then his hat stays red hot for a while: no more bouncing to victory
function stompBoss(e) {
  const p = S.p; p.vy = -4.4; p.vx = (p.x + 5 < e.x + e.w / 2 ? -1 : 1) * 2.4; p.lock = 26; damageBoss(e, 1);
  if (!e.dead) { e.hot = 300; say('RED HOT! USE YOUR BLASTER', 120); }
}

// Dr. Blizzard: shielded in the air. Bump both power blocks to crash the saucer, then blast it.
function stun(e) { e.state = 'stun'; e.st = prefs.hard ? 300 : 380; e.vy = 0; e.floor = e.hp - Math.ceil(e.max / 3); S.bad = []; Sound.fx('boom'); shake(12); say('SHIELD DOWN! BLAST IT!', 120); }
function stepBoss2(e, fast) {
  const p = S.p, L = S.lv.arena;
  if (!S.fight) { if (p.x > L + 50) { S.fight = true; say('DR. BLIZZARD!', 150); Sound.play('boss', 7); } return; }
  e.t++; e.st--; if (e.flash > 0) e.flash--; if (e.hot > 0) e.hot--;
  const cx = e.x + e.w / 2, dx = p.x + 5 - cx, rage = 1 + (1 - e.hp / e.max) * .5, down = (ROWS - 4) * 16 - e.h;
  if (e.state === 'stun') {
    e.vy = Math.min(5, e.vy + GRAV); e.y = Math.min(down, e.y + e.vy); if (e.t % 6 === 0) puff(cx + rnd(-20, 20), e.y + 4, '#ffd34d', 1, 1);
    if (e.st <= 0 || e.hp <= e.floor) { e.state = 'rise'; e.st = 60; S.puz.shield.state = [0, 0]; if (S.msgT < 40) say('SHIELD BACK UP!', 90); }
    if (hit(p, e) && !e.hot && p.vy > .6 && p.y + p.h < e.y + 16) stompBoss(e);
    return;
  }
  if (e.state === 'fly') {
    const tx = L + 215 + Math.sin(e.t / 95) * 185; e.x += Math.max(-1.5, Math.min(1.5, tx - e.x)); e.y += (e.homeY + Math.sin(e.t / 22) * 6 - e.y) * .08;
    if (e.st <= 0) { e.n = (e.n || 0) + 1; e.state = ['icicles', 'warn', 'fan'][e.n % 3]; e.st = { icicles: 75, warn: 45, fan: 30 }[e.state]; }
  } else if (e.state === 'icicles') {       // follows overhead, dropping coal
    e.x += Math.max(-1.3, Math.min(1.3, dx)) * fast; if (e.st % 25 === 0) { throwAt(e, 'coal', 0, .8); Sound.fx('shoot'); }
  } else if (e.state === 'fan') {
    if (e.st === 1) { for (const k of prefs.hard ? [-1.6, -.8, 0, .8, 1.6] : [-1.3, 0, 1.3]) throwAt(e, 'snow', k, 1.2); Sound.fx('shoot'); }
  } else if (e.state === 'warn') { if (e.st <= 0) { e.state = 'dive'; e.st = 90; e.tx = Math.max(L + 10, Math.min(L + 420, p.x - e.w / 2)); Sound.fx('slam'); } }
  else if (e.state === 'dive') { const k = e.st > 45 ? 1 : 0; e.x += Math.max(-2.4, Math.min(2.4, (e.tx - e.x) * .1)); e.y += ((k ? down : e.homeY) - e.y) * .07; }
  else if (e.state === 'rise') e.y += (e.homeY - e.y) * .07;
  if (e.st <= 0 && !['fly', 'warn', 'dive', 'stun'].includes(e.state) || e.state === 'dive' && e.st <= 0) { e.state = 'fly'; e.st = 100 / rage / fast; }
  e.x = Math.max(L + 6, Math.min(S.lv.w * 16 - 6 - e.w, e.x));
  if (hit(p, e)) hurt(dx < 0 ? -1 : 1);
}
function damageBoss(e, n) {
  if (e.dead || !S.fight) return;
  if (e.type === 'boss2' && e.state !== 'stun') { Sound.fx('tink'); e.zap = 8; if (S.msgT < 5) say('SHIELDED! BUMP BOTH POWER BLOCKS'); return; }
  e.hp -= n; e.flash = 5; Sound.fx('hit');
  if (e.hp > 0) return;
  beat(e); Sound.fx('boom'); shake(24); S.bad = []; S.freed = true;
  for (let i = 0; i < 5; i++) puff(e.x + rnd(0, 40), e.y + rnd(0, 40), ['#ff8b2e', '#ffd34d', '#8d97b5', '#fff'], 14, 3);
  say(e.type === 'boss2' ? 'YOU DID IT! GRAB THE STAR!' : 'BARON BEATEN! FREE SANTA!', 400); Sound.play('zone', S.zone - 3);
}

function stepShots() {
  const p = S.p;
  for (const s of S.shots) {
    s.x += s.vx; s.y += s.vy; if (--s.l <= 0 || blocked(s)) { s.dead = 1; puff(s.x + 4, s.y + 2, '#dff6ff', 4, 1); continue; }
    for (const e of S.foes) if (!s.dead && !e.dead && hit(s, e)) {
      s.dead = 1; puff(s.x + 4, s.y + 2, '#dff6ff', 5, 1.4);
      if (e.type === 'boss' || e.type === 'boss2') damageBoss(e, 1); else { e.hp--; e.flash = 6; if (e.hp <= 0) beat(e); else Sound.fx('hit'); }
    }
    for (const b of S.bad) if (!s.dead && b.kind !== 'wave' && hit(s, b)) { s.dead = b.dead = 1; puff(b.x, b.y, '#fff', 6, 1.4); Sound.fx('hit'); }
  }
  for (const b of S.bad) {
    if (b.dead) continue;
    b.x += b.vx; b.y += b.vy; if (b.kind === 'coal') b.vy = Math.min(3, b.vy + .08);
    if (--b.l <= 0 || blocked({ x: b.x, y: b.y, w: b.w, h: b.kind === 'wave' ? 8 : b.h })) { b.dead = 1; puff(b.x + 3, b.y + 3, b.kind === 'snow' ? '#fff' : '#8d97b5', 4, 1); continue; }
    if (hit(p, b)) { hurt(Math.sign(b.vx) || 1); if (b.kind !== 'wave') b.dead = 1; }
  }
  S.shots = S.shots.filter(s => !s.dead); S.bad = S.bad.filter(s => !s.dead);
}

const clock = f => { const s = Math.ceil(f / 60); return `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; };
function lose() {
  S.time = 0; go('lose', 'lose'); Sound.hurry = false; Sound.play(null); Sound.fx('fail');
  $('loseText').textContent = `You reached zone ${S.zone % 4 + 1} of 4: ${ZONES[S.zone].name}.\nSanta still needs you, Agent Matthew!`;
}
function win() {
  const left = S.time, list = boardFor(S.mission, prefs.hard), record = !list.length || left > list[0].t, place = list.filter(r => r.t >= left).length;
  S.placed = place < 5; $('tagRow').hidden = !S.placed; $('againBtn').hidden = S.placed; tagShow();
  const rank = left > 9000 ? 'Super spy' : left > 4500 ? 'Top agent' : 'Christmas hero';
  $('winText').textContent = `${rank} Matthew, you ${S.mission ? 'saved the North Star' : 'freed Santa'} with ${clock(left)} to spare${record ? ', a new record' : ''}!\nGifts saved: ${S.gifts}\nBaddies beaten: ${S.beaten}`;
  $('winTitle').textContent = S.mission ? 'The star is home!' : 'Christmas is saved!';
  S.bits = []; go('win', null); Sound.hurry = false; Sound.play('win');
}
function stepWin() {
  if (S.t === 200) show('win');
  if (S.t > 60 && S.t % 22 === 0) S.bits.push({ x: sleighX() + 20, y: sleighY() + 14, vx: rnd(-.4, .2), vy: .3, l: 400, gift: S.t / 22 % 4 | 0 });
  S.bits = S.bits.filter(b => { b.x += b.vx; b.y += b.vy; b.vy = Math.min(1, b.vy + .02); return --b.l > 0 && b.y < 150; });
}
const sleighX = () => (S.t * 1.1) % (W + 260) - 130, sleighY = () => 44 + Math.sin(S.t / 30) * 8;

// ---------- Best times: saved on this device only ----------
const boardFor = (m, hard) => { const k = m + (hard ? 'h' : 'n'); return Array.isArray(prefs.board[k]) ? prefs.board[k] : (prefs.board[k] = []); };
function tagShow() { [0, 1, 2].forEach(i => { $('tag' + i).textContent = prefs.tag[i]; }); }
function tagTurn(i, d) { const c = prefs.tag.split(''); c[i] = String.fromCharCode((c[i].charCodeAt(0) - 65 + d + 26) % 26 + 65); prefs.tag = c.join(''); tagShow(); Sound.fx('bump'); }
function saveScore() {
  if (!S.placed) return; S.placed = false;
  const list = boardFor(S.mission, prefs.hard), row = { n: prefs.tag, t: S.time }; list.push(row); list.sort((a, b) => b.t - a.t); list.length = Math.min(5, list.length);
  save(); scores(row);
}
function scores(mark) {
  $('boards').replaceChildren(...MISSIONS.flatMap((m, i) => [false, true].map(hard => {
    const box = document.createElement('div'), h = document.createElement('h3'), ol = document.createElement('ol'), list = boardFor(i, hard);
    h.textContent = `${m.name}: ${hard ? 'hard' : 'normal'}`;
    for (let n = 0; n < 5; n++) { const li = document.createElement('li'), r = list[n]; li.textContent = r ? `${r.n} ${clock(r.t)}` : '--- -:--'; if (r && r === mark) li.className = 'mark'; ol.append(li); }
    box.append(h, ol); return box;
  })));
  go('title', 'scores'); if (mark) Sound.play('menu');
}

// ---------- Drawing ----------
const D = (img, x, y) => g.drawImage(img, Math.round(x), Math.round(y));
const R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
function text(s, x, y, c = '#fff', size = 8, align = 'left') {
  g.font = `${size}px "Press Start 2P", monospace`; g.textBaseline = 'top';
  x = Math.round(align === 'center' ? x - s.length * size / 2 : align === 'right' ? x - s.length * size : x);
  g.fillStyle = '#10122b'; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) g.fillText(s, x + a, y + b);
  g.fillStyle = c; g.fillText(s, x, y);
}
function backdrop(z, cam) {
  const b = bgs[z] || (bgs[z] = buildBG(z)); if (LOOK[z].move) cam += S.t * LOOK[z].move;
  [[b.far, .06], [b.mid, .2], [b.near, .45]].forEach(([img, k]) => { for (let x = -Math.round(cam * k) % 512; x < W; x += 512) D(img, x, 0); });
  if (z === 0) { const x = W * .74 - cam * .02, y = S.mode === 'title' ? 88 : 46; g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(x, y, 20, 0, 7); g.fill(); R('#ecd9a4', x - 8, y - 6, 5, 4); R('#ecd9a4', x + 4, y + 4, 7, 5); }
}
function snowfall(cam) { if (calm) return; for (const f of S.flakes) { f.y += f.v; f.x += Math.sin((f.y + f.v * 99) / 24) * .3 - (S.mode === 'play' && LOOK[S.zone].snow > 1 ? f.v * 3 : 0); if (f.y > H) { f.y = -2; f.x = Math.random() * 480; } const x = ((f.x - cam * f.v * .6) % 480 + 480) % 480; if (x < W) R('#ffffff', x, f.y, f.s, f.s); } }
function hero(x, y, face, frame) { D(HERO[frame][face > 0 ? 'r' : 'l'], x - 4, y - 1); }

function drawPlay() {
  const L = S.lv, p = S.p, cam = Math.round(S.cam), T = tiles[S.zone];
  backdrop(S.zone, cam);
  g.save(); g.translate(-cam + (S.shake ? rnd(-2, 2) | 0 : 0), -CAM_Y + (S.shake ? rnd(-2, 2) | 0 : 0));
  for (const o of S.items) if (o.x + o.w > cam - 40 && o.x < cam + W + 40) drawItem(o, T);
  // Pits fade to black so they read as danger
  for (let tx = Math.max(0, Math.floor(cam / 16)); tx <= (cam + W) / 16 && tx < L.w; tx++) if (!L.grid[ROWS - 1][tx]) [.3, .55, .8, .95].forEach((a, i) => { g.globalAlpha = a; R('#070818', tx * 16, 168 + i * 14, 16, i === 3 ? 20 : 14); g.globalAlpha = 1; });
  for (let tx = Math.floor(cam / 16); tx <= (cam + W) / 16; tx++) for (let ty = 0; ty < ROWS; ty++) {
    const t = tx < L.w && tx >= 0 ? L.grid[ty][tx] : 0; if (!t) continue;
    const img = t === PLAT ? T.plat : t === SPIKE ? T.spike : t === BELT_R ? T.belt[(S.t >> 2) % 4] : t === BELT_L ? T.belt[3 - (S.t >> 2) % 4] : ty && !hard(L.grid[ty - 1][tx]) ? T.top : T.body;
    D(img, tx * 16, ty * 16);
    if (hard(t)) { if (tx && !hard(L.grid[ty][tx - 1])) R('#10122b', tx * 16 - 1, ty * 16, 1, 16); if (tx + 1 < L.w && !hard(L.grid[ty][tx + 1])) R('#10122b', tx * 16 + 16, ty * 16, 1, 16); }
  }
  for (const o of S.items) if (o.type === 'block' && o.x > cam - 20 && o.x < cam + W) drawBlock(o);
  for (const e of S.foes) {
    if (e.type === 'boss') { const y = e.y + e.h - 50 + (e.state === 'crouch' ? 3 : 0); D(BOSS[e.vx && e.t >> 3 & 1][e.flash > 2 ? 'w' : 'r'], e.x - 6, y); if (e.state === 'aim' && e.t >> 2 & 1) R('#fff3b0', e.x + 14, y + 31, 12, 4); if (e.hot > 0) hotTop(e.x + 10, y - 3); continue; }
    if (e.type === 'boss2') {
      const w = e.state === 'stun', x = e.x - 4 + (e.state === 'warn' ? rnd(-1, 1) : 0), y = e.y - 4; D(BOSS2[e.flash > 2 ? 'w' : 'r'], x, y);
      if (w && e.hot > 0) hotTop(e.x + 14, e.y - 5);
      if (!w) { g.strokeStyle = e.zap > 0 ? '#ffffff' : '#5fe3ff'; if (e.zap > 0) e.zap--; g.globalAlpha = .55 + Math.sin(S.t / 6) * .2; g.lineWidth = 2; g.beginPath(); g.ellipse(Math.round(e.x + 24), Math.round(e.y + 15), 36, 27, 0, 0, 7); g.stroke(); g.globalAlpha = 1; }
      if (e.state === 'warn') text('!', e.x + 20, e.y - 24, '#ffd34d', 16); continue;
    }
    const s = e.type === 'goon' ? SPR.goon : e.type === 'peng' ? (e.slide > 0 ? SPR.slide : SPR.peng) : SPR[e.type][e.t >> (e.type === 'drone' ? 2 : 3) & 1];
    D(s[(e.flash > 2 ? 'w' : '') + (e.face > 0 ? 'r' : 'l')], e.x + e.w / 2 - s.r.width / 2, e.y + e.h - s.r.height + 1 - (e.type === 'goon' && !e.aim && e.t >> 3 & 1 ? 1 : 0));
    if (e.aim > 0) text('!', e.x + 2, e.y - 14, '#ffd34d');
  }
  drawRope(p);
  for (const b of S.bad) if (b.kind === 'wave') { for (let i = 0; i < 3; i++) { const h = 6 + (b.l + i * 3) % 7; R('#10122b', b.x + i * 4 - 1, b.y + 11 - h, 5, h + 1); R(i === 1 ? '#fff' : '#9be8fa', b.x + i * 4, b.y + 12 - h, 3, h); } } else D(SPR[b.kind], b.x - 1, b.y - 1);
  if (!(p.inv > 0 && p.inv % 8 < 3)) hero(p.x, p.y, p.face, !p.ground ? 'jump' : p.run ? ['run0', 'run1', 'run2', 'run1'][(p.run >> 2) % 4] : 'stand');
  if (p.shoot > 4) R('#fff', p.x + (p.face > 0 ? 13 : -7), p.y + 11, 4, 4);
  for (const s of S.shots) D(SPR.bolt, s.x, s.y);
  for (const b of S.bits) R(b.c, b.x, b.y, b.s, b.s);
  g.restore();
  if (LOOK[S.zone].snow) snowfall(cam);
  drawHud();
}

// Spikes and steam: do not stomp
function hotTop(x, y) { for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) R(S.t >> 2 & 1 ? '#ff8b2e' : '#ff5a4a', x + i * 6 + 2 - (k >> 1), y + k, 1 + (k >> 1) * 2, 1); R('#fff', x + (S.t * 3) % 20, y - 4 - S.t % 9, 2, 2); }
function drawRope(p) {
  const o = p.hook && p.hook.o; if (!o) return; const x0 = p.x + 5, y0 = p.y + 4, x1 = o.x + 6, y1 = o.y + 7, n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 2);
  for (let i = 0; i <= n; i++) R((i >> 1) % 2 ? '#ffffff' : '#e0304a', x0 + (x1 - x0) * i / n - 1, y0 + (y1 - y0) * i / n, 2, 2);
}
function drawBlock(o) {
  const z = S.puz[o.puz], y = o.y - Math.round(Math.sin((o.hop || 0) / 12 * Math.PI) * 5), v = z.state[o.i];
  R('#10122b', o.x - 1, y - 1, 18, 18);
  if (z.kind === 'code') { R(z.solved ? '#7dffb0' : '#ffffff', o.x, y, 16, 16); R(z.solved ? '#14503a' : '#232a5c', o.x + 1, y + 1, 14, 14); D(SYMBOLS[v], o.x + 3, y + 3); }
  else { const c = z.kind === 'shield' ? (v ? '#5a6386' : S.t >> 3 & 1 ? '#5fe3ff' : '#c8f6ff') : v ? '#ffd34d' : '#39406e'; R('#8d97b5', o.x, y, 16, 16); R(c, o.x + 2, y + 2, 12, 12); if (z.kind === 'shield') { R('#10122b', o.x + 8, y + 3, 2, 5); R('#10122b', o.x + 5, y + 7, 6, 2); R('#10122b', o.x + 6, y + 8, 2, 5); } else if (v) R('#fff6c0', o.x + 4, y + 4, 4, 4); }
}
function drawItem(o, T) {
  if (o.type === 'block') return;
  if (o.type === 'hook') {
    const ready = !S.p.hook && !S.p.ground && hookNear(S.p) === o; for (let y = 0; y < o.y - 1; y += 6) R('#8d97b5', o.x + 5, y, 2, 3);
    const c = ready && S.t >> 2 & 1 ? '#ffffff' : '#ffd34d'; R('#10122b', o.x, o.y - 1, 12, 14); R('#10122b', o.x - 1, o.y, 14, 12); R(c, o.x + 1, o.y, 10, 12); R(c, o.x, o.y + 1, 12, 10); R('#10122b', o.x + 3, o.y + 3, 6, 6);
    if (ready) { R('#7dffb0', o.x - 5, o.y - 5, 5, 2); R('#7dffb0', o.x - 5, o.y - 5, 2, 5); R('#7dffb0', o.x + 12, o.y - 5, 5, 2); R('#7dffb0', o.x + 15, o.y - 5, 2, 5); R('#7dffb0', o.x - 5, o.y + 15, 5, 2); R('#7dffb0', o.x - 5, o.y + 12, 2, 5); R('#7dffb0', o.x + 12, o.y + 15, 5, 2); R('#7dffb0', o.x + 15, o.y + 12, 2, 5); }
    return;
  }
  if (o.type === 'intel') {
    const z = S.puz[o.puz]; R('#10122b', o.x - 8, o.y - 3, 42, 18); R('#ffffff', o.x - 7, o.y - 2, 40, 16); R('#232a5c', o.x - 6, o.y - 1, 38, 14); z.goal.forEach((v, i) => D(SYMBOLS[v], o.x - 3 + i * 12, o.y + 2)); R('#10122b', o.x + 11, o.y + 15, 4, 11);
    if (!z.known) text('CODE', o.x + 13, o.y - 15 + (S.t >> 4 & 1), '#ffd34d', 8, 'center'); return;
  }
  const bob = Math.round(Math.sin(o.t / 14 + o.x) * 2);
  if (o.type === 'gift') D(SPR.gifts[o.skin], o.x, o.y + bob - 2);
  else if (['cocoa', 'cane', 'cardR', 'cardB'].includes(o.type)) { g.globalAlpha = .35; R('#fff6c0', o.x - 3, o.y - 6 + bob, 17, 17); g.globalAlpha = 1; D(SPR[o.type], o.x, o.y + bob - 3); }
  else if (o.type === 'mover') for (let i = 0; i < 3; i++) D(T.plat, o.x + i * 16, o.y);
  else if (o.type === 'elf') {
    D(SPR.elf[o.free ? 'r' : 'l'], o.x + 2, o.y + 7 - (o.free ? Math.abs(Math.sin(o.t / 7)) * 7 : 0));
    if (!o.free) { R('#10122b', o.x - 3, o.y - 1, 24, 4); R('#ffd34d', o.x - 2, o.y, 22, 2); for (let i = 0; i < 5; i++) R('#cdd6ee', o.x - 2 + i * 5, o.y + 3, 2, 21); }
  } else if (o.type === 'check') {
    for (let i = 0; i < 8; i++) R(i % 2 ? '#e0304a' : '#fff', o.x + 1, o.y + i * 4, 3, 4);
    R('#10122b', o.x + 4, o.y, 15, 11); R(o.lit ? '#2fae5b' : '#8d97b5', o.x + 4, o.y + 1, 14, 9); R('#fff', o.x + 9, o.y + 3, 4, 5);
  } else if (o.type === 'sign') { if (Math.abs(S.p.x - o.x) < 130) text(o.text, o.x + 8, o.y - (o.high ? 64 : 40), '#ffd34d', 8, 'center'); R('#10122b', o.x + 6, o.y + 6, 4, 12); R('#10122b', o.x - 1, o.y - 3, 20, 11); R('#c98a4a', o.x, o.y - 2, 18, 9); R('#fff', o.x + 4, o.y + 1, 8, 3); R('#fff', o.x + 10, o.y - 1, 2, 7); R('#fff', o.x + 12, o.y + 1, 2, 3); }
  else if (o.type === 'exit') {
    R('#10122b', o.x - 2, o.y - 2, 26, 38); R('#2fae5b', o.x, o.y, 22, 36); R('#0d3a24', o.x + 3, o.y + 4, 16, 32); g.globalAlpha = .45 + Math.sin(S.t / 10) * .25; R('#7dffb0', o.x + 3, o.y + 4, 16, 32); g.globalAlpha = 1; text('EXIT', o.x + 11, o.y - 13, '#7dffb0', 8, 'center');
  } else if (o.type === 'door') {
    const c = o.need === 'cardR' ? '#e0304a' : o.need === 'cardB' ? '#2a9fd0' : S.puz[o.need] ? '#9a5fd0' : '#2fae5b', up = o.open || 0; if (up >= 64) return;
    R('#10122b', o.x - 1, o.y, 18, 64 - up); R(c, o.x, o.y, 16, 63 - up); for (let y = 6; y < 58 - up; y += 12) R('#10122b', o.x + 2, o.y + y, 12, 3);
  } else if (o.type === 'laser') {
    const base = o.y + o.h; R('#10122b', o.x - 5, base - 5, 16, 5); R(o.live ? '#ff5a4a' : '#5a6386', o.x - 4, base - 4, 14, 3);
    R('#10122b', o.x - 5, 8, 16, 7); R(o.live ? '#ff5a4a' : '#5a6386', o.x - 4, 9, 14, 5);
    if (o.live) { g.globalAlpha = .35; R('#ff5a4a', o.x - 2, 14, 10, base - 19); g.globalAlpha = 1; R('#ff5a4a', o.x + 1, 14, 4, base - 19); R('#fff', o.x + 2, 14, 2, base - 19); }
    else if ((S.t + o.phase) % 170 > 140 && S.t >> 2 & 1) { g.globalAlpha = .5; R('#ff5a4a', o.x + 2, 14, 2, base - 19); g.globalAlpha = 1; }
  } else if (o.type === 'cage') drawCage(o);
}
function drawCage(o) {
  if (o.star) {
    for (let y = 0; y < o.y + 6; y += 6) R('#8d97b5', o.x + 14, y, 2, 4);
    g.globalAlpha = .25 + Math.sin(S.t / 12) * .1; R('#fff3b0', o.x - 3, o.y + 6, 36, 32); g.globalAlpha = 1; D(SPR.star, o.x + 4, o.y + 13); return;
  }
  for (let y = 0; y < o.y - 3; y += 6) R('#8d97b5', o.x + 14, y, 2, 4);
  D(SPR.santa[S.p.x < o.x ? 'l' : 'r'], o.x + 4, o.y + 13);
  R('#10122b', o.x - 2, o.y - 1, 34, 6); R('#ffd34d', o.x - 1, o.y, 32, 4); R('#10122b', o.x - 2, o.y + 36, 34, 4); R('#ffd34d', o.x - 1, o.y + 37, 32, 2);
  for (let i = 0; i < 6; i++) R('#cdd6ee', o.x - 1 + i * 6, o.y + 5, 2, 31);
  if (!S.freed && S.t % 120 < 60) text('HELP!', o.x + 15, o.y + 44, '#fff', 8, 'center');
}

function drawHud() {
  const p = S.p, low = S.time < 3600 && S.t % 60 < 30;
  for (let i = 0; i < 5; i++) D(i < p.hp ? SPR.heart : SPR.noheart, 7 + i * 10, 7);
  D(SPR.gifts[0], 6, 18); text(String(S.gifts), 20, 21);
  if (p.power) { D(SPR.cane, 46, 18); R('#10122b', 59, 22, 22, 5); R('#5fe3ff', 60, 23, p.power / 45 | 0, 3); }
  text(clock(S.time), W / 2, 7, low ? '#ff6a6a' : '#ffd34d', 16, 'center');
  const y = 27;
  if (S.zone === 1) for (let i = 0; i < 3; i++) { g.globalAlpha = i < S.elves ? 1 : .35; D(SPR.elf.r, W / 2 - 24 + i * 16, y); g.globalAlpha = 1; }
  const code = Object.values(S.puz).find(z => z.kind === 'code' && z.known && !z.solved);
  if (code) { R('#10122b', W / 2 - 22, y - 1, 44, 14); R('#ffffff', W / 2 - 22, y - 1, 44, 14); R('#232a5c', W / 2 - 21, y, 42, 12); code.goal.forEach((v, i) => D(SYMBOLS[v], W / 2 - 17 + i * 13, y + 2)); }
  else if (S.needs.length) S.needs.forEach((k, i) => { g.globalAlpha = S.keys[k] ? 1 : .35; D(SPR[k], W / 2 - 15 + i * 16, y); g.globalAlpha = 1; });
  if (S.fight && S.boss && S.boss.hp > 0) { const w = 120, x = W / 2 - 60; R('#10122b', x - 2, y, w + 4, 9); R('#5b1a26', x, y + 2, w, 5); R('#ff5a4a', x, y + 2, w * S.boss.hp / S.boss.max | 0, 5); if (S.boss.type === 'boss2') for (const k of [1, 2]) R('#10122b', x + w * k / 3, y + 2, 2, 5); }
  if (S.msgT > 0) text(S.msg, W / 2, 58, '#fff', 8, 'center');
}

function big(img, x, y, k) { g.drawImage(img, Math.round(x), Math.round(y), img.width * k, img.height * k); }

// Down-the-barrel opening, except the hero fires a snowball at the camera
function drawIntro() {
  const t = S.t; R('#05060f', 0, 0, W, H);
  const disc = (x, y, r, c) => { g.fillStyle = c; for (let i = -r; i < r; i++) { const w = Math.sqrt(r * r - i * i) | 0; g.fillRect(Math.round(x - w), Math.round(y + i), w * 2, 1); } };
  const cx = W / 2, cy = H / 2;
  if (t < 70) { const n = Math.floor(t / 14); for (let i = Math.max(0, n - 1); i <= n; i++) disc(W * (i + .5) / 5, cy, 13, '#ffffff'); return; }
  for (let r = 150; r > 62; r -= 11) { disc(cx, cy, r, (r / 11 | 0) % 2 ? '#39406e' : '#262b52'); for (let a = 0; a < 6; a++) { const q = a * Math.PI / 3 + r / 40; R('#8d97b5', cx + Math.cos(q) * (r - 5) - 3, cy + Math.sin(q) * (r - 5) - 3, 6, 6); } }
  disc(cx, cy, 62, '#f4f8ff');
  const x = t < 160 ? cx + 62 - (t - 70) * .8 : cx - 10, walking = t < 160;
  g.save(); g.beginPath(); g.arc(cx, cy, 61, 0, 7); g.clip();
  big(HERO[walking ? ['run0', 'run1', 'run2', 'run1'][(t >> 3) % 4] : 'stand'][walking ? 'l' : 'r'], x - 18, cy - 28, 3); g.restore();
  if (t > 180) disc(cx + 24, cy + 14, Math.min(400, Math.pow((t - 180) / 4, 2.1) + 3) | 0, '#ffffff');
}
function drawTitle() {
  const cam = S.t * .5; backdrop(0, cam);
  const k = Math.max(3, Math.min(4, W / 90 | 0)), fy = H - 34;
  R('#b9cdf0', 0, fy, W, 40); R('#fff', 0, fy, W, 5);
  const T = tiles[0] || (tiles[0] = buildTiles(0)); for (let x = -(cam * 1.7 % 16); x < W; x += 16) D(T.top, x, fy + 4), D(T.body, x, fy + 20);
  big(HERO[['run0', 'run1', 'run2', 'run1'][(S.t >> 3) % 4]].r, W * .24 - 9 * k, fy + 6 - 23 * k, k);
  const gx = W * .76; big(SPR.goon.l, gx - 9 * k + Math.sin(S.t / 30) * 3, fy + 6 - 21 * k + (S.t >> 3 & 1), k);
  snowfall(cam);
}
function drawWin() {
  backdrop(0, S.t * .4); const fy = 150;
  R('#fff', 0, fy, W, H - fy); R('#b9cdf0', 0, fy + 6, W, H - fy);
  for (const b of S.bits) D(SPR.gifts[b.gift || 0], b.x, b.y);
  if (S.mission) { g.globalAlpha = .3; for (const [w, h] of [[90, 4], [4, 90], [54, 14], [14, 54]]) R('#fff3b0', W / 2 - w / 2, 62 - h / 2, w, h); g.globalAlpha = 1; big(SPR.star, W / 2 - 22, 44, 2); }
  const x = sleighX(), y = sleighY();
  D(SPR.santa.r, x + 2, y - 14); D(SPR.sleigh, x, y);
  for (let i = 0; i < 3; i++) { R('#ffd34d', x + 26 + i * 24, y + 5, 14, 1); D(SPR.deer[(S.t >> 3) + i & 1], x + 32 + i * 24, y - 5 - i * 2); }
  const hop = Math.abs(Math.sin(S.t / 12)) * 12, hx = W / 2;
  big(HERO[hop > 2 ? 'jump' : 'stand'].r, hx - 18, fy - 46 - hop, 2); big(HAT, hx - 17, fy - 53 - hop, 2);
  for (const [dx, d] of [[-62, 0], [40, 9], [70, 18]]) D(SPR.elf.r, hx + dx, fy - 16 - Math.abs(Math.sin((S.t + d) / 9)) * 8);
  snowfall(S.t * .4);
}
function draw() {
  g.imageSmoothingEnabled = false;
  if (S.mode === 'intro') drawIntro();
  else if (S.mode === 'title' || S.mode === 'brief') drawTitle();
  else if (S.mode === 'win') drawWin();
  else if (S.lv) drawPlay();
}

// ---------- Fit the screen ----------
function fit() {
  const vw = innerWidth, vh = innerHeight, asp = Math.max(1.25, Math.min(2.2, vw / vh));
  W = Math.round(H * asp); canvas.width = W; canvas.height = H;
  const k = Math.min(vw / W, vh / H); canvas.style.width = W * k + 'px'; canvas.style.height = H * k + 'px';
  canvas.style.left = (vw - W * k) / 2 + 'px'; canvas.style.top = (vw / vh < 1.25 ? Math.min(60, (vh - H * k) / 2) : (vh - H * k) / 2) + 'px';
  draw();
}
addEventListener('resize', fit);

// ---------- Touch: any thumb press counts for the nearest button, and thumbs can slide ----------
const touches = new Map(), held = { l: 0, r: 0, j: 0, f: 0 }, keysDown = new Set();
const BTN = { l: $('bL'), r: $('bR'), j: $('bJ'), f: $('bF') };
function sync() {
  const now = { l: 0, r: 0, j: 0, f: 0 };
  for (const b of touches.values()) if (b) now[b] = 1;
  for (const k of keysDown) now[k] = 1;
  if (now.j && !held.j) input.jp = true;
  Object.assign(held, now);
  for (const k in BTN) { input[k] = !!now[k]; BTN[k].classList.toggle('on', !!now[k]); }
}
function releaseAll() { touches.clear(); keysDown.clear(); sync(); input.jp = false; }
function nearest(x, y) {
  if (y < innerHeight * .3) return null;
  let best = null, bd = 1e9;
  for (const k of x < innerWidth / 2 ? ['l', 'r'] : ['j', 'f']) { const r = BTN[k].getBoundingClientRect(), d = Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2); if (d < bd) { bd = d; best = k; } }
  return best;
}
const stage = $('stage');
stage.addEventListener('pointerdown', e => {
  Sound.unlock();
  if (S.mode === 'intro') { if (S.t > 10) toTitle(); return; }
  if (S.mode !== 'play' || e.target.closest('button')) return;
  touches.set(e.pointerId, nearest(e.clientX, e.clientY)); sync();
});
stage.addEventListener('pointermove', e => { if (touches.has(e.pointerId)) { const b = nearest(e.clientX, e.clientY); if (b !== touches.get(e.pointerId)) { touches.set(e.pointerId, b); sync(); } } });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { Sound.unlock(); if (touches.delete(e.pointerId)) sync(); });
for (const n of ['touchstart', 'touchmove']) stage.addEventListener(n, e => { if (S.mode === 'play' && !e.target.closest('button')) e.preventDefault(); }, { passive: false });
for (const n of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(n, e => e.preventDefault());

const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'j', KeyW: 'j', Space: 'j', KeyX: 'f', KeyF: 'f', ShiftLeft: 'f', ShiftRight: 'f' };
addEventListener('keydown', e => {
  Sound.unlock();
  if (e.code === 'Escape' || e.code === 'KeyP') { if (S.mode === 'play') pause(); else if (S.mode === 'pause') resume(); return; }
  if (S.mode === 'intro') { toTitle(); return; }
  if (S.mode === 'play' && KEYS[e.code]) { e.preventDefault(); if (!e.repeat) { keysDown.add(KEYS[e.code]); sync(); } }
});
addEventListener('keyup', e => { if (KEYS[e.code]) { keysDown.delete(KEYS[e.code]); sync(); } });

// ---------- Menus ----------
function pause() { if (S.mode !== 'play') return; S.pausedAt = S.t; S.mode = 'pause'; $('pauseGoal').textContent = `${clock(S.time)} left\n${ZONES[S.zone].goal}`; show('pause'); Sound.suspend(); }
function resume() { S.mode = 'play'; S.t = S.pausedAt; show(null); Sound.unlock(); }
function look() {
  const m = MISSIONS[S.mission]; $('briefText').textContent = m.brief; $('orders').replaceChildren(...m.orders.map(t => { const li = document.createElement('li'); li.textContent = t; return li; }));
  buildHero(prefs.hair, prefs.skin); const c = $('photo').getContext('2d'); c.clearRect(0, 0, 24, 28); c.drawImage(HERO.stand.r, 3, 4);
  $('easyBtn').setAttribute('aria-pressed', !prefs.hard); $('hardBtn').setAttribute('aria-pressed', prefs.hard); $('soundBtn').textContent = `Sound: ${prefs.mute ? 'off' : 'on'}`; Sound.mute(prefs.mute);
}
const tap = (id, fn) => $(id).addEventListener('click', () => { Sound.unlock(); fn(); });
const set = o => { Object.assign(prefs, o); save(); look(); Sound.fx('gift'); };
const choose = m => { S.mission = m; look(); go('brief', 'brief'); };
tap('toBrief', () => choose(0)); tap('toBrief2', () => choose(1)); tap('scoresBtn', () => scores()); tap('scoresBack', () => go('title', 'title')); tap('briefBack', () => go('title', 'title')); tap('saveTag', saveScore);
[0, 1, 2].forEach(i => { tap('up' + i, () => tagTurn(i, 1)); tap('dn' + i, () => tagTurn(i, -1)); });
 tap('startBtn', startMission); tap('retryBtn', startMission); tap('againBtn', toTitle);
tap('hairBtn', () => set({ hair: (prefs.hair + 1) % HAIRS.length })); tap('skinBtn', () => set({ skin: (prefs.skin + 1) % SKINS.length }));
tap('easyBtn', () => set({ hard: false })); tap('hardBtn', () => set({ hard: true }));
tap('pauseBtn', pause); tap('resumeBtn', resume); tap('quitBtn', toTitle); tap('soundBtn', () => set({ mute: !prefs.mute }));
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); Sound.suspend(); } });
addEventListener('blur', releaseAll);

// ---------- Main loop: fixed 60 steps a second on any screen ----------
let last = 0, acc = 0;
function frame(now) {
  if (!window.SPY_TEST) { acc = Math.min(acc + (now - last), 100); last = now; while (acc >= 1000 / 60) { step(); acc -= 1000 / 60; } draw(); }
  requestAnimationFrame(frame);
}
window.SPY = { hookNear, S, input, step, draw, enterZone, startMission, tile, prefs };
look(); fit(); show(null);
document.fonts.load('8px "Press Start 2P"').finally(() => requestAnimationFrame(t => { last = t; frame(t); }));
}
