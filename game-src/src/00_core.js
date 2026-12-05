'use strict';
// =====================================================================
//  Lanterns of Vael — floor 1 build
//  core: constants, helpers, palette, pixel sprites, bitmap font
// =====================================================================
window.addEventListener('error', e => { const d = document.getElementById('err'); if (d) { d.style.display = 'block'; d.textContent = 'Error: ' + e.message + ' (line ' + e.lineno + ')'; } });

let VW = 432, VH = 243;
// the interface has its own resolution: world zoom never resizes it. 260 units tall = about 7% smaller than the old 243.
let HW = 560, HH = 260;
const ZOOMS = [1, 1.1, 1.2, 1.3];
// 120% is the size the game is designed at; everyone is moved to it once (vael_zoom2)
let ZOOM = (() => { if (!localStorage.getItem('vael_zoom2')) { try { localStorage.setItem('vael_zoom2', '1'); localStorage.setItem('vael_zoom', '1.2'); } catch (e) {} return 1.2; } const z = +(localStorage.getItem('vael_zoom') || 1.2); return ZOOMS.includes(z) ? z : 1.2; })();
const STEP = 1 / 120;
const FIRST_JOB = 8;
const SESSION = { t: 0, xp: [] };   // this sitting: play time and recent EXP gains
// the player falls under lighter gravity than the world (1088 v 1700) with launches x0.8: same jump height, ~25% more hang time
const PGRAV = 1088;
const SPEED = 85, JUMPV = 290, GRAV = 1700, FALLX = 1.35, MAXFALL = 520, CLIMB = 55;
const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
if (isTouch) document.body.classList.add('touch');

const rnd = (a, b) => a + Math.random() * (b - a);
const irnd = (a, b) => Math.floor(rnd(a, b + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const approach = (v, t, a) => v < t ? Math.min(t, v + a) : Math.max(t, v - a);
let seed = 7;
const srand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const seedFrom = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (Math.abs(h) % 2147483646) + 1; };
const fmt = n => Math.round(n).toLocaleString('en-GB');

function mkCanvas(w, h) {
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  c.getContext('2d').imageSmoothingEnabled = false; return c;
}
const PAL = {
  k: '#1a1c2c', w: '#f4f4f4', s: '#f2c39b', S: '#d08f6b', h: '#8a4b2a',
  b: '#3b5dc9', B: '#29366f', y: '#ffcd75', p: '#6d5a4a', n: '#8f563b',
  N: '#5d3a26', g: '#38b764', l: '#a7f070', G: '#257179', o: '#ef7d57',
  O: '#b13e53', C: '#41a6f6', c: '#73eff7', R: '#e43b44', e: '#566c86',
  E: '#333c57', v: '#94b0c2', Y: '#fff6c9', P: '#ff77a8', m: '#5f3c8a', M: '#3b2457',
  t: '#c28569', a: '#a0a7b8', A: '#6b7182'
};
const pal = over => Object.assign({}, PAL, over || {});
function sprite(rows, p) {
  p = p || PAL;
  const h = rows.length, w = Math.max(...rows.map(r => r.length));
  const c = mkCanvas(w, h), x = c.getContext('2d');
  for (let j = 0; j < h; j++) for (let i = 0; i < rows[j].length; i++) {
    const ch = rows[j][i];
    if (ch !== '.' && p[ch]) { x.fillStyle = p[ch]; x.fillRect(i, j, 1, 1); }
  }
  return c;
}
function flip(src) {
  const c = mkCanvas(src.width, src.height), x = c.getContext('2d');
  x.translate(src.width, 0); x.scale(-1, 1); x.drawImage(src, 0, 0); return c;
}
function silhouette(src, col) {
  const c = mkCanvas(src.width, src.height), x = c.getContext('2d');
  x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in';
  x.fillStyle = col || '#fff'; x.fillRect(0, 0, c.width, c.height); return c;
}
function blob(c, cx, cy, r, col) {
  c.fillStyle = col;
  for (let dy = -r; dy <= r; dy++) {
    const w = Math.floor(Math.sqrt(r * r - dy * dy));
    c.fillRect(Math.round(cx - w), Math.round(cy + dy), w * 2, 1);
  }
}
const HEXC = {};
const hex = h => HEXC[h] || (HEXC[h] = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
const hexNum = h => parseInt(h.slice(1), 16);
function shade(h, f) { const [r, g, b] = hex(h); const m = v => clamp(Math.round(v * f), 0, 255).toString(16).padStart(2, '0'); return '#' + m(r) + m(g) + m(b); }
function mix(a, b, t) { const A = hex(a), B = hex(b); const m = i => clamp(Math.round(A[i] + (B[i] - A[i]) * t), 0, 255).toString(16).padStart(2, '0'); return '#' + m(0) + m(1) + m(2); }

// ---------------------------------------------------------------- bitmap font (3x5)
const FONT = {
  '0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111',
  '4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001010010010',
  '8':'111101111101111','9':'111101111001111','A':'010101111101101','B':'110101110101110',
  'C':'011100100100011','D':'110101101101110','E':'111100110100111','F':'111100110100100',
  'G':'011100101101011','H':'101101111101101','I':'111010010010111','J':'001001001101010',
  'K':'101101110101101','L':'100100100100111','M':'101111111101101','N':'110101101101101',
  'O':'010101101101010','P':'110101110100100','Q':'010101101110011','R':'110101110101101',
  'S':'011100010001110','T':'111010010010010','U':'101101101101111','V':'101101101101010',
  'W':'101101111111101','X':'101101010101101','Y':'101101010010010','Z':'111001010100111',
  ' ':'000000000000000','.':'000000000000010','!':'010010010000010',':':'000010000010000',
  '/':'001001010100100','-':'000000111000000','+':'000010111010000','%':'101001010100101',
  "'":'010010000000000',',':'000000000010100','?':'111001010000010','(':'010100100100010',
  ')':'010001001001010','>':'100010001010100','<':'001010100010001','=':'000111000111000'
};
const textW = (s, sc = 1) => String(s).length * 4 * sc - sc;
function glyphs(c, s, x, y, sc, ol) {
  for (let n = 0; n < s.length; n++) {
    const g = FONT[s[n]]; if (!g) continue;
    const gx = x + n * 4 * sc;
    for (let i = 0; i < 15; i++) if (g[i] === '1') {
      const px = gx + (i % 3) * sc, py = y + Math.floor(i / 3) * sc;
      if (ol) c.fillRect(px - 1, py - 1, sc + 2, sc + 2); else c.fillRect(px, py, sc, sc);
    }
  }
}
function text(c, s, x, y, col, sc = 1, align = 'left', outline = '#1a1c2c') {
  s = String(s).toUpperCase();
  if (align === 'center') x -= Math.floor(textW(s, sc) / 2);
  else if (align === 'right') x -= textW(s, sc);
  x = Math.round(x); y = Math.round(y);
  if (outline) { c.fillStyle = outline; glyphs(c, s, x, y, sc, true); }
  c.fillStyle = col; glyphs(c, s, x, y, sc, false);
}


