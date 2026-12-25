// Levels are built left to right. h = ground height in tiles, "up" = tiles above that ground.
// Safe limits for the hero's jump: steps up to 3 tiles, gaps up to 4 tiles.
const ROWS = 14, SOLID = 1, PLAT = 2, SPIKE = 3, BELT_R = 4, BELT_L = 5;

class Builder {
  constructor() { this.cols = []; this.extra = []; this.ents = []; this.s = 0; this.h = 4; }
  get x() { return this.cols.length; }
  flat(n, h = this.h, tile = SOLID) { this.s = this.x; this.h = h; for (let i = 0; i < n; i++) this.cols.push([h, tile]); return this; }
  gap(n) { this.s = this.x; for (let i = 0; i < n; i++) this.cols.push([0, 0]); return this; }
  put(dx, up, len, tile = PLAT) { for (let i = 0; i < len; i++) this.extra.push([this.s + dx + i, ROWS - this.h - up, tile]); return this; }
  spikes(dx, len = 1) { return this.put(dx, 1, len, SPIKE); }
  add(type, dx, up = 0, o = {}) { this.ents.push({ type, x: (this.s + dx) * 16, y: (ROWS - this.h - up) * 16, ...o }); return this; }
  gifts(dx, up, n) { for (let i = 0; i < n; i++) this.add('gift', dx + i * 1.5, up); return this; }
  // A lockable door with solid wall above it, so it can't be jumped over
  door(dx, need) { for (let r = 0; r < ROWS - this.h - 4; r++) this.extra.push([this.s + dx, r, SOLID]); return this.add('door', dx, 0, { need }); }
  done() {
    const w = this.x, grid = Array.from({ length: ROWS }, () => new Uint8Array(w));
    this.cols.forEach(([h, t], x) => { for (let r = ROWS - h; r < ROWS; r++) grid[r][x] = r === ROWS - h ? t : SOLID; });
    for (const [x, r, t] of this.extra) if (r >= 0 && x < w) grid[r][x] = t;
    return { w, grid, ents: this.ents };
  }
}

const ZONES = [
  { name: 'Silent Night Village', goal: 'Sneak past the snowmen', build(b) {
    b.flat(16).add('sign', 5, 0, { text: 'RUN THIS WAY' }).gifts(9, 0, 3);
    b.flat(9, 5).add('sign', 1, 0, { text: 'TAP JUMP' });
    b.flat(12, 4).add('goon', 9).add('sign', 1, 0, { text: 'TAP FIRE' });
    b.gap(2).flat(11).gifts(2, 0, 2).put(4, 3, 4).gifts(4.5, 3, 2).add('goon', 8);
    b.gap(3).flat(8, 5).gifts(3, 0, 2);
    b.flat(9, 7).add('goon', 6).flat(6, 5);
    b.gap(4).flat(10, 4).add('drone', 6, 4).add('cocoa', 8);
    b.flat(13).add('check', 2).spikes(7, 2).put(5, 3, 5).gifts(6, 3, 2).add('goon', 12);
    b.gap(3).flat(5, 6).add('gift', 2).gap(3).flat(5, 7).add('gift', 2).gap(3).flat(12, 4).add('goon', 5).add('check', 9);
    b.gap(9).add('mover', 0, 0, { tx: 6 }).gifts(3, 3, 3);
    b.flat(14).add('cane', 3).add('drone', 6, 4).add('goon', 8).add('goon', 11);
    b.flat(12, 5).gifts(2, 0, 3).add('exit', 9);
  } },
  { name: 'The Toy Factory', goal: 'Free 3 elves', build(b) {
    b.flat(12).gifts(5, 0, 3);
    b.flat(12, 4, BELT_R).add('nut', 9).gifts(3, 2, 2);
    b.flat(8).add('elf', 5);
    b.gap(3).flat(10, 5, BELT_L).add('gift', 4).add('nut', 7);
    b.flat(9, 7).add('goon', 6).add('cocoa', 2);
    b.gap(3).flat(8, 5).spikes(4, 1).add('drone', 5, 5);
    b.flat(14, 4).add('check', 1).put(4, 3, 3).put(8, 5, 4).add('elf', 9.5, 5).add('goon', 11).add('sign', 2, 0, { text: 'ELF UP HIGH' });
    b.gap(10).add('mover', 0, 0, { tx: 7 }).gifts(3, 3, 3);
    b.flat(12).add('nut', 6).add('nut', 10).put(3, 3, 4).gifts(3.5, 3, 2);
    b.flat(10, 6, BELT_L).add('drone', 5, 4).gifts(3, 0, 3);
    b.gap(4).flat(8, 6, BELT_R).spikes(4).gap(3).flat(8, 5).add('cane', 3).add('goon', 6);
    b.flat(16, 4).add('nut', 3).add('elf', 6).door(11, 'elves').add('exit', 14);
  } },
  { name: 'The Secret Base', goal: 'Find the 2 keycards', build(b) {
    b.flat(12).gifts(5, 0, 2).add('laser', 9, 0, { phase: 0 });
    b.flat(12).add('goon', 5).add('laser', 9, 0, { phase: 80 });
    b.flat(6, 6).add('cocoa', 3).flat(8, 4).add('nut', 5);
    b.gap(4).flat(13).put(2, 3, 3).put(6, 5, 3).add('cardR', 7, 5).gifts(2.5, 3, 1).add('drone', 5, 7).add('goon', 9).add('sign', 1, 0, { text: 'KEYCARD UP HIGH' });
    b.flat(9).door(3, 'cardR').add('check', 6);
    b.flat(8, 6).add('laser', 5, 0, { phase: 40 }).flat(6, 8).add('goon', 4);
    b.gap(4).flat(10, 5).spikes(4, 2).add('drone', 7, 4).gifts(7, 0, 2);
    b.gap(10).add('mover', 0, 0, { tx: 7 }).gifts(3, 3, 3);
    b.flat(16, 4).add('nut', 6).add('goon', 11).add('cane', 3);
    b.flat(4, 6).gap(3).flat(4, 8).add('cardB', 1.5).gap(3).flat(5, 6).add('goon', 3);
    b.flat(12, 4).add('laser', 4, 0, { phase: 0 }).add('laser', 8, 0, { phase: 70 });
    b.flat(12).door(4, 'cardB').gifts(5.5, 0, 2).add('exit', 9);
  } },
  { name: "Baron Humbug's Ice Fortress", goal: 'Beat the Baron. Free Santa!', build(b) {
    b.flat(12).gifts(4, 0, 3).add('goon', 10);
    b.gap(3).flat(6, 6).add('nut', 4).gap(4).flat(8, 6).add('drone', 4, 4).spikes(4).add('check', 6);
    b.gap(9).add('mover', 0, 0, { tx: 6 }).gifts(3, 3, 3);
    b.flat(12, 4).add('goon', 6).add('goon', 9).add('cocoa', 2);
    b.flat(6, 7).add('drone', 4, 4).gap(4).flat(6, 5).add('nut', 4);
    b.flat(12, 4).add('laser', 4, 0, { phase: 30 }).add('cocoa', 9);
    b.flat(4).add('check', 1).add('cane', 3);
    b.flat(30).add('boss', 22).put(5, 3, 3).put(21, 3, 3).add('cocoa', 6, 3).add('cage', 26, 5.5);
    b.arena = b.s;
  } },
];
function loadZone(i) { const b = new Builder(); ZONES[i].build(b); return { ...b.done(), arena: b.arena ? b.arena * 16 : null }; }
