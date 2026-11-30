// =====================================================================
//  sound and input
// =====================================================================
let AC = null, muted = false, musicOn = true;
function audioInit() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } }
  if (AC && AC.state === 'suspended') AC.resume();
}
function tone(f, dur, type = 'square', vol = 0.05, slide = 0, delay = 0) {
  if (!AC || muted) return;
  const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + 0.03);
}
let noiseBuf = null;
function noise(dur, vol = 0.06, freq = 1800) {
  if (!AC || muted) return;
  if (!noiseBuf) { noiseBuf = AC.createBuffer(1, AC.sampleRate * 0.3, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(), t = AC.currentTime;
  s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(AC.destination); s.start(t); s.stop(t + dur + 0.02);
}
const sfx = {
  jump: () => tone(260, 0.12, 'square', 0.035, 260),
  swing: () => noise(0.09, 0.05, 2600),
  shoot: () => { tone(700, 0.07, 'triangle', 0.035, -300); noise(0.05, 0.03, 3200); },
  magic: () => { tone(520, 0.14, 'sine', 0.05, 400); tone(780, 0.1, 'triangle', 0.025, 200, 0.03); },
  hit: () => { tone(170, 0.07, 'square', 0.05, -70); noise(0.05, 0.04, 900); },
  crit: () => { tone(320, 0.1, 'square', 0.05, -150); noise(0.08, 0.06, 1400); },
  kill: () => tone(520, 0.14, 'triangle', 0.06, -320),
  coin: () => { tone(988, 0.05, 'square', 0.03); tone(1319, 0.09, 'square', 0.03, 0, 0.05); },
  pot: () => { tone(440, 0.08, 'triangle', 0.05, 200); tone(660, 0.12, 'triangle', 0.05, 200, 0.07); },
  hurt: () => tone(220, 0.25, 'sawtooth', 0.05, -130),
  miss: () => tone(140, 0.08, 'triangle', 0.04, -40),
  level: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.22, 'square', 0.04, 0, i * 0.09)),
  lantern: () => [392, 494, 587, 784].forEach((f, i) => tone(f, 1.4, 'triangle', 0.05, 0, i * 0.12)),
  ko: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.25, 'triangle', 0.05, 0, i * 0.16)),
  spawn: () => tone(180, 0.4, 'triangle', 0.05, 200),
  portal: () => { tone(330, 0.25, 'sine', 0.05, 330); tone(660, 0.3, 'sine', 0.03, 330, 0.08); },
  equip: () => { noise(0.06, 0.05, 1200); tone(240, 0.08, 'square', 0.03, 80); },
  quest: () => [587, 784].forEach((f, i) => tone(f, 0.18, 'triangle', 0.05, 0, i * 0.1)),
  questDone: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.05, 0, i * 0.1)),
  buff: () => { tone(392, 0.3, 'sine', 0.05, 392); tone(588, 0.3, 'sine', 0.03, 392, 0.06); },
  blink: () => { tone(900, 0.12, 'sine', 0.04, -600); noise(0.08, 0.03, 4000); },
  boss: () => { tone(110, 0.6, 'sawtooth', 0.06, -40); tone(82, 0.8, 'square', 0.04, -20, 0.1); },
  stomp: () => { tone(70, 0.3, 'square', 0.07, -30); noise(0.25, 0.08, 300); },
  click: () => tone(660, 0.04, 'square', 0.025)
};

// ---------------------------------------------------------------- input
const KEYMAP = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
  Space: 'jump', KeyX: 'jump', AltLeft: 'jump', AltRight: 'jump',
  KeyZ: 'atk', ControlLeft: 'atk', ControlRight: 'atk',
  KeyA: 'sk1', KeyS: 'sk2', KeyD: 'sk3', KeyF: 'sk4', KeyG: 'sk5', Digit1: 'it1', Digit2: 'it2', Digit3: 'it3',
  KeyI: 'p_inventory', KeyK: 'p_skills', KeyQ: 'p_quests', KeyC: 'p_stats', KeyB: 'p_bestiary', Escape: 'p_menu', KeyM: 'p_menu', KeyH: 'p_help'
};
const kHeld = {}, tHeld = {}, press = {};
const held = k => !!(kHeld[k] || tHeld[k] || (typeof gHeld !== 'undefined' && gHeld[k]));
addEventListener('keydown', e => {
  audioInit();
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  const k = KEYMAP[e.code];
  if (screen === 'start') { e.preventDefault(); startGame(); return; }
  if (panelOpen()) {
    if (e.code === 'Escape' || (k && k.startsWith('p_') && currentPanel === k.slice(2))) { e.preventDefault(); closePanel(); }
    return;
  }
  if (!k) return;
  e.preventDefault();
  if (k.startsWith('p_')) { if (!e.repeat) openPanel(k.slice(2)); return; }
  if (!e.repeat) press[k] = true;
  kHeld[k] = true;
});
addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) { kHeld[k] = false; } });
addEventListener('blur', () => { for (const k in kHeld) kHeld[k] = false; for (const k in tHeld) tHeld[k] = false; });

const pad = document.getElementById('pad'), knob = document.getElementById('knob');
let padId = null;
function padMove(e) {
  const r = pad.getBoundingClientRect();
  const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
  const d = Math.hypot(dx, dy), m = 44;
  knob.style.transform = `translate(${d > m ? dx / d * m : dx}px,${d > m ? dy / d * m : dy}px)`;
  const was = { up: tHeld.up, down: tHeld.down };
  tHeld.left = dx < -14; tHeld.right = dx > 14; tHeld.up = dy < -22; tHeld.down = dy > 22;
  if (tHeld.up && !was.up) press.up = true;
  if (tHeld.down && !was.down) press.down = true;
}
function padEnd(e) { if (e.pointerId !== padId) return; padId = null; tHeld.left = tHeld.right = tHeld.up = tHeld.down = false; knob.style.transform = ''; }
pad.addEventListener('pointerdown', e => { e.preventDefault(); audioInit(); if (screen === 'start') { startGame(); return; } padId = e.pointerId; try { pad.setPointerCapture(e.pointerId); } catch (_) {} padMove(e); });
pad.addEventListener('pointermove', e => { if (e.pointerId === padId) padMove(e); });
pad.addEventListener('pointerup', padEnd); pad.addEventListener('pointercancel', padEnd);
for (const b of document.querySelectorAll('#touch .btn')) {
  const k = b.dataset.k;
  const up = () => { tHeld[k] = false; b.classList.remove('down'); };
  b.addEventListener('pointerdown', e => {
    e.preventDefault(); audioInit();
    if (screen === 'start') { startGame(); return; }
    if (k.startsWith('p_')) { openPanel(k.slice(2)); return; }
    tHeld[k] = true; press[k] = true; b.classList.add('down');
    try { b.setPointerCapture(e.pointerId); } catch (_) {}
  });
  b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
}
// taps on the HUD canvas: hotbar slots and the menu button
const cv = document.getElementById('c');
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); audioInit();
  if (screen === 'start') { startGame(); return; }
  const b = cv.getBoundingClientRect();
  const p = { x: (e.clientX - b.left) / b.width * VW, y: (e.clientY - b.top) / b.height * VH };
  for (const r of HUD_HITS) if (p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h) { r.fn(); return; }
});
const HUD_HITS = [];
