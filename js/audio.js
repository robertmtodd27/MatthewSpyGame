// Chiptune sound, made live with Web Audio (no audio files).
const Sound = (() => {
  let ac, master, noiseBuf, timer, song = null, step = 0, next = 0, muted = false;
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);

  function unlock() {
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        master = ac.createGain(); master.gain.value = muted ? 0 : .5; master.connect(ac.destination);
        noiseBuf = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate);
        const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        timer = setInterval(tick, 40);
      }
      if (ac.state !== 'running') ac.resume().catch(() => {});
    } catch (e) { /* the game is fine without sound */ }
  }
  function tone(type, f, t, len, vol, slide) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
    o.connect(g).connect(master); o.start(t); o.stop(t + len + .02);
  }
  function noise(t, len, vol, freq) {
    const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
    s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
    s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + len);
  }

  // Eighth-note grid, 8 per bar. "Jingle Bells" (public domain) turned minor for the spy theme.
  const _ = null;
  const JB = [3,_,3,_,3,_,_,_, 3,_,3,_,3,_,_,_, 3,_,5,_,1,_,_,2, 3,_,_,_,_,_,_,_, 4,_,4,_,4,_,_,4, 4,_,3,_,3,_,3,3, 3,_,2,_,2,_,3,_, 2,_,_,_,5,_,_,_];
  const minor = [0, 0, 2, 3, 5, 7], major = [0, 0, 2, 4, 5, 7];
  const sneak = [_,_,12,_,_,11,_,_, 7,_,_,_,_,_,_,_, _,_,12,_,_,14,_,15, 14,_,11,_,_,_,_,_];
  const walk = [0,_,0,7,_,10,_,7], roots = [0,0,0,0,5,0,-5,-5];
  // "God Rest Ye Merry, Gentlemen" (public domain), in quarter notes, for mission 2
  const GR = [0,7,7,5, 3,2,0,-2, 0,2,3,5, 7,_,_,0, 0,7,7,5, 3,2,0,-2, 0,2,3,5, 7,_,_,7, 8,5,7,8, 10,12,7,5, 3,0,2,3, 5,_,3,5, 7,8,10,12, 7,5,3,2, 0,_,3,2, 0,_,_,_];
  const GRoots = [0,0,0,-5,0,0,0,-5,-4,-2,0,5,3,-5,0,0];
  function play(name, z = 0) {
    const zone = z % 4, third = z > 7 && name !== 'win';
    song = name ? { name, zone, second: z > 3, third, key: [57, 55, 59, 57][zone], bpm: third ? (name === 'boss' ? 204 : 178) : name === 'boss' ? 176 : name === 'win' ? 168 : name === 'menu' ? 112 : [132, 140, 132, 148][zone] } : null;
    step = 0; if (ac) next = ac.currentTime + .08;
  }
  function tick() {
    if (!song || ac.state !== 'running') return;
    if (next < ac.currentTime - .3) next = ac.currentTime + .05;
    while (next < ac.currentTime + .15) { note(step++, next); next += 30 / song.bpm * (api.hurry ? .8 : 1); }
  }
  function note(i, t) {
    if (song.third) return note3(i, t);
    if (song.second && song.name !== 'win') return note2(i, t);
    const win = song.name === 'win', k = song.key, e = i % 8;
    const bar = Math.floor(i / 8) % (win ? 8 : 16), tune = win || bar >= 8;
    const root = tune ? roots[bar % 8] : 0, b = walk[e];
    if (win) { if (e % 2 === 0) tone('triangle', hz(k - 9 + (e % 4 ? 7 : 0) + root), t, .2, .35); }
    else if (b !== null) tone('triangle', hz(k - 12 + root + b), t, .22, .45);
    if (tune) {
      const d = JB[(bar % 8) * 8 + e];
      if (d) { const f = hz(k + (win ? 3 : 0) + (win ? major : minor)[d] + 12); tone('square', f, t, .24, .09); if (win) tone('square', f * 2, t, .1, .03); }
    } else { const d = sneak[(bar % 4) * 8 + e]; if (d !== null) tone('square', hz(k + d), t, .2, .08); }
    if (e % 2 === 0) noise(t, .04, .16, 8000);
    if (e === 4) noise(t, .1, .25, 1800);
    if (song.name === 'boss' && e % 4 === 0) tone('sine', 120, t, .12, .5, 45);
  }

  function note2(i, t) {
    const k = song.key - 2, e = i % 8, bar = Math.floor(i / 8) % 20, tune = bar >= 4, root = tune ? GRoots[bar - 4] : 0, b = walk[e];
    if (b !== null) tone('triangle', hz(k - 12 + root + b), t, .2, .45);
    if (tune) { const d = e % 2 ? null : GR[(bar - 4) * 4 + e / 2]; if (d !== null) { tone('square', hz(k + 12 + d), t, .3, .085); tone('triangle', hz(k + d), t, .25, .12); } }
    else { const d = sneak[(bar % 4) * 8 + e]; if (d !== null) tone('sawtooth', hz(k + d), t, .18, .05); }
    noise(t, .03, e % 2 ? .06 : .16, 8000);
    if (e === 2 || e === 6) noise(t, .1, .22, 1800);
    if (song.name === 'boss' && e % 4 === 0) tone('sine', 120, t, .12, .5, 45);
  }

  // "Carol of the Bells" (Leontovych, 1916, public domain), in three-four time, for the finale
  const CB = [3,_,2,3,0,_], CB2 = [[7,_,7,7,5,3],[5,_,5,5,3,2],[3,_,3,3,2,0],[2,_,0,2,-5,_]], CR = [0,-2,-4,-5];
  function note3(i, t) {
    const k = song.key, e = i % 6, bar = Math.floor(i / 6) % 16, d = CB[e], r = CR[bar % 4];
    if (d !== null) tone('square', hz(k + 12 + d), t, .2, .07);
    if (bar >= 8) { const m = CB2[bar % 4][e]; if (m !== null) tone('sawtooth', hz(k + 12 + m), t, .22, .05); }
    if (e === 0 || e === 3 || song.name === 'boss') tone('triangle', hz(k - 12 + r), t, e ? .16 : .3, .45);
    noise(t, .03, e % 2 ? .06 : .15, 8000); if (e === 4) noise(t, .1, .22, 1800);
    if (e === 0) tone('sine', 120, t, .12, .5, 45);
  }

  const FX = {
    bang: t => { noise(t, .3, .8, 420); tone('sine', 180, t, .25, .5, 40); }, beep: t => tone('square', 1760, t, .05, .09), toss: t => tone('triangle', 300, t, .16, .3, 700), beam: t => { tone('sawtooth', 900, t, .5, .12, 200); noise(t, .5, .2, 3000); },
    hook: t => { tone('square', 700, t, .12, .1, 1700); noise(t, .05, .2, 4000); }, bump: t => { tone('square', 330, t, .1, .14, 520); }, tink: t => tone('triangle', 2100, t, .08, .2),
    jump: t => tone('square', 260, t, .16, .12, 620), shoot: t => { tone('square', 1100, t, .1, .08, 300); noise(t, .06, .15, 5000); },
    hit: t => noise(t, .12, .4, 1400), poof: t => { noise(t, .25, .5, 900); tone('square', 500, t, .2, .1, 90); },
    gift: t => { tone('square', 988, t, .08, .1); tone('square', 1319, t + .07, .16, .1); },
    power: t => [523, 659, 784, 1047].forEach((f, i) => tone('square', f, t + i * .07, .14, .12)),
    hurt: t => tone('sawtooth', 320, t, .25, .2, 80), door: t => { tone('square', 180, t, .3, .15, 420); noise(t, .3, .2, 500); },
    check: t => [784, 1047].forEach((f, i) => tone('triangle', f, t + i * .1, .25, .35)), tock: t => tone('square', 1500, t, .04, .08),
    boom: t => { noise(t, .6, .9, 300); tone('sine', 140, t, .5, .6, 30); }, slam: t => tone('sine', 150, t, .25, .7, 40),
    fail: t => [392, 370, 349, 262].forEach((f, i) => tone('square', f, t + i * .2, .28, .14)),
  };
  const api = {
    unlock, play, hurry: false, fx(n) { if (ac && ac.state === 'running' && !muted) FX[n](ac.currentTime); },
    mute(m) { muted = m; if (master) master.gain.value = m ? 0 : .5; }, get muted() { return muted; },
    suspend() { if (ac) ac.suspend().catch(() => {}); },
  };
  return api;
})();
