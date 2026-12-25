// Levels are built left to right. h = ground height in tiles, "up" = tiles above that ground.
// Safe limits for the hero's jump: steps up to 3 tiles, gaps up to 4 tiles.
const ROWS = 14, SOLID = 1, PLAT = 2, SPIKE = 3, BELT_R = 4, BELT_L = 5, TRAP = 6;

class Builder {
  constructor() { this.cols = []; this.extra = []; this.ents = []; this.puz = {}; this.s = 0; this.h = 4; }
  get x() { return this.cols.length; }
  flat(n, h = this.h, tile = SOLID) { this.s = this.x; this.h = h; for (let i = 0; i < n; i++) this.cols.push([h, tile]); return this; }
  gap(n) { this.s = this.x; for (let i = 0; i < n; i++) this.cols.push([0, 0]); return this; }
  put(dx, up, len, tile = PLAT) { for (let i = 0; i < len; i++) this.extra.push([this.s + dx + i, ROWS - this.h - up, tile]); return this; }
  spikes(dx, len = 1) { return this.put(dx, 1, len, SPIKE); }
  add(type, dx, up = 0, o = {}) { this.ents.push({ type, x: (this.s + dx) * 16, y: (ROWS - this.h - up) * 16, ...o }); return this; }
  gifts(dx, up, n) { for (let i = 0; i < n; i++) this.add('gift', dx + i * 1.5, up); return this; }
  // Trap doors: each panel is 2 tiles wide and drops open shortly after it is stepped on
  trap(panels) { this.s = this.x; for (let i = 0; i < panels * 2; i++) this.cols.push([this.h, TRAP]); for (let i = 0; i < panels; i++) this.add('trap', i * 2); return this; }
  // Grapple point. len = how short the rope reels in (shorter lifts him higher)
  hook(dx, up, len = 58) { return this.add('hook', dx, up, { len }); }
  // Puzzle blocks to bump from below. 'code': match the symbols. 'lights': each bump flips that lamp and its neighbours.
  puzzle(id, kind, dx, state, goal, gap = 3) {
    this.puz[id] = { kind, start: state, state: [...state], goal, solved: false, known: kind !== 'code' };
    state.forEach((_, i) => { this.put(dx + i * gap, 4, 1, SOLID); this.add('block', dx + i * gap, 4, { puz: id, i }); });
    return this;
  }
  // A lockable door with solid wall above it, so it can't be jumped over
  door(dx, need) { for (let r = 0; r < ROWS - this.h - 4; r++) this.extra.push([this.s + dx, r, SOLID]); return this.add('door', dx, 0, { need }); }
  done() {
    const w = this.x, grid = Array.from({ length: ROWS }, () => new Uint8Array(w));
    this.cols.forEach(([h, t], x) => { for (let r = ROWS - h; r < ROWS; r++) grid[r][x] = r === ROWS - h ? t : t === TRAP ? 0 : SOLID; });
    for (const [x, r, t] of this.extra) if (r >= 0 && x < w) grid[r][x] = t;
    return { w, grid, ents: this.ents, puz: this.puz };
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

  // ----- Mission 2 -----
  { name: 'North Pole Rooftops', goal: 'Try your new grapple watch', build(b) {
    b.flat(13).add('sign', 4, 0, { text: 'NEW: GRAPPLE WATCH!' }).gifts(7, 0, 3);
    b.flat(9).add('sign', 3, 0, { text: 'JUMP, THEN TAP JUMP AGAIN' });
    b.gap(7).hook(3.5, 6.5).gifts(2, 2, 3);
    b.flat(11).add('goon', 8).add('gift', 4);
    b.gap(7).hook(3.5, 6.5).gifts(2, 2, 3);
    b.flat(10, 5).add('check', 2).add('peng', 7);
    b.gap(3).flat(8, 6).add('drone', 4, 4);
    b.flat(11, 4).add('sign', 3, 0, { text: 'HOOK UP HIGH' }).add('cocoa', 6).hook(10, 8, 34);
    b.flat(11, 8).gifts(2, 0, 3).add('goon', 8);
    b.flat(6, 6);
    b.gap(8).hook(4, 6.5).gifts(2.5, 2, 3);
    b.flat(23, 4).add('check', 1).add('intel', 4, 0, { puz: 'a' }).add('sign', 6, 0, { text: 'BUMP BLOCKS: MATCH THE CODE', high: 1 }).puzzle('a', 'code', 8, [1, 0, 3], [2, 0, 1]).door(18, 'a').add('exit', 20.5);
  } },
  { name: 'The Midnight Express', goal: 'Cross the runaway train', build(b) {
    b.flat(13, 5).gifts(5, 0, 3);
    b.gap(2).flat(12).add('peng', 9).gifts(4, 0, 2);
    b.gap(3).flat(11).add('goon', 8).add('drone', 4, 4);
    b.gap(7).hook(3.5, 6).gifts(2, 2, 3);
    b.flat(20).add('check', 1).add('sign', 3, 0, { text: 'LIGHT ALL 3 LAMPS\nBUMPS FLIP NEIGHBORS TOO', high: 1 }).puzzle('a', 'lights', 6, [0, 1, 0], [1, 1, 1]).door(16, 'a').add('cocoa', 18);
    b.gap(3).flat(10, 7).add('peng', 7);
    b.gap(3).flat(10, 5).put(3, 3, 4).add('intel', 5, 3, { puz: 'b' }).add('sign', 1, 0, { text: 'SECRET CODE UP HIGH' }).add('nut', 8);
    b.gap(7).hook(3.5, 6).gifts(2, 2, 3);
    b.flat(13).add('cane', 3).add('goon', 7).add('peng', 11);
    b.gap(3).flat(21).add('check', 1).puzzle('b', 'code', 5, [3, 3, 0], [0, 2, 3]).door(15, 'b').add('exit', 18);
  } },
  { name: 'The Star Vault', goal: 'Find 2 keycards. Crack the locks', build(b) {
    b.flat(12).gifts(4, 0, 2).add('laser', 9, 0, { phase: 0 });
    b.flat(9).add('nut', 6);
    b.flat(12, 4).add('goon', 5).hook(11, 8, 34);
    b.flat(8, 8).add('cardR', 4);
    b.flat(11, 4).hook(0, 8, 34).add('check', 3).door(8, 'cardR');
    b.flat(18).add('sign', 7.5, 0, { text: 'BUMPS FLIP NEIGHBORS TOO', high: 1 }).puzzle('a', 'lights', 3, [1, 0, 1], [1, 1, 1]).door(13, 'a').add('cocoa', 16);
    b.gap(8).hook(4, 6.5).gifts(2.5, 2, 3);
    b.flat(13, 5).put(3, 3, 3).put(7, 5, 3).add('cardB', 8, 5).add('peng', 10).add('sign', 1, 0, { text: 'KEYCARD UP HIGH' });
    b.flat(12, 5).add('laser', 3, 0, { phase: 0 }).add('laser', 8, 0, { phase: 80 });
    b.flat(26, 4).add('check', 1).door(4, 'cardB').add('intel', 7, 0, { puz: 'c' }).puzzle('c', 'code', 10, [0, 1, 2], [3, 2, 0]).door(20, 'c').add('exit', 23);
  } },
  { name: "Dr. Blizzard's Storm Station", goal: 'Beat Dr. Blizzard. Get the star!', build(b) {
    b.flat(12).gifts(4, 0, 3).add('peng', 9);
    b.gap(8).hook(4, 6.5).gifts(2.5, 2, 3);
    b.flat(9, 5).add('check', 1).add('goon', 7);
    b.gap(13).hook(3.5, 6).hook(9.5, 6).gifts(5, 3, 2);
    b.flat(9, 5).add('check', 2).add('cocoa', 5);
    b.flat(8, 7).add('nut', 5).add('drone', 3, 4);
    b.gap(3).flat(12, 4).add('laser', 5, 0, { phase: 20 }).add('peng', 10);
    b.flat(6).add('check', 1).add('cane', 3).add('cocoa', 4.5);
    b.flat(30).add('boss2', 19, 5).puzzle('shield', 'shield', 6, [0], [1]).put(21, 3, 5).hook(14, 5.8).add('cocoa', 2).add('cage', 26, 5.5, { star: 1 });
    b.extra.push([b.s + 23, ROWS - b.h - 7, SOLID]); b.add('block', 23, 7, { puz: 'shield', i: 1 });
    Object.assign(b.puz.shield, { start: [0, 0], state: [0, 0], goal: [1, 1] });
    b.arena = b.s;
  } },

  // ----- Mission 3 -----
  { name: 'Midnight Harbor', goal: 'Break in. Watch for mines!', build(b) {
    b.flat(14).add('sign', 4, 0, { text: 'NEW: SNOW BOMBS!' }).gifts(6, 0, 2).add('ammo', 10);
    b.flat(12).add('sign', 1, 0, { text: 'TAP BOMB' }).add('goon', 7).add('goon', 9);
    b.flat(14).add('sign', 1, 0, { text: 'SHOOT MINES FROM FAR' }).add('mine', 6).add('mine', 11);
    b.gap(3).flat(10, 5).add('mine', 4).add('peng', 8);
    b.gap(7).hook(3.5, 6).gifts(2, 2, 3);
    b.flat(12, 5).add('check', 2).add('storm', 4).add('goon', 7).add('goon', 9).add('nut', 10);
    b.flat(10, 7).add('drone', 4, 4).add('mine', 6);
    b.gap(3).flat(9, 5).add('cocoa', 3).add('nut', 6);
    b.gap(9).add('mover', 0, 0, { tx: 6 }).gifts(3, 3, 3);
    b.flat(13, 4).add('mine', 4).add('nut', 7).add('mine', 11);
    b.flat(8, 6).add('ammo', 3);
    b.gap(8).hook(4, 6.5).gifts(2.5, 2, 3);
    b.flat(15, 4).add('check', 1).add('goon', 6).add('peng', 9).add('exit', 12);
  } },
  { name: 'The Coal Mine', goal: 'Trap doors! Keep moving', build(b) {
    b.flat(12).add('sign', 5, 0, { text: 'TRAP DOORS: KEEP MOVING!' }).gifts(6, 0, 2);
    b.trap(2).flat(9).add('goon', 6).gifts(2, 0, 2);
    b.trap(3).gifts(1, 2, 3).flat(10).add('check', 2).add('nut', 7);
    b.flat(8, 6).add('cocoa', 3).trap(2).flat(7, 6).add('mine', 4);
    b.gap(7).hook(3.5, 6.5).gifts(2, 2, 3);
    b.flat(11, 4).add('ammo', 2).add('drone', 6, 4).add('goon', 8);
    b.trap(4).gifts(1.5, 2, 4).flat(8).add('check', 2).add('cane', 4);
    b.gap(3).flat(9, 5).add('peng', 6);
    b.flat(8, 4).add('check', 1).add('cocoa', 3).add('ammo', 5);
    b.flat(30).put(5, 3, 4).put(21, 3, 4).add('crack', 20).add('ammo', 6.5, 3, { again: 420 }).add('cocoa', 22.5, 3).add('exit', 27);
    b.arena = b.s;
  } },
  { name: 'The Frost Lab', goal: 'Crack the lab. Stop the tank', build(b) {
    b.flat(12).gifts(4, 0, 2).add('laser', 9, 0, { phase: 0 });
    b.flat(11).add('mine', 4).add('nut', 8);
    b.flat(25).add('check', 1).add('sign', 3, 0, { text: 'LIGHT ALL 4 LAMPS\nBUMPS FLIP NEIGHBORS TOO', high: 1 }).puzzle('a', 'lights', 6, [0, 1, 1, 0], [1, 1, 1, 1]).door(19, 'a').add('cocoa', 22);
    b.gap(8).hook(4, 6.5).gifts(2.5, 2, 3);
    b.flat(13, 5).add('sign', 1, 0, { text: 'KEYCARD UP HIGH' }).put(3, 3, 3).put(7, 5, 3).add('cardR', 8, 5).add('goon', 10);
    b.trap(3).flat(13, 5).add('check', 2).door(5, 'cardR').add('laser', 9, 0, { phase: 60 });
    b.flat(8, 7).add('peng', 6).add('drone', 3, 4);
    b.gap(3).flat(21, 4).add('intel', 3, 0, { puz: 'b' }).puzzle('b', 'code', 6, [2, 2, 1], [1, 3, 2]).door(16, 'b').add('storm', 18);
    b.flat(7).add('check', 1).add('cocoa', 3).add('ammo', 5);
    b.flat(30).put(4, 3, 4).put(22, 3, 4).add('tank', 19).add('ammo', 5.5, 3, { again: 330 }).add('ammo', 23.5, 3, { again: 330 }).add('cocoa', 2).add('exit', 27);
    b.arena = b.s;
  } },
  { name: 'The Midnight Tower', goal: 'Beat Agent Zero. Hit the big button!', build(b) {
    b.flat(13).add('storm', 5).add('goon', 9).add('goon', 11).add('nut', 12);
    b.gap(13).hook(3.5, 6.5).hook(9.5, 6.5).gifts(5, 3, 2);
    b.flat(10, 5).add('check', 1).add('mine', 4).add('nut', 7);
    b.trap(4).gifts(1.5, 2, 4).flat(6, 5).add('ammo', 3);
    b.flat(9, 7).add('laser', 4, 0, { phase: 30 }).add('drone', 6, 4);
    b.gap(7).hook(3.5, 5.5);
    b.flat(11, 4).add('check', 1).add('cocoa', 4).add('ammo', 6).add('sign', 9, 0, { text: 'THIS IS IT, AGENT!' });
    const a = b.x; b.flat(12).trap(1).flat(5).trap(1).flat(9);
    b.s = a; b.put(3, 3, 4).put(8, 5, 4).put(22, 3, 4).add('zero', 21).add('gold', 9.5, 5, { again: 1300 }).add('storm', 23.5, 3, { again: 1300 }).add('cocoa', 1.5, 0, { again: 1200 }).add('ammo', 4.5, 3, { again: 600 }).add('cage', 26, 5.5, { button: 1 });
    b.arena = a;
  } },
];
// Each mission is four zones on one clock (time is in seconds)
const MISSIONS = [
  { name: 'Save Christmas', first: 0, time: 300, brief: 'Baron Humbug has locked up Santa! You have 5 minutes, Agent Matthew.',
    orders: ['Sneak through the village', 'Free 3 elves in the toy factory', 'Find 2 keycards in the secret base', 'Beat the Baron and free Santa'] },
  { name: 'The Stolen Star', first: 4, time: 300, brief: "Dr. Blizzard stole the North Star! Santa can't find his way home. The elves built you a grapple watch.",
    orders: ['Swing across the rooftops', 'Cross the runaway train', 'Crack the star vault', 'Beat Dr. Blizzard, get the star'] },
  { name: 'Midnight Zero', first: 8, time: 480, brief: 'Agent Zero, your icy robot copy, will freeze time before midnight! You have 8 minutes and snow bombs.',
    orders: ['Break into the harbor', 'Beat Captain Cracker', 'Blow up the snow tank', 'Defeat Agent Zero'] },
];
function loadZone(i) { const b = new Builder(); ZONES[i].build(b); return { ...b.done(), arena: b.arena ? b.arena * 16 : null }; }
