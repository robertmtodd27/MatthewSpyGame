// Pixel art. Every character is a grid of letters; each letter is a colour in PAL.
const PAL = {
  K:'#10122b', W:'#ffffff', L:'#b9cdf0', R:'#e0304a', r:'#9c1730', G:'#2fae5b', g:'#1b7240',
  Y:'#ffd34d', y:'#c98a1b', O:'#ff8b2e', S:'#ffd2a8', s:'#e0a075', B:'#7a4a2b', b:'#4b2b18',
  N:'#3d4c94', n:'#2a356f', C:'#5fe3ff', c:'#2a9fd0', E:'#8d97b5', e:'#5a6386', H:'#7a4a2b', h:'#56321c',
  P:'#ff9bb0', M:'#a33b3b', T:'#3aa7a0',
};
const HAIRS = [['#7a4a2b','#56321c'],['#f0c75a','#c08f2c'],['#2b2230','#17121c'],['#d4622a','#97401a'],['#b98a55','#8a6236']];
const SKINS = [['#ffd2a8','#e0a075'],['#f0b987','#c98a5a'],['#c98a5c','#9c6238'],['#8d5a3a','#6a3f27'],['#5f3b28','#432719']];

function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// Turn rows of letters into a canvas with a dark outline.
function sprite(rows, pal = PAL, outline = '#10122b') {
  const w = Math.max(...rows.map(r => r.length)), h = rows.length;
  const c = mk(w + 2, h + 2), g = c.getContext('2d');
  const on = (x, y) => rows[y] && rows[y][x] && rows[y][x] !== '.' && rows[y][x] !== ' ';
  for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
    if (on(x, y)) g.fillStyle = pal[rows[y][x]] || '#f0f';
    else if (outline && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) g.fillStyle = outline;
    else continue;
    g.fillRect(x + 1, y + 1, 1, 1);
  }
  return c;
}
function flip(c) { const o = mk(c.width, c.height), g = o.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return o; }
function whiten(c) { const o = mk(c.width, c.height), g = o.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, o.width, o.height); return o; }
const pair = rows => { const r = sprite(rows), l = flip(r); return { r, l, wr: whiten(r), wl: whiten(l) }; };

const HEAD = [
  '....HHHHHHH.....',
  '...HHHHHHHHHH...',
  '..HHHHHHHHHHHH..',
  '..HHHHHHSHSHSH..',
  '..HhHSSSSSSSS...',
  '..HhSSSWKSSWK...',
  '..hSsSSWKSSWK...',
  '...sSSSSSSSSS...',
  '....SSSSSMMS....',
  '.....sSSSSS.....',
];
const BODY = [
  '....NNWRRRWN....',
  '...NNNNWRWNNN...',
  '...NNnNWWWNNNCC.',
  '...NNnNNWNNSEEEE',
  '...NNNnnnNNSEEEE',
  '...nNNNWNNN.Ee..',
  '....nNNNNN......',
];
const LEGS = {
  stand: ['....nnn.nnn.....', '....nnn.nnn.....', '....nnn.nnn.....', '....KKKKKKKK....'],
  run0:  ['...nnnnnnnn.....', '..nnn....nnn....', '.KKn......nnK...', '.KK........KK...'],
  run1:  ['....nnnnnn......', '....nnnnnn......', '...KK.nnn.......', '......KKKK......'],
  run2:  ['....nnnnnnn.....', '...nnn..nnn.....', '..KKK....nnn....', '..K......KKKK...'],
  jump:  ['...nnnnnnnn.....', '..nnnn.nnnn.....', '..KKn....nKK....', '...K......KK....'],
};
let HERO = {};
function buildHero(hair, skin) {
  const pal = { ...PAL, H: HAIRS[hair][0], h: HAIRS[hair][1], S: SKINS[skin][0], s: SKINS[skin][1] };
  HERO = {};
  for (const k in LEGS) {
    const r = sprite([...HEAD, ...BODY, ...LEGS[k]], pal, '#0b0d24');
    HERO[k] = { r, l: flip(r) };
  }
}

// Agent Zero: the hero's own shape, in ice colours
const ZERO = (() => { const pal = { ...PAL, H: '#eef4ff', h: '#b9cdf0', S: '#9ed6ee', s: '#6fa9cc', N: '#e6ecfa', n: '#a9b8dc', W: '#ff5a5a', R: '#10122b', M: '#2a4a7a' }, o = {}; for (const k in LEGS) { const r = sprite([...HEAD, ...BODY, ...LEGS[k]], pal, '#0b0d24'), l = flip(r); o[k] = { r, l, wr: whiten(r), wl: whiten(l) }; } return o; })();

const HAT = sprite(['......RRRR......', '....RRRRRRRR....', '.WWRRRRRRRRRR...', '.WW.WWWWWWWWWW..', '....WWWWWWWWWW..']);

const SPR = {
  // Snowman henchman, in shades and a black hat
  goon: pair([
    '.....KKKKKK.....', '.....KKKKKK.....', '.....RRRRRR.....', '...KKKKKKKKKK...',
    '....WWWWWWWW....', '....WKKKWKKK....', '....WKKKWKKK....', '....WWWWWWOOOO..',
    '....LWWWWWWW....', '.....RRRRRR.....', '....WWWWWrRW....', '...WWWWWWWRWW...',
    '..WWWWWWKWWWWB..', '..WWWWWWWWWWBBB.', '..LWWWWWKWWWWWB.', '..LWWWWWWWWWWW..',
    '..LLWWWWKWWWWL..', '...LLLWWWWWLL...', '....LLLLLLLL....']),
  nut: [0, 1].map(f => pair([
    '....NNNNNN....', '....NNNNNN....', '....NYYYYN....', '...KKKKKKKK...', '....SSSSSS....', '....SKSSKS....',
    '....PSSSSP....', '....WKWKWK....', '....WWWWWW....', '..YYRWWWWRYY..', '..RRRYRRYRRR..', '..RRRRYYRRRR..',
    '..RRRYRRYRRR..', '..rr.RRRR.rr..', '..SS.KYYK.SS..', '.....WWWW.....',
    ...(f ? ['....WWWWWW....', '...KKK..KKK...', '...KK....KKK..'] : ['.....WWWW.....', '....KKKKK.....', '....KKKKKK....'])])),
  drone: [0, 1].map(f => pair([
    f ? '.EEEEEEEEEEEE.' : '....EEEEEE....', '......EE......', '.....YYYY.....', '....RRRRRR....', '...RPRRRRRR...', '..RPRRRRRRRR..',
    '..YYYYYYYYYY..', '..RRKKRRKKRR..', '..RRWKRRWKRR..', '...RRRRRRRR...', '....rRKKRr....', '.....rrrr.....'])),
  peng: pair([
    '....KKKKKK....', '...KKKKKKKK...', '...KKKWWWWK...', '...KRRRRRRR...', '...KKKWKWKO...', '...KKKWWWOOO..', '....NNNNNN....', '...KKRWWRWK...', '..KKKWRRWWKK..',
    '..KKWWWWWWKK..', '..KKWWWWWWKK..', '..K.WWWWWW.K..', '....WWWWWW....', '...OOO..OOO...']),
  slide: pair([
    '..................', '..KKKKKKKKKKKKK...', '.KKKKKKKKKKKWWWK..', 'KKNNKKKKKKKRRRRRR.', 'OOKWWWWWWKKKWKWOO.', 'OO.WWWWWWWWKWWWOOO', '....WWWWWWWWWW....']),
  storm: sprite(['...CCCCCC..', 'EEEEEEEEEEW', 'EcccccccccW', 'EEEEEEEEEEW', '...CCCCCC..', '.EE..ee....', '.EE..ee....']),
  gold: sprite(['...........', 'YYYYYYYYYYW', 'YWWWWWWYYYW', 'yYYYYYYYYYy', '.YYy.y.....', '.YYyyy.....', '.YYy.......']),
  ammo: sprite(['....YY...', '...CCCC..', '..CCWCCC.', '.CWCCCCCc', '.CCCCCCCc', '.CCCCCCcc', '..CCCCcc.', '...cccc..']),
  bomb: sprite(['..YY..', '.CCCC.', 'CWCCCc', 'CCCCCc', '.Cccc.']),
  zbomb: sprite(['..YY..', '.RRRR.', 'RWRRRr', 'RRRRRr', '.Rrrr.']),
  star: sprite([
    '.........YY.........', '.........YY.........', '........YYYY........', '........YWWY........', '.......YYWWYY.......', '.......YWWWWY.......', 'YYYYYYYYWWWWYYYYYYYY', '.YYYWWWWWWWWWWWWYYY.',
    '...YYWWKWWWWKWWYY...', '....YYWKWWWWKWYY....', '.....YWWWWWWWWY.....', '.....YWWKKKKWWY.....', '....YYWWWWWWWWYY....', '....YWWWYYYYWWWY....', '...YYWYYY..YYYWYY...', '...YYYY......YYYY...', '..YYY..........YYY..']),
  elf: pair([
    '.....YG.....', '....GGGG....', '...GGGGGG...', '...RRRRRR...', '.SSSSSSSSSS.', '..SSKSSKSS..', '...SSSSSS...', '...SSMMSS...',
    '...RGGGGR...', '..GGGYYGGG..', '..S.GGGG.S..', '....KYYK....', '....RWRW....', '....WRWR....', '...GGGGGG...']),
  santa: pair([
    '.......RRRRRR.......', '.....RRRRRRRRRR.....', '...WWRRRRRRRRRR.....', '...WWWWWWWWWWWWW....', '.....WWWWWWWWWWW....',
    '.....SSSSSSSSSS.....', '.....SSKSSSSKSS.....', '.....PSSSssSSPS.....', '....WWWWWWWWWWWW....', '....WWWWWMMWWWWW....',
    '....WWWWWWWWWWWW....', '...RRWWWWWWWWWWRR...', '..RRRRWWWWWWWWRRRR..', '.RRRRRRWWWWWWRRRRRR.', '.RRRRRRRWWWWRRRRRRR.',
    '.RRrRRRRRWWRRRRRrRR.', '.WWrRRRRRWWRRRRRrWW.', '.GGKKKKKYYYYKKKKKGG.', '...RRRRRYYYYRRRRR...', '...RRRRRRWWRRRRRR...',
    '...WWWWWWWWWWWWWW...', '....RRRRR..RRRRR....', '....KKKKK..KKKKK....', '...KKKKKK..KKKKKK...']),
  deer: [0, 1].map(f => sprite([
    '..............B.B.B.', '..............BBB.B.', '................BB..', '...............BBBB.', '...............BKBBB', '...............BBBBR',
    '..............BBBB..', '.b.BBBBBBBBBBBRRR...', '..BBBBBBBBBBBBBB....', '..BBBBBBBBBBBBB.....', '..BBBWWWWWBBBB......',
    ...(f ? ['..BB......BBB.......', '.BB.........BB......', 'KK...........KK.....'] : ['..BBB.....BB........', '...BB....BB.........', '....KK..KK..........'])])),
  sleigh: sprite([
    '........................YY..', 'RRR....................YY...', 'RRRR..................RRR...', 'YRRRR................RRRR...', '.YRRRRRRRRRRRRRRRRRRRRRRR...',
    '.YRRRRRRYRRRRRYRRRRRYRRR....', '..YRRRRYYYRRRYYYRRRYYYR.....', '..YYRRRRYRRRRRYRRRRRYRY.....', '...YYYYYYYYYYYYYYYYYYY......', '....y....y.......y..........', '.yyyyyyyyyyyyyyyyyyyyyyyy...']),
  heart: sprite(['.RR.RR.', 'RPRRRRR', 'RRRRRRR', '.RRRRR.', '..RRR..', '...R...']),
  noheart: sprite(['.ee.ee.', 'eeeeeee', 'eeeeeee', '.eeeee.', '..eee..', '...e...']),
  gifts: [['R', 'Y'], ['G', 'W'], ['N', 'P'], ['P', 'R']].map(([a, b]) => sprite([
    '..bb.bb..', '...bbb...', 'aaaabaaaa', 'aaaabaaaa', 'bbbbbbbbb', 'aaaabaaaa', 'aaaabaaaa', 'aaaabaaaa'].map(r => r.replace(/[ab]/g, m => m === 'a' ? a : b)))),
  cocoa: sprite(['..W..W...', '...W..W..', '..W..W...', 'WWWWWWW..', 'BbBBbBRWW', 'RRRRRRR.W', 'RRWWWRRWW', 'RRWWWRR..', '.RRRRR...']),
  cane: sprite(['..RRWW...', '.WWRRWW..', '.RR..RR..', '.WW..WW..', '.....RR..', '.....WW..', '.....RR..', '.....WW..', '.....RR..']),
  cardR: sprite(['RRRRRRRRRRR', 'RWWWRRRRRRR', 'RWKWRWWWWWR', 'RWWWRRRRRRR', 'RRRRRWWWRRR', 'RRRRRRRRRRR', 'KKKKKKKKKKK']),
  cardB: sprite(['ccccccccccc', 'cWWWccccccc', 'cWKWcWWWWWc', 'cWWWccccccc', 'cccccWWWccc', 'ccccccccccc', 'KKKKKKKKKKK']),
  snow: sprite(['.WW.', 'WWWL', 'WWWL', '.LL.']),
  coal: sprite(['.EE..', 'EeeK.', 'eKKKK', '.KKK.'], PAL, '#ff8b2e'),
  bolt: sprite(['CCWWWW', 'CWWWWW', 'CCWWWW'], PAL, '#2a9fd0'),
};

// Baron Humbug in his coal-powered mech
const BOSS = [0, 1].map(f => {
  const c = mk(52, 50), g = c.getContext('2d');
  const q = (k, x, y, w, h) => { g.fillStyle = PAL[k] || k; g.fillRect(x, y, w, h); };
  q('K', 9, 1, 34, 24); q('c', 11, 3, 30, 20); q('C', 12, 4, 28, 4);            // cockpit glass
  q('K', 20, 0, 12, 7); q('g', 21, 1, 10, 5); q('Y', 21, 5, 10, 1); q('K', 17, 7, 18, 2); // top hat
  q('S', 20, 9, 12, 9); q('K', 22, 11, 3, 2); q('K', 28, 11, 3, 2); q('K', 21, 9, 4, 1); q('K', 28, 9, 4, 1); // face
  q('s', 25, 12, 3, 4); q('E', 18, 15, 6, 2); q('E', 29, 15, 6, 2); q('r', 24, 17, 5, 1); q('g', 17, 18, 18, 5); q('R', 24, 18, 4, 3);
  q('K', 4, 23, 44, 17); q('r', 6, 25, 40, 13); q('R', 6, 25, 40, 4); q('K', 18, 29, 16, 8); q('O', 20, 31, 12, 4); q('Y', 22, 32, 8, 2); // furnace belly
  for (const x of [8, 14, 36, 42]) q('Y', x, 34, 2, 2);
  q('K', 0, 24, 8, 16); q('E', 1, 25, 5, 9); q('e', 1, 34, 6, 5); q('K', 44, 24, 8, 16); q('E', 46, 25, 5, 9); q('e', 45, 34, 6, 5); // arms
  const a = f ? 0 : 2, b = f ? 2 : 0;
  q('K', 10, 40, 12, 10 - a); q('e', 12, 40, 8, 5); q('E', 11, 45 - a, 10, 4); q('K', 30, 40, 12, 10 - b); q('e', 32, 40, 8, 5); q('E', 31, 45 - b, 10, 4);
  return { r: c, w: whiten(c) };
});

// Dr. Blizzard in his ice saucer
const BOSS2 = (() => {
  const c = mk(56, 40), g = c.getContext('2d');
  const q = (k, x, y, w, h) => { g.fillStyle = PAL[k] || k; g.fillRect(x, y, w, h); };
  q('K', 13, 1, 30, 22); q('#bfeeff', 15, 3, 26, 20); q('#fff', 17, 4, 6, 2);
  q('K', 19, 3, 18, 17); q('W', 20, 4, 16, 6); q('W', 18, 6, 3, 8); q('W', 35, 6, 3, 8); q('S', 21, 8, 14, 11);   // wild white hair
  q('K', 21, 9, 14, 5); q('C', 22, 10, 5, 3); q('C', 29, 10, 5, 3); q('W', 23, 10, 1, 1); q('W', 30, 10, 1, 1); q('M', 25, 16, 7, 1); q('#e9f3ff', 18, 18, 20, 5); // goggles, coat
  q('K', 4, 21, 48, 13); q('K', 0, 24, 56, 7); q('#6f7fd0', 5, 22, 46, 5); q('#4a55a8', 2, 26, 52, 4); q('#39407f', 7, 29, 42, 4);
  for (let x = 6; x < 50; x += 9) { q('Y', x, 26, 4, 3); }
  for (const x of [10, 24, 38]) for (let i = 0; i < 6; i++) q(i ? '#9be8fa' : 'W', x + (i >> 1), 34 + i, 8 - (i >> 1) * 2, 1);
  return { r: c, w: whiten(c) };
})();

// Captain Cracker, the Snow Tank and Agent Zero's mech
const rectArt = (w, h, fn) => { const c = mk(w, h), g = c.getContext('2d'); fn((k, x, y, ww, hh) => { g.fillStyle = PAL[k] || k; g.fillRect(x, y, ww, hh); }); const l = flip(c); return { r: c, l, wr: whiten(c), wl: whiten(l) }; };
const CRACK = [0, 1].map(f => rectArt(46, 50, q => {
  q('K', 9, 0, 22, 13); q('N', 11, 1, 18, 9); q('Y', 11, 9, 18, 3); q('Y', 18, 3, 4, 4);          // shako
  q('K', 8, 12, 24, 14); q('S', 10, 13, 20, 7); q('K', 16, 14, 4, 4); q('K', 24, 14, 4, 4); q('R', 17, 15, 2, 2); q('R', 25, 15, 2, 2); // face
  q('W', 10, 19, 20, 6); for (let i = 0; i < 5; i++) q('K', 13 + i * 3, 20, 1, 4);
  q('K', 5, 25, 30, 16); q('r', 7, 26, 26, 14); q('R', 9, 26, 22, 12); q('Y', 19, 26, 2, 12); for (const y of [28, 32, 36]) q('Y', 13, y, 14, 1);
  q('Y', 5, 25, 7, 3); q('Y', 28, 25, 7, 3); q('K', 2, 28, 7, 12); q('r', 3, 29, 5, 8);
  const a = f ? 3 : 0; q('K', 9 - a, 40, 10, 10); q('W', 11 - a, 40, 6, 5); q('K', 21 + a, 40, 10, 10); q('W', 23 + a, 40, 6, 5);
}));
const SHIELD = rectArt(10, 34, q => { q('K', 0, 0, 10, 34); q('Y', 1, 1, 8, 32); q('R', 2, 3, 6, 28); q('W', 4, 8, 2, 18); q('W', 2, 15, 6, 3); });
const TANK = [0, 1].map(f => rectArt(66, 44, q => {
  q('K', 44, 12, 22, 9); q('E', 45, 14, 20, 5); q('e', 60, 12, 5, 9);                              // barrel
  q('K', 17, 4, 32, 18); q('W', 19, 6, 28, 14); q('L', 19, 16, 28, 4); q('K', 25, 0, 14, 6); q('E', 27, 1, 10, 4);
  q('K', 24, 9, 18, 6); q('#ff5a4a', 27, 10, 4, 4); q('#ff5a4a', 35, 10, 4, 4);                    // angry eyes
  q('K', 2, 20, 60, 14); q('L', 4, 21, 56, 11); q('W', 4, 21, 56, 5); for (const x of [8, 20, 32, 44, 54]) q('e', x, 28, 2, 2);
  q('K', 0, 31, 64, 13); q('e', 2, 33, 60, 9); for (let i = 0; i < 5; i++) { q('K', 4 + i * 12, 34, 8, 7); q('E', 6 + i * 12, 35, 4, 5); } for (let i = 0; i < 8; i++) q('K', 3 + i * 8 + f * 4, 42, 4, 2);
}));
const MECH = [0, 1].map(f => rectArt(64, 60, q => {
  q('K', 20, 0, 24, 22); q('#bfeeff', 22, 2, 20, 18);                                              // cockpit; Zero is drawn inside
  q('K', 8, 20, 48, 22); q('#e6ecfa', 10, 22, 44, 18); q('#a9b8dc', 10, 34, 44, 6); q('K', 25, 25, 14, 12); q('C', 27, 27, 10, 8); q('W', 30, 29, 4, 4); q('#ff5a4a', 13, 25, 7, 3); q('#ff5a4a', 44, 25, 7, 3);
  q('K', 0, 22, 11, 22); q('#a9b8dc', 2, 24, 7, 18); q('K', 50, 24, 14, 12); q('E', 52, 26, 11, 8); q('C', 60, 28, 4, 4); // arm, freeze cannon
  const a = f ? 0 : 2, b = 2 - a; q('K', 13, 41, 14, 19 - a); q('E', 15, 42, 10, 8); q('#e6ecfa', 13, 52 - a, 13, 6); q('K', 37, 41, 14, 19 - b); q('E', 39, 42, 10, 8); q('#e6ecfa', 38, 52 - b, 13, 6);
}));

// Puzzle symbols: each has its own shape as well as its own colour
const SYMBOLS = [
  sprite(['...YY...', '...YY...', 'YYYYYYYY', '.YYYYYY.', '..YYYY..', '.YYYYYY.', '.YY..YY.'], PAL, null),
  sprite(['...GG...', '..GGGG..', '...GG...', '..GGGG..', '.GGGGGG.', 'GGGGGGGG', '...BB...'], PAL, null),
  sprite(['.RR..RR.', 'RRRRRRRR', 'RRRRRRRR', 'RRRRRRRR', '.RRRRRR.', '..RRRR..', '...RR...'], PAL, null),
  sprite(['C..CC..C', '.C.CC.C.', '..CCCC..', 'CCCCCCCC', '..CCCC..', '.C.CC.C.', 'C..CC..C'], PAL, null),
];

// ---------- Tiles & parallax backgrounds, one look per zone ----------
function rng(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }

const LOOK = [
  { sky: ['#1a1c5c', '#2d2a7c', '#51409c', '#8c55a8', '#d97a9e', '#ffb58a'], body: '#4b4f96', dark: '#383a78', cap: '#ffffff', cap2: '#b9cdf0', snow: 1 },
  { sky: ['#5c2536', '#662a3a', '#6e2f3e', '#743342', '#7a3746', '#803b4a'], body: '#a5673a', dark: '#7d4826', cap: '#e0304a', cap2: '#ffffff', snow: 0 },
  { sky: ['#1f4550', '#234c57', '#27535e', '#2b5a65', '#2f616c', '#336873'], body: '#76869c', dark: '#525f76', cap: '#ffd34d', cap2: '#2a2f45', snow: 0 },
  { sky: ['#0e2a5a', '#123a70', '#175088', '#1d6a9e', '#2a8ab5', '#4fb3cf'], body: '#5db4dc', dark: '#3a86b8', cap: '#eaffff', cap2: '#9be8fa', snow: 1 },
  { sky: ['#0c2438', '#12384f', '#1a5068', '#2a7082', '#4f9a9c', '#94cdb8'], body: '#9a4f58', dark: '#74363f', cap: '#ffffff', cap2: '#c3e2ea', snow: 1 },
  { sky: ['#17133a', '#2a1c52', '#46286a', '#70367a', '#a84a78', '#e8806c'], body: '#2c7a58', dark: '#1c573d', cap: '#ffffff', cap2: '#ffd34d', snow: 2, move: 5 },
  { sky: ['#2a1c4c', '#302056', '#362460', '#3c286a', '#422c74', '#48307e'], body: '#7a68b8', dark: '#584a92', cap: '#ffd34d', cap2: '#c98a1b', snow: 0 },
  { sky: ['#1b2338', '#252f4a', '#313e5e', '#415173', '#556788', '#70839f'], body: '#7587a6', dark: '#55647f', cap: '#ffffff', cap2: '#5fe3ff', snow: 2, move: 1.5 },
  { sky: ['#0a1838', '#10244e', '#173468', '#234a82', '#38669a', '#6391b4'], body: '#8a5f42', dark: '#64422d', cap: '#ffffff', cap2: '#c3d6ee', snow: 1 },
  { sky: ['#1c1216', '#22161a', '#291a1e', '#301f21', '#382425', '#402a29'], body: '#5f4a48', dark: '#432f32', cap: '#e88a3c', cap2: '#8c4a24', snow: 0 },
  { sky: ['#4d8cab', '#5796b4', '#62a1bd', '#6dabc5', '#79b5cd', '#86bfd5'], body: '#dbe7f2', dark: '#a7bace', cap: '#22b8d8', cap2: '#157c9c', snow: 0 },
  { sky: ['#120a24', '#220f32', '#3a1440', '#5c1c48', '#8c2c4a', '#c85048'], body: '#4a3a62', dark: '#33264a', cap: '#ffd34d', cap2: '#b8761e', snow: 1 },
];

function buildTiles(z) {
  const L = LOOK[z], T = {}, make = fn => { const c = mk(16, 16); fn(c.getContext('2d')); return c; };
  const q = (g, col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const body = g => {
    q(g, L.body, 0, 0, 16, 16);
    if (z === 0) { q(g, L.dark, 3, 4, 4, 2); q(g, L.dark, 10, 10, 4, 2); q(g, '#6166ae', 9, 3, 2, 1); }
    if (z === 1) { q(g, L.dark, 0, 7, 16, 1); q(g, L.dark, 0, 15, 16, 1); q(g, L.dark, 5, 0, 1, 7); q(g, L.dark, 12, 8, 1, 7); q(g, '#c4824e', 0, 0, 16, 1); }
    if (z === 2) { q(g, L.dark, 0, 0, 16, 1); q(g, L.dark, 0, 0, 1, 16); q(g, '#94a4ba', 1, 1, 15, 1); q(g, L.dark, 3, 4, 1, 1); q(g, L.dark, 13, 4, 1, 1); q(g, L.dark, 3, 13, 1, 1); q(g, L.dark, 13, 13, 1, 1); }
    if (z === 4) { q(g, L.dark, 0, 7, 16, 1); q(g, L.dark, 0, 15, 16, 1); q(g, L.dark, 4, 0, 1, 7); q(g, L.dark, 12, 8, 1, 7); q(g, '#b5646c', 5, 0, 11, 1); q(g, '#b5646c', 0, 8, 12, 1); }
    if (z === 5) { q(g, '#3c9a70', 0, 0, 16, 1); q(g, L.dark, 0, 14, 16, 2); q(g, '#10122b', 2, 3, 12, 8); q(g, '#ffd76a', 3, 4, 10, 6); q(g, '#fff3b0', 4, 5, 3, 2); q(g, '#ffd34d', 0, 13, 16, 1); }
    if (z === 6) { q(g, L.dark, 0, 0, 16, 1); q(g, L.dark, 0, 0, 1, 16); q(g, '#9a8ad8', 1, 1, 15, 1); q(g, '#ffd34d', 7, 7, 3, 3); q(g, L.dark, 8, 10, 1, 1); }
    if (z === 7) { q(g, L.dark, 0, 0, 16, 1); q(g, L.dark, 0, 0, 1, 16); q(g, '#94a6c4', 1, 1, 15, 1); q(g, L.dark, 4, 5, 9, 1); q(g, L.dark, 4, 8, 9, 1); q(g, L.dark, 4, 11, 9, 1); }
    if (z === 8) { q(g, L.dark, 0, 5, 16, 1); q(g, L.dark, 0, 11, 16, 1); q(g, L.dark, 10, 0, 1, 5); q(g, L.dark, 4, 6, 1, 5); q(g, L.dark, 12, 12, 1, 4); q(g, '#a87a58', 0, 6, 4, 1); }
    if (z === 9) { q(g, L.dark, 2, 3, 5, 3); q(g, '#1c1216', 9, 8, 5, 4); q(g, '#7d6664', 9, 7, 4, 1); q(g, L.dark, 3, 12, 4, 2); q(g, '#7d6664', 2, 2, 4, 1); }
    if (z === 10) { q(g, L.dark, 0, 0, 16, 1); q(g, L.dark, 0, 0, 1, 16); q(g, '#ffffff', 1, 1, 15, 2); q(g, L.dark, 12, 12, 2, 2); }
    if (z === 11) { q(g, L.dark, 0, 7, 16, 1); q(g, L.dark, 0, 15, 16, 1); q(g, L.dark, 8, 0, 1, 7); q(g, L.dark, 2, 8, 1, 7); q(g, '#64507f', 0, 0, 8, 1); q(g, '#64507f', 3, 8, 13, 1); }
    if (z === 3) { q(g, L.dark, 0, 15, 16, 1); q(g, L.dark, 15, 0, 1, 16); q(g, '#9be0f5', 2, 3, 5, 1); q(g, '#9be0f5', 3, 5, 2, 1); q(g, L.dark, 9, 10, 4, 1); }
  };
  const cap = g => {
    if (z > 8) { q(g, L.cap2, 0, 0, 16, 5); q(g, L.cap, 0, 0, 16, 3); }
    if (z === 6) { q(g, L.cap2, 0, 0, 16, 5); q(g, L.cap, 0, 0, 16, 3); q(g, '#fff3b0', 2, 1, 5, 1); }
    if (z === 0 || z === 3 || z === 4 || z === 5 || z === 7 || z === 8) { q(g, L.cap2, 0, 0, 16, 6); q(g, L.cap, 0, 0, 16, 4); q(g, L.cap, 2, 4, 4, 1); q(g, L.cap2, 9, 6, 4, 2); }
    if (z === 1) { q(g, L.cap2, 0, 0, 16, 5); for (let i = 0; i < 16; i += 8) { q(g, L.cap, i, 0, 4, 5); } q(g, '#5b2a16', 0, 5, 16, 1); }
    if (z === 2) { q(g, L.cap, 0, 0, 16, 4); for (let y = 0; y < 4; y++) { q(g, L.cap2, 3 - y, y, 4, 1); q(g, L.cap2, 11 - y, y, 4, 1); } q(g, '#2a2f45', 0, 4, 16, 1); }
  };
  T.body = make(body);
  T.top = make(g => { body(g); cap(g); });
  T.plat = make(g => { q(g, L.dark, 0, 0, 16, 8); q(g, L.body, 0, 0, 16, 6); cap(g); q(g, '#10122b', 0, 8, 16, 1); });
  T.trap = make(g => { q(g, '#10122b', 0, 0, 16, 9); q(g, '#8d97b5', 0, 1, 16, 6); q(g, '#ff8b2e', 0, 1, 16, 2); for (let x = 0; x < 16; x += 6) q(g, '#10122b', x, 1, 3, 2); q(g, '#5a6386', 0, 6, 16, 1); });
  T.spike = make(g => { for (const x of [0, 8]) for (let i = 0; i < 10; i++) { const w = Math.max(1, Math.round(i * .8)); q(g, z === 2 ? '#ff5a4a' : '#eaffff', x + 4 - (w >> 1), 6 + i, w, 1); q(g, '#3a86b8', x + 4 + (w >> 1), 6 + i, 1, 1); } });
  T.belt = [0, 1, 2, 3].map(k => make(g => { body(g); q(g, '#2a2f45', 0, 0, 16, 7); q(g, '#8d97b5', 0, 0, 16, 1); for (let i = -8; i < 16; i += 8) { q(g, '#ffd34d', i + k * 2, 2, 3, 1); q(g, '#ffd34d', i + k * 2 + 2, 3, 3, 1); q(g, '#ffd34d', i + k * 2, 4, 3, 1); } }));
  return T;
}

function buildBG(z) {
  const L = LOOK[z], R = rng(77 + z * 13), W = 512, H = 216;
  const far = mk(W, H), mid = mk(W, H), near = mk(W, H);
  const F = far.getContext('2d'), M = mid.getContext('2d'), N = near.getContext('2d');
  const q = (g, c, x, y, w, h) => { g.fillStyle = c; x = Math.round(x); g.fillRect(x, Math.round(y), w, h); if (x + w > W) g.fillRect(x - W, Math.round(y), w, h); };
  const band = H / 6;
  L.sky.forEach((c, i) => {
    q(F, c, 0, i * band, W, band + 1);
    if (i && z !== 1 && z !== 2 && z !== 6 && z !== 9 && z !== 10) for (let x = 0; x < W; x += 4) { q(F, c, x, i * band - 2, 2, 2); q(F, c, x + 2, i * band - 6, 1, 1); }
  });
  const pine = (g, x, base, s, c, c2) => { for (let i = 0; i < s; i++) { const w = 2 + ((i % 8) + (i >> 3) * 3) * 1.4 | 0; q(g, i % 8 < 2 && c2 ? c2 : c, x - (w >> 1), base - s + i, w, 1); } q(g, c, x - 1, base, 3, 4); };
  const ridge = (g, c, base, amp, f, snow) => { for (let x = 0; x < W; x++) { const a = x / W * Math.PI * 2; const y = base - Math.abs(Math.sin(a * f)) * amp - Math.sin(a * f * 3 + 1) * amp * .18; q(g, c, x, y, 1, H); if (snow && y < base - amp * .55) q(g, snow, x, y, 1, 6 + ((x * 7) % 5)); } };

  if (z === 0 || z === 3) for (let i = 0; i < 90; i++) q(F, R() < .3 ? '#ffe9a8' : '#ffffff', R() * W, R() * 110, 1, 1);
  if (z === 4 || z === 5) for (let i = 0; i < 80; i++) q(F, '#ffffff', R() * W, R() * 90, 1, 1);
  if (z === 4) {
    ridge(M, '#1f5a70', 130, 40, 2, '#8fd0d6');
    q(M, '#17405a', 236, 52, 40, 170); q(M, '#0f2c42', 230, 48, 52, 6);                          // clock tower
    for (let i = 0; i < 26; i++) q(M, '#ffffff', 256 - i, 22 + i, i * 2 || 1, 1);
    for (let i = -13; i <= 13; i++) { const w = Math.sqrt(169 - i * i) | 0; q(M, '#fff3cf', 256 - w, 76 + i, w * 2, 1); }
    q(M, '#17405a', 255, 66, 2, 11); q(M, '#17405a', 255, 75, 8, 2);
    for (let x = 0; x < W; x += 64) {
      const h = 40 + R() * 34 | 0, y = 196 - h; q(N, ['#234a66', '#3a4a70', '#2b5a60'][x / 64 % 3], x + 2, y, 58, h + 20);
      for (let i = 0; i < 20; i++) q(N, i < 5 ? '#ffffff' : '#c3e2ea', x + 31 - i * 1.6, y - 20 + i, i * 3.2 + 1, 1);
      for (const dx of [9, 26, 43]) for (let yy = y + 8; yy < 190; yy += 18) if (R() < .7) { q(N, '#ffd76a', x + dx, yy, 8, 10); q(N, '#234a66', x + dx + 3, yy, 1, 10); }
    }
  }
  if (z === 5) {
    ridge(M, '#54306e', 150, 60, 3, '#e0b4d4');
    for (let x = 6; x < W; x += 24) pine(N, x + R() * 10, 196, 34 + R() * 34 | 0, '#2a1c4a', '#6a4a86');
    for (const x of [60, 316]) { q(N, '#1c1436', x, 70, 4, 140); q(N, '#1c1436', x - 12, 78, 28, 3); q(N, '#1c1436', x - 9, 88, 22, 2); }
    q(N, '#b9a0d0', 0, 192, W, 30);
  }
  if (z === 6) {
    for (let y = 0; y < H; y += 24) for (let x = 0; x < W; x += 32) { q(F, '#241742', x, y, 1, 24); q(F, '#241742', x, y, 32, 1); q(F, '#5a4296', x + 15, y + 11, 2, 2); }
    for (const x0 of [90, 346]) { for (const [r, c] of [[50, '#1c1236'], [46, '#8a7ac0'], [38, '#5f5096'], [30, '#8a7ac0'], [26, '#6e5fa8']]) for (let i = -r; i <= r; i++) { const w = Math.sqrt(r * r - i * i) | 0; q(M, c, x0 - w, 92 + i, w * 2, 1); } for (let a = 0; a < 8; a++) q(M, '#ffd34d', x0 + Math.cos(a * Math.PI / 4) * 42 - 2, 92 + Math.sin(a * Math.PI / 4) * 42 - 2, 4, 4); q(M, '#ffd34d', x0 - 20, 90, 40, 4); q(M, '#ffd34d', x0 - 2, 72, 4, 40); }
    for (let x = 10; x < W; x += 128) { for (let r = 0; r < 4; r++) for (let i = 0; i <= 5 - r; i++) { q(N, '#c98a1b', x + i * 13 + r * 6, 152 - r * 7, 12, 6); q(N, '#ffd34d', x + i * 13 + r * 6 + 1, 152 - r * 7, 10, 3); } q(N, '#1c1236', x - 6, 158, 94, 4); }
  }
  if (z === 8) {
    for (let i = 0; i < 80; i++) q(F, '#ffffff', R() * W, R() * 90, 1, 1);
    for (let i = -24; i <= 24; i++) { const w = Math.sqrt(576 - i * i) | 0; q(F, '#e6eeff', 300 - w, 52 + i, w * 2, 1); }
    q(M, '#2b5078', 0, 160, W, 60); for (let i = 0; i < 60; i++) q(M, '#6d9cc4', R() * W, 164 + R() * 40, 8 + R() * 10 | 0, 1);
    for (const x of [40, 290]) { q(M, '#14243f', x, 134, 130, 28); q(M, '#8c2c3c', x + 4, 152, 122, 8); q(M, '#22385c', x + 78, 110, 36, 24); q(M, '#ffd76a', x + 84, 116, 6, 5); q(M, '#ffd76a', x + 98, 116, 6, 5); q(M, '#8c2c3c', x + 90, 92, 12, 18); for (let i = 0; i < 4; i++) q(M, ['#a8503c', '#3a7a6a', '#b88a3a'][i % 3], x + 8 + i * 16, 122, 15, 12); }
    for (const x of [20, 270]) { q(N, '#101c34', x, 60, 8, 150); q(N, '#101c34', x - 20, 60, 110, 6); for (let i = 0; i < 9; i++) q(N, '#101c34', x + 8 + i * 9, 66 + (i % 2) * 5, 9, 2); q(N, '#101c34', x + 80, 66, 2, 34); q(N, '#ffd34d', x + 74, 100, 14, 8); }
    for (let x = 130; x < W; x += 190) { q(N, '#16284a', x, 146, 60, 70); q(N, '#ffffff', x - 3, 142, 66, 5); q(N, '#ffd76a', x + 10, 158, 12, 10); q(N, '#ffd76a', x + 38, 158, 12, 10); }
  }
  if (z === 9) {
    for (let i = 0; i < 160; i++) q(F, R() < .5 ? '#1a1014' : '#4a3230', R() * W, R() * H, 4 + R() * 12 | 0, 3);
    for (let x = 0; x < W; x += 6) { const h = 10 + Math.abs(Math.sin(x / 23)) * 26 + R() * 8 | 0; q(M, '#140c10', x, 0, 6, h); }
    for (let x = 30; x < W; x += 128) { q(M, '#5a3c26', x, 30, 8, 190); q(M, '#5a3c26', x + 80, 30, 8, 190); q(M, '#74502f', x - 6, 30, 100, 9); q(M, '#8c623c', x - 6, 30, 100, 2); }
    for (let x = 70; x < W; x += 128) { q(N, '#2a1a1a', x, 0, 1, 48); N.globalAlpha = .14; for (const r of [26, 18, 10]) for (let i = -r; i <= r; i++) { const w = Math.sqrt(r * r - i * i) | 0; q(N, '#ffb04a', x - w, 54 + i, w * 2, 1); } N.globalAlpha = 1; q(N, '#10080a', x - 4, 47, 9, 13); q(N, '#ffd76a', x - 2, 50, 5, 7); }
    for (let x = 10; x < W; x += 170) { q(N, '#2a1c20', x, 150, 48, 20); q(N, '#46343a', x, 150, 48, 3); for (let i = 0; i < 6; i++) q(N, '#0c080a', x + 3 + i * 7, 143 + (i % 2) * 2, 8, 7); q(N, '#10080a', x + 6, 168, 9, 9); q(N, '#10080a', x + 32, 168, 9, 9); }
  }
  if (z === 10) {
    for (let x = 0; x < W; x += 64) { q(F, '#4682a0', x, 0, 1, H); q(F, '#9ccfe0', x + 1, 0, 1, H); } for (const y of [40, 120]) q(F, '#4682a0', 0, y, W, 1);
    for (let x = 24; x < W; x += 128) { q(M, '#2b5d78', x, 56, 34, 100); q(M, '#8ff0ff', x + 4, 62, 26, 84); q(M, '#d6fbff', x + 7, 64, 4, 80); for (let i = 0; i < 8; i++) q(M, '#ffffff', x + 12 + R() * 14, 68 + R() * 70, 3, 3); q(M, '#1d4760', x - 3, 52, 40, 6); q(M, '#1d4760', x - 3, 146, 40, 10); }
    for (let x = 80; x < W; x += 128) { q(N, '#265a76', x, 90, 52, 34); q(N, '#0f3044', x + 3, 93, 46, 24); for (let i = 0; i < 20; i++) q(N, '#ff8b9a', x + 5 + i * 2, 105 + Math.sin(i * .9 + x) * 7, 2, 2); q(N, '#265a76', x + 23, 124, 6, 90); }
    q(N, '#3a7696', 0, 14, W, 8); q(N, '#9ccfe0', 0, 15, W, 2);
  }
  if (z === 11) {
    for (let i = 0; i < 90; i++) q(F, '#ffd9e0', R() * W, R() * 120, 1, 1);
    const disc = (x0, y0, r, c) => { for (let i = -r; i <= r; i++) { const w = Math.sqrt(r * r - i * i) | 0; q(M, c, x0 - w, y0 + i, w * 2, 1); } };
    for (const x0 of [128, 384]) { disc(x0, 96, 62, '#1c0f2e'); disc(x0, 96, 57, '#b8761e'); disc(x0, 96, 52, '#ffe9b0'); for (let a = 0; a < 12; a++) q(M, '#1c0f2e', x0 + Math.cos(a * Math.PI / 6) * 45 - 2, 96 + Math.sin(a * Math.PI / 6) * 45 - 2, 4, 4); q(M, '#1c0f2e', x0 - 2, 56, 4, 42); for (let i = 0; i < 26; i++) q(M, '#1c0f2e', x0 - 1 - i * .28, 96 - i, 4, 1); disc(x0, 96, 5, '#e0304a'); }
    for (let x = 0; x < W; x += 85) { q(N, '#1c0f2e', x, 0, 9, H); q(N, '#38204a', x + 1, 0, 2, H); } for (let x = 0; x < W; x += 16) q(N, '#1c0f2e', x, 176 + (x / 16 % 2) * 6, 16, 50);
  }
  if (z === 7) {
    ridge(M, '#34435f', 160, 60, 2.5, '#a8b8d0');
    for (let x = 0; x < W; x += 9) q(F, '#4a5a7a', x, 14 + Math.sin(x / 40) * 10 + R() * 8, 16, 14);
    for (const x of [70, 240, 410]) { q(N, '#28344e', x, 84, 8, 130); q(N, '#ff5a4a', x + 2, 78, 4, 4); for (let i = 0; i < 6; i++) { q(N, '#28344e', x - 14 + i, 96 + i * 3, 36 - i * 2, 2); } q(N, '#3d4c6c', x + 1, 84, 2, 130); }
    for (let x = 20; x < W; x += 128) { q(N, '#28344e', x, 160, 70, 60); q(N, '#ffffff', x - 2, 157, 74, 5); for (let i = 0; i < 4; i++) q(N, '#5fe3ff', x + 8 + i * 16, 172, 8, 6); }
  }
  if (z === 0) {
    ridge(M, '#5f4b9c', 150, 58, 2.5, '#c8b8ec');
    for (let x = 4; x < W; x += 15) pine(N, x + R() * 8, 176, 26 + R() * 26 | 0, '#2b2f70', '#7a86c8');
    q(N, '#8f9fdc', 0, 172, W, 50);
    for (let x = 14; x < W - 40; x += 74 + R() * 24) {
      const w = 34 + R() * 12 | 0, y = 142; q(N, ['#7c3350', '#36558f', '#6b4a86'][R() * 3 | 0], x, y, w, 34);
      for (let i = 0; i < 16; i++) q(N, i < 5 ? '#ffffff' : '#dfe8ff', x + w / 2 - i * 1.5 - 3, y - 15 + i, i * 3 + 6, 1);
      q(N, '#4b2b50', x + w - 11, y - 16, 6, 11); q(N, '#ffffff', x + w - 12, y - 18, 8, 3);
      for (const dx of [6, w - 14]) { q(N, '#ffd76a', x + dx, y + 9, 8, 8); q(N, '#7c3350', x + dx + 3, y + 9, 1, 8); q(N, '#7c3350', x + dx, y + 12, 8, 1); }
      q(N, '#3a2140', x + w / 2 - 4, y + 18, 8, 16);
    }
  }
  if (z === 1) {
    for (let y = 0; y < H; y += 8) for (let x = 0; x < W; x += 16) { q(F, '#8a4352', x + (y % 16 ? 8 : 0), y, 15, 1); q(F, '#54202f', x + (y % 16 ? 8 : 0), y, 1, 8); }
    for (let x = 20; x < W; x += 128) { q(M, '#3a1420', x, 34, 56, 66); q(M, '#33407f', x + 4, 38, 48, 58); for (let i = 0; i < 14; i++) q(M, '#fff', x + 6 + R() * 44, 40 + R() * 52, 1, 1); q(M, '#3a1420', x + 27, 38, 3, 58); q(M, '#3a1420', x + 4, 64, 48, 3); q(M, '#fff', x - 2, 99, 60, 4); }
    const gear = (x, y, r, c) => { for (let a = 0; a < 8; a++) q(N, c, x + Math.cos(a * Math.PI / 4) * r - 4, y + Math.sin(a * Math.PI / 4) * r - 4, 8, 8); for (let i = -r; i <= r; i++) { const w = Math.sqrt(r * r - i * i) | 0; q(N, c, x - w, y + i, w * 2, 1); } for (let i = -5; i <= 5; i++) q(N, '#5c2536', x - 5, y + i, 10, 1); };
    gear(100, 60, 22, '#c07a3a'); gear(136, 84, 15, '#a8622c'); gear(356, 66, 26, '#c07a3a'); gear(398, 40, 14, '#a8622c');
    for (let x = 0; x < W; x += 170) { q(N, '#4a2418', x + 10, 146, 90, 4); for (let i = 0; i < 6; i++) { const c = ['#e0304a', '#2fae5b', '#ffd34d', '#5f8be0'][R() * 4 | 0], s = 8 + R() * 8 | 0; q(N, c, x + 13 + i * 14, 146 - s, 11, s); q(N, '#fff', x + 18 + i * 14, 146 - s, 2, s); } }
    for (let x = 0; x < W; x++) { const y = 12 + Math.abs(Math.sin(x / W * Math.PI * 8)) * -8 + 8; q(N, '#1b7240', x, y, 1, 3); if (x % 11 === 0) q(N, ['#ffd34d', '#ff6a7a', '#7de0ff'][(x / 11 | 0) % 3], x, y + 3, 3, 3); }
  }
  if (z === 2) {
    for (let x = 0; x < W; x += 64) { q(F, '#1a3a44', x, 0, 2, H); q(F, '#3d7580', x + 2, 0, 1, H); } for (const y of [50, 118]) { q(F, '#1a3a44', 0, y, W, 2); q(F, '#3d7580', 0, y + 2, W, 1); }
    for (let x = 16; x < W; x += 128) {
      q(M, '#12262e', x, 62, 72, 44); q(M, '#0d5a4a', x + 4, 66, 30, 22); q(M, '#0d5a4a', x + 38, 66, 30, 22);
      for (let i = 0; i < 28; i++) q(M, '#5dffb0', x + 5 + i, 78 + Math.sin(i * .7 + x) * 7, 2, 1);
      q(M, '#5dffb0', x + 52, 72, 2, 10); q(M, '#5dffb0', x + 48, 76, 10, 2);
      for (let i = 0; i < 8; i++) q(M, ['#ff5a4a', '#ffd34d', '#5dffb0'][i % 3], x + 6 + i * 8, 94, 4, 4);
    }
    for (const [y, c, l] of [[14, '#8a5a3a', '#b57c50'], [27, '#51798a', '#7ba6b5']]) { q(N, c, 0, y, W, 9); q(N, l, 0, y + 1, W, 2); for (let x = 30; x < W; x += 85) { q(N, '#1a3038', x, y - 2, 6, 13); } }
    for (let x = 100; x < W; x += 170) { q(N, '#3c4a5c', x, 128, 26, 60); q(N, '#5b6c80', x, 128, 26, 4); q(N, '#ff5a4a', x + 5, 140, 16, 3); q(N, '#ffd34d', x + 5, 150, 16, 3); }
  }
  if (z === 3) {
    for (let x = 0; x < W; x++) { const a = x / W * Math.PI * 2, y = 44 + Math.sin(a * 2) * 14 + Math.sin(a * 5) * 5; F.globalAlpha = .35; q(F, '#6dffc8', x, y, 1, 22); q(F, '#6dffc8', x, y + 8, 1, 8); q(F, '#c08cff', x, y - 10, 1, 10); F.globalAlpha = 1; }
    ridge(M, '#2f7fb0', 150, 70, 3, '#c9f4ff');
    for (let x = 0; x < W; x += 34) { const h = 30 + R() * 60 | 0, w = 16; for (let i = 0; i < h; i++) { const ww = Math.min(w, 2 + i / 2.2 | 0); q(N, '#1c5f94', x + 10 - ww / 2, 190 - h + i, ww, 1); q(N, '#4a9cc8', x + 10 - ww / 2, 190 - h + i, Math.max(1, ww / 4 | 0), 1); } }
    q(N, '#1c5f94', 0, 188, W, 30);
  }
  return { far, mid, near };
}
