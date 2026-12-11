// =====================================================================
//  audio: mixing, sound effects and music
//  Everything is synthesised in the browser (no audio files), so it works the same on the web and in the app.
//  Buses: sfx and music each have their own volume (Menu, Sound / Music), both pass through a little reverb
//  and a limiter. Music is composed per area from a seed: a chord loop, bass, an arpeggio and a lead melody
//  built from a short motif that repeats and varies (A A' B A''), with a quieter "breather" pass in between.
// =====================================================================
let BUS = null;
const AUD = (() => { try { const a = JSON.parse(localStorage.getItem('vael_audio') || 'null'); if (a) return { sfx: a.sfx ?? 0.75, music: a.music ?? 0.5 }; } catch (e) {} return { sfx: 0.75, music: 0.5 }; })();
const VOL_STEPS = [0, 0.25, 0.5, 0.75, 1];
function audioSave() { try { localStorage.setItem('vael_audio', JSON.stringify(AUD)); } catch (e) {} }
function busInit() {
  if (BUS || !AC) return BUS;
  const master = AC.createGain(), lim = AC.createDynamicsCompressor();
  lim.threshold.value = -10; lim.knee.value = 6; lim.ratio.value = 8; lim.attack.value = 0.003; lim.release.value = 0.2;
  // a gentle soft clip after the limiter, so drum transients round off instead of crackling
  const clip = AC.createWaveShaper(), cv = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; cv[i] = Math.tanh(x * 1.2) / Math.tanh(1.2); } clip.curve = cv;
  master.connect(lim).connect(clip).connect(AC.destination);
  // a short, soft room
  const len = Math.floor(AC.sampleRate * 1.4), ir = AC.createBuffer(2, len, AC.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
  const verb = AC.createConvolver(); verb.buffer = ir; const verbOut = AC.createGain(); verbOut.gain.value = 0.6; verb.connect(verbOut).connect(master);
  const sfxG = AC.createGain(), musG = AC.createGain();
  sfxG.connect(master); musG.connect(master);
  const sfxSend = AC.createGain(); sfxSend.gain.value = 0.12; sfxG.connect(sfxSend).connect(verb);
  const musSend = AC.createGain(); musSend.gain.value = 0.28; musG.connect(musSend).connect(verb);
  BUS = { master, sfx: sfxG, music: musG };
  sfxG.gain.value = muted ? 0 : AUD.sfx * 8; musG.gain.value = muted ? 0 : AUD.music * 2.6;
  return BUS;
}
function busVolumes() { if (!BUS) return; const t = AC.currentTime; BUS.sfx.gain.setTargetAtTime(muted ? 0 : AUD.sfx * 8, t, 0.05); BUS.music.gain.setTargetAtTime(muted ? 0 : AUD.music * 2.6, t, 0.3); }
const sfxOut = () => (busInit() || {}).sfx || AC.destination;

// ---------------------------------------------------------------- building blocks for sound effects
function env(g, t, a, peak, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
function osc(type, f, t, dur, peak, opts = {}) {
  if (!AC || muted || (!opts.out && AUD.sfx <= 0)) return;
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (opts.to) o.frequency.exponentialRampToValueAtTime(Math.max(20, opts.to), t + (opts.slideT || dur));
  if (opts.detune) o.detune.value = opts.detune;
  let n = o; if (opts.lp) { const fl = AC.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = opts.lp; o.connect(fl); n = fl; }
  env(g, t, opts.a || 0.004, peak, dur); n.connect(g).connect(opts.out || sfxOut()); o.start(t); o.stop(t + dur + 0.05);
}
let NB = null;
function nz(t, dur, peak, type, f, opts = {}) {
  if (!AC || muted || (!opts.out && AUD.sfx <= 0)) return;
  if (!NB) { NB = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = NB; s.playbackRate.value = opts.rate || 1; fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = opts.q || 1;
  if (opts.to) fl.frequency.exponentialRampToValueAtTime(opts.to, t + dur);
  env(g, t, opts.a || 0.002, peak, dur); s.connect(fl).connect(g).connect(opts.out || sfxOut()); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
}
const anow = () => AC.currentTime;
const notef = m => 440 * Math.pow(2, (m - 69) / 12);
// route the old helpers through the sfx bus too
function tone(f, dur, type = 'square', vol = 0.05, slide = 0, delay = 0) { if (!AC) return; osc(type, f, anow() + delay, dur, vol, slide ? { to: f + slide } : {}); }
function noise(dur, vol = 0.06, freq = 1800) { if (!AC) return; nz(anow(), dur, vol, 'bandpass', freq); }

// ---------------------------------------------------------------- the sound effects
let lastHit = -1;
Object.assign(sfx, {
  jump: () => { if (!AC) return; const t = anow(); osc('square', 300, t, 0.13, 0.03, { to: 560, lp: 2200 }); nz(t, 0.06, 0.02, 'highpass', 3000); },
  land: () => { if (!AC) return; nz(anow(), 0.07, 0.035, 'lowpass', 500); },
  swing: () => { if (!AC) return; const t = anow(); nz(t, 0.14, 0.07, 'bandpass', 900, { to: 3200, q: 1.4 }); osc('sine', 140, t, 0.08, 0.04, { to: 70 }); },
  shoot: () => { if (!AC) return; const t = anow(); osc('triangle', 980, t, 0.09, 0.05, { to: 420 }); osc('square', 196, t, 0.05, 0.02, { lp: 900 }); nz(t + 0.01, 0.1, 0.03, 'highpass', 4500, { to: 2000 }); },
  magic: () => { if (!AC) return; const t = anow(); [0, 4, 7, 12].forEach((s, i) => osc('sine', notef(76 + s), t + i * 0.025, 0.28, 0.025)); osc('triangle', 520, t, 0.2, 0.03, { to: 1040 }); nz(t, 0.2, 0.02, 'highpass', 6000); },
  hit: () => { if (!AC) return; const t = anow(); if (t - lastHit < 0.03) return; lastHit = t; osc('sine', 190, t, 0.12, 0.09, { to: 60 }); nz(t, 0.07, 0.07, 'bandpass', 1200, { q: 0.8 }); osc('square', 90, t, 0.05, 0.03, { lp: 600 }); },
  crit: () => { if (!AC) return; const t = anow(); osc('sine', 240, t, 0.16, 0.1, { to: 55 }); nz(t, 0.12, 0.09, 'bandpass', 2400, { q: 0.7 }); osc('square', 1320, t, 0.08, 0.025, { lp: 4000 }); osc('square', 1760, t + 0.04, 0.1, 0.02, { lp: 4000 }); },
  kill: () => { if (!AC) return; const t = anow(); osc('triangle', 660, t, 0.1, 0.05, { to: 330 }); nz(t, 0.18, 0.05, 'lowpass', 1600, { to: 300 }); osc('sine', 880, t + 0.05, 0.14, 0.03); },
  coin: () => { if (!AC) return; const t = anow(); osc('square', 1568, t, 0.06, 0.022, { lp: 5000 }); osc('square', 2093, t + 0.055, 0.16, 0.022, { lp: 5000 }); },
  pot: () => { if (!AC) return; const t = anow(); for (let i = 0; i < 4; i++) osc('sine', 500 + i * 160 + Math.random() * 60, t + i * 0.045, 0.1, 0.04); nz(t, 0.25, 0.015, 'bandpass', 2500, { q: 3 }); },
  hurt: () => { if (!AC) return; const t = anow(); osc('sawtooth', 260, t, 0.22, 0.05, { to: 110, lp: 1400 }); nz(t, 0.12, 0.05, 'lowpass', 900); },
  miss: () => { if (!AC) return; nz(anow(), 0.12, 0.04, 'bandpass', 2600, { to: 900, q: 2 }); },
  level: () => { if (!AC) return; const t = anow(); [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => { osc('square', notef(m), t + i * 0.07, 0.35, 0.03, { lp: 3500 }); osc('triangle', notef(m - 12), t + i * 0.07, 0.3, 0.03); }); [72, 76, 79].forEach(m => osc('sine', notef(m), t + 0.55, 1.2, 0.03)); },
  lantern: () => { if (!AC) return; const t = anow(); [67, 71, 74, 79].forEach((m, i) => { osc('sine', notef(m), t + i * 0.11, 1.6, 0.035); osc('sine', notef(m) * 2.76, t + i * 0.11, 0.5, 0.008); }); },
  ko: () => { if (!AC) return; const t = anow(); [67, 63, 60, 55].forEach((m, i) => osc('triangle', notef(m), t + i * 0.2, 0.4, 0.05)); },
  spawn: () => { if (!AC) return; const t = anow(); nz(t, 0.4, 0.04, 'bandpass', 300, { to: 2400, q: 2 }); osc('triangle', 160, t, 0.4, 0.04, { to: 420 }); },
  portal: () => { if (!AC) return; const t = anow(); nz(t, 0.5, 0.05, 'bandpass', 400, { to: 3000, q: 3 }); osc('sine', 330, t, 0.45, 0.04, { to: 990 }); },
  equip: () => { if (!AC) return; const t = anow(); nz(t, 0.05, 0.05, 'bandpass', 3000, { q: 2 }); osc('square', 330, t + 0.03, 0.07, 0.025, { lp: 1500 }); },
  quest: () => { if (!AC) return; const t = anow(); [74, 79].forEach((m, i) => osc('triangle', notef(m), t + i * 0.1, 0.25, 0.05)); },
  questDone: () => { if (!AC) return; const t = anow(); [72, 76, 79, 84].forEach((m, i) => { osc('triangle', notef(m), t + i * 0.1, 0.4, 0.05); osc('sine', notef(m + 12), t + i * 0.1, 0.25, 0.015); }); },
  buff: () => { if (!AC) return; const t = anow(); osc('sine', 392, t, 0.5, 0.05, { to: 784 }); osc('sine', 588, t + 0.05, 0.5, 0.03, { to: 1176 }); nz(t, 0.4, 0.015, 'highpass', 5000); },
  blink: () => { if (!AC) return; const t = anow(); osc('sine', 1400, t, 0.14, 0.04, { to: 300 }); nz(t, 0.12, 0.04, 'bandpass', 5000, { to: 1200, q: 2 }); },
  boss: () => { if (!AC) return; const t = anow(); osc('sawtooth', 55, t, 1.2, 0.07, { lp: 400 }); osc('square', 82, t + 0.05, 1, 0.04, { lp: 600 }); nz(t, 0.8, 0.05, 'lowpass', 300); },
  stomp: () => { if (!AC) return; const t = anow(); osc('sine', 110, t, 0.35, 0.12, { to: 35 }); nz(t, 0.3, 0.09, 'lowpass', 600, { to: 120 }); },
  click: () => { if (!AC) return; osc('square', 880, anow(), 0.04, 0.018, { lp: 3000 }); },
  rope: () => { if (!AC) return; nz(anow(), 0.05, 0.02, 'bandpass', 1500, { q: 3 }); }
});

// ---------------------------------------------------------------- music
const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], mixo: [0, 2, 4, 5, 7, 9, 10], phryg: [0, 1, 3, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11] };
// prog: scale degree (0-based) of each bar's chord. drums: null, 'soft', 'drive' or 'boss'. lead: 'pulse', 'bell' or 'flute'
const SONGS = {
  shore:   { bpm: 100, root: 60, scale: 'major', prog: [0, 4, 5, 3, 0, 4, 3, 4], drums: 'soft', lead: 'pulse', seed: 11 },
  kettle:  { bpm: 88, root: 65, scale: 'major', prog: [0, 3, 4, 0, 5, 3, 1, 4], drums: null, lead: 'bell', seed: 3 },
  hollow:  { bpm: 96, root: 62, scale: 'dorian', prog: [0, 6, 3, 0, 0, 6, 4, 4], drums: 'soft', lead: 'flute', seed: 21 },
  crag:    { bpm: 112, root: 57, scale: 'mixo', prog: [0, 6, 3, 0, 0, 6, 4, 0], drums: 'drive', lead: 'pulse', seed: 7 },
  lumen:   { bpm: 84, root: 64, scale: 'lydian', prog: [0, 1, 0, 4, 5, 1, 3, 4], drums: null, lead: 'bell', seed: 44 },
  salt:    { bpm: 104, root: 67, scale: 'major', prog: [0, 5, 1, 4, 0, 5, 3, 4], drums: 'soft', lead: 'pulse', seed: 9 },
  thorn:   { bpm: 116, root: 58, scale: 'major', prog: [0, 4, 5, 3, 0, 4, 3, 4], drums: 'drive', lead: 'pulse', seed: 15 },
  pond:    { bpm: 90, root: 62, scale: 'major', prog: [0, 3, 0, 4, 5, 3, 1, 4], drums: 'soft', lead: 'flute', seed: 27 },
  roots:   { bpm: 84, root: 50, scale: 'minor', prog: [0, 5, 3, 4, 0, 5, 6, 4], drums: 'soft', lead: 'flute', seed: 33 },
  boss:    { bpm: 144, root: 52, scale: 'minor', prog: [0, 0, 5, 6, 0, 0, 3, 4], drums: 'boss', lead: 'pulse', seed: 66 },
  gloam:   { bpm: 78, root: 57, scale: 'minor', prog: [0, 5, 2, 6, 0, 5, 3, 4], drums: null, lead: 'bell', seed: 51 },
  canopy:  { bpm: 92, root: 61, scale: 'dorian', prog: [0, 3, 6, 4, 0, 3, 5, 4], drums: 'soft', lead: 'flute', seed: 18 },
  ember:   { bpm: 86, root: 63, scale: 'major', prog: [0, 5, 3, 4, 0, 5, 1, 4], drums: null, lead: 'bell', seed: 72 },
  mire:    { bpm: 74, root: 54, scale: 'minor', prog: [0, 6, 5, 6, 0, 3, 4, 4], drums: 'soft', lead: 'flute', seed: 39 },
  mireTown:{ bpm: 82, root: 59, scale: 'major', prog: [0, 5, 3, 4, 5, 3, 1, 4], drums: null, lead: 'bell', seed: 58 },
  weep:    { bpm: 68, root: 55, scale: 'minor', prog: [0, 5, 0, 6, 3, 5, 4, 4], drums: null, lead: 'bell', seed: 61 },
  ash:     { bpm: 100, root: 50, scale: 'phryg', prog: [0, 1, 0, 6, 0, 1, 3, 6], drums: 'drive', lead: 'pulse', seed: 84 },
  deep:    { bpm: 72, root: 53, scale: 'minor', prog: [0, 3, 5, 4, 0, 3, 6, 4], drums: null, lead: 'flute', seed: 93 },
  belfry:  { bpm: 80, root: 56, scale: 'minor', prog: [0, 5, 3, 6, 0, 5, 4, 4], drums: 'soft', lead: 'bell', seed: 77 },
  // hand-written: each melody is 8 bars of [step, length, scale degree] (degree 7 is the octave above the root)
  title:   { bpm: 84, root: 62, scale: 'major', prog: [0, 4, 5, 3, 0, 4, 3, 4], drums: null, lead: 'bell', seed: 1, mel: [
    [[0, 4, 7], [4, 4, 9], [8, 4, 11], [12, 4, 9]], [[0, 6, 8], [6, 2, 7], [8, 8, 4]],
    [[0, 4, 5], [4, 4, 7], [8, 4, 9], [12, 4, 12]], [[0, 8, 10], [8, 4, 9], [12, 4, 8]],
    [[0, 4, 9], [4, 2, 10], [6, 2, 11], [8, 8, 14]], [[0, 4, 13], [4, 4, 11], [8, 8, 8]],
    [[0, 4, 10], [4, 4, 12], [8, 4, 10], [12, 4, 8]], [[0, 8, 8], [8, 4, 6], [12, 4, 4]]] },
  mossback: { bpm: 132, root: 52, scale: 'minor', prog: [0, 0, 5, 6, 0, 0, 3, 4], drums: 'drive', lead: 'flute', seed: 2, mel: [
    [[0, 2, 7], [2, 2, 7], [4, 2, 9], [6, 2, 7], [8, 2, 11], [10, 2, 9], [12, 4, 7]], [[0, 2, 7], [2, 2, 7], [4, 2, 9], [6, 2, 7], [8, 4, 12], [12, 4, 11]],
    [[0, 4, 12], [4, 4, 10], [8, 4, 9], [12, 4, 7]], [[0, 4, 13], [4, 4, 11], [8, 8, 8]],
    [[0, 2, 7], [2, 2, 7], [4, 2, 9], [6, 2, 7], [8, 2, 11], [10, 2, 9], [12, 4, 7]], [[0, 2, 7], [2, 2, 9], [4, 2, 11], [6, 2, 12], [8, 8, 14]],
    [[0, 4, 10], [4, 4, 12], [8, 4, 14], [12, 4, 12]], [[0, 4, 11], [4, 4, 8], [8, 8, 6]]] },
  gatewarden: { bpm: 148, root: 52, scale: 'phryg', prog: [0, 1, 0, 6, 0, 1, 3, 6], drums: 'boss', lead: 'pulse', seed: 3, mel: [
    [[0, 3, 7], [3, 3, 8], [6, 2, 7], [8, 4, 11], [12, 4, 10]], [[0, 3, 8], [3, 3, 10], [6, 2, 12], [8, 8, 11]],
    [[0, 2, 14], [2, 2, 12], [4, 2, 11], [6, 2, 10], [8, 4, 8], [12, 4, 7]], [[0, 8, 6], [8, 4, 8], [12, 4, 10]],
    [[0, 3, 7], [3, 3, 8], [6, 2, 7], [8, 4, 11], [12, 4, 10]], [[0, 3, 8], [3, 3, 10], [6, 2, 12], [8, 4, 13], [12, 4, 15]],
    [[0, 4, 14], [4, 4, 12], [8, 4, 10], [12, 4, 9]], [[0, 12, 6], [12, 4, 4]]] }
};
const THEME_SONG = { beach: 'shore', meadow: 'kettle', forest: 'hollow', cliffs: 'crag', lake: 'lumen', harbour: 'salt', outskirts: 'thorn', pond: 'pond', roots: 'roots',
  gloam: 'gloam', canopy: 'canopy', ember: 'ember', mire: 'mire', mireTown: 'mireTown', weep: 'weep', ash: 'ash', deep: 'deep', belfry: 'belfry' };
function songFor(m) {
  if (!m) return null;
  if (m.kind === 'boss') return m.id === 'p4' ? 'mossback' : m.id === 'r7' ? 'gatewarden' : 'boss';
  if (m.theme === 'meadow' && m.kind !== 'town') return 'thorn';
  return THEME_SONG[m.theme] || (m.kind === 'town' ? 'kettle' : 'thorn');
}
// a seeded random, so each song is always the same tune
function mrng(seed) { let s = seed * 9301 + 49297; return () => { s = (s * 16807) % 2147483647; return (s & 0xffff) / 0x10000; }; }
const RHYTHMS = [
  [[0, 4], [4, 2], [6, 2], [8, 4], [12, 4]], [[0, 3], [3, 3], [6, 2], [8, 6], [14, 2]], [[0, 2], [2, 2], [4, 4], [8, 2], [10, 2], [12, 4]],
  [[0, 6], [6, 2], [8, 8]], [[0, 4], [4, 4], [8, 2], [10, 2], [12, 2], [14, 2]], [[2, 2], [4, 4], [8, 4], [12, 4]], [[0, 8], [8, 4], [12, 4]]
];
function compose(def) {
  const r = mrng(def.seed), sc = SCALES[def.scale];
  const deg = d => def.root + 12 * Math.floor(d / 7) + sc[((d % 7) + 7) % 7];
  const chordDegs = b => { const c = def.prog[b % def.prog.length]; return [c, c + 2, c + 4]; };
  if (def.mel) return { mel: def.mel.map(bar => bar.map(([st, len, d]) => ({ st, len, d }))), deg, chordDegs };
  // melody in scale degrees, centred an octave and a bit above the root
  let cur = 7 + 2;
  const bar = (b, rh) => {
    const out = [], cd = chordDegs(b).map(d => d + 7);
    for (const [st, len] of rh) {
      if (st % 4 === 0) { // strong beats land on a chord tone close to where the tune is
        const opts = []; for (const d of cd) for (const o of [-7, 0, 7]) opts.push(d + o);
        opts.sort((a, c) => Math.abs(a - cur) - Math.abs(c - cur) + (r() - 0.5) * 1.5); cur = opts[0];
      } else cur += [-2, -1, -1, 1, 1, 2][Math.floor(r() * 6)];
      cur = clamp(cur, 3, 15); out.push({ st, len, d: cur });
    }
    return out;
  };
  const pick = () => RHYTHMS[Math.floor(r() * RHYTHMS.length)];
  const rA = [pick(), pick()], rB = [pick(), pick()];
  const A = [bar(0, rA[0]), bar(1, rA[1])];
  const A2 = [A[0].map(n => ({ ...n })), bar(3, pick())];
  const B = [bar(4, rB[0]), bar(5, rB[1])];
  const end = [A[0].map(n => ({ ...n })), [{ st: 0, len: 12, d: 7 }]];
  const mel = [...A, ...A2, ...B, ...end];
  // shift repeated bars to fit their own chord where a note clashes badly
  return { mel, deg, chordDegs };
}
let MUS = { id: null, def: null, comp: null, step: 0, next: 0, timer: null, gain: null, pass: 0 };
function voice(kind, f, t, dur, vol, out) {
  if (kind === 'pulse') { osc('square', f, t, dur, vol * 0.55, { lp: 2600, a: 0.008, out }); osc('square', f, t, dur, vol * 0.25, { lp: 2600, detune: 8, a: 0.008, out }); }
  else if (kind === 'bell') { osc('sine', f, t, dur + 0.6, vol, { a: 0.003, out }); osc('sine', f * 2.76, t, 0.4, vol * 0.18, { out }); osc('sine', f * 2, t, dur, vol * 0.25, { out }); }
  else if (kind === 'flute') { osc('triangle', f, t, dur, vol * 0.9, { a: 0.04, out }); osc('sine', f * 2, t, dur, vol * 0.15, { a: 0.05, out }); nz(t, Math.min(dur, 0.12), vol * 0.06, 'bandpass', f * 2, { q: 4, out }); }
  else if (kind === 'bass') { osc('triangle', f, t, dur, vol, { a: 0.005, out }); osc('square', f, t, dur * 0.6, vol * 0.18, { lp: 500, out }); }
  else if (kind === 'arp') osc('triangle', f, t, dur, vol, { a: 0.003, out });
  else if (kind === 'pad') { osc('sawtooth', f, t, dur, vol, { lp: 800, a: 0.4, out }); osc('sawtooth', f, t, dur, vol, { lp: 800, a: 0.4, detune: -9, out }); }
}
function drum(kind, t, vol, out) {
  if (kind === 'k') { osc('sine', 130, t, 0.22, vol, { to: 42, slideT: 0.12, out }); }
  else if (kind === 's') { nz(t, 0.16, vol * 0.7, 'bandpass', 1900, { q: 0.7, out }); osc('triangle', 190, t, 0.08, vol * 0.4, { to: 140, out }); }
  else if (kind === 'h') nz(t, 0.035, vol * 0.35, 'highpass', 7500, { out });
}
const DRUMS = {
  soft: { k: [0, 10], s: [8], h: [4, 12] },
  drive: { k: [0, 6, 8], s: [4, 12], h: [0, 2, 4, 6, 8, 10, 12, 14] },
  boss: { k: [0, 3, 6, 8, 11, 14], s: [4, 12], h: [0, 2, 4, 6, 8, 10, 12, 14] }
};
function musicTick(horizon = 0.2) {
  if (!AC || !MUS.def) return;
  const def = MUS.def, sd = 60 / def.bpm / 4, out = MUS.gain;
  while (MUS.next < AC.currentTime + horizon) {
    const t = MUS.next, s = MUS.step % 16, bar = Math.floor(MUS.step / 16), b8 = bar % 8, pass = Math.floor(bar / 8);
    const { deg, chordDegs, mel } = MUS.comp, ch = chordDegs(b8), breather = pass % 2 === 1;
    if (AUD.music > 0 && !muted) {
      if (s === 0) { for (const d of ch) voice('pad', notef(deg(d) - 12), t, sd * 16, breather ? 0.012 : 0.009, out); }
      if (s % 8 === 0 || (def.drums && s === 6) || (def.drums === 'boss' && s % 4 === 2)) voice('bass', notef(deg(ch[s === 8 && def.bpm < 100 ? 2 : 0]) - 24), t, sd * (s % 8 === 0 ? 3.5 : 1.5), 0.06, out);
      if (s % 2 === 0) { const a = [0, 1, 2, 1][(s / 2) % 4]; voice('arp', notef(deg(ch[a]) + (s >= 8 ? 12 : 0)), t, sd * 1.6, breather ? 0.03 : 0.018, out); }
      if (!breather) for (const n of mel[b8]) if (n.st === s) voice(def.lead, notef(deg(n.d)), t, sd * n.len * 0.9, 0.05, out);
      if (def.drums && !(breather && def.drums === 'soft')) { const p = DRUMS[def.drums]; if (p.k.includes(s)) drum('k', t, 0.04, out); if (p.s.includes(s)) drum('s', t, 0.045, out); if (p.h.includes(s)) drum('h', t, 0.04, out); }
    }
    MUS.step++; MUS.next += sd;
  }
}
function playMusic(id) {
  if (!AC) return;
  busInit();
  if (MUS.id === id) return;
  const old = MUS.gain;
  if (old) { old.gain.setTargetAtTime(0.0001, AC.currentTime, 0.4); setTimeout(() => old.disconnect(), 2500); }
  MUS.id = id; MUS.def = id ? SONGS[id] : null;
  if (!id) return;
  MUS.comp = compose(MUS.def); MUS.step = 0; MUS.next = AC.currentTime + 0.4;
  MUS.gain = AC.createGain(); MUS.gain.gain.setValueAtTime(0.0001, AC.currentTime); MUS.gain.gain.setTargetAtTime(1, AC.currentTime + 0.3, 0.5); MUS.gain.connect(BUS.music);
  if (!MUS.timer) MUS.timer = setInterval(musicTick, 40);
}
function musicForMap() { if (typeof M !== 'undefined' && M && screen === 'play') playMusic(songFor(M)); else if (screen === 'start') playMusic('title'); }
