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



// =====================================================================
//  sprites: player classes, NPCs, monsters, props, item icons
// =====================================================================
const SPR = {};

// ---------------------------------------------------------------- people
const HEAD = [
  '....kkkkkk......', '...khhhhhhkk....', '..khhhhhhhhhk...', '..khhhhssshhk...',
  '..khhssssssk....', '..khssssssk.....', '..khsssssssk....', '...ksssssssk....',
  '....ksssssk.....', '.....kkkkk......',
  '....kbbbbbk.....', '...kbbbbbbbk....', '...kbbbbbbsk....', '...kbbbbbbsk....',
  '...kBBBBBBk.....', '...kyyyyyyk.....', '...kppppppk.....'
];
const LEGS = {
  idle: ['...kppkppk......', '...kppkppk......', '...kppkppk......', '...kppkppk......',
         '..knnk.knnk.....', '..knnnkknnnk....', '..kkkkkkkkkk....'],
  walk: ['...kpppppk......', '..kppk.kppk.....', '.kppk...kppk....', '.kpk.....kpk....',
         'knnk.....knnk...', 'knnnk....knnnk..', 'kkkkk....kkkkk..'],
  jump: ['...kpppppk......', '...kppkppk......', '..kppk.kppk.....', '..knnk..kppk....',
         '..knnnk.knnk....', '..kkkk..knnnk...', '........kkkk....']
};
// a robe replaces the legs for the Arcanist and some NPCs
const ROBE = {
  idle: ['...kppppppk.....', '...kppppppk.....', '..kppppppppk....', '..kppppppppk....',
         '..kppppppppk....', '..knnkkkknnk....', '..kkkk..kkkk....'],
  walk: ['...kppppppk.....', '...kppppppk.....', '..kppppppppk....', '.kpppppppppk....',
         '.kppppppppppk...', 'knnk.....knnk...', 'kkkk.....kkkk...'],
  jump: ['...kppppppk.....', '...kppppppk.....', '..kppppppppk....', '..kppppppppk....',
         '..knnkppppk.....', '..kkkknnnk......', '......kkkk......']
};
const LOOKS = {
  castaway: { pal: {}, robe: false },
  vanguard: { pal: { h: '#a0a7b8', b: '#b13e53', B: '#6b2a3a', y: '#a0a7b8', p: '#4a4f5e' }, robe: false, helmet: true },
  arcanist: { pal: { h: '#2b2440', b: '#5f3c8a', B: '#3b2457', y: '#ffcd75', p: '#4a2d6b' }, robe: true, hat: true },
  ranger: { pal: { h: '#2f6b3a', b: '#257179', B: '#1d4f4a', y: '#8f563b', p: '#5d4a3a' }, robe: false, hood: true },
  shade: { pal: { h: '#3a3f55', b: '#333c57', B: '#1a1c2c', y: '#e43b44', p: '#2a2f42' }, robe: false, mask: true }
};
const setCh = (r, i, ch) => r.slice(0, i) + ch + r.slice(i + 1);
// two-pixel eyes, dark over colour, and a touch of blush, for everyone who uses HEAD
function faceRows() { const h = HEAD.slice(); h[5] = setCh(h[5], 8, 'z'); h[6] = setCh(h[6], 8, 'q'); h[7] = setCh(h[7], 7, 'r'); return h; }
function personRows(look, legKey) {
  let head = faceRows();
  if (look.helmet) head[5] = setCh(head[5], 3, 'a');
  if (look.hat) head = ['......kk........', '.....kmmk.......', '....kmmmmk......', '..kkmmmmmmkk....'].concat(head.slice(3));
  if (look.mask) head = head.map((r, i) => (i === 7 || i === 8) ? r.replace(/[sSr]/g, 'h') : r);
  if (look.beard) head = head.map((r, i) => (i >= 7 && i <= 9) ? r.replace(/[sSr]/g, 'w') : r);
  const legs = (look.robe ? ROBE : LEGS)[legKey];
  return head.concat(legs);
}
// people share a warm near-black ink outline, slightly softened colours and blush
const PERSON_PAL = { k: '#1c1016', z: '#24121a', q: '#8f563b', r: '#ff9aa8' };
function softCol(hex, f = 0.1) { const n = parseInt(hex.slice(1), 16); const r = n >> 16, g = (n >> 8) & 255, b = n & 255; return '#' + [Math.min(255, Math.round(r + (255 - r) * f * 1.1)), Math.round(g + (255 - g) * f), Math.round(b + (255 - b) * f * 0.7)].map(v => v.toString(16).padStart(2, '0')).join(''); }
function personPal(over) { const p = Object.assign({}, PAL, over || {}); for (const k of 'hjHbBypPnNamM') if (p[k] && p[k][0] === '#') p[k] = softCol(p[k]); return Object.assign(p, PERSON_PAL, over && over.q ? { q: over.q } : {}); }
function makePerson(look) {
  const p = personPal(look.pal), out = {};
  for (const k of ['idle', 'walk', 'jump']) { const s = sprite(personRows(look, k), p); out[k] = [s, flip(s)]; }
  return out;
}
for (const cls in LOOKS) SPR['pc_' + cls] = makePerson(LOOKS[cls]);
const NPC_LOOKS = {
  brannoch: { pal: { h: '#e8e8e8', b: '#8f563b', B: '#5d3a26', y: '#5d3a26', p: '#4a3a2e' }, beard: true },
  marlo: { pal: { h: '#ef7d57', b: '#f4f4f4', B: '#3b5dc9', y: '#3b5dc9', p: '#3b5dc9' } },
  odile: { pal: { h: '#2b2440', b: '#5f3c8a', B: '#ffcd75', y: '#ffcd75', p: '#3b2457' }, robe: true },
  merchant: { pal: { h: '#5d3a26', b: '#ffcd75', B: '#ef7d57', y: '#8f563b', p: '#6d5a4a' } },
  sailor: { pal: { h: '#ffcd75', b: '#f4f4f4', B: '#29366f', y: '#29366f', p: '#29366f' } },
  smith: { pal: { h: '#1a1c2c', b: '#5d3a26', B: '#333c57', y: '#ef7d57', p: '#333c57' }, beard: true },
  sage: { pal: { h: '#94b0c2', b: '#41a6f6', B: '#29366f', y: '#73eff7', p: '#29366f' }, robe: true, beard: true },
  tracker: { pal: { h: '#8a4b2a', b: '#38b764', B: '#257179', y: '#5d3a26', p: '#5d4a3a' } },
  rogue: { pal: { h: '#e43b44', b: '#333c57', B: '#1a1c2c', y: '#e43b44', p: '#2a2f42' } },
  farmer: { pal: { h: '#ffcd75', b: '#a7f070', B: '#38b764', y: '#8f563b', p: '#6d5a4a' } },
  hermit: { pal: { h: '#a7f070', b: '#257179', B: '#1d4f4a', y: '#38b764', p: '#1d4f4a' }, robe: true, beard: true },
  guard: { pal: { h: '#a0a7b8', b: '#29366f', B: '#1a1c2c', y: '#a0a7b8', p: '#333c57' }, helmet: true },
  baker: { pal: { h: '#f4f4f4', b: '#ff77a8', B: '#b13e53', y: '#f4f4f4', p: '#6d5a4a' } },
  scholar: { pal: { h: '#5d3a26', b: '#94b0c2', B: '#566c86', y: '#ffcd75', p: '#566c86' } },
  child: { pal: { h: '#ffcd75', b: '#ef7d57', B: '#b13e53', y: '#ffcd75', p: '#3b5dc9' } }
};
for (const k in NPC_LOOKS) SPR['npc_' + k] = makePerson(NPC_LOOKS[k]).idle;

// ---------------------------------------------------------------- monsters (base shapes; variants recolour and rescale them)
const MON_ROWS = {
  slime: ['................', '.....kkkkkk.....', '...kkCCCCCCkk...', '..kCCCCCCCCCCk..',
    '.kCCwwCCCCCCCCk.', '.kCCwCCCCCCCCCk.', 'kCCCCCkCCCkCCCCk', 'kCCCCCkCCCkCCCCk',
    'kCCCCCCCCCCCCCCk', 'kGCCCCCCCCCCCCGk', '.kGGGGGGGGGGGGk.', '..kkkkkkkkkkkk..'],
  crab: ['.kk..........kk.', 'kook........kook', 'koook......koook', '.kook.k..k.kook.',
    '..kokwkkkkwkok..', '..kookkookkook..', '.kooooooooooook.', 'kooooooooooooook',
    'kOoooooooooooOOk', '.kOOOOOOOOOOOOk.', '.k.k.k....k.k.k.', 'k.k.k......k.k.k'],
  sprout: ['......kk.kk.....', '.....klgkglk....', '......kgggk.....', '.......kgk......',
    '.....kknnkk.....', '....knyyyynk....', '...knyyyyyynk...', '...knykyykynk...',
    '...knyyyyyynk...', '...knnyyyynnk...', '....knnnnnnk....', '.....kkkkkk.....',
    '.....kn..nk.....', '.....kk..kk.....'],
  cap: ['....kkkkkkk.....', '..kkRRwRRRRkk...', '.kRRRRRRRwRRRk..', 'kRRwRRRRRRRRRRk.',
    'kRRRRRRwRRRRwRk.', 'kkkkkkkkkkkkkkk.', '...kYYYYYYYk....', '...kYkYYYkYk....',
    '...kYYYYYYYk....', '...kYYYYYYYk....', '....kYYYYYk.....', '....kkkkkkk.....'],
  boar: ['..........kk......', '....kkkkkkNNk.....', '..kkNNNNNNNNNkk...', '.kNNnNNnNNNNNNNk..',
    'kNNNNNNNNNNNNkwNk.', 'kNnNNNNNNNNNNNNNkk', 'kNNNNNNNNNNNNNNNwk', '.kNNNNNNNNNNNNNNk.',
    '..kNNkkkkkkkkNNk..', '..kNk.......kNk...', '..kkk.......kkk...'],
  beetle: ['....kkkkkkk.....', '..kkoOoOoOokk...', '.koOoOoOoOoOok..', 'koOoOoOoOoOoOokk',
    'koOoOoOoOoOoOkwk', 'kkkkkkkkkkkkkkkk', '.k.k.k.k.k..kk..', 'k.k.k.k.k...k...'],
  golem: ['.....kkkkkkk......', '....kaaaaaaak.....', '...kaAaaaaAaak....', '...kaayaaayaak....',
    '...kaaaaaaaaak....', '..kkaaAAAAAaakk...', '.kaaakaaaaakaaak..', 'kaaaakaaaaakaaaak.',
    'kaAaakaAaaakaaAak.', 'kaaaakaaaaakaaaak.', '.kkkkaaaaaaakkkk..', '....kaaAaaaak.....',
    '....kaaaaaaak.....', '....kaak.kaak.....', '....kaak.kaak.....', '...kkkkk.kkkkk....'],
  wisp: ['.....kk.....', '....kcck....', '...kccwck...', '..kcwwwcck..', '..kcwkwkck..',
    '..kccwwcck..', '...kccccck..', '....kccck...', '.....kck....', '......k.....'],
  page: ['..kkkkkkkkkk..', '.kwwwwkwwwwwk.', '.kwEEwkwEEEwk.', '.kwwwwkwwwwwk.', '.kwEEwkwkEkwk.',
    '.kwwwwkwwwwwk.', '.kwEEwkwEEEwk.', '.kwwwwkwwwwwk.', '..kkkkNkkkkk..', '......k.......'],
  rat: ['...........kk.', '....kkkkkkkvk.', '..kkvvvvvvvvkk', '.kvvvvvvvvvkwk', 'kvvvvvvvvvvvvk',
    'kPkvvvvvvvvvk.', 'kP.kvkkkkvk...', 'k...kk...kk...'],
  moth: ['k....kk....k..', '.k..kyyk..k...', 'kyyk.kk.kyyk..', 'kyYyykkyyYyk..', 'kyyyykkyyyyk..',
    '.kyyk.kk.kyyk.', '..kk..kk..kk..'],
  thorn: ['....k..k..k...', '...kgk.k.kgk..', '....kgkgkgk...', '...kggggggk...', '..kgggkggkgk..',
    '..kgggggggggk.', '...kggggggk...', '....kGGGGk....', '....kGkkGk....', '...kGk..kGk...', '...kk....kk...']
};
// second animation frames (legs or wings)
const MON_ALT = {
  crab: r => r.slice(0, 10).concat([r[11], r[10]]),
  sprout: r => r.slice(0, 12).concat(['....kn....nk....', '....kk....kk....']),
  boar: r => r.slice(0, 9).concat(['...kNk.....kNk....', '...kkk.....kkk....']),
  beetle: r => r.slice(0, 6).concat([r[7], r[6]]),
  golem: r => r.slice(0, 13).concat(['...kaak..kaak.....', '...kaak..kaak.....', '..kkkkk..kkkkk....']),
  rat: r => r.slice(0, 6).concat(['kP..kvkkkvk....', 'k....kk..kk....']),
  moth: r => [r[0], r[1], 'k.k..kk..k.k..', 'kyYk.kk.kYyk..', '.kyykkkkyyk...', '..kk.kk.kk....', r[6]],
  wisp: r => r.map(s => s.replace(/w/g, 'c').replace(/^\.\.k/, '.k.'))
};
const monTex = {};    // key -> { frames:[canvas...], white: canvas }
function makeMonster(key, base, palOver, look) {
  if (base === 'person') {
    const pp = personPal(look.pal), frames = [sprite(personRows(look, 'idle'), pp), sprite(personRows(look, 'walk'), pp)];
    monTex[key] = { frames, white: silhouette(frames[0]) }; return;
  }
  const rows = MON_ROWS[base], p = pal(palOver);
  const frames = [sprite(rows, p)];
  if (MON_ALT[base]) frames.push(sprite(MON_ALT[base](rows), p));
  monTex[key] = { frames, white: silhouette(frames[0]) };
}

// ---------------------------------------------------------------- bosses (drawn with code, at pixel scale)
function drawMossback(retracted, mouthOpen) {
  const c = mkCanvas(100, 64), x = c.getContext('2d');
  const r = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  if (!retracted) {
    // legs
    for (const lx of [16, 34, 58, 76]) { r(lx - 1, 46, 12, 15, '#1a1c2c'); r(lx, 47, 10, 13, '#7a6a4a'); r(lx, 57, 10, 3, '#5d4a30'); }
    // head and neck
    r(78, 30, 22, 18, '#1a1c2c'); r(79, 31, 20, 16, '#8a7a55'); r(88, 34, 4, 4, '#1a1c2c'); r(89, 35, 2, 2, '#ffcd75');
    r(92, 42, 8, mouthOpen ? 5 : 2, '#1a1c2c');
  }
  // shell dome
  for (let row = 0; row < 34; row++) {
    const half = Math.round(Math.sqrt(Math.max(0, 1 - Math.pow((34 - row) / 34, 2))) * 42);
    r(50 - half - 1, 14 + row, half * 2 + 2, 1, '#1a1c2c');
    r(50 - half, 14 + row, half * 2, 1, row < 6 ? '#3f7a3a' : row % 7 === 0 ? '#2c5a30' : '#4a8a3c');
  }
  r(8, 46, 84, 4, '#1a1c2c'); r(9, 46, 82, 3, '#5d4a30');
  // plates
  for (const [px, py] of [[30, 26], [50, 22], [70, 26], [40, 36], [60, 36]]) { r(px - 6, py, 12, 1, '#2c5a30'); r(px - 6, py, 1, 8, '#2c5a30'); }
  // mushroom forest on top
  for (const [mx, h, col] of [[22, 10, '#e43b44'], [36, 14, '#ffcd75'], [52, 18, '#e43b44'], [66, 12, '#ff77a8'], [78, 9, '#e43b44']]) {
    const base = 18 + Math.abs(50 - mx) * 0.35;
    r(mx - 1, base - h, 3, h, '#f4f4f4');
    r(mx - 6, base - h - 4, 13, 5, '#1a1c2c'); r(mx - 5, base - h - 4, 11, 4, col); r(mx - 2, base - h - 3, 2, 1, '#f4f4f4');
  }
  return c;
}
function drawGatewarden(pose) {
  // pose: 0 idle, 1 sword raised, 2 sword swept low, 3 broken (phase 3)
  const c = mkCanvas(60, 64), x = c.getContext('2d');
  const r = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  const stone = pose === 3 ? '#7a6f66' : '#8c8478', brass = '#c79a4a', dark = '#1a1c2c';
  // legs
  r(19, 44, 9, 19, dark); r(20, 45, 7, 17, stone); r(33, 44, 9, 19, dark); r(34, 45, 7, 17, stone);
  r(18, 60, 11, 4, dark); r(32, 60, 11, 4, dark);
  // torso
  r(14, 20, 32, 26, dark); r(15, 21, 30, 24, stone); r(15, 21, 30, 3, brass); r(15, 42, 30, 3, brass);
  // lantern core
  r(25, 27, 10, 11, dark); r(26, 28, 8, 9, pose === 3 ? '#ef7d57' : '#ffcd75'); r(28, 30, 4, 5, '#fff6c9');
  if (pose === 3) { r(18, 24, 2, 9, dark); r(40, 30, 2, 10, dark); r(22, 40, 6, 1, dark); }
  // head
  r(21, 6, 18, 16, dark); r(22, 7, 16, 14, stone); r(22, 7, 16, 2, brass); r(24, 12, 12, 3, dark); r(25, 13, 10, 1, '#73eff7');
  // shoulders and arms
  r(8, 20, 9, 9, dark); r(9, 21, 7, 7, brass); r(43, 20, 9, 9, dark); r(44, 21, 7, 7, brass);
  r(9, 28, 6, 14, dark); r(10, 29, 4, 12, stone);
  // sword arm
  if (pose === 1) { r(45, 4, 6, 18, dark); r(46, 5, 4, 16, stone); r(46, 0, 4, 6, brass); }
  else if (pose === 2) { r(45, 28, 6, 12, dark); r(46, 29, 4, 10, stone); }
  else { r(45, 28, 6, 14, dark); r(46, 29, 4, 12, stone); }
  return c;
}
function drawGatewardenSword(len) {
  const c = mkCanvas(len, 8), x = c.getContext('2d');
  x.fillStyle = '#1a1c2c'; x.fillRect(0, 1, len, 6); x.fillStyle = '#c9ccd6'; x.fillRect(1, 2, len - 3, 4);
  x.fillStyle = '#f4f4f4'; x.fillRect(1, 2, len - 3, 1); x.fillStyle = '#c79a4a'; x.fillRect(0, 0, 5, 8);
  return c;
}

// ---------------------------------------------------------------- props
const LANTERN = [
  '....kkkk....', '...k....k...', '..kkkkkkkk..', '.kNNNNNNNNk.', '..kkkkkkkk..',
  '..kffffffk..', '..kfFFFFfk..', '..kfFwwFfk..', '..kfFwwFfk..', '..kfFFFFfk..',
  '..kffffffk..', '..kkkkkkkk..', '.kNNNNNNNNk.', '..kkkkkkkk..', '.....kk.....',
  '.....nn.....', '.....nn.....', '.....nn.....', '....nnnn....', '...kkkkkk...'
];
SPR.lanternOff = sprite(LANTERN, pal({ f: '#566c86', F: '#333c57', w: '#94b0c2' }));
SPR.lanternOn = sprite(LANTERN, pal({ f: '#ffcd75', F: '#ef7d57', w: '#fff6c9' }));
SPR.chest = sprite(['..kkkkkkkkkk..', '.knnnnnnnnnnk.', 'knNNNNNNNNNNnk', 'kkkkkkyykkkkkk', 'knnnnkyykknnnk',
  'knnnnnkknnnnnk', 'knnnnnnnnnnnnk', 'knNNNNNNNNNNnk', 'kNNNNNNNNNNNNk', 'kkkkkkkkkkkkkk']);
SPR.coin = sprite(['.kkk.', 'kyYyk', 'kyyyk', 'kyyok', '.kkk.']);
SPR.lamp = sprite(['..kkkk..', '.kNNNNk.', 'kkkkkkkk', '.kyYYyk.', '.kyYYyk.', '.kyyyyk.', 'kkkkkkkk', '.kNNNNk.',
  '...kk...', '...nn...', '...nn...', '...nn...', '...nn...', '...nn...', '...nn...', '...nn...',
  '...nn...', '...nn...', '...nn...', '...nn...', '..nnnn..', '.kkkkkk.']);
SPR.shroom = sprite(['.ccc.', 'cCcCc', '.kwk.', '..w..', '..w..']);
SPR.shroomPink = sprite(['.PPP.', 'POPOP', '.kwk.', '..w..', '..w..']);
SPR.sign = sprite(['kkkkkkkkkkkk', 'knnnnnnnnnnk', 'knttttttttnk', 'knnnnnnnnnnk', 'kkkkkkkkkkkk', '.....kk.....',
  '.....nn.....', '.....nn.....', '.....nn.....', '....kkkk....']);
SPR.crate = sprite(['kkkkkkkkkk', 'knnnnnnnnk', 'kntNNNNtnk', 'knNtNNtNnk', 'knNNttNNnk', 'knNtNNtNnk', 'kntNNNNtnk', 'knnnnnnnnk', 'kkkkkkkkkk']);
SPR.barrel = sprite(['.kkkkkk.', 'knnnnnnk', 'kaaaaaak', 'knnnnnnk', 'knnnnnnk', 'kaaaaaak', 'knnnnnnk', '.kkkkkk.']);
SPR.rock = sprite(['...kkkk...', '.kkAaaAkk.', 'kAaaaaaaAk', 'kAAaaaAAAk', '.kkkkkkkk.']);
SPR.crystal = sprite(['..k..', '.kck.', '.kck.', 'kcwck', 'kccck', '.kkk.']);
SPR.book = sprite(['kkkkkk', 'kRRRRk', 'kRwwRk', 'kRRRRk', 'kkkkkk']);

// stone archway for doors between maps
SPR.arch = (() => {
  const c = mkCanvas(26, 38), x = c.getContext('2d');
  const r = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  for (const px of [0, 20]) { r(px, 10, 6, 28, '#1a1c2c'); r(px + 1, 11, 4, 27, '#8c8478'); r(px + 1, 11, 1, 27, '#b8b0a0'); for (let y = 14; y < 38; y += 6) r(px + 1, y, 4, 1, '#5d564e'); }
  for (let i = 0; i < 13; i++) { const a = Math.PI * i / 12, ax = 13 - Math.cos(a) * 11, ay = 12 - Math.sin(a) * 10; r(Math.round(ax) - 2, Math.round(ay) - 2, 5, 5, '#1a1c2c'); r(Math.round(ax) - 1, Math.round(ay) - 1, 3, 3, '#a09888'); }
  r(11, 0, 5, 5, '#1a1c2c'); r(12, 1, 3, 3, '#ffcd75');
  return c;
})();
// ---------------------------------------------------------------- item icons (10x10)
const ICON_CACHE = {};
function itemIcon(item) {
  const key = item.icon + '|' + (item.col || '');
  if (ICON_CACHE[key]) return ICON_CACHE[key];
  const c = mkCanvas(10, 10), x = c.getContext('2d');
  const col = item.col || '#a0a7b8', dk = shade(col, 0.6), lt = mix(col, '#ffffff', 0.45);
  const r = (a, b, w, h, cc) => { x.fillStyle = cc; x.fillRect(a, b, w, h); };
  const K = '#1a1c2c';
  if (item.icon && item.icon.startsWith('mon:')) { const f = monTex[item.icon.slice(4)].frames[0], s = Math.min(10 / f.width, 10 / f.height); x.drawImage(f, Math.round((10 - f.width * s) / 2), Math.round((10 - f.height * s) / 2), Math.round(f.width * s), Math.round(f.height * s)); ICON_CACHE[key] = c; return c; }
  switch (item.icon) {
    case 'sword': for (let i = 0; i < 7; i++) { r(2 + i, 7 - i, 2, 2, K); } for (let i = 0; i < 6; i++) r(3 + i, 7 - i, 1, 1, lt); r(1, 7, 3, 1, '#c79a4a'); r(2, 6, 1, 3, '#c79a4a'); r(0, 9, 2, 1, '#5d3a26'); break;
    case 'greatsword': for (let i = 0; i < 9; i++) { r(1 + i, 8 - i, 2, 2, K); } for (let i = 0; i < 8; i++) r(2 + i, 8 - i, 1, 1, lt); r(0, 7, 4, 1, '#c79a4a'); r(1, 6, 1, 3, '#c79a4a'); r(0, 9, 1, 1, '#5d3a26'); break;
    case 'star': r(4, 0, 2, 10, K); r(0, 4, 10, 2, K); r(1, 1, 2, 2, K); r(7, 1, 2, 2, K); r(1, 7, 2, 2, K); r(7, 7, 2, 2, K); r(4, 4, 2, 2, col); r(4, 1, 1, 3, lt); break;
    case 'stick': for (let i = 0; i < 8; i++) r(1 + i, 8 - i, 2, 2, '#8f563b'); r(8, 1, 1, 1, '#c28569'); break;
    case 'staff': for (let i = 0; i < 7; i++) r(1 + i, 8 - i, 2, 2, '#8f563b'); r(6, 0, 4, 4, K); r(7, 1, 2, 2, col); break;
    case 'bow': for (let i = 0; i < 8; i++) r(2 + Math.round(Math.sin(i / 7 * Math.PI) * 4), 1 + i, 2, 1, '#8f563b'); r(2, 1, 1, 8, '#f4f4f4'); break;
    case 'knife': r(1, 8, 2, 2, '#5d3a26'); for (let i = 0; i < 5; i++) r(3 + i, 7 - i, 2, 2, K); for (let i = 0; i < 4; i++) r(3 + i, 7 - i, 1, 1, lt); r(6, 7, 3, 1, K); r(7, 6, 2, 1, lt); r(8, 8, 1, 1, lt); break;
    case 'hat': r(2, 2, 6, 5, K); r(3, 3, 4, 3, col); r(1, 6, 8, 2, K); r(2, 6, 6, 1, dk); break;
    case 'top': r(1, 1, 8, 8, K); r(2, 2, 6, 6, col); r(0, 2, 2, 4, col); r(8, 2, 2, 4, col); r(4, 2, 2, 2, lt); break;
    case 'bottom': r(2, 1, 6, 8, K); r(3, 1, 4, 3, col); r(3, 4, 1, 4, col); r(6, 4, 1, 4, col); r(3, 1, 4, 1, lt); break;
    case 'shoes': r(1, 4, 4, 5, K); r(2, 5, 2, 3, col); r(5, 4, 4, 5, K); r(6, 5, 2, 3, col); r(0, 8, 10, 1, dk); break;
    case 'gloves': r(2, 2, 6, 7, K); r(3, 3, 4, 5, col); r(1, 4, 2, 3, col); r(3, 3, 1, 1, lt); break;
    case 'potion': r(4, 0, 2, 2, '#8f563b'); r(3, 2, 4, 1, K); r(2, 3, 6, 6, K); r(3, 4, 4, 4, col); r(3, 4, 1, 1, '#f4f4f4'); break;
    case 'scroll': r(1, 2, 8, 6, K); r(2, 3, 6, 4, '#fff6c9'); r(3, 4, 4, 1, col); r(3, 5, 3, 1, col); r(0, 2, 1, 6, '#c28569'); r(9, 2, 1, 6, '#c28569'); break;
    case 'gel': r(2, 3, 6, 5, K); r(1, 5, 8, 3, K); r(2, 4, 6, 3, col); r(3, 4, 2, 1, lt); break;
    case 'claw': r(2, 2, 3, 6, K); r(5, 1, 3, 4, K); r(3, 3, 1, 4, col); r(6, 2, 1, 2, col); r(2, 7, 6, 2, K); r(3, 7, 4, 1, col); break;
    case 'shell': r(1, 3, 8, 5, K); r(2, 4, 6, 3, col); r(3, 4, 1, 3, dk); r(5, 4, 1, 3, dk); r(7, 4, 1, 3, dk); break;
    case 'cap': r(1, 2, 8, 4, K); r(2, 3, 6, 2, col); r(3, 3, 1, 1, '#f4f4f4'); r(4, 6, 2, 3, '#fff6c9'); break;
    case 'tusk': for (let i = 0; i < 6; i++) r(2 + i, 8 - i - Math.floor(i / 3), 2, 2, i > 3 ? '#f4f4f4' : '#e8dcc0'); break;
    case 'core': r(2, 2, 6, 6, K); r(3, 3, 4, 4, col); r(4, 4, 2, 2, lt); break;
    case 'page': r(2, 1, 6, 8, K); r(3, 2, 4, 6, '#f4f4f4'); r(3, 3, 3, 1, '#566c86'); r(3, 5, 4, 1, '#566c86'); break;
    case 'tail': for (let i = 0; i < 7; i++) r(1 + i, 2 + Math.round(Math.sin(i) * 2) + 3, 2, 2, col); break;
    case 'wing': r(1, 2, 4, 6, K); r(5, 2, 4, 6, K); r(2, 3, 2, 4, col); r(6, 3, 2, 4, col); r(4, 4, 2, 3, K); break;
    case 'thorn': r(4, 1, 2, 8, '#257179'); r(2, 3, 2, 1, '#257179'); r(6, 5, 2, 1, '#257179'); r(1, 2, 1, 1, col); r(8, 4, 1, 1, col); break;
    case 'oil': r(3, 1, 4, 2, K); r(2, 3, 6, 6, K); r(3, 4, 4, 4, col); r(4, 2, 2, 1, '#8f563b'); break;
    case 'spark': r(4, 0, 2, 10, col); r(0, 4, 10, 2, col); r(3, 3, 4, 4, lt); break;
    default: r(2, 2, 6, 6, K); r(3, 3, 4, 4, col);
  }
  ICON_CACHE[key] = c;
  return c;
}
const ICON_URL = {};
function itemIconURL(item) { const key = item.icon + '|' + (item.col || ''); if (!ICON_URL[key]) { const c = itemIcon(item); const big = mkCanvas(30, 30), b = big.getContext('2d'); b.imageSmoothingEnabled = false; b.drawImage(c, 0, 0, 30, 30); ICON_URL[key] = big.toDataURL(); } return ICON_URL[key]; }

// =====================================================================
//  data: items, equipment, monsters
// =====================================================================

// ---------------------------------------------------------------- consumables, scrolls, materials, quest items
const ITEMS = {
  red_potion: { name: 'Red Potion', type: 'use', icon: 'potion', col: '#e43b44', heal: 50, price: 25, desc: 'Restores 50 HP.' },
  orange_potion: { name: 'Orange Potion', type: 'use', icon: 'potion', col: '#ef7d57', heal: 150, price: 70, desc: 'Restores 150 HP.' },
  white_potion: { name: 'White Potion', type: 'use', icon: 'potion', col: '#f4f4f4', heal: 300, price: 150, desc: 'Restores 300 HP.' },
  blue_potion: { name: 'Blue Potion', type: 'use', icon: 'potion', col: '#41a6f6', mp: 60, price: 40, desc: 'Restores 60 MP.' },
  mana_draught: { name: 'Mana Draught', type: 'use', icon: 'potion', col: '#5f3c8a', mp: 150, price: 110, desc: 'Restores 150 MP.' },
  lantern_tonic: { name: 'Lantern Tonic', type: 'use', icon: 'potion', col: '#ffcd75', healPct: 0.5, mpPct: 0.5, price: 300, desc: 'Restores half your HP and MP.' },
  return_wick: { name: 'Return Wick', type: 'use', icon: 'oil', col: '#ffcd75', recall: true, price: 60, desc: 'Burn it to return to the last town you rested in.' },
  scroll_steady: { name: 'Steady Inscription', type: 'use', icon: 'scroll', col: '#38b764', scroll: { chance: 1, bonus: 1, hp: 15 }, price: 150, desc: 'Always works. Weapon or gloves: +1 attack. Other gear: +15 max HP. Uses one upgrade slot.' },
  scroll_bold: { name: 'Bold Inscription', type: 'use', icon: 'scroll', col: '#41a6f6', scroll: { chance: 0.6, bonus: 2, hp: 35, extra: 1 }, price: 500, desc: '60% chance. Weapon or gloves: +2 attack. Other gear: +35 max HP. Either way +1 main stat. Uses one upgrade slot even if it fails.' },
  scroll_reckless: { name: 'Reckless Inscription', type: 'use', icon: 'scroll', col: '#e43b44', scroll: { chance: 0.1, bonus: 7, hp: 125, extra: 3 }, price: 1500, desc: '10% chance. Weapon or gloves: +7 attack. Other gear: +125 max HP. Either way +3 main stat. Uses one upgrade slot even if it fails; never destroys the item.' },
  clean_slate: { name: 'Clean Slate', type: 'use', icon: 'scroll', col: '#f4f4f4', slate: true, price: 2000, desc: 'Restores one used upgrade slot.' },
  // materials (monster drops)
  slime_gel: { name: 'Slime Gel', type: 'etc', icon: 'gel', col: '#41a6f6', price: 4 },
  seed_husk: { name: 'Seed Husk', type: 'etc', icon: 'gel', col: '#ffcd75', price: 6 },
  crab_claw: { name: 'Crab Claw', type: 'etc', icon: 'claw', col: '#ef7d57', price: 9 },
  shroom_cap: { name: 'Shroom Cap', type: 'etc', icon: 'cap', col: '#e43b44', price: 10 },
  boar_tusk: { name: 'Boar Tusk', type: 'etc', icon: 'tusk', col: '#f4f4f4', price: 16 },
  beetle_shell: { name: 'Rust Shell', type: 'etc', icon: 'shell', col: '#b86a3a', price: 12 },
  golem_core: { name: 'Pebble Core', type: 'etc', icon: 'core', col: '#ffcd75', price: 22 },
  ember_shell: { name: 'Ember Shell', type: 'etc', icon: 'shell', col: '#e43b44', price: 24 },
  wisp_essence: { name: 'Wisp Essence', type: 'etc', icon: 'spark', col: '#73eff7', price: 11 },
  torn_page: { name: 'Torn Page', type: 'etc', icon: 'page', col: '#f4f4f4', price: 18 },
  moon_dust: { name: 'Moon Dust', type: 'etc', icon: 'spark', col: '#94b0c2', price: 26 },
  rat_tail: { name: 'Rat Tail', type: 'etc', icon: 'tail', col: '#ff77a8', price: 10 },
  bilge_claw: { name: 'Bilge Claw', type: 'etc', icon: 'claw', col: '#94b0c2', price: 14 },
  barnacle: { name: 'Barnacle Plate', type: 'etc', icon: 'shell', col: '#257179', price: 22 },
  brine_tail: { name: 'Brine Tail', type: 'etc', icon: 'tail', col: '#38b764', price: 17 },
  moth_wing: { name: 'Lantern Wing', type: 'etc', icon: 'wing', col: '#ffcd75', price: 28 },
  thorn_barb: { name: 'Thorn Barb', type: 'etc', icon: 'thorn', col: '#e43b44', price: 28 },
  pond_gel: { name: 'Pond Gel', type: 'etc', icon: 'gel', col: '#38b764', price: 19 },
  spore_sac: { name: 'Spore Sac', type: 'etc', icon: 'cap', col: '#5f3c8a', price: 21 },
  root_knot: { name: 'Root Knot', type: 'etc', icon: 'core', col: '#8f563b', price: 20 },
  hush_ash: { name: 'Hush Ash', type: 'etc', icon: 'spark', col: '#566c86', price: 30 },
  bark_plate: { name: 'Bark Plate', type: 'etc', icon: 'shell', col: '#5d3a26', price: 32 },
  // quest items (no sale value, never dropped outside their quest)
  q_lamp_oil: { name: 'Jar of Lamp Oil', type: 'etc', icon: 'oil', col: '#ffcd75', quest: true },
  q_letter: { name: 'Sealed Letter', type: 'etc', icon: 'page', col: '#ffcd75', quest: true },
  q_mossback_shard: { name: 'Hush Crystal Shard', type: 'etc', icon: 'spark', col: '#94b0c2', quest: true },
  q_guild_seal: { name: 'Guild Seal', type: 'etc', icon: 'core', col: '#ffcd75', quest: true },
  q_wick_bundle: { name: 'Bundle of Wicks', type: 'etc', icon: 'oil', col: '#f4f4f4', quest: true }
};

// ---------------------------------------------------------------- equipment
const EQUIP = {};
function eq(id, o) { EQUIP[id] = Object.assign({ type: 'equip', slots: o.slot === 'weapon' ? 7 : 5 }, o); }
eq('driftwood_stick', { name: 'Driftwood Stick', slot: 'weapon', cls: null, lvl: 0, att: 15, icon: 'stick', price: 10 });
eq('ash_cudgel', { name: 'Ash Cudgel', slot: 'weapon', cls: null, lvl: 5, att: 24, icon: 'stick', price: 160, desc: 'Any class can swing it.' });
const WEAPON_LINES = {
  vanguard: { icon: 'sword', col: '#c9ccd6', names: ['Iron Shortsword', 'Cliffsteel Blade', 'Emberforged Sword', 'Gatebreaker'] },
  arcanist: { icon: 'staff', col: '#73eff7', names: ['Willow Staff', 'Lakeglass Staff', 'Spire Staff', 'Rootheart Staff'] },
  ranger: { icon: 'bow', col: '#8f563b', names: ['Hunting Bow', 'Yew Longbow', 'Hollowheart Bow', 'Wardenstring'] },
  shade: { icon: 'knife', col: '#a0a7b8', names: ['Throwing Knives', 'Saltsteel Knives', 'Ghostglass Knives', 'Gatefang Knives'] }
};
for (const cls in WEAPON_LINES) {
  const L = WEAPON_LINES[cls];
  [[8, 30, 400], [15, 40, 1100], [20, 52, 2600], [20, 58, 0]].forEach(([lvl, att, price], i) => {
    eq(cls + '_w' + i, { name: L.names[i], slot: 'weapon', cls, lvl, att, icon: L.icon, col: i === 3 ? '#ffcd75' : L.col, price, rare: i === 3 });
  });
}
const ARMOUR_TIERS = [
  { lvl: 0, tag: 'Castaway', col: '#94b0c2' }, { lvl: 5, tag: 'Driftwood', col: '#c28569' },
  { lvl: 10, tag: 'Thornmere', col: '#38b764' }, { lvl: 15, tag: 'Wayfarer', col: '#41a6f6' },
  { lvl: 20, tag: 'Lamplighter', col: '#ffcd75' }
];
const ARMOUR_SLOTS = {
  hat: { names: 'Cap', def: [1, 4, 8, 12, 17], icon: 'hat' },
  top: { names: 'Coat', def: [2, 6, 11, 16, 22], icon: 'top' },
  bottom: { names: 'Trousers', def: [1, 5, 9, 13, 18], icon: 'bottom' },
  shoes: { names: 'Boots', def: [1, 3, 6, 9, 12], icon: 'shoes', speed: [0, 1, 2, 3, 4] },
  gloves: { names: 'Gloves', def: [0, 2, 5, 8, 11], icon: 'gloves', att: [0, 1, 2, 3, 4] }
};
ARMOUR_TIERS.forEach((t, ti) => {
  for (const slot in ARMOUR_SLOTS) {
    const S_ = ARMOUR_SLOTS[slot];
    eq(slot + '_' + ti, { name: t.tag + ' ' + S_.names, slot, cls: null, lvl: t.lvl, def: S_.def[ti], att: S_.att ? S_.att[ti] : 0, speed: S_.speed ? S_.speed[ti] : 0, icon: S_.icon, col: t.col, price: [5, 60, 260, 700, 1500][ti] * (slot === 'top' ? 1.5 : 1) });
  }
});
eq('mossback_top', { name: 'Mossback Shell Coat', slot: 'top', cls: null, lvl: 15, def: 21, hp: 60, icon: 'top', col: '#4a8a3c', price: 0, rare: true });
eq('mossback_cap', { name: 'Mossback Cap', slot: 'hat', cls: null, lvl: 15, def: 15, hp: 30, icon: 'hat', col: '#e43b44', price: 0, rare: true });
eq('kingcap_hat', { name: 'King Cap\'s Crown', slot: 'hat', cls: null, lvl: 10, def: 10, crit: 3, icon: 'hat', col: '#ffcd75', price: 0, rare: true });
eq('ironshell_gloves', { name: 'Ironshell Gauntlets', slot: 'gloves', cls: null, lvl: 12, def: 8, att: 4, icon: 'gloves', col: '#a0a7b8', price: 0, rare: true });
eq('inkwell_cap', { name: 'Inkwell Hood', slot: 'hat', cls: null, lvl: 14, def: 11, mp: 50, icon: 'hat', col: '#333c57', price: 0, rare: true });
eq('whiskers_boots', { name: 'Captain\'s Boots', slot: 'shoes', cls: null, lvl: 14, def: 9, speed: 6, icon: 'shoes', col: '#e43b44', price: 0, rare: true });
eq('bertha_ring', { name: 'Bertha\'s Bouncy Boots', slot: 'shoes', cls: null, lvl: 5, def: 4, speed: 5, jump: 6, icon: 'shoes', col: '#ff77a8', price: 0, rare: true });
eq('matron_gloves', { name: 'Thornweave Gloves', slot: 'gloves', cls: null, lvl: 18, def: 10, att: 6, icon: 'gloves', col: '#257179', price: 0, rare: true });
eq('warden_hat', { name: 'Warden\'s Visor', slot: 'hat', cls: null, lvl: 20, def: 20, hp: 80, icon: 'hat', col: '#c79a4a', price: 0, rare: true });
const SLOT_ORDER = ['weapon', 'hat', 'top', 'bottom', 'shoes', 'gloves', 'relic'];
const SLOT_NAMES = { weapon: 'Weapon', hat: 'Hat', top: 'Top', bottom: 'Bottom', shoes: 'Shoes', gloves: 'Gloves', relic: 'Relic' };
// tuning: dense maps, lean drops
const SPAWN_MULT = 3;          // three times as many monsters per map
const DROP_MULT = 1 / 3;       // coins, materials, potions and scrolls drop a third as often
const XP_MULT = 1 / 3;         // each kill is worth a third as much EXP
const EQUIP_DROP = 0.004;      // about 1 kill in 250 drops a piece of equipment
const RELIC_DROP = 1 / 10000;  // each monster's ultra-rare relic
const idef = id => ITEMS[id] || EQUIP[id];

// ---------------------------------------------------------------- monsters
// hp and damage come from level, so every area keeps the same feel: about three basic hits to kill
const weaponAtLevel = L => L < 5 ? 15 : L < 10 ? 24 : L < 15 ? 30 : L < 20 ? 40 : L < 25 ? 52 : L < 30 ? 64 : L < 35 ? 78 : L < 40 ? 92 : 106;
// Damage from stats: a base that grows with level, plus 3 x main stat and 1 x secondary.
// The level base means moving points out of your main stat costs less damage than it used to.
// power from level and Might (the second argument); the third is ignored, kept so old callers still work
const statPower = (L, might) => (8 * L + 3 * might) / 100;
function basicHitAt(L) { return 0.9 * weaponAtLevel(L) * statPower(L, 12 + 4 * (L - 1)); }
// 4.5 basic hits: a basic attack is the fallback, skills are the main way to fight (MapleStory-style)
// Basic hits to kill a monster, set so a job's typical main attack (the median, counting every line of a volley)
// kills in about 1.9 casts at rank 1 when the job starts and 1.6 casts at rank 10 when it ends: the 1.5-2 cast band.
// First job: median 262% -> 391%. Second job: 404% -> 573%. Past 58 the curve keeps the second job's slope;
// third- and fourth-job skills are to be built to fit it (rank 1 about HTK/1.9, rank 10 about HTK/1.6).
// smooth since the beta: no job jumps, so monster HP rises steadily (classless plan, 'The HP curve gets smoother')
const HTK_POINTS = [[1, 4.5], [40, 7.5], [60, 9], [84, 10.5], [100, 11.4]];
function HITS_TO_KILL(L) {
  const P_ = HTK_POINTS; if (L <= P_[0][0]) return P_[0][1];
  for (let i = 1; i < P_.length; i++) if (L <= P_[i][0]) { const [a, va] = P_[i - 1], [b, vb] = P_[i]; return va + (vb - va) * (L - a) / (b - a); }
  return P_[P_.length - 1][1];
}
const mobHP = L => Math.round(HITS_TO_KILL(L) * basicHitAt(L));
const mobDMG = L => Math.round(4 + 1.6 * L);
const mobXP = L => Math.round(3 + 1.6 * Math.pow(L, 1.35));
const MON = {};
function mon(id, o) {
  MON[id] = Object.assign({ id, ai: 'wander', speed: 26, hpMult: 1, dmgMult: 1, xpMult: 1, scale: 1, def: 0, drops: [], family: id, coins: [1, 2] }, o);
  makeMonster(id, o.base, o.pal, o.look);
  const t = monTex[id].frames[0];
  MON[id].w = Math.round(t.width * (o.scale || 1) * 0.85); MON[id].h = Math.round(t.height * (o.scale || 1) * 0.9);
}
// Driftwood Isle
mon('slime', { name: 'Puddle Slime', base: 'slime', lvl: 2, speed: 22, drops: [['slime_gel', 0.55]], glow: 0x41a6f6 });
mon('sprout', { name: 'Sproutling', base: 'sprout', lvl: 4, speed: 30, drops: [['seed_husk', 0.5]] });
mon('crab', { name: 'Driftcrab', base: 'crab', lvl: 6, ai: 'charge', speed: 26, def: 1, drops: [['crab_claw', 0.5]] });
mon('bertha', { name: 'Big Bertha', base: 'slime', pal: { C: '#ff77a8', G: '#b13e53' }, lvl: 7, scale: 2, hpMult: 10, xpMult: 6, speed: 16, rare: 'driftwood', coins: [8, 8], drops: [['red_potion', 1], ['bertha_ring', 0.25], ['scroll_steady', 0.5]], glow: 0xff77a8 });
// Thornmere meadows and Hollowbough
mon('cap', { name: 'Cap Shroom', base: 'cap', lvl: 9, ai: 'hop', speed: 30, drops: [['shroom_cap', 0.5]] });
mon('boar', { name: 'Bristleboar', base: 'boar', lvl: 13, ai: 'charge', speed: 30, def: 2, drops: [['boar_tusk', 0.45]] });
mon('mossboar', { name: 'Mossback Boar', base: 'boar', pal: { N: '#3f6b3a', n: '#5d8a4a' }, lvl: 15, ai: 'charge', speed: 32, def: 3, drops: [['boar_tusk', 0.5]], family: 'boar' });
mon('elder_sprout', { name: 'Elder Sproutling', base: 'sprout', pal: { y: '#c28569', n: '#5d3a26', g: '#257179', l: '#38b764' }, lvl: 14, speed: 34, scale: 1.2, drops: [['seed_husk', 0.6]], family: 'sprout' });
mon('kingcap', { name: 'King Cap', base: 'cap', pal: { R: '#ffcd75', w: '#f4f4f4' }, lvl: 14, ai: 'hop', scale: 2.2, hpMult: 12, xpMult: 6, rare: 'hollowbough', coins: [10, 10], drops: [['kingcap_hat', 0.3], ['scroll_bold', 0.3], ['orange_potion', 1]] });
// Cindercrag
mon('beetle', { name: 'Rustbeetle', base: 'beetle', lvl: 11, speed: 24, def: 3, drops: [['beetle_shell', 0.5]] });
mon('golem', { name: 'Pebble Golem', base: 'golem', lvl: 17, speed: 16, hpMult: 1.5, dmgMult: 1.2, def: 4, xpMult: 1.4, drops: [['golem_core', 0.45]] });
mon('ember_beetle', { name: 'Ember Beetle', base: 'beetle', pal: { o: '#e43b44', O: '#ffcd75' }, lvl: 18, speed: 30, def: 4, drops: [['ember_shell', 0.45]], family: 'beetle', glow: 0xef7d57 });
mon('ironshell', { name: 'Old Ironshell', base: 'beetle', pal: { o: '#a0a7b8', O: '#566c86' }, lvl: 15, scale: 2.4, hpMult: 12, xpMult: 6, def: 8, speed: 14, rare: 'cindercrag', coins: [10, 10], drops: [['ironshell_gloves', 0.3], ['scroll_bold', 0.3], ['orange_potion', 1]] });
// Lumen Spire
mon('wisp', { name: 'Wispling', base: 'wisp', lvl: 10, ai: 'float', speed: 22, drops: [['wisp_essence', 0.5]], glow: 0x73eff7 });
mon('page', { name: 'Ink Page', base: 'page', lvl: 15, ai: 'shoot', speed: 0, shot: { speed: 90, col: 0x333c57, every: 2.4, range: 150 }, drops: [['torn_page', 0.5]] });
mon('moonmoth', { name: 'Moonmoth', base: 'moth', pal: { y: '#94b0c2', Y: '#f4f4f4' }, lvl: 18, ai: 'float', speed: 30, drops: [['moon_dust', 0.45]], family: 'moth', glow: 0xb8d0ff });
mon('inkwell', { name: 'Inkwell Tome', base: 'page', pal: { w: '#333c57', E: '#e43b44' }, lvl: 16, ai: 'shoot', scale: 2, hpMult: 12, xpMult: 6, rare: 'lumen', coins: [10, 10], shot: { speed: 100, col: 0xe43b44, every: 1.6, range: 200, spread: 3 }, drops: [['inkwell_cap', 0.3], ['scroll_bold', 0.3], ['mana_draught', 1]] });
// Saltmarrow
mon('rat', { name: 'Dock Rat', base: 'rat', lvl: 10, speed: 40, drops: [['rat_tail', 0.5]] });
mon('bilgecrab', { name: 'Bilge Crab', base: 'crab', pal: { o: '#94b0c2', O: '#566c86' }, lvl: 12, ai: 'charge', speed: 28, def: 3, drops: [['bilge_claw', 0.5]], family: 'crab' });
mon('brinerat', { name: 'Brine Rat', base: 'rat', pal: { v: '#38b764', P: '#257179' }, lvl: 15, speed: 46, drops: [['brine_tail', 0.45]], family: 'rat' });
mon('brute', { name: 'Barnacle Brute', base: 'crab', pal: { o: '#257179', O: '#1d3f4a', w: '#ffcd75' }, lvl: 17, ai: 'charge', scale: 1.5, speed: 26, hpMult: 1.6, dmgMult: 1.3, xpMult: 1.5, def: 5, drops: [['barnacle', 0.45]] });
mon('whiskers', { name: 'Captain Whiskers', base: 'rat', pal: { v: '#5d3a26', P: '#e43b44' }, lvl: 16, scale: 2.6, hpMult: 12, xpMult: 6, speed: 34, rare: 'saltmarrow', coins: [10, 10], drops: [['whiskers_boots', 0.3], ['scroll_bold', 0.3], ['orange_potion', 1]] });
// Kettle Cross outskirts
mon('moth', { name: 'Lantern Moth', base: 'moth', lvl: 19, ai: 'float', speed: 30, drops: [['moth_wing', 0.45]], glow: 0xffcd75 });
mon('thornling', { name: 'Thornling', base: 'thorn', lvl: 20, ai: 'shoot', shot: { speed: 110, col: 0x38b764, every: 2.2, range: 170 }, def: 3, drops: [['thorn_barb', 0.45]] });
mon('matron', { name: 'Thorn Matron', base: 'thorn', pal: { g: '#b13e53', G: '#5d3a26' }, lvl: 20, ai: 'shoot', scale: 2.2, hpMult: 12, xpMult: 6, rare: 'outskirts', coins: [12, 12], shot: { speed: 120, col: 0xe43b44, every: 1.4, range: 220, spread: 3 }, drops: [['matron_gloves', 0.3], ['scroll_bold', 0.4], ['white_potion', 1]] });
// Hollow Pond
mon('pondslime', { name: 'Pond Slime', base: 'slime', pal: { C: '#38b764', G: '#257179' }, lvl: 15, speed: 24, drops: [['pond_gel', 0.5]], family: 'slime', glow: 0x38b764 });
mon('sporecap', { name: 'Spore Cap', base: 'cap', pal: { R: '#5f3c8a', w: '#ff77a8' }, lvl: 16, ai: 'hop', speed: 32, drops: [['spore_sac', 0.5]], family: 'cap', glow: 0xb26ef0 });
mon('rootimp', { name: 'Root Imp', base: 'sprout', pal: { y: '#8f563b', n: '#3b2a20', g: '#5d3a26', l: '#8f563b' }, lvl: 16, speed: 36, drops: [['root_knot', 0.45]], family: 'sprout' });
// Labyrinth of Roots
mon('crawler', { name: 'Root Crawler', base: 'beetle', pal: { o: '#5d3a26', O: '#38b764' }, lvl: 20, speed: 30, def: 5, drops: [['root_knot', 0.5]], family: 'beetle' });
mon('hushwisp', { name: 'Hush Wisp', base: 'wisp', pal: { c: '#94b0c2', w: '#f4f4f4' }, lvl: 21, ai: 'float', speed: 30, drops: [['hush_ash', 0.45]], family: 'wisp', glow: 0x94b0c2 });
mon('rootknight', { name: 'Root Knight', base: 'golem', pal: { a: '#5d3a26', A: '#3b2a20', y: '#ffcd75' }, lvl: 21, speed: 18, hpMult: 1.6, dmgMult: 1.3, xpMult: 1.5, def: 7, drops: [['bark_plate', 0.45]], family: 'golem' });
// bosses
mon('mossback', { name: 'Old Mossback', base: 'slime', lvl: 16, boss: 'mossback', hpMult: 46, dmgMult: 1.4, xpMult: 40, def: 6, coins: [30, 30], drops: [['mossback_top', 0.6], ['mossback_cap', 0.6], ['scroll_bold', 1], ['orange_potion', 1], ['orange_potion', 1]] });
mon('gatewarden', { name: 'The Gatewarden', base: 'golem', lvl: 21, boss: 'gatewarden', hpMult: 56, dmgMult: 1.5, xpMult: 60, def: 9, coins: [40, 40], drops: [['warden_hat', 0.7], ['scroll_reckless', 0.5], ['clean_slate', 0.5], ['white_potion', 1]] });
MON.mossback.w = 90; MON.mossback.h = 48; MON.gatewarden.w = 34; MON.gatewarden.h = 58;

// ultra-rare relics: a tiny version of the monster that rides on your head. Equipment and cosmetic in one.
for (const id in MON) {
  const d = MON[id]; if (d.boss || d.rare) continue;
  eq('relic_' + id, { name: 'Little ' + d.name, slot: 'relic', cls: null, lvl: Math.max(1, d.lvl - 2), att: 1 + Math.floor(d.lvl / 6), def: 2 + Math.floor(d.lvl / 3), hp: d.lvl * 5, mainStat: 2 + Math.floor(d.lvl / 4), icon: 'mon:' + id, slots: 3, relic: true, rare: true, price: 0,
    desc: 'Ultra rare. A tiny ' + d.name + ' rides on your head.' });
}

// =====================================================================
//  classes and skills
// =====================================================================
const CLASSES = {
  castaway: { name: 'Castaway', main: 'str', sec: 'dex', hp: [10, 13], mp: [3, 5], basic: 'melee', reach: 30, town: null },
  vanguard: { name: 'Vanguard', main: 'str', sec: 'dex', hp: [15, 19], mp: [3, 5], basic: 'melee', reach: 32, town: 'c1', blurb: 'Sword and shield. Close range, high health, knocks enemies back.' },
  arcanist: { name: 'Arcanist', main: 'int', sec: 'luk', hp: [7, 10], mp: [11, 15], basic: 'bolt', reach: 55, town: 'l1', blurb: 'Lantern-light magic. Medium range, homing bolts, blinks short distances.' },
  ranger: { name: 'Ranger', main: 'dex', sec: 'str', hp: [11, 14], mp: [5, 8], basic: 'arrow', reach: 105, town: 'h1', blurb: 'Bow and arrow. Longest range, leaps away from danger.' },
  shade: { name: 'Shade', main: 'luk', sec: 'dex', hp: [11, 14], mp: [5, 8], basic: 'knife', reach: 80, town: 's1', blurb: 'Thrown knives. Fast, critical hits, double jump.' }
};
const STAT_NAMES = { mig: 'Might', vig: 'Vigour', foc: 'Focus', fin: 'Finesse' };
const STAT_KEYS = ['mig', 'vig', 'foc', 'fin'];
// every stat helps every weapon
const STAT_FX = { vigHP: 6, vigDef: 0.2, vigRegen: 0.02, focMP: 4, focRegen: 0.02, focCast: 0.1, focCastMax: 40, finCrit: 0.15, finCritDmg: 0.3, finAcc: 0.25, finPerSpeed: 25 };
function statEffect(k, n) {
  if (k === 'mig') return 'Damage with every weapon (power ' + ((8 * S.lvl + 3 * n) / 100).toFixed(2) + ')';
  if (k === 'vig') return '+' + Math.floor(n * STAT_FX.vigHP) + ' max HP, +' + (n * STAT_FX.vigDef).toFixed(1) + ' defence, +' + (n * STAT_FX.vigRegen).toFixed(2) + ' HP per second';
  if (k === 'foc') return '+' + Math.floor(n * STAT_FX.focMP) + ' max MP, +' + (n * STAT_FX.focRegen).toFixed(2) + ' MP per second, heavy skills ' + Math.min(STAT_FX.focCastMax, n * STAT_FX.focCast).toFixed(1) + '% faster';
  return '+' + (n * STAT_FX.finCrit).toFixed(1) + '% critical chance, +' + (n * STAT_FX.finCritDmg).toFixed(0) + '% critical damage, +' + (n * STAT_FX.finAcc).toFixed(0) + ' accuracy, +' + Math.floor(n / STAT_FX.finPerSpeed) + ' speed';
}

// lv is the skill's level (1..max). Numbers are written to be readable on a tooltip.
const SKILLS = {
  power_swing: { cls: 'castaway', name: 'Power Swing', kind: 'attack', max: 10, unlock: 3, mp: lv => 6 + Math.floor(lv / 3),
    mult: lv => 2 + 0.065 * lv, targets: () => 3, reach: 44, desc: lv => `A wide swing that hits up to 3 enemies for ${pc(2 + 0.065 * lv)} damage.` },
  // Vanguard
  cleave: { cls: 'vanguard', name: 'Cleave', kind: 'attack', max: 10, unlock: 8, mp: lv => 4 + Math.floor(lv / 3), cd: 0.1,
    mult: lv => 2.25 + 0.13 * lv, targets: () => 3, reach: 42, desc: lv => `Hit up to 3 enemies in front for ${pc(2.25 + 0.13 * lv)} damage.` },
  charge: { cls: 'vanguard', name: 'Bulwark Charge', kind: 'move', max: 10, unlock: 8, mp: () => 8, cd: lv => 3 - lv * 0.1,
    mult: lv => 1.9 + 0.104 * lv, targets: () => 4, dist: lv => 60 + lv * 3, desc: lv => `Dash ${60 + lv * 3}px forward, hitting up to 4 enemies for ${pc(1.9 + 0.104 * lv)} and knocking them back.` },
  iron_skin: { cls: 'vanguard', name: 'Iron Skin', kind: 'buff', max: 10, unlock: 8, mp: () => 10, cd: 1,
    dur: lv => 60 + 6 * lv, desc: lv => `Defence +${5 + 2 * lv} for ${60 + 6 * lv} seconds.` },
  toughness: { cls: 'vanguard', name: 'Toughness', kind: 'passive', max: 10, unlock: 8, desc: lv => `Maximum HP +${4 * lv}%.` },
  ground_slam: { cls: 'vanguard', name: 'Ground Slam', kind: 'attack', max: 10, unlock: 20, mp: lv => 14 + lv, cd: 1.8,
    mult: lv => 2.9 + 0.195 * lv, targets: () => 6, reach: 64, around: true, desc: lv => `Slam the ground, hitting up to 6 enemies on both sides for ${pc(2.9 + 0.195 * lv)}.` },
  // Arcanist
  ember_bolt: { cls: 'arcanist', name: 'Ember Bolt', kind: 'attack', max: 10, unlock: 8, mp: lv => 5 + Math.floor(lv / 3), cd: 0.1,
    mult: lv => 2.55 + 0.195 * lv, desc: lv => `A homing bolt of lantern fire for ${pc(2.55 + 0.195 * lv)} damage.` },
  blink: { cls: 'arcanist', name: 'Blink', kind: 'move', max: 10, unlock: 8, mp: lv => 8 - Math.floor(lv / 3), cd: lv => 1.2 - lv * 0.05,
    dist: lv => 60 + 4 * lv, desc: lv => `Teleport ${60 + 4 * lv}px in the direction you face. Works in the air.` },
  mana_ward: { cls: 'arcanist', name: 'Mana Ward', kind: 'buff', max: 10, unlock: 8, mp: () => 12, cd: 1,
    dur: lv => 120, desc: lv => `For 120 seconds, ${30 + 3 * lv}% of damage taken comes off MP instead of HP.` },
  deep_well: { cls: 'arcanist', name: 'Deep Well', kind: 'passive', max: 10, unlock: 8, desc: lv => `Maximum MP +${3 * lv}%, MP recovery +${(0.15 * lv).toFixed(2)} per second.` },
  chain_spark: { cls: 'arcanist', name: 'Chain Spark', kind: 'attack', max: 10, unlock: 20, mp: lv => 12 + lv, cd: 0.6,
    mult: lv => 2.1 + 0.156 * lv, targets: lv => 3 + Math.floor(lv / 4), desc: lv => `A spark that jumps between up to ${3 + Math.floor(lv / 4)} enemies for ${pc(2.1 + 0.156 * lv)} each.` },
  // Ranger
  twin_shot: { cls: 'ranger', name: 'Twin Shot', kind: 'attack', max: 10, unlock: 8, mp: lv => 4 + Math.floor(lv / 3), cd: 0.1,
    mult: lv => 1.6 + 0.104 * lv, desc: lv => `Fire two arrows, each for ${pc(1.6 + 0.104 * lv)} damage.` },
  vault: { cls: 'ranger', name: 'Vault', kind: 'move', max: 10, unlock: 8, mp: () => 5, cd: lv => 1.6 - lv * 0.05,
    dist: lv => 55 + 3 * lv, desc: lv => `Backflip ${55 + 3 * lv}px away while still facing forward.` },
  steady_aim: { cls: 'ranger', name: 'Steady Aim', kind: 'buff', max: 10, unlock: 8, mp: () => 10, cd: 1,
    dur: lv => 90, desc: lv => `Critical chance +${10 + 2 * lv}% for 90 seconds.` },
  bow_mastery: { cls: 'ranger', name: 'Bow Mastery', kind: 'passive', max: 10, unlock: 8, desc: lv => `Damage +${3 * lv}%, and fewer misses against stronger monsters.` },
  arrow_rain: { cls: 'ranger', name: 'Arrow Rain', kind: 'attack', max: 10, unlock: 20, mp: lv => 14 + lv, cd: 1.8,
    mult: lv => 2.4 + 0.156 * lv, targets: () => 6, reach: 45, desc: lv => `Arrows fall on a patch in front of you, hitting up to 6 enemies for ${pc(2.4 + 0.156 * lv)}.` },
  // Shade
  fan_of_knives: { cls: 'shade', name: 'Fan of Knives', kind: 'attack', max: 10, unlock: 8, mp: lv => 5 + Math.floor(lv / 3), cd: 0.1,
    mult: lv => 1.45 + 0.091 * lv, desc: lv => `Throw three knives in parallel lines, each for ${pc(1.45 + 0.091 * lv)}.` },
  shadow_hop: { cls: 'shade', name: 'Shadow Hop', kind: 'passive', max: 10, unlock: 8, desc: lv => `Press jump in mid-air to jump again, carrying you ${30 + 4 * lv}px further.` },
  smoke_step: { cls: 'shade', name: 'Smoke Step', kind: 'buff', max: 10, unlock: 8, mp: () => 10, cd: 1,
    dur: lv => 90, desc: lv => `${10 + 2 * lv}% chance to dodge attacks for 90 seconds.` },
  keen_edge: { cls: 'shade', name: 'Keen Edge', kind: 'passive', max: 10, unlock: 8, desc: lv => `Critical chance +${lv}%, critical damage +${10 * lv}%.` },
  mark: { cls: 'shade', name: 'Mark for Death', kind: 'attack', max: 10, unlock: 20, mp: () => 8, cd: 2,
    mult: lv => 1.0, desc: lv => `Mark the nearest enemy: it takes ${20 + 3 * lv}% more damage for 20 seconds.` }
};
function pc(x) { return Math.round(x * 100) + '%'; }
const skillsOf = cls => BOOKS.slice();
const skillsOfOld = cls => Object.keys(SKILLS).filter(k => SKILLS[k].cls === 'castaway').concat(cls === 'castaway' ? [] : Object.keys(SKILLS).filter(k => SKILLS[k].cls === cls || (S && S.spec && SKILLS[k].cls === S.spec)));

// =====================================================================
//  world: themes, floor 1 maps, links, layout generator
// =====================================================================
const THEMES = {
  beach: { sky: [[0, '#17142e'], [0.22, '#2f2658'], [0.45, '#6a4384'], [0.62, '#c46a82'], [0.76, '#f19a6e'], [0.88, '#f8c27a'], [1, '#fde3a8']], stars: true,
    sun: { x: 0.74, y: 0.66, halo: 0xff9a5a, core: 0xfff0c8 }, tower: true,
    far: { body: '#6d4f86', cap: '#7d5d95', rim: '#ffb48a', haze: 'rgba(240,150,130,0.65)' }, mid: { body: '#3c2b56', cap: '#4a3566', rim: '#ff9c7a', haze: 'rgba(200,110,130,0.35)' },
    cloud: ['98,70,140', '250,160,120'], ambient: 0x8a76a6, fg: '#140d22', rays: 0xffc890, mist: 0xf2d6e6,
    soil: { top: '#a7f070', grass: '#38b764', edge: '#257179', dirt: '#8f563b', deep: '#7a482f', speck: '#5d3a26', stone: '#566c86' }, decor: 'palm' },
  meadow: { sky: [[0, '#3a5fa8'], [0.35, '#6c9ad8'], [0.65, '#f0c890'], [0.85, '#ffd99a'], [1, '#fff0c8']], stars: false,
    sun: { x: 0.2, y: 0.5, halo: 0xffc070, core: 0xfff4d0 }, tower: true,
    far: { body: '#8a8ab8', cap: '#9c9cc8', rim: '#fff0c0', haze: 'rgba(255,220,170,0.6)' }, mid: { body: '#5a6a8a', cap: '#6a7c9a', rim: '#ffe0a0', haze: 'rgba(255,200,150,0.3)' },
    cloud: ['150,150,200', '255,220,170'], ambient: 0xc8b8b0, fg: '#1c1a2a', rays: 0xffe0a0, mist: 0xfff0d8,
    soil: { top: '#a7f070', grass: '#38b764', edge: '#257179', dirt: '#8f563b', deep: '#7a482f', speck: '#5d3a26', stone: '#566c86' }, decor: 'meadow' },
  forest: { sky: [[0, '#1d3a3a'], [0.4, '#3d6b52'], [0.7, '#b8c070'], [1, '#f0e0a0']], stars: false,
    sun: { x: 0.8, y: 0.35, halo: 0xd8e870, core: 0xfff4c0 }, tower: false,
    far: { body: '#3f6b52', cap: '#4f7d5f', rim: '#e8f0a0', haze: 'rgba(200,220,140,0.55)', trees: true }, mid: { body: '#22402f', cap: '#2c5038', rim: '#d0e080', haze: 'rgba(140,180,100,0.25)', trees: true },
    cloud: ['60,100,80', '220,230,150'], ambient: 0x9fb08a, fg: '#0c1a12', rays: 0xf0f0a0, mist: 0xe0f0c8,
    soil: { top: '#a7f070', grass: '#38b764', edge: '#1d4f4a', dirt: '#6b4a32', deep: '#4a3426', speck: '#3b2a20', stone: '#4a5a4a' }, decor: 'trees' },
  cliffs: { sky: [[0, '#2a1830'], [0.3, '#6a2a40'], [0.6, '#d0603a'], [0.8, '#f09a50'], [1, '#ffd08a']], stars: false,
    sun: { x: 0.6, y: 0.78, halo: 0xff7040, core: 0xffe0a0 }, tower: true,
    far: { body: '#7a3a3a', cap: '#8a4a40', rim: '#ffb070', haze: 'rgba(240,120,80,0.6)' }, mid: { body: '#4a2228', cap: '#5a2a2e', rim: '#ff8a50', haze: 'rgba(200,80,60,0.3)' },
    cloud: ['120,50,70', '255,150,90'], ambient: 0xc09080, fg: '#1a0c10', rays: 0xffa070, mist: 0xffd8c0,
    soil: { top: '#d08a5a', grass: '#b86a3a', edge: '#8a3a2a', dirt: '#9a4a32', deep: '#7a3626', speck: '#5a2a1e', stone: '#6b5a5a' }, decor: 'rocks' },
  lake: { sky: [[0, '#0e1430'], [0.35, '#1e2e6a'], [0.65, '#4a5aa8'], [0.85, '#8a9ad8'], [1, '#c8d0f0']], stars: true,
    sun: { x: 0.3, y: 0.25, halo: 0x9ab0ff, core: 0xf0f4ff, moon: true }, tower: true,
    far: { body: '#3a4a8a', cap: '#4a5a9a', rim: '#c0d0ff', haze: 'rgba(120,140,220,0.5)' }, mid: { body: '#222c5a', cap: '#2c386a', rim: '#a0b8ff', haze: 'rgba(80,100,180,0.3)' },
    cloud: ['50,60,120', '150,170,240'], ambient: 0x8c96c8, fg: '#0a0e22', rays: 0xb0c8ff, mist: 0xd0e0ff,
    soil: { top: '#94b0c2', grass: '#566c86', edge: '#333c57', dirt: '#4a5478', deep: '#3a4262', speck: '#29366f', stone: '#73eff7' }, decor: 'crystals' },
  harbour: { sky: [[0, '#070a18'], [0.4, '#141c3a'], [0.75, '#2a3a6a'], [1, '#4a5a8a']], stars: true,
    sun: { x: 0.78, y: 0.22, halo: 0xc0d0ff, core: 0xf8f8ff, moon: true }, tower: true,
    far: { body: '#1e2848', cap: '#263258', rim: '#8aa0e0', haze: 'rgba(60,80,140,0.5)' }, mid: { body: '#121a30', cap: '#18223c', rim: '#7088c8', haze: 'rgba(40,60,110,0.3)' },
    cloud: ['30,40,80', '90,110,170'], ambient: 0x6f7aa8, fg: '#05070f', rays: 0x9ab0ff, mist: 0xb8c8e8,
    soil: { top: '#94b0c2', grass: '#566c86', edge: '#333c57', dirt: '#4a4f5e', deep: '#3a3e4c', speck: '#2a2f42', stone: '#6b7182' }, decor: 'docks', wood: true },
  outskirts: { sky: [[0, '#2a1a3a'], [0.35, '#6a3050'], [0.62, '#e07050'], [0.8, '#f0b060'], [1, '#ffe0a0']], stars: true,
    sun: { x: 0.85, y: 0.72, halo: 0xff8040, core: 0xfff0c0 }, tower: true,
    far: { body: '#6a3a5a', cap: '#7a4a62', rim: '#ffb070', haze: 'rgba(240,130,90,0.6)' }, mid: { body: '#3a2234', cap: '#48283e', rim: '#ff9060', haze: 'rgba(200,90,80,0.3)' },
    cloud: ['110,50,90', '255,160,100'], ambient: 0xa88a90, fg: '#140a12', rays: 0xffb080, mist: 0xffe0c8,
    soil: { top: '#d8c070', grass: '#a08a3a', edge: '#6a5a2a', dirt: '#7a5a3a', deep: '#5a422c', speck: '#3a2a1e', stone: '#566c86' }, decor: 'thorns' },
  pond: { cave: true, sky: [[0, '#06141a'], [0.5, '#0c2a30'], [1, '#143a40']], ambient: 0x4f7280, fg: '#020a0c', rays: 0, mist: 0x90e0d0,
    far: { body: '#123038', rim: '#3a8a80' }, mid: { body: '#0a2026', rim: '#2a6a60' },
    soil: { top: '#5a9a6a', grass: '#38b764', edge: '#1d4f4a', dirt: '#3a5a5a', deep: '#2a4448', speck: '#1d3438', stone: '#566c86' }, decor: 'glowshrooms' },
  roots: { cave: true, sky: [[0, '#0c0806'], [0.5, '#1e140e'], [1, '#2a1c12']], ambient: 0x56464a, fg: '#050302', rays: 0, mist: 0xb0a090, hush: true,
    far: { body: '#2a1c14', rim: '#8a5a30' }, mid: { body: '#1a120c', rim: '#6a4422' },
    soil: { top: '#8f563b', grass: '#6b4a32', edge: '#3b2a20', dirt: '#5d3a26', deep: '#4a2e1e', speck: '#2a1c14', stone: '#6b5a4a' }, decor: 'roots' }
};

// ---------------------------------------------------------------- floor 1 map list
// mobs: [type, count]; links are listed separately below; town: where you respawn
const MAPS = {
  d1: { name: 'Shipwreck Shore', area: 'Driftwood Isle', theme: 'beach', w: 1000, h: 480, tiers: 1, mobs: [['slime', 6]], npcs: [['marlo', 150]], town: 'd3', props: [['wreck', 520]] },
  d2: { name: 'Tide Pools', area: 'Driftwood Isle', theme: 'beach', w: 1200, h: 560, tiers: 2, mobs: [['slime', 6], ['sprout', 3]], town: 'd3' },
  d3: { name: 'Low Wick', area: 'Driftwood Isle', theme: 'beach', w: 900, h: 480, kind: 'town', tiers: 1, npcs: [['brannoch', 300], ['pell', 470], ['netter', 640]], travel: 420, town: 'd3' },
  d4: { name: 'Palm Rise', area: 'Driftwood Isle', theme: 'beach', w: 1300, h: 640, tiers: 3, mobs: [['sprout', 6], ['crab', 3]], town: 'd3' },
  d5: { name: 'Crab Flats', area: 'Driftwood Isle', theme: 'beach', w: 1400, h: 560, tiers: 2, mobs: [['crab', 7], ['sprout', 2]], town: 'd3', rare: 'bertha' },
  d6: { name: 'Lantern Bluff', area: 'Driftwood Isle', theme: 'beach', w: 1600, h: 720, fixed: 'bluff', town: 'd3', rare: 'bertha' },
  d7: { name: 'The Rope Bridge', area: 'Driftwood Isle', theme: 'beach', w: 1200, h: 420, tiers: 0, bridge: true, town: 'd3' },
  k1: { name: 'Kettle Cross', area: 'Thornmere', theme: 'meadow', w: 1400, h: 480, kind: 'town', tiers: 1, npcs: [['odile', 330], ['tamsin', 560], ['garran', 760], ['vex', 960], ['holt', 1160]], travel: 650, town: 'k1' },
  h1: { name: 'Hollowbough', area: 'Hollowbough', theme: 'forest', w: 1000, h: 520, kind: 'town', tiers: 1, npcs: [['rue', 300], ['fennick', 520], ['hollow_shop', 720]], travel: 420, town: 'h1' },
  h2: { name: 'Mushroom Hollow', area: 'Hollowbough', theme: 'forest', w: 1300, h: 640, tiers: 3, mobs: [['cap', 9], ['sprout', 2]], town: 'h1' },
  h3: { name: 'Boar Run', area: 'Hollowbough', theme: 'forest', w: 1600, h: 560, tiers: 2, mobs: [['boar', 8]], town: 'h1' },
  h4: { name: 'Mossy Deep', area: 'Hollowbough', theme: 'forest', w: 1500, h: 640, tiers: 3, mobs: [['mossboar', 5], ['elder_sprout', 4]], town: 'h1' },
  h5: { name: 'Old Oak Crown', area: 'Hollowbough', theme: 'forest', w: 760, h: 1500, style: 'vertical', tiers: 9, mobs: [['elder_sprout', 6], ['cap', 4]], town: 'h1', rare: 'kingcap' },
  hg: { name: 'Hidden Grove', area: 'Hollowbough', theme: 'forest', w: 800, h: 480, tiers: 1, mobs: [], town: 'h1', hidden: true, chest: 520, npcs: [['grove_spirit', 300]] },
  c1: { name: 'Cindercrag', area: 'Cindercrag', theme: 'cliffs', w: 1000, h: 520, kind: 'town', tiers: 1, npcs: [['ysolde', 300], ['brakka', 520], ['crag_shop', 720]], travel: 420, town: 'c1' },
  c2: { name: 'Beetle Scree', area: 'Cindercrag', theme: 'cliffs', w: 1400, h: 560, tiers: 2, mobs: [['beetle', 9]], town: 'c1' },
  c3: { name: 'Quarry Steps', area: 'Cindercrag', theme: 'cliffs', w: 1300, h: 720, tiers: 4, mobs: [['beetle', 5], ['golem', 3]], town: 'c1' },
  c4: { name: 'Golem Shelf', area: 'Cindercrag', theme: 'cliffs', w: 1500, h: 560, tiers: 2, mobs: [['golem', 8]], town: 'c1' },
  c5: { name: 'Ember Ledge', area: 'Cindercrag', theme: 'cliffs', w: 760, h: 1500, style: 'vertical', tiers: 9, mobs: [['ember_beetle', 8]], town: 'c1', rare: 'ironshell' },
  l1: { name: 'Lumen Spire', area: 'Lumen Spire', theme: 'lake', w: 1000, h: 520, kind: 'town', tiers: 1, npcs: [['sorrel', 300], ['quill', 520], ['spire_shop', 720]], travel: 420, town: 'l1' },
  l2: { name: 'Lakeshore Lights', area: 'Lumen Spire', theme: 'lake', w: 1400, h: 560, tiers: 2, mobs: [['wisp', 9]], town: 'l1' },
  l3: { name: 'Floating Shelves', area: 'Lumen Spire', theme: 'lake', w: 760, h: 1500, style: 'vertical', tiers: 9, wood: true, mobs: [['wisp', 4], ['page', 4]], town: 'l1' },
  l4: { name: 'Drowned Stacks', area: 'Lumen Spire', theme: 'lake', w: 1500, h: 640, tiers: 3, mobs: [['page', 7]], town: 'l1' },
  l5: { name: 'Moonmere', area: 'Lumen Spire', theme: 'lake', w: 1500, h: 560, tiers: 2, mobs: [['moonmoth', 8]], town: 'l1', rare: 'inkwell' },
  s1: { name: 'Saltmarrow', area: 'Saltmarrow', theme: 'harbour', w: 1000, h: 520, kind: 'town', tiers: 1, npcs: [['nell', 300], ['bry', 520], ['salt_shop', 720]], travel: 420, town: 's1' },
  s2: { name: 'The Docks', area: 'Saltmarrow', theme: 'harbour', w: 1400, h: 560, tiers: 2, wood: true, mobs: [['rat', 9]], town: 's1' },
  s3: { name: 'Under-Pier', area: 'Saltmarrow', theme: 'harbour', w: 1400, h: 640, tiers: 3, wood: true, mobs: [['rat', 4], ['bilgecrab', 5]], town: 's1' },
  s4: { name: 'Sewer Run', area: 'Saltmarrow', theme: 'harbour', w: 1600, h: 560, tiers: 2, mobs: [['brinerat', 8]], town: 's1' },
  s5: { name: 'Wreck Reef', area: 'Saltmarrow', theme: 'harbour', w: 1500, h: 640, tiers: 3, wood: true, mobs: [['brute', 6], ['brinerat', 2]], town: 's1', rare: 'whiskers' },
  // roads from Kettle Cross to the four class towns, walked on the way to a first job
  rh: { name: 'Hollowbough Road', area: 'Thornmere Roads', theme: 'forest', w: 1500, h: 560, tiers: 2, mobs: [['sprout', 4], ['cap', 4]], town: 'k1' },
  rc: { name: 'Cindercrag Road', area: 'Thornmere Roads', theme: 'cliffs', w: 1500, h: 640, tiers: 3, mobs: [['crab', 4], ['beetle', 3]], town: 'k1' },
  rl: { name: 'Lumen Road', area: 'Thornmere Roads', theme: 'lake', w: 1500, h: 560, tiers: 2, mobs: [['sprout', 4], ['wisp', 4]], town: 'k1' },
  rs: { name: 'Salt Road', area: 'Thornmere Roads', theme: 'harbour', w: 1500, h: 560, tiers: 2, wood: true, mobs: [['crab', 4], ['rat', 4]], town: 'k1' },
  o1: { name: 'Thornfield', area: 'Kettle Cross Outskirts', theme: 'outskirts', w: 1600, h: 560, tiers: 2, mobs: [['thornling', 6], ['moth', 3]], town: 'k1' },
  o2: { name: 'Lantern Road', area: 'Kettle Cross Outskirts', theme: 'outskirts', w: 1500, h: 640, tiers: 3, mobs: [['moth', 6], ['thornling', 3]], town: 'k1', rare: 'matron' },
  p1: { name: 'Pond Shallows', area: 'Hollow Pond', theme: 'pond', w: 1300, h: 560, tiers: 2, mobs: [['pondslime', 7], ['sporecap', 2]], town: 'h1' },
  p2: { name: 'Sunken Roots', area: 'Hollow Pond', theme: 'pond', w: 1300, h: 640, tiers: 3, mobs: [['rootimp', 6], ['pondslime', 3]], town: 'h1' },
  p3: { name: 'Spore Grotto', area: 'Hollow Pond', theme: 'pond', w: 1400, h: 560, tiers: 2, mobs: [['sporecap', 8]], town: 'h1' },
  p4: { name: 'Mossback\'s Hollow', area: 'Hollow Pond', theme: 'pond', w: 900, h: 480, kind: 'boss', boss: 'mossback', fixed: 'arena', town: 'h1' },
  r1: { name: 'Root Gate', area: 'Labyrinth of Roots', theme: 'roots', w: 1200, h: 560, tiers: 2, mobs: [['crawler', 6]], town: 'k1' },
  r2: { name: 'Rootway', area: 'Labyrinth of Roots', theme: 'roots', w: 1400, h: 720, tiers: 4, mobs: [['crawler', 4], ['hushwisp', 4]], town: 'k1' },
  r3: { name: 'Lamp-heart Chamber', area: 'Labyrinth of Roots', theme: 'roots', w: 1100, h: 640, tiers: 3, mobs: [['hushwisp', 4]], town: 'k1', puzzle: true },
  r4: { name: 'The Tangle', area: 'Labyrinth of Roots', theme: 'roots', w: 1500, h: 640, tiers: 3, mobs: [['rootknight', 4], ['crawler', 4]], town: 'k1' },
  r5: { name: 'Deep Roots', area: 'Labyrinth of Roots', theme: 'roots', w: 760, h: 1500, style: 'vertical', tiers: 9, mobs: [['hushwisp', 5], ['rootknight', 3]], town: 'k1' },
  r6: { name: 'Warden\'s Antechamber', area: 'Labyrinth of Roots', theme: 'roots', w: 800, h: 480, kind: 'town', tiers: 1, npcs: [['root_keeper', 300]], travel: 520, town: 'r6' },
  r7: { name: 'The Gatewarden\'s Hall', area: 'Labyrinth of Roots', theme: 'roots', w: 1000, h: 480, kind: 'boss', boss: 'gatewarden', fixed: 'arena', town: 'r6' },
  stair: { name: 'The Stair', area: 'The Tower', theme: 'meadow', w: 800, h: 480, kind: 'town', tiers: 1, npcs: [['stair_odile', 360]], town: 'stair', ending: true }
};
// [mapA, sideA, mapB, sideB, label for doors]. Sides: l, r (map edges), tl/tr (ends of the top platform), d@x (a door at x on the floor)
const LINKS = [
  ['d1', 'r', 'd2', 'l'], ['d2', 'r', 'd3', 'l'], ['d3', 'r', 'd4', 'l'], ['d4', 'r', 'd5', 'l'], ['d5', 'r', 'd6', 'l'], ['d6', 'r', 'd7', 'l'],
  ['d7', 'r', 'k1', 'l'],
  ['k1', 'd@200', 'rh', 'l', 'Hollowbough Road'], ['rh', 'r', 'h1', 'd@120'], ['k1', 'd@450', 'rc', 'l', 'Cindercrag Road'], ['rc', 'r', 'c1', 'd@120'],
  ['k1', 'd@860', 'rl', 'l', 'Lumen Road'], ['rl', 'r', 'l1', 'd@120'], ['k1', 'd@1060', 'rs', 'l', 'Salt Road'], ['rs', 'r', 's1', 'd@120'],
  ['k1', 'r', 'o1', 'l'], ['o1', 'r', 'o2', 'l'], ['o2', 'r', 'r1', 'l'],
  ['h1', 'l', 'h2', 'r'], ['h1', 'r', 'h3', 'l'], ['h3', 'r', 'h4', 'l'], ['h4', 'tl', 'h5', 'l'], ['h4', 'r', 'p1', 'l'], ['h5', 'tr', 'hg', 'l'],
  ['c1', 'r', 'c2', 'l'], ['c2', 'r', 'c3', 'l'], ['c3', 'r', 'c4', 'l'], ['c4', 'r', 'c5', 'l'],
  ['l1', 'r', 'l2', 'l'], ['l2', 'r', 'l3', 'l'], ['l3', 'tr', 'l4', 'l'], ['l4', 'r', 'l5', 'l'],
  ['s1', 'r', 's2', 'l'], ['s2', 'r', 's3', 'l'], ['s3', 'r', 's4', 'l'], ['s4', 'r', 's5', 'l'],
  ['p1', 'r', 'p2', 'l'], ['p2', 'r', 'p3', 'l'], ['p3', 'r', 'p4', 'l'],
  ['r1', 'r', 'r2', 'l'], ['r2', 'r', 'r3', 'l'], ['r3', 'r', 'r4', 'l'], ['r4', 'r', 'r5', 'l'], ['r5', 'tr', 'r6', 'l'], ['r6', 'r', 'r7', 'l'], ['r7', 'r', 'stair', 'l']
];
// portals that need something before they open: returns a message when closed
const GATES = {
  'd7>k1': null,
  'k1>d7': () => S.flags.bridgeBurnt && !S.flags.bridgeMended ? 'The rope bridge to Driftwood Isle burnt down behind you. Odile might know someone who can mend it.' : null,
  'o2>r1': () => questActiveOrDone('m10') ? null : 'Thick roots seal the way. The Lamplighters\' Guild keeps this gate shut.',
  'r3>r4': () => S.flags.lampHeart ? null : 'A wall of roots blocks the passage. Three dark lanterns hang in this chamber.',
  'r7>stair': () => S.flags.gatewarden ? null : 'The Gatewarden bars the stair.',
  'p3>p4': () => questActiveOrDone('m8') ? null : 'Something huge is breathing behind this curtain of roots. Better to come with a reason.',
  'h5>hg': null
};

// ---------------------------------------------------------------- layout generation
const TIER = 88;
function layoutMap(id) {
  const M = MAPS[id];
  if (M.built) return M;
  seed = seedFrom(id + 'v1');
  const floorY = M.h - 48;
  M.floorY = floorY;
  const segs = [{ x1: 0, x2: M.w, y: floorY, floor: true }];
  const ropes = [];
  if (M.tpl) { genTemplate(M, segs, floorY, ropes); M.segs = segs; M.ropes = ropes; placeExtras(M); planSpawns(M); M.built = true; return M; }
  if (M.fixed === 'bluff') return layoutBluff(M);
  if (M.fixed === 'trial') return layoutTrial(M);
  if (M.fixed === 'arena') {
    const y1 = floorY - 96;
    segs.push({ x1: 120, x2: 300, y: y1 }, { x1: M.w - 300, x2: M.w - 120, y: y1 });
    ropes.push({ x: 210, top: y1, bottom: floorY }, { x: M.w - 210, top: y1, bottom: floorY });
  } else if (M.bridge) {
    segs[0].bridge = true;
  } else if (M.kind !== 'town' && (M.style = M.style || pickStyle(M)) !== 'tiers') {
    genStyled(M, segs, floorY);
  } else {
    const tiers = M.tiers || 0;
    for (let t = 1; t <= tiers; t++) {
      const y = floorY - t * TIER;
      if (y < 70) break;
      let x = 20 + srand() * 120;
      if (M.kind === 'town') { if (t === 1) { segs.push({ x1: M.w * 0.12, x2: M.w * 0.3, y, deco: true }); segs.push({ x1: M.w * 0.66, x2: M.w * 0.86, y, deco: true }); } continue; }
      const narrow = M.w <= 1000 && tiers > 5;
      while (x < M.w - 90) {
        const len = narrow ? 140 + srand() * 220 : 170 + srand() * 260;
        const x2 = Math.min(x + len, M.w - 20);
        if (x2 - x > 90) segs.push({ x1: Math.round(x), x2: Math.round(x2), y, wood: !!M.wood && srand() < 0.6 });
        x = x2 + (narrow ? 60 + srand() * 110 : 90 + srand() * 200);
      }
    }
  }
  if (!M.fixed && !M.bridge && M.kind !== 'town') addSlopes(M, segs, floorY);
  if (!M.fixed && !M.bridge) {
    // ropes: every raised platform gets one or two ropes down to whatever is beneath it
    for (const s of segs) {
      if (s.floor || s.slope || s.noRope) continue;
      const n = (s.x2 - s.x1) > 300 ? 2 : 1;
      let made = 0;
      for (let tries = 0; tries < 12 && made < n; tries++) {
        const x = Math.round(s.x1 + 18 + srand() * (s.x2 - s.x1 - 36));
        if (ropes.some(r => Math.abs(r.x - x) < 40 && r.top === s.y)) continue;
        let below = null;
        for (const o of segs) if (!o.slope && o.y > s.y && x >= o.x1 + 6 && x <= o.x2 - 6 && (!below || o.y < below.y)) below = o;
        if (!below) continue;
        if (made === 0 && tries < 8 && below.y - s.y > TIER * 1.5) continue;   // prefer short ropes
        ropes.push({ x, top: s.y, bottom: below.y }); made++;
      }
    }
  }
  M.segs = segs; M.ropes = ropes;
  placeExtras(M);
  M.built = true;
  return M;
}
// layout styles, so neighbouring fields don't all look alike
function pickStyle(M) {
  if (M.style) return M.style;
  const r = srand(), tall = M.h >= 900;
  if (!M.tiers) return 'tiers';
  if (tall) return r < 0.4 ? 'stack' : r < 0.7 ? 'islands' : 'tiers';
  return r < 0.3 ? 'tiers' : r < 0.55 ? 'islands' : r < 0.8 ? 'terrace' : 'stack';
}
function genStyled(M, segs, floorY) {
  const top = Math.max(70, floorY - (M.tiers || 2) * TIER);
  if (M.style === 'vertical') return genVertical(M, segs, floorY);
  if (M.style === 'islands') {
    // many short floating platforms at uneven heights
    const rows = Math.max(2, Math.round((floorY - top) / 64));
    for (let r = 1; r <= rows; r++) {
      const y = Math.round(floorY - r * (floorY - top) / rows + (srand() - 0.5) * 16);
      let x = 30 + srand() * 140;
      while (x < M.w - 80) { const len = 70 + srand() * 110, x2 = Math.min(x + len, M.w - 20); if (x2 - x > 60) segs.push({ x1: Math.round(x), x2: Math.round(x2), y, wood: !!M.wood && srand() < 0.5 }); x = x2 + 70 + srand() * 150; }
    }
  } else if (M.style === 'stack') {
    // columns of stacked ledges with bridges between some of them
    const cols = []; for (let x = 120 + srand() * 80; x < M.w - 120; x += 240 + srand() * 140) cols.push(Math.round(x));
    for (const cx of cols) {
      const w = 110 + srand() * 70;
      for (let y = floorY - 80 - Math.round(srand() * 10); y >= top; y -= 78 + Math.round(srand() * 16)) segs.push({ x1: Math.round(cx - w / 2), x2: Math.round(cx + w / 2), y: Math.round(y) });
    }
    for (let i = 0; i + 1 < cols.length; i++) if (srand() < 0.6) { const y = Math.round(floorY - (1 + Math.floor(srand() * 3)) * 82); if (y > top) segs.push({ x1: cols[i] + 40, x2: cols[i + 1] - 40, y, wood: true }); }
  } else if (M.style === 'terrace') {
    // rising and falling terraces you can walk and jump up, with a ledge or two above
    let x = 80 + srand() * 100, h = 1;
    while (x < M.w - 140) {
      const len = 120 + srand() * 140, y = floorY - h * 20;
      segs.push({ x1: Math.round(x), x2: Math.round(Math.min(x + len, M.w - 40)), y });
      x += len - 10; h += srand() < 0.6 ? 1 : -1; h = clamp(h, 1, Math.max(1, Math.floor((floorY - top) / 20)));
    }
    for (let i = 0; i < 2; i++) { const x0 = 100 + srand() * (M.w - 400); segs.push({ x1: Math.round(x0), x2: Math.round(x0 + 160 + srand() * 120), y: Math.round(top + srand() * 30) }); }
  }
}
// the look-test map, kept as the island's set piece
function layoutBluff(M) {
  const F = M.h - 48;
  M.floorY = F;
  M.segs = [
    { x1: 0, x2: M.w, y: F, floor: true },
    { x1: 120, x2: 440, y: 584 }, { x1: 620, x2: 980, y: 584 }, { x1: 1160, x2: 1480, y: 584 },
    { x1: 300, x2: 700, y: 496 }, { x1: 860, x2: 1300, y: 496 },
    { x1: 80, x2: 380, y: 408 }, { x1: 560, x2: 900, y: 408 }, { x1: 1100, x2: 1500, y: 408 },
    { x1: 700, x2: 1060, y: 320 }, { x1: 1380, x2: 1540, y: 320 },
    { x1: 560, x2: 612, y: 628, wood: true }, { x1: 1040, x2: 1092, y: 452, wood: true }, { x1: 1336, x2: 1372, y: 364, wood: true }
  ];
  M.ropes = [[300, 584, 672], [800, 584, 672], [1300, 584, 672], [400, 496, 584], [940, 496, 584], [1200, 496, 584], [340, 408, 496], [640, 408, 496], [1150, 408, 496], [760, 320, 408], [1460, 320, 408]]
    .map(([x, top, bottom]) => ({ x, top, bottom }));
  M.mobs = [['slime', 8], ['sprout', 6], ['crab', 7]];
  M.bluffLantern = { x: 880, y: 320 };
  M.chestAt = { x: 1500, y: 320 };
  M.hushTop = 404;
  placeExtras(M);
  M.built = true;
  return M;
}
function topSeg(M) { let t = null; for (const s of M.segs) if (!s.floor && !s.slope && (!t || s.y < t.y || (s.y === t.y && s.x2 > t.x2))) t = s; return t || M.segs[0]; }
function placeExtras(M) {
  // lamps: one every so often on the floor and on a few platforms
  const lamps = [];
  const F = M.segs[0];
  const step = M.kind === 'town' ? 170 : 300;
  for (let x = 90 + srand() * 80; x < M.w - 60; x += step + srand() * 120) lamps.push({ x: Math.round(x), y: F.y, ph: srand() * 6 });
  for (const s of M.segs) if (!s.floor && !s.slope && srand() < (THEMES[M.theme].cave ? 0.5 : 0.3)) lamps.push({ x: Math.round(s.x1 + 14 + srand() * (s.x2 - s.x1 - 28)), y: s.y, ph: srand() * 6 });
  M.lamps = lamps;
  const shrooms = [];
  const dens = M.theme === 'pond' ? 1.6 : M.theme === 'forest' || M.theme === 'roots' ? 0.8 : M.theme === 'beach' ? 0.6 : 0.25;
  for (const s of M.segs) {
    if (s.wood || s.bridge || s.slope) continue;
    const n = Math.round((s.x2 - s.x1) / 180 * dens);
    for (let i = 0; i < n; i++) shrooms.push({ x: Math.round(s.x1 + 12 + srand() * (s.x2 - s.x1 - 24)), y: s.y, ph: srand() * 6, pink: M.theme === 'roots' || srand() < 0.2 });
  }
  M.shrooms = shrooms;
  M.flies = Array.from({ length: Math.round(M.w / 60) }, () => ({ x: srand() * M.w, y: 40 + srand() * (F.y - 60), ph: srand() * 6, sp: 0.3 + srand() * 0.5 }));
  M.mists = Array.from({ length: Math.round(M.w / 130) }, (_, i) => ({ x: i * 130 + srand() * 60, y: F.y - srand() * 6, r: 60 + srand() * 30, sp: 3 + srand() * 5 }));
}
// where a portal sits for a given side code
function portalPos(M, side) {
  layoutMap(M.id);
  const F = M.segs[0];
  if (side === 'l') return { x: 64, y: F.y };
  if (side === 'r') return { x: M.w - 64, y: F.y };
  if (side === 'tl' || side === 'tr') { const t = topSeg(M); return side === 'tl' ? { x: t.x1 + 20, y: t.y } : { x: t.x2 - 20, y: t.y }; }
  if (side.startsWith('d@')) return { x: +side.slice(2), y: F.y, door: true };
  return { x: M.w / 2, y: F.y };
}
for (const id in MAPS) MAPS[id].id = id;
function portalsOf(id) {
  const out = [];
  for (const [a, sa, b, sb, label] of LINKS) {
    if (a === id) out.push(Object.assign(portalPos(MAPS[a], sa), { to: b, toSide: sb, side: sa, label: label || MAPS[b].name, key: a + '>' + b }));
    if (b === id) out.push(Object.assign(portalPos(MAPS[b], sb), { to: a, toSide: sa, side: sb, label: (label && a === 'k1') ? 'Kettle Cross' : (label || MAPS[a].name), key: b + '>' + a }));
  }
  return out;
}
const TRAVEL_POINTS = Object.keys(MAPS).filter(id => MAPS[id].travel);

// ---------------------------------------------------------------- slopes and vertical climbs
// A sloped platform: { slope: true, x1, y1, x2, y2, y } where y is the higher end (for sorting).
function slopeSeg(x1, y1, x2, y2, o) { return Object.assign({ slope: true, x1: Math.round(x1), x2: Math.round(x2), y1: Math.round(y1), y2: Math.round(y2), y: Math.min(Math.round(y1), Math.round(y2)) }, o || {}); }
// Some flat platforms become humps or dips; some low platforms get a ramp you hop onto from the ground.
function addSlopes(M, segs, F) {
  if (M.style === 'vertical') return;
  const raised = segs.filter(s => !s.floor && !s.slope && !s.deco);
  for (const s of raised.slice()) {
    const w = s.x2 - s.x1;
    if (w < 200 || srand() > 0.35) continue;
    const q = Math.round(w * (0.22 + srand() * 0.1)), h = Math.round((srand() < 0.6 ? 1 : -1) * (8 + srand() * 10));
    const a = s.x1 + q, b = s.x2 - q, i = segs.indexOf(s), o = { wood: s.wood };
    segs.splice(i, 1, slopeSeg(s.x1, s.y, a, s.y - h, o), { x1: a, x2: b, y: s.y - h, wood: s.wood }, slopeSeg(b, s.y - h, s.x2, s.y, o));
  }
  if (srand() < 0.75) {
    const low = segs.filter(s => !s.floor && !s.slope && F - s.y > 30 && F - s.y <= 110).sort(() => srand() - 0.5);
    let made = 0;
    for (const s of low) {
      if (made >= 2) break;
      const rise = F - 8 - s.y, run = Math.round(rise * (1.6 + srand() * 0.5)), right = srand() < 0.5;
      const xa = right ? s.x2 : s.x1, xb = right ? s.x2 + run : s.x1 - run;
      if (xb < 120 || xb > M.w - 120) continue;
      if (segs.some(o => o !== s && !o.floor && Math.min(xa, xb) < o.x2 && Math.max(xa, xb) > o.x1 && o.y > s.y - 10 && o.y < F - 4)) continue;
      segs.push(right ? slopeSeg(xa, s.y, xb, F - 8, { wood: true, ramp: true }) : slopeSeg(xb, F - 8, xa, s.y, { wood: true, ramp: true }));
      made++;
    }
  }
}
// Tall, narrow maps you climb: ramps, ledges reached by rope, and little hop-up steps, zigzagging to the top.
function genVertical(M, segs, F) {
  const W = M.w;
  let cur = { x1: 40, x2: W - 40, y: F }, side = srand() < 0.5 ? -1 : 1, n = 0;
  while (cur.y > 150) {
    const r = srand(), mid = W / 2;
    let next;
    if (r < 0.38) {
      // ramp up from the end of this platform, then a landing
      const rise = 46 + Math.round(srand() * 30), run = Math.round(rise * (1.7 + srand() * 0.4)), land = 110 + Math.round(srand() * 70);
      let start = side > 0 ? Math.min(cur.x2, mid + 60) : Math.max(cur.x1, mid - 60);
      if (cur === segs[0] || cur.y === F) start = side > 0 ? 120 : W - 120;
      let end = start + side * run;
      if (end + side * land > W - 30 || end + side * land < 30) { side = -side; start = side > 0 ? Math.max(cur.x1, 60) : Math.min(cur.x2, W - 60); end = start + side * run; }
      const y0 = cur.y === F ? F - 8 : cur.y, y1 = y0 - rise;
      segs.push(side > 0 ? slopeSeg(start, y0, end, y1, { wood: !!M.wood }) : slopeSeg(end, y1, start, y0, { wood: !!M.wood }));
      next = side > 0 ? { x1: end, x2: Math.min(W - 30, end + land), y: y1 } : { x1: Math.max(30, end - land), x2: end, y: y1 };
      segs.push(Object.assign({ wood: !!M.wood && srand() < 0.5, noRope: true }, next));
    } else if (r < 0.75) {
      // a ledge above, reached by a rope from this platform
      const up = 64 + Math.round(srand() * 22), wdt = 150 + Math.round(srand() * 110);
      const ov = 60 + Math.round(srand() * 30);
      let x1 = side > 0 ? cur.x2 - ov : cur.x1 + ov - wdt;
      x1 = clamp(x1, 30, W - 30 - wdt);
      next = { x1, x2: x1 + wdt, y: cur.y - up, wood: !!M.wood && srand() < 0.5 };
      segs.push(next);
    } else {
      // little steps you hop up
      let x = side > 0 ? cur.x2 - 50 : cur.x1 - 20, y = cur.y;
      if (x < 30 || x > W - 100) { side = -side; x = side > 0 ? cur.x2 - 50 : cur.x1 - 20; }
      x = clamp(x, 30, W - 100) - side * 50;
      for (let k = 0; k < 3; k++) {
        y -= 18; x = clamp(x + side * 50, 30, W - 100);
        next = { x1: Math.round(x), x2: Math.round(x + 70), y, wood: true, noRope: true };
        segs.push(next);
      }
      next = { x1: clamp(next.x1 - 40, 30, W - 200), x2: 0, y: y - 18 };
      next.x2 = next.x1 + 150; segs.push(next);
    }
    cur = next; side = -side; n++;
  }
  // a wide top platform for the way out
  const top = { x1: 60, x2: W - 60, y: cur.y - 70 };
  if (top.y > 60) segs.push(top);
}
// ropes end above the ground, so you jump to catch them; ropes short enough to jump are dropped
function prepRopes(M) {
  if (M.ropesPrepped) return;
  M.ropes = M.ropes.filter(r => r.bottom - r.top > 26);
  for (const r of M.ropes) { r.foot = r.bottom; r.bottom = r.foot - 18; }
  M.ropesPrepped = true;
}

// =====================================================================
//  map templates (beta phase 1A, second pass: MapleStory-style)
//  Floor 1's fields are built to four templates, each drawn in one of five styles taken from MapleStory:
//    train  training ground: big, dense weak monsters, back in 4 s
//    hunt   hunting ground: medium, few tough monsters (triple HP and EXP, double drops), back in 8 s
//    path   small, a way between places
//    climb  narrow and tall, going up
//  Styles:
//    field   Henesys Hunting Ground: floating grassy platforms at three heights, a rope on each,
//            weaker monsters low and stronger ones high
//    warren  Ant Tunnel: an uneven floor with steps and bumps, three sections each with its own shelves and ladders
//    rolling Land of Wild Boar: long hills along the ground, a few rock ledges with ropes; the fight is on the ground
//    hall    the golem caves of Sleepy Dungeon: three wide shelves joined by ladders, few tough monsters
//    tower   Orbis Tower: short ledges zigzagging up, a rope between each, monsters fixed to their ledges
//  Levels are LV apart, too high to jump, joined by ropes, as in MapleStory. Low steps (TY) can be jumped.
//  Every raised platform has a rope, and you can drop off its ends, so every map can be run as a loop.
//  Towns, boss arenas, Lantern Bluff, the Rope Bridge and the Hidden Grove keep their own layouts.
//  Mini-bosses roam open maps on a timer (first after 1-2 minutes, then 5 minutes after each kill).
// =====================================================================
const TY = 34;          // a step you can jump: jump height is about 38 px
const LV = 66;          // the spacing between levels
const RAMP = 52;
const TEMPLATES = {
  train: { name: 'Training ground', letter: 'T', col: '#a7f070', blurb: 'Dense, weak monsters: built for area skills.', per: 100, cap: 40, respawn: 4 },
  hunt:  { name: 'Hunting ground', letter: 'H', col: '#ef7d57', blurb: 'Fewer, tougher monsters (triple HP and EXP, double drops): built for single-target skills.', per: 200, cap: 14, respawn: 8 },
  path:  { name: 'Path', letter: 'P', col: '#94b0c2', blurb: 'A way between places.', per: 0, cap: 6, respawn: 8 },
  climb: { name: 'Climb', letter: 'C', col: '#73eff7', blurb: 'Short ledges and ropes, going up.', per: 0, cap: 10, respawn: 8 }
};
const STYLE_NAMES = { field: 'open field', warren: 'warren', rolling: 'rolling hills', hall: 'deep hall', tower: 'tower', path: 'path' };
// [template, width, height, style]
const MAP_TEMPLATES = {
  d1: ['path', 1000, 420, 'path'], d2: ['train', 1700, 480, 'field'], d4: ['hunt', 1300, 480, 'hall'], d5: ['train', 1900, 440, 'rolling'],
  rh: ['path', 1000, 420, 'path'], rc: ['path', 1000, 420, 'path'], rl: ['path', 1000, 420, 'path'], rs: ['path', 1000, 420, 'path'],
  o1: ['train', 2000, 480, 'field'], o2: ['hunt', 1500, 440, 'rolling'],
  h2: ['train', 1900, 480, 'field'], h3: ['train', 2100, 440, 'rolling'], h4: ['hunt', 1400, 480, 'hall'], h5: ['climb', 620, 1100, 'tower'],
  c2: ['train', 1900, 440, 'rolling'], c3: ['path', 1000, 420, 'path'], c4: ['hunt', 1400, 480, 'hall'], c5: ['climb', 620, 1100, 'tower'],
  l2: ['train', 1900, 480, 'field'], l3: ['climb', 620, 1100, 'tower'], l4: ['hunt', 1300, 480, 'hall'], l5: ['train', 2000, 480, 'warren'],
  s2: ['train', 1900, 480, 'warren'], s3: ['path', 1000, 420, 'path'], s4: ['hunt', 1400, 480, 'hall'], s5: ['train', 2000, 440, 'rolling'],
  p1: ['train', 1800, 480, 'warren'], p2: ['hunt', 1300, 480, 'hall'], p3: ['train', 1900, 480, 'warren'],
  r1: ['path', 1000, 420, 'path'], r2: ['train', 1900, 480, 'warren'], r3: ['hunt', 1200, 480, 'hall'], r4: ['hunt', 1500, 440, 'rolling'], r5: ['climb', 620, 1100, 'tower']
};
const RARE_ON = { d5: 'bertha', o2: 'matron', h3: 'kingcap', c4: 'ironshell', l5: 'inkwell', s5: 'whiskers' };
const RARE_FIRST = [60, 120], RARE_AGAIN = 300;
for (const id in MAPS) if (MAPS[id].rare && (!MAPS[id].floor || MAPS[id].floor === 1)) delete MAPS[id].rare;
for (const id in RARE_ON) MAPS[id].rare = RARE_ON[id];
for (const id in MAP_TEMPLATES) {
  const [tpl, w, h, style] = MAP_TEMPLATES[id], M = MAPS[id];
  M.tpl = tpl; M.w = w; M.h = h; M.respawn = TEMPLATES[tpl].respawn; M.mstyle = style;
  delete M.style; delete M.fixed;
}
const mapTemplate = id => MAPS[id] && MAPS[id].tpl ? TEMPLATES[MAPS[id].tpl] : null;

// ---------------------------------------------------------------- geometry
function genTemplate(M, segs, F, ropes) {
  const w = M.w, wood = () => !!M.wood && srand() < 0.6;
  const plat = (x1, x2, y, o) => { const p = Object.assign({ x1: Math.round(x1), x2: Math.round(x2), y: Math.round(y), wood: wood() }, o || {}); segs.push(p); return p; };
  // a rope from a raised platform down to whatever is directly beneath x
  const rope = (s, x) => {
    x = Math.round(clamp(x, s.x1 + 14, s.x2 - 14));
    let below = null; for (const o of segs) if (o !== s && !o.slope && o.y > s.y + 4 && x >= o.x1 + 6 && x <= o.x2 - 6 && (!below || o.y < below.y)) below = o;
    if (below) ropes.push({ x, top: s.y, bottom: below.y });
  };
  // a hill on the ground: its low ends sit on the floor, so you walk up and over it
  const hill = (x, run, h, top) => { x = Math.round(x); run = Math.round(run); top = Math.round(top); segs.push(slopeSeg(x, F, x + run, F - h, { hill: true }), { x1: x + run, x2: x + run + top, y: F - h, hill: true }, slopeSeg(x + run + top, F - h, x + 2 * run + top, F, { hill: true })); M.hills.push([x, x + 2 * run + top]); return x + 2 * run + top; };
  const st = M.mstyle;
  M.hills = [];
  if (st === 'field') {
    // Henesys Hunting Ground: floating grassy platforms at three heights, each with a rope
    for (let lvl = 1; lvl <= 3; lvl++) {
      let x = 150 + srand() * (lvl === 2 ? 220 : 60);
      while (x < w - 260) {
        const len = 260 + srand() * (lvl === 3 ? 220 : 320), x2 = Math.min(x + len, w - 150);
        if (x2 - x >= 160) { const p = plat(x, x2, F - lvl * LV, { tier: lvl }); rope(p, srand() < 0.5 ? p.x1 + 24 : p.x2 - 24); if (p.x2 - p.x1 > 380) rope(p, (p.x1 + p.x2) / 2 + 40); }
        x = x2 + 90 + srand() * (lvl === 3 ? 260 : 150);
      }
    }
  } else if (st === 'warren') {
    // Ant Tunnel: three sections, each a shelf on ladders over an uneven floor; the middle one goes up a second shelf
    const sec = (w - 200) / 3;
    for (let k = 0; k < 3; k++) {
      const x0 = 100 + k * sec, x1 = x0 + sec;
      if (k > 0) hill(x0 - 70, 40, 18, 60);                                        // a bump between sections
      plat(x0 + 70, x0 + 190, F - 22, { tier: 0.5, step: true });                  // a step you hop onto
      const s1 = plat(x0 + 40, x1 - 80, F - LV, { tier: 1 }); rope(s1, s1.x1 + 30); rope(s1, s1.x2 - 30);
      if (k === 1 || sec > 560) { const s2 = plat(s1.x1 + 70, s1.x2 - 70, F - 2 * LV, { tier: 2 }); rope(s2, s2.x1 + 26); rope(s2, s2.x2 - 26); }
    }
  } else if (st === 'rolling') {
    // Land of Wild Boar: rolling hills along the ground, with rock ledges and ropes over the flats
    let x = 220 + srand() * 80;
    while (x < w - 420) {
      const end = hill(x, 60 + srand() * 40, 16 + Math.round(srand() * 8), 110 + srand() * 200);
      const gap = 160 + srand() * 200;
      if (srand() < 0.75) { const p = plat(end + 14, end + gap - 14, F - LV, { tier: 1, rock: true }); rope(p, (p.x1 + p.x2) / 2); }
      x = end + gap;
    }
    // one long ledge high over the middle
    const mid = w / 2, hp = plat(mid - 260, mid + 260, F - 2 * LV, { tier: 2, rock: true });
    const under = segs.find(o => o.tier === 1 && o.x1 < hp.x2 - 30 && o.x2 > hp.x1 + 30);
    rope(hp, under ? (Math.max(under.x1, hp.x1) + Math.min(under.x2, hp.x2)) / 2 : mid);
  } else if (st === 'hall') {
    // the golem caves: three wide shelves, ladders at alternate ends; the top shelf overhangs so you drop back to the floor
    const a = 150, b = w - 260;
    const s1 = plat(a, b, F - LV, { tier: 1 }), s2 = plat(a + 70, b, F - 2 * LV, { tier: 2 }), s3 = plat(a + 30, b + 110, F - 3 * LV, { tier: 3 });
    rope(s1, s1.x1 + 30); rope(s2, s2.x2 - 30); rope(s3, s3.x1 + 60);
  } else if (st === 'tower') {
    // Orbis Tower: short ledges zigzag up the shaft, a rope from each to the one below
    const L = [40, Math.round(w * 0.55)], R = [Math.round(w * 0.45), w - 40];
    let y = F - LV, k = 0;
    while (y > 170) { const [x1, x2] = k % 2 ? R : L; const p = plat(x1, x2, y, { tier: k + 1, step: k + 1 }); rope(p, k % 2 ? p.x1 + 22 : p.x2 - 22); y -= LV; k++; }
    const top = plat(40, w - 40, y, { top: true }); rope(top, w / 2);
  } else {
    // a path: a hill, and one ledge with a rope
    hill(0.3 * w, 70, 20, 120);
    const p = plat(0.55 * w, 0.8 * w, F - LV, { tier: 1 }); rope(p, p.x1 + 26);
  }
}
// spawn plan: monsters spread evenly along the flat platforms, away from portals and doors
function planSpawns(M) {
  const T = TEMPLATES[M.tpl]; if (!T) return;
  const flat = M.segs.filter(s => !s.slope && !s.deco && s.x2 - s.x1 >= 60);
  const keepOut = portalsOfRaw(M.id).filter(p => Math.abs(p.y - M.segs[0].y) < 2).map(p => p.x);
  // runs of usable ground: [seg, x1, x2]
  const runs = [];
  for (const s of flat) {
    let cuts = [[s.x1 + 14, s.x2 - 14]];
    // the floor under a hill is covered: no monster there
    if (s.floor) for (const [hx1, hx2] of M.hills || []) cuts = cuts.flatMap(([a, b]) => hx2 + 10 <= a || hx1 - 10 >= b ? [[a, b]] : [[a, hx1 - 10], [hx2 + 10, b]].filter(([p, q]) => q - p > 0));
    if (s.floor) for (const px of keepOut) cuts = cuts.flatMap(([a, b]) => px - 80 > a && px + 80 < b ? [[a, px - 80], [px + 80, b]] : px + 80 <= a || px - 80 >= b ? [[a, b]] : px - 80 <= a ? [[Math.max(a, px + 80), b]] : [[a, Math.min(b, px - 80)]]);
    for (const [a, b] of cuts) if (b - a >= 30) runs.push([s, a, b]);
  }
  // weaker monsters low, stronger ones higher up (as on Henesys Hunting Ground)
  runs.sort((p, q) => q[0].y - p[0].y || p[1] - q[1]);
  const total = runs.reduce((t, [, a, b]) => t + b - a, 0);
  // rolling hills have less platform, so pack the ground more tightly (Land of Wild Boar is mostly ground)
  const per = T.per * (M.mstyle === 'rolling' ? 0.6 : 1);
  const n = Math.max(1, Math.min(T.cap, per ? Math.round(total / per) : T.cap));
  // monster types in the map's proportions, interleaved
  const want = M.mobs || [], sum = want.reduce((t, [, c]) => t + c, 0) || 1, got = want.map(() => 0), seq = [];
  for (let i = 0; i < n; i++) { let bi = 0, bv = 1e9; want.forEach(([, c], j) => { const v = got[j] / (c / sum); if (v < bv) { bv = v; bi = j; } }); got[bi]++; seq.push(want[bi] ? want[bi][0] : null); }
  seq.sort((p, q) => (p && q ? MON[p].lvl - MON[q].lvl : 0));
  const plan = [], step = total / n;
  let i = 0, pos = step / 2;
  for (const [s, a, b] of runs) {
    while (i < n && pos <= b - a) {
      const type = seq[i++]; const x = Math.round(a + pos);
      if (type) { const d = MON[type]; plan.push(d.ai === 'float' ? { type, x, fy: sy(s, x) - (20 + srand() * 14) } : { type, seg: s, x: clamp(x, a + d.w / 2, b - d.w / 2), lo: a, hi: b }); }
      pos += step;
    }
    pos -= b - a;
  }
  M.spawnPlan = plan;
  M.rareSpots = runs.filter(([, a, b]) => b - a > 120).map(([sg, a, b]) => ({ seg: sg, x: Math.round((a + b) / 2), lo: a, hi: b }));
}
// portals without going through layoutMap (it is still being built)
function portalsOfRaw(id) {
  const out = [], M = MAPS[id], F = { y: M.floorY };
  const at = side => side === 'l' ? { x: 64, y: F.y } : side === 'r' ? { x: M.w - 64, y: F.y } : side.startsWith('d@') ? { x: +side.slice(2), y: F.y } : { x: -999, y: -999 };
  for (const [a, sa, b, sb] of LINKS) { if (a === id) out.push(at(sa)); if (b === id) out.push(at(sb)); }
  return out;
}

// =====================================================================
//  NPCs and quests for floor 1
// =====================================================================
const NPCS = {
  marlo: { name: 'Marlo', look: 'marlo', role: 'Beachcomber', lines: ['The tide brings all sorts. Mostly crabs. Today it brought you.', 'Low Wick is east along the shore. Mind the slimes, they bounce.'] },
  brannoch: { name: 'Old Brannoch', look: 'brannoch', role: 'Lamp-keeper', lines: ['Forty years I\'ve kept these lanterns. Never seen one go dark on its own.', 'That spark in your hand. My grandmother told stories about sparks like that.'] },
  pell: { name: 'Pell', look: 'merchant', role: 'General goods', shop: ['red_potion', 'blue_potion', 'return_wick', 'ash_cudgel', 'hat_1', 'top_1', 'bottom_1', 'shoes_1', 'gloves_1'], lines: ['Potions, wicks, a cudgel or two. Everything a castaway needs.'] },
  netter: { name: 'Netter Hal', look: 'sailor', role: 'Fisher', lines: ['The crabs get into the nets and chew straight through.'] },
  odile: { name: 'Guildmistress Odile', look: 'odile', role: 'Lamplighters\' Guild', lines: ['The Guild has kept the lanterns of Thornmere for three hundred years. Ask me why, and I find I can\'t remember.', 'Every week there is a little less I remember. I write it down now.'] },
  tamsin: { name: 'Tamsin', look: 'baker', role: 'Baker and potions', shop: ['red_potion', 'orange_potion', 'blue_potion', 'mana_draught', 'return_wick'], lines: ['Pies and potions, love. Same oven, different jars.'] },
  garran: { name: 'Garran', look: 'smith', role: 'Smith', shop: ['vanguard_w0', 'arcanist_w0', 'ranger_w0', 'shade_w0', 'vanguard_w1', 'arcanist_w1', 'ranger_w1', 'shade_w1', 'hat_2', 'top_2', 'bottom_2', 'shoes_2', 'gloves_2', 'hat_3', 'top_3', 'bottom_3', 'shoes_3', 'gloves_3', 'scroll_steady'], lines: ['Steel for every hand. Bring me cores from the golems and I\'ll make it worth your while.'] },
  vex: { name: 'Vex', look: 'rogue', role: 'Lantern Bazaar', bazaar: true, lines: ['Rare things, fair prices. Stock changes every hour. Come back often.'] },
  holt: { name: 'Captain Holt', look: 'guard', role: 'Road warden', lines: ['The east road used to be safe. Now the thornlings spit at carts.'] },
  rue: { name: 'Rue', look: 'tracker', role: 'Master of the bow', master: 'ranger', lines: ['Patience, a steady hand, and a long way between you and the thing that wants to eat you.'] },
  fennick: { name: 'Old Fennick', look: 'hermit', role: 'Seed-keeper', lines: ['The elder sproutlings carry the old oak\'s seeds. The oak is dying.'] },
  hollow_shop: { name: 'Bramble', look: 'farmer', role: 'Hollowbough supplies', shop: ['red_potion', 'orange_potion', 'blue_potion', 'return_wick', 'ranger_w0', 'ranger_w1', 'hat_2', 'top_2', 'bottom_2', 'shoes_2', 'gloves_2'], lines: ['Arrows are free, love. It\'s the bows that cost.'] },
  ysolde: { name: 'Commander Ysolde', look: 'guard', role: 'Master of sword and shield', master: 'vanguard', lines: ['A shield stands where others fall back. Shield up, chin down.'] },
  brakka: { name: 'Foreman Brakka', look: 'smith', role: 'Quarry foreman', lines: ['The beetles chew the cliff, the golems wander off with the rubble. Never a dull day.'] },
  crag_shop: { name: 'Kettle-Iron Shop', look: 'merchant', role: 'Cindercrag supplies', shop: ['red_potion', 'orange_potion', 'blue_potion', 'return_wick', 'vanguard_w0', 'vanguard_w1', 'hat_2', 'top_2', 'bottom_2', 'shoes_2', 'gloves_2'], lines: ['Swords, shields, and something for the burns.'] },
  sorrel: { name: 'Archmage Sorrel', look: 'sage', role: 'Master of the staff', master: 'arcanist', lines: ['Magic is only light, remembered. The Hush is forgetting. You see why we are worried.'] },
  quill: { name: 'Archivist Quill', look: 'scholar', role: 'Archivist', lines: ['The lower stacks flooded. The pages swim away. They have opinions now.'] },
  spire_shop: { name: 'Spire Stores', look: 'scholar', role: 'Lumen Spire supplies', shop: ['red_potion', 'orange_potion', 'blue_potion', 'mana_draught', 'return_wick', 'arcanist_w0', 'arcanist_w1', 'hat_2', 'top_2', 'bottom_2', 'shoes_2', 'gloves_2'], lines: ['Staves, robes, and blue potions by the crate.'] },
  nell: { name: 'Nell', look: 'rogue', role: 'Master of thrown knives', master: 'shade', lines: ['Quick hands, quiet feet. And always know where the exits are.'] },
  bry: { name: 'Quartermaster Bry', look: 'sailor', role: 'Harbour quartermaster', lines: ['Half my stores are chewed and the other half are crawling.'] },
  salt_shop: { name: 'The Salt Stall', look: 'merchant', role: 'Saltmarrow supplies', shop: ['red_potion', 'orange_potion', 'blue_potion', 'return_wick', 'shade_w0', 'shade_w1', 'hat_2', 'top_2', 'bottom_2', 'shoes_2', 'gloves_2'], lines: ['Knives by the dozen. Don\'t ask where from.'] },
  fen: { name: 'Fen', look: 'hermit', role: 'Pond hermit', lines: ['The pond used to glow green. Now it glows sick.'] },
  grove_spirit: { name: 'The Grove', look: 'hermit', role: 'Something old', lines: ['You found us. Few do.'] },
  root_keeper: { name: 'Ashwin', look: 'sage', role: 'Last lamplighter of the roots', shop: ['orange_potion', 'white_potion', 'mana_draught', 'return_wick'], lines: ['I tend the root lanterns. Alone, these days.'] },
  stair_odile: { name: 'Guildmistress Odile', look: 'odile', role: 'At the foot of the stair', lines: ['You did it. Look up.'] }
};
MAPS.p1.npcs = [['fen', 160]];
NPCS.garran.craft = 'forge'; NPCS.tamsin.craft = 'kitchen'; NPCS.quill.craft = 'scribe';

const QUESTS = {};
function Q(id, o) { QUESTS[id] = Object.assign({ id, lvl: 1, pre: [], to: o.giver }, o); }
// main story
Q('m1', { main: true, giver: 'marlo', to: 'brannoch', name: 'Washed Ashore', lvl: 1,
  text: 'You\'re awake! You came in with the tide, holding on to a plank and glowing like a lamp. Old Brannoch in Low Wick keeps the island\'s lanterns. He\'ll want to see that spark in your hand. Low Wick is east, along the shore.',
  done: 'Let me see your hand. A spark. A real one. Sit down, castaway, we have a lot to talk about.',
  goal: [{ talk: 'brannoch' }], reward: { xpf: 1.2, items: [['red_potion', 5]] } });
Q('m2', { main: true, giver: 'brannoch', name: 'Oil for the Lamps', lvl: 2, pre: ['m1'],
  text: 'Lamp oil is boiled from slime gel, believe it or not. The slimes on the shore are fat with it. Bring me 6 Slime Gel, and I\'ll find you some proper clothes.',
  done: 'Lovely and wobbly. Here: a coat and trousers. You can\'t climb cliffs in a sail.',
  goal: [{ item: 'slime_gel', n: 6 }], reward: { xpf: 0.8, glim: 60, items: [['top_0', 1], ['bottom_0', 1], ['shoes_0', 1]] } });
Q('m3', { main: true, giver: 'brannoch', name: 'The Dead Lantern', lvl: 5, pre: ['m2'],
  text: 'Three nights ago the lantern on Lantern Bluff went dark, and grey fog came down over the top of the isle. Lanterns don\'t go out on their own. Climb to the top of the bluff and wake it with that spark of yours.',
  done: 'I saw it from my window: the bluff burning bright again, and the fog running from it. Here, this will serve you better than a stick.',
  goal: [{ flag: 'bluffLit', label: 'Light Lantern Bluff' }], reward: { xpf: 0.6, glim: 150, items: [['ash_cudgel', 1], ['return_wick', 2]] } });
Q('m4', { main: true, giver: 'brannoch', to: 'odile', name: 'Across the Bridge', lvl: 7, pre: ['m3'], gives: [['q_letter', 1]],
  text: 'You need the Lamplighters\' Guild, not an old man on a rock. Take this letter across the rope bridge to Kettle Cross and give it to Guildmistress Odile. The bridge is past Lantern Bluff. Don\'t look down.',
  done: 'A letter from Brannoch? He hasn\'t written in years. "This one carries a spark." Show me. Oh. Oh, my.',
  goal: [{ item: 'q_letter', n: 1, label: 'Give the letter to Odile' }], reward: { xpf: 0.5, glim: 200 } });
Q('m5', { main: true, giver: 'odile', name: 'The Forgetful Guild', lvl: 7, pre: ['m4'],
  text: 'The Guild should know what your spark means. We don\'t. Each of the four weapon masters remembers a piece of the old story: Ysolde in Cindercrag, Sorrel in Lumen Spire, Rue in Hollowbough, Nell in Saltmarrow. The roads leave from this square. Visit them all. Each of them knows weapons, too: listen to what they say.',
  done: 'Four pieces. "The lanterns were lit by the first climbers." "Every floor has a warden." "The Hush is not weather." "Something below is listening." Hold on to those.',
  goal: [{ talk: 'ysolde' }, { talk: 'sorrel' }, { talk: 'rue' }, { talk: 'nell' }], reward: { xpf: 0.5, glim: 300, items: [['scroll_steady', 2]] } });
Q('m7', { main: true, giver: 'odile', name: 'Spores on the Wind', lvl: 14, pre: ['m5'],
  text: 'Hollowbough\'s hunters report spores drifting out of Hollow Pond, past Mossy Deep. Grey spores. Go into the pond caves and bring me 8 Spore Sacs so we can see what they carry.',
  done: 'Grey inside. Hush, grown into the spores like mould. Something in that pond is sick, and it\'s spreading.',
  goal: [{ item: 'spore_sac', n: 8 }], reward: { xpf: 0.35, glim: 400 } });
Q('m8', { main: true, giver: 'odile', name: 'Old Mossback', lvl: 15, pre: ['m7'],
  text: 'Fen the hermit says the great tortoise of the pond hasn\'t surfaced in a month. Old Mossback is older than the Guild. If the Hush has reached him, he\'ll be the source. Find him in the deepest hollow. Be careful. Be kind, if you can.',
  done: 'A crystal of Hush, grown into his shell. And look at the edge: it\'s been cut. Someone put this there.',
  goal: [{ boss: 'mossback' }, { item: 'q_mossback_shard', n: 1, label: 'Bring back the Hush crystal' }], reward: { xpf: 0.5, glim: 600, items: [['orange_potion', 10]] } });
Q('m9', { main: true, giver: 'odile', name: 'Snuffed', lvl: 17, pre: ['m8'],
  text: 'Four lanterns went dark last night, one in the deep fields of each region: Mossy Deep, Golem Shelf, Drowned Stacks and Sewer Run. Someone is snuffing them on purpose. Relight all four before the Hush settles.',
  done: 'All four burning. But whoever did this was careful. They knew which lanterns hold the roads together.',
  goal: [{ flag: 'snuff_h4', label: 'Relight: Mossy Deep' }, { flag: 'snuff_c4', label: 'Relight: Golem Shelf' }, { flag: 'snuff_l4', label: 'Relight: Drowned Stacks' }, { flag: 'snuff_s4', label: 'Relight: Sewer Run' }],
  reward: { xpf: 0.5, glim: 800, items: [['scroll_bold', 1]] } });
Q('m10', { main: true, giver: 'odile', to: 'root_keeper', name: 'The Root Gate', lvl: 19, pre: ['m9'],
  text: 'Every snuffed lantern points the same way: east, to the Labyrinth of Roots at the end of Lantern Road. The roots feed light to every lantern on this floor. I\'ve unsealed the gate. Find the lamp-heart chamber, light it, and find Ashwin, the last lamplighter who lives down there.',
  done: 'You lit the lamp-heart. I felt it from here: warm, like a hearth after a long winter. Sit. You\'ll need your strength.',
  goal: [{ flag: 'lampHeart', label: 'Light the lamp-heart' }, { talk: 'root_keeper' }], reward: { xpf: 0.45, glim: 900 } });
Q('m11', { main: true, giver: 'root_keeper', name: 'The Gatewarden', lvl: 20, pre: ['m10'],
  text: 'Past this door stands the Gatewarden. The first lamplighters built it to guard the stair. It isn\'t cruel. It was built to stop anyone climbing. Ask yourself, while you fight it: why would the people who lit this tower not want it climbed?',
  done: 'It\'s quiet. Three hundred years, and it\'s quiet. Take this, the Guild set it aside for whoever finally made it through.',
  goal: [{ boss: 'gatewarden' }], reward: { xpf: 0.6, glim: 1500, classWeapon: 3 } });
Q('m12', { main: true, giver: 'root_keeper', to: 'stair_odile', name: 'The Stair', lvl: 21, pre: ['m11'],
  text: 'The stair is open. Odile came down the long way to see it. Go on. Don\'t keep her waiting.',
  done: 'Floor two. The Gloaming. Nobody has seen it in my lifetime. Whoever is snuffing our lanterns went up before you. We\'ll follow. Not today. Today, we look up.',
  goal: [{ talk: 'stair_odile' }], reward: { xpf: 0.3, glim: 500 } });
// class questlines
const CLASS_QUESTS = {
  vanguard: { master: 'ysolde', q: [['Stand Your Ground', 8, 'kill', 'beetle', 15], ['Cliffsteel', 12, 'item', 'beetle_shell', 10, 'vanguard_w1'], ['Hold the Shelf', 17, 'kill', 'golem', 12]] },
  arcanist: { master: 'sorrel', q: [['Lights on the Lake', 8, 'kill', 'wisp', 15], ['Lakeglass', 12, 'item', 'wisp_essence', 10, 'arcanist_w1'], ['Moon over the Mere', 17, 'kill', 'moonmoth', 12]] },
  ranger: { master: 'rue', q: [['Caps and Hops', 8, 'kill', 'cap', 15], ['A Better Bow', 12, 'item', 'boar_tusk', 8, 'ranger_w1'], ['The Mossback Boars', 16, 'kill', 'mossboar', 12]] },
  shade: { master: 'nell', q: [['Rats in the Ropes', 8, 'kill', 'rat', 15], ['Saltsteel', 12, 'item', 'bilge_claw', 10, 'shade_w1'], ['Break the Brutes', 17, 'kill', 'brute', 10]] }
};
const CQ_TEXT = [
  'First lesson: practice on something that fights back. The ones nearby will do. Come back when you\'ve beaten a few.',
  'Your starter weapon won\'t last. Bring me materials and I\'ll have a proper one made.',
  'You\'re ready for something harder. Clear the worst of them out, and I\'ll tell you what I remember about the tower.'
];
for (const cls in CLASS_QUESTS) {
  const C = CLASS_QUESTS[cls];
  C.q.forEach(([name, lvl, kind, what, n, weapon], i) => {
    Q(cls + '_' + (i + 1), { giver: C.master, cls, name, lvl, pre: i ? [cls + '_' + i] : [], text: CQ_TEXT[i],
      done: i === 2 ? 'Good. Here is what my master told me: every floor has a warden, and every warden was built by the same hands that lit the lanterns.' : 'Well done. Keep at it.',
      goal: [kind === 'kill' ? { kill: what, n } : { item: what, n }],
      reward: { xpf: i === 2 ? 0.45 : 0.3, glim: 100 * (i + 1), items: weapon ? [[weapon, 1]] : i === 2 ? [['scroll_bold', 1], ['scroll_steady', 2]] : [['scroll_steady', 1]] } });
  });
}
// side quests
const SQ = (id, giver, name, lvl, goal, text, done, reward, pre) => Q(id, { giver, name, lvl, goal, text, done, reward, pre: pre || [] });
SQ('s_marlo', 'marlo', 'Shiny Things', 2, [{ item: 'seed_husk', n: 5 }], 'The sproutlings swallow anything shiny. Their husks rattle with my lost buttons. Bring me 5 Seed Husks?', 'Two buttons and a ring! You\'re a treasure.', { xpf: 0.5, glim: 40, items: [['red_potion', 5]] });
SQ('s_netter', 'netter', 'Crabs in the Nets', 5, [{ item: 'crab_claw', n: 8 }], 'The driftcrabs cut my nets to ribbons. Bring me 8 Crab Claws and I\'ll sleep better.', 'That\'ll teach them. Here, for your trouble.', { xpf: 0.4, glim: 120, items: [['red_potion', 8], ['blue_potion', 4]] });
SQ('s_tamsin', 'tamsin', 'Mushroom Pie', 9, [{ item: 'shroom_cap', n: 10 }], 'My famous mushroom pie needs caps from the hopping shrooms of Mushroom Hollow. Ten, please. They don\'t mind. Much.', 'Smell that? That\'s ten caps\' worth of famous.', { xpf: 0.35, glim: 250, items: [['orange_potion', 6]] });
SQ('s_tamsin2', 'tamsin', 'Tusks for the Larder', 13, [{ item: 'boar_tusk', n: 6 }], 'Bristleboar tusks make the best rolling pins. Don\'t ask. Six, please.', 'Lovely. Have some potions, they\'re still warm.', { xpf: 0.3, glim: 300, items: [['orange_potion', 8]] }, ['s_tamsin']);
SQ('s_garran', 'garran', 'Ore for the Forge', 15, [{ item: 'golem_core', n: 6 }], 'Pebble golem cores burn hotter than coal. Bring me six from Cindercrag and I\'ll pay you in inscriptions.', 'These\'ll keep the forge going for a week.', { xpf: 0.3, glim: 400, items: [['scroll_steady', 3]] });
SQ('s_vex', 'vex', 'A Collector\'s Eye', 15, [{ item: 'torn_page', n: 6 }, { item: 'rat_tail', n: 6 }], 'I have a buyer for living pages and a different buyer for rat tails. Different buyers. Six of each.', 'Pleasure doing business. Come and see what\'s on the tables.', { xpf: 0.3, glim: 700 });
SQ('s_holt', 'holt', 'Thorns on the Road', 19, [{ kill: 'thornling', n: 15 }], 'Thornlings have taken root all along the east road. Clear fifteen of them before they spread.', 'The carts are moving again. Thank you.', { xpf: 0.3, glim: 600, items: [['white_potion', 5]] });
SQ('s_holt2', 'holt', 'Moths at the Lanterns', 19, [{ item: 'moth_wing', n: 10 }], 'Lantern moths crowd the road lamps and choke the light. Bring me ten wings as proof you\'ve thinned them.', 'The lamps are brighter already.', { xpf: 0.3, glim: 600, items: [['scroll_steady', 3]] }, ['s_holt']);
SQ('s_fennick', 'fennick', 'Elder Seeds', 14, [{ item: 'seed_husk', n: 15 }], 'The elder sproutlings in Mossy Deep and the Oak Crown carry the old oak\'s seeds. Bring me fifteen husks. I\'ll try to grow a new oak.', 'They\'re alive. Barely. It\'s a start.', { xpf: 0.3, glim: 300, items: [['orange_potion', 5]] });
SQ('s_brakka', 'brakka', 'Ember Shells', 18, [{ item: 'ember_shell', n: 8 }], 'The ember beetles up on the ledge carry shells hot enough to forge with. Eight of them.', 'Still warm! Good work.', { xpf: 0.3, glim: 500, items: [['scroll_steady', 2]] });
SQ('s_quill', 'quill', 'Lost Pages', 15, [{ item: 'torn_page', n: 10 }], 'The ink pages in the Drowned Stacks used to be our best atlas. Bring back ten pages, gently.', 'This one\'s a map of the tower. Most of it is blank.', { xpf: 0.3, glim: 400, items: [['mana_draught', 5]] });
SQ('s_quill2', 'quill', 'Moon Dust', 18, [{ item: 'moon_dust', n: 8 }], 'Moonmoths shed dust that glows when it\'s near the Hush. Eight pinches, for my instruments.', 'It glows. Faintly. Everywhere.', { xpf: 0.3, glim: 500, items: [['scroll_steady', 2]] }, ['s_quill']);
SQ('s_bry', 'bry', 'Bilge Duty', 12, [{ kill: 'bilgecrab', n: 12 }], 'The crabs under the pier are getting bold. Twelve of them, and the stores are safe for a while.', 'Quiet below decks. Lovely.', { xpf: 0.3, glim: 300, items: [['orange_potion', 5]] });
SQ('s_bry2', 'bry', 'Barnacles', 17, [{ item: 'barnacle', n: 8 }], 'Barnacle plates from the brutes on the reef make the best hull patches. Eight of them.', 'The ship will float another year.', { xpf: 0.3, glim: 500, items: [['white_potion', 3]] }, ['s_bry']);
SQ('s_fen', 'fen', 'Sick Water', 15, [{ item: 'pond_gel', n: 10 }], 'I\'m trying to work out what\'s making the pond sick. Bring me ten blobs of pond gel.', 'Grey threads in every one. The Hush is in the water.', { xpf: 0.3, glim: 400, items: [['orange_potion', 5]] });
SQ('s_grove', 'grove_spirit', 'The Grove Remembers', 14, [{ kill: 'kingcap', n: 1 }], 'The great cap that rules the oak\'s crown is old and proud. Humble it, and we will give you something we have kept for a long time.', 'Good. Take this. It cleans away mistakes.', { xpf: 0.4, items: [['clean_slate', 1], ['scroll_bold', 1]] });
SQ('s_ashwin', 'root_keeper', 'Ash and Bark', 20, [{ item: 'hush_ash', n: 8 }, { item: 'bark_plate', n: 6 }], 'The Hush wisps leave ash, and the root knights wear bark plate. With both, I can patch the root lanterns. Eight ash, six plates.', 'The roots will hold a while longer.', { xpf: 0.3, glim: 800, items: [['scroll_bold', 1]] });

// lanterns relit for "Snuffed", and where they stand
const SNUFF_LANTERNS = { h4: 'snuff_h4', c4: 'snuff_c4', l4: 'snuff_l4', s4: 'snuff_s4' };

// =====================================================================
//  crafting: turn monster materials into gear, potions and inscriptions
//  Crafting never fails. Crafted equipment is always at least Fine, and
//  sometimes Rare, so it is the dependable way to gear up now that
//  equipment drops are scarce.
// =====================================================================
const STATIONS = {
  forge: { name: 'Forge', blurb: 'Weapons and armour. Always Fine quality, sometimes Rare.' },
  kitchen: { name: 'Kitchen', blurb: 'Potions in batches, cheaper than buying them.' },
  scribe: { name: 'Scribe\'s desk', blurb: 'Upgrade inscriptions, and the rare Clean Slate.' },
  lanterns: { name: 'Lantern bench', blurb: 'Hand-lanterns and lantern oil for the dark of floor 2.' }
};
const RECIPES = [];
function R(station, out, n, needs, glim, lvl, extra) { RECIPES.push(Object.assign({ id: station + ':' + out, station, out, n, needs, glim, lvl }, extra || {})); }
// armour tiers 2-4 (levels 10, 15, 20): each slot asks for materials from different regions, so crafting a full set means travelling
const ARMOUR_MATS = {
  2: ['shroom_cap', 'beetle_shell', 'wisp_essence', 'rat_tail', 'seed_husk'],
  3: ['boar_tusk', 'torn_page', 'bilge_claw', 'pond_gel', 'golem_core'],
  4: ['moth_wing', 'thorn_barb', 'ember_shell', 'moon_dust', 'barnacle']
};
['hat', 'top', 'bottom', 'shoes', 'gloves'].forEach((slot, i) => {
  for (const t of [2, 3, 4]) {
    const m = ARMOUR_MATS[t], a = m[i], b = m[(i + 2) % 5];
    R('forge', slot + '_' + t, 1, [[a, 4 + t], [b, 2 + t]], [0, 0, 120, 320, 700][t], ARMOUR_TIERS[t].lvl);
  }
});
const WEAPON_MATS = {
  vanguard: [[['beetle_shell', 12], ['golem_core', 3]], [['ember_shell', 10], ['golem_core', 8]]],
  arcanist: [[['wisp_essence', 12], ['torn_page', 4]], [['moon_dust', 10], ['torn_page', 10]]],
  ranger: [[['boar_tusk', 10], ['shroom_cap', 8]], [['boar_tusk', 15], ['thorn_barb', 6]]],
  shade: [[['rat_tail', 12], ['bilge_claw', 6]], [['barnacle', 8], ['brine_tail', 10]]]
};
for (const c in WEAPON_MATS) { R('forge', c + '_w1', 1, WEAPON_MATS[c][0], 500, 15); R('forge', c + '_w2', 1, WEAPON_MATS[c][1], 1200, 20); }
R('kitchen', 'red_potion', 5, [['slime_gel', 3]], 20, 1);
R('kitchen', 'blue_potion', 5, [['wisp_essence', 2]], 40, 8);
R('kitchen', 'orange_potion', 5, [['pond_gel', 2], ['shroom_cap', 2]], 60, 10);
R('kitchen', 'white_potion', 5, [['moth_wing', 2], ['spore_sac', 2]], 150, 18);
R('kitchen', 'mana_draught', 5, [['moon_dust', 2], ['wisp_essence', 3]], 110, 15);
R('kitchen', 'return_wick', 3, [['seed_husk', 4], ['slime_gel', 2]], 30, 1);
R('kitchen', 'lantern_tonic', 1, [['moon_dust', 3], ['hush_ash', 2]], 200, 20);
R('scribe', 'scroll_steady', 1, [['torn_page', 3], ['root_knot', 1]], 80, 12);
R('scribe', 'scroll_bold', 1, [['torn_page', 6], ['hush_ash', 3], ['golem_core', 2]], 600, 18);
R('scribe', 'clean_slate', 1, [['bark_plate', 5], ['moon_dust', 5], ['hush_ash', 5]], 2000, 20);

function canCraft(r) { return S.glim >= r.glim && r.needs.every(([id, n]) => countItem(id) >= n); }
function craft(id) {
  const r = RECIPES.find(x => x.id === id); if (!r || !canCraft(r)) return;
  for (const [it, n] of r.needs) removeItem(it, n);
  S.glim -= r.glim;
  if (EQUIP[r.out]) {
    const grade = Math.random() < 0.15 ? 'rare' : 'fine';
    addItem(r.out, 1, false, grade);
    toast(grade === 'rare' ? 'RARE CRAFT!' : 'CRAFTED', grade === 'rare' ? '#ff77a8' : '#a7f070', idef(r.out).name.toUpperCase());
  } else { addItem(r.out, r.n, false); toast('CRAFTED', '#a7f070', (r.n > 1 ? r.n + ' X ' : '') + idef(r.out).name.toUpperCase()); }
  sfx.equip(); save();
}

// =====================================================================
//  floor 2, first half: the Gloaming (levels 21-30)
//  Emberwick, the Lamplighters' Hall and Trial, Gloamwood, Candlewick,
//  hand-lanterns and darkness, companions, second job
// =====================================================================
const F1_QUESTS = new Set(Object.keys(QUESTS));   // everything defined before this file is floor 1
THEMES.gloam = { sky: [[0, '#05060f'], [0.4, '#0d1430'], [0.75, '#1c2650'], [1, '#2c3868']], stars: true,
  sun: { x: 0.2, y: 0.2, halo: 0x8090d0, core: 0xe0e8ff, moon: true }, tower: true, dark: true,
  far: { body: '#151c38', cap: '#1a2242', rim: '#5a6aa8', haze: 'rgba(40,50,100,0.6)', trees: true }, mid: { body: '#0b1026', cap: '#0e1430', rim: '#4a5a98', haze: 'rgba(30,40,80,0.3)', trees: true },
  cloud: ['20,26,60', '60,70,130'], ambient: 0x14182c, fg: '#03040a', rays: 0, mist: 0x8090c0,
  soil: { top: '#4a7a6a', grass: '#2c5a50', edge: '#1a3a3a', dirt: '#2e2a3a', deep: '#221e2c', speck: '#14121c', stone: '#3a4a6a' }, decor: 'trees' };
THEMES.ember = { sky: [[0, '#140c1e'], [0.4, '#3a1c3a'], [0.7, '#8a3a40'], [1, '#d87040']], stars: true,
  sun: { x: 0.8, y: 0.85, halo: 0xff6030, core: 0xffd0a0 }, tower: true,
  far: { body: '#3a1e34', cap: '#4a2840', rim: '#ff9060', haze: 'rgba(200,80,60,0.5)' }, mid: { body: '#22101e', cap: '#2c1628', rim: '#ff7a40', haze: 'rgba(160,60,40,0.3)' },
  cloud: ['60,30,60', '220,110,70'], ambient: 0x8a6a70, fg: '#0c0508', rays: 0xff9060, mist: 0xffc8a0,
  soil: { top: '#8a7a6a', grass: '#5a4a3e', edge: '#3a2a22', dirt: '#4a3428', deep: '#3a281e', speck: '#22160e', stone: '#6b5a4a' }, decor: 'meadow', wood: true };
THEMES.canopy = Object.assign({}, THEMES.gloam, { ambient: 0x1a1e34, decor: 'trees', soil: { top: '#8f563b', grass: '#6b4a32', edge: '#3b2a20', dirt: '#5d3a26', deep: '#4a2e1e', speck: '#2a1c14', stone: '#4a4a6a' } });

// ---------------------------------------------------------------- items, lanterns, equipment
Object.assign(ITEMS, {
  lantern_oil: { name: 'Lantern Oil', type: 'use', icon: 'oil', col: '#ffcd75', oil: 100, price: 45, desc: 'Refills your hand-lantern completely.' },
  trial_token: { name: 'Trial Token', type: 'etc', icon: 'core', col: '#ffcd75', desc: 'Earned in the Lamplighters\' Trial. Spend them with Marshal Tove.' },
  dark_marble: { name: 'Dark Marble', type: 'etc', icon: 'core', col: '#333c57', quest: true },
  light_shard: { name: 'Light Shard', type: 'etc', icon: 'spark', col: '#fff6c9', quest: true },
  gloom_gel: { name: 'Gloom Gel', type: 'etc', icon: 'gel', col: '#5f3c8a', price: 34 },
  night_spore: { name: 'Night Spore', type: 'etc', icon: 'cap', col: '#29366f', price: 36 },
  night_hide: { name: 'Night Hide', type: 'etc', icon: 'shell', col: '#1a1c2c', price: 40 },
  gloam_essence: { name: 'Gloam Essence', type: 'etc', icon: 'spark', col: '#b26ef0', price: 42 },
  hound_fang: { name: 'Hound Fang', type: 'etc', icon: 'tusk', col: '#94b0c2', price: 46 },
  candle_wax: { name: 'Candle Wax', type: 'etc', icon: 'gel', col: '#fff6c9', price: 44 },
  bark_heart: { name: 'Bark Heart', type: 'etc', icon: 'core', col: '#38b764', price: 48 },
  thorn_ink: { name: 'Thorn Ink', type: 'etc', icon: 'oil', col: '#333c57', price: 50 },
  owl_feather: { name: 'Owl Feather', type: 'etc', icon: 'wing', col: '#c28569', price: 52 },
  mossy_core: { name: 'Mossy Core', type: 'etc', icon: 'core', col: '#257179', price: 60 }
});
// hand-lanterns: their own slot. Radius is how far you can see in the dark; oil is how long it lasts.
const LANTERNS = [['tin_lantern', 'Tin Lantern', 21, 70, 100, 0], ['brass_lantern', 'Brass Lantern', 24, 90, 140, 3], ['emberglass_lantern', 'Emberglass Lantern', 27, 110, 180, 6], ['starlight_lantern', 'Starlight Lantern', 30, 135, 240, 10]];
for (const [id, name, lvl, radius, oil, def] of LANTERNS) eq(id, { name, slot: 'lantern', cls: null, lvl, def, radius, oil, icon: 'oil', col: lvl >= 30 ? '#73eff7' : lvl >= 27 ? '#ef7d57' : lvl >= 24 ? '#ffcd75' : '#a0a7b8', slots: 2, price: 0, desc: 'Light radius ' + radius + ', oil ' + oil + '.' });
SLOT_ORDER.push('lantern'); SLOT_NAMES.lantern = 'Lantern';
ARMOUR_TIERS.push({ lvl: 25, tag: 'Gloamweave', col: '#5f3c8a' }, { lvl: 30, tag: 'Emberglass', col: '#ef7d57' });
[5, 6].forEach(ti => {
  const t = ARMOUR_TIERS[ti];
  for (const slot in ARMOUR_SLOTS) {
    const S_ = ARMOUR_SLOTS[slot], base = S_.def[4], step = { hat: 5, top: 6, bottom: 5, shoes: 3, gloves: 3 }[slot];
    eq(slot + '_' + ti, { name: t.tag + ' ' + S_.names, slot, cls: null, lvl: t.lvl, def: base + step * (ti - 4), att: S_.att ? 4 + (ti - 4) * 2 : 0, speed: S_.speed ? 4 + (ti - 4) : 0, icon: S_.icon, col: t.col, price: ti === 5 ? 2600 : 0 });
  }
});
const F2_WEAPONS = { vanguard: ['Gloamsteel Blade', 'Emberglass Greatsword'], arcanist: ['Nightwood Staff', 'Emberglass Staff'], ranger: ['Gloamyew Bow', 'Emberglass Bow'], shade: ['Gloam Knives', 'Emberglass Knives'] };
for (const c in F2_WEAPONS) { eq(c + '_w4', { name: F2_WEAPONS[c][0], slot: 'weapon', cls: c, lvl: 25, att: 64, icon: WEAPON_LINES[c].icon, col: '#5f3c8a', price: 4200 }); eq(c + '_w5', { name: F2_WEAPONS[c][1], slot: 'weapon', cls: c, lvl: 30, att: 78, icon: WEAPON_LINES[c].icon, col: '#ef7d57', price: 0 }); }
// the Lamplighter's Oath set, bought with Trial Tokens
const OATH = { hat: 'Oath Hood', top: 'Oath Coat', bottom: 'Oath Leggings', shoes: 'Oath Boots', gloves: 'Oath Gloves' };
for (const slot in OATH) eq('oath_' + slot, { name: OATH[slot], slot, cls: null, lvl: 25, def: ARMOUR_SLOTS[slot].def[4] + 7, att: slot === 'gloves' ? 8 : 0, hp: 40, mp: 20, icon: ARMOUR_SLOTS[slot].icon, col: '#fff6c9', price: 0, rare: true });

// ---------------------------------------------------------------- monsters
mon('gloomslime', { name: 'Gloom Slime', base: 'slime', pal: { C: '#5f3c8a', G: '#3b2457', w: '#73eff7' }, lvl: 21, speed: 24, drops: [['gloom_gel', 0.5]], glow: 0xb26ef0, family: 'slime' });
mon('shadecap', { name: 'Shadecap', base: 'cap', pal: { R: '#29366f', w: '#73eff7', Y: '#94b0c2' }, lvl: 22, ai: 'hop', speed: 32, drops: [['night_spore', 0.5]], glow: 0x41a6f6, family: 'cap' });
mon('nightboar', { name: 'Nightboar', base: 'boar', pal: { N: '#1a1c2c', n: '#333c57', w: '#ffcd75' }, lvl: 23, ai: 'charge', speed: 34, def: 6, drops: [['night_hide', 0.45]], family: 'boar' });
mon('gloamwisp', { name: 'Gloamwisp', base: 'wisp', pal: { c: '#b26ef0', w: '#f4f4f4' }, lvl: 24, ai: 'float', speed: 28, drops: [['gloam_essence', 0.45]], glow: 0xb26ef0, family: 'wisp' });
mon('hound', { name: 'Hush Hound', base: 'boar', pal: { N: '#566c86', n: '#94b0c2', w: '#e43b44' }, lvl: 25, ai: 'lurk', speed: 40, def: 6, drops: [['hound_fang', 0.45]], family: 'boar' });
mon('candlemoth', { name: 'Candlemoth', base: 'moth', pal: { y: '#ef7d57', Y: '#fff6c9' }, lvl: 26, ai: 'float', speed: 32, drops: [['candle_wax', 0.45]], glow: 0xffa040, family: 'moth' });
mon('barkling', { name: 'Barkling', base: 'sprout', pal: { y: '#3b2a20', n: '#1a1c2c', g: '#257179', l: '#38b764' }, lvl: 27, speed: 34, scale: 1.4, hpMult: 1.3, def: 7, drops: [['bark_heart', 0.45]], family: 'sprout' });
mon('thornshade', { name: 'Thornshade', base: 'thorn', pal: { g: '#3b2457', G: '#1a1c2c' }, lvl: 28, ai: 'shoot', shot: { speed: 120, col: 0xb26ef0, every: 2.0, range: 180 }, def: 6, drops: [['thorn_ink', 0.45]], family: 'thorn' });
mon('owl', { name: 'Hollow Owl', base: 'moth', pal: { y: '#8f563b', Y: '#ffcd75', k: '#1a1c2c' }, lvl: 29, ai: 'float', speed: 36, scale: 1.3, drops: [['owl_feather', 0.45]], family: 'moth' });
mon('gloamgolem', { name: 'Gloam Golem', base: 'golem', pal: { a: '#2c5a50', A: '#1a3a3a', y: '#b26ef0' }, lvl: 30, speed: 18, hpMult: 1.6, dmgMult: 1.3, xpMult: 1.5, def: 10, drops: [['mossy_core', 0.45]], family: 'golem' });
mon('lanternjaw', { name: 'Old Lanternjaw', base: 'boar', pal: { N: '#1a1c2c', n: '#5d3a26', w: '#ffcd75' }, lvl: 26, ai: 'charge', scale: 2.4, hpMult: 12, xpMult: 6, def: 10, speed: 30, rare: 'gloamwood', coins: [14, 14], drops: [['brass_lantern', 0.4], ['scroll_bold', 0.4], ['lantern_oil', 1]] });
mon('mothermoth', { name: 'Mother Moth', base: 'moth', pal: { y: '#ff77a8', Y: '#fff6c9' }, lvl: 29, ai: 'float', scale: 2.6, hpMult: 12, xpMult: 6, speed: 24, rare: 'candlewick', coins: [16, 16], drops: [['emberglass_lantern', 0.4], ['scroll_bold', 0.4], ['lantern_tonic', 1]] });
mon('shardmoth', { name: 'Shard Moth', base: 'moth', pal: { y: '#fff6c9', Y: '#f4f4f4' }, lvl: 25, ai: 'float', speed: 30, drops: [], coins: [0, 0], glow: 0xfff6c9, xpMult: 0.5, family: 'moth' });
mon('trialwarden', { name: 'The Trial Warden', base: 'golem', pal: { a: '#c79a4a', A: '#8a6a2a', y: '#fff6c9' }, lvl: 27, speed: 20, scale: 1.8, hpMult: 14, dmgMult: 1.3, xpMult: 10, def: 10, coins: [0, 0], drops: [] });
mon('marblewraith', { name: 'Marble Wraith', base: 'wisp', pal: { c: '#566c86', w: '#1a1c2c' }, lvl: 30, ai: 'float', speed: 26, drops: [], coins: [0, 0], xpMult: 0.3, glow: 0x94b0c2, family: 'wisp' });
for (const id of ['gloomslime', 'shadecap', 'nightboar', 'gloamwisp', 'hound', 'candlemoth', 'barkling', 'thornshade', 'owl', 'gloamgolem']) {
  const d = MON[id];
  eq('relic_' + id, { name: 'Little ' + d.name, slot: 'relic', cls: null, lvl: Math.max(1, d.lvl - 2), att: 1 + Math.floor(d.lvl / 6), def: 2 + Math.floor(d.lvl / 3), hp: d.lvl * 5, mainStat: 2 + Math.floor(d.lvl / 4), icon: 'mon:' + id, slots: 3, relic: true, rare: true, price: 0, desc: 'Ultra rare. A tiny ' + d.name + ' rides on your head.' });
}

// ---------------------------------------------------------------- maps
Object.assign(MAPS, {
  e1: { name: 'Emberwick', area: 'The Gloaming', floor: 2, theme: 'ember', w: 1400, h: 520, kind: 'town', tiers: 1, npcs: [['corrin', 300], ['ida', 520], ['hobb', 760], ['sella', 980], ['odile2', 1180]], travel: 640, town: 'e1' },
  e2: { name: 'Lamplighters\' Hall', area: 'The Gloaming', floor: 2, theme: 'ember', w: 900, h: 480, kind: 'town', tiers: 1, npcs: [['tove', 450]], town: 'e1' },
  g1: { name: 'Gloamwood Edge', area: 'Gloamwood', floor: 2, theme: 'gloam', w: 1400, h: 560, tiers: 2, mobs: [['gloomslime', 6], ['shadecap', 2]], town: 'e1' },
  g2: { name: 'Lantern Ford', area: 'Gloamwood', floor: 2, theme: 'gloam', w: 1500, h: 640, tiers: 3, mobs: [['shadecap', 5], ['nightboar', 3]], town: 'e1' },
  g3: { name: 'Briarway', area: 'Gloamwood', floor: 2, theme: 'gloam', w: 1500, h: 560, tiers: 2, mobs: [['nightboar', 5], ['gloamwisp', 3]], town: 'e1' },
  g4: { name: 'Hushfall Glade', area: 'Gloamwood', floor: 2, theme: 'gloam', w: 1400, h: 640, tiers: 3, mobs: [['gloamwisp', 4], ['hound', 4]], town: 'e1' },
  g5: { name: 'The Black Pines', area: 'Gloamwood', floor: 2, theme: 'gloam', w: 1600, h: 640, tiers: 3, mobs: [['hound', 5], ['candlemoth', 3]], town: 'e1', rare: 'lanternjaw' },
  g6: { name: 'Old Lamp Road', area: 'Gloamwood', floor: 2, theme: 'gloam', w: 1600, h: 560, tiers: 2, mobs: [['candlemoth', 5], ['barkling', 3]], town: 'e1' },
  g7: { name: 'The Rope Lift', area: 'Gloamwood', floor: 2, theme: 'canopy', w: 760, h: 1500, style: 'vertical', tiers: 9, mobs: [['barkling', 5], ['candlemoth', 3]], town: 'e1' },
  w1: { name: 'Candlewick', area: 'Candlewick', floor: 2, theme: 'ember', w: 1100, h: 520, kind: 'town', tiers: 1, npcs: [['mael', 320], ['aba', 560], ['wick_shop', 800]], travel: 440, town: 'w1' },
  w2: { name: 'Canopy Walk', area: 'Candlewick', floor: 2, theme: 'canopy', w: 1500, h: 640, tiers: 3, wood: true, mobs: [['thornshade', 4], ['barkling', 4]], town: 'w1' },
  w3: { name: 'Owl Hollow', area: 'Candlewick', floor: 2, theme: 'canopy', w: 1500, h: 640, tiers: 3, wood: true, mobs: [['owl', 5], ['thornshade', 3]], town: 'w1' },
  w4: { name: 'The Hanging Lanterns', area: 'Candlewick', floor: 2, theme: 'canopy', w: 1400, h: 720, tiers: 4, wood: true, mobs: [['owl', 4], ['gloamgolem', 4]], town: 'w1', rare: 'mothermoth' },
  tr: { name: 'The Lamplighters\' Trial', area: 'Lamplighters\' Hall', floor: 2, theme: 'ember', w: 1100, h: 560, kind: 'trial', fixed: 'trial', town: 'e2' },
  jt: { name: 'Trial of the Second Lantern', area: 'Candlewick', floor: 2, theme: 'gloam', w: 1300, h: 560, tiers: 2, kind: 'jobtrial', mobs: [['marblewraith', 4]], town: 'w1' }
});
for (const id in MAPS) MAPS[id].id = id;
TRAVEL_POINTS.push('e1', 'w1');
MAPS.stair.npcs = [['stair_odile', 360]];
LINKS.push(['stair', 'r', 'e1', 'l'], ['e1', 'd@860', 'e2', 'd@120', 'Lamplighters\' Hall'], ['e2', 'd@760', 'tr', 'l', 'The Trial'],
  ['e1', 'r', 'g1', 'l'], ['g1', 'r', 'g2', 'l'], ['g2', 'r', 'g3', 'l'], ['g3', 'r', 'g4', 'l'], ['g4', 'r', 'g5', 'l'], ['g5', 'r', 'g6', 'l'], ['g6', 'r', 'g7', 'l'],
  ['g7', 'tr', 'w1', 'l'], ['w1', 'r', 'w2', 'l'], ['w2', 'r', 'w3', 'l'], ['w3', 'r', 'w4', 'l'], ['w1', 'd@980', 'jt', 'l', 'Trial of the Second Lantern']);
Object.assign(GATES, {
  'stair>e1': () => S.flags.gatewarden ? null : 'The stair is sealed.',
  'e2>tr': () => S.lvl < 24 ? 'Marshal Tove: "Level 24 first. The Trial is no place to learn the basics."' : !questActiveOrDone('n4') ? 'Marshal Tove hasn\'t signed you up for the Trial yet.' : null,
  'tr>e2': null,
  'w1>jt': () => S.lvl < 30 ? 'Mael: "At level 30, not before."' : S.spec ? 'You have already passed the Trial of the Second Lantern.' : !questActive('n8') ? 'Mael has to send you in.' : null,
  'e1>g1': () => S.worn.lantern ? null : 'It\'s pitch black past the gate. Corrin won\'t let you through without a hand-lantern.'
});
// a few lantern posts that start dark, relit for the first main quest
const F2_POSTS = { g1: 'post_g1', g2: 'post_g2', g3: 'post_g3' };

// ---------------------------------------------------------------- people and quests
Object.assign(NPCS, {
  odile2: { name: 'Odile', look: 'odile', role: 'Guildmistress, a long way from home', lines: ['I keep forgetting to be afraid. That\'s the Hush, I suppose. Or courage. Hard to tell.'] },
  corrin: { name: 'Lampwarden Corrin', look: 'guard', role: 'Emberwick watch', lines: ['Every lantern on this floor is a candle in a storm. We keep the ones we can.'] },
  ida: { name: 'Ida', look: 'baker', role: 'Lantern-maker', craft: 'lanterns', shop: ['lantern_oil'], lines: ['Brighter lantern, longer oil, longer life. That\'s the whole trade.'] },
  hobb: { name: 'Hobb', look: 'smith', role: 'Smith', craft: 'forge', shop: ['vanguard_w4', 'arcanist_w4', 'ranger_w4', 'shade_w4', 'hat_5', 'top_5', 'bottom_5', 'shoes_5', 'gloves_5', 'scroll_steady'], lines: ['Gloamsteel takes an edge and keeps it. Like the people here.'] },
  sella: { name: 'Sella', look: 'merchant', role: 'Emberwick stores', shop: ['orange_potion', 'white_potion', 'mana_draught', 'lantern_oil', 'return_wick'], lines: ['Oil, potions, wicks. Everything that keeps you alive out there.'] },
  tove: { name: 'Marshal Tove', look: 'guard', role: 'Lamplighters\' Hall', companions: true, tokens: true, lines: ['Nobody fights the dark alone in my Hall. Pick your companions.'] },
  mael: { name: 'Mael', look: 'sage', role: 'Teacher of the second lantern', lines: ['Your first master taught you how. I teach you which way.'] },
  aba: { name: 'Wick-mother Aba', look: 'hermit', role: 'Candlewick elder', lines: ['We live in the canopy because the dark lives on the ground.'] },
  wick_shop: { name: 'Candlewick Stores', look: 'farmer', role: 'Canopy supplies', shop: ['white_potion', 'mana_draught', 'lantern_oil', 'return_wick', 'hat_5', 'top_5', 'bottom_5', 'shoes_5', 'gloves_5'], lines: ['Everything up here came up on a rope.'] }
});
Q('n1', { main: true, giver: 'stair_odile', to: 'corrin', name: 'The Gloaming', lvl: 21, pre: ['m12'],
  text: 'Above the stair is Emberwick, the last bright town on the second floor. Find Lampwarden Corrin. Whoever snuffed our lanterns came through here.',
  done: 'Odile sent you? Then you\'ll want this. Nobody walks the Gloaming without a lantern of their own.',
  goal: [{ talk: 'corrin' }], reward: { xpf: 0.3, items: [['tin_lantern', 1], ['lantern_oil', 5]] } });
Q('n2', { main: true, giver: 'corrin', name: 'Carry the Light', lvl: 21, pre: ['n1'],
  text: 'Equip your lantern and step past the gate. Three posts along the edge of Gloamwood went dark: one each in Gloamwood Edge, Lantern Ford and Briarway. Relight them. Touch any lit post to refill your oil.',
  done: 'Three posts burning. That road stays open another week.',
  goal: [{ flag: 'post_g1', label: 'Relight: Gloamwood Edge' }, { flag: 'post_g2', label: 'Relight: Lantern Ford' }, { flag: 'post_g3', label: 'Relight: Briarway' }], reward: { xpf: 0.5, glim: 900, items: [['lantern_oil', 5]] } });
Q('n3', { main: true, giver: 'corrin', to: 'tove', name: 'The Lamplighters\' Hall', lvl: 22, pre: ['n2'],
  text: 'You fight alone. That\'s brave, and on this floor it\'s foolish. Marshal Tove in the Lamplighters\' Hall will lend you companions.',
  done: 'Corrin sent you. Good. Take your pick: two companions, any classes but your own. Or go alone, if you must, and hit harder for it.',
  goal: [{ talk: 'tove' }], reward: { xpf: 0.2, glim: 300 } });
Q('n4', { main: true, giver: 'tove', name: 'The Lamplighters\' Trial', lvl: 24, pre: ['n3'],
  text: 'Every lamplighter passes the Trial: gather the light, read the lanterns, hold the flame, and face the Warden. The door is at the back of the Hall. Fifteen minutes. Don\'t dawdle.',
  done: 'You passed. Here are your tokens. The Guild\'s records are yours to read now. Corrin will want to hear what\'s in them.',
  goal: [{ flag: 'trialDone', label: 'Pass the Lamplighters\' Trial' }], reward: { xpf: 0.5, glim: 1200 } });
Q('n5', { main: true, giver: 'tove', to: 'corrin', name: 'What the Records Say', lvl: 25, pre: ['n4'],
  text: 'The oldest record in the Hall is a single line: "The lanterns are not for seeing by. They are for keeping in." Take that to Corrin.',
  done: '"Keeping in." Keeping what in? Candlewick\'s teachers are older than the Guild. Mael might know.',
  goal: [{ talk: 'corrin' }], reward: { xpf: 0.25, glim: 400 } });
Q('n6', { main: true, giver: 'corrin', to: 'mael', name: 'The Road to Candlewick', lvl: 26, pre: ['n5'],
  text: 'Candlewick hangs in the canopy at the far end of Gloamwood, past the Old Lamp Road and up the Rope Lift. Find Mael.',
  done: 'Keeping in. Yes. Your Guild forgot. We didn\'t. Sit, and I\'ll tell you what the first climbers were afraid of.',
  goal: [{ talk: 'mael' }], reward: { xpf: 0.3, glim: 600 } });
Q('n7', { main: true, giver: 'mael', name: 'Lantern Thieves', lvl: 27, pre: ['n6'],
  text: 'The hounds aren\'t animals. They are the Hush, shaped like hunger. Someone taught them to carry off lanterns. Thin them out: 15 Hush Hounds.',
  done: 'Fewer lanterns stolen. And you\'re getting strong. Strong enough, soon, for the second lantern.',
  goal: [{ kill: 'hound', n: 15 }], reward: { xpf: 0.4, glim: 900, items: [['scroll_bold', 1]] } });
Q('n8', { main: true, giver: 'mael', name: 'The Second Lantern', lvl: 30, pre: ['n7'],
  text: 'At level 30 a lamplighter chooses which way to burn. Go through the door behind me. Gather 30 dark marbles from the wraiths before four minutes pass. Then come back and choose.',
  done: 'Thirty marbles, and you\'re still standing. Choose your way.',
  goal: [{ item: 'dark_marble', n: 30 }], reward: { xpf: 0.3, glim: 1000 }, spec: true });
SQ('n_ida', 'ida', 'Oil and Wick', 21, [{ item: 'gloom_gel', n: 10 }], 'Gloom gel burns slow and bright. Ten of them, and I\'ll pay you in oil.', 'This will keep a few lanterns burning.', { xpf: 0.3, glim: 300, items: [['lantern_oil', 8]] });
SQ('n_ida2', 'ida', 'A Brighter Flame', 24, [{ item: 'candle_wax', n: 6 }, { item: 'night_hide', n: 4 }], 'Bring me candlemoth wax and nightboar hide, and I\'ll show you how a brass lantern is made. After that you can make them yourself at my bench.', 'There. Brass, and twice the light. The recipe is yours.', { xpf: 0.3, items: [['brass_lantern', 1]] }, ['n_ida']);
SQ('n_hobb', 'hobb', 'Night Hide', 23, [{ item: 'night_hide', n: 8 }], 'Nightboar hide makes the best gloamweave. Eight, please.', 'Good hides. No holes.', { xpf: 0.3, glim: 500, items: [['scroll_steady', 2]] });
SQ('n_sella', 'sella', 'Moths at the Window', 26, [{ kill: 'candlemoth', n: 15 }], 'Candlemoths come for the lights and eat the wicks. Fifteen fewer, please.', 'I can see out of my own window again.', { xpf: 0.3, glim: 600, items: [['white_potion', 6]] });
SQ('n_corrin', 'corrin', 'Hounds at Night', 25, [{ kill: 'hound', n: 12 }], 'The hounds take a sentry a week. Twelve of them, before they take another.', 'The sentries thank you. So do I.', { xpf: 0.3, glim: 700, items: [['white_potion', 4]] });
SQ('n_tove', 'tove', 'Trial Regular', 25, [{ flag: 'trial3', label: 'Pass the Trial three times' }], 'Anyone can pass once. Pass it three times and I\'ll believe you weren\'t lucky.', 'Not luck, then. Take these.', { xpf: 0.4, items: [['clean_slate', 1], ['trial_token', 10]] }, ['n4']);
SQ('n_aba', 'aba', 'Owl Feathers', 28, [{ item: 'owl_feather', n: 10 }], 'The owls nest in our lanterns. Their feathers make fine fletching. Ten.', 'Soft as smoke. Thank you.', { xpf: 0.3, glim: 800, items: [['scroll_steady', 3]] });
SQ('n_aba2', 'aba', 'Bark Hearts', 28, [{ item: 'bark_heart', n: 8 }], 'The barklings are what\'s left of trees the Hush got to. Their hearts still burn. Eight.', 'We\'ll plant them in the canopy. Something might grow.', { xpf: 0.3, glim: 800, items: [['lantern_tonic', 2]] });
SQ('n_mother', 'aba', 'The Mother of Moths', 29, [{ kill: 'mothermoth', n: 1 }], 'A great pink moth haunts the Hanging Lanterns. She dims a lantern every time she lands. Drive her off.', 'The lanterns are steadier already.', { xpf: 0.4, items: [['scroll_bold', 1], ['clean_slate', 1]] });
SQ('n_jaw', 'corrin', 'Old Lanternjaw', 26, [{ kill: 'lanternjaw', n: 1 }], 'A huge boar carries a lantern in its jaws through the Black Pines. That lantern belonged to my brother.', 'Brother\'s lantern. Thank you. Keep the bounty.', { xpf: 0.4, glim: 1500 });

// ---------------------------------------------------------------- crafting: floor 2
R('lanterns', 'lantern_oil', 3, [['gloom_gel', 2]], 40, 21);
R('lanterns', 'brass_lantern', 1, [['candle_wax', 6], ['night_hide', 4]], 800, 24, { after: 'n_ida2' });
R('lanterns', 'emberglass_lantern', 1, [['candle_wax', 10], ['gloam_essence', 8], ['bark_heart', 4]], 2000, 27, { after: 'n_ida2' });
R('lanterns', 'starlight_lantern', 1, [['owl_feather', 10], ['mossy_core', 6], ['gloam_essence', 10]], 4000, 30, { after: 'n_ida2' });
const F2_ARMOUR_MATS = { 5: ['gloom_gel', 'night_spore', 'night_hide', 'gloam_essence', 'hound_fang'], 6: ['candle_wax', 'bark_heart', 'thorn_ink', 'owl_feather', 'mossy_core'] };
['hat', 'top', 'bottom', 'shoes', 'gloves'].forEach((slot, i) => { for (const t of [5, 6]) { const m = F2_ARMOUR_MATS[t]; R('forge', slot + '_' + t, 1, [[m[i], 6 + t], [m[(i + 2) % 5], 3 + t]], t === 5 ? 1200 : 2400, ARMOUR_TIERS[t].lvl); } });
const F2_WMATS = { vanguard: ['night_hide', 'mossy_core'], arcanist: ['gloam_essence', 'owl_feather'], ranger: ['hound_fang', 'owl_feather'], shade: ['night_spore', 'thorn_ink'] };
for (const c in F2_WMATS) { R('forge', c + '_w4', 1, [[F2_WMATS[c][0], 14], ['gloom_gel', 8]], 2200, 25); R('forge', c + '_w5', 1, [[F2_WMATS[c][1], 12], ['bark_heart', 8], ['mossy_core', 4]], 4800, 30); }
R('kitchen', 'white_potion', 5, [['gloom_gel', 3], ['night_spore', 2]], 120, 21);
// Trial Token prices at Marshal Tove's counter
const TOKEN_SHOP = [['oath_hat', 12], ['oath_top', 16], ['oath_bottom', 14], ['oath_shoes', 10], ['oath_gloves', 12], ['scroll_bold', 6], ['clean_slate', 20], ['lantern_tonic', 3]];

// =====================================================================
//  floor 2, second half: the Gloaming (levels 30-40)
//  The Long Descent, Mirefold and the Mire, the Weeping Caves and Mother Gloam,
//  the Ashen Orchard and the Cinder Stag, Deep Gloamwood and Wren,
//  the Sunken Belfry and the Bellwether. Coloured flames.
// =====================================================================
THEMES.mire = Object.assign({}, THEMES.gloam, { decor: 'thorns', sky: [[0, '#050a0c'], [0.5, '#0c1c1e'], [1, '#1e3a36']], ambient: 0x121c1e, mist: 0x70a090,
  far: { body: '#10201e', cap: '#142a26', rim: '#4a8a7a', haze: 'rgba(40,90,80,0.55)' }, mid: { body: '#081412', cap: '#0c1a18', rim: '#3a7a6a', haze: 'rgba(30,70,60,0.3)' },
  soil: { top: '#4a6a4a', grass: '#2c4a3a', edge: '#1a2a24', dirt: '#2a2a24', deep: '#1e1e1a', speck: '#121410', stone: '#3a4a4a' } });
THEMES.weep = Object.assign({}, THEMES.gloam, { sky: [[0, '#040406'], [1, '#0e0c18']], stars: false, ambient: 0x0e0c16, cave: true, mist: 0x6a6090,
  far: { body: '#0c0a14', cap: '#100e1a', rim: '#3a3460', haze: 'rgba(30,26,60,0.5)' }, mid: { body: '#08060e', cap: '#0a0812', rim: '#2e2a50', haze: 'rgba(20,18,40,0.3)' },
  soil: { top: '#4a4660', grass: '#34304a', edge: '#221e30', dirt: '#26222e', deep: '#1c1824', speck: '#100e16', stone: '#3a3650' }, decor: 'glowshrooms' });
THEMES.ash = Object.assign({}, THEMES.gloam, { decor: 'trees', sky: [[0, '#0a0606'], [0.5, '#2a1414'], [1, '#4a2418']], ambient: 0x1e1412, mist: 0xa08070,
  far: { body: '#241414', cap: '#2e1a18', rim: '#c06040', haze: 'rgba(120,50,30,0.5)' }, mid: { body: '#160c0c', cap: '#1e1010', rim: '#a04a30', haze: 'rgba(90,40,24,0.3)' },
  soil: { top: '#6a5a50', grass: '#4a3e36', edge: '#2e2420', dirt: '#3a2c24', deep: '#2a1e18', speck: '#160e0a', stone: '#5a4a44' } });
THEMES.deep = Object.assign({}, THEMES.gloam, { ambient: 0x0c0e1e, sky: [[0, '#020208'], [0.6, '#0a0e22'], [1, '#141a38']] });
THEMES.belfry = Object.assign({}, THEMES.gloam, { sky: [[0, '#02060a'], [0.5, '#081a24'], [1, '#12303a']], stars: false, ambient: 0x101a20, cave: true, mist: 0x70a0b0, wood: true,
  far: { body: '#0a1a22', cap: '#0e222a', rim: '#4a8aa0', haze: 'rgba(40,90,110,0.5)' }, mid: { body: '#06121a', cap: '#08161e', rim: '#3a7a90', haze: 'rgba(30,70,90,0.3)' },
  soil: { top: '#5a6a6a', grass: '#3a4a4a', edge: '#222e30', dirt: '#2a3234', deep: '#1e2628', speck: '#101618', stone: '#4a5a60' }, decor: 'rocks' });
THEMES.mireTown = Object.assign({}, THEMES.mire, { dark: false, ambient: 0x2a3a3a });

// ---------------------------------------------------------------- items
Object.assign(ITEMS, {
  toad_slick: { name: 'Bog Slick', type: 'etc', icon: 'gel', col: '#4a7a4a', price: 52 },
  leech_oil: { name: 'Leech Oil', type: 'etc', icon: 'oil', col: '#5d3a26', price: 54 },
  reed_wisp: { name: 'Reedwisp', type: 'etc', icon: 'spark', col: '#a7f070', price: 56 },
  lurk_scale: { name: 'Lurk Scale', type: 'etc', icon: 'shell', col: '#2c5a50', price: 58 },
  drip_wing: { name: 'Dripwing', type: 'etc', icon: 'wing', col: '#566c86', price: 58 },
  glow_silk: { name: 'Glow Silk', type: 'etc', icon: 'wing', col: '#d8ff7a', price: 60 },
  cave_shell: { name: 'Caveback Shell', type: 'etc', icon: 'shell', col: '#3a3650', price: 60 },
  cinder: { name: 'Cinder', type: 'etc', icon: 'spark', col: '#ef7d57', price: 62 },
  ash_wood: { name: 'Ashwood', type: 'etc', icon: 'core', col: '#6a5a50', price: 64 },
  ember_feather: { name: 'Ember Feather', type: 'etc', icon: 'wing', col: '#e43b44', price: 66 },
  snuffer_hood: { name: 'Snuffer\'s Hood', type: 'etc', icon: 'hat', col: '#333c57', price: 70 },
  hush_mote: { name: 'Hush Mote', type: 'etc', icon: 'spark', col: '#b9b4cc', price: 70 },
  bell_shard: { name: 'Bell Shard', type: 'etc', icon: 'core', col: '#c79a4a', price: 74 },
  ringer_rope: { name: 'Bell Rope', type: 'etc', icon: 'oil', col: '#8f563b', price: 74 },
  clapper_core: { name: 'Clapper Core', type: 'etc', icon: 'core', col: '#a0a7b8', price: 80 },
  gloam_pearl: { name: 'Gloam Pearl', type: 'etc', icon: 'spark', col: '#b26ef0', price: 300, boss: true, desc: 'From Mother Gloam. Used for the blue flame and level 35 weapons.' },
  stag_ember: { name: 'Stag Ember', type: 'etc', icon: 'spark', col: '#ffcd75', price: 300, boss: true, desc: 'From the Cinder Stag. Used for level 35 armour.' },
  bell_tongue: { name: 'Bellwether\'s Tongue', type: 'etc', icon: 'core', col: '#c79a4a', price: 800, boss: true, desc: 'From the Bellwether. Ranks 8 to 10 of second-job skills.' },
  wrens_pack: { name: 'Abandoned Pack', type: 'etc', icon: 'top', col: '#8f563b', quest: true, desc: 'A lamplighter\'s pack. A name is sewn inside the flap: WREN.' },
  flame_blue: { name: 'Blue Flame', type: 'use', icon: 'spark', col: '#41a6f6', flame: 'blue', price: 0, desc: 'Burn it in your lantern to see hidden doors. Use again to put it out.' },
  flame_green: { name: 'Green Flame', type: 'use', icon: 'spark', col: '#38b764', flame: 'green', price: 0, desc: 'Burn it in your lantern to see the Mire\'s safe ground: bogs no longer drag or hurt you.' },
  flame_violet: { name: 'Violet Flame', type: 'use', icon: 'spark', col: '#b26ef0', flame: 'violet', price: 0, desc: 'Burn it in your lantern to see Wren\'s trail marks in Deep Gloamwood.' }
});

// level 35 (crafted) and level 40 (shop) gear
ARMOUR_TIERS.push({ lvl: 35, tag: 'Mireweave', col: '#2c5a50' }, { lvl: 40, tag: 'Bellbronze', col: '#c79a4a' });
[7, 8].forEach(ti => {
  const t = ARMOUR_TIERS[ti];
  for (const slot in ARMOUR_SLOTS) {
    const S_ = ARMOUR_SLOTS[slot], base = S_.def[4], step = { hat: 5, top: 6, bottom: 5, shoes: 3, gloves: 3 }[slot];
    eq(slot + '_' + ti, { name: t.tag + ' ' + S_.names, slot, cls: null, lvl: t.lvl, def: base + step * (ti - 4), att: S_.att ? 4 + (ti - 4) * 2 : 0, speed: S_.speed ? 4 + (ti - 4) : 0, icon: S_.icon, col: t.col, price: ti === 8 ? 9000 : 0 });
  }
});
const F2B_WEAPONS = { vanguard: ['Mirebrand', 'Bellbronze Greatsword'], arcanist: ['Gloamglass Staff', 'Bellbronze Staff'], ranger: ['Reedstring Bow', 'Bellbronze Bow'], shade: ['Leechfang Knives', 'Bellbronze Knives'] };
for (const c in F2B_WEAPONS) { eq(c + '_w6', { name: F2B_WEAPONS[c][0], slot: 'weapon', cls: c, lvl: 35, att: 92, icon: WEAPON_LINES[c].icon, col: '#2c5a50', price: 0 }); eq(c + '_w7', { name: F2B_WEAPONS[c][1], slot: 'weapon', cls: c, lvl: 40, att: 106, icon: WEAPON_LINES[c].icon, col: '#c79a4a', price: 14000 }); }
eq('bell_hood', { name: 'Bellwether\'s Hood', slot: 'hat', cls: null, lvl: 38, def: 58, hp: 120, mp: 40, icon: 'hat', col: '#c79a4a', price: 0, rare: true });
eq('gloam_mantle', { name: 'Gloam Mantle', slot: 'top', cls: null, lvl: 32, def: 60, hp: 90, icon: 'top', col: '#5f3c8a', price: 0, rare: true });

// ---------------------------------------------------------------- monsters
// traits add a behaviour on top of the usual movement: inhale (dims your light), drainoil, repel (keeps out of
// your light, hits harder in the dark), snuff (puts out lantern posts), follow (a harmless light that tags along)
mon('bogtoad', { name: 'Bogtoad', base: 'slime', pal: { C: '#4a7a4a', G: '#2c4a3a', w: '#ffcd75' }, lvl: 30, ai: 'hop', speed: 30, scale: 1.2, drops: [['toad_slick', 0.5]], trait: 'inhale', family: 'slime' });
mon('lanternleech', { name: 'Lantern Leech', base: 'rat', pal: { P: '#5d3a26', p: '#8f563b', v: '#ffcd75' }, lvl: 31, speed: 34, drops: [['leech_oil', 0.5]], trait: 'drainoil', family: 'rat' });
mon('reedwraith', { name: 'Reedwraith', base: 'wisp', pal: { c: '#a7f070', w: '#1a1c2c' }, lvl: 32, ai: 'float', speed: 34, drops: [['reed_wisp', 0.5]], trait: 'repel', family: 'wisp' });
mon('mirelurk', { name: 'Mirelurk', base: 'boar', pal: { N: '#1a3a3a', n: '#2c5a50', w: '#a7f070' }, lvl: 33, ai: 'lurk', speed: 42, def: 8, drops: [['lurk_scale', 0.5]], family: 'boar' });
mon('dripblind', { name: 'Dripblind', base: 'moth', pal: { y: '#566c86', Y: '#94b0c2', k: '#1a1c2c' }, lvl: 32, ai: 'float', speed: 38, drops: [['drip_wing', 0.5]], family: 'moth' });
mon('glowworm', { name: 'Glowworm', base: 'sprout', pal: { y: '#d8ff7a', n: '#1a1c2c', g: '#a7f070', l: '#f2ffb0' }, lvl: 33, speed: 40, dmgMult: 0, xpMult: 0.3, coins: [0, 0], drops: [['glow_silk', 0.5]], glow: 0xd8ff7a, trait: 'follow', family: 'sprout' });
mon('caveback', { name: 'Caveback', base: 'beetle', pal: { b: '#3a3650', B: '#221e30', y: '#b26ef0' }, lvl: 34, ai: 'charge', speed: 30, def: 10, hpMult: 1.3, drops: [['cave_shell', 0.5]], family: 'beetle' });
mon('cinderling', { name: 'Cinderling', base: 'sprout', pal: { y: '#3a2c24', n: '#1a1c2c', g: '#ef7d57', l: '#ffcd75' }, lvl: 35, speed: 36, drops: [['cinder', 0.5]], glow: 0xff8040, family: 'sprout' });
mon('ashbark', { name: 'Ashbark', base: 'golem', pal: { a: '#4a3e36', A: '#2e2420', y: '#ef7d57' }, lvl: 36, speed: 20, hpMult: 1.5, dmgMult: 1.2, def: 11, drops: [['ash_wood', 0.5]], family: 'golem' });
mon('embercrow', { name: 'Ember Crow', base: 'moth', pal: { y: '#1a1c2c', Y: '#e43b44', k: '#1a1c2c' }, lvl: 36, ai: 'float', speed: 44, drops: [['ember_feather', 0.5]], glow: 0xe43b44, family: 'moth' });
mon('snuffer', { name: 'Snuffer', base: 'person', look: { pal: { h: '#2a2a40', b: '#333c57', B: '#1a1c2c', y: '#b26ef0', p: '#22263a', m: '#333c57', M: '#1a1c2c' }, hat: true }, lvl: 37, speed: 36, def: 9, drops: [['snuffer_hood', 0.5]], trait: 'snuff', family: 'person' });
mon('hushling', { name: 'Hushling', base: 'wisp', pal: { c: '#b9b4cc', w: '#333c57' }, lvl: 37, ai: 'float', speed: 36, drops: [['hush_mote', 0.5]], family: 'wisp' });
mon('bellimp', { name: 'Bell Imp', base: 'cap', pal: { R: '#c79a4a', w: '#1a1c2c', Y: '#8a6a2a' }, lvl: 38, ai: 'hop', speed: 38, def: 10, drops: [['bell_shard', 0.5]], family: 'cap' });
mon('ringer', { name: 'Drowned Ringer', base: 'person', look: { pal: { h: '#566c86', b: '#29366f', B: '#1a1c2c', y: '#73eff7', p: '#1d2a3a' }, robe: true }, lvl: 39, speed: 24, hpMult: 1.4, def: 10, drops: [['ringer_rope', 0.5]], family: 'person' });
mon('clapper', { name: 'Clapper Golem', base: 'golem', pal: { a: '#c79a4a', A: '#8a6a2a', y: '#73eff7' }, lvl: 39, speed: 18, hpMult: 1.8, dmgMult: 1.3, xpMult: 1.5, def: 13, drops: [['clapper_core', 0.5]], family: 'golem' });
// rares
mon('mireking', { name: 'The Mire King', base: 'slime', pal: { C: '#2c5a50', G: '#1a3a3a', w: '#ffcd75' }, lvl: 33, ai: 'hop', scale: 2.6, hpMult: 12, xpMult: 6, speed: 22, def: 10, rare: 'mire', coins: [18, 18], drops: [['starlight_lantern', 0.3], ['scroll_bold', 0.3], ['flame_green', 0.5]] });
mon('emberwidow', { name: 'The Ember Widow', base: 'moth', pal: { y: '#1a1c2c', Y: '#ffcd75', k: '#e43b44' }, lvl: 36, ai: 'float', scale: 2.6, hpMult: 12, xpMult: 6, speed: 30, rare: 'orchard', coins: [20, 20], drops: [['scroll_bold', 0.3], ['scroll_reckless', 0.15], ['lantern_tonic', 1]], glow: 0xffcd75 });
// bosses
mon('mothergloam', { name: 'Mother Gloam', base: 'slime', lvl: 34, boss: 'mothergloam', hpMult: 60, dmgMult: 1.4, xpMult: 60, def: 10, coins: [44, 44], drops: [['gloam_mantle', 0.6], ['scroll_bold', 0.4], ['white_potion', 1]] });
mon('cinderstag', { name: 'The Cinder Stag', base: 'boar', lvl: 37, boss: 'cinderstag', hpMult: 40, dmgMult: 1.4, xpMult: 30, def: 12, coins: [30, 30], drops: [['scroll_steady', 0.6], ['lantern_tonic', 1]] });
mon('bellwether', { name: 'The Bellwether', base: 'golem', lvl: 40, boss: 'bellwether', hpMult: 80, dmgMult: 1.5, xpMult: 90, def: 13, coins: [60, 60], drops: [['bell_hood', 0.7], ['scroll_reckless', 0.3], ['clean_slate', 0.15]] });
MON.mothergloam.w = 84; MON.mothergloam.h = 56; MON.cinderstag.w = 60; MON.cinderstag.h = 52; MON.bellwether.w = 26; MON.bellwether.h = 78;
for (const id of ['bogtoad', 'lanternleech', 'reedwraith', 'mirelurk', 'dripblind', 'glowworm', 'caveback', 'cinderling', 'ashbark', 'embercrow', 'snuffer', 'hushling', 'bellimp', 'ringer', 'clapper']) {
  const d = MON[id];
  eq('relic_' + id, { name: 'Little ' + d.name, slot: 'relic', cls: null, lvl: Math.max(1, d.lvl - 2), att: 1 + Math.floor(d.lvl / 6), def: 2 + Math.floor(d.lvl / 3), hp: d.lvl * 5, mainStat: 2 + Math.floor(d.lvl / 4), icon: 'mon:' + id, slots: 3, relic: true, rare: true, price: 0 });
}

// ---------------------------------------------------------------- maps
const F2B = (o) => Object.assign({ area: 'The Gloaming', floor: 2 }, o);
Object.assign(MAPS, {
  ld: F2B({ name: 'The Long Descent', area: 'The Mire', theme: 'canopy', w: 760, h: 1500, style: 'vertical', tiers: 9, mobs: [['reedwraith', 4], ['bogtoad', 4]], town: 'mf' }),
  mf: F2B({ name: 'Mirefold', area: 'Mirefold', theme: 'mireTown', w: 1300, h: 520, kind: 'town', tiers: 1, wood: true, npcs: [['osric', 300], ['hettie', 560], ['ura', 820], ['mire_cook', 1060]], travel: 680, town: 'mf' }),
  mi1: F2B({ name: 'Mirefold Shallows', area: 'The Mire', theme: 'mire', w: 1500, h: 560, tiers: 2, wood: true, mobs: [['bogtoad', 6], ['lanternleech', 2]], town: 'mf' }),
  mi2: F2B({ name: 'Reedmarsh', area: 'The Mire', theme: 'mire', w: 1500, h: 640, tiers: 3, mobs: [['bogtoad', 4], ['lanternleech', 4]], town: 'mf', bog: true }),
  mi3: F2B({ name: 'The Sinking Walk', area: 'The Mire', theme: 'mire', w: 1600, h: 560, tiers: 2, wood: true, mobs: [['lanternleech', 4], ['reedwraith', 4]], town: 'mf', bog: true }),
  mi4: F2B({ name: 'Foglow Pools', area: 'The Mire', theme: 'mire', w: 1500, h: 640, tiers: 3, mobs: [['reedwraith', 4], ['mirelurk', 4]], town: 'mf', bog: true }),
  mi5: F2B({ name: 'The Drowned Lamps', area: 'The Mire', theme: 'mire', w: 1600, h: 640, tiers: 3, mobs: [['mirelurk', 5], ['lanternleech', 3]], town: 'mf', rare: 'mireking', bog: true }),
  mi6: F2B({ name: 'The Weeping Mouth', area: 'The Mire', theme: 'mire', w: 1400, h: 560, tiers: 2, mobs: [['mirelurk', 4], ['reedwraith', 4]], town: 'mf' }),
  ms: F2B({ name: 'The Sunken Lamp', area: 'The Mire', theme: 'mire', w: 900, h: 480, tiers: 2, mobs: [['glowworm', 6]], town: 'mf', secret: true }),
  wc1: F2B({ name: 'The Dripping Gallery', area: 'Weeping Caves', theme: 'weep', w: 1400, h: 560, tiers: 2, mobs: [['dripblind', 5], ['glowworm', 3]], town: 'mf' }),
  wc2: F2B({ name: 'The Long Dark', area: 'Weeping Caves', theme: 'weep', w: 1700, h: 560, tiers: 2, mobs: [['dripblind', 4], ['caveback', 3], ['glowworm', 2]], town: 'mf' }),
  wc3: F2B({ name: 'Glowworm Grotto', area: 'Weeping Caves', theme: 'weep', w: 1400, h: 720, tiers: 4, mobs: [['glowworm', 5], ['caveback', 4]], town: 'mf' }),
  wc4: F2B({ name: 'Gloam\'s Larder', area: 'Weeping Caves', theme: 'weep', w: 1500, h: 640, tiers: 3, mobs: [['caveback', 5], ['dripblind', 4]], town: 'mf' }),
  wc5: F2B({ name: 'Mother Gloam\'s Pool', area: 'Weeping Caves', theme: 'weep', w: 1000, h: 480, kind: 'boss', boss: 'mothergloam', fixed: 'arena', town: 'mf' }),
  ao1: F2B({ name: 'The Orchard Gate', area: 'The Ashen Orchard', theme: 'ash', w: 1400, h: 560, tiers: 2, mobs: [['cinderling', 6], ['ashbark', 2]], town: 'mf', npcs: [['hesk', 260]] }),
  ao2: F2B({ name: 'Ashrows', area: 'The Ashen Orchard', theme: 'ash', w: 1500, h: 640, tiers: 3, mobs: [['cinderling', 4], ['ashbark', 4]], town: 'mf' }),
  ao3: F2B({ name: 'The Burnt Press', area: 'The Ashen Orchard', theme: 'ash', w: 1500, h: 640, tiers: 3, wood: true, mobs: [['ashbark', 4], ['embercrow', 4]], town: 'mf' }),
  ao4: F2B({ name: 'The Smashed Lamps', area: 'The Ashen Orchard', theme: 'ash', w: 1600, h: 640, tiers: 3, mobs: [['embercrow', 5], ['cinderling', 3]], town: 'mf', rare: 'emberwidow' }),
  ao5: F2B({ name: 'Stag\'s Run', area: 'The Ashen Orchard', theme: 'ash', w: 1800, h: 520, tiers: 1, mobs: [['cinderling', 3]], town: 'mf', fieldBoss: 'cinderstag', lampsEvery: 260 }),
  ao6: F2B({ name: 'Orchard\'s End', area: 'The Ashen Orchard', theme: 'ash', w: 1400, h: 640, tiers: 3, mobs: [['ashbark', 4], ['embercrow', 4]], town: 'mf' }),
  dg1: F2B({ name: 'The Snuffed Trail', area: 'Deep Gloamwood', theme: 'deep', w: 1500, h: 560, tiers: 2, mobs: [['snuffer', 5], ['hushling', 3]], town: 'mf', violet: true }),
  dg2: F2B({ name: 'Hollow Lights', area: 'Deep Gloamwood', theme: 'deep', w: 1500, h: 640, tiers: 3, mobs: [['hushling', 5], ['snuffer', 3]], town: 'mf', violet: true }),
  dg3: F2B({ name: 'Wren\'s Camp', area: 'Deep Gloamwood', theme: 'deep', w: 1200, h: 520, tiers: 1, mobs: [], town: 'mf', npcs: [['wren', 760]], violet: true }),
  dg4: F2B({ name: 'The Quiet', area: 'Deep Gloamwood', theme: 'deep', w: 1600, h: 640, tiers: 3, mobs: [['snuffer', 5], ['hushling', 4]], town: 'mf', violet: true }),
  dg5: F2B({ name: 'The Belfry Approach', area: 'Deep Gloamwood', theme: 'deep', w: 760, h: 1500, style: 'vertical', tiers: 9, mobs: [['hushling', 5], ['snuffer', 3]], town: 'mf' }),
  sb1: F2B({ name: 'The Flooded Nave', area: 'The Sunken Belfry', theme: 'belfry', w: 1500, h: 560, tiers: 2, mobs: [['bellimp', 6], ['ringer', 2]], town: 'mf' }),
  sb2: F2B({ name: 'The Ringing Stair', area: 'The Sunken Belfry', theme: 'belfry', w: 760, h: 1500, style: 'vertical', tiers: 9, mobs: [['bellimp', 4], ['ringer', 4]], town: 'mf' }),
  sb3: F2B({ name: 'Clapper Hall', area: 'The Sunken Belfry', theme: 'belfry', w: 1500, h: 640, tiers: 3, mobs: [['ringer', 4], ['clapper', 4]], town: 'mf' }),
  sb4: F2B({ name: 'The Choir Loft', area: 'The Sunken Belfry', theme: 'belfry', w: 1600, h: 720, tiers: 4, mobs: [['clapper', 4], ['bellimp', 4]], town: 'mf' }),
  sb5: F2B({ name: 'The Bellwether\'s Chamber', area: 'The Sunken Belfry', theme: 'belfry', w: 1100, h: 520, kind: 'boss', boss: 'bellwether', fixed: 'arena', tiers3: true, town: 'mf' }),
  st2: F2B({ name: 'The Second Stair', area: 'The Sunken Belfry', theme: 'belfry', w: 900, h: 480, kind: 'town', tiers: 1, npcs: [['stair2_odile', 380]], town: 'mf' })
});
for (const id in MAPS) MAPS[id].id = id;
TRAVEL_POINTS.push('mf');
LINKS.push(['w4', 'r', 'ld', 'tl'], ['ld', 'l', 'mf', 'l'],
  ['mf', 'r', 'mi1', 'l'], ['mi1', 'r', 'mi2', 'l'], ['mi2', 'r', 'mi3', 'l'], ['mi3', 'r', 'mi4', 'l'], ['mi4', 'r', 'mi5', 'l'], ['mi5', 'r', 'mi6', 'l'],
  ['mi3', 'd@820', 'ms', 'l', 'A door no one can see'],
  ['mi6', 'd@1100', 'wc1', 'l', 'The Weeping Caves'], ['wc1', 'r', 'wc2', 'l'], ['wc2', 'r', 'wc3', 'l'], ['wc3', 'r', 'wc4', 'l'], ['wc4', 'r', 'wc5', 'l'],
  ['mi6', 'r', 'ao1', 'l'], ['ao1', 'r', 'ao2', 'l'], ['ao2', 'r', 'ao3', 'l'], ['ao3', 'r', 'ao4', 'l'], ['ao4', 'r', 'ao5', 'l'], ['ao5', 'r', 'ao6', 'l'],
  ['ao6', 'r', 'dg1', 'l'], ['dg1', 'r', 'dg2', 'l'], ['dg2', 'r', 'dg3', 'l'], ['dg3', 'r', 'dg4', 'l'], ['dg4', 'r', 'dg5', 'l'],
  ['dg5', 'tr', 'sb1', 'l'], ['sb1', 'r', 'sb2', 'l'], ['sb2', 'tr', 'sb3', 'l'], ['sb3', 'r', 'sb4', 'l'], ['sb4', 'r', 'sb5', 'l'], ['sb5', 'r', 'st2', 'l']);
// hidden doors that only a blue flame shows
const HIDDEN_DOORS = { 'mi3>ms': 'blue' };
const portalHidden = p => HIDDEN_DOORS[p.key] && S.flame !== HIDDEN_DOORS[p.key];
Object.assign(GATES, {
  'w4>ld': () => S.spec ? null : 'Wick-mother Aba: "The way down is for those who have chosen their lantern. Pass Mael\'s trial first."',
  'mi6>wc1': () => questActiveOrDone('n11') ? null : 'Osric: "Nobody goes in the Weeping Caves. Nobody comes out."',
  'wc4>wc5': null,
  'mi6>ao1': () => questActiveOrDone('n13') ? null : 'The orchard road is choked with ash. Odile wanted a word before you go further.',
  'dg1>dg2': () => S.flame === 'violet' ? null : 'The trail vanishes in the dark. Something marks the way, but you can\'t see it.',
  'dg2>dg3': () => S.flame === 'violet' ? null : 'The trail vanishes in the dark. Something marks the way, but you can\'t see it.',
  'dg3>dg4': () => questActiveOrDone('n15') ? null : 'Wren is watching you. "Talk to me first."',
  'sb4>sb5': () => questActive('n15') || S.flags.bellwether ? null : 'The Bellwether\'s door is shut.',
  'sb5>st2': () => S.flags.bellwether ? null : 'The Bellwether bars the way up.'
});
Object.assign(F2_POSTS, { mi1: 'post_mi1', mi2: 'post_mi2', mi4: 'post_mi4' });

// ---------------------------------------------------------------- people
Object.assign(NPC_LOOKS, {
  wren: { pal: { h: '#e8e8e8', b: '#333c57', B: '#1a1c2c', y: '#e43b44', p: '#22263a' } },
  osric: { pal: { h: '#94b0c2', b: '#2c5a50', B: '#1a3a3a', y: '#ffcd75', p: '#2a2f42' }, beard: true },
  hesk: { pal: { h: '#e8e8e8', b: '#6a5a50', B: '#3a2c24', y: '#ef7d57', p: '#3a2c24' }, beard: true }
});
for (const k of ['wren', 'osric', 'hesk']) SPR['npc_' + k] = makePerson(NPC_LOOKS[k]).idle;
Object.assign(NPCS, {
  osric: { name: 'Osric', look: 'osric', role: 'Lamp-keeper of Mirefold', craft: 'lanterns', lines: ['Relight them and the bog takes them again by morning. Why bother.'] },
  hettie: { name: 'Hettie', look: 'merchant', role: 'Floating market', shop: ['white_potion', 'mana_draught', 'lantern_oil', 'return_wick', 'orange_potion'], lines: ['Everything floats if you tie it to enough barrels.'] },
  ura: { name: 'Ura', look: 'smith', role: 'Bog-smith', craft: 'forge', shop: ['vanguard_w7', 'arcanist_w7', 'ranger_w7', 'shade_w7', 'hat_8', 'top_8', 'bottom_8', 'shoes_8', 'gloves_8', 'scroll_steady'], lines: ['Mire iron rusts. Bellbronze doesn\'t. Bring me the right bits and I\'ll make you either.'] },
  mire_cook: { name: 'Pip', look: 'baker', role: 'Mirefold kitchen', craft: 'kitchen', lines: ['Bog slick soup. It\'s better than it sounds. It would have to be.'] },
  hesk: { name: 'Old Hesk', look: 'hesk', role: 'Keeper of the Ashen Orchard', lines: ['Someone smashed every lamp in my orchard. The stag\'s been trying to light them again ever since.'] },
  wren: { name: 'Wren', look: 'wren', role: 'A lamplighter who puts out lamps', lines: ['You\'re the one with the spark. I thought you\'d be taller.'] },
  stair2_odile: { name: 'Odile', look: 'odile', role: 'Guildmistress', lines: ['The stair goes on up. Wren went first. We\'ll follow, when you\'re ready. (Floor 3 is still being built.)'] }
});
Q('n9', { main: true, giver: 'mael', to: 'osric', name: 'The Long Descent', lvl: 30, pre: ['n8'],
  text: 'The lanterns that went out first were in the Mire, far below the canopy. Past the Hanging Lanterns a long way down is Mirefold. Find its lamp-keeper, Osric.',
  done: 'Mael sent you? Mael still thinks lanterns matter. Sit down. Mind the floor, it moves.',
  goal: [{ talk: 'osric' }], reward: { xpf: 0.3, glim: 2000 } });
Q('n10', { main: true, giver: 'osric', name: 'Mirefold\'s Slow Drowning', lvl: 31, pre: ['n9'],
  text: 'Fine. If you want to waste your oil, relight the three posts that hold the bog back: Mirefold Shallows, Reedmarsh and Foglow Pools. Watch the leeches. They drink lamp oil.',
  done: '...The village stopped sinking. I\'d forgotten what that felt like. All right. I\'ll keep them lit.',
  goal: [{ flag: 'post_mi1', label: 'Relight: Mirefold Shallows' }, { flag: 'post_mi2', label: 'Relight: Reedmarsh' }, { flag: 'post_mi4', label: 'Relight: Foglow Pools' }], reward: { xpf: 0.5, glim: 3000, items: [['flame_green', 1]] } });
Q('n11', { main: true, giver: 'osric', name: 'The Weeping Caves', lvl: 33, pre: ['n10'],
  text: 'The lights we lose don\'t just go out. Something drinks them. It lives in the Weeping Caves, past the Weeping Mouth. We call her Mother Gloam. Starve her: keep the lamps in her pool lit when she breathes in.',
  done: 'You came out. And with a pack. Let me see the flap... W, R, E, N. Take it to your guildmistress.',
  goal: [{ item: 'wrens_pack', n: 1 }], reward: { xpf: 0.6, glim: 4000 } });
Q('n12', { main: true, giver: 'osric', to: 'odile2', name: 'A Name Sewn In', lvl: 34, pre: ['n11'],
  text: 'Your guildmistress is back in Emberwick. Show her the pack.',
  done: 'Wren. She was my apprentice, years ago, when I still remembered why. She left the Guild the day she found out what the lanterns are for.',
  goal: [{ talk: 'odile2' }], reward: { xpf: 0.3, glim: 2000 } });
Q('n13', { main: true, giver: 'odile2', to: 'hesk', name: 'Ashes', lvl: 35, pre: ['n12'],
  text: 'Wren went through the Ashen Orchard, past Mirefold. She smashed every lamp there. Old Hesk keeps the orchard. And something there is trying to light them again: a stag made of fire. Find out why.',
  done: 'You beat the stag and it got back up. It always does. It was my wife\'s, you know, before the Hush. Here. Wren dropped this when she ran. It burns violet.',
  goal: [{ kill: 'cinderstag', n: 1 }], reward: { xpf: 0.6, glim: 5000, items: [['flame_violet', 1]] } });
Q('n14', { main: true, giver: 'hesk', to: 'wren', name: 'Wren', lvl: 37, pre: ['n13'],
  text: 'Burn the violet flame and you\'ll see her marks on the trees through Deep Gloamwood. Her Snuffers guard the trail; thin them out on your way. She\'s camped past Hollow Lights.',
  done: 'Sit. I won\'t hurt you. I know what you carry; I know what you think I am. Listen first.',
  goal: [{ kill: 'snuffer', n: 12 }, { talk: 'wren' }], reward: { xpf: 0.6, glim: 5000 } });
Q('n15', { main: true, giver: 'wren', to: 'odile2', name: 'The Sunken Belfry', lvl: 38, pre: ['n14'],
  text: '"The lanterns don\'t keep the Hush out. They keep something in. Every guardian is a lock. The Bellwether is the next one, at the top of the drowned belfry. I\'m going to open it. Follow me if you like. You won\'t stop me." Go after her.',
  done: 'The bell. We heard it from Emberwick. Every lantern on two floors flickered. And Wren is already on the stair.',
  goal: [{ kill: 'bellwether', n: 1 }], reward: { xpf: 0.8, glim: 9000 } });
SQ('n_osric', 'osric', 'Bog Lights', 31, [{ item: 'toad_slick', n: 10 }], 'Bogtoad slick burns green and smoky. Ten of them and I\'ll light a lamp just for you.', 'Smells awful. Burns beautifully.', { xpf: 0.3, glim: 1500, items: [['lantern_oil', 6]] }, ['n9']);
SQ('n_nell', 'hettie', 'The Floating Market', 32, [{ item: 'leech_oil', n: 8 }, { item: 'lurk_scale', n: 4 }], 'Leech oil sells by the barrel up in Emberwick. Lurk scales too. Get me some stock.', 'Barrels full. Market\'s open.', { xpf: 0.3, glim: 2000, items: [['white_potion', 8]] }, ['n9']);
SQ('n_ura', 'ura', 'Lurk Scales', 33, [{ item: 'lurk_scale', n: 10 }], 'Mirelurk scales make the best mireweave. Ten.', 'Good scales. I\'ll show you what they make.', { xpf: 0.3, glim: 2500, items: [['scroll_steady', 2]] }, ['n9']);
SQ('n_king', 'osric', 'The Mire King', 33, [{ kill: 'mireking', n: 1 }], 'A toad the size of a cottage sits in the Drowned Lamps and swallows the posts whole. Get rid of it.', 'The Drowned Lamps can burn again.', { xpf: 0.4, glim: 4000, items: [['scroll_bold', 1]] }, ['n10']);
SQ('n_glow', 'hettie', 'Lights in the Deep', 33, [{ item: 'glow_silk', n: 8 }], 'Glowworm silk glows for years. Eight lengths, please. Let them follow you a while first; they like company.', 'They\'ll light the whole market.', { xpf: 0.3, glim: 2500, items: [['lantern_oil', 10]] }, ['n11']);
SQ('n_hesk', 'hesk', 'Orchard Memories', 35, [{ item: 'ash_wood', n: 10 }], 'Ashbark is what my trees became. Bring me ten pieces. I\'ll carve something to remember them by.', 'There. A little tree, in ashwood. Thank you.', { xpf: 0.3, glim: 3000, items: [['scroll_steady', 2]] }, ['n13']);
SQ('n_crows', 'hesk', 'Crows in the Branches', 36, [{ kill: 'embercrow', n: 20 }], 'Ember crows peck the last fruit to cinders. Twenty of them.', 'Quieter already.', { xpf: 0.3, glim: 3500, items: [['white_potion', 8]] }, ['n13']);
SQ('n_widow', 'hesk', 'The Ember Widow', 36, [{ kill: 'emberwidow', n: 1 }], 'A great moth nests in the Smashed Lamps and lays eggs in the ash. They hatch as crows. Burn her out.', 'No more crows. Not for a while.', { xpf: 0.4, glim: 4500, items: [['scroll_bold', 1]] }, ['n13']);
SQ('n_ringers', 'osric', 'The Drowned Ringers', 39, [{ kill: 'ringer', n: 15 }], 'The belfry\'s ringers drowned when the bog rose. They still ring. Let them rest: fifteen of them.', 'The bells are quieter. Thank you, for them.', { xpf: 0.4, glim: 5000, items: [['scroll_steady', 3]] }, ['n14']);

// ---------------------------------------------------------------- crafting: floor 2, second half
R('lanterns', 'flame_blue', 1, [['gloam_pearl', 1], ['gloam_essence', 10], ['glow_silk', 6]], 3000, 33);
R('lanterns', 'flame_green', 1, [['toad_slick', 12], ['reed_wisp', 8]], 2000, 31);
R('kitchen', 'white_potion', 6, [['toad_slick', 3], ['leech_oil', 2]], 160, 30);
const F2B_ARMOUR_MATS = ['lurk_scale', 'drip_wing', 'cave_shell', 'cinder', 'ash_wood'];
['hat', 'top', 'bottom', 'shoes', 'gloves'].forEach((slot, i) => R('forge', slot + '_7', 1, [[F2B_ARMOUR_MATS[i], 14], [F2B_ARMOUR_MATS[(i + 2) % 5], 9], ['stag_ember', 1]], 4000, 35));
const F2B_WMATS = { vanguard: 'lurk_scale', arcanist: 'reed_wisp', ranger: 'ember_feather', shade: 'leech_oil' };
for (const c in F2B_WMATS) R('forge', c + '_w6', 1, [[F2B_WMATS[c], 20], ['cave_shell', 10], ['gloam_pearl', 1]], 7000, 35);

// =====================================================================
//  second job: two specialisations per class, chosen at level 30
//  Each has four skills at 30 and a fifth at 32. Effects use the helpers
//  in the floor 2 systems file (fxMelee, fxShot, fxArea, stunMob, healPct).
// =====================================================================
const SPECS = {
  bastion: { cls: 'vanguard', name: 'Bastion', blurb: 'Shield and stone. Stuns, taunts and outlasts everything.' },
  reaver: { cls: 'vanguard', name: 'Reaver', blurb: 'A two-handed weapon and wide, sweeping blows.' },
  pyromancer: { cls: 'arcanist', name: 'Pyromancer', blurb: 'Fire that spreads: explosions, burning ground, meteors.' },
  cleric: { cls: 'arcanist', name: 'Lumen Cleric', blurb: 'Holy light that hurts the dark and heals you.' },
  warden: { cls: 'ranger', name: 'Warden', blurb: 'The longbow: piercing shots that cross the whole screen.' },
  trapper: { cls: 'ranger', name: 'Trapper', blurb: 'Crossbow, traps and nets. Controls where monsters can go.' },
  duelist: { cls: 'shade', name: 'Duelist', blurb: 'Twin daggers up close: fast combos, teleports, assassinations.', basic: 'melee', reach: 30 },
  starthrower: { cls: 'shade', name: 'Starthrower', blurb: 'Thrown stars at long range, ricochets and showers of steel.' }
};
function SK(id, o) { SKILLS[id] = Object.assign({ max: 10, unlock: 30 }, o); }
const pct = x => Math.round(x * 100) + '%';
// ---- Bastion
SK('shield_bash', { cls: 'bastion', name: 'Shield Bash', kind: 'attack', mp: lv => 10 + lv, cd: 0.5, desc: lv => `Bash up to 2 enemies for ${pct(3.5 + 0.156 * lv)} and stun them for ${(1 + lv * 0.1).toFixed(1)}s.`,
  fx: lv => fxMelee(36, 3.5 + 0.156 * lv, 2, '#c9ccd6', false, m => stunMob(m, 1 + lv * 0.1)) });
SK('taunt_roar', { cls: 'bastion', name: 'Taunting Roar', kind: 'buff', mp: () => 18, cd: 1, dur: () => 60, desc: lv => `Defence +${10 + 2 * lv}% for 60s, and nearby monsters turn on you.`, buff: lv => ({ defPct: 10 + 2 * lv }) });
SK('guardian', { cls: 'bastion', name: 'Guardian', kind: 'passive', desc: lv => `Defence +${3 * lv}%, maximum HP +${2 * lv}%.`, passive: lv => ({ defPct: 3 * lv, hpPct: 2 * lv }) });
SK('rampart', { cls: 'bastion', name: 'Rampart', kind: 'buff', mp: () => 22, cd: 1, dur: () => 45, desc: lv => `Reflect ${15 + 2 * lv}% of damage taken back at the attacker for 45s.`, buff: lv => ({ reflect: 15 + 2 * lv }) });
SK('bulwark_slam', { cls: 'bastion', name: 'Bulwark Slam', kind: 'attack', unlock: 32, mp: lv => 24 + lv, cd: 2.5, desc: lv => `Slam the ground: up to 6 enemies on both sides take ${pct(3.85 + 0.195 * lv)} and are stunned for 2s.`,
  fx: lv => { fxMelee(70, 3.85 + 0.195 * lv, 6, '#ffcd75', true, m => stunMob(m, 2)); shake = 5; sfx.stomp(); } });
// ---- Reaver
SK('reaving_sweep', { cls: 'reaver', name: 'Reaving Sweep', kind: 'attack', mp: lv => 10 + lv, cd: 0.3, desc: lv => `A huge sweep that hits up to 6 enemies in front for ${pct(2.9 + 0.13 * lv)}.`, fx: lv => fxMelee(58, 2.9 + 0.13 * lv, 6, '#e43b44') });
SK('bloodlust', { cls: 'reaver', name: 'Bloodlust', kind: 'buff', mp: () => 16, cd: 1, dur: () => 60, desc: lv => `Damage +${15 + lv}% but defence -10% for 60s.`, buff: lv => ({ dmgPct: 15 + lv, defPct: -10 }) });
SK('two_hand', { cls: 'reaver', name: 'Two-Hand Mastery', kind: 'passive', desc: lv => `Damage +${3 * lv}%, critical chance +${lv}%.`, passive: lv => ({ dmgPct: 3 * lv, crit: lv }) });
SK('leap_strike', { cls: 'reaver', name: 'Leap Strike', kind: 'move', mp: () => 14, cd: lv => 3 - lv * 0.1, dist: lv => 80 + 3 * lv, desc: lv => `Leap ${80 + 3 * lv}px forward and crash down, hitting up to 5 enemies for ${pct(3.2 + 0.156 * lv)}.`,
  fx: lv => { P.vx = P.face * (80 + 3 * lv) / 0.45; P.vy = -176; P.onGround = false; P.ground = null; P.vaultT = 0.45; P.landFx = () => { fxArea(P.x, P.y - 10, 50, 3.2 + 0.156 * lv, 5, null, '#e43b44'); shake = 4; sfx.stomp(); }; sfx.jump(); } });
SK('whirlwind', { cls: 'reaver', name: 'Whirlwind', kind: 'attack', unlock: 32, mp: lv => 26 + lv, cd: 2, desc: lv => `Spin three times, each spin hitting up to 6 enemies around you for ${pct(1.6 + 0.104 * lv)}.`,
  fx: lv => { for (let i = 0; i < 3; i++) after(i * 0.16, () => fxMelee(60, 1.6 + 0.104 * lv, 6, '#e43b44', true)); } });
// ---- Pyromancer
SK('fireball', { cls: 'pyromancer', name: 'Fireball', kind: 'attack', mp: lv => 12 + lv, cd: 0.3, desc: lv => `A homing fireball that explodes on the first enemy, hitting up to 4 for ${pct(3.5 + 0.182 * lv)}.`,
  fx: lv => { fxShot('ember', 0, { explode: { r: 40, mult: 3.5 + 0.182 * lv, max: 4, col: '#ef7d57' } }); sfx.magic(); } });
SK('flame_wall', { cls: 'pyromancer', name: 'Flame Wall', kind: 'attack', mp: lv => 20 + lv, cd: 3, desc: lv => `Set the ground ahead alight for 4s. Enemies standing in it take ${pct(0.8 + 0.052 * lv)} every half second.`,
  fx: lv => { addZone(P.x + P.face * 20, P.x + P.face * 110, P.y, 4, 0.8 + 0.052 * lv, 6, '#ef7d57'); sfx.magic(); } });
SK('kindling', { cls: 'pyromancer', name: 'Kindling', kind: 'passive', desc: lv => `Damage +${3 * lv}%.`, passive: lv => ({ dmgPct: 3 * lv }) });
SK('heat_haze', { cls: 'pyromancer', name: 'Heat Haze', kind: 'buff', mp: () => 16, cd: 1, dur: () => 60, desc: lv => `Critical chance +${10 + lv}% for 60s.`, buff: lv => ({ crit: 10 + lv }) });
SK('meteor', { cls: 'pyromancer', name: 'Meteor', kind: 'attack', unlock: 32, mp: lv => 34 + lv, cd: 4, desc: lv => `A meteor lands ahead after a moment, hitting up to 8 enemies for ${pct(5.6 + 0.26 * lv)}.`,
  fx: lv => { const x = P.x + P.face * 80, y = P.y; for (let i = 0; i < 20; i++) parts.push({ x: x - 40 + Math.random() * 20, y: y - 160 + i * 6, vx: 40, vy: 200, t: 0, life: 0.5, col: '#ffcd75', g: 0 }); after(0.6, () => { fxArea(x, y - 10, 60, 5.6 + 0.26 * lv, 8, null, '#ef7d57'); shake = 7; sfx.stomp(); }); sfx.magic(); } });
// ---- Lumen Cleric
SK('holy_light', { cls: 'cleric', name: 'Holy Light', kind: 'attack', mp: lv => 12 + lv, cd: 0.4, desc: lv => `A burst of light around you hits up to 5 enemies for ${pct(2.9 + 0.13 * lv)} and heals you ${2 + Math.floor(lv / 3)}% HP.`,
  fx: lv => { fxArea(P.x, P.y - 12, 60, 2.9 + 0.13 * lv, 5, null, '#fff6c9'); healPct((2 + Math.floor(lv / 3)) / 100); sfx.magic(); } });
SK('heal', { cls: 'cleric', name: 'Heal', kind: 'buff', mp: lv => 20 + lv, cd: lv => 4 - lv * 0.1, dur: () => 0.1, desc: lv => `Heal ${25 + 2 * lv}% of your HP.`, fx: lv => { healPct((25 + 2 * lv) / 100); sfx.pot(); } });
SK('blessing', { cls: 'cleric', name: 'Blessing', kind: 'buff', mp: () => 20, cd: 1, dur: () => 120, desc: lv => `Weapon attack +${4 + lv} and defence +${6 + 2 * lv} for 120s.`, buff: lv => ({ att: 4 + lv, def: 6 + 2 * lv }) });
SK('lumen_mastery', { cls: 'cleric', name: 'Lumen Mastery', kind: 'passive', desc: lv => `Damage +${2 * lv}%, MP recovery +${(0.2 * lv).toFixed(1)} per second.`, passive: lv => ({ dmgPct: 2 * lv, mpRegen: 0.2 * lv }) });
SK('sanctuary', { cls: 'cleric', name: 'Sanctuary', kind: 'attack', unlock: 32, mp: lv => 34 + lv, cd: 4, desc: lv => `Holy ground: up to 6 enemies within 80px take ${pct(3.5 + 0.195 * lv)}, and you heal 15%.`,
  fx: lv => { fxArea(P.x, P.y - 12, 80, 3.5 + 0.195 * lv, 6, null, '#fff6c9'); healPct(0.15); sfx.lantern(); } });
// ---- Warden
SK('piercing_arrow', { cls: 'warden', name: 'Piercing Arrow', kind: 'attack', mp: lv => 10 + lv, cd: 0.3, desc: lv => `An arrow that passes through every enemy in a line for ${pct(3.2 + 0.156 * lv)}.`, fx: lv => { fxShot('arrow', 3.2 + 0.156 * lv, { pierce: true, range: 140 }); sfx.shoot(); } });
SK('strafe', { cls: 'warden', name: 'Strafe', kind: 'attack', mp: lv => 12 + lv, cd: 0.3, desc: lv => `Four rapid arrows, each for ${pct(1.3 + 0.065 * lv)}.`, fx: lv => { for (let i = 0; i < 4; i++) after(i * 0.07, () => fxShot('arrow', 1.3 + 0.065 * lv, { dy: (i % 2) * 2 - 1 })); sfx.shoot(); } });
SK('eagle_eye', { cls: 'warden', name: 'Eagle Eye', kind: 'passive', desc: lv => `Critical chance +${lv}%, damage +${2 * lv}%.`, passive: lv => ({ crit: lv, dmgPct: 2 * lv }) });
SK('focus', { cls: 'warden', name: 'Focus', kind: 'buff', mp: () => 16, cd: 1, dur: () => 90, desc: lv => `Damage +${10 + lv}% for 90s.`, buff: lv => ({ dmgPct: 10 + lv }) });
SK('arrow_storm', { cls: 'warden', name: 'Storm of Arrows', kind: 'attack', unlock: 32, mp: lv => 30 + lv, cd: 2.5, desc: lv => `Eight arrows in a tight wall of parallel lines, each for ${pct(1.45 + 0.078 * lv)}.`, fx: lv => { for (let i = 0; i < 8; i++) after((i % 4) * 0.05, () => fxShot('arrow', 1.45 + 0.078 * lv, { dy: (i - 3.5) * 2.4 })); sfx.shoot(); } });
// ---- Trapper
SK('bear_trap', { cls: 'trapper', name: 'Bear Trap', kind: 'attack', mp: lv => 10 + lv, cd: 0.8, desc: lv => `Set a trap ahead (up to 3 at once). It snaps on the first enemy for ${pct(4 + 0.195 * lv)} and stuns it for 2s.`,
  fx: lv => addTrap(P.x + P.face * 26, P.y, 'bear', lv) });
SK('heavy_bolt', { cls: 'trapper', name: 'Heavy Bolt', kind: 'attack', mp: lv => 10 + lv, cd: 0.3, desc: lv => `A crossbow bolt for ${pct(3.85 + 0.182 * lv)} that knocks the target back.`, fx: lv => { fxShot('arrow', 3.85 + 0.182 * lv, { knock: 160 }); sfx.shoot(); } });
SK('snare_net', { cls: 'trapper', name: 'Snare Net', kind: 'attack', mp: () => 18, cd: 2, desc: lv => `Throw a net: up to 4 enemies ahead are held in place for ${2 + lv * 0.2}s and take ${pct(1.6 + 0.065 * lv)}.`,
  fx: lv => fxArea(P.x + P.face * 70, P.y - 10, 45, 1.6 + 0.065 * lv, 4, m => stunMob(m, 2 + lv * 0.2), '#c28569') });
SK('instinct', { cls: 'trapper', name: 'Trapper\'s Instinct', kind: 'passive', desc: lv => `Stunned or netted enemies take ${5 * lv}% more damage from you.`, passive: lv => ({ vsStun: 5 * lv }) });
SK('blast_trap', { cls: 'trapper', name: 'Blast Trap', kind: 'attack', unlock: 32, mp: lv => 28 + lv, cd: 2, desc: lv => `A trap that explodes on contact, hitting up to 6 enemies for ${pct(4.8 + 0.234 * lv)}.`, fx: lv => addTrap(P.x + P.face * 26, P.y, 'blast', lv) });
// ---- Duelist
SK('twin_fang', { cls: 'duelist', name: 'Twin Fang', kind: 'attack', mp: lv => 8 + lv, cd: 0.1, desc: lv => `Two quick dagger strikes on up to 2 enemies, each for ${pct(2.1 + 0.104 * lv)}.`, fx: lv => { fxMelee(32, 2.1 + 0.104 * lv, 2, '#c9ccd6'); after(0.1, () => fxMelee(32, 2.1 + 0.104 * lv, 2, '#c9ccd6')); } });
SK('flurry', { cls: 'duelist', name: 'Flurry', kind: 'attack', mp: lv => 12 + lv, cd: 0.4, desc: lv => `Four strikes on one enemy, each for ${pct(1.45 + 0.078 * lv)}.`, fx: lv => { for (let i = 0; i < 4; i++) after(i * 0.07, () => fxMelee(30, 1.45 + 0.078 * lv, 1, '#c9ccd6')); } });
SK('shadow_step', { cls: 'duelist', name: 'Shadow Step', kind: 'move', mp: () => 10, cd: lv => 2.5 - lv * 0.1, dist: () => 0, desc: lv => `Vanish and reappear behind the nearest enemy within ${120 + 5 * lv}px.`,
  fx: lv => { const m = nearestMob(P.x, P.y - 12, 60 + 2.5 * lv); if (!m) { num(P.x, P.y - 34, 'NO TARGET', 'miss'); return; } burst(P.x, P.y - 12, 14, '#566c86', 40, 0.5, 0); P.x = clamp(m.x - (m.x > P.x ? -1 : 1) * (m.w / 2 + 8), 8, M.w - 8); P.face = m.x > P.x ? 1 : -1; P.invuln = Math.max(P.invuln, 0.4); sfx.blink(); burst(P.x, P.y - 12, 14, '#566c86', 40, 0.5, 0); } });
SK('dagger_mastery', { cls: 'duelist', name: 'Dagger Mastery', kind: 'passive', desc: lv => `Damage +${3 * lv}%, critical damage +${5 * lv}%.`, passive: lv => ({ dmgPct: 3 * lv, critDmg: 0.05 * lv }) });
SK('assassinate', { cls: 'duelist', name: 'Assassinate', kind: 'attack', unlock: 32, mp: lv => 30 + lv, cd: 4, desc: lv => `One enormous strike for ${pct(8 + 0.39 * lv)} on a single enemy.`, fx: lv => fxMelee(34, 8 + 0.39 * lv, 1, '#e43b44') });
// ---- Starthrower
SK('star_volley', { cls: 'starthrower', name: 'Star Volley', kind: 'attack', mp: lv => 8 + lv, cd: 0.1, desc: lv => `Throw three stars in a line, each for ${pct(1.75 + 0.091 * lv)}, out to 120px.`, fx: lv => { for (let i = 0; i < 3; i++) after(i * 0.06, () => fxShot('star', 1.75 + 0.091 * lv, { range: 120 })); sfx.shoot(); } });
SK('ricochet', { cls: 'starthrower', name: 'Ricochet Star', kind: 'attack', mp: lv => 12 + lv, cd: 0.4, desc: lv => `A star that bounces between up to ${4 + Math.floor(lv / 4)} enemies for ${pct(2.1 + 0.104 * lv)} each.`, fx: lv => { fxShot('star', 2.1 + 0.104 * lv, { chain: 3 + Math.floor(lv / 4), home: true }); sfx.shoot(); } });
SK('shadow_partner', { cls: 'starthrower', name: 'Shadow Partner', kind: 'buff', mp: () => 24, cd: 1, dur: () => 60, desc: lv => `A shadow copies your throws for ${30 + 3 * lv}% damage for 60s.`, buff: lv => ({ partner: 0.3 + 0.03 * lv }) });
SK('star_mastery', { cls: 'starthrower', name: 'Star Mastery', kind: 'passive', desc: lv => `Damage +${3 * lv}%, critical chance +${lv}%.`, passive: lv => ({ dmgPct: 3 * lv, crit: lv }) });
SK('starfall', { cls: 'starthrower', name: 'Starfall', kind: 'attack', unlock: 32, mp: lv => 30 + lv, cd: 2.5, desc: lv => `Stars rain on the area ahead twice, hitting up to 6 enemies for ${pct(1.9 + 0.104 * lv)} each time.`,
  fx: lv => { const x = P.x + P.face * 70, y = P.y; for (let k = 0; k < 2; k++) after(0.2 + k * 0.25, () => { for (let i = 0; i < 10; i++) parts.push({ x: x + (Math.random() - 0.5) * 90, y: y - 110, vx: 0, vy: 420, t: 0, life: 0.25, col: '#c9ccd6', g: 0, streak: true }); fxArea(x, y - 10, 50, 1.9 + 0.104 * lv, 6, null, '#c9ccd6'); }); sfx.shoot(); } });

// =====================================================================
//  gear rule: equipment for levels ending in 5 is crafted, never sold;
//  equipment for levels ending in 0 is sold in shops, never crafted.
//  Boss drops, relics, rares and lanterns are outside the rule.
// =====================================================================
const isCraftTier = d => d.lvl % 10 === 5 && !d.rare && !d.relic && d.slot !== 'lantern';
const isShopTier = d => d.lvl > 0 && d.lvl % 10 === 0 && !d.rare && !d.relic && d.slot !== 'lantern';

// trainee weapons, handed over by the class master at level 8 (the level-10 weapon is then a shop upgrade)
const TRAINEE = { vanguard: 'Trainee Sword', arcanist: 'Trainee Wand', ranger: 'Trainee Bow', shade: 'Trainee Knives' };
for (const c in TRAINEE) { EQUIP[c + '_w0'].lvl = 10; eq(c + '_wt', { name: TRAINEE[c], slot: 'weapon', cls: c, lvl: FIRST_JOB, att: 26, icon: WEAPON_LINES[c].icon, col: '#94b0c2', price: 60 }); }
for (const c in TRAINEE) { const d = EQUIP[c + '_w5']; if (!d.price) d.price = 9000; }
for (const slot in ARMOUR_SLOTS) { const d = EQUIP[slot + '_6']; if (d && !d.price) d.price = slot === 'top' ? 7500 : 5000; }

// crafting recipes: drop shop-tier equipment, add the missing craft tiers (level 5 gear)
for (let i = RECIPES.length - 1; i >= 0; i--) { const d = EQUIP[RECIPES[i].out]; if (d && isShopTier(d)) RECIPES.splice(i, 1); }
R('forge', 'ash_cudgel', 1, [['slime_gel', 8], ['seed_husk', 4]], 60, 5);
['hat', 'top', 'bottom', 'shoes', 'gloves'].forEach((slot, i) => {
  const m = ['slime_gel', 'seed_husk', 'crab_claw', 'slime_gel', 'crab_claw'];
  R('forge', slot + '_1', 1, [[m[i], 5], [m[(i + 2) % 5], 3]], 40, 5);
});

// shops: take crafted tiers out, put the shop tiers in
const ARMOUR_OF = t => ['hat', 'top', 'bottom', 'shoes', 'gloves'].map(s => s + '_' + t);
const CLASS_SHOP = { hollow_shop: 'ranger', crag_shop: 'vanguard', spire_shop: 'arcanist', salt_shop: 'shade' };
for (const id in NPCS) {
  const n = NPCS[id]; if (!n.shop) continue;
  n.shop = n.shop.filter(x => !(EQUIP[x] && isCraftTier(EQUIP[x])));
  if (CLASS_SHOP[id]) n.shop.push(CLASS_SHOP[id] + '_w2');
}
NPCS.garran.shop = NPCS.garran.shop.filter(x => !EQUIP[x]).concat(['vanguard_w0', 'arcanist_w0', 'ranger_w0', 'shade_w0', 'vanguard_w2', 'arcanist_w2', 'ranger_w2', 'shade_w2'], ARMOUR_OF(2), ARMOUR_OF(4));
NPCS.hobb.shop = NPCS.hobb.shop.filter(x => !EQUIP[x]).concat(['vanguard_w5', 'arcanist_w5', 'ranger_w5', 'shade_w5'], ARMOUR_OF(6));
NPCS.wick_shop.shop = NPCS.wick_shop.shop.filter(x => !EQUIP[x]).concat(ARMOUR_OF(6));
// Pell on Driftwood Isle can now patch together level 5 gear
NPCS.pell.craft = 'forge';

// =====================================================================
//  loot: five rarity tiers, pristine material variants, boss materials,
//  Lantern Crowns, and relics with abilities of their own.
// =====================================================================
const RARITY = { common: 1 / 10, uncommon: 1 / 100, rare: 1 / 1000, very_rare: 1 / 10000, legendary: 1 / 100000 };
const RARITY_NAME = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', very_rare: 'Very rare', legendary: 'Legendary' };
// what an ordinary monster can drop, and how often (rares and bosses keep their own tables)
const LOOT = { material: 'common', pristine: 'uncommon', potion: 'uncommon', equipment: 'rare', steady: 'very_rare', bold: 'very_rare', reckless: 'very_rare', slate: 'legendary', relic: 'legendary' };
const QUEST_MAT_CHANCE = 0.5;   // a material an active quest is asking for drops this often instead

// pristine variants: every ordinary monster's material has an uncommon, better version
for (const id in MON) {
  const d = MON[id]; if (d.boss || d.rare) continue;
  for (const [it] of d.drops) {
    const b = ITEMS[it]; if (!b || ITEMS[it + '_fine'] || b.type !== 'etc') continue;
    ITEMS[it + '_fine'] = Object.assign({}, b, { name: 'Pristine ' + b.name, price: (b.price || 4) * 12, fine: true, desc: 'An uncommon, flawless ' + b.name.toLowerCase() + '. Used for higher skill ranks.' });
  }
}
// boss materials (no limit: fight the boss again for more) and the Lantern Crown
ITEMS.moss_heartwood = { name: 'Mossback Heartwood', type: 'etc', icon: ITEMS.bark_plate.icon, col: '#38b764', price: 200, boss: true, desc: 'From the Mossback. Ranks 8 to 10 of castaway skills.' };
ITEMS.warden_sigil = { name: 'Warden\'s Sigil', type: 'etc', icon: ITEMS.golem_core.icon, col: '#ffcd75', price: 400, boss: true, desc: 'From the Gatewarden. Ranks 8 to 10 of first-job skills.' };
ITEMS.jaw_ember = { name: 'Lanternjaw Ember', type: 'etc', icon: ITEMS.golem_core.icon, col: '#ef7d57', price: 600, boss: true, desc: 'From Old Lanternjaw. Used in level 30 lanterns and sold for a good price.' };
ITEMS.lantern_crown = { name: 'Lantern Crown', type: 'etc', icon: ITEMS.light_shard ? ITEMS.light_shard.icon : ITEMS.golem_core.icon, col: '#fff6c9', price: 0, boss: true, desc: 'Given for completing a floor. Needed to take any skill to rank 10.' };
const BOSS_MAT = { mossback: 'moss_heartwood', gatewarden: 'warden_sigil', lanternjaw: 'jaw_ember', mothergloam: 'gloam_pearl', cinderstag: 'stag_ember', bellwether: 'bell_tongue' };

// scrolls and Clean Slates can't be crafted; Trial Tokens buy them at a steep price
for (let i = RECIPES.length - 1; i >= 0; i--) if (/^scroll_|^clean_slate$/.test(RECIPES[i].out)) RECIPES.splice(i, 1);
for (const t of TOKEN_SHOP) { if (t[0] === 'scroll_bold') t[1] = 40; if (t[0] === 'clean_slate') t[1] = 60; }

// ---------------------------------------------------------------- relics
// Each relic is a tiny version of a monster that rides on your head and lends you that monster's trick.
// The bond grows as you defeat more of its kind while wearing it, strengthening the trick (bond 1 to 5).
const BOND_AT = [0, 100, 300, 800, 2000];
const RELIC_FX = {
  slime:  { name: 'Bubble',          text: b => `Once every ${120 - 15 * b}s, a hit that would knock you out leaves you on 1 HP instead.` },
  sprout: { name: 'Sapling',         text: b => `Recover ${1 + b} HP per second, even in a fight.`, st: b => ({ hpRegenAlways: 1 + b }) },
  crab:   { name: 'Hard Shell',      text: b => `${6 + 2 * b}% chance to block a hit completely.`, st: b => ({ block: 6 + 2 * b }) },
  beetle: { name: 'Carapace',        text: b => `Defence +${10 + 4 * b}%.`, st: b => ({ defPct: 10 + 4 * b }) },
  golem:  { name: 'Stonebody',       text: b => `Hits never knock you back or stun you. Max HP +${4 + 2 * b}%.`, st: b => ({ steady: 1, hpPct: 4 + 2 * b }) },
  wisp:   { name: 'Will-o\'-light',  text: b => `Your light reaches ${20 + 5 * b}px further in the dark, and you recover ${(0.3 + 0.1 * b).toFixed(1)} more MP per second.`, st: b => ({ lightPlus: 20 + 5 * b, mpRegen: 0.3 + 0.1 * b }) },
  moth:   { name: 'Lure',            text: b => `Drops fly to you from ${60 + 20 * b}px away.`, st: b => ({ magnet: 60 + 20 * b }) },
  boar:   { name: 'Stampede',        text: b => `Every ${12 - b}s, your next hit deals 60% more and knocks the monster flying.`, st: b => ({ stampede: 12 - b }) },
  rat:    { name: 'Scavenger',       text: b => `${10 + 5 * b}% more glim from every drop.`, st: b => ({ glimPct: 10 + 5 * b }) },
  cap:    { name: 'Spore Burst',     text: b => `When you are hit, spores burst out and deal ${40 + 15 * b}% of your top damage to monsters close by.`, st: b => ({ spores: 0.4 + 0.15 * b }) },
  page:   { name: 'Margin Notes',    text: b => `Skills cost ${8 + 3 * b}% less MP.`, st: b => ({ mpCut: 8 + 3 * b }) },
  person: { name: 'Second Shadow',   text: b => `${4 + 2 * b}% chance to slip any hit completely.`, st: b => ({ dodge: 4 + 2 * b }) },
  thorn:  { name: 'Thornback',       text: b => `Monsters that hurt you take ${25 + 10 * b}% of the damage back.`, st: b => ({ reflect: 25 + 10 * b }) },
};
function relicType(id) { return id && id.startsWith('relic_') ? id.slice(6) : null; }
function relicFam(type) { return MON[type] ? MON[type].base : null; }
function bondKills(type) { return (S.bond && S.bond[type]) || 0; }
function bondLevel(type) { const k = bondKills(type); let b = 1; for (let i = 1; i < BOND_AT.length; i++) if (k >= BOND_AT[i]) b = i + 1; return b; }
function wornRelic() { const r = S && S.worn && S.worn.relic; const t = r && relicType(r.id); return t && RELIC_FX[relicFam(t)] ? t : null; }
function relicStats(st) {
  const t = wornRelic(); if (!t) return;
  const fx = RELIC_FX[relicFam(t)]; if (!fx.st) return;
  const add = fx.st(bondLevel(t));
  for (const k in add) st[k] = (st[k] || 0) + add[k];
}
// relic descriptions read live, so the bag shows the current bond
for (const id in EQUIP) {
  const t = relicType(id); if (!t || !RELIC_FX[relicFam(t)]) continue;
  const fx = RELIC_FX[relicFam(t)], nm = MON[t].name;
  Object.defineProperty(EQUIP[id], 'desc', { configurable: true, enumerable: true, get() {
    const b = S ? bondLevel(t) : 1, next = BOND_AT[b];
    const ceil = relicCeiling(t), growing = S && S.lvl < ceil;
    return 'Legendary. A tiny ' + nm + ' rides on your head. ' + fx.name + ': ' + fx.text(b) + ' Its stats ' + (growing ? 'grow with your level until level ' + ceil : 'stopped growing at level ' + ceil) + (b < 5 ? '; a deeper bond raises that' : '') + '. Bond ' + b + '/5' + (next !== undefined ? ' (' + bondKills(t) + '/' + next + ' ' + nm + 's defeated while worn).' : ', the deepest bond.');
  } });
}
// Relic stats grow with your level, but only up to a ceiling: the monster's level plus 10 at bond 1,
// rising by 5 per bond level to plus 30 at bond 5. Past the ceiling they stop growing while your gear keeps
// improving, so every relic eventually falls off as a stat source; its trick stays.
const relicReach = t => 5 + 5 * bondLevel(t);
const relicCeiling = t => MON[t].lvl + relicReach(t);
function relicGear(it) {
  const d = EQUIP[it.id], t = relicType(it.id), L = Math.min(S.lvl, relicCeiling(t));
  // anything inscriptions added on top of the base stays on top
  return { att: 1 + Math.floor(L / 6) + ((it.att || 0) - (d.att || 0)), def: 2 + Math.floor(L / 3) + ((it.def || 0) - (d.def || 0)), hp: 5 * L,
    extra: 2 + Math.floor(L / 4) + ((it.extra || 0) - (d.mainStat || 0)), level: L, ceiling: relicCeiling(t) };
}
function relicOnKill(m) {
  const t = wornRelic(); if (!t || m.type !== t) return;
  S.bond = S.bond || {}; const before = bondLevel(t); S.bond[t] = (S.bond[t] || 0) + 1;
  if (bondLevel(t) > before) { toast('BOND ' + bondLevel(t) + ': LITTLE ' + MON[t].name.toUpperCase(), '#ff77a8', RELIC_FX[relicFam(t)].name.toUpperCase() + ' GROWS STRONGER'); recalc(); }
}
// the slime's bubble: a once-in-a-while save from a knock-out
function relicSave() {
  const t = wornRelic(); if (!t || relicFam(t) !== 'slime') return false;
  if ((P.bubbleT || 0) > 0) return false;
  P.bubbleT = 120 - 15 * bondLevel(t);
  S.hp = 1; num(P.x, P.y - 40, 'BUBBLE!', 'heal'); burst(P.x, P.y - 12, 30, '#73eff7', 80, 0.8, 40);
  return true;
}
// Lantern Crowns: one for each floor completed
function grantCrown(floor) {
  S.flags['crown' + floor] = true; addItem('lantern_crown', 1, true);
  after(3, () => toast('LANTERN CROWN', '#fff6c9', 'FOR COMPLETING FLOOR ' + floor + '. TAKES A SKILL TO RANK 10'));
}

// =====================================================================
//  skills, part two: more skills for everyone, no cooldowns on actives,
//  and training with glim and materials instead of skill points.
// =====================================================================

// ---------------------------------------------------------------- new skills
function NS(id, o) { SKILLS[id] = Object.assign({ max: 10 }, o); }
// Castaway skills: everyone keeps these for good
NS('stone_toss', { cls: 'castaway', name: 'Stone Toss', kind: 'attack', max: 5, unlock: 1, mp: () => 4,
  desc: lv => `Throw a stone up to 75px for ${pc(1.6 + 0.13 * lv)} damage.`, fx: lv => { fxShot('stone', 1.6 + 0.13 * lv); sfx.shoot(); } });
NS('quick_feet', { cls: 'castaway', name: 'Quick Feet', kind: 'passive', max: 5, unlock: 1, desc: lv => `Walking speed +${2 * lv}.`, passive: lv => ({ speed: 2 * lv }) });
NS('recovery', { cls: 'castaway', name: 'Recovery', kind: 'passive', max: 5, unlock: 1, desc: lv => `Recover ${(0.4 * lv).toFixed(1)} more HP and ${(0.2 * lv).toFixed(1)} more MP per second.`, passive: lv => ({ hpRegen: 0.4 * lv, mpRegen: 0.2 * lv }) });
// castaways keep only these three; their training ends by level 8, when they choose a class
const CASTAWAY_GONE = ['power_swing', 'hardy', 'second_wind', 'thrifty'];
for (const id of CASTAWAY_GONE) delete SKILLS[id];
// one more buff and passive for each first-job class, at level 15
NS('war_cry', { cls: 'vanguard', name: 'War Cry', kind: 'buff', unlock: 15, mp: () => 14, dur: () => 90, desc: lv => `Damage +${8 + lv}% for 90s.`, buff: lv => ({ dmgPct: 8 + lv }) });
NS('brace', { cls: 'vanguard', name: 'Brace', kind: 'passive', unlock: 15, desc: lv => `Defence +${2 * lv}%, and ${lv}% more HP.`, passive: lv => ({ defPct: 2 * lv, hpPct: lv }) });
NS('arcane_focus', { cls: 'arcanist', name: 'Arcane Focus', kind: 'buff', unlock: 15, mp: () => 16, dur: () => 90, desc: lv => `Damage +${8 + lv}% for 90s.`, buff: lv => ({ dmgPct: 8 + lv }) });
NS('spell_mastery', { cls: 'arcanist', name: 'Spell Mastery', kind: 'passive', unlock: 15, desc: lv => `Critical chance +${lv}%, critical damage +${5 * lv}%.`, passive: lv => ({ crit: lv, critDmg: 0.05 * lv }) });
NS('quickdraw', { cls: 'ranger', name: 'Quickdraw', kind: 'buff', unlock: 15, mp: () => 14, dur: () => 90, desc: lv => `Damage +${8 + lv}% for 90s.`, buff: lv => ({ dmgPct: 8 + lv }) });
NS('fleet', { cls: 'ranger', name: 'Fleet', kind: 'passive', unlock: 15, desc: lv => `Walking speed +${lv}, dodge +${Math.ceil(lv / 2)}%.`, passive: lv => ({ speed: lv, dodge: Math.ceil(lv / 2) }) });
NS('killing_spree', { cls: 'shade', name: 'Killing Spree', kind: 'buff', unlock: 15, mp: () => 14, dur: () => 90, desc: lv => `Critical chance +${5 + lv}% and critical damage +${10 + 2 * lv}% for 90s.`, buff: lv => ({ crit: 5 + lv, critDmg: 0.1 + 0.02 * lv }) });
NS('venom', { cls: 'shade', name: 'Venom', kind: 'passive', unlock: 15, desc: lv => `Damage +${2 * lv}%.`, passive: lv => ({ dmgPct: 2 * lv }) });

// ---------------------------------------------------------------- no cooldowns on actives
// Attacks and movement skills are limited by MP and by how long they take to perform, as in the old games.
const HEAVY = ['ground_slam', 'arrow_rain', 'bulwark_slam', 'whirlwind', 'flame_wall', 'meteor', 'sanctuary', 'arrow_storm', 'assassinate', 'starfall', 'blast_trap', 'snare_net', 'heal', 'chain_spark', 'mark'];
for (const id in SKILLS) {
  const sk = SKILLS[id];
  if (sk.kind === 'attack' || sk.kind === 'move' || (sk.kind === 'buff' && sk.fx && !sk.buff)) {
    delete sk.cd;
    if (HEAVY.includes(id)) {
      sk.cast = 0.8;
      const base = sk.mp; if (base) sk.mp = lv => Math.round(base(lv) * 1.4);
    }
  }
}

// ---------------------------------------------------------------- training
// Rank 1 costs a little glim. Every rank after that costs more glim and a stack of materials;
// from rank 5 a second, rarer material too. Materials depend on the skill's class.
const TRAIN_MATS = {
  castaway: [['slime_gel', 'crab_claw'], ['seed_husk', 'moth_wing'], ['crab_claw', 'thorn_barb'], ['shroom_cap', 'pond_gel'], ['moth_wing', 'hush_ash'], ['seed_husk', 'spore_sac']],
  vanguard: [['beetle_shell', 'golem_core'], ['golem_core', 'ember_shell'], ['beetle_shell', 'ember_shell'], ['ember_shell', 'root_knot'], ['golem_core', 'bark_plate'], ['beetle_shell', 'hush_ash'], ['ember_shell', 'thorn_barb'], ['golem_core', 'root_knot']],
  arcanist: [['wisp_essence', 'torn_page'], ['torn_page', 'moon_dust'], ['wisp_essence', 'moon_dust'], ['moon_dust', 'hush_ash'], ['torn_page', 'root_knot'], ['wisp_essence', 'spore_sac'], ['moon_dust', 'bark_plate'], ['torn_page', 'hush_ash']],
  ranger: [['shroom_cap', 'boar_tusk'], ['boar_tusk', 'thorn_barb'], ['shroom_cap', 'thorn_barb'], ['boar_tusk', 'root_knot'], ['seed_husk', 'pond_gel'], ['shroom_cap', 'bark_plate'], ['boar_tusk', 'hush_ash'], ['thorn_barb', 'spore_sac']],
  shade: [['rat_tail', 'bilge_claw'], ['bilge_claw', 'barnacle'], ['rat_tail', 'brine_tail'], ['brine_tail', 'barnacle'], ['rat_tail', 'root_knot'], ['bilge_claw', 'hush_ash'], ['brine_tail', 'bark_plate'], ['barnacle', 'spore_sac']],
  f2: [['gloom_gel', 'night_hide'], ['night_spore', 'gloam_essence'], ['night_hide', 'hound_fang'], ['gloam_essence', 'candle_wax'], ['hound_fang', 'bark_heart'], ['candle_wax', 'thorn_ink'], ['bark_heart', 'owl_feather'], ['thorn_ink', 'mossy_core'], ['owl_feather', 'mossy_core'], ['gloom_gel', 'thorn_ink']]
};
// Costs grow exponentially: each rank costs about 1.8 times the glim of the last, and about 1.4 times the materials.
const TRAIN_BASE = { castaway: 12, first: 30, spec: 100 }, TRAIN_GROW = 1.8, MAT_BASE = 2, MAT_GROW = 1.4;
function skillTier(id) { const c = SKILLS[id].cls; return c === 'castaway' ? 'castaway' : SPECS[c] ? 'spec' : 'first'; }
// Genshin-style training: glim every rank (growing ~1.8x), the skill's common material every rank (~1.4x),
// its pristine variant from rank 5, the matching boss material at ranks 8 to 10, and a Lantern Crown for rank 10.
const BOSS_FOR_TIER = { castaway: 'moss_heartwood', first: 'warden_sigil', spec: 'bell_tongue' };
// Nothing is locked by level. Instead each rank asks for materials from monsters around the level that rank
// used to unlock at (the skill's home level + 2 per rank). Train early and you have to go and fight for them.
let MAT_LADDER = null, MAT_FROM = {};
function matLadder() {
  if (MAT_LADDER) return MAT_LADDER;
  const placed = new Set(); for (const id in MAPS) for (const [t] of (MAPS[id].mobs || [])) placed.add(t);
  MAT_LADDER = Object.values(MON).filter(d => placed.has(d.id) && !d.boss && !d.rare && d.drops.length && ITEMS[d.drops[0][0]] && d.dmgMult > 0)
    .map(d => ({ lvl: d.lvl, mat: d.drops[0][0], mon: d.name })).sort((a, b) => a.lvl - b.lvl || (a.mat < b.mat ? -1 : 1));
  for (const e of MAT_LADDER) if (!MAT_FROM[e.mat]) MAT_FROM[e.mat] = e;   // the weakest monster that drops it
  return MAT_LADDER;
}
const skillHome = id => SKILLS[id].unlock || 1;
// where each tier's training ends: castaways by level 7 (a class at 8), first job by level 28 (second job at 30).
const TRAIN_END = { castaway: 20, first: 28, spec: 58 };   // jobs at 8, 30, 60 (third) and 85 (fourth)
function rankLevel(id, to) {
  if (SKILLS[id].tier) return Math.round(rankLvl(to));
  const sk = SKILLS[id], tier = skillTier(id), home = skillHome(id), end = TRAIN_END[tier];
  if (end === undefined || sk.max <= 1) return home + 2 * (to - 1);
  return home + Math.max(0, end - home) * (to - 1) / (sk.max - 1);
}
function rankMat(id, to) {
  const lad = matLadder(), target = rankLevel(id, to), seed = Object.keys(SKILLS).indexOf(id);
  let pool = lad.filter(e => e.lvl <= target && e.lvl >= target - 2);
  if (!pool.length) { const below = lad.filter(e => e.lvl <= target); const top = below.length ? below[below.length - 1].lvl : lad[0].lvl; pool = lad.filter(e => e.lvl === top); }
  return pool[(seed + to) % pool.length].mat;
}
function trainCost(id, to) {
  if (SKILLS[id].tier) return tierCost(id, to);
  const sk = SKILLS[id], tier = skillTier(id);
  const mat = rankMat(id, to);
  const glim = Math.round(TRAIN_BASE[tier] * Math.pow(TRAIN_GROW, to - 1) / 5) * 5;
  const mats = [];
  const n = Math.round(MAT_BASE * Math.pow(MAT_GROW, to - 1));
  if (to >= 2) mats.push([mat, n]);
  if (to >= 5 && tier !== 'castaway' && ITEMS[mat + '_fine']) mats.push([mat + '_fine', Math.ceil(n / 10)]);
  if (to >= 8) mats.push([BOSS_FOR_TIER[tier], to === 10 ? 2 : 1]);
  if (to === 10) mats.push(['lantern_crown', 1]);
  return { glim, mats };
}
function canTrain(id) {
  const sk = SKILLS[id], lv = skRaw(id);
  if (lv >= sk.max || (sk.book && !lv)) return false;
  const c = trainCost(id, lv + 1);
  return S.glim >= c.glim && c.mats.every(([m, n]) => countItem(m) >= n) && (!c.pages || pagesHave(id) >= c.pages);
}
function trainSkill(id) {
  if (!canTrain(id)) return false;
  const lv = skRaw(id), c = trainCost(id, lv + 1);
  S.glim -= c.glim; for (const [m, n] of c.mats) removeItem(m, n); if (c.pages) payPages(id, c.pages);
  S.sp[id] = lv + 1;
  if (lv === 0 && SKILLS[id].kind !== 'passive') bindAuto(id);
  recalc(); sfx.buff(); save();
  return true;
}
function trainableCount() { return S ? skillsOf(S.cls).filter(id => canTrain(id)).length : 0; }
function newSkillsAt(L) { return skillsOf(S.cls).some(id => SKILLS[id].unlock === L); }

// ---------------------------------------------------------------- shortcuts
// Nine shortcuts: the attack button, three skill buttons on the right, two on the left, three on the hotbar.
// Each holds 'basic', 'sk:<skill>' or 'it:<item>', or nothing.
const KEY_SLOTS = ['atk', 'sk1', 'sk2', 'sk3', 'sk4', 'sk5', 'it1', 'it2', 'it3'];
const KEY_NAMES = { atk: ['Attack button', 'Z'], sk1: ['Right 1', 'A'], sk2: ['Right 2', 'S'], sk3: ['Right 3', 'D'], sk4: ['Left 1', 'F'], sk5: ['Left 2', 'G'], it1: ['Hotbar 1', '1'], it2: ['Hotbar 2', '2'], it3: ['Hotbar 3', '3'] };
function bindAuto(id) {
  const v = 'sk:' + id; if (KEY_SLOTS.some(k => S.binds[k] === v)) return;
  const k = ['sk1', 'sk2', 'sk3', 'sk4', 'sk5'].find(k => !S.binds[k]); if (k) S.binds[k] = v;
}
function setBind(slot, v) {
  if (v) for (const k of KEY_SLOTS) if (S.binds[k] === v && v !== 'basic') S.binds[k] = null;
  S.binds[slot] = v || null;
  if (slot === 'atk' && !v) S.binds.atk = 'basic';
}
function bindLabel(v) { if (!v) return ''; if (v === 'basic') return 'Basic attack'; const id = v.slice(3); return v.startsWith('sk:') ? (SKILLS[id] ? SKILLS[id].name : '') : idef(id) ? idef(id).name : ''; }
function migrateSkills() {
  let refund = 0;
  for (const id of CASTAWAY_GONE) if (S.sp[id]) { for (let r = 1; r <= S.sp[id]; r++) refund += Math.round(TRAIN_BASE.castaway * Math.pow(TRAIN_GROW, r - 1) / 5) * 5; delete S.sp[id]; }
  for (const id in S.sp) { if (!SKILLS[id]) delete S.sp[id]; else if (S.sp[id] > SKILLS[id].max) S.sp[id] = SKILLS[id].max; }
  for (const k of KEY_SLOTS) { const v = S.binds[k]; if (v && v.startsWith('sk:') && !SKILLS[v.slice(3)]) S.binds[k] = null; }
  if (refund) { S.glim += refund; setTimeout(() => toast('CASTAWAY SKILLS CHANGED', '#73eff7', 'REFUNDED ' + fmt(refund) + ' GLIM FOR REMOVED SKILLS'), 2500); }
}
function migrateBinds() {
  if (S.binds) { for (const k of KEY_SLOTS) if (!(k in S.binds)) S.binds[k] = k === 'atk' ? 'basic' : null; return; }
  const ss = S.slotsSkill || [], si = S.slotsItem || [];
  S.binds = { atk: 'basic', sk1: ss[0] ? 'sk:' + ss[0] : null, sk2: ss[1] ? 'sk:' + ss[1] : null, sk3: ss[2] ? 'sk:' + ss[2] : null, sk4: null, sk5: null,
    it1: si[0] ? 'it:' + si[0] : null, it2: si[1] ? 'it:' + si[1] : null, it3: si[2] ? 'it:' + si[2] : null };
  delete S.slotsSkill; delete S.slotsItem; delete S.spFree;
}

// =====================================================================
//  skillbooks: very rare drops (1 in 50) from mini-bosses, the roaming rares.
//  Each teaches one skill you can't learn any other way: one per first-job class,
//  two per specialisation. A book only drops for your own class, and second-job
//  books only from mini-bosses of level 30 and up. After the book, train it as usual.
// =====================================================================
const BOOK_CHANCE = 1 / 50;
function BK(id, o) { SKILLS[id] = Object.assign({ max: 10, book: true, unlock: SPECS[o.cls] ? 42 : 18 }, o); }
const qline = (lv, mult, n, col) => { const x0 = P.x, f = P.face, y = P.y; for (let i = 0; i < 4; i++) after(i * 0.09, () => { fxArea(x0 + f * (30 + 34 * i), y - 8, 22, mult, n, null, col); burst(x0 + f * (30 + 34 * i), y - 2, 8, col, 60, 0.4, 300); }); shake = 3; sfx.stomp(); };
// ---- first job
BK('quake_line', { cls: 'vanguard', name: 'Quake Line', kind: 'attack', mp: lv => 12 + lv, desc: lv => `Drive your blade into the ground: four quakes roll forward, each hitting up to 3 enemies for ${pc(1.45 + 0.065 * lv)}.`, fx: lv => qline(lv, 1.45 + 0.065 * lv, 3, '#c28569') });
BK('arcane_orb', { cls: 'arcanist', name: 'Arcane Orb', kind: 'attack', mp: lv => 12 + lv, desc: lv => `A slow orb that passes through every enemy in its path for ${pc(2.55 + 0.13 * lv)}.`, fx: lv => { fxShot('bolt', 2.55 + 0.13 * lv, { pierce: true, range: 100, home: false }); sfx.magic(); } });
BK('double_draw', { cls: 'ranger', name: 'Double Draw', kind: 'buff', mp: () => 18, dur: () => 60, desc: lv => `For 60s, every arrow you fire is followed by a second for ${30 + 3 * lv}% damage.`, buff: lv => ({ partnerArrow: 0.3 + 0.03 * lv }) });
BK('smoke_bomb', { cls: 'shade', name: 'Smoke Bomb', kind: 'attack', mp: () => 14, desc: lv => `A burst of smoke around you: up to 4 enemies take ${pc(1.3 + 0.065 * lv)} and are stunned for ${(1.2 + 0.08 * lv).toFixed(1)}s, and you can't be hit for 1s.`,
  fx: lv => { fxArea(P.x, P.y - 10, 50, 1.3 + 0.065 * lv, 4, m => stunMob(m, 1.2 + 0.08 * lv), '#94b0c2'); P.invuln = Math.max(P.invuln, 1); burst(P.x, P.y - 10, 30, '#566c86', 70, 0.9, -20); sfx.blink(); } });
// ---- Bastion
BK('shield_throw', { cls: 'bastion', name: 'Shield Throw', kind: 'attack', mp: lv => 16 + lv, desc: lv => `Hurl your shield: it bounces between up to 3 enemies for ${pc(3.2 + 0.156 * lv)} each.`, fx: lv => { fxShot('stone', 3.2 + 0.156 * lv, { chain: 2, home: true, range: 100 }); sfx.swing(); } });
BK('last_stand', { cls: 'bastion', name: 'Last Stand', kind: 'buff', mp: () => 26, dur: () => 30, desc: lv => `For 30s: recover ${4 + lv} HP per second even in a fight, and defence +${20 + 2 * lv}%.`, buff: lv => ({ hpRegenAlways: 4 + lv, defPct: 20 + 2 * lv }) });
// ---- Reaver
BK('cyclone_dash', { cls: 'reaver', name: 'Cyclone Dash', kind: 'move', mp: () => 18, dist: lv => 90 + 4 * lv, desc: lv => `Spin forward ${90 + 4 * lv}px, cutting through up to 8 enemies for ${pc(2.55 + 0.13 * lv)}.`,
  fx: lv => { const d = 90 + 4 * lv; P.dash = { t: 0.3, v: P.face * d / 0.3, hit: new Set(), mult: 2.55 + 0.13 * lv, max: 8 }; P.invuln = Math.max(P.invuln, 0.35); sfx.swing(); } });
BK('execution', { cls: 'reaver', name: 'Execution', kind: 'attack', mp: lv => 24 + lv, desc: lv => `A slow overhead blow on up to 3 enemies for ${pc(5.45 + 0.26 * lv)}.`, fx: lv => { fxMelee(46, 5.45 + 0.26 * lv, 3, '#e43b44'); shake = 4; sfx.stomp(); } });
// ---- Pyromancer
BK('ember_barrage', { cls: 'pyromancer', name: 'Ember Barrage', kind: 'attack', mp: lv => 16 + lv, desc: lv => `Three homing embers, each for ${pc(1.75 + 0.091 * lv)}.`, fx: lv => { for (let i = 0; i < 3; i++) after(i * 0.08, () => fxShot('ember', 1.75 + 0.091 * lv, { dy: (i - 1) * 5 })); sfx.magic(); } });
BK('inferno', { cls: 'pyromancer', name: 'Inferno', kind: 'attack', mp: lv => 30 + lv, desc: lv => `Set the ground on both sides of you alight for 5s: enemies in it take ${pc(0.95 + 0.052 * lv)} every half second.`,
  fx: lv => { addZone(P.x - 90, P.x + 90, P.y, 5, 0.95 + 0.052 * lv, 8, '#ef7d57'); sfx.magic(); shake = 2; } });
// ---- Lumen Cleric
BK('smite', { cls: 'cleric', name: 'Smite', kind: 'attack', mp: lv => 18 + lv, desc: lv => `A pillar of light strikes the nearest enemy within 100px for ${pc(5.75 + 0.26 * lv)}.`,
  fx: lv => { const m = nearestMob(P.x, P.y - 12, 100); if (!m) { num(P.x, P.y - 34, 'NO TARGET', 'miss'); return; } const y = m.d.ai === 'float' ? m.y : m.y - m.h / 2;
    for (let i = 0; i < 14; i++) parts.push({ x: m.x + rnd(-3, 3), y: y - 120 + i * 8, vx: 0, vy: 300, t: 0, life: 0.3, col: '#fff6c9', g: 0, streak: true }); fxArea(m.x, y, 14, 5.75 + 0.26 * lv, 1, null, '#fff6c9'); sfx.lantern(); } });
BK('divine_shield', { cls: 'cleric', name: 'Divine Shield', kind: 'buff', mp: () => 24, dur: () => 45, desc: lv => `For 45s, ${12 + lv}% of hits against you are turned aside completely.`, buff: lv => ({ block: 12 + lv }) });
// ---- Warden
BK('hawkeye', { cls: 'warden', name: 'Hawkeye Shot', kind: 'attack', mp: lv => 26 + lv, desc: lv => `A slow, perfect shot that flies twice as far as your other arrows, passing through every enemy for ${pc(5.1 + 0.234 * lv)}.`, fx: lv => { fxShot('arrow', 5.1 + 0.234 * lv, { pierce: true, range: 190 }); sfx.shoot(); shake = 2; } });
BK('volley_step', { cls: 'warden', name: 'Volley Step', kind: 'move', mp: () => 16, dist: lv => 60 + 2 * lv, desc: lv => `Leap back ${60 + 2 * lv}px, loosing three arrows for ${pc(1.45 + 0.078 * lv)} each as you go.`,
  fx: lv => { const d = 60 + 2 * lv; P.vx = -P.face * d / 0.5; P.vy = -184; P.onGround = false; P.ground = null; P.vaultT = 0.5; for (let i = 0; i < 3; i++) after(0.05 + i * 0.1, () => fxShot('arrow', 1.45 + 0.078 * lv, {})); sfx.jump(); } });
// ---- Trapper
BK('caltrops', { cls: 'trapper', name: 'Caltrops', kind: 'attack', mp: lv => 16 + lv, desc: lv => `Scatter caltrops ahead for 6s: enemies walking over them take ${pc(0.7 + 0.039 * lv)} every half second.`,
  fx: lv => { addZone(P.x + P.face * 30, P.x + P.face * 130, P.y, 6, 0.7 + 0.039 * lv, 6, '#a0a7b8'); sfx.swing(); } });
BK('chain_bolt', { cls: 'trapper', name: 'Chain Bolt', kind: 'attack', mp: lv => 18 + lv, desc: lv => `A barbed bolt that jumps between up to 4 enemies for ${pc(2.55 + 0.13 * lv)} each.`, fx: lv => { fxShot('arrow', 2.55 + 0.13 * lv, { chain: 3, home: true }); sfx.shoot(); } });
// ---- Duelist
BK('blade_dance', { cls: 'duelist', name: 'Blade Dance', kind: 'move', mp: () => 16, dist: lv => 80 + 3 * lv, desc: lv => `Dance ${80 + 3 * lv}px forward through up to 5 enemies, cutting each for ${pc(2.9 + 0.13 * lv)}.`,
  fx: lv => { const d = 80 + 3 * lv; P.dash = { t: 0.22, v: P.face * d / 0.22, hit: new Set(), mult: 2.9 + 0.13 * lv, max: 5 }; P.invuln = Math.max(P.invuln, 0.3); sfx.blink(); } });
BK('vital_strike', { cls: 'duelist', name: 'Vital Strike', kind: 'attack', mp: lv => 22 + lv, desc: lv => `Strike one enemy where it hurts: ${pc(3.5 + 0.156 * lv)}, always counted as a critical hit.`,
  fx: lv => fxMelee(38, (3.5 + 0.156 * lv) * ST.critDmg, 1, '#ffcd75') });
// ---- Starthrower
BK('trick_shot', { cls: 'starthrower', name: 'Trick Shot', kind: 'attack', mp: lv => 18 + lv, desc: lv => `A homing star that bursts on the first enemy, hitting up to 5 for ${pc(2.9 + 0.13 * lv)}.`, fx: lv => { fxShot('star', 0, { home: true, explode: { r: 40, mult: 2.9 + 0.13 * lv, max: 5, col: '#c9ccd6' } }); sfx.shoot(); } });
BK('smoke_veil', { cls: 'starthrower', name: 'Smoke Veil', kind: 'buff', mp: () => 20, dur: () => 60, desc: lv => `For 60s, slip ${10 + lv}% of hits and move ${5 + Math.floor(lv / 2)} faster.`, buff: lv => ({ dodge: 10 + lv, speed: 5 + Math.floor(lv / 2) }) });

// ---- the books themselves
for (const id in SKILLS) if (SKILLS[id].book) {
  const sk = SKILLS[id], who = SPECS[sk.cls] ? SPECS[sk.cls].name : CLASSES[sk.cls].name;
  ITEMS['book_' + id] = { name: 'Skillbook: ' + sk.name, type: 'use', icon: 'page', col: SPECS[sk.cls] ? '#b26ef0' : '#41a6f6', price: 0, book: id, desc: `Teaches ${sk.name} (${who} only). ${sk.desc(1)}` };
}
const bookOwned = id => skRaw(id) > 0 || countItem('book_' + id) > 0;
function bookCandidates(lvl) {
  return Object.keys(SKILLS).filter(id => { const sk = SKILLS[id]; if (!sk.book || bookOwned(id)) return false;
    if (sk.cls === S.cls && S.cls !== 'castaway') return true;
    return sk.cls === S.spec && lvl >= 30; });
}
// called when a mini-boss falls
function bookDrop(m, by) {
  if (Math.random() >= BOOK_CHANCE * (window.BOOK_TEST || 1)) return;
  const c = bookCandidates(m.lvl); if (!c.length) return;
  const id = c[irnd(0, c.length - 1)];
  dropItem('book_' + id, m.x, by, 0, 'rare');
  after(0.6, () => toast('A SKILLBOOK!', '#b26ef0', SKILLS[id].name.toUpperCase()));
}
function readBook(d) {
  const id = d.book, sk = SKILLS[id];
  if (sk.tier) return readTierBook(id);
  if (sk.cls !== S.cls && sk.cls !== S.spec) { toast('ONLY A ' + (SPECS[sk.cls] ? SPECS[sk.cls].name : CLASSES[sk.cls].name).toUpperCase() + ' CAN READ THIS', '#ff77a8'); return; }
  if (skRaw(id)) { toast('YOU ALREADY KNOW ' + sk.name.toUpperCase(), '#94b0c2'); return; }
  removeItem('book_' + id, 1); S.sp[id] = 1;
  if (sk.kind !== 'passive') bindAuto(id);
  recalc(); sfx.lantern(); burst(P.x, P.y - 14, 30, '#b26ef0', 70, 1, -20);
  toast('NEW SKILL: ' + sk.name.toUpperCase(), '#b26ef0', 'TRAIN IT IN SKILLS'); save();
}

// =====================================================================
//  weapons replace classes (beta phase 1B)
//  Six weapon types. Your weapon decides your basic attack; swapping
//  between two weapon slots is instant and does a free draw strike;
//  switching weapons inside 3 seconds builds a chain bonus.
//  Effects (Marked, Stunned, Burning, Airborne) live in 12_world.js.
// =====================================================================
// dur: seconds per basic attack. mult is set so damage per second is about level across types,
// with the greatsword trading a little single-target speed for hitting two.
const WTYPES = {
  sword:      { name: 'Sword and shield', short: 'SWORD', basic: 'melee', reach: 32, dur: 0.40, mult: 1.20, targets: 1, icon: 'sword', col: ['#a0a7b8', '#f4f4f4'], blurb: 'Close range, a shield for defence.' },
  greatsword: { name: 'Greatsword', short: 'GREATSWORD', basic: 'melee', reach: 42, dur: 0.55, mult: 1.50, targets: 2, icon: 'greatsword', col: ['#566c86', '#c9ccd6'], blurb: 'Slow, wide swings that hit two at once.' },
  staff:      { name: 'Staff', short: 'STAFF', basic: 'bolt', reach: 55, dur: 0.45, mult: 1.20, targets: 1, icon: 'staff', col: ['#8f563b', '#73eff7'], blurb: 'Homing bolts at medium range.' },
  bow:        { name: 'Longbow', short: 'LONGBOW', basic: 'arrow', reach: 105, dur: 0.45, mult: 1.20, targets: 1, icon: 'bow', col: ['#8f563b', '#c28569'], blurb: 'The longest reach.' },
  daggers:    { name: 'Daggers', short: 'DAGGERS', basic: 'melee', reach: 26, dur: 0.30, mult: 0.90, targets: 1, crit: 5, icon: 'knife', col: ['#a0a7b8', '#f4f4f4'], blurb: 'Very close, very fast, more critical hits.' },
  stars:      { name: 'Throwing stars', short: 'STARS', basic: 'star', reach: 95, dur: 0.45, mult: 0.60, targets: 1, shots: 2, icon: 'star', col: ['#c9ccd6', '#ffcd75'], blurb: 'Two stars at a time, in parallel lines.' }
};
const WTYPE_ORDER = ['sword', 'greatsword', 'staff', 'bow', 'daggers', 'stars'];
const LEGACY_WTYPE = { vanguard: 'sword', arcanist: 'staff', ranger: 'bow', shade: 'daggers', castaway: 'sword' };
const wtypeOf = it => { if (!it) return 'sword'; const d = EQUIP[it.id]; return (d && (d.wtype || LEGACY_WTYPE[d.cls])) || 'sword'; };
const curW = () => wtypeOf(S && S.worn && S.worn.weapon);
const WT = () => WTYPES[curW()];

// ---------------------------------------------------------------- weapon items, levels 1 to 20
// levels ending in 0 (and the level 1 starters) are sold; levels ending in 5 are crafted
const WEAPON_TIERS = [[1, 15, 60], [5, 24, 0], [10, 30, 400], [15, 40, 0], [20, 52, 2600]];
const WEAPON_NAMES = {
  sword:      ['Training Sword', 'Cliffsteel Sword', 'Guard Sword', 'Knight\'s Blade', 'Gatewarden Brand'],
  greatsword: ['Training Greatsword', 'Heavy Cleaver', 'Iron Greatsword', 'Rootsplitter', 'Warden\'s Claymore'],
  staff:      ['Willow Staff', 'Ember Staff', 'Lakeglass Staff', 'Spire Staff', 'Lamp-heart Staff'],
  bow:        ['Hunting Bow', 'Ash Longbow', 'Yew Longbow', 'Hollowheart Bow', 'Warden\'s Greatbow'],
  daggers:    ['Paired Knives', 'Saltsteel Daggers', 'Rogue\'s Daggers', 'Ghostglass Daggers', 'Warden\'s Fangs'],
  stars:      ['Tin Stars', 'Iron Stars', 'Steel Stars', 'Moonsteel Stars', 'Lantern Stars']
};
const TIER_COL = ['#94b0c2', '#c28569', '#38b764', '#41a6f6', '#ffcd75'];
for (const t of WTYPE_ORDER) WEAPON_TIERS.forEach(([lvl, att, price], i) => {
  eq(t + '_' + lvl, { name: WEAPON_NAMES[t][i], slot: 'weapon', wtype: t, cls: null, lvl, att, def: t === 'sword' ? 2 + 2 * i : 0, icon: WTYPES[t].icon, col: TIER_COL[i], price });
});
EQUIP.driftwood_stick.wtype = 'sword'; EQUIP.ash_cudgel.wtype = 'sword';
EQUIP.ash_cudgel.desc = 'A sword-and-shield weapon, minus the shield.';
const weaponIds = lvl => WTYPE_ORDER.map(t => t + '_' + lvl);

// crafting: level 5 from shore materials, level 15 from the inland regions
const WEAPON_CRAFT = {
  sword:      [[['crab_claw', 6], ['slime_gel', 6]], [['beetle_shell', 12], ['golem_core', 3]]],
  greatsword: [[['crab_claw', 8], ['seed_husk', 4]], [['beetle_shell', 10], ['boar_tusk', 6]]],
  staff:      [[['slime_gel', 8], ['seed_husk', 4]], [['wisp_essence', 12], ['torn_page', 4]]],
  bow:        [[['seed_husk', 8], ['slime_gel', 4]], [['boar_tusk', 10], ['shroom_cap', 8]]],
  daggers:    [[['crab_claw', 6], ['seed_husk', 6]], [['rat_tail', 12], ['bilge_claw', 6]]],
  stars:      [[['crab_claw', 5], ['slime_gel', 7]], [['rat_tail', 10], ['wisp_essence', 6]]]
};
// out with the class weapons everywhere floor 1 can reach them
for (let i = RECIPES.length - 1; i >= 0; i--) { const d = EQUIP[RECIPES[i].out]; if (d && d.slot === 'weapon' && d.cls) RECIPES.splice(i, 1); }
for (const t of WTYPE_ORDER) { R('forge', t + '_5', 1, WEAPON_CRAFT[t][0], 60, 5); R('forge', t + '_15', 1, WEAPON_CRAFT[t][1], 500, 15); }
const TOWN_WEAPONS = { crag_shop: ['sword', 'greatsword'], spire_shop: ['staff'], hollow_shop: ['bow'], salt_shop: ['daggers', 'stars'] };
for (const id in NPCS) {
  const n = NPCS[id]; if (!n.shop) continue;
  n.shop = n.shop.filter(x => !(EQUIP[x] && EQUIP[x].slot === 'weapon' && EQUIP[x].cls));
  if (TOWN_WEAPONS[id]) for (const t of TOWN_WEAPONS[id]) n.shop.push(t + '_1', t + '_10');
}
// Garran in Kettle Cross stocks every type: starters, level 10 and level 20
NPCS.garran.shop = weaponIds(1).concat(weaponIds(10), weaponIds(20), NPCS.garran.shop.filter(x => !(EQUIP[x] && EQUIP[x].slot === 'weapon')));
// the trader on Driftwood Isle has the starters, so a second weapon is in reach early
if (NPCS.pell && NPCS.pell.shop) NPCS.pell.shop = NPCS.pell.shop.concat(weaponIds(1));

// ---------------------------------------------------------------- slots, swapping, chains
const CHAIN_WIN = 3, CHAIN_STEP = 0.15, CHAIN_MAX = 3, DRAW_MULT = 1.5, DRAW_CD = 1;
const WEAPON_MASTERS = ['ysolde', 'sorrel', 'rue', 'nell'];
function grantSlot2(by) {
  if ((S.wslots || 1) >= 2) return;
  S.wslots = 2; sfx.lantern();
  toast('SECOND WEAPON SLOT', '#ffcd75', isTouch ? 'EQUIP A SPARE IN THE BAG, THEN TAP SWAP' : 'EQUIP A SPARE IN THE BAG, THEN PRESS W');
  log((by ? NPCS[by].name + ' shows you' : 'You learn') + ' how to carry a second weapon.', '#ffcd75');
  save();
}
// skill shortcuts belong to the weapon type in your hand
const SK_SLOTS = ['sk1', 'sk2', 'sk3', 'sk4', 'sk5'];
function stashBinds(t) { S.wbinds = S.wbinds || {}; const b = {}; for (const k of SK_SLOTS) b[k] = S.binds[k] || null; S.wbinds[t] = b; }
function loadBinds(t) { S.wbinds = S.wbinds || {}; const b = S.wbinds[t]; if (b) for (const k of SK_SLOTS) S.binds[k] = b[k]; }
function swapWeapon() {
  if ((S.wslots || 1) < 2) { toast('ONE WEAPON SLOT', '#94b0c2', 'A WEAPON MASTER CAN TEACH YOU TO CARRY TWO'); return false; }
  if (!S.spare) { toast('NO SECOND WEAPON', '#94b0c2', 'EQUIP ONE IN SLOT 2 FROM THE BAG'); return false; }
  const from = curW();
  stashBinds(from);
  const w = S.worn.weapon; S.worn.weapon = S.spare; S.spare = w;
  const to = curW();
  if (S.wbinds[to]) loadBinds(to); else stashBinds(to);   // a type you haven't held keeps your current shortcuts
  recalc(); refreshTouchSkills(); sfx.equip();
  P.swapT = 0.35;
  burst(P.x, P.y - 12, 10, WTYPES[to].col[1], 40, 0.4, 0);
  // the draw strike: the new weapon's basic attack, harder and free, once a second
  if (P.drawCd <= 0 && P.ko <= 0 && P.stun <= 0 && P.state !== 'climb') {
    P.drawCd = DRAW_CD; P.atkT = 0; startAtk('basic'); P.atkDraw = true; P.drawWin = 0.6;
    chainLink(to, false);
  }
  return true;
}
// a link is any skill (or draw strike) from a different weapon than the last, inside the window
function chainLink(t, move) {
  const c = P.chain;
  if (c && c.t > 0) {
    if (!move && t !== c.w) { c.n = Math.min(CHAIN_MAX, c.n + 1); c.w = t; if (c.n > 0) num(P.x, P.y - 44, 'CHAIN +' + Math.round(c.n * chainStep() * 100) + '%', 'xp'); }
    c.t = chainWin();
  } else if (!move) P.chain = { n: 0, w: t, t: chainWin() };
}
// Swap Mastery (a universal passive) widens the window and adds to each link
const chainWin = () => CHAIN_WIN + ((ST && ST.chainWin) || 0), chainStep = () => CHAIN_STEP + ((ST && ST.chainStep) || 0);
const chainBonus = () => P.chain && P.chain.t > 0 ? P.chain.n * chainStep() : 0;
function wearSpare(uid) {
  if ((S.wslots || 1) < 2) return;
  const k = S.inv.equip.findIndex(e => e.uid === uid); if (k < 0) return;
  const it = S.inv.equip[k], d = EQUIP[it.id];
  if (d.slot !== 'weapon') return;
  if (!canWear(it)) { toast('NEEDS LEVEL ' + d.lvl, '#ff77a8'); return; }
  S.inv.equip.splice(k, 1);
  if (S.spare) S.inv.equip.push(S.spare);
  S.spare = it; sfx.equip(); save();
}
function unwearSpare() { if (!S.spare) return; S.inv.equip.push(S.spare); S.spare = null; save(); }

// =====================================================================
//  tier I skillbooks (beta phase 2)
//  Six weapons x seven roles = 42 books, plus universal passives.
//  Numbers come from role templates, not hand-picked: each role says how many casts it should take to kill
//  one monster of the level the rank is meant for (rank 1 at level 1, rank 10 at level 40), and the
//  multiplier is that level's hits-to-kill divided by the casts. Change a template and every book follows.
//  Active skills and masteries work only while you hold their weapon; buffs last through swaps, one of each
//  kind (Offence, Defence, Utility) at a time; universal passives always work.
// =====================================================================
const TIER1 = { L1: 1, L10: 40 };
const ROLES = {
  main:     { name: 'Main',     c: [2.0, 1.5], mp: 0.03, cast: 0.45, kind: 'attack', targets: 1 },
  area:     { name: 'Area',     c: [3.0, 2.2], mp: 0.07, cast: 0.55, kind: 'attack', targets: 5 },
  opener:   { name: 'Opener',   c: [3.5, 2.6], mp: 0.04, cast: 0.45, kind: 'attack', targets: 1 },
  finisher: { name: 'Finisher', c: [2.5, 1.8], ca: [1.0, 0.7], mp: 0.10, cast: 0.8, kind: 'attack', targets: 1 },
  movement: { name: 'Movement', c: [4.0, 4.0], mp: 0.02, cast: 0, kind: 'move', targets: 5 },
  buff:     { name: 'Buff',     mp: 0.12, kind: 'buff' },
  mastery:  { name: 'Mastery',  kind: 'passive' }
};
const ROLE_ORDER = ['main', 'area', 'opener', 'finisher', 'movement', 'buff', 'mastery'];
const lerp9 = (a, b, r) => a + (b - a) * (r - 1) / 9;
const rankLvl = r => lerp9(TIER1.L1, TIER1.L10, r);
// damage per target per cast, as a multiple of your hit
function roleMult(role, r, affected) { const R = ROLES[role], c = affected && R.ca ? R.ca : R.c; return HITS_TO_KILL(rankLvl(r)) / lerp9(c[0], c[1], r); }
const FX_NAME = { mark: 'Marked', stun: 'Stunned', burn: 'Burning', air: 'Airborne' };
const WEAPON_FX = { sword: 'stun', greatsword: 'air', staff: 'burn', bow: 'mark', daggers: 'stun', stars: 'air' };
const BOOKS = [];       // every weapon and universal book, in display order
function TB(id, o) {
  const R = ROLES[o.role];
  const sk = SKILLS[id] = Object.assign({ max: 10, book: true, tier: 1, unlock: 1, kind: R.kind }, o);
  if (R.mp) sk.mp = () => Math.max(1, Math.round((ST ? ST.mmp : 50) * R.mp));
  if (R.cast !== undefined) sk.cast = R.cast;
  // per-hit multiplier: the role's total split across the hits a single target takes
  // a certain critical hit is paid for out of the multiplier, so the role's casts per kill still hold
  const cr = o.alwaysCrit ? 1.5 : 1;
  sk.m = lv => roleMult(o.role, Math.max(1, lv)) / (o.hits || 1) / cr;
  sk.ma = lv => roleMult(o.role, Math.max(1, lv), true) / (o.hits || 1) / cr;
  sk.tg = lv => (o.targets || R.targets || 1) + (lv >= 5 && (o.role === 'main' || o.role === 'area') ? 1 : 0) + (lv >= 10 && o.role === 'main' ? 1 : 0) + (lv >= 10 && o.role === 'opener' ? 1 : 0);
  sk.efT = lv => lv >= 5 ? 1.3 : 1;        // openers: effects last 30% longer from rank 5
  BOOKS.push(id);
  return sk;
}

const tgt = n => n === 1 ? '1 enemy' : 'up to ' + n + ' enemies';

// ---------------------------------------------------------------- what skills do
// every skill hit goes through here: effect payoffs, Opportunist, then the skill's own effect
function skillHit(m, id, mult) {
  const sk = SKILLS[id], lv = skLv(id);
  let k = mult;
  const has = sk.cash && hasEffect(m, sk.cash);
  if (has) k = sk.role === 'finisher' ? sk.ma(lv) * (mult / sk.m(lv)) : k * 1.5;
  if (ST.opportunist && effectsOn(m).length) k *= 1 + ST.opportunist / 100;
  if (sk.alwaysCrit) P.forceCrit = true;
  const hit = hitMob(m, k);
  P.forceCrit = false;
  if (!hit) return false;
  if (has && sk.role === 'finisher') num(m.x, fxY(m) - 10, FX_NAME[sk.cash].toUpperCase() + '!', 'crit');
  if (has && sk.cash === 'burn' && sk.detonate) consumeEffect(m, 'burn');
  if (has && sk.spread) for (const o of mobs) if (!o.dead && o !== m && Math.abs(o.x - m.x) < 70 && !o.burn) applyEffect(o, 'burn', { mult: 0.4 * sk.m(lv) });
  const fx = sk.apply || (lv >= 10 && sk.r10fx) || (lv >= 10 && sk.role === 'movement' ? WEAPON_FX[sk.w] : null);
  if (fx && !m.dead && sk.apply) { tutFlag('tut_setup'); m.fxBy = sk.w; }
  if (fx && !m.dead) applyEffect(m, fx, { t: fx === 'stun' ? (sk.stunT || 1.75) * sk.efT(lv) : fx === 'mark' ? 20 * sk.efT(lv) : undefined, mult: fx === 'burn' ? (sk.burnMult || 0.5) * sk.m(lv) * ((100 + (ST.burnPct || 0)) / 100) : undefined });
  return true;
}
const faceRange = (x1, x2) => P.face > 0 ? [P.x - 4, P.x + x2] : [P.x - x2, P.x + 4];
function strike(id, reach, n, col, around) {
  const lv = skLv(id), sk = SKILLS[id];
  meleeHit(reach, sk.m(lv), n, col, around, null, id);
}
function nova(id, r, n, col) {
  const lv = skLv(id), sk = SKILLS[id], y = P.y - 10;
  const tg = mobs.filter(m => !m.dead && m.appear <= 0 && Math.abs(m.x - P.x) < r + m.w / 2 && Math.abs((m.d.ai === 'float' ? m.y : m.y - m.h / 2) - y) < 40).sort((a, b) => Math.abs(a.x - P.x) - Math.abs(b.x - P.x));
  tg.slice(0, n).forEach(m => skillHit(m, id, sk.m(lv)));
  for (let i = 0; i < 26; i++) { const a = Math.random() * Math.PI * 2, d = Math.random() * r; parts.push({ x: P.x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.4, vx: Math.cos(a) * 40, vy: -20 - Math.random() * 30, t: 0, life: 0.5, col, g: 0 }); }
}
// arrows or stars falling on a stretch in front of you
// the rain covers from just behind you to `reach` ahead (so monsters hovering on you are caught), nearest first
function rain(id, reach, n, col) {
  const lv = skLv(id), sk = SKILLS[id];
  const x0 = P.x - P.face * 8, x1 = P.x + P.face * (16 + reach), lo = Math.min(x0, x1), hi = Math.max(x0, x1), py = P.y;
  for (let i = 0; i < 16; i++) parts.push({ x: rnd(lo, hi), y: py - 90 - rnd(0, 40), vx: 0, vy: 380, t: 0, life: 0.3, col, g: 0, streak: true });
  after(0.25, () => { let c = 0; for (const m of mobs.slice().sort((a, b) => Math.abs(a.x - P.x) - Math.abs(b.x - P.x))) { if (c >= n) break; if (!m.dead && m.x > lo && m.x < hi && m.y > py - 80 && m.y < py + 40) { skillHit(m, id, sk.m(lv)); c++; } } });
}
function fire(id, kind, opts = {}) { shoot(kind, SKILLS[id].m(skLv(id)) * (opts.k || 1), Object.assign({ sk: id }, opts)); }
function nearestAhead(range) {
  let best = null, bd = range;
  for (const m of mobs) { if (m.dead || m.appear > 0) continue; const dx = (m.x - P.x) * P.face; if (dx < -10 || dx > range) continue; const d = Math.hypot(m.x - P.x, (m.y - m.h / 2) - P.y); if (d < bd) { bd = d; best = m; } }
  return best;
}

// ---------------------------------------------------------------- sword and shield
TB('sw_cleave', { w: 'sword', role: 'main', name: 'Cleave', desc: lv => `Cut ${tgt(SKILLS.sw_cleave.tg(lv))} in front for ${pc(SKILLS.sw_cleave.m(lv))}.`, fx: lv => strike('sw_cleave', 40, SKILLS.sw_cleave.tg(lv), '#e43b44') });
TB('sw_slam', { w: 'sword', role: 'area', name: 'Ground Slam', r10fx: 'air', desc: lv => `Slam the ground, hitting ${tgt(SKILLS.sw_slam.tg(lv))} on both sides for ${pc(SKILLS.sw_slam.m(lv))}.` + (lv >= 10 ? ' Knocks them up.' : ''), fx: lv => { nova('sw_slam', 62, SKILLS.sw_slam.tg(lv), '#ffcd75'); shake = 4; sfx.stomp(); } });
TB('sw_bash', { w: 'sword', role: 'opener', name: 'Shield Bash', apply: 'stun', desc: lv => `Bash ${tgt(SKILLS.sw_bash.tg(lv))} for ${pc(SKILLS.sw_bash.m(lv))} and stun them for ${(1.75 * SKILLS.sw_bash.efT(lv)).toFixed(1)}s.`, fx: lv => strike('sw_bash', 34, SKILLS.sw_bash.tg(lv), '#c9ccd6') });
TB('sw_throw', { w: 'sword', role: 'finisher', name: 'Shield Throw', cash: 'air', desc: lv => `Hurl your shield for ${pc(SKILLS.sw_throw.m(lv))}, or ${pc(SKILLS.sw_throw.ma(lv))} against an Airborne enemy.`, fx: lv => { fire('sw_throw', 'stone', { range: 110, knock: 80 }); sfx.shoot(); } });
TB('sw_charge', { w: 'sword', role: 'movement', name: 'Bulwark Charge', desc: lv => `Dash ${Math.round(70 * (lv >= 5 ? 1.2 : 1))}px, hitting up to 5 on the way for ${pc(SKILLS.sw_charge.m(lv))} and knocking them back.`, fx: lv => { const d = 70 * (lv >= 5 ? 1.2 : 1); P.dash = { t: 0.24, v: P.face * d / 0.24, hit: new Set(), mult: SKILLS.sw_charge.m(lv), max: 5, sk: 'sw_charge' }; P.invuln = Math.max(P.invuln, 0.3); sfx.swing(); } });
TB('sw_iron', { w: 'sword', role: 'buff', bkind: 'Defence', name: 'Iron Skin', dur: lv => 90 + (lv >= 5 ? 30 : 0), buff: lv => Object.assign({ def: 5 + 2 * lv }, lv >= 10 ? { hpRegenAlways: 2 } : {}), desc: lv => `Defence +${5 + 2 * lv} for ${90 + (lv >= 5 ? 30 : 0)}s.` + (lv >= 10 ? ' Also recover 2 HP a second.' : '') });
TB('sw_guard', { w: 'sword', role: 'mastery', name: 'Guardian', desc: lv => `While you hold a sword and shield: ${lv >= 5 ? 20 : 15}% more damage and ${lv >= 10 ? 20 : 10}% more defence.`, mastery: lv => ({ dmgPct: lv >= 5 ? 20 : 15, defPct: lv >= 10 ? 20 : 10 }) });

// ---------------------------------------------------------------- greatsword
TB('gs_swing', { w: 'greatsword', role: 'main', name: 'Power Swing', desc: lv => `A heavy swing at ${tgt(SKILLS.gs_swing.tg(lv))} for ${pc(SKILLS.gs_swing.m(lv))}.`, fx: lv => strike('gs_swing', 48, SKILLS.gs_swing.tg(lv), '#73eff7') });
TB('gs_sweep', { w: 'greatsword', role: 'area', name: 'Reaving Sweep', cash: 'burn', spread: true, r10fx: 'air', desc: lv => `Sweep through ${tgt(SKILLS.gs_sweep.tg(lv))} for ${pc(SKILLS.gs_sweep.m(lv))}. Burning enemies take 50% more and spread the fire to those beside them.` + (lv >= 10 ? ' Knocks them up.' : ''), fx: lv => strike('gs_sweep', 64, SKILLS.gs_sweep.tg(lv), '#ef7d57') });
TB('gs_quake', { w: 'greatsword', role: 'opener', name: 'Rising Quake', apply: 'air', targets: 3, desc: lv => `A quake rolls forward, knocking ${tgt(SKILLS.gs_quake.tg(lv))} into the air for ${pc(SKILLS.gs_quake.m(lv))}.`, fx: lv => { const sk = SKILLS.gs_quake, n = sk.tg(lv), x0 = P.x, f = P.face, y = P.y; const hit = new Set(); for (let i = 0; i < 3; i++) after(i * 0.08, () => { for (const m of mobs) { if (hit.size >= n || m.dead || hit.has(m)) continue; const dx = (m.x - x0) * f; if (dx > 10 + 30 * i && dx < 46 + 30 * i && Math.abs(m.y - y) < 30) { hit.add(m); skillHit(m, 'gs_quake', sk.m(lv)); } } burst(x0 + f * (28 + 30 * i), y, 8, '#c28569', 60, 0.4, 300); }); sfx.stomp(); } });
TB('gs_exec', { w: 'greatsword', role: 'finisher', name: 'Execution', cash: 'stun', desc: lv => `A slow overhead blow for ${pc(SKILLS.gs_exec.m(lv))}, or ${pc(SKILLS.gs_exec.ma(lv))} against a Stunned enemy.`, fx: lv => { strike('gs_exec', 44, SKILLS.gs_exec.tg(lv), '#ffcd75'); shake = 3; } });
TB('gs_leap', { w: 'greatsword', role: 'movement', name: 'Leap Strike', desc: lv => `Leap forward and land on up to 5 enemies for ${pc(SKILLS.gs_leap.m(lv))}.`, fx: lv => { P.vx = P.face * 150 * (lv >= 5 ? 1.2 : 1); P.vy = -260; P.onGround = false; P.ground = null; P.leap = { sk: 'gs_leap' }; sfx.jump(); } });
TB('gs_blood', { w: 'greatsword', role: 'buff', bkind: 'Offence', name: 'Bloodlust', dur: lv => 90 + (lv >= 5 ? 30 : 0), buff: lv => Object.assign({ dmgPct: 15 + lv, defPct: -10 }, lv >= 10 ? { crit: 5 } : {}), desc: lv => `${15 + lv}% more damage and 10% less defence for ${90 + (lv >= 5 ? 30 : 0)}s.` + (lv >= 10 ? ' Critical chance +5%.' : '') });
TB('gs_mast', { w: 'greatsword', role: 'mastery', name: 'Two-Hand Mastery', desc: lv => `While you hold a greatsword: ${lv >= 5 ? 20 : 15}% more damage and +${lv >= 10 ? 10 : 5}% critical chance.`, mastery: lv => ({ dmgPct: lv >= 5 ? 20 : 15, crit: lv >= 10 ? 10 : 5 }) });

// ---------------------------------------------------------------- staff
TB('st_orb', { w: 'staff', role: 'main', name: 'Arcane Orb', desc: lv => `A homing orb for ${pc(SKILLS.st_orb.m(lv))}` + (SKILLS.st_orb.tg(lv) > 1 ? `, jumping on to ${SKILLS.st_orb.tg(lv) - 1} more.` : '.'), fx: lv => { fire('st_orb', 'bolt', { chain: SKILLS.st_orb.tg(lv) - 1, range: 80 }); sfx.magic(); } });
TB('st_fireball', { w: 'staff', role: 'area', name: 'Fireball', r10fx: 'burn', desc: lv => `A fireball that bursts on ${tgt(SKILLS.st_fireball.tg(lv))} for ${pc(SKILLS.st_fireball.m(lv))}.` + (lv >= 10 ? ' Sets them Burning.' : ''), fx: lv => { fire('st_fireball', 'ember', { range: 100, explode: { r: 52, max: SKILLS.st_fireball.tg(lv), col: '#ef7d57' } }); sfx.magic(); } });
TB('st_ember', { w: 'staff', role: 'opener', name: 'Ember Bolt', apply: 'burn', burnMult: 0.6, desc: lv => `A homing bolt for ${pc(SKILLS.st_ember.m(lv))} that sets the target Burning.` + (lv >= 10 ? ' Then jumps to a second enemy.' : ''), fx: lv => { fire('st_ember', 'ember', { range: 90, chain: lv >= 10 ? 1 : 0 }); sfx.magic(); } });
TB('st_meteor', { w: 'staff', role: 'finisher', name: 'Meteor', cash: 'burn', detonate: true, targets: 3, desc: lv => `Call down a meteor on the nearest enemy ahead: ${pc(SKILLS.st_meteor.m(lv))} to ${tgt(3)}, or ${pc(SKILLS.st_meteor.ma(lv))} to those Burning, whose fire bursts at once.`, fx: lv => { const t = nearestAhead(130); const x = t ? t.x : P.x + P.face * 70, y = t ? t.y : P.y; for (let i = 0; i < 10; i++) parts.push({ x: x + rnd(-6, 6) - 40, y: y - 120 + i * 4, vx: 160, vy: 480, t: 0, life: 0.25, col: '#ffa040', g: 0, streak: true }); after(0.25, () => { const sk = SKILLS.st_meteor; let c = 0; for (const m of mobs.slice().sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))) { if (c >= 3) break; if (!m.dead && Math.abs(m.x - x) < 44 + m.w / 2 && Math.abs(m.y - y) < 50) { skillHit(m, 'st_meteor', sk.m(lv)); c++; } } burst(x, y - 8, 30, '#ef7d57', 120, 0.6, 200); shake = 4; sfx.stomp(); }); } });
TB('st_blink', { w: 'staff', role: 'movement', name: 'Blink', desc: lv => `Teleport ${Math.round(70 * (lv >= 5 ? 1.2 : 1))}px ahead, hitting up to 5 enemies you pass for ${pc(SKILLS.st_blink.m(lv))}. Works in the air.`, fx: lv => { const sk = SKILLS.st_blink, d = 70 * (lv >= 5 ? 1.2 : 1), x0 = P.x, nx = clamp(P.x + P.face * d, 8, M.w - 8); burst(P.x, P.y - 12, 14, '#b26ef0', 40, 0.5, 0); let c = 0; for (const m of mobs) { if (c >= 5) break; if (!m.dead && m.x > Math.min(x0, nx) && m.x < Math.max(x0, nx) && Math.abs(m.y - P.y) < 30) { skillHit(m, 'st_blink', sk.m(lv)); c++; } } P.x = nx; P.invuln = Math.max(P.invuln, 0.25); sfx.blink(); burst(P.x, P.y - 12, 14, '#73eff7', 40, 0.5, 0); if (P.onGround && P.ground && (P.x < P.ground.x1 || P.x > P.ground.x2)) { P.onGround = false; P.ground = null; } } });
TB('st_ward', { w: 'staff', role: 'buff', bkind: 'Defence', name: 'Mana Ward', dur: lv => 90 + (lv >= 5 ? 30 : 0), buff: lv => Object.assign({ ward: 0.3 + 0.03 * lv }, lv >= 10 ? { mpRegen: 2 } : {}), desc: lv => `${30 + 3 * lv}% of damage you take comes off MP instead of HP, for ${90 + (lv >= 5 ? 30 : 0)}s.` + (lv >= 10 ? ' Also recover 2 MP a second.' : '') });
TB('st_kindle', { w: 'staff', role: 'mastery', name: 'Kindling', desc: lv => `While you hold a staff: ${lv >= 5 ? 20 : 15}% more damage, and your burns deal ${lv >= 10 ? 60 : 30}% more.`, mastery: lv => ({ dmgPct: lv >= 5 ? 20 : 15, burnPct: lv >= 10 ? 60 : 30 }) });

// ---------------------------------------------------------------- longbow
TB('bw_twin', { w: 'bow', role: 'main', name: 'Twin Shot', hits: 2, desc: lv => `Two arrows, each for ${pc(SKILLS.bw_twin.m(lv))}` + (lv >= 5 ? ', each passing through one enemy' : '') + (lv >= 10 ? ', and a third (the three share the damage of two, spread wider)' : '') + '.', fx: lv => { const o = { pierce: lv >= 5, k: lv >= 10 ? 2 / 3 : 1 }; fire('bw_twin', 'arrow', Object.assign({ dy: -2 }, o)); after(0.06, () => fire('bw_twin', 'arrow', Object.assign({ dy: 2 }, o))); if (lv >= 10) after(0.12, () => fire('bw_twin', 'arrow', o)); sfx.shoot(); } });
TB('bw_rain', { w: 'bow', role: 'area', name: 'Fire Arrows', apply: 'burn', burnMult: 0.3, desc: lv => `Burning arrows fall ahead of you on ${tgt(SKILLS.bw_rain.tg(lv))} for ${pc(SKILLS.bw_rain.m(lv))}, setting them Burning.`, fx: lv => { rain('bw_rain', 90, SKILLS.bw_rain.tg(lv), '#ef7d57'); sfx.shoot(); } });
TB('bw_pierce', { w: 'bow', role: 'opener', name: 'Piercing Arrow', apply: 'mark', targets: 4, desc: lv => `An arrow that passes through ${tgt(SKILLS.bw_pierce.tg(lv))} for ${pc(SKILLS.bw_pierce.m(lv))}, Marking each.`, fx: lv => { fire('bw_pierce', 'arrow', { pierce: true, range: 140, maxHits: SKILLS.bw_pierce.tg(lv) }); sfx.shoot(); } });
TB('bw_hawk', { w: 'bow', role: 'finisher', name: 'Hawkeye Shot', cash: 'mark', desc: lv => `A long, careful shot for ${pc(SKILLS.bw_hawk.m(lv))}, or ${pc(SKILLS.bw_hawk.ma(lv))} against a Marked enemy.`, fx: lv => { fire('bw_hawk', 'arrow', { range: 160 }); sfx.shoot(); } });
TB('bw_vault', { w: 'bow', role: 'movement', name: 'Vault', desc: lv => `Backflip ${Math.round(60 * (lv >= 5 ? 1.2 : 1))}px away, loosing an arrow for ${pc(SKILLS.bw_vault.m(lv))} as you go.`, fx: lv => { const d = 60 * (lv >= 5 ? 1.2 : 1); P.vx = -P.face * d / 0.5; P.vy = -184; P.onGround = false; P.ground = null; P.vaultT = 0.5; fire('bw_vault', 'arrow', { pierce: true, maxHits: 5 }); sfx.jump(); } });
TB('bw_aim', { w: 'bow', role: 'buff', bkind: 'Offence', name: 'Steady Aim', dur: lv => 90 + (lv >= 5 ? 30 : 0), buff: lv => Object.assign({ crit: 10 + 2 * lv }, lv >= 10 ? { acc: 20 } : {}), desc: lv => `Critical chance +${10 + 2 * lv}% for ${90 + (lv >= 5 ? 30 : 0)}s.` + (lv >= 10 ? ' Accuracy +20.' : '') });
TB('bw_mast', { w: 'bow', role: 'mastery', name: 'Bow Mastery', desc: lv => `While you hold a longbow: ${lv >= 5 ? 20 : 15}% more damage and +${lv >= 10 ? 20 : 10} accuracy, so fewer misses on stronger monsters.`, mastery: lv => ({ dmgPct: lv >= 5 ? 20 : 15, acc: lv >= 10 ? 20 : 10 }) });

// ---------------------------------------------------------------- daggers
TB('dg_fang', { w: 'daggers', role: 'main', name: 'Twin Fang', hits: 2, desc: lv => `Two quick cuts on ${tgt(SKILLS.dg_fang.tg(lv))}, each for ${pc(SKILLS.dg_fang.m(lv))}.`, fx: lv => { strike('dg_fang', 30, SKILLS.dg_fang.tg(lv), '#f4f4f4'); after(0.08, () => strike('dg_fang', 30, SKILLS.dg_fang.tg(lv))); } });
TB('dg_smoke', { w: 'daggers', role: 'area', name: 'Smoke Bomb', apply: 'stun', stunT: 1, desc: lv => `A burst of smoke around you: ${tgt(SKILLS.dg_smoke.tg(lv))} take ${pc(SKILLS.dg_smoke.m(lv))} and are stunned for ${(1 * SKILLS.dg_smoke.efT(lv)).toFixed(1)}s.`, fx: lv => { nova('dg_smoke', 52, SKILLS.dg_smoke.tg(lv), '#94b0c2'); sfx.blink(); } });
TB('dg_mark', { w: 'daggers', role: 'opener', name: 'Mark for Death', apply: 'mark', desc: lv => `Flick a blade at ${tgt(SKILLS.dg_mark.tg(lv))} ahead for ${pc(SKILLS.dg_mark.m(lv))} and Mark them for ${Math.round(20 * SKILLS.dg_mark.efT(lv))}s: they take 20% more damage from everything.`, fx: lv => { const n = SKILLS.dg_mark.tg(lv), done = new Set(); for (let i = 0; i < n; i++) { let best = null, bd = 120; for (const m of mobs) { if (m.dead || done.has(m)) continue; const dx = (m.x - P.x) * P.face; if (dx < -10 || dx > 120) continue; if (dx < bd) { bd = dx; best = m; } } if (best) { done.add(best); skillHit(best, 'dg_mark', SKILLS.dg_mark.m(lv)); } } if (!done.size) num(P.x, P.y - 34, 'NO TARGET', 'miss'); sfx.magic(); } });
TB('dg_assn', { w: 'daggers', role: 'finisher', name: 'Assassinate', cash: 'stun', alwaysCrit: true, desc: lv => `A certain critical hit for ${pc(SKILLS.dg_assn.m(lv) * ST.critDmg)}, or ${pc(SKILLS.dg_assn.ma(lv) * ST.critDmg)} against a Stunned enemy.`, fx: lv => strike('dg_assn', 32, SKILLS.dg_assn.tg(lv), '#b13e53') });
TB('dg_step', { w: 'daggers', role: 'movement', name: 'Shadow Step', desc: lv => `Step through the nearest enemy ahead (up to ${Math.round(100 * (lv >= 5 ? 1.2 : 1))}px) and cut it for ${pc(SKILLS.dg_step.m(lv))} on the way.`, fx: lv => { const t = nearestAhead(100 * (lv >= 5 ? 1.2 : 1)); burst(P.x, P.y - 12, 12, '#333c57', 40, 0.5, 0); if (t) { P.x = clamp(t.x + P.face * (t.w / 2 + 10), 8, M.w - 8); skillHit(t, 'dg_step', SKILLS.dg_step.m(lv)); P.face = -P.face; } else P.x = clamp(P.x + P.face * 60, 8, M.w - 8); P.invuln = Math.max(P.invuln, 0.25); sfx.blink(); if (P.onGround && P.ground && (P.x < P.ground.x1 || P.x > P.ground.x2)) { P.onGround = false; P.ground = null; } } });
TB('dg_spree', { w: 'daggers', role: 'buff', bkind: 'Offence', name: 'Killing Spree', dur: lv => 90 + (lv >= 5 ? 30 : 0), buff: lv => Object.assign({ critDmg: (20 + 3 * lv) / 100 }, lv >= 10 ? { speed: 10 } : {}), desc: lv => `Critical hits deal ${20 + 3 * lv}% more for ${90 + (lv >= 5 ? 30 : 0)}s.` + (lv >= 10 ? ' Speed +10.' : '') });
TB('dg_mast', { w: 'daggers', role: 'mastery', name: 'Dagger Mastery', desc: lv => `While you hold daggers: ${lv >= 5 ? 20 : 15}% more damage and ${lv >= 10 ? 40 : 20}% more critical damage.`, mastery: lv => ({ dmgPct: lv >= 5 ? 20 : 15, critDmg: lv >= 10 ? 0.4 : 0.2 }) });

// ---------------------------------------------------------------- throwing stars
TB('sr_volley', { w: 'stars', role: 'main', name: 'Star Volley', hits: 3, desc: lv => `Three stars in parallel lines, each for ${pc(SKILLS.sr_volley.m(lv))}` + (lv >= 5 ? ', each passing through one enemy' : '') + '.', fx: lv => { [-5, 0, 5].forEach((dy, i) => after(i * 0.04, () => fire('sr_volley', 'star', { dy, pierce: lv >= 5, maxHits: lv >= 10 ? 3 : 2 }))); sfx.shoot(); } });
TB('sr_fall', { w: 'stars', role: 'area', name: 'Starfall', cash: 'air', desc: lv => `Stars rain on ${tgt(SKILLS.sr_fall.tg(lv))} ahead for ${pc(SKILLS.sr_fall.m(lv))}; Airborne enemies take 50% more.`, fx: lv => { rain('sr_fall', 90, SKILLS.sr_fall.tg(lv), '#ffcd75'); sfx.shoot(); } });
TB('sr_trick', { w: 'stars', role: 'opener', name: 'Trick Shot', apply: 'air', desc: lv => `A rising star that knocks ${tgt(SKILLS.sr_trick.tg(lv))} into the air for ${pc(SKILLS.sr_trick.m(lv))}.`, fx: lv => { fire('sr_trick', 'star', { pierce: lv >= 10, maxHits: SKILLS.sr_trick.tg(lv) }); sfx.shoot(); } });
TB('sr_rico', { w: 'stars', role: 'finisher', name: 'Ricochet Star', cash: 'mark', targets: 3, desc: lv => `A heavy star for ${pc(SKILLS.sr_rico.m(lv))} that bounces on to ${2 + (ST && ST.bounce || 0)} more, Marked enemies first; Marked enemies take ${pc(SKILLS.sr_rico.ma(lv))}.`, fx: lv => { fire('sr_rico', 'star', { chain: 2 + (ST.bounce || 0), preferMarked: true, range: 110 }); sfx.shoot(); } });
TB('sr_tumble', { w: 'stars', role: 'movement', name: 'Tumble', desc: lv => `Roll ${Math.round(70 * (lv >= 5 ? 1.2 : 1))}px through enemies, untouchable, hitting up to 5 for ${pc(SKILLS.sr_tumble.m(lv))}.`, fx: lv => { const d = 70 * (lv >= 5 ? 1.2 : 1); P.dash = { t: 0.3, v: P.face * d / 0.3, hit: new Set(), mult: SKILLS.sr_tumble.m(lv), max: 5, sk: 'sr_tumble', soft: true }; P.invuln = Math.max(P.invuln, 0.35); sfx.jump(); } });
TB('sr_partner', { w: 'stars', role: 'buff', bkind: 'Utility', name: 'Shadow Partner', dur: lv => 90 + (lv >= 5 ? 30 : 0), buff: lv => ({ partner: 0.3 + 0.02 * lv + (lv >= 10 ? 0.1 : 0) }), desc: lv => `A shadow copies every star you throw at ${Math.round((0.3 + 0.02 * lv + (lv >= 10 ? 0.1 : 0)) * 100)}% for ${90 + (lv >= 5 ? 30 : 0)}s. Only stars.` });
TB('sr_mast', { w: 'stars', role: 'mastery', name: 'Star Mastery', desc: lv => `While you hold stars: ${lv >= 5 ? 20 : 15}% more damage, and Ricochet Star bounces ${lv >= 10 ? 2 : 1} more time${lv >= 10 ? 's' : ''}.`, mastery: lv => ({ dmgPct: lv >= 5 ? 20 : 15, bounce: lv >= 10 ? 2 : 1 }) });

// ---------------------------------------------------------------- universal passives (any weapon)
function UB(id, o) { const sk = SKILLS[id] = Object.assign(SKILLS[id] || {}, { max: 10, book: true, tier: 1, unlock: 1, kind: 'passive', role: 'universal', universal: true }, o); delete sk.cls; BOOKS.push(id); return sk; }
UB('recovery', { name: 'Recovery', desc: lv => `Recover ${(0.4 * lv).toFixed(1)} more HP a second.`, passive: lv => ({ hpRegen: 0.4 * lv }) });
UB('quick_feet', { name: 'Quick Feet', desc: lv => `Speed +${lv}.`, passive: lv => ({ speed: lv }) });
UB('toughness', { name: 'Toughness', desc: lv => `Maximum HP +${4 * lv}%.` });
UB('deep_well', { name: 'Deep Well', desc: lv => `Maximum MP +${3 * lv}%, MP recovery +${(0.15 * lv).toFixed(2)} a second.` });
UB('fleet', { name: 'Fleet', desc: lv => `Dodge +${lv}%.`, passive: lv => ({ dodge: lv }) });
UB('shadow_hop', { name: 'Shadow Hop', desc: lv => `Press jump in mid-air to jump again, carrying you ${30 + 4 * lv}px further.` });
UB('opportunist', { name: 'Opportunist', desc: lv => `${2 * lv}% more damage to any enemy carrying an effect (Marked, Stunned, Burning or Airborne).`, passive: lv => ({ opportunist: 2 * lv }) });
UB('swap_mastery', { name: 'Swap Mastery', desc: lv => `Weapon chains last ${(0.1 * lv).toFixed(1)}s longer and each link adds ${(0.5 * lv).toFixed(1)}% more.`, passive: lv => ({ chainWin: 0.1 * lv, chainStep: 0.005 * lv }) });

// masteries count only while you hold their weapon
function masteryMods(st) { for (const id of BOOKS) { const sk = SKILLS[id]; if (sk.mastery && sk.w === curW() && skLv(id)) addMods(st, sk.mastery(skLv(id))); } }

// ---------------------------------------------------------------- the books themselves
const WCOL = { sword: '#c9ccd6', greatsword: '#566c86', staff: '#73eff7', bow: '#c28569', daggers: '#b13e53', stars: '#ffcd75' };
for (const id of BOOKS) {
  const sk = SKILLS[id];
  ITEMS['book_' + id] = { name: 'Skillbook: ' + sk.name, type: 'use', icon: 'page', col: sk.w ? WCOL[sk.w] : '#b26ef0', price: 50, book: id,
    desc: (sk.w ? WTYPES[sk.w].name + ' · ' + ROLES[sk.role].name + '. ' : 'Universal passive. ') + 'Teaches ' + sk.name + '. A copy of a book you know becomes 10 pages of it.' };
}
// until book drops arrive (beta phase 3), Odile keeps a lending shelf of every tier I book
NPCS.odile.shop = (NPCS.odile.shop || []).concat(BOOKS.map(id => 'book_' + id));
function readTierBook(id) {
  const sk = SKILLS[id];
  removeItem('book_' + id, 1);
  if (skRaw(id)) { S.pages = S.pages || {}; S.pages[id] = (S.pages[id] || 0) + 10; toast('+10 PAGES: ' + sk.name.toUpperCase(), '#b26ef0', 'PAGES HELP RANK IT UP'); save(); return; }
  S.sp[id] = 1;
  if (sk.kind !== 'passive') bindBook(id);
  recalc(); sfx.lantern(); burst(P.x, P.y - 14, 30, '#b26ef0', 70, 1, -20);
  toast('NEW SKILL: ' + sk.name.toUpperCase(), '#b26ef0', sk.w && sk.kind !== 'passive' ? 'ON YOUR ' + WTYPES[sk.w].short + ' SHORTCUTS' : 'TRAIN IT IN SKILLS'); save();
}
// a new skill goes on its own weapon's shortcut bar
function bindBook(id) {
  const sk = SKILLS[id], v = 'sk:' + id;
  if (!sk.w || sk.w === curW()) { bindAuto(id); return; }
  S.wbinds = S.wbinds || {};
  const b = S.wbinds[sk.w] || (S.wbinds[sk.w] = { sk1: null, sk2: null, sk3: null, sk4: null, sk5: null });
  if (Object.values(b).includes(v)) return;
  const k = SK_SLOTS.find(k => !b[k]); if (k) b[k] = v;
}

// =====================================================================
//  the skill economy (beta phase 3)
//  Rank costs are written in minutes of grinding at the level the rank is meant for, then turned into glim,
//  materials and pages from a model of what a player earns there. The model is checked by a scripted grind.
//    ranks 2-4: 5 minutes, 1 page · ranks 5-7: 10 minutes, 2 pages
//    ranks 8-10: 15 minutes, 4 pages, a pristine material and a boss material (2 at rank 10)
//  Books: ordinary monsters carry two each (1 in 1,000), mini-bosses two stronger ones (1 in 50),
//  bosses any book of the weapon in your hand that you lack (1 in 10), side quests one each, and now and
//  then one turns up in Vex's bazaar. Every ordinary monster drops loose pages (1 in 60), which pay for any skill;
//  a copy of a book you know is worth 10 pages of that skill.
// =====================================================================
// kills a minute (the balance bot in tests/p5_balance.py manages 30 to 45 on training grounds; 25 allows for a person
// climbing, looting and pausing); glim per kill at monster level L; fallback share of kills that are the material's monster;
// and how much of the material odds a real grind sees (calibrated from the scripted grind in tests/p3_economy.py)
const INCOME = { kpm: 25, glimPerKill: L => 0.6 * L, matShare: 0.45, matSeen: 0.8 };
const RANK_MIN = r => r <= 4 ? 5 : r <= 7 ? 10 : 15;
const RANK_PAGES = r => r <= 4 ? 1 : r <= 7 ? 2 : 4;
const PAGE_CHANCE = 1 / 60, MON_BOOK_CHANCE = 1 / 1000, RARE_BOOK_CHANCE = 1 / 50, BOSS_BOOK_CHANCE = 1 / 10, BAZAAR_BOOK_CHANCE = 0.25;
ITEMS.loose_page = { name: 'Loose Page', type: 'mat', icon: 'page', col: '#e8d9b0', price: 20, desc: 'A page from some skillbook. Pays for ranking up any skill (one page each).' };

// where you'd farm a material: the training ground where its monster is the biggest share of the spawns
const MAT_HOME = {};
function matHome(mat) {
  if (MAT_HOME[mat]) return MAT_HOME[mat];
  let best = { share: INCOME.matShare, lvl: MAT_FROM[mat] ? MAT_FROM[mat].lvl : 1 };
  for (const id of Object.keys(MAP_TEMPLATES)) {
    const mobs = MAPS[id].mobs || [], tot = mobs.reduce((a, [, c]) => a + c, 0); if (!tot || MAPS[id].tpl !== 'train') continue;
    for (const [t, c] of mobs) if (MON[t] && MON[t].drops[0] && MON[t].drops[0][0] === mat && c / tot > (best.map ? best.share : 0)) best = { share: c / tot, lvl: MON[t].lvl, map: id };
  }
  return (MAT_HOME[mat] = best);
}
function tierCost(id, to) {
  const min = RANK_MIN(to), mat = rankMat(id, to), home = matHome(mat);
  // glim at the level of the monsters you farm for the material; materials at their share of that map
  const glim = Math.round(min * INCOME.kpm * INCOME.glimPerKill(home.lvl) / 5) * 5;
  const n = Math.max(1, Math.round(min * INCOME.kpm * home.share * RARITY.common * INCOME.matSeen));
  const mats = [[mat, n]];
  // a pristine material only once a rank's grind is long enough to expect one (ranks 8-10)
  if (to >= 8 && ITEMS[mat + '_fine']) mats.push([mat + '_fine', 1]);
  if (to >= 8) mats.push(['warden_sigil', to === 10 ? 2 : 1]);
  return { glim, mats, pages: RANK_PAGES(to), minutes: min };
}
// pages of this skill first, then loose pages
const pagesHave = id => ((S.pages || {})[id] || 0) + countItem('loose_page');
function payPages(id, n) {
  S.pages = S.pages || {};
  const own = Math.min(n, S.pages[id] || 0); S.pages[id] = (S.pages[id] || 0) - own;
  if (n - own > 0) removeItem('loose_page', n - own);
}

// ---------------------------------------------------------------- who carries which book
// Ordinary floor 1 monsters, weakest first, each take the next two books from a list that starts with the
// simple roles (main, opener, movement) and ends with the payoffs, so early monsters carry early skills.
const BOOK_ROLE_ORDER = ['main', 'opener', 'movement', 'area', 'finisher', 'buff', 'mastery'];
const MON_BOOKS = {};
{
  const placed = new Set(); for (const id of Object.keys(MAP_TEMPLATES)) for (const [t] of (MAPS[id].mobs || [])) placed.add(t);
  const mons = [...placed].map(t => MON[t]).filter(d => d && !d.boss && !d.rare && d.dmgMult > 0).sort((a, b) => a.lvl - b.lvl || (a.id < b.id ? -1 : 1));
  const list = []; for (const r of BOOK_ROLE_ORDER) for (const w of WTYPE_ORDER) list.push(BOOKS.find(id => SKILLS[id].w === w && SKILLS[id].role === r));
  let k = 0; for (const d of mons) { MON_BOOKS[d.id] = [list[k % list.length], list[(k + 1) % list.length]]; k += 2; }
}
const RARE_BOOKS = { bertha: ['sw_guard', 'gs_mast'], matron: ['bw_mast', 'dg_mast'], kingcap: ['st_kindle', 'sr_mast'], ironshell: ['sw_slam', 'gs_sweep'], inkwell: ['st_fireball', 'st_meteor'], whiskers: ['dg_assn', 'sr_rico'] };
const QUEST_BOOKS = { s_marlo: 'recovery', s_netter: 'quick_feet', s_tamsin: 'sw_iron', s_tamsin2: 'gs_blood', s_garran: 'toughness', s_vex: 'swap_mastery', s_holt: 'bw_aim', s_holt2: 'fleet', s_fennick: 'st_ward', s_brakka: 'opportunist', s_quill: 'deep_well', s_quill2: 'sr_partner', s_bry: 'dg_spree', s_bry2: 'shadow_hop', s_fen: 'bw_mast', s_grove: 'gs_mast', s_ashwin: 'sw_guard' };
for (const q in QUEST_BOOKS) if (QUESTS[q]) { const r = QUESTS[q].reward = QUESTS[q].reward || {}; r.items = (r.items || []).concat([['book_' + QUEST_BOOKS[q], 1]]); }
// where a book comes from, for the skills panel
function bookSources(id) {
  const out = [];
  for (const m in MON_BOOKS) if (MON_BOOKS[m].includes(id)) out.push(MON[m].name + ' (rare)');
  for (const m in RARE_BOOKS) if (RARE_BOOKS[m].includes(id)) out.push(MON[m].name + ' (1 in 50)');
  for (const q in QUESTS) { const Q0 = QUESTS[q]; if (!Q0.locked && Q0.reward && (Q0.reward.items || []).some(([i]) => i === 'book_' + id)) out.push('the quest ' + Q0.name); }
  return out;
}
function dropBook(id, m, by, why) {
  dropItem('book_' + id, m.x, by, 0, 'rare');
  after(0.6, () => toast('A SKILLBOOK!', '#b26ef0', SKILLS[id].name.toUpperCase()));
  log((why || 'A skillbook') + ': ' + SKILLS[id].name + '.', '#b26ef0');
}
// called from killMob for every kill
function economyOnKill(m, by) {
  const d = m.d, T = window.BOOK_TEST || 1;
  if (d.boss) {
    if (Math.random() < BOSS_BOOK_CHANCE * T) { const c = BOOKS.filter(id => SKILLS[id].w === curW() && !skRaw(id)); if (c.length) dropBook(pick(c), m, by, d.name + ' dropped a skillbook'); }
    return;
  }
  if (d.rare) { if (RARE_BOOKS[m.type] && Math.random() < RARE_BOOK_CHANCE * T) dropBook(pick(RARE_BOOKS[m.type]), m, by, d.name + ' dropped a skillbook'); return; }
  if (m.add) return;
  if (MON_BOOKS[m.type] && Math.random() < MON_BOOK_CHANCE * T * (m.hunt ? 2 : 1)) dropBook(pick(MON_BOOKS[m.type]), m, by);
  if (Math.random() < PAGE_CHANCE * (window.PAGE_TEST || 1) * (m.hunt ? 2 : 1)) dropItem('loose_page', m.x, by);
}

// ---------------------------------------------------------------- the session overlay's other rates
function rateOf(list) { const win = Math.min(300, SESSION.t), from = SESSION.t - 300; while (list.length && list[0][0] < from) list.shift(); const sum = list.reduce((a, e) => a + e[1], 0); return win > 20 ? sum / win * 60 : 0; }

// =====================================================================
//  the floor 1 story without classes (beta phase 4)
//  The castaway starts with a driftwood club (sword and shield family) and learns Cleave from Brannoch.
//  The four masters each teach their weapons: a quest gives a starter weapon and the first two books
//  (main attack and opener) for each weapon they teach, in any order. The first one you finish also
//  teaches you to carry a second weapon. Then Odile in Kettle Cross teaches the combo: set up, swap, pay off.
// =====================================================================
for (const id in QUESTS) if (/^(vanguard|arcanist|ranger|shade)_\d$/.test(id)) QUESTS[id].locked = true;
QUESTS.m2.reward.items = (QUESTS.m2.reward.items || []).concat([['book_sw_cleave', 1]]);
QUESTS.m2.done += ' And take this: an old book on fighting with a club. Cleave, it says. Read it.';
NPCS.odile.shop = (NPCS.odile.shop || []).filter(x => !x.startsWith('book_'));
NPCS.nell.role = 'Master of daggers and stars';
NPCS.ysolde.role = 'Master of sword, shield and greatsword';

const MASTER_WEAPONS = { ysolde: ['sword', 'greatsword'], sorrel: ['staff'], rue: ['bow'], nell: ['daggers', 'stars'] };
const FIRST_BOOKS = { sword: ['sw_cleave', 'sw_bash'], greatsword: ['gs_swing', 'gs_quake'], staff: ['st_orb', 'st_ember'], bow: ['bw_twin', 'bw_pierce'], daggers: ['dg_fang', 'dg_mark'], stars: ['sr_volley', 'sr_trick'] };
const MASTER_QUESTS = {
  ysolde: ['Steel and Shield', 'beetle', 'Two ways to fight up close: behind a shield, or behind something very heavy. Show me you can take a hit first. The rustbeetles on the scree will do.', 'You stood your ground. Here: a sword and shield, a greatsword, and the first two lessons for each. Practise both.'],
  sorrel: ['The Staff and the Spark', 'wisp', 'A staff is a lantern you can throw. The wisplings by the lake are made of the same light. Put a few of them out, gently.', 'Good. Your light holds. Take this staff and these two books. Light, then fire.'],
  rue: ['The Long Draw', 'cap', 'A bow keeps the fight far away from you. The cap shrooms in the hollow hop, so they are good practice. Ten of them.', 'Not bad for a castaway. The bow is yours, and two lessons with it. Mark your target, then let fly.'],
  nell: ['Quick Hands', 'rat', 'Daggers up close, stars from afar, and never stand still. The dock rats are quick. Be quicker.', 'Ha. You\'ll do. A pair of daggers, a pouch of stars, and two lessons each.']
};
for (const n in MASTER_QUESTS) {
  const [name, mon, text, done] = MASTER_QUESTS[n];
  const items = []; for (const w of MASTER_WEAPONS[n]) { items.push([w + '_1', 1]); for (const b of FIRST_BOOKS[w]) items.push(['book_' + b, 1]); }
  Q('w_' + n, { giver: n, name, lvl: 5, text, done, goal: [{ kill: mon, n: 10 }], reward: { xpf: 0.5, glim: 150, items }, master: true });
}
// the combo lesson, from Odile once you've finished any master's quest
Q('w_combo', { giver: 'odile', name: 'Set Up, Pay Off', lvl: 6, preAny: Object.keys(MASTER_QUESTS).map(n => 'w_' + n),
  text: 'Two weapons are only twice as good if you use them together. Open with one: stun it, mark it, burn it, knock it up. Swap while it reels, and the first swing of the second weapon lands for free. Then finish it with that weapon. Go and do it, then tell me how it felt.',
  done: 'There. That is the whole trick, and it never stops being useful. Take this: it pays you a little extra every time you do it.',
  goal: [{ flag: 'tut_setup', label: 'Put an effect on an enemy with an opener' }, { flag: 'tut_draw', label: 'Swap weapons next to an enemy (a draw strike)' }, { flag: 'tut_payoff', label: 'Hit the affected enemy with your other weapon' }],
  reward: { xpf: 0.6, glim: 200, items: [['book_opportunist', 1], ['loose_page', 5]] } });
// these are floor 1 quests, though they are defined after floor 2's (18_beta.js locks everything else)
for (const id of Object.keys(MASTER_QUESTS).map(n => 'w_' + n).concat(['w_combo'])) F1_QUESTS.add(id);
QUEST_BOOKS.s_brakka = 'dg_mast';
{ const r = QUESTS.s_brakka.reward; r.items = r.items.filter(([i]) => i !== 'book_opportunist').concat([['book_dg_mast', 1]]); }
// the second weapon slot comes with the first master's quest
const _turnIn = turnIn;
turnIn = function (id) { _turnIn(id); if (QUESTS[id] && QUESTS[id].master && (S.wslots || 1) < 2) after(1.2, () => grantSlot2(id.slice(2))); };
// tutorial flags, set only while the lesson is active
function tutFlag(k) { if (!S.flags[k] && questActive('w_combo')) { S.flags[k] = true; toast('LESSON: ' + { tut_setup: 'SET UP', tut_draw: 'DRAW STRIKE', tut_payoff: 'PAY OFF' }[k], '#a7f070'); } }

// =====================================================================
//  persistent state: character, stats, inventory, quests, saving
// =====================================================================
const need = L => Math.round(16 * Math.pow(L, 2.37));
const QUEST_XP = 0.5;      // quests supply about 40% of the floor's XP; hunting the rest
const SAVE_KEY = 'vael-beta-v2';
const OLD_SAVE_KEYS = ['vael-floor1-v1'];
let OLD_SAVE_CLEARED = false;
let S = null;          // the saved game
let uidN = 1;
function newGame() {
  S = {
    v: 2, cls: 'castaway', lvl: 1, xp: 0,
    ap: autoStats('castaway', 1), apFree: 0, autoAP: true, wslots: 1, spare: null, wbinds: {},
    sp: {},
    hp: 50, mp: 20, glim: 0,
    inv: { equip: [], use: { red_potion: 3 }, etc: {} },
    worn: { weapon: mkEquip('driftwood_stick') },
    binds: { atk: 'basic', sk1: null, sk2: null, sk3: null, sk4: null, sk5: null, it1: 'it:red_potion', it2: 'it:blue_potion', it3: null },
    look: { skin: 0, hair: 0, hairCol: 0, eyes: 0 },
    quests: {}, flags: {}, kills: {}, travel: {},
    map: 'd1', town: 'd3', playTime: 0, bazaar: null, deaths: 0, oil: 0, companions: [], spec: null
  };
}
function mkEquip(id, grade) {
  const d = EQUIP[id];
  const it = { uid: Date.now().toString(36) + (uidN++), id, att: d.att || 0, def: d.def || 0, slots: d.slots, used: 0, extra: d.mainStat || 0, grade: d.relic ? 'relic' : grade || (d.rare ? 'rare' : 'plain') };
  if (grade === 'fine') { it.att = d.att ? Math.max(1, d.att + irnd(-2, 3)) : 0; it.def = d.def ? Math.max(0, d.def + irnd(-1, 2)) : 0; }
  if (grade === 'rare' && !d.rare) { it.att += d.att ? 3 : 0; it.def += d.def ? 2 : 0; it.bonus = pick([{ crit: 3 }, { hp: 40 }, { mp: 30 }, { speed: 4 }, { att: 3 }]); }
  return it;
}
const cls = () => CLASSES[S.cls];
const basicKind = () => WT().basic;
const basicReach = () => WT().reach;
const className = () => S.spec ? SPECS[S.spec].name : cls().name;
const mainStat = () => S.ap.mig;
const skRaw = id => S.sp[id] || 0;
// no level locks on skills: every rank is open from the start; the materials are the soft lock (see 09_skills.js)
const rankCap = id => SKILLS[id].max;
const skLv = id => Math.min(skRaw(id), rankCap(id));
// auto-assign: four points a level into Might, the fifth in turn into Vigour, Focus and Finesse
function autoStats(c, L) { return { mig: 12 + 4 * (L - 1), vig: 4 + Math.floor((L + 1) / 3), foc: 4 + Math.floor(L / 3), fin: 4 + Math.floor((L - 1) / 3) }; }
// one curve for everyone now there are no classes (about what a castaway had, plus the HP that Strength used to give)
function baseHP(L) { return 50 + 15 * (L - 1); }
function baseMP(L) { return 20 + 5 * (L - 1); }

// everything that depends on gear, skills and buffs, worked out in one place
function stats() {
  const st = { att: 0, def: 0, hp: 0, mp: 0, speed: 0, jump: 0, crit: 5, critDmg: 1.5, dodge: 0, dmgPct: 0, acc: 0, hpPct: 0, mpPct: 0, mpRegen: 0.4 + 0.04 * S.lvl, hpRegen: 0.5 + 0.1 * S.lvl, ward: 0, mainBonus: 0 };
  for (const slot in S.worn) {
    const it = S.worn[slot]; if (!it) continue; const d = EQUIP[it.id];
    if (d.relic && relicType(it.id) && MON[relicType(it.id)]) { const g = relicGear(it); st.att += g.att; st.def += g.def; st.hp += g.hp + (it.hpUp || 0); st.mainBonus += g.extra; continue; }
    st.att += it.att; st.def += it.def; st.hp += (d.hp || 0) + (it.hpUp || 0); st.mp += d.mp || 0; st.speed += d.speed || 0; st.jump += d.jump || 0; st.crit += d.crit || 0; st.mainBonus += it.extra || 0;
    if (it.bonus) for (const k in it.bonus) st[k] = (st[k] || 0) + it.bonus[k];
  }
  const lv = skLv;
  st.hpPct += 4 * lv('toughness');
  st.mpPct += 3 * lv('deep_well'); st.mpRegen += 0.15 * lv('deep_well');
  st.dmgPct += 3 * lv('bow_mastery'); st.acc += 2 * lv('bow_mastery');
  st.crit += lv('keen_edge'); st.critDmg += 0.1 * lv('keen_edge');
  if (P && P.buffs) {
    if (P.buffs.iron_skin) st.def += 5 + 2 * P.buffs.iron_skin.lv;
    if (P.buffs.steady_aim) st.crit += 10 + 2 * P.buffs.steady_aim.lv;
    if (P.buffs.smoke_step) st.dodge += 10 + 2 * P.buffs.smoke_step.lv;
    if (P.buffs.mana_ward) st.ward = 0.3 + 0.03 * P.buffs.mana_ward.lv;
    for (const k in P.buffs) if (SKILLS[k] && SKILLS[k].buff) addMods(st, SKILLS[k].buff(P.buffs[k].lv));
  }
  for (const k in S.sp) if (SKILLS[k] && SKILLS[k].passive && skLv(k)) addMods(st, SKILLS[k].passive(skLv(k)));
  masteryMods(st);
  if (S.flags && S.flags.hallJoined && !(S.companions || []).length) st.dmgPct += 15;
  relicStats(st);
  // every stat does something for every class; damage still comes from the class's main and secondary stat
  const ap = S.ap, F = STAT_FX;
  st.hp += Math.floor(ap.vig * F.vigHP); st.def += ap.vig * F.vigDef; st.hpRegen += ap.vig * F.vigRegen;
  st.mp += Math.floor(ap.foc * F.focMP); st.mpRegen += ap.foc * F.focRegen; st.castPct = Math.min(F.focCastMax, ap.foc * F.focCast);
  st.crit += ap.fin * F.finCrit; st.critDmg += ap.fin * F.finCritDmg / 100; st.acc += ap.fin * F.finAcc; st.speed += Math.floor(ap.fin / F.finPerSpeed);
  st.crit += WT().crit || 0;
  st.def = Math.round(st.def * (1 + (st.defPct || 0) / 100));
  st.hp += 5 * Object.keys(S.kills || {}).filter(k => S.kills[k] >= 100 && MON[k] && !MON[k].boss && !MON[k].rare).length;
  st.mhp = Math.round((baseHP(S.lvl) + st.hp) * (1 + st.hpPct / 100));
  st.mmp = Math.round((baseMP(S.lvl) + st.mp) * (1 + st.mpPct / 100));
  st.main = mainStat() + st.mainBonus;
  st.maxHit = Math.max(1, st.att * statPower(S.lvl, st.main) * (1 + st.dmgPct / 100));
  return st;
}
function addMods(st, m) { for (const k in m) st[k] = (st[k] || 0) + m[k]; }
let ST = null;           // cached stats; call recalc() after any change
function recalc() { ST = stats(); if (S.hp > ST.mhp) S.hp = ST.mhp; if (S.mp > ST.mmp) S.mp = ST.mmp; }

// ---------------------------------------------------------------- inventory
function countItem(id) { if (EQUIP[id]) return S.inv.equip.filter(i => i.id === id).length; return (S.inv.use[id] || 0) + (S.inv.etc[id] || 0); }
function addItem(id, n = 1, silent, grade) {
  if (EQUIP[id]) { for (let i = 0; i < n; i++) S.inv.equip.push(mkEquip(id, grade)); }
  else { const bag = ITEMS[id].type === 'use' ? S.inv.use : S.inv.etc; bag[id] = (bag[id] || 0) + n; }
  if (!silent) log('+' + (n > 1 ? n + ' ' : '') + idef(id).name, EQUIP[id] && (grade === 'rare' || EQUIP[id].rare) ? '#ff77a8' : '#a7f070');
  questItemsChanged();
}
function removeItem(id, n = 1) {
  if (EQUIP[id]) { for (let i = 0; i < n; i++) { const k = S.inv.equip.findIndex(e => e.id === id); if (k >= 0) S.inv.equip.splice(k, 1); } }
  else { const bag = ITEMS[id].type === 'use' ? S.inv.use : S.inv.etc; bag[id] = Math.max(0, (bag[id] || 0) - n); if (!bag[id]) delete bag[id]; }
  questItemsChanged();
}
function canWear(it) { return S.lvl >= EQUIP[it.id].lvl; }
function wear(uid) {
  const k = S.inv.equip.findIndex(e => e.uid === uid); if (k < 0) return;
  const it = S.inv.equip[k], d = EQUIP[it.id];
  if (!canWear(it)) { toast('NEEDS LEVEL ' + d.lvl, '#ff77a8'); return; }
  S.inv.equip.splice(k, 1);
  if (S.worn[d.slot]) S.inv.equip.push(S.worn[d.slot]);
  const was = d.slot === 'weapon' && curW();
  S.worn[d.slot] = it; sfx.equip();
  if (was && was !== curW()) { stashBinds(was); if (S.wbinds[curW()]) loadBinds(curW()); else stashBinds(curW()); if (typeof refreshTouchSkills === 'function') refreshTouchSkills(); }
  recalc(); save();
}
function unwear(slot) { if (!S.worn[slot] || slot === 'weapon' && !S.worn.weapon) return; S.inv.equip.push(S.worn[slot]); S.worn[slot] = null; recalc(); save(); }
function useItem(id) {
  const d = ITEMS[id]; if (!d || !countItem(id)) return false;
  if (d.flame) { useFlame(d); return false; }
  if (d.book) { readBook(d); return false; }
  if (d.scroll || d.slate) { openPanel('inventory', { scroll: id }); return false; }
  if (P.potCd > 0) return false;
  if (d.recall) { removeItem(id); loadMap(S.town, 'town'); return true; }
  if (d.oil) { if (!S.worn.lantern) { toast('NO LANTERN EQUIPPED', '#ff77a8'); return false; } if (S.oil >= oilMax() - 1) return false; S.oil = oilMax(); removeItem(id); sfx.pot(); num(P.x, P.y - 30, 'OIL FULL', 'heal'); return true; }
  const st = ST; let used = false;
  const pb = 1 + (st.potPct || 0) / 100, hh = Math.round((d.heal || 0) * pb), mm = Math.round((d.mp || 0) * pb);
  if (d.heal && S.hp < st.mhp) { S.hp = Math.min(st.mhp, S.hp + hh); num(P.x, P.y - 30, '+' + hh, 'heal'); used = true; }
  if (d.mp && S.mp < st.mmp) { S.mp = Math.min(st.mmp, S.mp + mm); num(P.x + 8, P.y - 22, '+' + mm, 'mana'); used = true; }
  if (d.healPct) { S.hp = Math.min(st.mhp, S.hp + st.mhp * d.healPct); S.mp = Math.min(st.mmp, S.mp + st.mmp * d.mpPct); used = true; }
  if (used) { removeItem(id); P.potCd = 0.4; sfx.pot(); }
  return used;
}
function applyScroll(scrollId, uid) {
  const d = ITEMS[scrollId];
  const it = S.inv.equip.find(e => e.uid === uid) || Object.values(S.worn).find(e => e && e.uid === uid) || (S.spare && S.spare.uid === uid ? S.spare : null);
  if (!it || !countItem(scrollId)) return;
  removeItem(scrollId);
  if (d.slate) { if (it.used > 0) { it.used--; it.slots++; toast('SLOT RESTORED', '#a7f070'); sfx.level(); } return; }
  if (it.slots <= 0) { toast('NO UPGRADE SLOTS LEFT', '#ff77a8'); addItem(scrollId, 1, true); return; }
  it.slots--; it.used++;
  if (Math.random() < d.scroll.chance) {
    const isW = EQUIP[it.id].slot === 'weapon' || EQUIP[it.id].slot === 'gloves';
    if (isW) it.att += d.scroll.bonus; else it.hpUp = (it.hpUp || 0) + d.scroll.hp;   // armour inscriptions add max HP
    it.extra = (it.extra || 0) + (d.scroll.extra || 0);
    it.up = (it.up || 0) + 1;
    toast('THE INSCRIPTION TAKES!', '#a7f070', idef(it.id).name + ' +' + it.up); sfx.level();
  } else { toast('THE INSCRIPTION FADES', '#ff77a8', 'The slot is used up. The item is safe.'); sfx.miss(); }
  recalc(); save();
}
function sellValue(id, it) { const d = idef(id); if (d.quest) return 0; const base = d.price || 0; return Math.max(1, Math.round(base * (EQUIP[id] ? 0.3 : 0.5) * (it && it.grade === 'rare' ? 2 : 1))); }

// ---------------------------------------------------------------- quests
const qs = id => S.quests[id];
const questDone = id => qs(id) && qs(id).state === 'done';
const questActive = id => qs(id) && qs(id).state === 'active';
const questActiveOrDone = id => !!qs(id);
function questAvailable(q) {
  if (qs(q.id)) return false;
  if (q.pre.some(p => !questDone(p))) return false;
  if (q.cls && q.cls !== S.cls) return false;
  if (q.locked) return false;
  if (q.preAny && !q.preAny.some(p => questDone(p))) return false;
  return S.lvl >= q.lvl;
}
function goalMet(q, g, i) {
  const st = qs(q.id); if (!st) return false;
  if (g.kill) return (st.prog[i] || 0) >= g.n;
  if (g.item) return countItem(g.item) >= g.n;
  if (g.talk || g.boss) return !!st.prog[i];
  if (g.flag) return !!S.flags[g.flag];
  if (g.cls) return S.cls !== 'castaway';
  return false;
}
const questComplete = q => qs(q.id) && qs(q.id).state === 'active' && q.goal.every((g, i) => goalMet(q, g, i));
function goalText(q, g, i) {
  const st = qs(q.id), have = st ? st.prog[i] || 0 : 0;
  if (g.label) return g.label + (goalMet(q, g, i) ? ' (done)' : '');
  if (g.kill) return 'Defeat ' + MON[g.kill].name + 's: ' + Math.min(have, g.n) + '/' + g.n;
  if (g.item) return idef(g.item).name + ': ' + Math.min(countItem(g.item), g.n) + '/' + g.n;
  if (g.talk) return 'Speak to ' + NPCS[g.talk].name + (goalMet(q, g, i) ? ' (done)' : '');
  if (g.boss) return 'Defeat ' + MON[g.boss].name + (goalMet(q, g, i) ? ' (done)' : '');
  return '';
}
function acceptQuest(id) {
  const q = QUESTS[id]; S.quests[id] = { state: 'active', prog: {} };
  if (q.gives) for (const [it, n] of q.gives) addItem(it, n);
  sfx.quest(); log('New quest: ' + q.name, '#ffcd75'); S.track = id;
  // talk goals for the giver are met on the spot
  q.goal.forEach((g, i) => { if (g.talk === q.giver) S.quests[id].prog[i] = 1; });
  save();
}
function turnIn(id) {
  const q = QUESTS[id], r = q.reward;
  q.goal.forEach(g => { if (g.item) removeItem(g.item, g.n); });
  S.quests[id].state = 'done';
  const xp = Math.round((r.xpf || 0) * QUEST_XP * need(q.lvl));
  if (r.glim) { S.glim += r.glim; log('+' + r.glim + ' glim', '#ffcd75'); }
  if (r.items) for (const [it, n] of r.items) addItem(it, n);
  if (r.classWeapon !== undefined && S.cls !== 'castaway') addItem(S.cls + '_w' + r.classWeapon, 1);
  if (q.spec) setTimeout(() => openPanel('spec'), 600);
  toast('QUEST COMPLETE', '#a7f070', q.name + (xp ? '  +' + fmt(xp) + ' EXP' : ''));
  sfx.questDone();
  if (S.track === id) S.track = null;
  gainXP(xp);
  if (id === 'm12') setTimeout(() => openPanel('ending'), 1800);
  save();
}
function questKill(monId) {
  for (const id in S.quests) {
    const st = S.quests[id]; if (st.state !== 'active') continue;
    const q = QUESTS[id];
    q.goal.forEach((g, i) => {
      if (g.kill === monId) { st.prog[i] = (st.prog[i] || 0) + 1; if (st.prog[i] === g.n) log(q.name + ': ' + goalText(q, g, i), '#ffcd75'); }
      if (g.boss === monId) st.prog[i] = 1;
    });
  }
}
function questTalk(npcId) {
  let hit = false;
  for (const id in S.quests) {
    const st = S.quests[id]; if (st.state !== 'active') continue;
    QUESTS[id].goal.forEach((g, i) => { if (g.talk === npcId && !st.prog[i]) { st.prog[i] = 1; hit = true; } });
  }
  return hit;
}
function questWants(itemId) {
  for (const id in S.quests) { if (S.quests[id].state !== 'active') continue; for (const g of QUESTS[id].goal) if (g.item === itemId && countItem(itemId) < g.n) return true; }
  return false;
}
let questDirty = true;
function questItemsChanged() { questDirty = true; }
function npcMarker(npcId) {
  let mark = null;
  for (const id in QUESTS) {
    const q = QUESTS[id];
    if (q.to === npcId && questComplete(q)) return '?';
    if (q.giver === npcId && questAvailable(q)) mark = '!';
  }
  const n = NPCS[npcId];
  return mark;
}

// ---------------------------------------------------------------- levels
// the level cap: 100, over ten floors (see the outline). Jobs at 8, 30, 60 and 85.
const MAX_LVL = 100;
function gainXP(n) {
  if (!n || S.lvl >= MAX_LVL) { if (S.lvl >= MAX_LVL) S.xp = 0; return; }
  SESSION.xp.push([SESSION.t, n]);
  S.xp += n;
  while (S.lvl < MAX_LVL && S.xp >= need(S.lvl)) {
    S.xp -= need(S.lvl); S.lvl++;
    if (S.autoAP) { const a = autoStats(S.cls, S.lvl); S.ap = a; } else S.apFree += 5;
    recalc(); S.hp = ST.mhp; S.mp = ST.mmp;
    sfx.level();
    toast('LEVEL UP!', '#ffcd75', 'LEVEL ' + S.lvl + '');
    levelBurst();
  }
  questDirty = true;
  save();
}
function advanceClass(c) {
  P.buffs = {};
  S.cls = c; S.ap = autoStats(c, S.lvl); S.autoAP = true; S.apFree = 0;
  addItem(c + '_wt', 1);
  const w = S.inv.equip.find(e => e.id === c + '_wt'); if (w) wear(w.uid);
  recalc(); S.hp = ST.mhp; S.mp = ST.mmp;
  sfx.lantern(); toast('YOU ARE NOW A ' + CLASSES[c].name.toUpperCase(), '#ffcd75', 'OPEN SKILLS TO LEARN YOUR CLASS SKILLS');
  levelBurst(); questDirty = true; save();
}
function resetBuild() {
  S.ap = autoStats(S.cls, S.lvl); S.autoAP = true; S.apFree = 0;
  recalc(); save(); toast('STATS RESET', '#a7f070');
}

// ---------------------------------------------------------------- saving
function save() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {}
}
function load() {
  try {
    for (const k of OLD_SAVE_KEYS) if (localStorage.getItem(k) !== null) { localStorage.removeItem(k); OLD_SAVE_CLEARED = true; }
    const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (s && s.v === 2) { S = s; return true; }
  } catch (e) {}
  return false;
}
function exportSave() { try { return btoa(unescape(encodeURIComponent(JSON.stringify(S)))); } catch (e) { return ''; } }
function importSave(code) {
  try { const s = JSON.parse(decodeURIComponent(escape(atob(code.trim())))); if (s && s.v === 2 && s.lvl) { S = s; save(); return true; } } catch (e) {}
  return false;
}
function resetProgress() { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} location.reload(); }

// =====================================================================
//  sound and input
// =====================================================================
let AC = null, muted = false, musicOn = true;
function audioInit() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } }
  if (AC && AC.state === 'suspended') AC.resume();
  if (AC && typeof busInit === 'function') { busInit(); musicForMap(); }
}
// tone() and noise() live in 11c_audio.js, routed through the sound-effects bus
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
  KeyW: 'swap', Tab: 'swap', KeyA: 'sk1', KeyS: 'sk2', KeyD: 'sk3', KeyF: 'sk4', KeyG: 'sk5', Digit1: 'it1', Digit2: 'it2', Digit3: 'it3',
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
  const p = { x: (e.clientX - b.left) / b.width * HW, y: (e.clientY - b.top) / b.height * HH };
  for (const r of HUD_HITS) if (p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h) { r.fn(); return; }
});
const HUD_HITS = [];

// =====================================================================
//  game controller
//  Buttons are named by position, so the defaults suit any pad that the browser reads as a standard layout:
//  bottom face jumps, right face attacks, top face talks to people, left face is a shortcut,
//  L1 / L2 are the left shortcuts, R1 / R2 the right ones, L3 (click the left stick) swaps weapons,
//  R3 and Select are the first two hotbar slots, Start the menu (the bag is in the menu). Stick or D-pad moves (up climbs, down + jump drops through).
//  Every action can be moved to another button in Menu, Controller. The setup is kept on this device.
//  Menus: stick or D-pad moves between buttons; the attack button presses, the jump button goes back.
// =====================================================================
const gHeld = {};
const PAD_ACTIONS = [
  ['jump', 'Jump'], ['atk', 'Attack button'], ['interact', 'Talk, doors, posts'],
  ['sk4', 'Left shortcut 1'], ['sk5', 'Left shortcut 2'], ['sk1', 'Right shortcut 1'], ['sk2', 'Right shortcut 2'], ['sk3', 'Right shortcut 3'],
  ['swap', 'Swap weapon'], ['it1', 'Hotbar 1'], ['it2', 'Hotbar 2'], ['it3', 'Hotbar 3'], ['menu', 'Menu'], ['bag', 'Bag']
];
// standard layout: 0 bottom, 1 right, 2 left, 3 top, 4 L1, 5 R1, 6 L2, 7 R2, 8 select, 9 start, 10 L3, 11 R3, 12-15 D-pad, 16 home
const PAD_DEFAULT = { jump: 0, atk: 1, interact: 3, sk3: 2, sk4: 4, sk5: 6, sk1: 5, sk2: 7, swap: 10, it1: 11, it2: 8, it3: -1, menu: 9, bag: -1 };
const PAD_NAMES = {
  nintendo: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+', 'L-stick', 'R-stick', 'Up', 'Down', 'Left', 'Right', 'Home', 'Capture'],
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'L-stick', 'R-stick', 'Up', 'Down', 'Left', 'Right', 'Guide', 'Share'],
  ps: ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Share', 'Options', 'L3', 'R3', 'Up', 'Down', 'Left', 'Right', 'PS', 'Pad']
};
const PAD_STYLE_NAME = { auto: 'Match my controller', nintendo: 'Nintendo (B A Y X, L ZL)', xbox: 'Xbox (A B X Y, LB LT)', ps: 'PlayStation (✕ ○ □ △, L1 L2)' };
let padCfg = (() => { try { const c = JSON.parse(localStorage.getItem('vael_pad') || 'null'); if (c && c.map) return { style: c.style || 'auto', map: 'swap' in c.map ? Object.assign({}, PAD_DEFAULT, c.map) : Object.assign({}, PAD_DEFAULT) }; } catch (e) {} return { style: 'auto', map: Object.assign({}, PAD_DEFAULT) }; })();
function padSave() { try { localStorage.setItem('vael_pad', JSON.stringify(padCfg)); } catch (e) {} }
let gpadName = '';
function padStyle() {
  if (padCfg.style !== 'auto') return padCfg.style;
  const id = gpadName.toLowerCase();
  if (/nintendo|pro controller|joy-con|057e/.test(id)) return 'nintendo';
  if (/playstation|dualsense|dualshock|054c|wireless controller/.test(id)) return 'ps';
  if (/xbox|xinput|045e/.test(id)) return 'xbox';
  return 'nintendo';
}
const padName = i => i < 0 ? '(none)' : (PAD_NAMES[padStyle()][i] || ('Button ' + i));
const padKeyOf = act => padCfg.map[act] >= 0 ? padName(padCfg.map[act]) : '';
let padOn = false, padPrev = [], padDirPrev = {}, padFocus = 0, padRepeat = 0, padPanel = null, padListen = null;
function padButtons() { return [...UIROOT.querySelectorAll('button')].filter(b => b.getClientRects().length > 0); }
function padShowFocus(list) {
  list.forEach((b, i) => b.classList.toggle('padfocus', i === padFocus));
  if (list[padFocus]) list[padFocus].scrollIntoView({ block: 'nearest' });
}
// move an action to a button; whatever was on that button swaps over to the action's old button
function padAssign(act, btnIdx) {
  const old = padCfg.map[act];
  for (const k in padCfg.map) if (k !== act && padCfg.map[k] === btnIdx) padCfg.map[k] = old;
  padCfg.map[act] = btnIdx; padSave();
}
function pollPad(dt) {
  const pads = navigator.getGamepads ? [...navigator.getGamepads()] : [];
  const g = pads.find(p => p && p.connected && p.buttons.length >= 12);
  if (!g) {
    if (padOn) { padOn = false; document.body.classList.remove('pad'); for (const k in gHeld) gHeld[k] = false; }
    return;
  }
  gpadName = g.id || '';
  if (!padOn) { padOn = true; document.body.classList.add('pad'); if (screen === 'play') toast('CONTROLLER CONNECTED', '#73eff7', 'CHANGE BUTTONS IN MENU, CONTROLLER'); }
  const now = g.buttons.map(b => b.pressed || b.value > 0.5);
  const down = i => i >= 0 && now[i] && !padPrev[i];
  const B = act => padCfg.map[act];
  const ax = g.axes[0] || 0, ay = g.axes[1] || 0;
  const dir = { left: ax < -0.4 || now[14], right: ax > 0.4 || now[15], up: ay < -0.55 || now[12], down: ay > 0.55 || now[13] };
  if (now.some(Boolean)) audioInit();

  if (screen === 'start') { if (now.some((v, i) => v && !padPrev[i])) startGame(); padPrev = now; return; }

  // waiting for a button to give to an action
  if (padListen && !(panelOpen() && currentPanel === 'pad')) padListen = null;
  if (padListen) {
    const i = now.findIndex((v, k) => v && !padPrev[k] && (k < 12 || k > 15));
    if (i >= 0) { padAssign(padListen, i); padListen = null; sfx.buff(); rerender(); }
    padPrev = now; padDirPrev = dir; return;
  }

  if (panelOpen()) {
    for (const k in gHeld) gHeld[k] = false;
    const list = padButtons();
    if (padPanel !== currentPanel) { padPanel = currentPanel; padFocus = list.findIndex(b => b.id !== 'ui-x'); if (padFocus < 0) padFocus = 0; }
    padFocus = clamp(padFocus, 0, Math.max(0, list.length - 1));
    const step = (dir.up || dir.left) ? -1 : (dir.down || dir.right) ? 1 : 0;
    const fresh = step && !(padDirPrev.up || padDirPrev.left || padDirPrev.down || padDirPrev.right);
    padRepeat -= dt;
    if (step && (fresh || padRepeat <= 0)) { padFocus = (padFocus + step + list.length) % Math.max(1, list.length); padRepeat = fresh ? 0.35 : 0.12; }
    padShowFocus(list);
    if ((down(B('atk')) || down(B('interact'))) && list[padFocus]) { list[padFocus].click(); setTimeout(() => padShowFocus(padButtons()), 0); }
    else if (down(B('jump')) || down(B('menu')) || down(B('bag'))) closePanel();
    padPrev = now; padDirPrev = dir; return;
  }
  padPanel = null;

  for (const d of ['left', 'right', 'up', 'down']) {
    gHeld[d] = dir[d];
    if (dir[d] && !padDirPrev[d]) press[d] = true;
  }
  for (const [act] of PAD_ACTIONS) {
    const i = B(act); if (i < 0 || act === 'menu' || act === 'bag') continue;
    gHeld[act] = !!now[i];
    if (down(i)) press[act] = true;
  }
  if (down(B('menu'))) openPanel('menu');
  if (down(B('bag'))) openPanel('inventory');
  padPrev = now; padDirPrev = dir;
}
addEventListener('gamepadconnected', () => audioInit());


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

// =====================================================================
//  the world at runtime: current map, player, monsters, loot, combat
// =====================================================================
let screen = 'start', T = 0, shake = 0, fade = 0;
let M = null;                                  // current map
let mobs = [], items = [], projs = [], parts = [], nums = [], logs = [], toasts = [], later = [];
let spawners = [], portals = [], npcsHere = [], rareT = 0, rareMob = null;
const cam = { x: 0, y: 0 };
const P = {
  x: 80, y: 0, vx: 0, vy: 0, face: 1, state: 'normal', rope: null, onGround: true, ground: null, coyote: 0, jumpBuf: 0,
  dropSeg: null, dropT: 0, invuln: 0, stun: 0, atkT: 0, atkDur: 0.4, atkKind: 'basic', atkHit: false, potCd: 0, drawCd: 0, swapT: 0, chain: null, atkDraw: false,
  anim: 0, climbAnim: 0, sinceHit: 99, ko: 0, cd: {}, buffs: {}, dash: null, vaultT: 0, doubleUsed: false, hint: null
};
function log(msg, col = '#f4f4f4') { logs.push({ msg, col, t: 0 }); if (logs.length > 5) logs.shift(); }
function toast(msg, col = '#ffcd75', sub = '') { toasts.push({ msg, col, sub, t: 0 }); if (toasts.length > 4) toasts.shift(); }
function num(x, y, v, kind) { nums.push({ x, y, v: String(v), kind, t: 0 }); }
function after(t, fn) { later.push({ t, fn }); }
function burst(x, y, n, col, sp = 60, life = 0.5, g = 200) { for (let i = 0; i < n; i++) parts.push({ x, y, vx: rnd(-sp, sp), vy: rnd(-sp * 1.3, sp * 0.2), t: 0, life: rnd(life * 0.6, life), col, g }); }
function levelBurst() { for (let i = 0; i < 40; i++) parts.push({ x: P.x + rnd(-8, 8), y: P.y - rnd(0, 6), vx: rnd(-10, 10), vy: rnd(-120, -40), t: 0, life: rnd(0.6, 1.2), col: i % 3 ? '#ffcd75' : '#fff6c9', g: -20 }); }

// ---------------------------------------------------------------- geometry on the current map
// surface height of a platform at x (sloped platforms have y1 at x1 and y2 at x2)
function sy(s, x) { return s.slope ? s.y1 + (s.y2 - s.y1) * clamp((x - s.x1) / (s.x2 - s.x1), 0, 1) : s.y; }
function segAt(x, y) { for (const s of M.segs) if (Math.abs(sy(s, x) - y) < 1.5 && x >= s.x1 - 2 && x <= s.x2 + 2) return s; return null; }
// while standing, step onto whichever surface continues under your feet (ramps, rolling ground)
function followGround(e, skip) {
  let best = null, by = 0;
  for (const s of M.segs) {
    if (s === skip || e.x < s.x1 - 1 || e.x > s.x2 + 1) continue;
    const y = sy(s, e.x);
    if (Math.abs(y - e.y) <= 5 && (!best || y < by)) { best = s; by = y; }
  }
  return best ? { s: best, y: by } : null;
}
function landCheck(x, py, ny, skip) {
  let best = null;
  for (const s of M.segs) {
    if (s === skip) continue;
    if (x < s.x1 - 2 || x > s.x2 + 2) continue;
    const y = sy(s, x);
    if (py <= y + (s.slope ? 3 : 0.01) && ny >= y && (!best || y < sy(best, x))) best = s;
  }
  return best;
}
function ropeNear(x, y, mode) {
  for (const r of M.ropes) {
    if (Math.abs(r.x - x) > 6) continue;
    if (mode === 'up' && !P.onGround && y > r.top + 2 && y <= r.bottom + 12) return r;
    if (mode === 'down' && Math.abs(y - r.top) < 1.5) return r;
  }
  return null;
}

// ---------------------------------------------------------------- loading a map
function loadMap(id, how) {
  const fromMap = S.map;
  S.map = id; M = layoutMap(id); prepRopes(M);
  S.visited = S.visited || {}; S.visited[id] = 1;
  mobs = []; items = []; projs = []; parts = []; nums = []; spawners = []; rareMob = null;
  toasts = toasts.filter(t => /LEVEL|QUEST|SKILL|CLASS|YOU ARE/.test(t.msg));
  rareT = M.rare ? (M.tpl ? rnd(RARE_FIRST[0], RARE_FIRST[1]) : rnd(90, 180)) : 0;
  portals = portalsOf(id);
  npcsHere = (M.npcs || []).map(([nid, x]) => ({ id: nid, x, y: M.segs[0].y }));
  // where the player appears
  let px = 80, py = M.segs[0].y;
  if (how && how.side) { const pp = portalPos(M, how.side); px = pp.x + (how.side === 'l' ? 30 : how.side === 'r' ? -30 : 22); py = pp.y; }
  else if (how === 'town') { px = M.travel || M.w / 2; }
  else if (how && how.x !== undefined) { px = how.x; py = how.y; }
  P.x = px; P.y = py; P.vx = P.vy = 0; P.state = 'normal'; P.rope = null; P.dash = null; P.vaultT = 0;
  const s = landCheck(P.x, P.y - 1, P.y + 1, null) || M.segs[0]; P.y = sy(s, P.x); land(s);
  // spawners
  const ground = M.segs.filter(sg => !sg.bridge && sg.x2 - sg.x1 >= 70);
  const total = ground.reduce((a, sg) => a + sg.x2 - sg.x1, 0);
  if (M.spawnPlan) for (const sp of M.spawnPlan) spawners.push(Object.assign({ timer: 0 }, sp));
  for (const [type, count] of (M.spawnPlan ? [] : (M.mobs || []))) {
    for (let i = 0; i < count * SPAWN_MULT; i++) {
      const d = MON[type];
      // flying monsters hover 20-34px above a platform, within reach of a swing or a short jump
      if (d.ai === 'float') {
        let r = Math.random() * total, fg = ground[0]; for (const g of ground) { r -= g.x2 - g.x1; if (r <= 0) { fg = g; break; } }
        const fx = rnd(Math.max(40, fg.x1 + 10), Math.min(M.w - 40, fg.x2 - 10));
        spawners.push({ type, x: fx, fy: sy(fg, fx) - rnd(20, 34), timer: 0 }); continue;
      }
      let r = Math.random() * total, sg = ground[0];
      for (const g of ground) { r -= g.x2 - g.x1; if (r <= 0) { sg = g; break; } }
      const x = rnd(sg.x1 + d.w / 2 + 4, sg.x2 - d.w / 2 - 4);
      if (Math.abs(x - P.x) < 60 && sg === s) continue;
      spawners.push({ type, seg: sg, x, timer: 0 });
    }
  }
  for (const sp of spawners) sp.mob = spawnStretch(sp, true);
  // the Gatewarden stands again whenever you come in from the left; coming down the stair, the hall is clear
  if (M.boss && !(M.boss === 'gatewarden' && S.flags.gatewarden && P.x > M.w / 2)) spawnBoss(M.boss);
  // set pieces
  M.dyn = {};
  if (M.puzzle) {
    const tops = M.segs.filter(sg => !sg.floor && !sg.slope).sort((a, b) => a.y - b.y || a.x1 - b.x1).slice(0, 3);
    M.dyn.puzzle = tops.map(sg => ({ x: Math.round((sg.x1 + sg.x2) / 2), y: sg.y, lit: !!S.flags.lampHeart }));
  }
  if (SNUFF_LANTERNS[id] && questActive('m9') && !S.flags[SNUFF_LANTERNS[id]]) { const t = topSeg(M); M.dyn.snuff = { x: Math.round((t.x1 + t.x2) / 2), y: t.y, flag: SNUFF_LANTERNS[id] }; }
  f2OnLoad(); musicForMap();
  if (M.travel) { if (!S.travel[id]) { S.travel[id] = true; after(1.2, () => toast('LANTERN LIT', '#ffcd75', 'FAST TRAVEL POINT: ' + M.name.toUpperCase())); } S.town = id; }
  else S.town = M.town || S.town;
  if (id === 'k1' && fromMap === 'd7' && !S.flags.bridgeBurnt) { S.flags.bridgeBurnt = true; after(1.5, () => { toast('THE BRIDGE BURNS', '#ef7d57', 'THERE IS NO WAY BACK TO DRIFTWOOD ISLE FOR NOW'); sfx.ko(); }); }
  if (M.ending && !S.flags.floor1Done) { S.flags.floor1Done = true; }
  cam.x = clamp(P.x - VW / 2, 0, Math.max(0, M.w - VW)); cam.y = clamp(P.y - VH * 0.62, 0, Math.max(0, M.h - VH));
  fade = 0.5;
  areaTitle = { name: M.name, area: M.area, t: 0, lvl: mapLevelText(M) };
  if (typeof sceneSetMap === 'function') sceneSetMap();
  questDirty = true;
  save();
}
let areaTitle = null;
function mapLevelText(m) {
  if (m.kind === 'town') return 'TOWN';
  const tp = m.tpl ? TEMPLATES[m.tpl].name.toUpperCase() + '  ·  ' : '';
  const lv = (m.mobs || []).map(([t]) => MON[t].lvl);
  if (m.boss) return 'BOSS  LV ' + MON[m.boss].lvl;
  if (m.rare && MON[m.rare]) lv.push(MON[m.rare].lvl);
  if (!lv.length) return tp.replace(/  ·  $/, '');
  const a = Math.min(...lv), b = Math.max(...lv);
  return tp + 'MONSTERS LV ' + (a === b ? a : a + '-' + b);
}

// ---------------------------------------------------------------- monsters
function spawnMob(type, seg, x, fy, quiet) {
  const d = MON[type];
  const m = {
    type, d, seg, x, y: seg ? sy(seg, x) : fy, homeX: x, homeY: fy, dir: Math.random() < 0.5 ? -1 : 1, hp: Math.round(mobHP(d.lvl) * d.hpMult), lvl: d.lvl,
    w: d.w, h: d.h, t: rnd(0, 2), moving: false, state: 'wander', flash: 0, aggro: 0, kb: 0, kbv: 0, cool: rnd(0, 2), anim: Math.random() * 3,
    dead: 0, appear: quiet ? 0 : 0.4, hop: 0, shotT: rnd(0.5, 2), mark: null
  };
  if (M && M.tpl === 'hunt' && !d.rare && !d.boss) { m.hp *= 3; m.hunt = true; }
  m.mhp = m.hp;
  if (seg) { m.minX = seg.x1 + d.w / 2 + 2; m.maxX = seg.x2 - d.w / 2 - 2; }
  mobs.push(m);
  if (!quiet) burst(x, m.y - 6, 6, '#f4f4f4', 20, 0.5, 0);
  return m;
}
function spawnStretch(sp, quiet) { const m = spawnMob(sp.type, sp.seg, sp.x, sp.fy, quiet); if (sp.lo !== undefined && m.seg) { m.minX = Math.max(m.minX, sp.lo + m.w / 2); m.maxX = Math.min(m.maxX, sp.hi - m.w / 2); } return m; }
function spawnBoss(type) {
  const d = MON[type], F = M.segs[0];
  const m = spawnMob(type, F, M.w * 0.65, 0, true);
  m.boss = d.boss; m.phase = 1; m.bt = 2; m.atk = null; m.immune = false;
  m.minX = 60 + d.w / 2; m.maxX = M.w - 60 - d.w / 2;
  if (type === 'gatewarden') {
    m.pillars = [{ x: 70, y: F.y }, { x: M.w - 70, y: F.y }, { x: 210, y: F.y - 96 }, { x: M.w - 210, y: F.y - 96 }].map(p => Object.assign(p, { lit: true }));
  }
  if (BOSS_SETUP[type]) BOSS_SETUP[type](m);
  after(0.6, () => { toast(d.name.toUpperCase(), '#e43b44', 'LEVEL ' + d.lvl); sfx.boss(); });
  return m;
}
function hurtPlayerFrom(m, dmgMult = 1) { hurt(mobDMG(m.lvl) * m.d.dmgMult * dmgMult, m.x, m); }
function updateMobs(dt) {
  for (const m of mobs) {
    if (m.dead > 0) { m.dead -= dt; if (m.dead <= 0) m.remove = true; continue; }
    m.anim += dt; m.flash -= dt; m.aggro -= dt; m.cool -= dt; m.t -= dt;
    if (m.mark) { m.mark.t -= dt; if (m.mark.t <= 0) m.mark = null; }
    tickEffects(m, dt); if (m.dead > 0 || m.remove) continue;
    if (m.appear > 0) { m.appear -= dt; continue; }
    if (m.boss) { bossUpdate(m, dt); continue; }
    if (m.stun > 0) { m.stun -= dt; m.leap = null; continue; }
    if (m.air > 0) continue;
    // a charger in mid-leap between levels (as Wild Boars do in MapleStory)
    if (m.leap) {
      const L = m.leap; L.t += dt; const k = Math.min(1, L.t / L.dur);
      m.x = L.x0 + (L.x1 - L.x0) * k; m.y = L.y0 + (L.y1 - L.y0) * k - Math.sin(Math.PI * k) * L.arc;
      if (k >= 1) { m.seg = L.seg; m.y = sy(L.seg, m.x); m.minX = L.seg.x1 + m.w / 2; m.maxX = L.seg.x2 - m.w / 2; m.leap = null; m.state = 'wander'; m.t = 0.4; }
      continue;
    }   // knocked up: it can't act until it lands
    const d = m.d, alive = P.ko <= 0;
    const traitMoved = d.trait && m.kb <= 0 && m.state !== 'tell' && m.state !== 'charge' && mobTrait(m, dt);
    const sameTier = m.seg && Math.abs(P.y - m.y) < 28 && P.x > m.seg.x1 - 10 && P.x < m.seg.x2 + 10 && alive;
    if (traitMoved) {}
    else if (m.kb > 0) { m.kb -= dt; m.x = m.seg ? clamp(m.x + m.kbv * dt, m.minX, m.maxX) : m.x + m.kbv * dt; }
    else if (d.ai === 'float') {
      const dx = P.x - m.x, dy = (P.y - 14) - m.y, dist = Math.hypot(dx, dy);
      if ((m.aggro > 0 || dist < 120) && alive) { m.x += dx / (dist || 1) * d.speed * dt; m.y += dy / (dist || 1) * d.speed * dt; m.dir = dx > 0 ? 1 : -1; }
      else {
        // drift around home: a gentle bob, and a glide back after a chase rather than a snap
        const tx = m.homeX + Math.sin(T * 0.6 + m.anim) * 30, ty = m.homeY + Math.sin(T * 1.1 + m.anim * 2) * 6, k = Math.min(1, dt * 2.5);
        m.x += (tx - m.x) * k; m.y += (ty - m.y) * k; m.dir = tx > m.x ? 1 : Math.cos(T * 0.6 + m.anim) > 0 ? 1 : -1;
      }
      m.x = clamp(m.x, 20, M.w - 20); m.y = clamp(m.y, 30, M.segs[0].y - 4);
    } else if (d.ai === 'shoot') {
      m.dir = P.x > m.x ? 1 : -1;
      m.shotT -= dt;
      const inRange = Math.abs(P.x - m.x) < d.shot.range && Math.abs(P.y - m.y) < 70 && alive;
      if (inRange && m.shotT <= 0) { m.shotT = d.shot.every * rnd(0.85, 1.15); mobShoot(m); }
    } else if ((d.ai === 'charge' || d.ai === 'lurk') && m.state === 'tell') { if (m.t <= 0) { m.state = 'charge'; m.t = 0.9; } }
    else if ((d.ai === 'charge' || d.ai === 'lurk') && m.state === 'charge') {
      m.x += m.dir * d.speed * 3.4 * dt;
      if (m.x <= m.minX || m.x >= m.maxX || m.t <= 0) { m.x = clamp(m.x, m.minX, m.maxX); m.state = 'wander'; m.cool = 2.4; m.t = 1; m.moving = false; }
    } else {
      let spd = d.speed;
      // chargers jump up or down a level to reach you; everything else keeps to its platform
      const pg = P.ground, dyL = m.y - P.y;
      if (d.ai === 'charge' && m.seg && alive && !sameTier && m.cool <= 0 && P.onGround && pg && pg !== m.seg && !pg.slope && P.state !== 'climb' && Math.abs(dyL) > 24 && Math.abs(dyL) < 80 && Math.abs(P.x - m.x) < 150 && pg.x2 - pg.x1 > m.w + 20) {
        const tx = clamp(P.x - Math.sign(P.x - m.x || 1) * 22, pg.x1 + m.w / 2 + 2, pg.x2 - m.w / 2 - 2);
        m.leap = { t: 0, dur: 0.65, x0: m.x, y0: m.y, x1: tx, y1: pg.y, arc: Math.max(20, dyL + 18), seg: pg }; m.dir = tx > m.x ? 1 : -1; m.cool = 3; m.moving = false; continue;
      }
      if ((d.ai === 'charge' || d.ai === 'lurk') && m.cool <= 0 && Math.abs(P.y - m.y) < 16 && sameTier && Math.abs(P.x - m.x) < (d.ai === 'lurk' ? 70 : 110)) { m.state = 'tell'; m.t = 0.55; m.dir = P.x > m.x ? 1 : -1; m.moving = false; }
      else if (m.aggro > 0 && sameTier) { m.dir = P.x > m.x ? 1 : -1; m.moving = Math.abs(P.x - m.x) > 4; spd *= 1.4; }
      else if (m.t <= 0) {
        if (Math.random() < 0.6) { m.moving = true; m.dir = Math.random() < 0.5 ? -1 : 1; m.t = rnd(1.5, 3.5); }
        else { m.moving = false; m.t = rnd(0.8, 2); }
      }
      if (d.ai === 'hop') {
        if (m.hop > 0) { m.hop -= dt; m.x += m.dir * spd * 1.6 * dt; }
        else if (m.moving && m.cool <= 0) { m.hop = 0.5; m.cool = rnd(0.5, 1); }
      } else if (m.moving && m.state === 'wander') m.x += m.dir * spd * dt;
      if (m.x < m.minX) { m.x = m.minX; m.dir = 1; }
      if (m.x > m.maxX) { m.x = m.maxX; m.dir = -1; }
    }
    // contact damage
    const lift = m.hop > 0 ? Math.sin((0.5 - m.hop) / 0.5 * Math.PI) * 14 : 0;
    const top = d.ai === 'float' ? m.y - m.h / 2 : m.y - m.h - lift, bot = d.ai === 'float' ? m.y + m.h / 2 : m.y - lift;
    if (alive && d.dmgMult > 0 && P.invuln <= 0 && !P.dash && Math.abs(P.x - m.x) < (m.w / 2 + 4) && P.y - 20 < bot && P.y > top + 2) hurtPlayerFrom(m);
  }
  const before = mobs.length;
  mobs = mobs.filter(m => !m.remove);
  for (const sp of spawners) {
    if (sp.mob && sp.mob.remove) { sp.mob = null; sp.timer = M.respawn || 8; }
    else if (!sp.mob) { sp.timer -= dt; if (sp.timer <= 0) sp.mob = spawnStretch(sp); }
  }
  if (M.rare) {
    if (rareMob && rareMob.remove) { rareMob = null; rareT = M.tpl ? RARE_AGAIN : rnd(180, 300); }
    if (!rareMob) { rareT -= dt; if (rareT <= 0) { const g = M.segs[0]; const spot = M.rareSpots && M.rareSpots.length ? pick(M.rareSpots) : null; rareMob = spot ? spawnMob(M.rare, spot.seg, spot.x) : spawnMob(M.rare, g, rnd(200, M.w - 200)); if (spot) { rareMob.minX = Math.max(rareMob.minX, spot.lo); rareMob.maxX = Math.min(rareMob.maxX, spot.hi); } sfx.spawn(); log('Something large stirs nearby... ' + MON[M.rare].name + ' appears!', '#ff77a8'); } }
  }
}
function mobShoot(m) {
  const d = m.d, sp = d.shot, n = sp.spread || 1;
  const sy = d.ai === 'float' ? m.y : m.y - m.h * 0.6;
  const ang = Math.atan2((P.y - 12) - sy, P.x - m.x);
  for (let i = 0; i < n; i++) {
    const a = ang + (i - (n - 1) / 2) * 0.22;
    projs.push({ owner: 'm', x: m.x + m.dir * 6, y: sy, vx: Math.cos(a) * sp.speed, vy: Math.sin(a) * sp.speed, life: 3, dmg: mobDMG(m.lvl) * d.dmgMult * 0.9, col: sp.col, r: 3, src: m });
  }
}

// ---------------------------------------------------------------- bosses
function bossUpdate(m, dt) {
  const d = m.d, F = M.segs[0];
  m.bt -= dt;
  if (m.stun > 0) { m.stun -= dt; return; }
  if (BOSS_UPDATE[m.boss]) return BOSS_UPDATE[m.boss](m, dt);
  if (m.boss === 'mossback') {
    const enr = m.phase === 3;
    if (m.phase === 1 && m.hp <= m.mhp * 0.5) {
      m.phase = 2; m.immune = true; m.crystals = [];
      for (const ox of [-26, 0, 26]) { const c = spawnCrystal(m, ox); m.crystals.push(c); }
      M.segs.push(m.shellSeg = { x1: m.x - 40, x2: m.x + 40, y: F.y - 44, temp: true });
      toast('MOSSBACK HIDES IN HIS SHELL', '#a7f070', 'BREAK THE CRYSTALS ON HIS BACK'); sfx.stomp(); shake = 4;
    }
    if (m.phase === 2) {
      const ox = Math.sin(T * 0.8) * 30 * dt; m.x = clamp(m.x + ox, m.minX, m.maxX);
      m.shellSeg.x1 = m.x - 40; m.shellSeg.x2 = m.x + 40;
      m.crystals.forEach((c, i) => { if (!c.dead) c.x = m.x + [-26, 0, 26][i]; });
      if (m.crystals.every(c => c.dead > 0 || c.remove)) {
        m.phase = 3; m.immune = false; m.stun = 3; M.segs = M.segs.filter(s => s !== m.shellSeg);
        const chunk = Math.round(m.mhp * 0.12); m.hp -= chunk; num(m.x, m.y - 60, chunk, 'crit');
        toast('THE CRYSTALS SHATTER', '#ffcd75', 'OLD MOSSBACK IS ENRAGED'); sfx.boss(); shake = 6;
      }
      return;
    }
    // walk, stomp, spores
    if (!m.atk) {
      m.dir = P.x > m.x ? 1 : -1;
      if (Math.abs(P.x - m.x) > 40) m.x = clamp(m.x + m.dir * (enr ? 30 : 18) * dt, m.minX, m.maxX);
      if (m.bt <= 0) {
        if (Math.random() < 0.65) { m.atk = 'stomp'; m.at = 0.7; } else { m.atk = 'spores'; m.at = 0.6; }
      }
    } else {
      m.at -= dt;
      if (m.at <= 0) {
        if (m.atk === 'stomp') {
          sfx.stomp(); shake = 5;
          for (const dir of [-1, 1]) projs.push({ owner: 'm', ground: true, x: m.x + dir * 44, y: F.y - 5, vx: dir * (enr ? 190 : 150), vy: 0, life: 3, dmg: mobDMG(m.lvl) * 1.3, col: 0x8a7a55, r: 6 });
          if (enr) after(0.45, () => { if (!m.dead) for (const dir of [-1, 1]) projs.push({ owner: 'm', ground: true, x: m.x + dir * 44, y: F.y - 5, vx: dir * 150, vy: 0, life: 3, dmg: mobDMG(m.lvl) * 1.3, col: 0x8a7a55, r: 6 }); });
        } else {
          const adds = mobs.filter(x => x.add && !x.dead).length;
          for (let i = 0; i < Math.min(2, 4 - adds); i++) { const a = spawnMob('sporecap', F, clamp(m.x + rnd(-120, 120), 80, M.w - 80)); a.add = true; a.minX = 60; a.maxX = M.w - 60; }
          burst(m.x, m.y - 50, 20, '#b26ef0', 60, 1, 30);
        }
        m.atk = null; m.bt = enr ? 2.4 : 3.8;
      }
    }
  } else if (m.boss === 'gatewarden') {
    if (m.phase === 1 && m.hp <= m.mhp * 0.6) {
      m.phase = 2; m.immune = true; m.atk = null;
      for (const p of m.pillars) p.lit = false;
      toast('THE GATEWARDEN SNUFFS THE LANTERNS', '#94b0c2', 'RELIGHT ALL FOUR TO BREAK ITS GUARD'); sfx.ko();
    }
    if (m.phase === 2) {
      for (const p of m.pillars) if (!p.lit && Math.abs(P.x - p.x) < 14 && Math.abs(P.y - p.y) < 4 && P.ko <= 0) { p.lit = true; sfx.lantern(); m.stun = 1.2; burst(p.x, p.y - 20, 20, '#ffcd75', 60, 0.8, 40); }
      if (m.pillars.every(p => p.lit)) { m.phase = 2.5; m.immune = false; toast('ITS GUARD IS BROKEN', '#ffcd75'); }
    }
    if (m.phase === 2.5 && m.hp <= m.mhp * 0.3) { m.phase = 3; toast('THE GATEWARDEN CRACKS OPEN', '#ef7d57', 'IT IS FASTER, BUT FRAGILE'); sfx.boss(); shake = 6; }
    const fast = m.phase === 3 ? 1.5 : m.phase === 2 ? 0.7 : 1;
    if (!m.atk) {
      m.dir = P.x > m.x ? 1 : -1; m.pose = 0;
      if (Math.abs(P.x - m.x) > 36) m.x = clamp(m.x + m.dir * 30 * fast * dt, m.minX, m.maxX);
      if (m.bt <= 0) {
        const dist = Math.abs(P.x - m.x);
        if (dist < 90) { m.atk = 'sweep'; m.at = 0.7 / fast; m.pose = 1; }
        else if (dist > 130 && m.phase !== 2) { m.atk = 'lunge'; m.at = 0.6 / fast; m.pose = 2; m.lungeDir = m.dir; }
        else m.bt = 0.4;
      }
    } else {
      m.at -= dt;
      if (m.atk === 'lunge' && m.at <= 0 && m.at > -0.9) {
        m.x = clamp(m.x + m.lungeDir * 280 * dt, m.minX, m.maxX);
        if (P.invuln <= 0 && !P.dash && Math.abs(P.x - m.x) < 26 && P.y > F.y - 58 && P.ko <= 0) hurtPlayerFrom(m, 1.4);
      } else if (m.atk === 'lunge' && m.at <= -0.9) { m.atk = null; m.bt = 2.2 / fast; m.pose = 0; }
      if (m.atk === 'sweep' && m.at <= 0) {
        m.pose = 2; sfx.stomp(); shake = 3;
        const x1 = m.dir > 0 ? m.x : m.x - 90, x2 = m.dir > 0 ? m.x + 90 : m.x;
        if (P.x > x1 && P.x < x2 && P.y > F.y - 14 && P.invuln <= 0 && P.ko <= 0) hurtPlayerFrom(m, 1.5);
        burst(m.x + m.dir * 45, F.y - 4, 16, '#c9ccd6', 80, 0.4, 200);
        m.atk = null; m.bt = 1.6 / fast;
      }
    }
    if (P.invuln <= 0 && !P.dash && P.ko <= 0 && Math.abs(P.x - m.x) < 16 && P.y > F.y - 58) hurtPlayerFrom(m);
  }
}
function spawnCrystal(boss, ox) {
  const F = M.segs[0];
  const c = { type: 'crystal', d: { name: 'Hush Crystal', lvl: boss.lvl, def: 0, dmgMult: 0, xpMult: 0, drops: [], coins: [0, 0], ai: 'none', w: 10, h: 14, crystal: true },
    x: boss.x + ox, y: F.y - 44, hp: Math.round(mobHP(boss.lvl) * 1.4), lvl: boss.lvl, w: 10, h: 14, dead: 0, appear: 0, flash: 0, anim: 0, t: 0, cool: 0, aggro: 0, kb: 0, state: 'still' };
  c.mhp = c.hp; mobs.push(c); return c;
}

// ---------------------------------------------------------------- player
function land(s) { P.onGround = true; P.ground = s; P.vy = 0; P.doubleUsed = false; P.vaultT = 0; if (P.landFx) { const f = P.landFx; P.landFx = null; f(); } }
function grab(r) { P.state = 'climb'; P.rope = r; P.x = r.x; P.vx = 0; P.vy = 0; P.onGround = false; P.ground = null; P.atkT = 0; }
function hurt(dmg, fromX, src) {
  const st = ST;
  if (st.dodge && Math.random() * 100 < st.dodge) { num(P.x, P.y - 30, 'DODGE', 'miss'); P.invuln = 0.6; return; }
  if (st.block && Math.random() * 100 < st.block) { num(P.x, P.y - 30, 'BLOCK', 'miss'); P.invuln = 0.6; return; }
  dmg = traitOnHurt(src, dmg);
  let d = Math.max(1, Math.round(dmg * rnd(0.9, 1.1) - st.def * 0.25));
  if (st.ward && S.mp > 0) { const w = Math.min(S.mp, Math.round(d * st.ward)); S.mp -= w; d -= w; }
  S.hp -= d; num(P.x, P.y - 30, d, 'hurt');
  if (st.reflect && src && !src.dead && !src.immune) { const r = Math.max(1, Math.round(d * st.reflect / 100)); src.hp -= r; src.flash = 0.1; num(src.x, src.y - src.h - 6, r, 'hit'); if (src.hp <= 0) killMob(src); }
  if (S.hp <= 0) relicSave();
  if (st.spores) { for (const o of mobs) if (!o.dead && !o.boss && Math.abs(o.x - P.x) < 50 && Math.abs(o.y - P.y) < 40) hitMob(o, st.spores); burst(P.x, P.y - 10, 16, '#e8b4d8', 60, 0.6, 30); }
  P.invuln = 1.2; P.sinceHit = 0;
  if (P.state !== 'climb' && !st.steady) {
    P.stun = 0.18; P.vx = (P.x < fromX ? -1 : 1) * 65; P.vy = -80; P.dash = null;
    P.onGround = false; P.ground = null; P.atkT = 0;
  }
  sfx.hurt(); shake = 2;
  if (S.hp <= 0) {
    S.hp = 0; P.ko = 2.2; sfx.ko(); S.deaths++;
    if (S.lvl >= 10) { const loss = Math.min(S.xp, Math.round(need(S.lvl) * 0.03)); S.xp -= loss; log('You were knocked out and lost ' + fmt(loss) + ' EXP.', '#ff77a8'); }
    else log('You were knocked out. No EXP is lost before level 10.', '#ff77a8');
  }
}
function respawn() { recalc(); S.hp = ST.mhp; S.mp = ST.mmp; P.ko = 0; P.invuln = 2; loadMap(S.town, 'town'); }

function startAtk(kind) {
  P.atkKind = kind; P.atkDur = kind === 'basic' ? WT().dur : ((SKILLS[kind] && SKILLS[kind].cast) || 0.5) * (1 - (ST.castPct || 0) / 100);
  P.atkT = P.atkDur; P.atkHit = false; P.atkDraw = false;
  if (basicKind() === 'melee' || kind === 'power_swing' || kind === 'cleave' || kind === 'ground_slam') sfx.swing();
}
function castSkill(id) {
  if (!id) return;
  const sk = SKILLS[id], lv = skLv(id);
  if (!lv) { toast('LEARN ' + sk.name.toUpperCase() + ' FIRST', '#ff77a8'); return; }
  if (sk.kind === 'passive') { toast(sk.name.toUpperCase() + ' IS ALWAYS ON', '#94b0c2'); return; }
  if (sk.w && sk.w !== curW()) { toast('NEEDS ' + WTYPES[sk.w].name.toUpperCase(), '#ff77a8', 'SWAP TO USE ' + sk.name.toUpperCase()); return; }
  if ((P.cd[id] || 0) > 0 || P.atkT > 0 || P.stun > 0 || P.state === 'climb') return;
  const mp = sk.mp ? Math.ceil(sk.mp(lv) * (1 - (ST.mpCut || 0) / 100)) : 0;
  if (S.mp < mp) { if (!P.noMpT || P.noMpT <= 0) { num(P.x, P.y - 34, 'NO MP', 'miss'); P.noMpT = 1; } return; }
  S.mp -= mp;
  chainLink(curW(), sk.kind === 'move');
  const cd = typeof sk.cd === 'function' ? sk.cd(lv) : (sk.cd || 0);
  P.cd[id] = cd;
  if (sk.kind === 'attack') { startAtk(id); return; }
  if (sk.kind === 'buff' && sk.fx && !sk.buff) { sk.fx(lv); return; }
  if (sk.kind === 'move' && sk.fx) { sk.fx(lv); return; }
  if (sk.kind === 'buff') { if (sk.bkind) for (const k in P.buffs) if (k !== id && SKILLS[k] && SKILLS[k].bkind === sk.bkind) delete P.buffs[k]; P.buffs[id] = { t: sk.dur(lv), lv }; recalc(); sfx.buff(); burst(P.x, P.y - 12, 18, '#73eff7', 40, 0.8, -30); toast(sk.name.toUpperCase(), '#73eff7'); return; }
  // movement skills
  const dist = sk.dist(lv);
  if (id === 'charge') { P.dash = { t: 0.24, v: P.face * dist / 0.24, hit: new Set(), mult: sk.mult(lv), max: 4 }; P.invuln = Math.max(P.invuln, 0.3); sfx.swing(); }
  if (id === 'blink') { const nx = clamp(P.x + P.face * dist, 8, M.w - 8); burst(P.x, P.y - 12, 14, '#b26ef0', 40, 0.5, 0); P.x = nx; P.invuln = Math.max(P.invuln, 0.25); sfx.blink(); burst(P.x, P.y - 12, 14, '#73eff7', 40, 0.5, 0); if (P.onGround && P.ground && (P.x < P.ground.x1 - 2 || P.x > P.ground.x2 + 2)) { P.onGround = false; P.ground = null; } }
  if (id === 'vault') { P.vx = -P.face * dist / 0.5; P.vy = -184; P.onGround = false; P.ground = null; P.vaultT = 0.5; sfx.jump(); }
}
function nearestMob(x, y, range, exclude) {
  let best = null, bd = range;
  for (const m of mobs) { if (m.dead || m.appear > 0 || (exclude && exclude.has(m))) continue; const d = Math.hypot(m.x - x, (m.d.ai === 'float' ? m.y : m.y - m.h / 2) - y); if (d < bd) { bd = d; best = m; } }
  return best;
}
// Auto-aim: a shot heads for the nearest enemy within about 30 degrees of straight ahead (up or down),
// so jump shots hit monsters below and near misses on a nearby platform still land. Volleys stay parallel.
const AIM_TAN = Math.tan(32 * Math.PI / 180), AIM_DOWN_AIR = Math.tan(52 * Math.PI / 180);
function aimSlope(x, y, face, range) {
  let best = null, bd = 1e9;
  for (const m of mobs) {
    if (m.dead || m.appear > 0 || m.dmgMult === 0 || m.d.dmgMult === 0) continue;
    const dx = (m.x - x) * face; if (dx < 2 || dx > range + m.w / 2) continue;
    const ty = m.d.ai === 'float' ? m.y : m.y - Math.min(m.h, 24) / 2, dy = ty - y;
    // about 30 degrees up or down; in the air you can aim further down (50 degrees), so jump attacks land
    const down = P.onGround ? AIM_TAN : AIM_DOWN_AIR;
    if (dy < 0 ? -dy > dx * AIM_TAN + 6 : dy > dx * down + 6) continue;
    if (dx < bd) { bd = dx; best = dy / dx; }
  }
  return best === null ? 0 : clamp(best, -AIM_TAN, P.onGround ? AIM_TAN : AIM_DOWN_AIR);
}
function shoot(kind, mult, opts = {}, copy) {
  const y = P.y - 13 + (opts.dy || 0);
  const speeds = { stone: 260, arrow: 330, knife: 300, bolt: 220, ember: 200, chain: 260, star: 320 };
  // halved in build 22 so attacks fit the 120% view
  const ranges = { stone: 75, arrow: 105, knife: 80, bolt: 55, ember: 90, chain: 80, star: 95 };
  const sp = speeds[kind];
  const slope = opts.vy !== undefined ? 0 : aimSlope(P.x, P.y - 13, P.face, opts.range || ranges[kind]);
  // shots start inside the player's body, so a flier hovering on top of you can still be hit point-blank
  projs.push({ owner: 'p', kind, x: P.x - P.face * 4, y: y + (copy ? -6 : 0), vx: P.face * sp / Math.hypot(1, slope), vy: opts.vy !== undefined ? opts.vy : sp * slope / Math.hypot(1, slope), life: ((opts.range || ranges[kind]) + 12) / sp, mult, home: opts.home !== undefined ? opts.home : (kind === 'bolt' || kind === 'ember' || kind === 'chain'), hits: new Set(), chain: opts.chain || 0, pierce: !!opts.pierce, explode: opts.explode && Object.assign({ mult }, opts.explode), knock: opts.knock, ghost: !!copy, sk: opts.sk, maxHits: opts.maxHits || 0, preferMarked: !!opts.preferMarked });
  if (!copy && ST.partner && (kind === 'star' || kind === 'knife')) after(0.08, () => shoot(kind, mult * ST.partner, opts, true));
  if (!copy && ST.partnerArrow && kind === 'arrow') after(0.1, () => shoot(kind, mult * ST.partnerArrow, opts, true));
}
function attackHit() {
  const k = P.atkKind, c = cls();
  if (k === 'basic') {
    const w = WT(), b = w.basic, draw = P.atkDraw, mult = w.mult * (draw ? DRAW_MULT : 1);
    if (draw) { num(P.x, P.y - 36, 'DRAW STRIKE', 'mark'); P.atkDraw = false; }
    if (b === 'melee') meleeHit(w.reach, mult, w.targets, draw ? w.col[1] : null);
    else if (b === 'arrow') { shoot('arrow', mult); sfx.shoot(); }
    else if (b === 'star') { shoot('star', mult, { dy: -3 }); after(0.05, () => shoot('star', mult, { dy: 3 })); sfx.shoot(); }
    else if (b === 'knife') { shoot('knife', mult); sfx.shoot(); }
    else if (b === 'bolt') { shoot('bolt', mult); sfx.magic(); }
    return;
  }
  const sk = SKILLS[k], lv = skLv(k);
  if (sk.fx) { sk.fx(lv); return; }
  if (k === 'power_swing' || k === 'cleave') meleeHit(sk.reach, sk.mult(lv), sk.targets(lv), k === 'power_swing' ? '#73eff7' : '#e43b44');
  else if (k === 'ground_slam') { meleeHit(sk.reach, sk.mult(lv), sk.targets(lv), '#ffcd75', true); shake = 4; sfx.stomp(); burst(P.x, P.y, 26, '#c28569', 120, 0.5, 300); }
  else if (k === 'ember_bolt') { shoot('ember', sk.mult(lv)); sfx.magic(); }
  else if (k === 'chain_spark') { shoot('chain', sk.mult(lv), { chain: sk.targets(lv) - 1 }); sfx.magic(); }
  else if (k === 'twin_shot') { shoot('arrow', sk.mult(lv), { dy: -2 }); after(0.08, () => shoot('arrow', sk.mult(lv), { dy: 2 })); sfx.shoot(); }
  else if (k === 'fan_of_knives') { [-5, 0, 5].forEach((dy, i) => after(i * 0.04, () => shoot('knife', sk.mult(lv), { dy }))); sfx.shoot(); }
  else if (k === 'arrow_rain') {
    const x0 = P.x + P.face * 20, x1 = P.x + P.face * (20 + sk.reach), lo = Math.min(x0, x1), hi = Math.max(x0, x1), py = P.y;
    for (let i = 0; i < 16; i++) parts.push({ x: rnd(lo, hi), y: py - 90 - rnd(0, 40), vx: 0, vy: 380, t: 0, life: 0.3, col: '#c28569', g: 0, streak: true });
    after(0.25, () => { let n = 0; for (const m of mobs) { if (n >= sk.targets(lv)) break; if (!m.dead && m.x > lo && m.x < hi && m.y > py - 70 && m.y < py + 30) { hitMob(m, sk.mult(lv)); n++; } } });
    sfx.shoot();
  } else if (k === 'mark') {
    const m = nearestMob(P.x, P.y - 12, 85);
    if (m) { m.mark = { t: 20, pct: (20 + 3 * lv) / 100 }; num(m.x, m.y - m.h - 8, 'MARKED', 'mark'); sfx.magic(); }
    else num(P.x, P.y - 34, 'NO TARGET', 'miss');
  }
}
function meleeHit(reach, mult, maxT, col, around, onHit, skId) {
  const x1 = around ? P.x - reach : P.face > 0 ? P.x - 4 : P.x - reach, x2 = around ? P.x + reach : P.face > 0 ? P.x + reach : P.x + 4;
  // in the air, a swing reaches down to monsters below you: a jump attack
  const y1 = P.y - 32, y2 = P.y + (P.onGround ? 6 : 44);
  let tg = mobs.filter(m => !m.dead && m.appear <= 0 && m.x + m.w / 2 > x1 && m.x - m.w / 2 < x2 && (m.d.ai === 'float' ? m.y + m.h / 2 > y1 && m.y - m.h / 2 < y2 : m.y > y1 && m.y - m.h < y2));
  tg.sort((a, b) => Math.abs(a.x - P.x) - Math.abs(b.x - P.x));
  for (const m of tg.slice(0, maxT)) { if ((skId ? skillHit(m, skId, mult) : hitMob(m, mult)) && onHit) onHit(m); }
  if (col) for (let i = 0; i < 12; i++) parts.push({ x: P.x + (around ? rnd(-reach, reach) : P.face * rnd(8, reach)), y: P.y - rnd(4, 24), vx: P.face * rnd(20, 70), vy: rnd(-40, 10), t: 0, life: 0.4, col, g: 0 });
}
function hitMob(m, mult, isDash) {
  if (m.dead) return;
  // a bad multiplier must never poison a monster's HP (once seen in testing, not reproduced): skip it and say where it came from
  if (!Number.isFinite(mult)) { console.warn('hitMob: bad multiplier', mult, new Error().stack); return false; }
  if (!Number.isFinite(m.hp)) m.hp = m.mhp;
  if (m.immune) { num(m.x, m.y - m.h - 6, 'IMMUNE', 'miss'); return false; }
  const st = ST;
  const miss = clamp((m.lvl - S.lvl) * 0.04 - st.acc / 100, 0, 0.6);
  if (Math.random() < miss) { num(m.x, (m.d.ai === 'float' ? m.y - m.h / 2 : m.y - m.h) - 6, 'MISS', 'miss'); sfx.miss(); return false; }
  let d = st.maxHit * mult * rnd(0.8, 1);
  const crit = P.forceCrit || Math.random() * 100 < st.crit;
  if (crit) d *= st.critDmg;
  if (P.drawWin > 0) tutFlag('tut_draw');
  if (m.fxBy && m.fxBy !== curW() && effectsOn(m).length) tutFlag('tut_payoff');
  if (m.mark) d *= 1 + m.mark.pct;
  if (m.stun > 0 && st.vsStun) d *= 1 + st.vsStun / 100;
  d *= 1 + chainBonus();
  if (m.boss === 'gatewarden' && m.phase === 3) d *= 1.25;
  if (m.takeMult !== undefined) d *= m.takeMult;
  let stampede = false;
  if (st.stampede && !(P.stampT > 0)) { d *= 1.6; stampede = true; P.stampT = st.stampede; }
  d = Math.max(1, Math.round(d - (m.d.def || 0)));
  m.hp -= d; m.flash = 0.1; m.aggro = 6;
  if (!m.boss && !m.d.crystal) { m.kb = stampede ? 0.4 : 0.15; m.kbv = (m.x > P.x ? 1 : -1) * (m.d.rare ? 20 : isDash || stampede ? 160 : 45); }
  if (m.state === 'charge') { m.state = 'wander'; m.cool = 1.5; }
  const ny = (m.d.ai === 'float' ? m.y - m.h / 2 : m.y - m.h) - 6 - (m.boss ? 30 : 0);
  num(m.x + rnd(-4, 4), ny, d, crit ? 'crit' : 'hit');
  crit ? sfx.crit() : sfx.hit();
  burst(m.x, m.d.ai === 'float' ? m.y : m.y - m.h / 2, 5, crit ? '#ffcd75' : '#f4f4f4', 60, 0.3, 300);
  if (m.hp <= 0) killMob(m);
  return true;
}
function killMob(m) {
  m.hp = 0; m.dead = m.boss ? 1.5 : 0.5; sfx.kill();
  const d = m.d;
  if (d.crystal) { burst(m.x, m.y - 8, 24, '#94b0c2', 90, 0.7, 200); return; }
  f2OnKill(m);
  const diff = S.lvl - m.lvl;
  let xp = mobXP(m.lvl) * (d.xpMult || 1) * (m.add ? 0.3 : 1) * (d.boss || d.rare ? 1 : XP_MULT);
  if (m.hunt) xp *= 3;
  if (diff > 10) xp *= 0.1; else if (diff > 5) xp *= 0.5;
  if (comps.length) xp *= 0.85;
  xp = Math.max(1, Math.round(xp));
  num(P.x, P.y - 40, '+' + xp + ' EXP', 'xp');
  S.kills[m.type] = (S.kills[m.type] || 0) + 1;
  if (S.kills[m.type] === 100 && !d.boss && !d.rare) { toast('BESTIARY: ' + d.name.toUpperCase(), '#a7f070', 'ENTRY COMPLETE  -  MAX HP +5'); recalc(); }
  questKill(m.type);
  gainXP(xp);
  if (m.add) return;
  const special = d.boss || d.rare, dm = special ? 1 : DROP_MULT * (m.hunt ? 2 : 1);
  const [c0, c1] = d.coins;
  const coins = irnd(c0, c1);
  // ordinary monsters drop half as much glim as bosses and mini-bosses would at their level
  const gp = (1 + (ST.glimPct || 0) / 100) * (special ? 1 : 0.5);
  for (let i = 0; i < coins; i++) if (Math.random() < dm) dropItem('glim', m.x, m.y - 6, Math.round(irnd(m.lvl * 2, m.lvl * 4) * gp));
  const by = d.ai === 'float' ? m.y + 8 : m.y - 6;
  const roll = tier => Math.random() < RARITY[tier] * (window.LOOT_TEST || 1) * (m.hunt ? 2 : 1);
  relicOnKill(m);
  if (special) { for (const [it, ch] of d.drops) if (Math.random() < ch) dropItem(it, m.x, by); }
  else {
    // ordinary monsters: everything rolls on the five rarity tiers (see 09_loot.js)
    for (const [it] of d.drops) {
      if (questWants(it) ? Math.random() < QUEST_MAT_CHANCE : roll(LOOT.material)) dropItem(it, m.x, by);
      if (ITEMS[it + '_fine'] && roll(LOOT.pristine)) dropItem(it + '_fine', m.x, by);
    }
    if (roll(LOOT.potion)) dropItem(Math.random() < 0.6 ? (m.lvl >= 15 ? 'orange_potion' : 'red_potion') : 'blue_potion', m.x, by);
    if (roll(LOOT.equipment)) dropRandomEquip(m);
    if (roll(LOOT.steady)) dropItem('scroll_steady', m.x, by);
    if (roll(LOOT.bold)) dropItem('scroll_bold', m.x, by);
    if (roll(LOOT.reckless)) dropItem('scroll_reckless', m.x, by);
    if (roll(LOOT.slate)) dropItem('clean_slate', m.x, by);
    if (EQUIP['relic_' + m.type] && Math.random() < RARITY[LOOT.relic] * (window.RELIC_TEST || 1)) relicDrop(m, by);
  }
  // boss materials: one or two every time, no limit
  const bm = BOSS_MAT[m.boss || m.type];
  if (bm) for (let i = irnd(1, 2); i > 0; i--) dropItem(bm, m.x + rnd(-10, 10), by);
  if (d.boss) {
    if (m.boss === 'mossback') { S.flags.mossback = true; if (questActive('m8') && !countItem('q_mossback_shard')) addItem('q_mossback_shard', 1); M.segs = M.segs.filter(s => !s.temp); for (const a of mobs) if (a.add) a.dead = 0.3; }
    if (m.boss === 'gatewarden') { if (!S.flags.crown1) grantCrown(1); S.flags.gatewarden = true; after(2, () => toast('THE STAIR IS OPEN', '#ffcd75', 'GO RIGHT, THROUGH THE HALL')); }
    if (BOSS_KILL[m.boss]) BOSS_KILL[m.boss](m);
    toast(d.name.toUpperCase() + ' DEFEATED', '#ffcd75'); shake = 8;
    burst(m.x, m.y - 30, 60, '#ffcd75', 140, 1.2, 100);
  }
  if (d.rare) log(d.name + ' bursts into a shower of glim!', '#ff77a8');
  economyOnKill(m, by);
  save();
}
function relicDrop(m, by) {
  dropItem('relic_' + m.type, m.x, by, 0, 'relic');
  toast('LEGENDARY!', '#ff77a8', 'LITTLE ' + m.d.name.toUpperCase() + ' DROPPED');
  log('A relic! Little ' + m.d.name + ' wants to come with you.', '#ff77a8');
  sfx.lantern(); shake = 4;
  for (let i = 0; i < 70; i++) parts.push({ x: m.x + rnd(-4, 4), y: by, vx: rnd(-30, 30), vy: rnd(-260, -80), t: 0, life: rnd(0.8, 1.6), col: i % 3 ? '#ff77a8' : '#fff6c9', g: 60 });
}
function dropRandomEquip(m) {
  const tier = clamp(Math.floor(m.lvl / 5), 0, 4);
  const g = Math.random() < 0.05 ? 'rare' : Math.random() < 0.3 ? 'fine' : 'plain';
  if (Math.random() < 0.3) {
    const L = [20, 15, 10, 5, 1].find(l => l <= Math.max(1, m.lvl));
    dropItem(pick(WTYPE_ORDER) + '_' + L, m.x, m.y - 6, 0, g);
  } else dropItem(pick(['hat', 'top', 'bottom', 'shoes', 'gloves']) + '_' + tier, m.x, m.y - 6, 0, g);
}
function dropItem(id, x, y, val = 0, grade) { items.push({ id, x, y, vx: rnd(-50, 50), vy: rnd(-230, -170), val, grade, t: 0, settled: false }); }

// ---------------------------------------------------------------- interaction
function nearInteract() {
  if (!P.onGround || P.ko > 0) return null;
  for (const n of npcsHere) if (Math.abs(P.x - n.x) < 20 && Math.abs(P.y - n.y) < 4) return { kind: 'npc', n, label: 'TALK' };
  for (const p of portals) if (!portalHidden(p) && Math.abs(P.x - p.x) < 16 && Math.abs(P.y - p.y) < 4) return { kind: 'portal', p, label: p.label.toUpperCase() };
  if (M.travel && Math.abs(P.x - M.travel) < 16 && Math.abs(P.y - M.segs[0].y) < 4) return { kind: 'travel', label: 'TRAVEL' };
  return null;
}
function interact(it) {
  if (it.kind === 'npc') { sfx.click(); openDialog(it.n.id); }
  else if (it.kind === 'portal') usePortal(it.p);
  else if (it.kind === 'travel') openPanel('travel');
}
function usePortal(p) {
  const gate = GATES[p.key];
  const msg = gate ? gate() : null;
  if (msg) { toast('THE WAY IS SHUT', '#ff77a8'); log(msg, '#ff77a8'); return; }
  sfx.portal();
  loadMap(p.to, { side: p.toSide });
}
function touchSetPieces() {
  const near = (x, y) => Math.abs(P.x - x) < 14 && Math.abs(P.y - y) < 4 && P.ko <= 0;
  if (M.bluffLantern && !S.flags.bluffLit && near(M.bluffLantern.x, M.bluffLantern.y)) {
    S.flags.bluffLit = true; sfx.lantern(); gainXP(60);
    toast('LANTERN LIT', '#ffcd75', 'THE HUSH THINS'); log('The lantern on Lantern Bluff burns again.', '#ffcd75');
    burst(M.bluffLantern.x, M.bluffLantern.y - 30, 60, '#ffcd75', 90, 1.4, 40); questDirty = true; save();
  }
  if (M.chestAt && !S.flags['chest_' + M.id] && near(M.chestAt.x, M.chestAt.y)) {
    S.flags['chest_' + M.id] = true; sfx.coin();
    for (let i = 0; i < 10; i++) dropItem('glim', M.chestAt.x, M.chestAt.y - 8, 15);
    dropItem('scroll_steady', M.chestAt.x, M.chestAt.y - 8);
    log('You found a hidden chest!', '#ffcd75'); save();
  }
  if (M.chest && !S.flags['chest_' + M.id] && near(M.chest, M.segs[0].y)) {
    S.flags['chest_' + M.id] = true; sfx.coin();
    for (let i = 0; i < 12; i++) dropItem('glim', M.chest, M.segs[0].y - 8, 40);
    dropItem('scroll_bold', M.chest, M.segs[0].y - 8); dropItem('lantern_tonic', M.chest, M.segs[0].y - 8);
    log('The grove\'s chest opens for you.', '#ffcd75'); save();
  }
  if (M.dyn.snuff && !S.flags[M.dyn.snuff.flag] && near(M.dyn.snuff.x, M.dyn.snuff.y)) {
    S.flags[M.dyn.snuff.flag] = true; sfx.lantern(); toast('LANTERN RELIT', '#ffcd75');
    burst(M.dyn.snuff.x, M.dyn.snuff.y - 30, 50, '#ffcd75', 90, 1.2, 40); questDirty = true; save();
  }
  if (M.dyn.puzzle && !S.flags.lampHeart) {
    for (const l of M.dyn.puzzle) if (!l.lit && near(l.x, l.y)) { l.lit = true; sfx.lantern(); burst(l.x, l.y - 30, 30, '#ffcd75', 70, 1, 40); }
    if (M.dyn.puzzle.every(l => l.lit)) { S.flags.lampHeart = true; toast('THE LAMP-HEART BURNS', '#ffcd75', 'THE ROOTS DRAW BACK FROM THE EAST PASSAGE'); sfx.questDone(); questDirty = true; save(); }
  }
}

// ---------------------------------------------------------------- player update
function updatePlayer(dt) {
  const p = P;
  if (p.ko > 0) { p.ko -= dt; if (p.ko <= 0) respawn(); return; }
  // Leap Strike lands
  if (p.leap && p.onGround && p.state !== 'climb') { const id = p.leap.sk; p.leap = null; nova(id, 44, 5, '#c28569'); shake = 3; sfx.stomp(); }
  p.invuln = Math.max(0, p.invuln - dt); p.stun = Math.max(0, p.stun - dt); p.dropT = Math.max(0, p.dropT - dt);
  p.drawCd = Math.max(0, p.drawCd - dt); p.swapT = Math.max(0, p.swapT - dt); p.drawWin = Math.max(0, (p.drawWin || 0) - dt);
  if (p.chain) { p.chain.t -= dt; if (p.chain.t <= 0) p.chain = null; }
  p.coyote = Math.max(0, p.coyote - dt); p.jumpBuf = Math.max(0, p.jumpBuf - dt); p.potCd = Math.max(0, p.potCd - dt);
  if (p.noMpT) p.noMpT -= dt;
  for (const k in p.cd) p.cd[k] = Math.max(0, p.cd[k] - dt);
  let buffChanged = false;
  for (const k in p.buffs) { p.buffs[k].t -= dt; if (p.buffs[k].t <= 0) { delete p.buffs[k]; buffChanged = true; } }
  if (buffChanged) recalc();
  p.sinceHit += dt; p.anim += dt;
  if (press.jump) p.jumpBuf = 0.12;
  for (const k of KEY_SLOTS) { const b = S.binds[k]; if (press[k] && b && b.startsWith('it:')) useItem(b.slice(3)); }
  const L = held('left'), R = held('right'), U = held('up'), D = held('down');
  const dir = p.stun > 0 || p.vaultT > 0 ? 0 : (R ? 1 : 0) - (L ? 1 : 0);
  const st = ST;
  if (p.sinceHit > 4) S.hp = Math.min(st.mhp, S.hp + st.hpRegen * dt);
  if (st.hpRegenAlways && P.ko <= 0) S.hp = Math.min(st.mhp, S.hp + st.hpRegenAlways * dt);
  if (P.bubbleT > 0) P.bubbleT -= dt;
  if (P.stampT > 0) P.stampT -= dt;   // flat HP per second, after 4s without a hit
  S.mp = Math.min(st.mmp, S.mp + st.mpRegen * dt);   // flat MP per second

  if (p.atkT > 0) {
    p.atkT -= dt;
    if (!p.atkHit && p.atkDur - p.atkT >= p.atkDur * 0.3) { p.atkHit = true; attackHit(); }
    if (p.atkT < 0) p.atkT = 0;
  }
  // interaction comes before climbing: up at a door, a person or a lantern
  p.hint = nearInteract();
  if ((press.up || press.interact) && p.hint && p.state !== 'climb') { interact(p.hint); press.up = false; press.interact = false; return; }

  if (p.state === 'climb') {
    const r = p.rope, v = (D ? 1 : 0) - (U ? 1 : 0);
    p.y += v * CLIMB * dt; if (v) p.climbAnim += dt;
    if (p.y <= r.top) { p.y = r.top; p.state = 'normal'; const s = segAt(r.x, r.top); if (s) land(s); }
    else if (p.y >= r.bottom) { p.y = r.bottom; p.state = 'normal'; p.vy = 0; const s = segAt(r.x, r.bottom); if (s) land(s); }
    else if (p.jumpBuf > 0) { if (dir) { p.state = 'normal'; p.vx = dir * SPEED; p.vy = -152; p.face = dir; sfx.jump(); } p.jumpBuf = 0; }
    return;
  }
  if (p.dash) {
    p.dash.t -= dt; p.x = clamp(p.x + p.dash.v * dt, 6, M.w - 6);
    for (const m of mobs) if (!m.dead && !p.dash.hit.has(m) && p.dash.hit.size < p.dash.max && Math.abs(m.x - p.x) < m.w / 2 + 8 && Math.abs((m.d.ai === 'float' ? m.y : m.y - m.h / 2) - (p.y - 12)) < m.h / 2 + 14) { p.dash.hit.add(m); p.dash.sk ? skillHit(m, p.dash.sk, p.dash.mult) : hitMob(m, p.dash.mult, true); }
    burst(p.x - p.face * 6, p.y - 10, 1, '#c9ccd6', 20, 0.3, 0);
    if (p.dash.t <= 0) p.dash = null;
    if (p.onGround && p.ground && (p.x < p.ground.x1 - 2 || p.x > p.ground.x2 + 2)) { p.onGround = false; p.ground = null; p.coyote = 0.08; }
    if (!p.onGround) { const py = p.y; p.vy = Math.min(MAXFALL, p.vy + PGRAV * dt); p.y += p.vy * dt; if (p.vy >= 0) { const s = landCheck(p.x, py, p.y, null); if (s) { p.y = sy(s, p.x); land(s); } } }
    return;
  }
  if (press.swap) swapWeapon();
  for (const k of KEY_SLOTS) if (press[k] && !S.binds[k]) { openPanel('keys', { slot: k }); return; }
  if (p.atkT <= 0 && p.stun <= 0) {
    for (const k of KEY_SLOTS) {
      const b = S.binds[k]; if (!b || b.startsWith('it:')) continue;
      const pr = press[k], hd = held(k);
      if (b === 'basic') { if (pr || hd) { startAtk('basic'); break; } continue; }
      const id = b.slice(3); if (!SKILLS[id]) continue;
      if (pr || (hd && SKILLS[id].kind === 'attack')) { castSkill(id); break; }
    }
  }
  if (p.stun <= 0 && p.atkT <= 0) {
    if (U) { const r = ropeNear(p.x, p.y, 'up'); if (r) { grab(r); return; } }
    if (D && p.onGround && !p.jumpBuf) { const r = ropeNear(p.x, p.y, 'down'); if (r) { grab(r); p.y += 2; return; } }
  }
  const slow = M.boss === 'mossback' && mobs.some(m => m.boss && m.phase === 3 && !m.dead) ? 0.8 : 1;
  const spd = (SPEED + st.speed) * slow;
  let target = dir * spd;
  if (p.atkT > 0 && p.onGround) target = 0;
  if (p.onGround) { p.vx = approach(p.vx, target, 1600 * dt); if (dir && p.atkT <= 0) p.face = dir; }
  else if (dir) { p.vx = approach(p.vx, target, 420 * dt); if (p.atkT <= 0) p.face = dir; }

  if (p.jumpBuf > 0 && (p.onGround || p.coyote > 0) && p.stun <= 0) {
    if (D && p.onGround && p.ground && !p.ground.floor) { p.dropSeg = p.ground; p.dropT = 0.3; p.onGround = false; p.ground = null; p.y += 1; p.vy = 20; }
    else { p.vy = -(JUMPV + st.jump * 4.8); p.onGround = false; p.ground = null; sfx.jump(); }
    p.jumpBuf = 0; p.coyote = 0;
  } else if (p.jumpBuf > 0 && !p.onGround && !p.doubleUsed && skLv('shadow_hop') && p.stun <= 0) {
    p.doubleUsed = true; p.jumpBuf = 0; p.vy = -236; p.vx = p.face * (spd + 30 + 4 * skLv('shadow_hop')); sfx.jump();
    burst(p.x, p.y, 10, '#566c86', 40, 0.4, 0);
  }
  if (p.vaultT > 0) p.vaultT -= dt;
  if (!p.onGround) p.vy = Math.min(MAXFALL, p.vy + PGRAV * (p.vy > 0 ? FALLX : 1) * dt);
  const py = p.y; p.y += p.vy * dt;
  if (!p.onGround && p.vy >= 0) { const s = landCheck(p.x, py, p.y, p.dropT > 0 ? p.dropSeg : null); if (s) { p.y = sy(s, p.x); land(s); } }
  p.x = clamp(p.x + p.vx * dt, 6, M.w - 6);
  if (p.onGround && p.ground) { const g = followGround(p, p.dropT > 0 ? p.dropSeg : null); if (g && (g.s.slope || p.ground.slope || g.s !== p.ground)) { p.ground = g.s; p.y = g.y; } }
  if (p.onGround && p.ground && (p.x < p.ground.x1 - 2 || p.x > p.ground.x2 + 2)) { p.onGround = false; p.ground = null; p.coyote = 0.08; }
  if (p.onGround && p.ground && p.ground.temp && !M.segs.includes(p.ground)) { p.onGround = false; p.ground = null; }
  if (p.y > M.h + 40) { p.y = M.segs[0].y; land(M.segs[0]); }
  touchSetPieces();
}

// ---------------------------------------------------------------- projectiles, loot, effects
function updateProjs(dt) {
  for (const b of projs) {
    b.life -= dt;
    if (b.owner === 'p') {
      if (b.home) {
        const tgt = nearestMob(b.x, b.y, 120, b.hits);
        if (tgt) { const ty = tgt.d.ai === 'float' ? tgt.y : tgt.y - tgt.h / 2; const a = Math.atan2(ty - b.y, tgt.x - b.x), sp = Math.hypot(b.vx, b.vy); const ca = Math.atan2(b.vy, b.vx); let da = a - ca; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; const na = ca + clamp(da, -6 * dt, 6 * dt); b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp; }
      }
      b.x += b.vx * dt; b.y += b.vy * dt;
      for (const m of mobs) {
        if (m.dead || m.appear > 0 || b.hits.has(m)) continue;
        // short ground monsters get a taller hit box, so shots at chest height don't sail over them
        // small fliers (moths are 6px tall) get a 16px-tall box, as short ground monsters get 18
        const fh = Math.max(m.h, 16) / 2, top = m.d.ai === 'float' ? m.y - fh : m.y - Math.max(m.h, 18), bot = m.d.ai === 'float' ? m.y + fh : m.y;
        if (Math.abs(b.x - m.x) < m.w / 2 + 3 && b.y > top - 3 && b.y < bot + 3) {
          b.hits.add(m);
          if (b.explode) { if (b.sk) { const ex = b.explode; let c = 0; for (const o of mobs.filter(o => !o.dead && o.appear <= 0 && Math.hypot(o.x - b.x, (o.d.ai === 'float' ? o.y : o.y - o.h / 2) - b.y) < ex.r + o.w / 2).sort((p, q) => Math.abs(p.x - b.x) - Math.abs(q.x - b.x))) { if (c++ >= ex.max) break; skillHit(o, b.sk, ex.mult); } fxArea(b.x, b.y, 0, 0, 0, null, ex.col); } else fxArea(b.x, b.y, b.explode.r, b.explode.mult, b.explode.max, null, b.explode.col); sfx.stomp(); b.life = 0; break; }
          if ((b.sk ? skillHit(m, b.sk, b.mult) : hitMob(m, b.mult)) && b.knock && !m.boss) { m.kb = 0.25; m.kbv = Math.sign(b.vx) * b.knock; }
          if (b.pierce && !(b.maxHits && b.hits.size >= b.maxHits)) continue;
          if (b.chain > 0) { const n = (b.preferMarked && mobs.find(o => !o.dead && o.mark && !b.hits.has(o) && Math.hypot(o.x - m.x, o.y - m.y) < 110)) || nearestMob(m.x, m.y - m.h / 2, 110, b.hits); if (n) { b.chain--; const ty = n.d.ai === 'float' ? n.y : n.y - n.h / 2; const a = Math.atan2(ty - b.y, n.x - b.x); b.vx = Math.cos(a) * 260; b.vy = Math.sin(a) * 260; b.life = 0.8; break; } }
          b.life = 0; break;
        }
      }
    } else {
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (P.ko <= 0 && P.invuln <= 0 && !P.dash) {
        const hitY = b.ground ? (P.y > b.y - 6) : (b.y > P.y - 22 && b.y < P.y + 2);
        if (Math.abs(b.x - P.x) < 6 + (b.r || 3) && hitY) { hurt(b.dmg, b.x - b.vx); b.life = 0; }
      }
    }
    if (b.x < -20 || b.x > M.w + 20) b.life = 0;
  }
  projs = projs.filter(b => b.life > 0);
}
function updateItems(dt) {
  for (const it of items) {
    it.t += dt;
    if (!it.settled) {
      it.vy = Math.min(400, it.vy + GRAV * dt);
      const py = it.y; it.y += it.vy * dt; it.x = clamp(it.x + it.vx * dt, 4, M.w - 4);
      if (it.vy >= 0) { const s = landCheck(it.x, py, it.y, null); if (s) { it.y = sy(s, it.x); it.vy = 0; it.vx = 0; it.settled = true; } }
    }
    const mg = ST.magnet || 0;
    if (mg && it.t > 0.35 && P.ko <= 0 && Math.hypot(it.x - P.x, it.y - P.y) < mg) { const a = Math.atan2(P.y - 10 - it.y, P.x - it.x); it.x += Math.cos(a) * 160 * dt; it.y += Math.sin(a) * 160 * dt; it.settled = true; }
    if (it.t > 0.35 && P.ko <= 0 && Math.abs(it.x - P.x) < 12 && it.y > P.y - 28 && it.y < P.y + 4) {
      it.gone = true;
      if (it.id === 'glim') { S.glim += it.val; sfx.coin(); num(it.x, it.y - 10, '+' + it.val, 'coin'); (SESSION.glim = SESSION.glim || []).push([SESSION.t, it.val]); }
      else { addItem(it.id, 1, false, it.grade); sfx.coin(); const t = ITEMS[it.id] && ITEMS[it.id].type; if (t === 'mat' || it.id === 'loose_page') (SESSION.drops = SESSION.drops || []).push([SESSION.t, 1]); }
    }
    if (it.t > 90) it.gone = true;
  }
  items = items.filter(i => !i.gone);
}
function updateFx(dt) {
  for (const q of parts) { q.t += dt; q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; }
  parts = parts.filter(q => q.t < q.life);
  for (const n of nums) n.t += dt;
  nums = nums.filter(n => n.t < 1);
  for (const l of logs) l.t += dt;
  logs = logs.filter(l => l.t < 6);
  if (toasts.length) { toasts[0].t += dt; if (toasts[0].t > 2.6) toasts.shift(); }
  for (const l of later) l.t -= dt;
  const due = later.filter(l => l.t <= 0); later = later.filter(l => l.t > 0);
  for (const l of due) l.fn();
  shake = Math.max(0, shake - dt * 12);
  fade = Math.max(0, fade - dt * 1.6);
  if (areaTitle) { areaTitle.t += dt; if (areaTitle.t > 3.5) areaTitle = null; }
}
let saveT = 0;
function update(dt) {
  T += dt; S.playTime += dt; SESSION.t += dt;
  updatePlayer(dt); updateMobs(dt); for (const m of mobs) if (m.seg && m.seg.slope && !m.boss) m.y = sy(m.seg, m.x); updateProjs(dt); updateItems(dt); updateFx(dt); f2Update(dt);
  const vw = Math.min(VW, M.w), vh = Math.min(VH, M.h);
  const tx = clamp(P.x - VW / 2 + P.face * 24, 0, Math.max(0, M.w - VW)) - (VW > M.w ? (VW - M.w) / 2 : 0);
  const ty = clamp(P.y - VH * 0.62, 0, Math.max(0, M.h - VH)) - (VH > M.h ? (VH - M.h) / 2 : 0);
  cam.x += (tx - cam.x) * Math.min(1, dt * 5); cam.y += (ty - cam.y) * Math.min(1, dt * 6);
  for (const k in press) press[k] = false;
  saveT += dt; if (saveT > 10) { saveT = 0; save(); }
}

// =====================================================================
//  the four effects that carry combos
//  Marked: takes 20% more damage for 20 s.
//  Stunned: can't act for 1.5 to 2 s. Bosses: 0.5 s, then they resist stuns for 6 s.
//  Burning: damage over 5 s, ticking twice a second.
//  Airborne: knocked up for 0.8 s and can't act. Bosses stagger instead (still counts as Airborne).
//  Skills apply and cash these in from phase 2; for now the engine and the rules are here.
// =====================================================================
const FX = { markT: 20, markPct: 0.2, stunBoss: 0.5, stunResist: 6, burnT: 5, burnTick: 0.5, airT: 0.8, airH: 22 };
const hasEffect = (m, k) => !m.dead && (k === 'mark' ? !!m.mark : k === 'stun' ? m.stun > 0 : k === 'burn' ? !!m.burn : k === 'air' ? m.air > 0 : false);
const effectsOn = m => ['mark', 'stun', 'burn', 'air'].filter(k => hasEffect(m, k));
const fxY = m => (m.d.ai === 'float' ? m.y - m.h / 2 : m.y - m.h) - 14;
// mult: for Burning, the total damage over the burn as a multiple of your hit; t: seconds (defaults above)
function applyEffect(m, kind, o = {}) {
  if (!m || m.dead || m.d.crystal) return false;
  if (kind === 'mark') { m.mark = { t: o.t || FX.markT, pct: o.pct || FX.markPct }; num(m.x, fxY(m), 'MARKED', 'mark'); return true; }
  if (kind === 'stun') {
    if (m.boss) {
      if (m.stunResist > 0) { num(m.x, fxY(m) - 20, 'RESISTED', 'miss'); return false; }
      m.stun = Math.max(m.stun || 0, FX.stunBoss); m.stunResist = FX.stunResist;
    } else m.stun = Math.max(m.stun || 0, o.t || 1.75);
    num(m.x, fxY(m) - (m.boss ? 20 : 0), 'STUNNED', 'mark'); return true;
  }
  if (kind === 'burn') {
    const total = ST.maxHit * (o.mult || 1) * 0.9, t = o.t || FX.burnT;
    m.burn = { t, left: total, per: total / (t / FX.burnTick), tick: FX.burnTick };
    num(m.x, fxY(m), 'BURNING', 'crit'); return true;
  }
  if (kind === 'air') {
    m.air = FX.airT; m.airMax = FX.airT;
    if (m.boss) { m.stagger = FX.airT; shake = Math.max(shake, 2); num(m.x, fxY(m) - 20, 'STAGGERED', 'mark'); }
    else num(m.x, fxY(m), 'AIRBORNE', 'mark');
    return true;
  }
  return false;
}
// height of a knock-up arc, for drawing
const airLift = m => m.air > 0 && !m.boss ? Math.sin(Math.PI * (1 - m.air / (m.airMax || FX.airT))) * FX.airH : 0;
function tickEffects(m, dt) {
  if (m.stunResist > 0) m.stunResist -= dt;
  if (m.air > 0) { m.air -= dt; if (m.air <= 0) { m.air = 0; m.stagger = 0; } }
  if (m.burn) {
    const b = m.burn; b.t -= dt; b.tick -= dt;
    if (b.tick <= 0) {
      b.tick += FX.burnTick;
      const d = Math.max(1, Math.round(Math.min(b.left, b.per) * (m.takeMult !== undefined ? m.takeMult : 1) * (m.mark ? 1 + m.mark.pct : 1)));
      if (!m.immune) {
        b.left -= d; m.hp -= d; m.flash = 0.05;
        num(m.x + rnd(-3, 3), fxY(m) + 6, d, 'crit');
        for (let i = 0; i < 3; i++) parts.push({ x: m.x + rnd(-m.w / 3, m.w / 3), y: fxY(m) + 14 + rnd(0, m.h / 2), vx: rnd(-10, 10), vy: rnd(-50, -20), t: 0, life: 0.5, col: pick(['#ef7d57', '#ffcd75', '#e43b44']), g: 0 });
        if (m.hp <= 0) { killMob(m); return; }
      }
    }
    if (b.t <= 0 || b.left <= 0) m.burn = null;
  }
}
// cashing in: what a finisher reads; true when the target carries the effect
function consumeEffect(m, kind) {
  if (!hasEffect(m, kind)) return false;
  if (kind === 'burn') { const left = m.burn.left; m.burn = null; if (left > 0) { m.hp -= Math.round(left); num(m.x, fxY(m), Math.round(left), 'crit'); if (m.hp <= 0) killMob(m); } }
  return true;
}

// =====================================================================
//  how your character looks: skin, hair, eyes, plus whatever you wear.
//  Tops, trousers, boots, gloves and hats each tint their part of the
//  sprite in the item's colour; hats swap the hair for your class's headgear.
// =====================================================================
const LOOK_OPTS = {
  skin: [['Fair', '#f2c39b', '#d08f6b'], ['Warm', '#e0a878', '#b87850'], ['Tan', '#b0784a', '#8a5530'], ['Deep', '#7a4a2a', '#5a321c'], ['Pale', '#ffe0c8', '#e0b090']],
  hair: ['Tousled', 'Long', 'Spiky', 'Shaved'],
  hairCol: [['Chestnut', '#8a4b2a'], ['Black', '#1a1c2c'], ['Gold', '#ffcd75'], ['Red', '#e43b44'], ['Ash', '#94b0c2'], ['White', '#f4f4f4'], ['Violet', '#5f3c8a'], ['Moss', '#38b764']],
  eyes: [['Brown', '#8f563b'], ['Blue', '#41a6f6'], ['Green', '#38b764'], ['Amber', '#ef7d57'], ['Grey', '#94b0c2'], ['Violet', '#b26ef0']]
};
function shade(hex, f) { const n = parseInt(hex.slice(1), 16); const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * f)))); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); }
function lookSpec(s) {
  s = s || S;
  const L = s.look || {}, base = LOOKS[s.cls] || LOOKS.castaway, worn = s.worn || {};
  const col = sl => worn[sl] && !(sl === 'hat' && L.hideHat) ? (EQUIP[worn[sl].id].col || null) : null;
  const sk = LOOK_OPTS.skin[L.skin || 0], hc = LOOK_OPTS.hairCol[L.hairCol || 0][1], ey = LOOK_OPTS.eyes[L.eyes || 0][1];
  const p = Object.assign({}, base.pal, { s: sk[1], S: sk[2], h: hc, q: ey });
  const top = col('top'), bot = col('bottom'), shoe = col('shoes'), glove = col('gloves'), hat = col('hat');
  if (top) { p.b = top; p.B = shade(top, 0.6); }
  if (bot) p.p = shade(bot, 0.75);
  if (shoe) { p.n = shade(shoe, 0.7); }
  p.x = glove || sk[1];
  let gear = null;
  if (hat) {
    gear = base.helmet ? 'helmet' : base.hat ? 'hat' : base.hood ? 'hood' : base.mask ? 'mask' : 'cap';
    if (gear === 'helmet') { p.a = hat; p.h = shade(hat, 0.8); }
    else if (gear === 'hat') { p.m = hat; p.M = shade(hat, 0.6); }
    else if (gear === 'hood' || gear === 'mask') p.h = hat;
    else { p.m = hat; }
  }
  return { pal: p, robe: base.robe, gear, hair: L.hair || 0, key: [s.cls, L.skin, L.hair, L.hairCol, L.eyes, top, bot, shoe, glove, hat, gear].join('|') };
}
function lookRows(spec, legKey) {
  let head = faceRows();
  if (!spec.gear) {
    if (spec.hair === 1) for (let i = 6; i <= 12; i++) { head[i] = setCh(setCh(head[i], 3, 'h'), 2, 'k'); }
    if (spec.hair === 2) { head[0] = '...k.kk.kk......'; head[1] = '..khkhhkhhkk....'; }
    if (spec.hair === 3) for (let i = 1; i <= 4; i++) head[i] = head[i].replace(/h/g, 'S');
  } else if (spec.gear === 'helmet') head[5] = setCh(head[5], 3, 'a');
  else if (spec.gear === 'hat') head = ['......kk........', '.....kmmk.......', '....kmmmmk......', '..kkmmmmmmkk....'].concat(head.slice(3));
  else if (spec.gear === 'mask') head = head.map((r, i) => (i === 7 || i === 8) ? r.replace(/[sSr]/g, 'h') : r);
  else if (spec.gear === 'cap') { head[0] = '....kkkkkk......'; head[1] = '...kmmmmmmkk....'; head[2] = '..kmmmmmmmmmkk..'; }
  // gloves: the hand pixels
  head[12] = head[12].replace(/s(?=k)/, 'x'); head[13] = head[13].replace(/s(?=k)/, 'x');
  return head.concat((spec.robe ? ROBE : LEGS)[legKey]);
}
const LOOK_TX = {};
function playerTex(s) {
  const spec = lookSpec(s);
  if (!LOOK_TX[spec.key]) {
    const p = personPal(spec.pal), out = {};
    for (const k of ['idle', 'walk', 'jump']) { const c = sprite(lookRows(spec, k), p); out[k] = [TEX(c), TEX(flip(c))]; }
    LOOK_TX[spec.key] = out;
  }
  return LOOK_TX[spec.key];
}
function lookPreviewURL(s) {
  const spec = lookSpec(s), c = sprite(lookRows(spec, 'idle'), personPal(spec.pal));
  const b = mkCanvas(c.width * 5, c.height * 5), x = b.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(c, 0, 0, b.width, b.height);
  return b.toDataURL();
}

// =====================================================================
//  rendering: 2D-HD scene with PixiJS (layers, light map, glow, fog)
// =====================================================================
// ---------------------------------------------------------------- painted layers
function blurred(src, px, edge) {
  const c = mkCanvas(src.width, src.height), x = c.getContext('2d');
  x.imageSmoothingEnabled = true;
  x.filter = 'blur(' + px + 'px)'; x.drawImage(src, 0, 0); x.filter = 'none';
  if (edge) { x.clearRect(0, 0, c.width, 3); x.clearRect(0, c.height - 3, c.width, 3); }
  return c;
}
function radialCanvas(size, stops) {
  const c = mkCanvas(size, size), x = c.getContext('2d');
  const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, a] of stops) g.addColorStop(o, 'rgba(255,255,255,' + a + ')');
  x.fillStyle = g; x.fillRect(0, 0, size, size); return c;
}
function paintSky(th) {
  const c = mkCanvas(256, 256), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 256);
  th.sky.forEach(([o, col]) => g.addColorStop(o, col));
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  if (th.stars) for (let i = 0; i < 70; i++) { x.fillStyle = 'rgba(255,240,230,' + rnd(0.2, 0.8) * (1 - i / 90) + ')'; x.fillRect(Math.floor(rnd(0, 256)), Math.floor(rnd(0, 90) * (0.4 + i / 120)), 1, 1); }
  return c;
}
function paintIslands(w, h, opt, list) {
  const c = mkCanvas(w, h), x = c.getContext('2d');
  const isl = (cx, cy, iw) => {
    for (const ox of [0, -w, w]) {
      const X = cx + ox, depth = iw * 0.55;
      x.fillStyle = opt.body;
      x.beginPath(); x.moveTo(X - iw / 2, cy);
      for (let i = 1; i <= 9; i++) { const t = i / 9; x.lineTo(X - iw / 2 + iw * t, cy + Math.sin(t * Math.PI) * depth * (0.75 + Math.random() * 0.4) + (i === 5 ? depth * 0.25 : 0)); }
      x.lineTo(X + iw / 2, cy); x.closePath(); x.fill();
      x.fillStyle = opt.cap;
      for (let t = 0; t <= iw; t += iw / 9) { x.beginPath(); x.ellipse(X - iw / 2 + t, cy, iw * 0.07, iw * 0.04, 0, 0, Math.PI * 2); x.fill(); }
      x.fillRect(X - iw / 2, cy - 1, iw, iw * 0.04);
      x.strokeStyle = opt.rim; x.lineWidth = Math.max(1, iw * 0.012);
      x.beginPath(); x.moveTo(X + iw * 0.05, cy - iw * 0.035); x.lineTo(X + iw / 2, cy - iw * 0.02); x.stroke();
      const nt = opt.trees ? iw / 18 : iw / 40;
      for (let t = 0; t < nt; t++) {
        const tx = X - iw / 2 + iw * (0.1 + 0.8 * Math.random()), th = iw * rnd(0.08, opt.trees ? 0.26 : 0.16);
        x.fillStyle = opt.cap; x.fillRect(tx - 1, cy - th, Math.max(2, iw * 0.012), th);
        x.beginPath(); x.ellipse(tx, cy - th, th * 0.45, th * 0.35, 0, 0, Math.PI * 2); x.fill();
      }
    }
  };
  for (const [fx, fy, fw] of list) isl(fx * w, fy * h, fw * h);
  if (opt.haze) { const g = x.createLinearGradient(0, h * 0.4, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, opt.haze); x.globalCompositeOperation = 'source-atop'; x.fillStyle = g; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over'; }
  return c;
}
function paintCave(w, h, opt, dense) {
  const c = mkCanvas(w, h), x = c.getContext('2d');
  for (const ox of [0, -w, w]) {
    x.fillStyle = opt.body;
    for (let i = 0; i < 14 * dense; i++) {   // stalactites and columns
      const cx = Math.random() * w + ox, cw = h * rnd(0.04, 0.12), ch = h * rnd(0.15, 0.5);
      x.beginPath(); x.moveTo(cx - cw, 0); x.lineTo(cx + cw, 0); x.lineTo(cx + rnd(-cw * 0.3, cw * 0.3), ch); x.closePath(); x.fill();
      if (Math.random() < 0.5) { const bh = h * rnd(0.15, 0.45); x.beginPath(); x.moveTo(cx - cw * 1.4, h); x.lineTo(cx + cw * 1.4, h); x.lineTo(cx + rnd(-cw * 0.3, cw * 0.3), h - bh); x.closePath(); x.fill(); }
    }
    x.strokeStyle = opt.rim; x.lineWidth = Math.max(1, h * 0.004);
    for (let i = 0; i < 20 * dense; i++) { const vx = Math.random() * w + ox; x.beginPath(); x.moveTo(vx, 0); x.quadraticCurveTo(vx + rnd(-20, 20), h * 0.2, vx + rnd(-10, 10), h * rnd(0.2, 0.45)); x.stroke(); }
  }
  return c;
}
function paintClouds(w, h, th) {
  const c = mkCanvas(w, h), x = c.getContext('2d');
  for (let i = 0; i < 16; i++) {
    const cy = h * rnd(0.12, 0.56), cw = w * rnd(0.12, 0.3), ch = cw * rnd(0.06, 0.12), cx = rnd(0, w), warm = cy / h;
    for (const ox of [0, -w, w]) {
      const g = x.createLinearGradient(0, cy - ch, 0, cy + ch);
      g.addColorStop(0, 'rgba(' + th.cloud[0] + ',' + (0.55 - warm * 0.3) + ')');
      g.addColorStop(1, 'rgba(' + th.cloud[1] + ',' + (0.25 + warm * 0.6) + ')');
      x.fillStyle = g; x.beginPath(); x.ellipse(cx + ox, cy, cw / 2, ch, 0, 0, Math.PI * 2); x.fill();
    }
  }
  return c;
}
function paintTower(h) {
  const w = Math.round(h * 0.5), c = mkCanvas(w, h), x = c.getContext('2d'), cx = w / 2;
  const half = y => w * (0.1 + 0.2 * (y / h));
  const g = x.createLinearGradient(cx - w * 0.3, 0, cx + w * 0.3, 0);
  g.addColorStop(0, '#231a3f'); g.addColorStop(0.7, '#3a2b5e'); g.addColorStop(0.97, '#a7607e'); g.addColorStop(1, '#f0a07a');
  x.fillStyle = g;
  x.beginPath(); x.moveTo(cx - half(0), 0); x.lineTo(cx + half(0), 0); x.lineTo(cx + half(h), h); x.lineTo(cx - half(h), h); x.closePath(); x.fill();
  for (let y = h * 0.06; y < h; y += h * 0.085) {
    const hw = half(y) * 1.18;
    x.fillStyle = '#2b2149'; x.fillRect(cx - hw, y, hw * 2, h * 0.012);
    x.fillStyle = 'rgba(240,160,122,0.7)'; x.fillRect(cx + hw * 0.7, y, hw * 0.3, Math.max(1, h * 0.004));
    for (let k = 0; k < 6; k++) if (Math.random() < 0.55) { x.fillStyle = Math.random() < 0.7 ? '#ffcf8a' : '#ffe9b8'; x.fillRect(cx - half(y) * 0.8 + Math.random() * half(y) * 1.6, y + h * 0.03, Math.max(1, h * 0.006), Math.max(2, h * 0.012)); }
  }
  const hz = x.createLinearGradient(0, 0, 0, h);
  hz.addColorStop(0, 'rgba(70,50,110,0.85)'); hz.addColorStop(0.25, 'rgba(70,50,110,0)'); hz.addColorStop(0.6, 'rgba(200,110,130,0)'); hz.addColorStop(1, 'rgba(240,150,120,0.8)');
  x.globalCompositeOperation = 'source-atop'; x.fillStyle = hz; x.fillRect(0, 0, w, h);
  return c;
}
function paintForeground(w, h, col) {
  const c = mkCanvas(w, h), x = c.getContext('2d'), base = h * 0.97;
  for (const ox of [0, -w, w]) {
    for (let i = 0; i < 9; i++) { const bx = (i / 9) * w + rnd(-20, 20) + ox, br = h * rnd(0.05, 0.1); x.fillStyle = col; x.beginPath(); x.ellipse(bx, base, br * 1.6, br, 0, 0, Math.PI * 2); x.fill(); }
    x.strokeStyle = col;
    for (let i = 0; i < w / 5; i++) {
      const gx = Math.random() * w + ox, gh = h * (Math.random() < 0.08 ? rnd(0.18, 0.32) : rnd(0.05, 0.12)), lean = rnd(-0.3, 0.3) * gh;
      x.lineWidth = Math.max(1.5, h * 0.006); x.beginPath(); x.moveTo(gx, h); x.quadraticCurveTo(gx + lean * 0.3, h - gh * 0.6, gx + lean, h - gh); x.stroke();
    }
    for (let i = 0; i < 3; i++) { const lx = (i / 3 + 0.12) * w + ox, ly = h * rnd(0.72, 0.85), lw = h * rnd(0.12, 0.2); x.fillStyle = col; x.save(); x.translate(lx, ly); x.rotate(rnd(-0.9, -0.3)); x.beginPath(); x.ellipse(0, 0, lw, lw * 0.32, 0, 0, Math.PI * 2); x.fill(); x.restore(); }
  }
  x.fillStyle = col; x.fillRect(0, base, w, h - base);
  return c;
}

// the ground, platforms, ropes and decoration of one map, at pixel scale
function paintLevel(M) {
  const th = THEMES[M.theme], so = th.soil;
  const c = mkCanvas(M.w, M.h), lx = c.getContext('2d');
  const id = lx.createImageData(M.w, M.h), D = id.data;
  seed = seedFrom(M.id + 'paint');
  const px = (x, y, h) => { if (x < 0 || y < 0 || x >= M.w || y >= M.h) return; const cc = hex(h), o = (y * M.w + x) * 4; D[o] = cc[0]; D[o + 1] = cc[1]; D[o + 2] = cc[2]; D[o + 3] = 255; };
  const soil = rel => {
    if (rel === 0) return srand() < 0.7 ? so.top : so.grass;
    if (rel < 3) return so.grass;
    if (rel === 3) return srand() < 0.55 ? so.grass : so.edge;
    if (rel === 4 && srand() < 0.35) return so.edge;
    const r = srand();
    if (r < 0.08) return so.speck; if (r < 0.095) return so.stone;
    return rel > 30 ? so.deep : so.dirt;
  };
  const plank = (s, rows) => { for (let x = s.x1; x <= s.x2; x++) for (let r = 0; r < rows; r++) { let cc = r === 0 ? '#c28569' : r === rows - 1 ? '#5d3a26' : ((x - s.x1) % 10 === 0 ? '#5d3a26' : '#8f563b'); if (x === s.x1 || x === s.x2) cc = '#5d3a26'; px(x, s.y + r, cc); } };
  for (const s of M.segs) {
    if (s.temp) continue;
    if (s.bridge) {
      plank(s, 4);
      for (let x = 0; x < M.w; x += 3) { const sag = Math.sin(x / M.w * Math.PI) * 3; px(x, Math.round(s.y - 16 + sag), '#c28569'); }
      for (let x = 0; x < M.w; x += 40) for (let y = s.y - 16; y < s.y; y++) px(x, y, '#8f563b');
      continue;
    }
    if (s.slope) {
      for (let x = s.x1; x <= s.x2; x++) {
        const y0 = Math.round(sy(s, x)), rows = s.wood ? 5 : 10;
        for (let r = 0; r < rows; r++) {
          let cc = s.wood ? (r === 0 ? '#c28569' : r === rows - 1 ? '#5d3a26' : ((x - s.x1) % 10 === 0 ? '#5d3a26' : '#8f563b')) : soil(r);
          if (!s.wood && r === rows - 1) cc = so.speck;
          px(x, y0 + r, cc);
        }
      }
      continue;
    }
    if (s.floor) {
      if (th.wood) { for (let x = 0; x < M.w; x++) for (let y = s.y; y < M.h; y++) { const rel = y - s.y; px(x, y, rel === 0 ? '#a0a7b8' : rel < 3 ? '#6b7182' : ((x + (Math.floor(rel / 8) % 2) * 8) % 16 === 0 || rel % 8 === 0) ? '#2a2f42' : srand() < 0.05 ? '#566c86' : '#4a4f5e'); } for (let x = 30; x < M.w; x += 120) for (let y = s.y + 6; y < M.h; y++) px(x, y, '#3a2a20'); }
      else for (let x = 0; x < M.w; x++) for (let y = s.y; y < M.h; y++) px(x, y, soil(y - s.y));
    } else if (s.wood) plank(s, 5);
    else {
      for (let x = s.x1; x <= s.x2; x++) {
        for (let r = 0; r < 14; r++) {
          const inset = r > 8 ? (r - 8) * 2 : 0;
          if (x < s.x1 + inset || x > s.x2 - inset) continue;
          let cc = soil(r);
          if (r >= 4 && (r === 13 || x <= s.x1 + inset || x >= s.x2 - inset)) cc = so.speck;
          px(x, s.y + r, cc);
        }
        if (x > s.x1 + 12 && x < s.x2 - 12 && srand() < 0.06) { const len = 2 + Math.floor(srand() * 5), vine = srand() < 0.3; for (let k = 0; k < len; k++) px(x, s.y + 14 + k, vine ? so.edge : so.speck); }
      }
    }
  }
  lx.putImageData(id, 0, 0);
  const F = M.segs[0];
  const r = (a, b, w, h, col) => { lx.fillStyle = col; lx.fillRect(Math.round(a), Math.round(b), w, h); };
  // decoration behind the action
  const deco = th.decor;
  if (!M.bridge) {
    if (deco === 'palm') for (let x = 150 + srand() * 200; x < M.w - 60; x += 300 + srand() * 300) palmTree(lx, x, F.y, 50 + srand() * 14);
    if (deco === 'trees' || deco === 'meadow') for (let x = 100 + srand() * 200; x < M.w - 60; x += (deco === 'trees' ? 180 : 380) + srand() * 200) roundTree(lx, x, F.y, deco === 'trees' ? 60 + srand() * 40 : 44 + srand() * 20, deco === 'trees' ? ['#257179', '#38b764', '#1d4f4a'] : ['#38b764', '#a7f070', '#257179']);
    if (deco === 'rocks') for (let x = 80 + srand() * 100; x < M.w - 40; x += 160 + srand() * 200) lx.drawImage(SPR.rock, Math.round(x), F.y - 5);
    if (deco === 'crystals') for (let x = 80 + srand() * 100; x < M.w - 40; x += 120 + srand() * 160) { lx.drawImage(SPR.crystal, Math.round(x), F.y - 6); }
    if (deco === 'docks') for (let x = 80 + srand() * 100; x < M.w - 40; x += 140 + srand() * 180) lx.drawImage(srand() < 0.5 ? SPR.crate : SPR.barrel, Math.round(x), F.y - (srand() < 0.5 ? 9 : 8));
    if (deco === 'thorns') for (let x = 60 + srand() * 80; x < M.w - 40; x += 70 + srand() * 90) { const h = 6 + srand() * 10; for (let k = 0; k < h; k++) r(x + Math.sin(k) * 2, F.y - k, 1, 1, '#3a2a1e'); r(x - 2, F.y - h, 1, 1, '#b13e53'); }
    if (deco === 'roots') for (let x = 40 + srand() * 60; x < M.w - 20; x += 50 + srand() * 70) { let yy = 0, xx = x; for (let k = 0; k < 40 + srand() * 60; k++) { xx += Math.sin(k * 0.3 + x) * 0.8; r(xx, yy, 3, 1, k % 9 === 0 ? '#3b2a20' : '#5d3a26'); yy++; } }
    if (deco === 'glowshrooms') for (let x = 40 + srand() * 60; x < M.w - 20; x += 60 + srand() * 80) { const h = 18 + srand() * 40; r(x, F.y - h, 2, h, '#1d4f4a'); r(x - 5, F.y - h - 3, 12, 4, '#257179'); }
  }
  // grass tufts and flowers
  for (const s of M.segs) {
    if (s.wood || s.bridge || s.slope || th.wood && s.floor) continue;
    for (let x = s.x1 + 3; x < s.x2 - 3; x++) {
      const q = srand();
      if (q < 0.12) { const h = 1 + Math.floor(srand() * 3); lx.fillStyle = srand() < 0.5 ? so.grass : so.top; lx.fillRect(x, s.y - h, 1, h); }
      else if (q < 0.135 && !th.cave) { lx.fillStyle = so.edge; lx.fillRect(x, s.y - 2, 1, 2); lx.fillStyle = ['#ffcd75', '#f4f4f4', '#ef7d57', '#ff77a8'][Math.floor(srand() * 4)]; lx.fillRect(x - 1, s.y - 3, 1, 1); lx.fillRect(x + 1, s.y - 3, 1, 1); lx.fillRect(x, s.y - 4, 1, 1); }
    }
  }
  // ropes
  for (const rp of M.ropes) {
    r(rp.x - 2, rp.top - 5, 4, 2, '#5d3a26');
    for (let y = rp.top - 3; y < rp.bottom - 2; y++) { lx.fillStyle = (y % 6 === 0) ? '#8f563b' : '#c28569'; lx.fillRect(rp.x - 1, y, 2, 1); }
  }
  // signposts at doors
  for (const p of portalsOf(M.id)) if (p.door) { r(p.x - 1, F.y - 16, 2, 16, '#5d3a26'); }
  return c;
}
function palmTree(lx, bx, fy, h) {
  for (let i = 0; i < h; i++) { const ox = Math.round(Math.sin(i / h * 1.6) * 7); lx.fillStyle = i % 5 === 0 ? '#5d3a26' : '#8f563b'; lx.fillRect(bx + ox - 1, fy - i, 3, 1); }
  const tx = bx + Math.round(Math.sin(1.6) * 7), ty = fy - h;
  for (const [dx, dy] of [[1, 0.1], [-1, 0.1], [0.75, -0.35], [-0.75, -0.35], [0.4, 0.5], [-0.4, 0.5]])
    for (let t = 0; t < 18; t++) { lx.fillStyle = t % 3 === 0 ? '#257179' : '#38b764'; lx.fillRect(Math.round(tx + dx * t), Math.round(ty + dy * t + t * t * 0.03), 2, 2); }
}
function roundTree(lx, bx, fy, h, cols) {
  bx = Math.round(bx); const top = Math.round(fy - h * 0.62), r0 = Math.round(h * 0.2);
  // trunk with a dark edge
  lx.fillStyle = '#3b2a20'; lx.fillRect(bx - 3, top, 7, fy - top);
  lx.fillStyle = '#6b4a32'; lx.fillRect(bx - 2, top, 5, fy - top);
  lx.fillStyle = '#8f563b'; lx.fillRect(bx - 1, top, 1, fy - top);
  const clumps = [[0, -r0 * 0.9, r0 + 2], [-r0 * 0.9, 0, r0], [r0 * 0.9, 0, r0], [-r0 * 0.4, -r0 * 1.6, r0 - 1], [r0 * 0.5, -r0 * 1.5, r0 - 2]];
  for (const [dx, dy, r] of clumps) blob(lx, bx + dx, top + dy, r + 1, '#1a1c2c');
  for (const [dx, dy, r] of clumps) blob(lx, bx + dx, top + dy, r, cols[2]);
  for (const [dx, dy, r] of clumps) blob(lx, bx + dx - 1, top + dy - 1, Math.max(1, r - 2), cols[0]);
  for (const [dx, dy, r] of clumps) blob(lx, bx + dx - Math.round(r * 0.35), top + dy - Math.round(r * 0.35), Math.max(1, Math.round(r * 0.35)), cols[1]);
}

// ---------------------------------------------------------------- Pixi set-up
let app = null, PS = 3, W = 0, H = 0;
const TX = {}, L = {}, BG_CACHE = {};
let owned = [];
const pools = { light: [], glow: [], mob: [], item: [], fog: [], npc: [], prop: [] };
const TEX = (c, smooth) => { const t = PIXI.Texture.from(c); t.source.scaleMode = smooth ? 'linear' : 'nearest'; return t; };
const LIGHT_FRAG = `in vec2 vTextureCoord;
out vec4 finalColor;
uniform sampler2D uTexture;
uniform sampler2D uLight;
uniform highp vec4 uInputSize;
uniform highp vec4 uOutputFrame;
uniform highp vec2 uScreen;
uniform float uGain;
void main() {
  vec4 c = texture(uTexture, vTextureCoord);
  highp vec2 sp = vTextureCoord * uInputSize.xy + uOutputFrame.xy;
  vec3 l = texture(uLight, sp / uScreen).rgb * uGain;
  finalColor = vec4(min(c.rgb * l, vec3(c.a)), c.a);
}`;
function texturesInit() {
  for (const c in LOOKS) { const s = SPR['pc_' + c]; TX['pc_' + c] = { idle: s.idle.map(x => TEX(x)), walk: s.walk.map(x => TEX(x)), jump: s.jump.map(x => TEX(x)) }; }
  for (const k in NPC_LOOKS) TX['npc_' + k] = SPR['npc_' + k].map(x => TEX(x));
  for (const k in monTex) TX['m_' + k] = { frames: monTex[k].frames.map(x => TEX(x)), white: TEX(monTex[k].white) };
  for (const k of ['lanternOff', 'lanternOn', 'chest', 'coin', 'lamp', 'shroom', 'shroomPink', 'sign', 'crystal', 'arch']) TX[k] = TEX(SPR[k]);
  TX.moss = TEX(drawMossback(false, false)); TX.mossMouth = TEX(drawMossback(false, true)); TX.mossShell = TEX(drawMossback(true));
  TX.mossW = TEX(silhouette(drawMossback(false, false))); TX.mossShellW = TEX(silhouette(drawMossback(true)));
  TX.warden = [0, 1, 2, 3].map(p => TEX(drawGatewarden(p))); TX.wardenW = TEX(silhouette(drawGatewarden(0)));
  f2bTextures();
  TX.light = TEX(radialCanvas(128, [[0, 1], [0.2, 0.78], [0.5, 0.32], [0.75, 0.09], [1, 0]]), true);
  TX.glow = TEX(radialCanvas(128, [[0, 1], [0.1, 0.75], [0.3, 0.22], [0.6, 0.04], [1, 0]]), true);
  TX.fog = TEX(radialCanvas(128, [[0, 0.9], [0.4, 0.5], [0.75, 0.14], [1, 0]]), true);
  const ray = mkCanvas(64, 512), rx = ray.getContext('2d');
  const gH = rx.createLinearGradient(0, 0, 64, 0); gH.addColorStop(0, 'rgba(255,255,255,0)'); gH.addColorStop(0.5, 'rgba(255,255,255,1)'); gH.addColorStop(1, 'rgba(255,255,255,0)');
  rx.fillStyle = gH; rx.fillRect(0, 0, 64, 512); rx.globalCompositeOperation = 'destination-in';
  const gV = rx.createLinearGradient(0, 0, 0, 512); gV.addColorStop(0, 'rgba(0,0,0,1)'); gV.addColorStop(1, 'rgba(0,0,0,0)'); rx.fillStyle = gV; rx.fillRect(0, 0, 64, 512);
  TX.ray = TEX(ray, true);
  const vig = mkCanvas(256, 256), vx = vig.getContext('2d'), gv = vx.createRadialGradient(128, 128, 60, 128, 128, 182);
  gv.addColorStop(0, 'rgba(12,6,28,0)'); gv.addColorStop(1, 'rgba(12,6,28,0.62)'); vx.fillStyle = gv; vx.fillRect(0, 0, 256, 256);
  TX.vignette = TEX(vig, true);
  const vg = mkCanvas(4, 64), vgx = vg.getContext('2d'), gg = vgx.createLinearGradient(0, 0, 0, 64);
  gg.addColorStop(0, 'rgba(255,255,255,1)'); gg.addColorStop(1, 'rgba(255,255,255,0)'); vgx.fillStyle = gg; vgx.fillRect(0, 0, 4, 64);
  TX.vgrad = TEX(vg, true);
}
function sizeHud() {
  const asp = innerWidth / Math.max(1, innerHeight);
  VH = Math.round(243 / ZOOM); VW = Math.max(250, Math.round(VH * asp));
  HH = 260; HW = Math.max(280, Math.round(HH * asp));
  cv.width = HW; cv.height = HH; ctx.imageSmoothingEnabled = false;
}
const ctx = cv.getContext('2d');
sizeHud();

// background layers depend on the theme and the screen height, so they're cached by both
function bgFor(themeKey) {
  const key = themeKey + '|' + H + '|' + W;
  if (BG_CACHE[key]) return BG_CACHE[key];
  const th = THEMES[themeKey], tw = Math.round(W * 1.6), out = {};
  out.sky = TEX(paintSky(th), true);
  if (th.cave) {
    out.far = TEX(blurred(paintCave(tw, H, th.far, 1), H * 0.008, true), true);
    out.mid = TEX(blurred(paintCave(tw, H, th.mid, 0.6), H * 0.004, true), true);
  } else {
    out.clouds = TEX(blurred(paintClouds(tw, H, th), H * 0.012, true), true);
    out.far = TEX(blurred(paintIslands(tw, H, th.far, [[0.08, 0.55, 0.22], [0.3, 0.42, 0.12], [0.52, 0.6, 0.3], [0.75, 0.47, 0.16], [0.92, 0.62, 0.2]]), H * 0.008, true), true);
    out.mid = TEX(blurred(paintIslands(tw, H, th.mid, [[0.18, 0.66, 0.38], [0.62, 0.74, 0.5], [0.9, 0.56, 0.22]]), H * 0.004, true), true);
    if (th.tower) out.tower = TEX(blurred(paintTower(Math.round(H * 1.25)), H * 0.004), true);
  }
  const fgc = blurred(paintForeground(tw, Math.round(H * 0.45), th.fg), H * 0.01, true);
  out.fg = TEX(fgc, true); out.fgH = fgc.height;
  const keys = Object.keys(BG_CACHE);
  if (keys.length > 4) { const old = BG_CACHE[keys[0]]; for (const k in old) if (old[k] && old[k].destroy) old[k].destroy(true); delete BG_CACHE[keys[0]]; }
  return (BG_CACHE[key] = out);
}
function buildScene() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = Math.max(320, Math.round(innerWidth * dpr)); H = Math.max(180, Math.round(innerHeight * dpr));
  sizeHud();
  PS = H / VH;
  app.renderer.resize(W, H);
  for (const t of owned) t.destroy(true);
  owned = [];
  if (L.worldRT) { L.worldRT.destroy(true); L.lightRT.destroy(true); }
  L.worldRT = PIXI.RenderTexture.create({ width: W, height: H });
  L.lightRT = PIXI.RenderTexture.create({ width: Math.ceil(W / 2), height: Math.ceil(H / 2) });
  if (M) sceneSetMap();
}
function sceneSetMap() {
  const th = THEMES[M.theme], bg = bgFor(M.theme), st = app.stage;
  st.removeChildren();
  for (const k in pools) pools[k] = [];
  if (L.levelTex) L.levelTex.destroy(true);
  L.levelTex = TEX(paintLevel(M));
  L.sky = new PIXI.Sprite(bg.sky); L.sky.width = W; L.sky.height = H; st.addChild(L.sky);
  L.sun = L.sunHalo = L.tower = L.clouds = null;
  if (th.sun) {
    L.sunHalo = new PIXI.Sprite(TX.glow); L.sunHalo.anchor.set(0.5); L.sunHalo.blendMode = 'add'; L.sunHalo.tint = th.sun.halo; L.sunHalo.alpha = th.sun.moon ? 0.4 : 0.75; L.sunHalo.width = L.sunHalo.height = H * (th.sun.moon ? 0.8 : 1.5); st.addChild(L.sunHalo);
    L.sun = new PIXI.Sprite(TX.glow); L.sun.anchor.set(0.5); L.sun.blendMode = 'add'; L.sun.tint = th.sun.core; L.sun.width = L.sun.height = H * (th.sun.moon ? 0.16 : 0.32); st.addChild(L.sun);
  }
  if (bg.tower) { L.tower = new PIXI.Sprite(bg.tower); L.tower.anchor.set(0.5, 1); st.addChild(L.tower); }
  const tile = t => { const s = new PIXI.TilingSprite({ texture: t, width: W, height: H }); st.addChild(s); return s; };
  if (bg.clouds) L.clouds = tile(bg.clouds);
  L.far = tile(bg.far); L.mid = tile(bg.mid);
  // world
  L.world = new PIXI.Container(); L.world.scale.set(PS);
  L.level = new PIXI.Sprite(L.levelTex); L.world.addChild(L.level);
  L.props = new PIXI.Container(); L.world.addChild(L.props);
  for (const lp of M.lamps) { const s = new PIXI.Sprite(TX.lamp); s.anchor.set(0.5, 1); s.position.set(lp.x, lp.y); L.props.addChild(s); lp.spr = s; }
  for (const m of M.shrooms) { const s = new PIXI.Sprite(m.pink ? TX.shroomPink : TX.shroom); s.anchor.set(0.5, 1); s.position.set(m.x, m.y); L.props.addChild(s); }
  L.dynProps = new PIXI.Container(); L.world.addChild(L.dynProps);
  L.npcs = new PIXI.Container(); L.world.addChild(L.npcs);
  L.items = new PIXI.Container(); L.world.addChild(L.items);
  L.mobs = new PIXI.Container(); L.world.addChild(L.mobs);
  L.fxBack = new PIXI.Graphics(); L.world.addChild(L.fxBack);
  L.comps = new PIXI.Container(); L.world.addChild(L.comps); pools.comp = [];
  L.player = new PIXI.Sprite(TX.pc_castaway.idle[0]); L.player.anchor.set(0.5, 1); L.world.addChild(L.player);
  L.relic = new PIXI.Sprite(TX.coin); L.relic.anchor.set(0.5, 1); L.relic.visible = false; L.world.addChild(L.relic);
  L.fx = new PIXI.Graphics(); L.world.addChild(L.fx);
  L.boss = new PIXI.Sprite(TX.moss); L.boss.anchor.set(0.5, 1); L.boss.visible = false; L.mobs.addChild(L.boss);
  L.bossSword = new PIXI.Graphics(); L.mobs.addChild(L.bossSword);
  // lighting
  L.lightRoot = new PIXI.Container();
  L.ambient = new PIXI.Graphics(); L.lightRoot.addChild(L.ambient);
  L.ambGrad = new PIXI.Sprite(TX.vgrad); L.lightRoot.addChild(L.ambGrad);
  L.lightW = new PIXI.Container(); L.lightW.scale.set(PS / 2); L.lightRoot.addChild(L.lightW);
  L.worldSprite = new PIXI.Sprite(L.worldRT); st.addChild(L.worldSprite);
  L.worldSprite.filters = [new PIXI.Filter({
    glProgram: PIXI.GlProgram.from({ vertex: PIXI.defaultFilterVert, fragment: LIGHT_FRAG, name: 'vael-light' }),
    resources: { uLight: L.lightRT.source, lightUniforms: new PIXI.UniformGroup({ uScreen: { value: new Float32Array([W, H]), type: 'vec2<f32>' }, uGain: { value: 1.45, type: 'f32' } }) }
  })];
  L.glowW = new PIXI.Container(); L.glowW.scale.set(PS); L.glowW.blendMode = 'add'; st.addChild(L.glowW);
  L.glowFx = new PIXI.Graphics(); L.glowW.addChild(L.glowFx);
  L.fogW = new PIXI.Container(); L.fogW.scale.set(PS); st.addChild(L.fogW);
  L.hushVeil = new PIXI.Graphics(); st.addChild(L.hushVeil);
  L.hushGrad = new PIXI.Sprite(TX.vgrad); L.hushGrad.tint = 0x9c98b2; st.addChild(L.hushGrad);
  L.fg = new PIXI.TilingSprite({ texture: bg.fg, width: W, height: bg.fgH }); st.addChild(L.fg);
  L.rays = [];
  if (th.rays) for (let i = 0; i < 4; i++) { const r = new PIXI.Sprite(TX.ray); r.anchor.set(0.5, 0); r.blendMode = 'add'; r.tint = th.rays; r.rotation = 0.5; r.width = W * rnd(0.06, 0.14); r.height = H * 1.6; r.ph = rnd(0, 6); r.fx = 0.55 + i * 0.16 + rnd(-0.04, 0.04); st.addChild(r); L.rays.push(r); }
  L.vig = new PIXI.Sprite(TX.vignette); L.vig.width = W; L.vig.height = H; st.addChild(L.vig);
  L.fadeG = new PIXI.Graphics(); st.addChild(L.fadeG);
}
function poolSprite(pool, parent, i, tex) {
  let s = pool[i];
  if (!s) { s = new PIXI.Sprite(tex); parent.addChild(s); pool.push(s); }
  s.visible = true; return s;
}
function hidePool(pool, from) { for (let i = from; i < pool.length; i++) pool[i].visible = false; }
const lights = [], glows = [];
const inView = (x, y, m) => x > cam.x - m && x < cam.x + VW + m && y > cam.y - m && y < cam.y + VH + m;
function light(x, y, r, c, a) { if (inView(x, y, r)) lights.push(x, y, r, c, a); }
function glow(x, y, r, c, a) { if (inView(x, y, r)) glows.push(x, y, r, c, a); }
function flushLights(list, pool, parent, tex, blend) {
  let n = 0;
  for (let i = 0; i < list.length; i += 5) {
    const s = poolSprite(pool, parent, n++, tex);
    s.texture = tex; s.anchor.set(0.5); s.blendMode = blend; s.rotation = 0;
    s.position.set(list[i], list[i + 1]); s.scale.set(list[i + 2] * 2 / 128); s.tint = list[i + 3]; s.alpha = list[i + 4];
  }
  hidePool(pool, n);
}
const colNum = c => typeof c === 'number' ? c : hexNum(c);

function renderScene() {
  if (!L.world) return;
  const th = THEMES[M.theme];
  const sx = shake > 0 ? rnd(-shake, shake) * PS : 0, sy = shake > 0 ? rnd(-shake, shake) * PS : 0;
  const ox = -Math.round(cam.x * PS) + Math.round(sx), oy = -Math.round(cam.y * PS) + Math.round(sy);
  const camLow = Math.max(0, M.h - VH) - cam.y;
  if (L.sun) { L.sun.position.set(W * th.sun.x - cam.x * PS * 0.01, H * th.sun.y + camLow * PS * 0.03); L.sunHalo.position.copyFrom(L.sun.position); }
  if (L.tower) L.tower.position.set(W * 0.3 - cam.x * PS * 0.03, H * 1.08 + camLow * PS * 0.04);
  if (L.clouds) { L.clouds.tilePosition.x = -(cam.x * PS * 0.06 + T * PS * 1.5); L.clouds.y = camLow * PS * 0.05; }
  L.far.tilePosition.x = -cam.x * PS * 0.14; L.far.y = th.cave ? 0 : camLow * PS * 0.09;
  L.mid.tilePosition.x = -cam.x * PS * 0.32; L.mid.y = th.cave ? 0 : camLow * PS * 0.2;
  if (th.cave) { L.far.tilePosition.y = -cam.y * PS * 0.1; L.mid.tilePosition.y = -cam.y * PS * 0.25; }
  L.fg.tilePosition.x = -cam.x * PS * 1.35; L.fg.y = H - L.fg.height * 0.9 + camLow * PS * 0.9;
  for (const r of L.rays) { r.position.set(W * r.fx, -H * 0.1); r.alpha = 0.06 + 0.04 * Math.sin(T * 0.6 + r.ph); }
  for (const c of [L.world, L.glowW, L.fogW]) c.position.set(ox, oy);
  L.lightW.position.set(ox / 2, oy / 2);
  L.fxBack.clear(); L.glowFx.clear(); L.fx.clear(); L.bossSword.clear();

  // set pieces
  let n = 0;
  const prop = (tex, x, y, sc = 1, alpha = 1) => { const s = poolSprite(pools.prop, L.dynProps, n++, tex); s.texture = tex; s.anchor.set(0.5, 1); s.scale.set(sc); s.position.set(Math.round(x), Math.round(y)); s.alpha = alpha; return s; };
  const lantern = (x, y, lit, sc = 2) => { prop(lit ? TX.lanternOn : TX.lanternOff, x, y, sc); if (lit) { light(x, y - 15 * sc, 120 * sc / 2, 0xffc070, 1); glow(x, y - 15 * sc, 22 * sc, 0xffa850, 0.8); glow(x, y - 15 * sc, 7 * sc, 0xfff4d0, 1); } else glow(x, y - 15 * sc, 14, 0x94b0c2, 0.25); };
  if (M.bluffLantern) { lantern(M.bluffLantern.x, M.bluffLantern.y, S.flags.bluffLit); if (S.flags.bluffLit && Math.random() < 0.15) parts.push({ x: M.bluffLantern.x + rnd(-6, 6), y: M.bluffLantern.y - 30, vx: rnd(-6, 6), vy: rnd(-20, -8), t: 0, life: 1.4, col: '#ffcd75', g: 0 }); }
  if (M.chestAt && !S.flags['chest_' + M.id]) prop(TX.chest, M.chestAt.x, M.chestAt.y);
  if (M.chest && !S.flags['chest_' + M.id]) prop(TX.chest, M.chest, M.segs[0].y);
  if (M.travel) lantern(M.travel, M.segs[0].y, true, 1.5);
  if (M.dyn.snuff) lantern(M.dyn.snuff.x, M.dyn.snuff.y, !!S.flags[M.dyn.snuff.flag]);
  if (M.dyn.puzzle) for (const l of M.dyn.puzzle) lantern(l.x, l.y, l.lit || S.flags.lampHeart);
  if (M.dyn.post) lantern(M.dyn.post.x, M.dyn.post.y, !!S.flags[F2_POSTS[M.id]]);
  if (trial) {
    for (const l of trial.lanterns) lantern(l.x, l.y, l.lit || trial.stage > 2, 1.5);
    if (trial.stage <= 3) { lantern(M.w / 2, M.segs[0].y, true, 3); light(M.w / 2, M.segs[0].y - 45, 160 * Math.max(0.3, trial.flameHP / 100), 0xffc070, 1); }
    if (trial.warden && !trial.warden.dead) { const w = trial.warden; glow(w.x, w.y - w.h + 4, trial.headLit ? 18 : 6, trial.headLit ? 0xfff6c9 : 0x566c86, trial.headLit ? 0.9 : 0.4); }
  }
  const boss = mobs.find(m => m.boss && !m.remove);
  if (boss && boss.pillars) for (const p of boss.pillars) lantern(p.x, p.y, p.lit);
  // portals: a column of soft light, or a signposted door
  for (const p of portals) {
    if (portalHidden(p)) continue;
    const gate = GATES[p.key] && GATES[p.key]();
    const col = gate ? 0x94b0c2 : p.door ? 0xffd27a : 0x9fe8ff;
    // a stone arch with a swirl of light inside, a beam above it and a pool of light below
    const pulse = 0.75 + 0.25 * Math.sin(T * 3 + p.x);
    prop(TX.arch, p.x, p.y, 1);
    glow(p.x, p.y - 16, 14, col, 0.7 * pulse); glow(p.x, p.y - 16, 30, col, 0.35 * pulse); light(p.x, p.y - 16, 70, col, 0.9);
    glow(p.x, p.y - 1, 18, col, 0.35);
    for (let k = 0; k < 6; k++) { const a = T * 2.4 + k * 1.05; L.glowFx.rect(Math.round(p.x + Math.cos(a) * 6), Math.round(p.y - 16 + Math.sin(a) * 10), 2, 2).fill({ color: col, alpha: 0.9 }); }
    if (!gate) for (let k = 0; k < 4; k++) { const ph = (T * 0.6 + k / 4) % 1; L.glowFx.rect(Math.round(p.x - 6 + k * 4), Math.round(p.y - 8 - ph * 60), 1, 3).fill({ color: col, alpha: (1 - ph) * 0.7 }); }
  }
  hidePool(pools.prop, n);
  // NPCs
  n = 0;
  for (const nn of npcsHere) {
    const look = NPCS[nn.id].look;
    const s = poolSprite(pools.npc, L.npcs, n++, TX['npc_' + look][0]);
    const face = P.x < nn.x ? 1 : 0;
    s.texture = TX['npc_' + look][face]; s.anchor.set(0.5, 1); s.position.set(nn.x, nn.y + (Math.floor(T * 1.5 + nn.x) % 2 ? 0 : -1));
    light(nn.x, nn.y - 14, 40, 0xffe8c0, 0.35);
  }
  hidePool(pools.npc, n);
  // loot
  n = 0;
  for (const it of items) {
    if (it.t > 80 && Math.floor(it.t * 8) % 2) continue;
    const bobY = it.settled ? Math.round(Math.sin(it.t * 4 + it.x)) : 0;
    const tex = it.id === 'glim' ? TX.coin : iconTex(it.id);
    const s = poolSprite(pools.item, L.items, n++, tex);
    s.texture = tex; s.anchor.set(0.5, 1); s.position.set(Math.round(it.x), Math.round(it.y + bobY - 1));
    if (it.id === 'glim') { s.scale.set(Math.max(0.2, Math.abs(Math.cos(it.t * 6 + it.x))), 1); glow(it.x, it.y - 3, 7, 0xffd27a, 0.55); }
    else { s.scale.set(1); const rare = it.grade === 'rare' || (EQUIP[it.id] && EQUIP[it.id].rare); glow(it.x, it.y - 5, rare ? 14 : 9, rare ? 0xff77a8 : 0xfff2c8, rare ? 0.7 : 0.35); }
  }
  hidePool(pools.item, n);
  // monsters
  n = 0; L.boss.visible = false;
  for (const m of mobs) {
    const d = m.d;
    if (m.boss) { drawBoss(m); continue; }
    if (d.crystal) {
      const s = poolSprite(pools.mob, L.mobs, n++, TX.crystal); s.texture = m.flash > 0 ? TX.crystal : TX.crystal; s.anchor.set(0.5, 1); s.scale.set(2); s.position.set(Math.round(m.x), Math.round(m.y)); s.alpha = m.dead > 0 ? m.dead / 0.5 : 1; s.tint = m.flash > 0 ? 0xffffff : 0xc0c8ff;
      if (!m.dead) { light(m.x, m.y - 8, 40, 0x94b0c2, 0.8); glow(m.x, m.y - 8, 14, 0xb8c0ff, 0.6); }
      continue;
    }
    const tx = TX['m_' + m.type], sc = d.scale || 1;
    const s = poolSprite(pools.mob, L.mobs, n++, tx.frames[0]);
    s.tint = 0xffffff;
    s.texture = m.flash > 0 ? tx.white : tx.frames[(m.moving || m.state === 'charge' || d.ai === 'float' || m.hop > 0) && tx.frames.length > 1 ? Math.floor(m.anim * (m.state === 'charge' ? 14 : 6)) % tx.frames.length : 0];
    let kx = sc, ky = sc;
    if (d.base === 'slime') { const sq = Math.sin(m.anim * (m.moving ? 9 : 4)) * 0.08; ky *= 1 + sq; kx *= 1 - sq; }
    const facing = d.base === 'person' ? (m.dir > 0 ? 1 : -1) : d.base === 'sprout' || d.base === 'boar' || d.base === 'rat' || d.base === 'beetle' ? (m.dir > 0 ? -1 : 1) * (d.base === 'boar' || d.base === 'rat' || d.base === 'beetle' ? -1 : 1) : 1;
    kx *= facing;
    s.scale.set(kx, ky);
    const lift = (m.hop > 0 ? Math.sin((0.5 - m.hop) / 0.5 * Math.PI) * 14 : 0) + airLift(m), sway = m.stagger > 0 ? Math.sin(T * 50) * 2 : 0;
    if (d.ai === 'float') { s.anchor.set(0.5, 0.5); s.position.set(Math.round(m.x + sway), Math.round(m.y - airLift(m) + Math.sin(T * 4 + m.anim) * 2)); }
    else { s.anchor.set(0.5, 1); s.position.set(Math.round(m.x + sway + (m.state === 'tell' ? Math.sin(T * 60) * 1.2 : 0)), Math.round(m.y - lift)); }
    const vis = mobVisibility(m);
    s.alpha = (m.dead > 0 ? m.dead / 0.5 : m.appear > 0 ? 1 - m.appear / 0.4 : 1) * Math.max(0.04, vis);
    s.tint = m.stun > 0 ? 0xb8c0ff : m.burn ? 0xffb08a : 0xffffff;
    if (vis < 0.5 && !m.dead) { const ey = (d.ai === 'float' ? m.y : m.y - m.h * 0.65); glow(m.x - 2, ey, 3, d.ai === 'lurk' ? 0xe43b44 : 0xfff2a0, 0.9); glow(m.x + 2, ey, 3, d.ai === 'lurk' ? 0xe43b44 : 0xfff2a0, 0.9); }
    if (!m.dead && d.glow) { const gy = d.ai === 'float' ? m.y : m.y - m.h / 2; light(m.x, gy, 30 * sc, d.glow, 0.5); glow(m.x, gy, 10 * sc, d.glow, 0.25); }
    if (m.mark && !m.dead) glow(m.x, (d.ai === 'float' ? m.y : m.y - m.h / 2), 16, 0xe43b44, 0.4);
    if (m.burn && !m.dead) { const by = (d.ai === 'float' ? m.y : m.y - m.h / 2); glow(m.x, by, 14, 0xef7d57, 0.35 + 0.1 * Math.sin(T * 12)); light(m.x, by, 28, 0xef7d57, 0.4); }
    if (m.stun > 0 && !m.dead) { const sy0 = (d.ai === 'float' ? m.y - m.h / 2 : m.y - m.h) - 4 - airLift(m); for (let i = 0; i < 3; i++) { const a = T * 5 + i * 2.1; glow(m.x + Math.cos(a) * 7, sy0 + Math.sin(a) * 2, 2.5, 0xffcd75, 0.9); } }
  }
  hidePool(pools.mob, n);
  drawPlayerPixi();
  // projectiles
  for (const b of projs) {
    if (b.owner === 'p') {
      const col = { arrow: 0xc28569, knife: 0xc9ccd6, bolt: 0x73eff7, ember: 0xffa040, chain: 0x9fd8ff, star: 0xe8ecf8 }[b.kind];
      if (b.kind === 'star') { const sp = T * 20; for (let i = 0; i < 4; i++) L.fx.rect(Math.round(b.x + Math.cos(sp + i * 1.57) * 2), Math.round(b.y + Math.sin(sp + i * 1.57) * 2), 1, 1).fill(col); L.fx.rect(Math.round(b.x), Math.round(b.y), 1, 1).fill(0xffffff); if (b.ghost) glow(b.x, b.y, 6, 0x566c86, 0.6); continue; }
      const a = Math.atan2(b.vy, b.vx), len = b.kind === 'arrow' ? 8 : b.kind === 'knife' ? 5 : 3;
      for (let i = 0; i < len; i++) L.fx.rect(Math.round(b.x - Math.cos(a) * i), Math.round(b.y - Math.sin(a) * i), b.kind === 'arrow' || b.kind === 'knife' ? 1 : 2, b.kind === 'arrow' || b.kind === 'knife' ? 1 : 2).fill(col);
      if (b.kind === 'bolt' || b.kind === 'ember' || b.kind === 'chain') { glow(b.x, b.y, 10, col, 0.8); light(b.x, b.y, 30, col, 0.7); }
    } else {
      if (b.ground) { L.fx.rect(Math.round(b.x - 6), Math.round(b.y), 12, 5).fill(0x8a7a55); glow(b.x, b.y + 2, 10, 0xc28569, 0.3); }
      else { L.fx.rect(Math.round(b.x - 2), Math.round(b.y - 2), 4, 4).fill(b.col); glow(b.x, b.y, 8, b.col, 0.6); }
    }
  }
  // particles
  for (const q of parts) { const a = 1 - q.t / q.life; if (q.streak) L.glowFx.rect(Math.round(q.x), Math.round(q.y), 1, 6).fill({ color: colNum(q.col), alpha: a }); else L.glowFx.rect(Math.round(q.x), Math.round(q.y), 2, 2).fill({ color: colNum(q.col), alpha: a * 0.9 }); }
  // fireflies, lamps, mushrooms
  for (const f of M.flies) {
    const fx = f.x + Math.sin(T * f.sp + f.ph) * 30, fy = f.y + Math.sin(T * f.sp * 1.7 + f.ph * 2) * 14, pulse = 0.5 + 0.5 * Math.sin(T * 2.4 + f.ph * 3);
    if (!inView(fx, fy, 20)) continue;
    L.glowFx.rect(Math.round(fx), Math.round(fy), 1, 1).fill({ color: 0xf2ffb0, alpha: 0.5 + pulse * 0.5 });
    glow(fx, fy, 6, 0xd8ff7a, 0.55 * pulse); light(fx, fy, 18, 0xc8ff6a, 0.45 * pulse);
  }
  if (isDark()) { const r = lightRadius(); light(P.x, P.y - 14, r * 1.25, flameTint(0xffd8a0), 1); light(P.x, P.y - 14, r * 0.6, flameTint(0xfff0d0), 0.7); if (S.worn.lantern) { glow(P.x + P.face * 7, P.y - 10, S.oil > 0 ? 10 : 4, flameTint(0xffc060), S.oil > 0 ? 0.9 : 0.4); } }
  else light(P.x, P.y - 12, 75, 0xffe0b0, 0.5);
  // traps and burning ground
  for (const tp of traps) { L.fx.rect(Math.round(tp.x - 5), Math.round(tp.y - 2), 10, 2).fill(tp.kind === 'blast' ? 0xef7d57 : 0xa0a7b8); glow(tp.x, tp.y - 2, 6, tp.kind === 'blast' ? 0xef7d57 : 0xc9ccd6, 0.5); }
  f2bDraw();
  for (const z of zones) { glow((z.x1 + z.x2) / 2, z.y - 6, (z.x2 - z.x1) / 2, 0xef7d57, 0.35 * Math.min(1, z.t)); light((z.x1 + z.x2) / 2, z.y - 10, (z.x2 - z.x1) * 0.7, 0xff9040, 0.8 * Math.min(1, z.t)); }
  // companions
  let cn = 0;
  for (const c of comps) {
    if (M.kind === 'town' || M.kind === 'jobtrial') break;
    const look = TX['pc_' + c.cls], s = poolSprite(pools.comp, L.comps, cn++, look.idle[0]);
    const fr = c.moving ? (Math.floor(c.anim * 9) % 2 ? 'walk' : 'idle') : 'idle';
    s.texture = look[fr][c.face > 0 ? 0 : 1]; s.anchor.set(0.5, 1); s.position.set(Math.round(c.x), Math.round(c.y)); s.alpha = 0.92;
    light(c.x, c.y - 12, isDark() ? 50 : 30, 0xffe0b0, 0.5);
  }
  hidePool(pools.comp, cn);
  for (const lp of M.lamps) { if (lp.spr) lp.spr.tint = lp.out ? 0x404858 : 0xffffff; if (lp.out) continue; const fl = (lp.dim > 0 && lp.dim < 12 ? 0.35 + 0.65 * lp.dim / 12 : 1) * 0.93 + 0.07 * Math.sin(T * 9 + lp.ph) * Math.sin(T * 3.3 + lp.ph); light(lp.x, lp.y - 18, 100, 0xffb35c, 0.95 * fl); glow(lp.x, lp.y - 18, 32, 0xffa040, 0.8 * fl); glow(lp.x, lp.y - 18, 7, 0xfff2c8, 0.9); }
  for (const m of M.shrooms) { const pl = 0.8 + 0.2 * Math.sin(T * 1.5 + m.ph); const c = m.pink ? 0xff77a8 : 0x55e6ff; light(m.x, m.y - 3, 30, c, 0.7 * pl); glow(m.x, m.y - 3, 9, c, 0.5 * pl); }
  if (P.atkT > 0 && SKILLS[P.atkKind] && (P.atkKind === 'power_swing' || P.atkKind === 'chain_spark')) { light(P.x + P.face * 20, P.y - 12, 70, 0x73eff7, 0.8); glow(P.x + P.face * 20, P.y - 12, 26, 0x73eff7, 0.35); }
  if (P.buffs.iron_skin || P.buffs.mana_ward || P.buffs.steady_aim || P.buffs.smoke_step) glow(P.x, P.y - 12, 18, P.buffs.mana_ward ? 0x73eff7 : P.buffs.iron_skin ? 0xc9ccd6 : P.buffs.steady_aim ? 0xa7f070 : 0x94b0c2, 0.25);
  flushLights(lights, pools.light, L.lightW, TX.light, 'add');
  flushLights(glows, pools.glow, L.glowW, TX.glow, 'add');
  lights.length = 0; glows.length = 0;
  // fog and the Hush
  const fogList = [];
  for (const m of M.mists) { const x = ((m.x + T * m.sp) % (M.w + 200)) - 100; fogList.push(x, m.y, m.r, th.mist, 0.12); }
  const hush = hushLevel();
  if (hush.a > 0) for (let i = 0; i < 16; i++) { const x = ((i * 105 + T * (4 + i % 4 * 2)) % (M.w + 200)) - 100, y = hush.top !== null ? hush.top - 20 - (i * 37) % 100 : 40 + (i * 61) % (M.h - 80); fogList.push(x, y, 55 + (i % 4) * 12, 0xb9b4cc, 0.5 * hush.a); }
  flushLights(fogList, pools.fog, L.fogW, TX.fog, 'normal');
  // ambient light
  const lw = Math.ceil(W / 2), lh = Math.ceil(H / 2);
  let amb = th.ambient;
  if (boss && boss.boss === 'gatewarden' && boss.phase === 2) amb = 0x3a3446;
  L.ambient.clear().rect(0, 0, lw, lh).fill(amb); L.ambGrad.visible = false;
  L.hushVeil.clear(); L.hushGrad.visible = false;
  if (hush.a > 0) {
    if (hush.top !== null) {
      const hy = hush.top * PS + oy, band = 70 * PS;
      if (hy > 0) {
        L.ambient.rect(0, 0, lw, Math.max(0, (hy - band) / 2)).fill({ color: 0x5c5a70, alpha: hush.a });
        L.ambGrad.visible = true; L.ambGrad.tint = 0x5c5a70; L.ambGrad.position.set(0, (hy - band) / 2); L.ambGrad.width = lw; L.ambGrad.height = band / 2; L.ambGrad.alpha = hush.a;
        L.hushVeil.rect(0, 0, W, Math.max(0, hy - band)).fill({ color: 0x9c98b2, alpha: 0.42 * hush.a });
        L.hushGrad.visible = true; L.hushGrad.position.set(0, hy - band); L.hushGrad.width = W; L.hushGrad.height = band; L.hushGrad.alpha = 0.42 * hush.a;
      }
    } else L.hushVeil.rect(0, 0, W, H).fill({ color: 0x9c98b2, alpha: 0.18 * hush.a });
  }
  L.fadeG.clear(); if (fade > 0) L.fadeG.rect(0, 0, W, H).fill({ color: 0x08060f, alpha: Math.min(1, fade * 2) });
  const R = app.renderer;
  R.render({ container: L.lightRoot, target: L.lightRT, clear: true });
  R.render({ container: L.world, target: L.worldRT, clear: true, clearColor: [0, 0, 0, 0] });
  R.render({ container: app.stage });
}
let hushFade = {};
function hushLevel() {
  let a = 0, top = null;
  if (M.bluffLantern) { top = M.hushTop; a = S.flags.bluffLit ? 0 : 1; }
  else if (M.puzzle) a = S.flags.lampHeart ? 0.25 : 0.8;
  else if (THEMES[M.theme].hush) a = 0.25;
  const k = M.id; hushFade[k] = hushFade[k] === undefined ? a : hushFade[k] + (a - hushFade[k]) * 0.02;
  return { a: hushFade[k], top };
}
const ICON_TEX = {};
function iconTex(id) { if (!ICON_TEX[id]) ICON_TEX[id] = TEX(itemIcon(idef(id))); return ICON_TEX[id]; }
function drawBoss(m) {
  const s = L.boss; s.visible = true; s.alpha = m.dead > 0 ? m.dead / 1.5 : 1;
  if (BOSS_DRAW[m.boss]) { s.anchor.set(0.5, 1); return BOSS_DRAW[m.boss](m, s); }
  if (m.boss === 'mossback') {
    s.texture = m.flash > 0 ? (m.phase === 2 ? TX.mossShellW : TX.mossW) : m.phase === 2 ? TX.mossShell : (m.atk ? TX.mossMouth : TX.moss);
    s.anchor.set(0.5, 1); s.scale.set(m.dir > 0 ? 1 : -1, 1);
    s.position.set(Math.round(m.x + (m.atk === 'stomp' ? Math.sin(T * 50) * 1.5 : 0)), Math.round(m.y + (m.phase === 2 ? 0 : -1)));
    s.tint = m.phase === 3 ? 0xffc0b0 : 0xffffff;
    if (!m.dead) { light(m.x, m.y - 40, 90, m.phase === 3 ? 0xff8060 : 0x80ffc0, 0.6); }
  } else {
    s.texture = m.flash > 0 ? TX.wardenW : TX.warden[m.phase === 3 ? 3 : (m.pose || 0)];
    s.anchor.set(0.5, 1); s.scale.set(m.dir > 0 ? 1 : -1, 1); s.position.set(Math.round(m.x), Math.round(m.y));
    s.tint = m.immune ? 0x8888aa : 0xffffff;
    if (!m.dead) { light(m.x, m.y - 30, 60, 0xffcd75, m.immune ? 0.3 : 0.8); glow(m.x + 0 * m.dir, m.y - 31, 10, 0xffe0a0, 0.6); glow(m.x + 0, m.y - 50, 8, 0x73eff7, 0.5); }
    // the sword
    const g = L.bossSword, sx = m.x + m.dir * 18, sy = m.y - 34;
    const ang = m.pose === 1 ? -1.3 : m.pose === 2 ? 0.25 : 0.9;
    for (let i = 0; i < 30; i++) g.rect(Math.round(sx + Math.cos(ang) * i * m.dir), Math.round(sy + Math.sin(ang) * i), 3, 3).fill(i < 4 ? 0xc79a4a : 0xc9ccd6);
    if (m.atk === 'sweep' && m.pose === 1) glow(sx, sy - 20, 16, 0xffffff, 0.5);
  }
}
const WEAPON_COL = { castaway: [0x8f563b, 0xc28569], vanguard: [0xa0a7b8, 0xf4f4f4], arcanist: [0x8f563b, 0x73eff7], ranger: [0x8f563b, 0xc28569], shade: [0xa0a7b8, 0xf4f4f4] };
function drawPlayerPixi() {
  const p = P, s = L.player, g = L.fx, look = playerTex();
  if (p.ko > 0) { s.visible = true; s.texture = look.idle[p.face > 0 ? 0 : 1]; s.alpha = Math.min(1, p.ko); s.anchor.set(0.5, 0.5); s.position.set(Math.round(p.x), Math.round(p.y - 8)); s.rotation = -Math.PI / 2 * p.face; return; }
  s.rotation = 0; s.alpha = 1; s.anchor.set(0.5, 1);
  s.visible = !(p.invuln > 0 && Math.floor(p.invuln * 14) % 2 === 0);
  let key = 'idle', bob = 0, f = p.face > 0 ? 0 : 1;
  if (p.state === 'climb') { key = Math.floor(p.climbAnim * 6) % 2 ? 'jump' : 'idle'; f = Math.floor(p.climbAnim * 3) % 2; }
  else if (!p.onGround) key = 'jump';
  else if (Math.abs(p.vx) > 5) { const fr = Math.floor(p.anim * 9) % 4; key = fr % 2 === 0 ? 'walk' : 'idle'; bob = fr % 2 === 0 ? 0 : -1; }
  s.texture = look[key][f];
  s.position.set(Math.round(p.x), Math.round(p.y + bob));
  // a relic rides on the character's head
  const rel = S.worn.relic, rs = L.relic;
  rs.visible = !!rel && s.visible;
  if (rel) {
    const mid = rel.id.slice(6), tx = TX['m_' + mid], f0 = monTex[mid].frames[0];
    const k = Math.min(0.6, 12 / f0.width, 11 / f0.height), hop = Math.abs(Math.sin(T * 3)) * 1.5;
    rs.texture = tx.frames[Math.floor(T * 3) % tx.frames.length];
    rs.scale.set(k * (p.face > 0 ? -1 : 1) * (['boar', 'rat', 'beetle'].includes(MON[mid].base) ? -1 : 1), k);
    rs.position.set(Math.round(p.x - p.face * 1), Math.round(p.y + bob - 23 - hop));
    glow(p.x, p.y - 28, 10, 0xff77a8, 0.25 + 0.1 * Math.sin(T * 4));
  }
  if (!s.visible || p.state === 'climb') return;
  const hx = p.x + 3 * p.face, hy = p.y - 11 + bob, wt = curW(), [cA, cB0] = WTYPES[wt].col.map(c => parseInt(c.slice(1), 16)), wc = S.worn.weapon && EQUIP[S.worn.weapon.id].col, cB = wc ? parseInt(wc.slice(1), 16) : cB0, basic = WTYPES[wt].basic;
  const line = (ang, len, colA, colB, target, w = 2) => { for (let i = 0; i <= len; i++) target.rect(Math.round(hx + Math.cos(ang) * i * p.face), Math.round(hy + Math.sin(ang) * i), w, w).fill(i > len - 3 ? colB : colA); };
  const meleeKind = p.atkKind === 'basic' ? basic === 'melee' : ['power_swing', 'cleave', 'ground_slam'].includes(p.atkKind);
  if (p.atkT > 0 && meleeKind) {
    const q = 1 - p.atkT / p.atkDur, e = q < 0.3 ? q / 0.3 * 0.25 : 0.25 + (q - 0.3) / 0.7 * 0.75;
    const a = -2.2 + 2.8 * Math.min(1, e * 1.3), power = p.atkKind !== 'basic';
    const col = p.atkKind === 'power_swing' ? 0x73eff7 : p.atkKind === 'cleave' ? 0xff8060 : p.atkKind === 'ground_slam' ? 0xffcd75 : 0xfff2dc;
    const wlen = wt === 'greatsword' ? 18 : wt === 'daggers' ? 8 : 13;
    line(a, power ? Math.max(15, wlen) : wlen, cA, power ? col : cB, g, wt === 'greatsword' ? 3 : 2);
    if (wt === 'daggers') line(a + 0.9, 7, cA, cB, g);
    if (q > 0.25 && q < 0.85) { const rad = power ? 24 : 18; for (let t = -1.6; t < a; t += 0.06) L.glowFx.rect(Math.round(hx + Math.cos(t) * rad * p.face), Math.round(hy + Math.sin(t) * rad), 2, 2).fill({ color: col, alpha: (1 - q) * 0.9 }); }
  } else if (basic === 'arrow') {
    // bow held out in front
    const bx = p.x + p.face * 7, draw = p.atkT > 0 ? 3 : 0;
    for (let i = -7; i <= 7; i++) g.rect(Math.round(bx + p.face * (Math.cos(i / 7 * 1.2) * 3 - 3)), Math.round(hy + i - 1), 1, 1).fill(0x8f563b);
    g.rect(Math.round(bx - p.face * (3 + draw)), hy - 8, 1, 15).fill(0xf4f4f4);
  } else if (basic === 'bolt') {
    const a = p.atkT > 0 ? -1.1 : -1.4;
    line(a, 14, 0x8f563b, 0x8f563b, L.fxBack, 1);
    const tx = hx + Math.cos(a) * 14 * p.face, ty = hy + Math.sin(a) * 14;
    L.glowFx.rect(Math.round(tx - 1), Math.round(ty - 1), 3, 3).fill({ color: 0x73eff7, alpha: 1 }); glow(tx, ty, p.atkT > 0 ? 12 : 6, 0x73eff7, 0.8); light(tx, ty, 30, 0x73eff7, 0.5);
  } else if (basic === 'knife' || basic === 'star') {
    if (p.atkT <= 0 && basic === 'knife') for (let i = 0; i < 4; i++) L.fxBack.rect(Math.round(hx + p.face * i), Math.round(hy + 2 + i), 1, 1).fill(0xc9ccd6);
    if (p.atkT <= 0 && basic === 'star') { const sx = Math.round(hx + p.face * 2), sy = Math.round(hy + 2); L.fxBack.rect(sx - 1, sy, 3, 1).fill(cB); L.fxBack.rect(sx, sy - 1, 1, 3).fill(cB); }
  } else if (wt === 'greatsword') {
    // carried over the shoulder
    for (let i = 0; i <= 16; i++) g.rect(Math.round(hx + p.face * (2 + i * 0.3)), Math.round(hy + 2 - i), 2, 1).fill(i > 12 ? cB : cA);
    g.rect(Math.round(hx + p.face * 2 - 2), Math.round(hy), 5, 1).fill(0xc79a4a);
  } else if (wt === 'daggers') {
    for (let i = 0; i <= 6; i++) { g.rect(Math.round(hx + p.face + Math.cos(0.5) * i * p.face), Math.round(hy + 1 + Math.sin(0.5) * i), 1, 1).fill(i > 3 ? cB : cA); L.fxBack.rect(Math.round(hx - p.face * 5 + Math.cos(0.5) * i * p.face), Math.round(hy + 2 + Math.sin(0.5) * i), 1, 1).fill(i > 3 ? cB : cA); }
  } else {
    for (let i = 0; i <= 11; i++) L.fxBack.rect(Math.round(hx - p.face + Math.cos(1.15) * i * p.face), Math.round(hy + Math.sin(1.15) * i), 2, 2).fill(i > 8 ? cB : cA);
  }
  // sword and shield: the shield rides on the front arm
  if (wt === 'sword') { const shx = Math.round(p.x + p.face * 5 - 1), shy = Math.round(hy - 4); g.rect(shx, shy, 3, 7).fill(cA); g.rect(shx + (p.face > 0 ? 1 : 0), shy + 1, 2, 5).fill(cB); }
}

// =====================================================================
//  HUD: crisp pixel overlay drawn on the 2D canvas above the scene
// =====================================================================
const SKILL_COL = { attack: '#b13e53', move: '#3b5dc9', buff: '#38b764', passive: '#566c86' };
function skillAbbr(id) { const w = SKILLS[id].name.split(' '); return (w.length > 1 ? w[0][0] + w[1][0] : w[0].slice(0, 2)).toUpperCase(); }
function bar(x, y, w, h, fr, col, label) {
  ctx.fillStyle = '#1a1c2c'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = '#333c57'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = col; ctx.fillRect(x, y, Math.round(w * clamp(fr, 0, 1)), h);
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x, y, Math.round(w * clamp(fr, 0, 1)), 1);
  if (label) text(ctx, label, x + w + 4, y + Math.round((h - 5) / 2), '#f4f4f4');
}
function box(x, y, w, h, fill = 'rgba(26,28,44,0.72)', edge = '#566c86') { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); ctx.fillStyle = edge; ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y + h - 1, w, 1); ctx.fillRect(x, y, 1, h); ctx.fillRect(x + w - 1, y, 1, h); }
let miniFor = null, miniC = null;
function minimap() {
  if (miniFor === M.id && miniC) return miniC;
  const w = 96, h = Math.max(30, Math.min(56, Math.round(96 * M.h / M.w))), sx = w / M.w, sy = h / M.h;
  miniC = mkCanvas(w, h); const x = miniC.getContext('2d');
  x.fillStyle = 'rgba(26,28,44,0.72)'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#566c86'; x.fillRect(0, 0, w, 1); x.fillRect(0, h - 1, w, 1); x.fillRect(0, 0, 1, h); x.fillRect(w - 1, 0, 1, h);
  for (const s of M.segs) { if (s.temp) continue; x.fillStyle = s.wood ? '#c28569' : '#38b764'; x.fillRect(Math.round(s.x1 * sx), Math.round(s.y * sy), Math.max(2, Math.round((s.x2 - s.x1) * sx)), 1); }
  for (const r of M.ropes) { x.fillStyle = '#8f563b'; x.fillRect(Math.round(r.x * sx), Math.round(r.top * sy), 1, Math.max(1, Math.round((r.bottom - r.top) * sy))); }
  miniC.sx = sx; miniC.sy = sy; miniFor = M.id;
  return miniC;
}
function trackedQuest() {
  if (S.track && questActive(S.track)) return QUESTS[S.track];
  const act = Object.keys(S.quests).filter(id => questActive(id)).map(id => QUESTS[id]);
  return act.find(q => q.main) || act[0] || null;
}
function drawHUD() {
  HUD_HITS.length = 0;
  const st = ST;
  // exp strip
  const fr = S.xp / need(S.lvl);
  ctx.fillStyle = '#1a1c2c'; ctx.fillRect(0, 0, HW, 3);
  ctx.fillStyle = '#ffcd75'; ctx.fillRect(0, 0, Math.round(HW * fr), 2);
  // character
  text(ctx, 'LV ' + S.lvl, 6, 7, '#ffcd75', 2);
  // the weapon in your hand, and the one in slot 2
  { const wx0 = 6 + textW('LV ' + S.lvl, 2) + 6, cur = WT().short;
    text(ctx, cur, wx0, 8, '#f4f4f4');
    if ((S.wslots || 1) >= 2) { const sx = wx0 + textW(cur) + 4; text(ctx, '/ ' + (S.spare ? WTYPES[wtypeOf(S.spare)].short : 'EMPTY'), sx, 8, '#566c86'); if (S.spare) HUD_HITS.push({ x: wx0 - 2, y: 4, w: 120, h: 12, fn: () => { swapWeapon(); } }); }
    if (P.chain && P.chain.n > 0) { const cw = 46, fr2 = P.chain.t / chainWin(); text(ctx, 'CHAIN +' + Math.round(P.chain.n * chainStep() * 100) + '%', wx0, 15, '#ffcd75'); ctx.fillStyle = '#1a1c2c'; ctx.fillRect(wx0 + 50, 16, cw, 3); ctx.fillStyle = '#ffcd75'; ctx.fillRect(wx0 + 50, 16, Math.round(cw * fr2), 3); }
  }
  bar(6, 21, 80, 5, S.hp / st.mhp, '#e43b44', 'HP ' + Math.ceil(S.hp) + '/' + st.mhp);
  bar(6, 29, 80, 5, S.mp / st.mmp, '#41a6f6', 'MP ' + Math.floor(S.mp) + '/' + st.mmp);
  text(ctx, 'EXP ' + (fr * 100).toFixed(1) + '%', 6, 38, '#ffcd75');
  if (S.worn.lantern) { const om = oilMax(); ctx.fillStyle = '#1a1c2c'; ctx.fillRect(50, 37, 38, 6); ctx.fillStyle = S.oil > om * 0.25 ? '#ffcd75' : '#ef7d57'; ctx.fillRect(51, 38, Math.round(36 * S.oil / Math.max(1, om)), 4); text(ctx, 'OIL', 92, 38, S.oil > 0 ? '#ffcd75' : '#ef7d57'); }
  ctx.drawImage(SPR.coin, 6, 46); text(ctx, fmt(S.glim), 14, 46, '#ffcd75');
  // menu button and alerts
  const alerts = (trainableCount() > 0 ? 1 : 0) + (S.apFree > 0 ? 1 : 0);
  box(6, 56, 34, 12); text(ctx, 'MENU', 9, 60, '#f4f4f4', 1, 'left', null);
  if (alerts) { ctx.fillStyle = '#e43b44'; ctx.fillRect(36, 54, 6, 6); }
  HUD_HITS.push({ x: 4, y: 52, w: 40, h: 18, fn: () => openPanel('menu') });
  // buffs
  let bx = 46;
  for (const k in P.buffs) { const b = P.buffs[k]; box(bx, 56, 12, 12, SKILL_COL.buff, '#a7f070'); text(ctx, skillAbbr(k), bx + 2, 59, '#f4f4f4', 1, 'left', null); text(ctx, Math.ceil(b.t), bx + 6, 70, '#a7f070', 1, 'center'); bx += 15; }
  // minimap
  const mm = minimap(), mx = HW - 100, my = 6;
  ctx.drawImage(mm, mx, my);
  HUD_HITS.push({ x: mx, y: my, w: mm.width, h: mm.height + 10, fn: () => openPanel('worldmap') });
  for (const m of mobs) if (!m.dead) { ctx.fillStyle = m.boss || m.d.rare ? '#ff77a8' : '#e43b44'; ctx.fillRect(mx + Math.round(m.x * mm.sx), my + Math.round(m.y * mm.sy) - 2, 1, 1); }
  for (const p of portals) { if (portalHidden(p)) continue; ctx.fillStyle = '#73eff7'; ctx.fillRect(mx + Math.round(p.x * mm.sx), my + Math.round(p.y * mm.sy) - 3, 1, 2); }
  for (const n of npcsHere) { ctx.fillStyle = npcMarker(n.id) ? '#ffcd75' : '#a7f070'; ctx.fillRect(mx + Math.round(n.x * mm.sx), my + Math.round(n.y * mm.sy) - 3, 1, 2); }
  ctx.fillStyle = '#fff6c9'; ctx.fillRect(mx + Math.round(P.x * mm.sx) - 1, my + Math.round(P.y * mm.sy) - 3, 2, 2);
  text(ctx, M.name, mx + 48, my + mm.height + 3, '#f4f4f4', 1, 'center');
  if (S.opts && S.opts.overlay) drawSessionOverlay();
  // quest tracker
  const q = trackedQuest();
  let qy = my + mm.height + 13;
  if (q) {
    text(ctx, (questComplete(q) ? 'DONE: ' : '') + q.name, mx, qy, questComplete(q) ? '#a7f070' : '#ffcd75'); qy += 8;
    if (questComplete(q)) { text(ctx, 'RETURN TO ' + NPCS[q.to].name, mx, qy, '#f4f4f4'); }
    else q.goal.forEach((g, i) => { if (qy < HH * 0.46) { const t = goalText(q, g, i); text(ctx, t.length > 25 ? t.slice(0, 24) + '.' : t, mx, qy, goalMet(q, g, i) ? '#a7f070' : '#f4f4f4'); qy += 7; } });
    HUD_HITS.push({ x: mx, y: my + mm.height + 10, w: 100, h: 30, fn: () => openPanel('quests') });
  }
  // trial status
  if (trial || jobTrial) {
    const tt = Math.max(0, Math.ceil((trial || jobTrial).t)), clock = Math.floor(tt / 60) + ':' + String(tt % 60).padStart(2, '0');
    let line = '';
    if (trial) line = ['', 'LIGHT SHARDS ' + trial.shards + '/20', 'LIGHT THREE LANTERNS', 'HOLD THE FLAME ' + Math.ceil(trial.flameT) + 'S  -  FLAME ' + Math.ceil(trial.flameHP) + '%', 'THE TRIAL WARDEN' + (trial.headLit ? '' : '  -  HEAD DARK'), 'PASSED'][trial.stage];
    else line = 'DARK MARBLES ' + countItem('dark_marble') + '/30';
    text(ctx, clock, HW / 2, 24, tt < 30 ? '#ef7d57' : '#fff6c9', 2, 'center'); text(ctx, line, HW / 2, 38, '#ffcd75', 1, 'center');
  }
  // boss bar
  const boss = mobs.find(m => m.boss && !m.dead);
  if (boss) {
    const bw = Math.min(200, HW - 230), bxx = Math.round(HW / 2 - bw / 2);
    text(ctx, boss.d.name + (boss.immune ? '  -  IMMUNE' : ''), HW / 2, 7, boss.immune ? '#94b0c2' : '#ff77a8', 1, 'center');
    bar(bxx, 15, bw, 4, boss.hp / boss.mhp, '#e43b44');
  }
  // hotbar: the five skill shortcuts, then the three hotbar shortcuts; any of them can hold a skill or an item
  const HB = ['sk4', 'sk5', 'sk1', 'sk2', 'sk3', 'it1', 'it2', 'it3'];
  const sz = 18, gap = 3, hbw = HB.length * sz + (HB.length - 1) * gap + 8, hx = Math.round(HW / 2 - hbw / 2), hy = HH - sz - 5;
  HB.forEach((k, i) => {
    const x = hx + i * (sz + gap) + (i >= 5 ? 8 : 0), y = hy, v = S.binds[k];
    box(x, y, sz, sz, 'rgba(26,28,44,0.78)', i < 5 ? '#41a6f6' : '#ffcd75');
    if (v && v.startsWith('sk:') && SKILLS[v.slice(3)]) {
      const id = v.slice(3), sk = SKILLS[id], lv = skLv(id);
      ctx.fillStyle = lv ? SKILL_COL[sk.kind] : '#333c57'; ctx.fillRect(x + 2, y + 2, sz - 4, sz - 4);
      text(ctx, skillAbbr(id), x + sz / 2, y + 5, '#f4f4f4', 1, 'center');
      if (sk.mp && S.mp < sk.mp(lv || 1)) { ctx.fillStyle = 'rgba(10,10,40,0.5)'; ctx.fillRect(x + 1, y + 1, sz - 2, sz - 2); }
    } else if (v && v.startsWith('it:')) {
      const id = v.slice(3); ctx.drawImage(itemIcon(idef(id)), x + 4, y + 3); const c = countItem(id); text(ctx, String(c), x + sz - 2, y + sz - 6, c ? '#f4f4f4' : '#e43b44', 1, 'right');
    }
    if (padOn) { const pk = padKeyOf(k); if (pk) text(ctx, pk, x + 2, y + 2, '#94b0c2', 1, 'left', null); }
    else if (!isTouch) text(ctx, KEY_NAMES[k][1], x + 2, y + 2, '#94b0c2', 1, 'left', null);
    HUD_HITS.push({ x, y, w: sz, h: sz, fn: () => { if (S.binds[k]) press[k] = true; else openPanel('keys', { slot: k }); } });
  });
  // log, above the hotbar
  let ly = hy - 10;
  for (let i = logs.length - 1; i >= 0; i--) { const l = logs[i]; ctx.globalAlpha = l.t > 5 ? 6 - l.t : 1; text(ctx, l.msg, HW / 2, ly, l.col, 1, 'center'); ly -= 8; }
  ctx.globalAlpha = 1;
  // area title
  if (areaTitle) {
    const a = areaTitle.t < 0.4 ? areaTitle.t / 0.4 : areaTitle.t > 2.8 ? (3.5 - areaTitle.t) / 0.7 : 1;
    ctx.globalAlpha = clamp(a, 0, 1);
    text(ctx, areaTitle.area, HW / 2, 34, '#94b0c2', 1, 'center');
    text(ctx, areaTitle.name, HW / 2, 42, '#fff6c9', 2, 'center');
    if (areaTitle.lvl) text(ctx, areaTitle.lvl, HW / 2, 56, '#ffcd75', 1, 'center');
    ctx.globalAlpha = 1;
  }
  // toasts
  if (toasts.length) {
    const t = toasts[0], a = t.t < 0.2 ? t.t / 0.2 : t.t > 2.2 ? (2.6 - t.t) / 0.4 : 1;
    ctx.globalAlpha = clamp(a, 0, 1);
    const yy = 76 - (t.t < 0.2 ? (0.2 - t.t) * 40 : 0);
    text(ctx, t.msg, HW / 2, yy, t.col, textW(t.msg, 3) > HW - 230 ? 2 : 3, 'center');
    if (t.sub) text(ctx, t.sub, HW / 2, yy + 20, '#f4f4f4', 1, 'center');
    ctx.globalAlpha = 1;
  }
  if (P.ko > 0) text(ctx, 'KNOCKED OUT...', HW / 2, HH / 2 - 10, '#ff77a8', 2, 'center');
}
function drawWorldText() {
  // world positions -> interface positions
  const k = HH / VH, wx = x => (x - cam.x) * k, wy = y => (y - cam.y) * k;
  for (const n of npcsHere) {
    const mk = npcMarker(n.id);
    text(ctx, NPCS[n.id].name, wx(n.x), wy(n.y + 3), '#fff6c9', 1, 'center');
    if (mk) text(ctx, mk, wx(n.x), wy(n.y - 34) + Math.round(Math.sin(T * 4) * 2), mk === '?' ? '#a7f070' : '#ffcd75', 2, 'center');
  }
  for (const p of portals) {
    if (portalHidden(p)) continue;
    const shut = GATES[p.key] && GATES[p.key]();
    const lab = (p.side === 'l' ? '< ' : '') + p.label + (p.side === 'r' ? ' >' : '') + (shut ? ' (SHUT)' : '');
    const bob = Math.round(Math.sin(T * 2.5 + p.x) * 1.5);
    text(ctx, lab, wx(p.x), wy(p.y - 52) + bob, shut ? '#94b0c2' : p.door ? '#ffcd75' : '#9fe8ff', 1, 'center');
  }
  if (P.hint && P.ko <= 0) text(ctx, (isTouch ? 'PUSH UP: ' : 'UP: ') + P.hint.label, wx(P.x), wy(P.y - 40), '#a7f070', 1, 'center');
  for (const m of mobs) {
    const d = m.d;
    if (m.boss) continue;
    const top = d.ai === 'float' ? m.y - m.h / 2 : m.y - m.h;
    if (m.state === 'tell') text(ctx, '!', wx(m.x), wy(top) - 10, '#ffcd75', 1, 'center');
    if (!m.dead && (m.hp < m.mhp || d.rare)) {
      const bw = d.rare ? 34 : 18, bx = Math.round(wx(m.x) - bw / 2), byy = Math.round(wy(top) - 5);
      ctx.fillStyle = '#1a1c2c'; ctx.fillRect(bx - 1, byy - 1, bw + 2, 4);
      ctx.fillStyle = '#b13e53'; ctx.fillRect(bx, byy, bw, 2);
      ctx.fillStyle = '#38b764'; ctx.fillRect(bx, byy, Math.round(bw * m.hp / m.mhp), 2);
      if (d.rare) text(ctx, d.name + '  LV ' + d.lvl, wx(m.x), byy - 8, '#ff77a8', 1, 'center');
    }
  }
  const COLS = { hit: '#ef7d57', crit: '#ffcd75', hurt: '#b26ef0', miss: '#94b0c2', coin: '#ffcd75', heal: '#a7f070', mana: '#73eff7', xp: '#fff6c9', mark: '#e43b44' };
  for (const nn of nums) {
    const a = nn.t > 0.7 ? (1 - nn.t) / 0.3 : 1, y = nn.y - nn.t * 22;
    ctx.globalAlpha = clamp(a, 0, 1);
    const sc = nn.kind === 'crit' ? 3 : nn.kind === 'coin' || nn.kind === 'miss' || nn.kind === 'xp' || nn.kind === 'mark' ? 1 : 2;
    text(ctx, nn.v, wx(nn.x), wy(y), COLS[nn.kind], sc, 'center');
  }
  ctx.globalAlpha = 1;
}
function drawStart() {
  ctx.fillStyle = 'rgba(14,10,26,0.78)'; ctx.fillRect(0, 0, HW, HH);
  text(ctx, 'LANTERNS OF VAEL', HW / 2, 40, '#ffcd75', 3, 'center');
  text(ctx, 'FLOOR 1: THORNMERE', HW / 2, 62, '#73eff7', 1, 'center');
  const lines = isTouch
    ? ['LEFT PAD: MOVE. PUSH UP TO CLIMB, TALK OR USE A DOOR.', 'JUMP, ATK, AND THREE SKILL BUTTONS ON THE RIGHT.', 'TAP THE HOTBAR AT THE BOTTOM TO USE ITEMS.', 'MENU (TOP LEFT): BAG, SKILLS, STATS, QUESTS, SAVE.']
    : ['ARROWS: MOVE. UP: CLIMB, TALK, USE A DOOR.', 'SPACE: JUMP. Z: ATTACK. A S D: SKILLS. 1 2 3: ITEMS.', 'I: BAG. K: SKILLS. C: STATS. Q: QUESTS. B: BESTIARY.', 'ESC: MENU, SAVE CODES AND SETTINGS.'];
  lines.forEach((l, i) => text(ctx, l, HW / 2, 92 + i * 12, '#f4f4f4', 1, 'center'));
  text(ctx, S.lvl > 1 || S.map !== 'd1' ? 'WELCOME BACK: LEVEL ' + S.lvl + ', ' + MAPS[S.map].name.toUpperCase() : 'A NEW CLIMB BEGINS', HW / 2, 154, '#a7f070', 1, 'center');
  if (Math.floor(performance.now() / 500) % 2 === 0) text(ctx, isTouch ? 'TAP TO START' : 'PRESS ANY KEY TO START', HW / 2, 176, '#ffcd75', 1, 'center');
}

// optional overlay: this session's play time, EXP per minute over the last five minutes, time to the next level
function fmtDur(sec) { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec % 60; return h ? h + 'h ' + String(m).padStart(2, '0') + 'm' : m + 'm ' + String(s).padStart(2, '0') + 's'; }
function sessionRate() {
  const win = Math.min(300, SESSION.t), from = SESSION.t - 300;
  while (SESSION.xp.length && SESSION.xp[0][0] < from) SESSION.xp.shift();
  const sum = SESSION.xp.reduce((a, e) => a + e[1], 0);
  return win > 20 ? sum / win * 60 : 0;
}
function drawSessionOverlay() {
  const rate = sessionRate(), left = need(S.lvl) - S.xp;
  const gr = rateOf(SESSION.glim = SESSION.glim || []), dr = rateOf(SESSION.drops = SESSION.drops || []);
  const lines = [['SESSION', fmtDur(SESSION.t)], ['EXP/MIN', rate ? fmt(Math.round(rate)) : '-'], ['TO LEVEL', rate ? fmtDur(left / rate * 60) : '-'], ['GLIM/MIN', gr ? fmt(Math.round(gr)) : '-'], ['DROPS/MIN', dr ? dr.toFixed(1) : '-']];
  const x = 4, y = 74, w = 92, hgt = lines.length * 9 + 5;
  box(x, y, w, hgt, 'rgba(26,28,44,0.7)', '#566c86');
  lines.forEach(([a, b], i) => { text(ctx, a, x + 4, y + 4 + i * 9, '#94b0c2', 1, 'left', null); text(ctx, b, x + w - 4, y + 4 + i * 9, '#f4f4f4', 1, 'right', null); });
}

// =====================================================================
//  panels: dialogue, shops, bag, skills, stats, quests, bestiary, travel, menu
// =====================================================================
const UIROOT = document.getElementById('ui'), UITITLE = document.getElementById('ui-title'), UIBODY = document.getElementById('ui-body');
let currentPanel = null, panelOpts = {};
const panelOpen = () => !!currentPanel;
document.getElementById('ui-x').addEventListener('click', () => closePanel());
UIROOT.addEventListener('pointerdown', e => { if (e.target === UIROOT) closePanel(); });
function closePanel() { currentPanel = null; UIROOT.classList.add('hidden'); for (const k in kHeld) kHeld[k] = false; for (const k in tHeld) tHeld[k] = false; if (typeof gHeld !== 'undefined') for (const k in gHeld) gHeld[k] = false; refreshTouchSkills(); save(); }
function openPanel(name, opts = {}) {
  if (screen !== 'play') return;
  currentPanel = name; panelOpts = opts; UIROOT.classList.remove('hidden');
  renderPanel(); sfx.click();
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function h(tag, attrs, html) { return `<${tag} ${attrs || ''}>${html || ''}</${tag}>`; }
function btn(label, act, cls) { return `<button class="b ${cls || ''}" data-act="${esc(act)}">${esc(label)}</button>`; }
function iconImg(id) { return `<img class="ic" src="${itemIconURL(idef(id))}" alt="">`; }
const ACTIONS = {};
UIBODY.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const [fn, ...args] = b.dataset.act.split('|');
  if (ACTIONS[fn]) { sfx.click(); ACTIONS[fn](...args); }
});
function renderPanel() {
  const fn = PANELS[currentPanel];
  if (!fn) return closePanel();
  const out = fn(panelOpts);
  UITITLE.textContent = out.title; UIBODY.innerHTML = out.body;
  UIBODY.scrollTop = panelOpts.keepScroll ? UIBODY.scrollTop : 0;
}
function rerender() { const top = UIBODY.scrollTop; renderPanel(); UIBODY.scrollTop = top; }
function tabs(list, cur, act) { return h('div', 'class="tabs"', list.map(([k, l]) => `<button class="tab ${k === cur ? 'on' : ''}" data-act="${act}|${k}">${esc(l)}</button>`).join('')); }

// ---------------------------------------------------------------- dialogue
// until the weapon masters' quests arrive (beta phase 4), meeting any of them teaches the second weapon slot
function openDialog(npcId) { questTalk(npcId); openPanel('dialog', { npc: npcId }); }
const PANELS = {};
PANELS.dialog = o => {
  const n = NPCS[o.npc];
  let body = '';
  if (o.quest) {
    const q = QUESTS[o.quest];
    if (o.mode === 'offer') {
      body += h('p', 'class="say"', esc(q.text));
      body += h('div', 'class="goals"', '<b>Goal</b>' + q.goal.map(g => h('div', '', esc(g.label || goalLabelPlain(g)))).join('') + '<b>Reward</b>' + h('div', '', esc(rewardText(q))));
      body += h('div', 'class="row"', btn('Accept', 'accept|' + q.id, 'go') + btn('Not now', 'talk|' + o.npc));
    } else if (o.mode === 'done') {
      body += h('p', 'class="say"', esc(q.done)) + h('div', 'class="goals"', '<b>Reward</b>' + h('div', '', esc(rewardText(q))));
      body += h('div', 'class="row"', btn('Hand in', 'turnin|' + q.id, 'go'));
    } else {
      body += h('p', 'class="say"', esc(q.text)) + h('div', 'class="goals"', q.goal.map((g, i) => h('div', goalMet(q, g, i) ? 'class="ok"' : '', esc(goalText(q, g, i)))).join(''));
      body += h('div', 'class="row"', btn('Back', 'talk|' + o.npc));
    }
    return { title: n.name, body };
  }
  if (o.say) body += h('p', 'class="say"', esc(o.say));
  else body += h('p', 'class="say"', esc(npcLine(o.npc)));
  const opts = [];
  for (const id in QUESTS) { const q = QUESTS[id]; if (q.to === o.npc && questComplete(q)) opts.push(btn('★ Hand in: ' + q.name, 'qdone|' + id, 'go')); }
  for (const id in QUESTS) { const q = QUESTS[id]; if (q.giver === o.npc && questAvailable(q)) opts.push(btn('! ' + q.name, 'qoffer|' + id, 'warm')); }
  for (const id in QUESTS) { const q = QUESTS[id]; if ((q.giver === o.npc || q.to === o.npc) && questActive(id) && !questComplete(q)) opts.push(btn('… ' + q.name, 'qview|' + id)); }
  if (n.shop) opts.push(btn('Shop', 'shop|' + o.npc));
  if (n.craft) opts.push(btn('Craft at the ' + STATIONS[n.craft].name.toLowerCase(), 'crafting|' + n.craft, 'warm'));
  if (n.companions && questActiveOrDone('n3')) opts.push(btn('Companions', 'p|companions', 'warm'));
  if (n.tokens && S.flags.trialDone) opts.push(btn('Trial Token counter (' + countItem('trial_token') + ')', 'p|tokens'));
  if (n.bazaar) opts.push(btn('Browse the Bazaar', 'shop|' + o.npc));
  if (o.npc === 'odile' && S.flags.bridgeBurnt && !S.flags.bridgeMended) opts.push(btn('The bridge to Driftwood burnt…', 'mend'));
  opts.push(btn('Goodbye', 'close'));
  body += h('div', 'class="opts"', opts.join(''));
  return { title: n.name + (n.role ? ' · ' + n.role : ''), body };
};
function npcLine(id) {
  const n = NPCS[id];
  if (n.master) {
    const lore = { ysolde: 'Every floor has a warden. That much I remember. Built by the same hands that lit the lanterns.', sorrel: 'The Hush is not weather. It is something forgetting us, a little at a time.', rue: 'The first climbers lit these lanterns. They climbed, and they lit, and they did not come back down.', nell: 'Something below is listening. You can hear it in the docks at low tide, if you are very quiet.' }[id];
    if (questActive('m5')) return lore;
  }
  return n.lines[Math.floor((T * 0.3) % n.lines.length)];
}
function goalLabelPlain(g) {
  if (g.kill) return 'Defeat ' + g.n + ' ' + MON[g.kill].name + (g.n > 1 ? 's' : '');
  if (g.item) return 'Collect ' + g.n + ' ' + idef(g.item).name;
  if (g.talk) return 'Speak to ' + NPCS[g.talk].name;
  if (g.boss) return 'Defeat ' + MON[g.boss].name;
  return '';
}
function rewardText(q) {
  const r = q.reward, parts = [];
  const xp = Math.round((r.xpf || 0) * QUEST_XP * need(q.lvl)); if (xp) parts.push(fmt(xp) + ' EXP');
  if (r.glim) parts.push(fmt(r.glim) + ' glim');
  if (r.items) for (const [it, n] of r.items) parts.push((n > 1 ? n + ' × ' : '') + idef(it).name);
  if (r.classWeapon !== undefined) parts.push('a weapon for your class');
  return parts.join(', ') || 'Thanks';
}
ACTIONS.close = () => closePanel();
ACTIONS.talk = id => { panelOpts = { npc: id }; renderPanel(); };
ACTIONS.qoffer = id => { panelOpts = { npc: panelOpts.npc, quest: id, mode: 'offer' }; renderPanel(); };
ACTIONS.qview = id => { panelOpts = { npc: panelOpts.npc, quest: id, mode: 'view' }; renderPanel(); };
ACTIONS.qdone = id => { panelOpts = { npc: panelOpts.npc, quest: id, mode: 'done' }; renderPanel(); };
ACTIONS.accept = id => { acceptQuest(id); panelOpts = { npc: panelOpts.npc }; renderPanel(); };
ACTIONS.turnin = id => { turnIn(id); panelOpts = { npc: panelOpts.npc }; renderPanel(); };
ACTIONS.aboutclass = c => { panelOpts = { npc: panelOpts.npc, say: CLASSES[c].blurb + ' Come back at level 8 if you want to train with me.' }; renderPanel(); };
ACTIONS.askclass = c => { const C = CLASSES[c]; UIBODY.innerHTML = h('p', 'class="say"', esc(C.blurb)) + h('p', 'class="note"', esc('Becoming a ' + C.name + ' is permanent. You keep your level and items, and your stats are rebuilt for the class. You get a starter weapon and skill points to spend.')) + h('div', 'class="row"', btn('Become a ' + C.name, 'doclass|' + c, 'go') + btn('Not yet', 'talk|' + panelOpts.npc)); };
ACTIONS.doclass = c => { advanceClass(c); panelOpts = { npc: panelOpts.npc, say: 'Welcome. Spend your skill points, then put your favourite skills on the three shortcuts.' }; renderPanel(); };
ACTIONS.reset = () => { resetBuild(); panelOpts = { npc: panelOpts.npc, say: 'Done. Your stat points are back. Spend them wisely this time.' }; renderPanel(); };
ACTIONS.mend = () => { if (S.glim >= 300) { S.glim -= 300; S.flags.bridgeMended = true; panelOpts = { npc: 'odile', say: 'Three hundred glim and a crew of rope-makers. The bridge is mended: you can cross back to Driftwood Isle whenever you like.' }; } else panelOpts = { npc: 'odile', say: 'I can have it mended, but rope-makers cost 300 glim. Come back when you have it.' }; renderPanel(); };
ACTIONS.shop = id => openPanel('shop', { npc: id, tab: 'buy' });

// ---------------------------------------------------------------- shop
function bazaarStock() {
  const hour = Math.floor(S.playTime / 3600);
  if (!S.bazaar || S.bazaar.hour !== hour) {
    const L = S.lvl, tier = clamp(Math.floor(L / 5), 1, 4), stock = [];
    for (let i = 0; i < 5; i++) {
      const grade = Math.random() < 0.3 ? 'rare' : 'fine';
      const id = Math.random() < 0.35 && L >= 5 ? pick(WTYPE_ORDER) + '_' + [20, 15, 10, 5].find(l => l <= L) : pick(['hat', 'top', 'bottom', 'shoes', 'gloves']) + '_' + tier;
      stock.push({ id, grade, item: mkEquip(id, grade) });
    }
    stock.push({ id: 'scroll_steady' }); if (Math.random() < 0.5) stock.push({ id: 'lantern_tonic' });
    // now and then, a skillbook
    if (Math.random() < BAZAAR_BOOK_CHANCE) { const c = BOOKS.filter(id => !skRaw(id)); if (c.length) stock.push({ id: 'book_' + pick(c), price: 1500 }); }
    S.bazaar = { hour, stock };
  }
  return S.bazaar.stock;
}
const priceOf = (e) => { const d = idef(e.id); if (e.price) return e.price; return Math.round((d.price || 500) * (e.grade === 'rare' ? 3 : e.grade === 'fine' ? 1.6 : 1) * (NPCS[panelOpts.npc] && NPCS[panelOpts.npc].bazaar && !EQUIP[e.id] ? 1.2 : 1)); };
PANELS.shop = o => {
  const n = NPCS[o.npc];
  let body = tabs([['buy', 'Buy'], ['sell', 'Sell']], o.tab, 'shoptab') + h('div', 'class="money"', fmt(S.glim) + ' glim');
  if (o.tab === 'buy') {
    const stock = n.bazaar ? bazaarStock().map((e, i) => Object.assign({ idx: i }, e)) : n.shop.map(id => ({ id }));
    if (n.bazaar) body += h('p', 'class="note"', 'New stock every hour of play.');
    body += h('div', 'class="list"', stock.map(e => {
      const d = idef(e.id), price = priceOf(e), eqp = EQUIP[e.id];
      const info = eqp ? equipLine(e.item || { att: d.att || 0, def: d.def || 0, slots: d.slots, grade: e.grade || 'plain' }, d) : (d.desc || '');
      const sold = e.sold;
      return h('div', 'class="it ' + (e.grade || '') + '"', iconImg(e.id) + h('div', 'class="nm"', h('b', '', esc((e.grade === 'rare' ? 'Rare ' : e.grade === 'fine' ? 'Fine ' : '') + d.name)) + h('small', '', esc(info))) +
        (sold ? h('span', 'class="note"', 'Sold') : btn(fmt(price) + 'g', (n.bazaar ? 'bbuy|' + e.idx : 'buy|' + e.id), S.glim >= price ? 'go' : 'off')));
    }).join(''));
  } else {
    const rows = [];
    for (const it of S.inv.equip) rows.push(h('div', 'class="it ' + it.grade + '"', iconImg(it.id) + h('div', 'class="nm"', h('b', '', esc(idef(it.id).name)) + h('small', '', esc(equipLine(it, EQUIP[it.id])))) + btn(sellValue(it.id, it) + 'g', 'sellq|' + it.uid)));
    for (const bag of [S.inv.use, S.inv.etc]) for (const id in bag) { const v = sellValue(id); if (!v) continue; rows.push(h('div', 'class="it"', iconImg(id) + h('div', 'class="nm"', h('b', '', esc(idef(id).name + ' × ' + bag[id])) + h('small', '', v + 'g each')) + btn('Sell 1', 'sell1|' + id) + btn('All', 'sellall|' + id))); }
    body += h('div', 'class="list"', rows.join('') || h('p', 'class="note"', 'Nothing to sell.'));
  }
  return { title: n.name + ' · Shop', body };
};
function equipLine(it, d) {
  const bits = [];
  if (d.relic && relicType(it.id) && MON[relicType(it.id)]) { const g = relicGear(it); return ['Legendary relic', 'Lv ' + d.lvl, 'Att ' + g.att, 'Def ' + g.def, 'HP +' + (g.hp + (it.hpUp || 0)), 'Main stat +' + g.extra, (S.lvl < g.ceiling ? 'Grows to level ' + g.ceiling : 'Peaked at level ' + g.ceiling), 'Slots ' + it.slots + (it.up ? ' (+' + it.up + ')' : '')].join(' · '); }
  if (d.lvl) bits.push('Lv ' + d.lvl);
  bits.push(d.slot === 'weapon' ? WTYPES[wtypeOf({ id: it.id })].name : SLOT_NAMES[d.slot]);
  if (it.att) bits.push('Att ' + it.att); if (it.def) bits.push('Def ' + it.def);
  if (d.hp || it.hpUp) bits.push('HP +' + ((d.hp || 0) + (it.hpUp || 0))); if (d.mp) bits.push('MP +' + d.mp); if (d.speed) bits.push('Speed +' + d.speed); if (d.crit) bits.push('Crit +' + d.crit + '%'); if (d.jump) bits.push('Jump +');
  if (it.extra) bits.push('Main stat +' + it.extra);
  if (d.relic) bits.unshift('Ultra rare relic');
  if (it.bonus) for (const k in it.bonus) bits.push(k[0].toUpperCase() + k.slice(1) + ' +' + it.bonus[k]);
  bits.push('Slots ' + it.slots + (it.up ? ' (+' + it.up + ')' : ''));
  return bits.join(' · ');
}
ACTIONS.shoptab = t => { panelOpts.tab = t; renderPanel(); };
ACTIONS.buy = id => { const price = priceOf({ id }); if (S.glim < price) return toast('NOT ENOUGH GLIM', '#ff77a8'); S.glim -= price; addItem(id, 1); sfx.coin(); rerender(); };
ACTIONS.bbuy = i => { const e = S.bazaar.stock[+i]; if (!e || e.sold) return; const price = priceOf(e); if (S.glim < price) return toast('NOT ENOUGH GLIM', '#ff77a8'); S.glim -= price; e.sold = true; if (e.item) { S.inv.equip.push(e.item); log('+' + idef(e.id).name, '#a7f070'); } else addItem(e.id, 1); sfx.coin(); rerender(); };
ACTIONS.sellq = uid => { const k = S.inv.equip.findIndex(e => e.uid === uid); if (k < 0) return; const it = S.inv.equip[k]; S.glim += sellValue(it.id, it); S.inv.equip.splice(k, 1); sfx.coin(); rerender(); };
ACTIONS.sell1 = id => { if (!countItem(id)) return; S.glim += sellValue(id); removeItem(id, 1); sfx.coin(); rerender(); };
ACTIONS.sellall = id => { const n = countItem(id); S.glim += sellValue(id) * n; removeItem(id, n); sfx.coin(); rerender(); };

// ---------------------------------------------------------------- bag
PANELS.inventory = o => {
  const tab = o.tab || 'equip';
  let body = '';
  if (o.scroll) {
    const d = ITEMS[o.scroll];
    body += h('p', 'class="note"', esc('Choose an item for the ' + d.name + '. ' + d.desc));
    const all = Object.values(S.worn).filter(Boolean).concat(S.spare ? [S.spare] : [], S.inv.equip);
    body += h('div', 'class="list"', all.map(it => h('div', 'class="it ' + it.grade + '"', iconImg(it.id) + h('div', 'class="nm"', h('b', '', esc(idef(it.id).name + (Object.values(S.worn).includes(it) ? ' (worn)' : ''))) + h('small', '', esc(equipLine(it, EQUIP[it.id])))) + btn(d.slate ? 'Restore' : 'Inscribe', 'inscribe|' + o.scroll + '|' + it.uid, (d.slate ? it.used : it.slots) ? 'go' : 'off'))).join(''));
    body += h('div', 'class="row"', btn('Cancel', 'invtab|use'));
    return { title: 'Inscribe', body };
  }
  if ((S.wslots || 1) >= 2) body += h('div', 'class="row"', h('span', 'class="note"', esc('Slot 2: ' + (S.spare ? idef(S.spare.id).name + ' (' + WTYPES[wtypeOf(S.spare)].name + ')' : 'empty'))) + (S.spare ? btn('Swap', 'invswap', 'go') + btn('Remove', 'unspare') : ''));
  body += h('div', 'class="worn"', SLOT_ORDER.map(sl => { const it = S.worn[sl]; return h('div', 'class="slot ' + (it ? it.grade : '') + '"', h('small', '', SLOT_NAMES[sl]) + (it ? iconImg(it.id) + h('span', '', esc(idef(it.id).name)) + (sl !== 'weapon' ? btn('Remove', 'unwear|' + sl) : '') : h('span', 'class="note"', 'Empty'))); }).join(''));
  body += tabs([['equip', 'Equipment'], ['use', 'Use'], ['etc', 'Materials']], tab, 'invtab');
  const rows = [];
  if (tab === 'equip') {
    for (const it of S.inv.equip) { const d = EQUIP[it.id], ok = canWear(it); rows.push(h('div', 'class="it ' + it.grade + '"', iconImg(it.id) + h('div', 'class="nm"', h('b', '', esc((it.grade === 'relic' ? '✦ ' : it.grade === 'rare' ? 'Rare ' : it.grade === 'fine' ? 'Fine ' : '') + d.name)) + h('small', '', esc(equipLine(it, d) + compareLine(it)))) + btn('Equip', 'wear|' + it.uid, ok ? 'go' : 'off') + (d.slot === 'weapon' && (S.wslots || 1) >= 2 ? btn('Slot 2', 'spare|' + it.uid, ok ? '' : 'off') : ''))); }
  } else if (tab === 'use') {
    for (const id in S.inv.use) { const d = ITEMS[id]; rows.push(h('div', 'class="it"', iconImg(id) + h('div', 'class="nm"', h('b', '', esc(d.name + ' × ' + S.inv.use[id])) + h('small', '', esc(d.desc || ''))) + btn(d.scroll || d.slate ? 'Inscribe' : 'Use', 'use|' + id) + (d.scroll || d.slate ? '' : btn('Shortcut', 'p|keys|it:' + id)))); }
  } else {
    for (const id in S.inv.etc) { const d = ITEMS[id]; rows.push(h('div', 'class="it"', iconImg(id) + h('div', 'class="nm"', h('b', '', esc(d.name + ' × ' + S.inv.etc[id])) + h('small', '', d.quest ? 'Quest item' : 'Sells for ' + sellValue(id) + 'g at any shop')))); }
  }
  body += h('div', 'class="list"', rows.join('') || h('p', 'class="note"', 'Empty.'));
  if (tab === 'use') body += h('p', 'class="note"', 'Tap Shortcut to put an item on any button or the hotbar.');
  return { title: 'Bag · ' + fmt(S.glim) + ' glim', body };
};
function compareLine(it) {
  const d = EQUIP[it.id], cur = S.worn[d.slot]; if (!cur) return '';
  const da = (it.att || 0) - (cur.att || 0), dd = (it.def || 0) - (cur.def || 0), bits = [];
  if (da) bits.push((da > 0 ? '▲' : '▼') + ' att ' + Math.abs(da)); if (dd) bits.push((dd > 0 ? '▲' : '▼') + ' def ' + Math.abs(dd));
  return bits.length ? '  (' + bits.join(', ') + ' vs worn)' : '';
}
ACTIONS.invtab = t => { panelOpts = { tab: t }; renderPanel(); };
ACTIONS.wear = uid => { wear(uid); rerender(); };
ACTIONS.spare = uid => { wearSpare(uid); refreshTouchSkills(); rerender(); };
ACTIONS.unspare = () => { unwearSpare(); refreshTouchSkills(); rerender(); };
ACTIONS.invswap = () => { closePanel(); swapWeapon(); };
ACTIONS.unwear = sl => { unwear(sl); rerender(); };
ACTIONS.use = id => { const d = ITEMS[id]; if (d.scroll || d.slate) { panelOpts = { scroll: id }; renderPanel(); return; } if (d.recall) { closePanel(); useItem(id); return; } useItem(id); rerender(); };
ACTIONS.inscribe = (sc, uid) => { applyScroll(sc, uid); panelOpts = countItem(sc) ? { scroll: sc } : { tab: 'use' }; renderPanel(); };

// ---------------------------------------------------------------- skills
PANELS.skills = o => {
  // one tab per weapon (the one in your hand first) and one for the universal passives
  const tabsList = WTYPE_ORDER.map(t => [t, WTYPES[t].short]).concat([['uni', 'ANY']]);
  const tab = (o && o.tab) || curW();
  const list = BOOKS.filter(id => tab === 'uni' ? SKILLS[id].universal : SKILLS[id].w === tab);
  let body = tabs(tabsList, tab, 'sktab');
  body += h('p', 'class="money"', esc(fmt(S.glim) + ' glim. ' + (tab === 'uni' ? 'Universal passives work with every weapon.' : WTYPES[tab].name + ' skills work while you hold it; its buff lasts after you swap.')));
  body += h('div', 'class="list"', list.map(id => {
    const sk = SKILLS[id], lv = skRaw(id), maxed = lv >= sk.max, has = countItem('book_' + id);
    let cost = '';
    if (!lv) { const src = bookSources(id); cost = h('small', 'class="needs"', esc(has ? 'You have its skillbook.' : 'From its skillbook: ' + (src.length ? src.join(', ') : 'a boss, or the bazaar') + '. For now Odile in Kettle Cross also lends every book.')); }
    else if (!maxed) {
      const c = trainCost(id, lv + 1);
      cost = h('small', 'class="needs"', esc('Rank ' + (lv + 1) + ' (about ' + (c.minutes || '?') + ' min of grinding): ' + fmt(c.glim) + 'g') + c.mats.map(([m, n]) => ' · ' + h('span', countItem(m) >= n ? '' : 'class="short"', esc(n + ' ' + idef(m).name + ' (' + countItem(m) + ')'))).join('') + (c.pages ? ' · ' + h('span', pagesHave(id) >= c.pages ? '' : 'class="short"', esc(c.pages + ' page' + (c.pages > 1 ? 's' : '') + ' (' + pagesHave(id) + ')')) : ''));
    }
    const up = lv >= 1 && lv < 5 ? ' Rank 5: ' + RANK5[sk.role] : lv >= 5 && lv < 10 ? ' Rank 10: ' + RANK10[sk.role] : '';
    const tag = sk.role === 'universal' ? 'passive' : ROLES[sk.role].name.toLowerCase() + (sk.bkind ? ' · ' + sk.bkind : '') + (sk.apply ? ' · ' + FX_NAME[sk.apply] : '') + (sk.cash ? ' · vs ' + FX_NAME[sk.cash] : '');
    const sc = sk.kind !== 'passive' && lv ? btn('Shortcut', 'p|keys|sk:' + id) : '';
    return h('div', 'class="it sk"', h('span', 'class="kind" style="background:' + SKILL_COL[sk.kind] + '"', skillAbbr(id)) +
      h('div', 'class="nm"', h('b', '', esc(sk.name) + ' <em>' + lv + '/' + sk.max + '</em> ' + h('em', 'class="tag"', esc(tag))) +
        h('small', '', esc(sk.desc(Math.max(1, lv)) + (sk.mp ? ' MP ' + sk.mp(Math.max(1, lv)) + '.' : '') + up)) + cost) +
      (!lv && has ? btn('Read', 'use|book_' + id, 'go') : '') + (lv && !maxed ? btn('Train', 'train|' + id, canTrain(id) ? 'go' : 'off') : '') + sc);
  }).join(''));
  body += h('p', 'class="note"', 'Set up on one weapon, pay off on another: openers apply an effect, finishers hit far harder against it, and switching weapons within 3 seconds adds a chain bonus. One buff of each kind (Offence, Defence, Utility) at a time.');
  return { title: 'Skills', body };
};
ACTIONS.sktab = t => { panelOpts = { tab: t }; renderPanel(); };
const RANK5 = { main: '+1 target.', area: '+1 target.', opener: 'its effect lasts 30% longer.', finisher: 'casts 0.2s faster.', movement: '20% further.', buff: '30s longer.', mastery: '5% more damage.', universal: '' };
const RANK10 = { main: '+1 more target, or an extra shot.', area: 'adds its own effect.', opener: 'one more target.', finisher: 'a bigger payoff.', movement: 'applies its weapon\'s effect on the way.', buff: 'a small extra.', mastery: 'its quirk doubles.', universal: '' };
ACTIONS.train = id => { if (!trainSkill(id)) { const c = trainCost(id, skRaw(id) + 1); toast(S.glim < c.glim ? 'NOT ENOUGH GLIM' : 'NOT ENOUGH MATERIALS', '#ff77a8'); return; } toast(SKILLS[id].name.toUpperCase() + ' RANK ' + skRaw(id), '#73eff7'); rerender(); };
// the shortcuts panel: tap a shortcut to change it, or arrive with something to place
PANELS.keys = () => {
  const pick = panelOpts.pick, slot = panelOpts.slot;
  let body = '';
  if (pick) body += h('p', 'class="say"', esc('Where should ' + bindLabel(pick) + ' go? Tap a shortcut.'));
  else if (slot) body += h('p', 'class="say"', esc('Choose what goes on ' + KEY_NAMES[slot][0] + '.'));
  else body += h('p', 'class="note"', 'Every shortcut can hold a skill or an item. The attack button can hold a skill too.');
  body += h('div', 'class="list"', KEY_SLOTS.map(k => {
    const v = S.binds[k], nm = KEY_NAMES[k];
    const ok = !(pick && k === 'atk' && pick.startsWith('it:'));
    return h('div', 'class="it' + (slot === k ? ' sel' : '') + '"', h('div', 'class="nm"', h('b', '', esc(nm[0]) + (isTouch ? '' : ' <em>' + nm[1] + '</em>')) + h('small', '', esc(bindLabel(v) || 'Empty'))) +
      (pick ? (ok ? btn('Put here', 'bindset|' + k + '|' + pick, 'go') : '') : btn('Change', 'bindpick|' + k) + (v && k !== 'atk' ? btn('Clear', 'bindset|' + k + '|') : ''))
    );
  }).join(''));
  if (slot && !pick) {
    const opts = [];
    opts.push('basic');
    for (const id of skillsOf(S.cls)) if (skLv(id) && SKILLS[id].kind !== 'passive' && (!SKILLS[id].w || SKILLS[id].w === curW())) opts.push('sk:' + id);
    if (slot !== 'atk') for (const id in S.inv.use) { const d = ITEMS[id]; if (!d.scroll && !d.slate) opts.push('it:' + id); }
    body += h('p', 'class="note"', 'Choose:');
    body += h('div', 'class="list"', opts.map(o => h('div', 'class="it"', (o.startsWith('it:') ? iconImg(o.slice(3)) : o.startsWith('sk:') ? h('span', 'class="kind" style="background:' + SKILL_COL[SKILLS[o.slice(3)].kind] + '"', skillAbbr(o.slice(3))) : '') + h('div', 'class="nm"', h('b', '', esc(bindLabel(o)))) + btn('Use', 'bindset|' + slot + '|' + o, 'go'))).join('') || h('p', 'class="note"', 'Nothing to put here yet.'));
  }
  return { title: 'Shortcuts', body };
};
ACTIONS.bindpick = k => { panelOpts = { slot: k }; renderPanel(); };
ACTIONS.bindset = (k, v) => { setBind(k, v || null); panelOpts = {}; refreshTouchSkills(); renderPanel(); };
function iconURL(id) { return itemIconURL(idef(id)); }
function refreshTouchSkills() {
  const sw = document.getElementById('b-swap');
  if (sw && S) { const lab = (S.wslots || 1) >= 2 && S.spare ? WTYPES[wtypeOf(S.spare)].short.slice(0, 6) : 'SWAP'; if (sw.textContent !== lab) sw.textContent = lab; sw.classList.toggle('off', !((S.wslots || 1) >= 2 && S.spare)); }
  for (const k of ['atk', 'sk1', 'sk2', 'sk3', 'sk4', 'sk5']) {
    const b = document.getElementById('b-' + k), v = S && S.binds && S.binds[k];
    if (!b) continue;
    const key = v || '';
    if (b.dataset.v === key + '|' + (v && v.startsWith('it:') ? countItem(v.slice(3)) : '')) continue;
    b.dataset.v = key + '|' + (v && v.startsWith('it:') ? countItem(v.slice(3)) : '');
    if (!v) { b.textContent = '+'; b.style.borderColor = ''; }
    else if (v === 'basic') { b.textContent = 'ATK'; b.style.borderColor = ''; }
    else if (v.startsWith('sk:')) { const id = v.slice(3); b.textContent = SKILLS[id] ? skillAbbr(id) : '?'; b.style.borderColor = SKILLS[id] ? SKILL_COL[SKILLS[id].kind] : ''; }
    else { const id = v.slice(3); b.innerHTML = '<img src="' + iconURL(id) + '" style="width:60%;image-rendering:pixelated"><small>' + countItem(id) + '</small>'; b.style.borderColor = '#ffcd75'; }
  }
}

// ---------------------------------------------------------------- stats
PANELS.stats = () => {
  const st = ST;
  let body = h('p', 'class="money"', esc('Level ' + S.lvl + ' · Every stat helps every weapon. Holding: ' + WT().name + '.'));
  body += h('div', 'class="list"', STAT_KEYS.map(k => h('div', 'class="it"', h('div', 'class="nm"', h('b', '', STAT_NAMES[k] + ' ' + S.ap[k]) + h('small', '', statEffect(k, S.ap[k]))) + (S.apFree > 0 ? btn('+', 'ap|' + k, 'go') : ''))).join(''));
  body += h('div', 'class="row"', btn(S.autoAP ? 'Auto-assign: ON' : 'Auto-assign: OFF', 'autoap', S.autoAP ? 'on' : '') + (S.apFree ? h('span', 'class="note"', S.apFree + ' points to place') : ''));
  const lo = Math.round(st.maxHit * 0.8), hi = Math.round(st.maxHit);
  body += h('div', 'class="grid"', [['Damage', lo + ' – ' + hi], ['Weapon attack', st.att], ['Defence', st.def], ['Max HP', st.mhp], ['Max MP', st.mmp], ['Critical', Math.round(st.crit) + '% for ' + Math.round(st.critDmg * 100) + '%'], ['Speed', '+' + st.speed], ['Dodge', st.dodge.toFixed(1) + '%'], ['Accuracy', Math.round(st.acc)], ['HP recovery', st.hpRegen.toFixed(1) + '/s'], ['MP recovery', st.mpRegen.toFixed(1) + '/s'], ['Play time', Math.floor(S.playTime / 3600) + 'h ' + Math.floor(S.playTime / 60 % 60) + 'm'], ['Knock-outs', S.deaths]].map(([a, b]) => h('div', '', h('small', '', a) + h('b', '', esc(String(b))))).join(''));
  return { title: 'Stats', body };
};
ACTIONS.ap = k => { if (S.apFree <= 0) return; S.ap[k]++; S.apFree--; recalc(); rerender(); };
ACTIONS.autoap = () => { S.autoAP = !S.autoAP; if (S.autoAP) { S.ap = autoStats(S.cls, S.lvl); S.apFree = 0; recalc(); } rerender(); };

// ---------------------------------------------------------------- quests
PANELS.quests = o => {
  const tab = o.tab || 'active';
  let body = tabs([['active', 'Active'], ['open', 'Available'], ['done', 'Done']], tab, 'qtab');
  let ids = Object.keys(QUESTS);
  if (tab === 'active') ids = ids.filter(id => questActive(id));
  else if (tab === 'done') ids = ids.filter(id => questDone(id));
  else ids = ids.filter(id => questAvailable(QUESTS[id]));
  ids.sort((a, b) => (QUESTS[b].main ? 1 : 0) - (QUESTS[a].main ? 1 : 0) || QUESTS[a].lvl - QUESTS[b].lvl);
  body += h('div', 'class="list"', ids.map(id => {
    const q = QUESTS[id], giver = NPCS[q.giver], where = Object.keys(MAPS).find(m => (MAPS[m].npcs || []).some(([n]) => n === (tab === 'active' && questComplete(q) ? q.to : q.giver)));
    const lines = tab === 'active' ? q.goal.map((g, i) => h('div', goalMet(q, g, i) ? 'class="ok"' : '', esc(goalText(q, g, i)))).join('') + (questComplete(q) ? h('div', 'class="ok"', esc('Return to ' + NPCS[q.to].name + (where ? ' in ' + MAPS[where].name : ''))) : '') : h('small', '', esc('Lv ' + q.lvl + ' · from ' + giver.name + (where ? ' in ' + MAPS[where].name : '')));
    return h('div', 'class="it q"', h('div', 'class="nm"', h('b', '', (q.main ? '◆ ' : '') + esc(q.name)) + lines) + (tab === 'active' ? btn(S.track === id ? 'Tracking' : 'Track', 'track|' + id, S.track === id ? 'on' : '') : ''));
  }).join('') || h('p', 'class="note"', tab === 'open' ? 'Nothing new right now. Level up, or look for ! above people.' : 'None yet.'));
  return { title: 'Quests', body };
};
ACTIONS.qtab = t => { panelOpts = { tab: t }; renderPanel(); };
ACTIONS.track = id => { S.track = id; rerender(); };

// ---------------------------------------------------------------- bestiary
PANELS.bestiary = () => {
  const ids = Object.keys(MON).filter(id => S.kills[id]);
  const done = ids.filter(id => S.kills[id] >= 100 && !MON[id].boss && !MON[id].rare).length;
  let body = h('p', 'class="money"', esc(ids.length + ' of ' + Object.keys(MON).length + ' monsters seen · ' + done + ' entries complete (+5 max HP each)'));
  body += h('div', 'class="list"', ids.map(id => { const d = MON[id], k = S.kills[id]; const where = Object.keys(MAPS).filter(m => (MAPS[m].mobs || []).some(([t]) => t === id) || MAPS[m].rare === id || MAPS[m].boss === id).map(m => MAPS[m].name).slice(0, 3).join(', '); return h('div', 'class="it"', h('div', 'class="nm"', h('b', '', esc(d.name) + ' <em>Lv ' + d.lvl + '</em>') + h('small', '', esc((d.boss ? 'Boss' : d.rare ? 'Rare' : k >= 100 ? 'Complete' : k + '/100') + ' · defeated ' + k + ' · ' + where)))); }).join('') || h('p', 'class="note"', 'Defeat monsters to fill the bestiary.'));
  return { title: 'Bestiary', body };
};

// ---------------------------------------------------------------- travel
PANELS.travel = () => {
  const pts = TRAVEL_POINTS.filter(id => S.travel[id] && id !== S.map);
  const fee = id => MAPS[id].area === MAPS[S.map].area ? 0 : 20 + S.lvl * 3;
  let body = h('p', 'class="note"', 'Lanterns you have lit. Travelling to another region costs a small fee.');
  body += h('div', 'class="list"', pts.map(id => h('div', 'class="it"', h('div', 'class="nm"', h('b', '', esc(MAPS[id].name)) + h('small', '', esc(MAPS[id].area))) + btn(fee(id) ? fee(id) + 'g' : 'Free', 'go|' + id, S.glim >= fee(id) ? 'go' : 'off'))).join('') || h('p', 'class="note"', 'Light more town lanterns to travel between them.'));
  return { title: 'Travel', body };
};
ACTIONS.go = id => { const f = MAPS[id].area === MAPS[S.map].area ? 0 : 20 + S.lvl * 3; if (S.glim < f) return toast('NOT ENOUGH GLIM', '#ff77a8'); S.glim -= f; closePanel(); sfx.portal(); loadMap(id, 'town'); };

// ---------------------------------------------------------------- menu, help, saves, ending
PANELS.menu = () => {
  const alert = (n) => n ? ' •' : '';
  let body = h('div', 'class="menu"', [
    btn('Bag', 'p|inventory'), btn('Skills' + alert(trainableCount()), 'p|skills'), btn('Shortcuts', 'p|keys'), btn('Stats' + alert(S.apFree), 'p|stats'), btn('Quests', 'p|quests'),
    btn('World map', 'p|worldmap'), btn('Bestiary', 'p|bestiary'), btn('Appearance', 'p|look'), btn('Controls', 'p|help'), btn('Controller', 'p|pad'), btn('Zoom: ' + Math.round(ZOOM * 100) + '%', 'zoom'), btn('Sound: ' + Math.round(AUD.sfx * 100) + '%', 'vol|sfx'), btn('Music: ' + Math.round(AUD.music * 100) + '%', 'vol|music'), btn(S.opts && S.opts.overlay ? 'Session overlay: on' : 'Session overlay: off', 'overlay'), btn('Save code', 'p|saves')
  ].join(''));
  body += h('p', 'class="money"', esc('Total time played: ' + fmtDur(S.playTime) + ' · this session: ' + fmtDur(SESSION.t)));
  body += h('p', 'class="note"', esc('Progress saves automatically in this browser or app. Use a save code to back it up or move it to another device.'));
  return { title: 'Menu', body };
};
ACTIONS.p = (name, pick) => openPanel(name, pick ? { pick } : undefined);
ACTIONS.zoom = () => { ZOOM = ZOOMS[(ZOOMS.indexOf(ZOOM) + 1) % ZOOMS.length]; try { localStorage.setItem('vael_zoom', ZOOM); } catch (e) {} buildScene(); rerender(); };
ACTIONS.mute = () => { muted = !muted; busVolumes(); rerender(); };
ACTIONS.vol = k => { audioInit(); AUD[k] = VOL_STEPS[(VOL_STEPS.indexOf(AUD[k]) + 1) % VOL_STEPS.length]; if (!VOL_STEPS.includes(AUD[k])) AUD[k] = 0.5; audioSave(); busVolumes(); if (k === 'sfx') sfx.coin(); rerender(); };
ACTIONS.overlay = () => { S.opts = S.opts || {}; S.opts.overlay = !S.opts.overlay; save(); rerender(); };
PANELS.help = () => ({ title: 'Controls', body: h('div', 'class="list"', (padOn ? [
  ['Move', 'Left stick or D-pad'], ['Climb a rope', 'Up (jump to grab it)'], ['Talk, doors, posts', padKeyOf('interact') + ' (or up)'], ['Jump / drop through', padKeyOf('jump') + ' (down + ' + padKeyOf('jump') + ' to drop)'], ['Attack', padKeyOf('atk') + ' (hold to keep attacking; works in the air too)'],
  ['Left shortcuts', [padKeyOf('sk4'), padKeyOf('sk5')].filter(Boolean).join(', ')], ['Right shortcuts', [padKeyOf('sk1'), padKeyOf('sk2'), padKeyOf('sk3')].filter(Boolean).join(', ')], ['Hotbar', [padKeyOf('it1'), padKeyOf('it2'), padKeyOf('it3')].filter(Boolean).join(', ') || 'none'],
  ['Menu / Bag', padKeyOf('menu') + ' / ' + padKeyOf('bag')], ['In menus', 'D-pad to move, ' + padKeyOf('atk') + ' to press, ' + padKeyOf('jump') + ' to go back'], ['Change buttons', 'Menu, Controller']
] : isTouch ? [
  ['Move', 'Left pad'], ['Climb, talk, doors', 'Push the pad up'], ['Drop through a platform', 'Pad down + Jump'], ['Attack', 'ATK (hold to keep attacking)'], ['Skills and items', 'Five round buttons, three on the right and two above the pad; set them in Menu, Shortcuts'], ['Items', 'Tap the hotbar at the bottom'], ['Menu', 'MENU, top left']
] : [
  ['Move', 'Arrow keys'], ['Climb, talk, doors', 'Up'], ['Jump / drop through', 'Space (Down + Space to drop)'], ['Attack', 'Z or Ctrl (hold to repeat)'], ['Shortcuts', 'A, S, D, F, G and 1, 2, 3 (set them in Menu, Shortcuts)'], ['Bag / Skills / Stats', 'I / K / C'], ['Quests / Bestiary', 'Q / B'], ['Menu', 'Esc']
]).map(([a, b]) => h('div', 'class="it"', h('div', 'class="nm"', h('b', '', a) + h('small', '', b)))).join('')) });
PANELS.saves = () => ({ title: 'Save code', body: h('p', 'class="note"', 'Copy this code somewhere safe. Paste a code below to load it on any device.') + `<textarea id="savecode" readonly>${esc(exportSave())}</textarea>` + h('div', 'class="row"', btn('Copy', 'copysave', 'go')) + '<textarea id="loadcode" placeholder="Paste a save code here"></textarea>' + h('div', 'class="row"', btn('Load this code', 'loadsave') + btn('Start over', 'askreset', 'danger')) });
ACTIONS.copysave = () => { const t = document.getElementById('savecode'); t.select(); try { navigator.clipboard.writeText(t.value).then(() => toast('COPIED', '#a7f070')).catch(() => { document.execCommand('copy'); toast('COPIED', '#a7f070'); }); } catch (e) { document.execCommand('copy'); } };
ACTIONS.loadsave = () => { const v = document.getElementById('loadcode').value; if (importSave(v)) location.reload(); else toast('THAT CODE DID NOT WORK', '#ff77a8'); };
ACTIONS.askreset = () => { UIBODY.innerHTML = h('p', 'class="say"', 'Start a new game? Your current progress in this browser will be deleted. Copy your save code first if you might want it back.') + h('div', 'class="row"', btn('Delete and start over', 'doreset', 'danger') + btn('Keep playing', 'p|menu')); };
ACTIONS.doreset = () => resetProgress();
PANELS.ending = () => ({ title: 'Floor 1 complete', body: h('p', 'class="say"', esc('The Gatewarden is quiet and the stair is open. Above you: the Gloaming, a floor half-lost to the dark, and somewhere on it, whoever has been snuffing the lanterns.')) + h('p', 'class="note"', esc('Floor 1 done in ' + Math.floor(S.playTime / 3600) + 'h ' + Math.floor(S.playTime / 60 % 60) + 'm, at level ' + S.lvl + '. The stair to the right leads up to Emberwick, the first town of floor 2. Odile will meet you there.')) + h('div', 'class="row"', btn('Keep exploring', 'close', 'go')) });

// ---------------------------------------------------------------- crafting
ACTIONS.crafting = st => openPanel('craft', { station: st });
PANELS.craft = o => {
  const st = STATIONS[o.station];
  let body = h('p', 'class="note"', esc(st.blurb)) + h('div', 'class="money"', fmt(S.glim) + ' glim');
  const list = RECIPES.filter(r => r.station === o.station && (!r.after || questDone(r.after)) && true);
  list.sort((a, b) => a.lvl - b.lvl);
  body += h('div', 'class="list"', list.map(r => {
    const d = idef(r.out), ok = canCraft(r), locked = false;
    const needs = r.needs.map(([id, n]) => { const have = countItem(id); return h('span', have >= n ? 'class="ok"' : 'class="lack"', esc(idef(id).name + ' ' + Math.min(have, n) + '/' + n)); }).join(' · ') + (r.glim ? ' · ' + h('span', S.glim >= r.glim ? 'class="ok"' : 'class="lack"', r.glim + 'g') : '');
    const info = EQUIP[r.out] ? equipLine({ att: d.att || 0, def: d.def || 0, slots: d.slots, grade: 'fine' }, d) : (d.desc || '');
    return h('div', 'class="it"', iconImg(r.out) + h('div', 'class="nm"', h('b', '', esc((r.n > 1 ? r.n + ' × ' : '') + d.name) + (locked ? ' <em>Lv ' + r.lvl + '</em>' : '')) + h('small', '', esc(info)) + h('small', 'class="needs"', needs)) + btn('Craft', 'docraft|' + r.id, ok ? 'go' : 'off'));
  }).join(''));
  return { title: st.name, body };
};
ACTIONS.docraft = id => { craft(id); rerender(); };

// ---------------------------------------------------------------- floor 2: companions, tokens, second job
PANELS.companions = () => {
  const opts = ['vanguard', 'arcanist', 'ranger', 'shade'].filter(c => c !== S.cls);
  const cur = S.companions || [];
  let body = h('p', 'class="note"', esc('Up to two companions fight beside you in the field. They take 15% of the EXP. Fight alone and you deal 15% more damage instead.'));
  body += h('div', 'class="list"', opts.map(c => h('div', 'class="it"', h('div', 'class="nm"', h('b', '', esc(COMP_NAMES[c] + ', ' + CLASSES[c].name)) + h('small', '', esc(c === 'vanguard' ? 'Fights up close.' : c === 'arcanist' ? 'Casts bolts from a distance.' : c === 'ranger' ? 'Shoots from a distance.' : 'Throws knives from a distance.'))) + btn(cur.includes(c) ? 'Dismiss' : 'Hire', 'comp|' + c, cur.includes(c) ? 'on' : cur.length >= 2 ? 'off' : 'go'))).join(''));
  body += h('div', 'class="row"', btn('Go alone', 'compnone'));
  return { title: 'Companions', body };
};
ACTIONS.comp = c => { S.flags.hallJoined = true; S.companions = S.companions || []; if (S.companions.includes(c)) S.companions = S.companions.filter(x => x !== c); else if (S.companions.length < 2) S.companions.push(c); syncCompanions(); recalc(); rerender(); };
ACTIONS.compnone = () => { S.flags.hallJoined = true; S.companions = []; syncCompanions(); recalc(); rerender(); };
PANELS.tokens = () => {
  let body = h('div', 'class="money"', countItem('trial_token') + ' Trial Tokens');
  body += h('div', 'class="list"', TOKEN_SHOP.map(([id, cost]) => { const d = idef(id); return h('div', 'class="it ' + (d.rare ? 'rare' : '') + '"', iconImg(id) + h('div', 'class="nm"', h('b', '', esc(d.name)) + h('small', '', esc(EQUIP[id] ? equipLine({ att: d.att || 0, def: d.def || 0, slots: d.slots, grade: 'rare' }, d) : d.desc || ''))) + btn(cost + ' tokens', 'tbuy|' + id + '|' + cost, countItem('trial_token') >= cost ? 'go' : 'off')); }).join(''));
  return { title: 'Trial Token counter', body };
};
ACTIONS.tbuy = (id, cost) => { cost = +cost; if (countItem('trial_token') < cost) return; removeItem('trial_token', cost); addItem(id, 1, false, EQUIP[id] ? 'rare' : undefined); sfx.coin(); rerender(); };
PANELS.spec = () => {
  if (S.spec) return { title: 'Second lantern', body: h('p', 'class="say"', esc('You are a ' + SPECS[S.spec].name + '.')) };
  const opts = Object.keys(SPECS).filter(k => SPECS[k].cls === S.cls);
  let body = h('p', 'class="say"', esc('Mael: "Which way will you burn?" This choice is permanent.'));
  body += h('div', 'class="list"', opts.map(k => h('div', 'class="it"', h('div', 'class="nm"', h('b', '', esc(SPECS[k].name)) + h('small', '', esc(SPECS[k].blurb)) + h('small', '', esc('Skills: ' + Object.keys(SKILLS).filter(id => SKILLS[id].cls === k).map(id => SKILLS[id].name).join(', ')))) + btn('Choose', 'dospec|' + k, 'go'))).join(''));
  return { title: 'The second lantern', body };
};
ACTIONS.dospec = k => { advanceSpec(k); openPanel('skills'); };

// ---------------------------------------------------------------- appearance
PANELS.look = () => {
  const L = S.look;
  const row = (k, label, names) => h('div', 'class="it"', h('div', 'class="nm"', h('b', '', label) + h('small', '', esc(names[L[k] || 0]))) + btn('◀', 'lk|' + k + '|-1') + btn('▶', 'lk|' + k + '|1'));
  let body = h('div', 'style="text-align:center"', '<img src="' + lookPreviewURL() + '" style="image-rendering:pixelated;height:120px">');
  body += h('div', 'class="list"', [
    row('skin', 'Skin', LOOK_OPTS.skin.map(x => x[0])), row('hair', 'Hair', LOOK_OPTS.hair), row('hairCol', 'Hair colour', LOOK_OPTS.hairCol.map(x => x[0])), row('eyes', 'Eyes', LOOK_OPTS.eyes.map(x => x[0])),
    h('div', 'class="it"', h('div', 'class="nm"', h('b', '', 'Headgear') + h('small', '', S.look.hideHat ? 'Hidden: your hair shows' : 'Shown when you wear a hat')) + btn(S.look.hideHat ? 'Show' : 'Hide', 'lkhat'))
  ].join(''));
  body += h('p', 'class="note"', 'What you wear shows too: tops, trousers, boots, gloves and hats take on the colour of the item, and your weapon glows in its colour. Change your look here any time.');
  return { title: 'Appearance', body };
};
ACTIONS.lk = (k, d) => { const n = { skin: LOOK_OPTS.skin.length, hair: LOOK_OPTS.hair.length, hairCol: LOOK_OPTS.hairCol.length, eyes: LOOK_OPTS.eyes.length }[k]; S.look[k] = ((S.look[k] || 0) + (+d) + n) % n; rerender(); };
ACTIONS.lkhat = () => { S.look.hideHat = !S.look.hideHat; rerender(); };

// the Controller panel: remap every controller action (see 11b_pad.js)
// ---------------------------------------------------------------- the Controller panel
PANELS.pad = () => {
  let body = h('p', 'class="note"', esc(padOn ? 'Controller found: ' + (gpadName || 'unnamed') + '.' : 'No controller found yet. Connect one and press any button.') + ' ' +
    esc('Choose an action, then press the button you want for it. If that button was already in use, the two swap.'));
  if (padListen) body += h('p', 'class="say"', esc('Press a button for: ' + PAD_ACTIONS.find(a => a[0] === padListen)[1] + '…'));
  body += h('div', 'class="list"', PAD_ACTIONS.map(([act, label]) => {
    const what = act.startsWith('sk') || act.startsWith('it') ? (bindLabel(S.binds[act]) || 'empty') : act === 'atk' ? (bindLabel(S.binds.atk) || 'Basic attack') : '';
    return h('div', 'class="it"', h('div', 'class="nm"', h('b', '', esc(label) + ' <em>' + esc(padName(padCfg.map[act])) + '</em>') + (what ? h('small', '', esc('Now holds: ' + what)) : '')) +
      btn(padListen === act ? 'Press a button…' : 'Change', 'padset|' + act, padListen === act ? 'go' : '') + (act === 'it3' || act === 'interact' ? btn('None', 'padnone|' + act) : ''));
  }).join(''));
  body += h('div', 'class="row"', btn('Button names: ' + PAD_STYLE_NAME[padCfg.style], 'padstyle') + btn('Reset to defaults', 'padreset', 'danger'));
  body += h('p', 'class="note"', esc('Always the same: stick or D-pad moves, up climbs ropes, down + jump drops through a platform. In menus the attack button presses and the jump button goes back.'));
  return { title: 'Controller', body };
};
ACTIONS.padset = act => { padListen = padListen === act ? null : act; rerender(); };
ACTIONS.padnone = act => { padCfg.map[act] = -1; padSave(); rerender(); };
ACTIONS.padstyle = () => { const o = Object.keys(PAD_STYLE_NAME); padCfg.style = o[(o.indexOf(padCfg.style) + 1) % o.length]; padSave(); rerender(); };
ACTIONS.padreset = () => { padCfg.map = Object.assign({}, PAD_DEFAULT); padListen = null; padSave(); rerender(); };

// =====================================================================
//  world map: tap the minimap (or Menu, World map)
//  Each floor's maps are laid out from how they link (right, left, up, down), with the routes between them.
//  Towns, bosses and mini-bosses are marked. The finder lights up every map a chosen monster lives on.
//  Maps you haven't visited are faded; secret maps stay hidden until found.
// =====================================================================
const mapFloor = id => MAPS[id].floor || 1;
const sideVec = s => s.startsWith('r') ? [1, 0] : s.startsWith('l') ? [-1, 0] : s.startsWith('t') ? [0, -1] : [0, 1];
const WM_LAYOUT = {};
// floor 1 is laid out by hand: the main road along the middle, Lumen Spire and Saltmarrow above, Hollowbough and Cindercrag below
const WM_FIXED = { 1: {
  d1: [0, 0], d2: [1, 0], d3: [2, 0], d4: [3, 0], d5: [4, 0], d6: [5, 0], d7: [6, 0], k1: [7, 0], o1: [8, 0], o2: [9, 0],
  r1: [10, 0], r2: [11, 0], r3: [12, 0], r4: [13, 0], r5: [14, 0], r6: [15, 0], r7: [16, 0], stair: [17, 0],
 
  rh: [7, 1], h1: [7, 2], h2: [6, 2], h3: [8, 2], h4: [9, 2], h5: [9, 3], hg: [10, 3], p1: [10, 2], p2: [11, 2], p3: [12, 2], p4: [13, 2],
  rc: [6, 1], c1: [5, 2], c2: [4, 2], c3: [3, 2], c4: [2, 2], c5: [1, 2],
  rl: [7, -1], l1: [7, -2], l2: [8, -2], l3: [9, -2], l4: [10, -2], l5: [11, -2],
  rs: [6, -1], s1: [5, -2], s2: [4, -2], s3: [3, -2], s4: [2, -2], s5: [1, -2],
} };
function wmLayout(floor) {
  if (WM_LAYOUT[floor]) return WM_LAYOUT[floor];
  const ids = Object.keys(MAPS).filter(id => mapFloor(id) === floor);
  const inF = new Set(ids), adj = {};
  for (const id of ids) adj[id] = [];
  for (const [a, sa, b, sb] of LINKS) if (inF.has(a) && inF.has(b)) { adj[a].push([b, sideVec(sa)]); adj[b].push([a, sideVec(sb)]); }
  const pos = {}, used = new Set(), key = (x, y) => x + ',' + y;
  const fixed = WM_FIXED[floor] || {};
  for (const id of ids) if (fixed[id]) { pos[id] = fixed[id].slice(); used.add(key(...fixed[id])); }
  const place = (id, x, y, d) => {
    // the spot the link points at; if taken, step sideways into the next row (keeps branches next to their parent)
    const p1 = [-d[1], d[0]], p2 = [d[1], -d[0]];
    for (let r = 0; r < 12; r++) for (const [tx, ty] of r ? [[p2[0] * r, p2[1] * r], [p1[0] * r, p1[1] * r], [d[0] * r, d[1] * r]] : [[0, 0]]) {
      const px = x + tx, py = y + ty; if (!used.has(key(px, py))) { pos[id] = [px, py]; used.add(key(px, py)); return; }
    }
    for (let r = 1; ; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (!used.has(key(x + dx, y + dy))) { pos[id] = [x + dx, y + dy]; used.add(key(x + dx, y + dy)); return; }
  };

  for (const start of ids) {
    if (pos[start]) continue;
    const base = Object.keys(pos).length ? [Math.max(...Object.values(pos).map(p => p[0])) + 2, 0] : [0, 0];
    place(start, base[0], base[1], [1, 0]);
    const q = [start];
    while (q.length) { const a = q.shift(); for (const [b, d] of adj[a]) if (!pos[b]) { place(b, pos[a][0] + d[0], pos[a][1] + d[1], d); q.push(b); } }
  }
  const xs = Object.values(pos).map(p => p[0]), ys = Object.values(pos).map(p => p[1]);
  const lay = { pos, ids, minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys), edges: LINKS.filter(([a, , b]) => inF.has(a) && inF.has(b)) };
  WM_LAYOUT[floor] = lay; return lay;
}
const mapMonsters = id => (MAPS[id].mobs || []).map(([t]) => t).filter(t => MON[t]);
const mapMinis = id => [MAPS[id].rare, MAPS[id].fieldBoss].filter(t => t && MON[t]);
const mapBoss = id => MAPS[id].boss && MON[MAPS[id].boss] ? MAPS[id].boss : null;
const mapSeen = id => !!(S.visited && S.visited[id]) || id === S.map;
function mapLevels(id) { const l = mapMonsters(id).map(t => MON[t].lvl); return l.length ? [Math.min(...l), Math.max(...l)] : null; }
const shortName = n => n.replace(/^The /, '').length > 13 ? n.replace(/^The /, '').slice(0, 12) + '.' : n.replace(/^The /, '');
PANELS.worldmap = o => {
  o = o || {}; S.visited = S.visited || {};
  const floors = [...new Set(Object.keys(MAPS).map(mapFloor))].sort().filter(f => f === mapFloor(S.map) || Object.keys(S.visited).some(id => MAPS[id] && mapFloor(id) === f));
  const fl = +(o.floor || mapFloor(S.map)), lay = wmLayout(fl), sel = o.mon, pick = o.map;
  const shown = lay.ids.filter(id => !MAPS[id].secret || mapSeen(id));
  const CW = 62, CH = 26, NW = 56, NH = 18, pad = 8;
  const X = id => pad + (lay.pos[id][0] - lay.minX) * CW, Y = id => pad + (lay.pos[id][1] - lay.minY) * CH;
  const W = pad * 2 + (lay.maxX - lay.minX) * CW + NW, Ht = pad * 2 + (lay.maxY - lay.minY) * CH + NH;
  let svg = '';
  for (const [a, , b] of lay.edges) if (shown.includes(a) && shown.includes(b)) svg += `<line x1="${X(a) + NW / 2}" y1="${Y(a) + NH / 2}" x2="${X(b) + NW / 2}" y2="${Y(b) + NH / 2}" stroke="#566c86" stroke-width="1.5"/>`;
  for (const id of shown) {
    const m = MAPS[id], seen = mapSeen(id), here = id === S.map, hit = sel && (mapMonsters(id).includes(sel) || mapMinis(id).includes(sel) || mapBoss(id) === sel);
    const fill = hit ? '#5d275d' : m.kind === 'town' ? '#5a4524' : m.kind === 'boss' ? '#4a1a2a' : '#1d2b45';
    const stroke = here ? '#fff6c9' : hit ? '#ff77a8' : id === pick ? '#73eff7' : m.kind === 'town' ? '#ffcd75' : m.kind === 'boss' ? '#e43b44' : '#41a6f6';
    svg += `<g data-act="wmmap|${id}" style="cursor:pointer" opacity="${seen ? 1 : 0.45}"><rect x="${X(id)}" y="${Y(id)}" width="${NW}" height="${NH}" rx="3" fill="${fill}" stroke="${stroke}" stroke-width="${here || hit ? 2 : 1}"/>`;
    svg += `<text x="${X(id) + NW / 2}" y="${Y(id) + 12}" text-anchor="middle" font-size="7.5" font-family="ui-monospace,monospace" fill="${seen ? '#f4f4f4' : '#94b0c2'}">${esc(seen ? shortName(m.name) : '???')}</text>`;
    if (mapMinis(id).length) svg += `<text x="${X(id) + NW - 2}" y="${Y(id) + 6}" text-anchor="end" font-size="8" fill="#ff77a8">★</text>`;
    const tp = mapTemplate(id); if (tp && seen) svg += `<text x="${X(id) + 2}" y="${Y(id) + NH - 2}" font-size="6" font-weight="bold" font-family="ui-monospace,monospace" fill="${tp.col}">${tp.letter}</text>`;
    if (here) svg += `<circle cx="${X(id) + 4}" cy="${Y(id) + 4}" r="2.5" fill="#fff6c9"/>`;
    svg += '</g>';
  }
  let body = floors.length > 1 ? tabs(floors.map(f => [String(f), 'Floor ' + f]), String(fl), 'wmfloor') : '';
  const zm = 1.15, focus = pick && lay.pos[pick] ? pick : lay.pos[S.map] ? S.map : null;
  body += h('div', 'id="wmbox" style="overflow:auto;max-height:52vh;border:1px solid #333c57;border-radius:6px;background:#12101e"', `<svg width="${W * zm}" height="${Ht * zm}" viewBox="0 0 ${W} ${Ht}" style="display:block">${svg}</svg>`);
  // open centred on where you are (or the map you tapped)
  if (focus) setTimeout(() => { const el = document.getElementById('wmbox'); if (el) { el.scrollLeft = (X(focus) + NW / 2) * zm - el.clientWidth / 2; el.scrollTop = (Y(focus) + NH / 2) * zm - el.clientHeight / 2; } }, 0);
  body += h('p', 'class="note"', esc('You are at the bright square. ★ = mini-boss. T = training ground (dense, for area skills), H = hunting ground (tough, for single-target skills), P = path, C = climb. Faded maps are ones you haven\'t visited. Tap a map for details, or a monster below to find it.'));
  if (pick && MAPS[pick]) {
    const m = MAPS[pick], lv = mapLevels(pick), seen = mapSeen(pick);
    let info = h('b', '', esc(seen ? m.name : 'Unexplored')) + (m.area ? ' <small>' + esc(m.area) + '</small>' : '');
    if (mapTemplate(pick)) info += '<br>' + esc(mapTemplate(pick).name + ' (' + STYLE_NAMES[m.mstyle] + '): ' + mapTemplate(pick).blurb);
    if (lv) info += '<br>' + esc('Monsters level ' + (lv[0] === lv[1] ? lv[0] : lv[0] + '-' + lv[1]) + ': ' + mapMonsters(pick).map(t => MON[t].name).join(', '));
    if (mapMinis(pick).length) info += '<br>' + esc('Mini-boss: ' + mapMinis(pick).map(t => MON[t].name + ' (level ' + MON[t].lvl + ')').join(', '));
    if (mapBoss(pick)) info += '<br>' + esc('Boss: ' + MON[mapBoss(pick)].name);
    if (m.kind === 'town') info += '<br>' + esc('Town' + (m.npcs ? ': ' + m.npcs.map(([n]) => NPCS[n] && NPCS[n].name).filter(Boolean).join(', ') : ''));
    body += h('div', 'class="say"', info);
  }
  // the finder: every monster on this floor, mini-bosses first
  const mons = new Set(), minis = new Set();
  for (const id of shown) { mapMonsters(id).forEach(t => mons.add(t)); mapMinis(id).forEach(t => minis.add(t)); if (mapBoss(id)) minis.add(mapBoss(id)); }
  const mbtn = t => btn((MON[t].boss ? '♛ ' : minis.has(t) ? '★ ' : '') + MON[t].name + ' ' + MON[t].lvl, 'wmmon|' + t, t === sel ? 'go' : '');
  body += h('p', 'class="note"', esc('Mini-bosses and bosses:')) + h('div', 'class="row" style="flex-wrap:wrap"', [...minis].sort((a, b) => MON[a].lvl - MON[b].lvl).map(mbtn).join(''));
  body += h('p', 'class="note"', esc('Monsters:')) + h('div', 'class="row" style="flex-wrap:wrap"', [...mons].sort((a, b) => MON[a].lvl - MON[b].lvl).map(mbtn).join(''));
  if (sel) { const where = shown.filter(id => mapMonsters(id).includes(sel) || mapMinis(id).includes(sel) || mapBoss(id) === sel); body += h('div', 'class="say"', esc(MON[sel].name + ' lives in: ' + where.map(id => mapSeen(id) ? MAPS[id].name : 'an unexplored map').join(', ') + '.')); }
  return { title: 'World map', body };
};
ACTIONS.wmfloor = f => { panelOpts = { floor: f }; rerender(); };
ACTIONS.wmmap = id => { panelOpts = Object.assign({}, panelOpts, { map: id }); rerender(); };
ACTIONS.wmmon = t => { panelOpts = Object.assign({}, panelOpts, { mon: panelOpts && panelOpts.mon === t ? null : t }); rerender(); };

// saves from before the world map: count earlier floors as visited, and any map here whose monsters you've fought
function migrateVisited() {
  if (S.visited) return;
  S.visited = {}; const here = mapFloor(S.map), k = S.kills || {};
  for (const id in MAPS) { if (MAPS[id].secret) continue; const f = mapFloor(id);
    if (f < here || (f === here && (mapMonsters(id).some(t => k[t]) || MAPS[id].kind === 'town'))) S.visited[id] = 1; }
  S.visited[S.map] = 1;
}

// =====================================================================
//  start-up and main loop
// =====================================================================
function startGame() {
  if (screen !== 'start') return;
  screen = 'play'; audioInit();
  for (const k in press) press[k] = false;
  if (OLD_SAVE_CLEARED) { OLD_SAVE_CLEARED = false; openPanel('fresh'); }
  else if (!S.look.chosen) { S.look.chosen = true; openPanel('look'); }
}
async function boot() {
  if (!window.PIXI) throw new Error('The graphics library did not load. Check your connection and reload.');
  if (!load()) newGame();
  // older saves may lack newer fields
  S.flags = S.flags || {}; S.kills = S.kills || {}; S.travel = S.travel || {}; migrateBinds(); migrateSkills(); migrateVisited(); if (S.flags.gatewarden && !S.flags.crown1) grantCrown(1); S.look = S.look || { skin: 0, hair: 0, hairCol: 0, eyes: 0 };
  recalc();
  app = new PIXI.Application();
  await app.init({ width: 320, height: 180, background: '#120e1f', antialias: false, resolution: 1, autoDensity: false, preference: 'webgl', powerPreference: 'high-performance' });
  app.ticker.stop();
  document.getElementById('wrap').insertBefore(app.canvas, cv);
  texturesInit();
  M = layoutMap(S.map); prepRopes(M);
  buildScene();
  loadMap(S.map, S.map === 'd1' && S.lvl === 1 && !S.quests.m1 ? { x: 80, y: 0 } : 'town');
  refreshTouchSkills();
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { buildScene(); miniFor = null; }, 150); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  let last = performance.now(), acc = 0, touchSync = 0;
  const frame = now => {
    let d = (now - last) / 1000; last = now; if (d > 0.1) d = 0.1;
    pollPad(d);
    if (screen === 'play' && !panelOpen()) { acc += d; while (acc >= STEP) { update(STEP); acc -= STEP; } }
    else { acc = 0; T += d * 0.5; for (const k in press) press[k] = false; }
    renderScene();
    ctx.clearRect(0, 0, HW, HH);
    if (screen === 'play') { drawWorldText(); drawHUD(); } else drawStart();
    if ((touchSync += d) > 0.5) { touchSync = 0; refreshTouchSkills(); }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
boot().catch(e => { const d = document.getElementById('err'); d.style.display = 'block'; d.textContent = 'Could not start: ' + (e && e.message || e); console.error(e); });

// =====================================================================
//  floor 2 systems: darkness and lantern oil, companions, traps and
//  burning ground, the Lamplighters' Trial, the Trial of the Second Lantern
// =====================================================================
let traps = [], zones = [], comps = [], trial = null, jobTrial = null;
const isDark = () => !!(M && THEMES[M.theme].dark);

// ---------------------------------------------------------------- skill helpers used by the specialisations
function fxMelee(reach, mult, maxT, col, around, onHit) { meleeHit(reach, mult, maxT, col, around, onHit); }
function fxShot(kind, mult, opts) { shoot(kind, mult, opts || {}); }
function fxArea(x, y, r, mult, maxT, onHit, col) {
  let n = 0;
  const tg = mobs.filter(m => !m.dead && m.appear <= 0 && Math.hypot(m.x - x, (m.d.ai === 'float' ? m.y : m.y - m.h / 2) - y) < r + m.w / 2).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x));
  for (const m of tg) { if (n >= maxT) break; if (hitMob(m, mult) && onHit) onHit(m); n++; }
  if (col) for (let i = 0; i < 24; i++) { const a = Math.random() * Math.PI * 2, d = Math.random() * r; parts.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.6, vx: Math.cos(a) * 30, vy: -20 - Math.random() * 30, t: 0, life: 0.5, col, g: 0 }); }
}
function stunMob(m, t) { if (m.boss || m.dead) return; m.stun = Math.max(m.stun || 0, t); num(m.x, (m.d.ai === 'float' ? m.y - m.h / 2 : m.y - m.h) - 14, 'STUN', 'mark'); }
function healPct(p) { const amt = Math.round(ST.mhp * p); S.hp = Math.min(ST.mhp, S.hp + amt); num(P.x, P.y - 34, '+' + amt, 'heal'); burst(P.x, P.y - 12, 14, '#a7f070', 40, 0.6, -30); }
function addZone(x1, x2, y, dur, mult, max, col) { zones.push({ x1: Math.min(x1, x2), x2: Math.max(x1, x2), y, t: dur, tick: 0, mult, max, col }); }
function addTrap(x, y, kind, lv) {
  if (traps.length >= 3) traps.shift();
  const s = landCheck(x, y - 30, y + 200, null); traps.push({ x, y: s ? sy(s, x) : y, kind, lv, t: 30 }); sfx.equip();
}
function updateTrapsZones(dt) {
  for (const tp of traps) {
    tp.t -= dt;
    const m = mobs.find(m => !m.dead && m.appear <= 0 && Math.abs(m.x - tp.x) < m.w / 2 + 6 && Math.abs((m.d.ai === 'float' ? m.y + m.h / 2 : m.y) - tp.y) < 14);
    if (m && tp.t > 0) {
      tp.t = 0;
      if (tp.kind === 'bear') { if (hitMob(m, 4 + 0.195 * tp.lv)) stunMob(m, 2); burst(tp.x, tp.y - 4, 12, '#a0a7b8', 50, 0.4, 200); sfx.hit(); }
      else { fxArea(tp.x, tp.y - 10, 55, 4.8 + 0.234 * tp.lv, 6, null, '#ef7d57'); shake = 4; sfx.stomp(); }
    }
  }
  traps = traps.filter(t => t.t > 0);
  for (const z of zones) {
    z.t -= dt; z.tick -= dt;
    if (z.tick <= 0) { z.tick = 0.5; let n = 0; for (const m of mobs) { if (n >= z.max) break; if (!m.dead && m.x > z.x1 && m.x < z.x2 && Math.abs(m.y - z.y) < 30) { hitMob(m, z.mult); n++; } } }
    if (Math.random() < 0.6) parts.push({ x: z.x1 + Math.random() * (z.x2 - z.x1), y: z.y - 2, vx: 0, vy: -40 - Math.random() * 40, t: 0, life: 0.5, col: Math.random() < 0.5 ? '#ef7d57' : '#ffcd75', g: 0 });
  }
  zones = zones.filter(z => z.t > 0);
}

// ---------------------------------------------------------------- darkness and oil
function oilMax() { const l = S.worn.lantern; return l ? EQUIP[l.id].oil : 0; }
function lightRadius() { const l = S.worn.lantern, plus = ST.lightPlus || 0; if (!l) return 24 + plus; const r = EQUIP[l.id].radius; return ((S.oil > 0 ? r : r * 0.4) + plus) * (P.dimT > 0 ? 0.55 : 1); }
function updateDarkness(dt) {
  if (S.oil === undefined) S.oil = 0;
  S.oil = Math.min(S.oil, oilMax());
  if (!isDark()) return;
  if (S.worn.lantern && S.oil > 0) { S.oil = Math.max(0, S.oil - dt / 3); if (S.oil === 0) { toast('YOUR LANTERN IS OUT', '#94b0c2', 'TOUCH A LIT POST, OR USE LANTERN OIL'); sfx.ko(); } }
  // lit posts refill oil
  for (const lp of M.lamps) if (!lp.out && Math.abs(P.x - lp.x) < 12 && Math.abs(P.y - lp.y) < 4 && S.oil < oilMax() - 1) { S.oil = oilMax(); sfx.pot(); num(P.x, P.y - 34, 'OIL FULL', 'heal'); }
  // dark posts for "Carry the Light"
  const post = F2_POSTS[M.id];
  if (post && !S.flags[post] && M.dyn.post && Math.abs(P.x - M.dyn.post.x) < 14 && Math.abs(P.y - M.dyn.post.y) < 4) {
    if (!S.worn.lantern) { if (!P.postMsg) { log('You need a lantern of your own to light this post.', '#94b0c2'); P.postMsg = 1; } }
    else { S.flags[post] = true; S.oil = oilMax(); sfx.lantern(); toast('POST RELIT', '#ffcd75'); burst(M.dyn.post.x, M.dyn.post.y - 30, 50, '#ffcd75', 90, 1.2, 40); M.lamps.push({ x: M.dyn.post.x, y: M.dyn.post.y, ph: 0 }); questDirty = true; save(); }
  }
}
// how visible a monster is in the dark: inside your light or a lamp's pool it's clear; outside, only its eyes
function mobVisibility(m) {
  if (!isDark()) return 1;
  const y = m.d.ai === 'float' ? m.y : m.y - m.h / 2, r = lightRadius();
  let v = 1 - clamp((Math.hypot(m.x - P.x, y - (P.y - 12)) - r * 0.7) / (r * 0.5), 0, 1);
  for (const lp of M.lamps) { if (lp.out) continue; const d = Math.hypot(m.x - lp.x, y - (lp.y - 18)); if (d < 110) v = Math.max(v, 1 - clamp((d - 70) / 40, 0, 1)); }
  if (m.d.glow) v = Math.max(v, 0.35);
  if (m.d.ai === 'lurk' && !(m.state === 'tell' || m.state === 'charge' || m.aggro > 0)) v = Math.min(v, 0.15);
  return v;
}

// ---------------------------------------------------------------- companions
const COMP_NAMES = { vanguard: 'Bram', arcanist: 'Lisle', ranger: 'Fenna', shade: 'Quill-hand Jory' };
function syncCompanions() {
  comps = (S.companions || []).filter(c => c !== S.cls).slice(0, 2).map((c, i) => ({ cls: c, x: P.x - (i + 1) * 22 * P.face, y: P.y, face: P.face, cd: rnd(0.2, 1), anim: 0, i }));
}
function updateCompanions(dt) {
  if (!M || M.kind === 'town' || M.kind === 'jobtrial') return;
  for (const c of comps) {
    c.anim += dt; c.cd -= dt;
    const tx = P.x - (c.i + 1) * 24 * P.face;
    if (Math.abs(c.y - P.y) > 40 || Math.abs(c.x - P.x) > 220) { if (P.onGround) { c.x = P.x - (c.i + 1) * 14 * P.face; c.y = P.y; burst(c.x, c.y - 10, 8, '#fff6c9', 30, 0.4, 0); } }
    else if (P.onGround) c.y = P.y;
    const dx = tx - c.x; c.moving = Math.abs(dx) > 6; if (c.moving) { c.x += Math.sign(dx) * Math.min(Math.abs(dx), 110 * dt); c.face = Math.sign(dx); }
    if (c.cd <= 0) {
      const ranged = c.cls !== 'vanguard', range = ranged ? 130 : 40;
      const m = nearestMob(c.x, c.y - 12, range);
      if (m) {
        c.cd = 1.1; c.face = m.x > c.x ? 1 : -1;
        if (ranged) { const ty = m.d.ai === 'float' ? m.y : m.y - m.h / 2; for (let i = 0; i < 6; i++) parts.push({ x: c.x + (m.x - c.x) * i / 6, y: c.y - 12 + (ty - c.y + 12) * i / 6, vx: 0, vy: 0, t: 0, life: 0.2, col: c.cls === 'arcanist' ? '#73eff7' : '#c9ccd6', g: 0 }); }
        hitMob(m, 0.55, false, true);
      } else c.cd = 0.3;
    }
  }
}

// ---------------------------------------------------------------- the Lamplighters' Trial
function layoutTrial(M) {
  const F = M.h - 48; M.floorY = F;
  M.segs = [{ x1: 0, x2: M.w, y: F, floor: true }];
  const tops = [[140, 260], [330, 450], [490, 610], [650, 770], [840, 960]];
  tops.forEach(([a, b], i) => M.segs.push({ x1: a, x2: b, y: F - (i % 2 ? 140 : 96), wood: true }));
  M.segs.push({ x1: 240, x2: 860, y: F - 50 });
  M.ropes = tops.map(([a, b], i) => ({ x: Math.round((a + b) / 2), top: F - (i % 2 ? 140 : 96), bottom: (i % 2 ? F - 50 : F) })).filter(r => true);
  for (const r of M.ropes) { const below = M.segs.filter(s => s.y > r.top && r.x >= s.x1 && r.x <= s.x2).sort((a, b) => a.y - b.y)[0]; r.bottom = below.y; }
  placeExtras(M); M.built = true; return M;
}
function startTrial() {
  const F = M.segs[0].y;
  trial = { stage: 1, t: 900, shards: 0, lanterns: M.segs.filter(s => s.wood).map(s => ({ x: Math.round((s.x1 + s.x2) / 2), y: s.y, lit: false })), answer: [], flameHP: 100, flameT: 75, wave: 0, waveT: 2, warden: null, headLit: true, headT: 4 };
  const idx = [0, 1, 2, 3, 4].sort(() => Math.random() - 0.5).slice(0, 3); trial.answer = idx.sort();
  for (let i = 0; i < 10; i++) spawners.push({ type: 'shardmoth', x: rnd(80, M.w - 80), fy: rnd(F - 200, F - 40), timer: i * 0.3 });
  toast('STAGE 1: GATHER THE LIGHT', '#ffcd75', 'DEFEAT SHARD MOTHS FOR 20 LIGHT SHARDS');
}
function trialKill(m) {
  if (!trial) return;
  if (m.type === 'shardmoth' && trial.stage === 1) { trial.shards++; num(m.x, m.y - 12, 'SHARD ' + trial.shards + '/20', 'xp');
    if (trial.shards >= 20) { trial.stage = 2; spawners = []; for (const x of mobs) if (x.type === 'shardmoth') x.dead = 0.3; toast('STAGE 2: READ THE LANTERNS', '#ffcd75', 'LIGHT THREE OF THE FIVE. ONLY ONE SET IS RIGHT'); } }
  if (m.type === 'trialwarden') { trial.stage = 5; after(1.5, finishTrial); }
}
function updateTrial(dt) {
  if (!trial) return;
  trial.t -= dt;
  if (trial.t <= 0) { toast('TIME\'S UP', '#ff77a8', 'THE TRIAL ENDS'); trial = null; loadMap('e2', 'town'); return; }
  const F = M.segs[0].y;
  if (trial.stage === 2) {
    for (const [i, l] of trial.lanterns.entries()) if (!l.lit && Math.abs(P.x - l.x) < 14 && Math.abs(P.y - l.y) < 4) { l.lit = true; sfx.lantern(); }
    const lit = trial.lanterns.map((l, i) => l.lit ? i : -1).filter(i => i >= 0);
    if (lit.length === 3) {
      const right = lit.filter(i => trial.answer.includes(i)).length;
      if (right === 3) { trial.stage = 3; toast('STAGE 3: HOLD THE FLAME', '#ffcd75', 'PROTECT THE GREAT LANTERN FOR 75 SECONDS'); sfx.questDone(); }
      else { for (const l of trial.lanterns) l.lit = false; toast(right + ' OF 3 WERE RIGHT', '#94b0c2', 'THE LANTERNS GO DARK. TRY ANOTHER SET'); sfx.miss(); }
    }
  }
  if (trial.stage === 3) {
    trial.flameT -= dt; trial.waveT -= dt;
    if (trial.waveT <= 0) { trial.waveT = 6; trial.wave++; for (let i = 0; i < 3 + trial.wave; i++) { const side = i % 2 ? 40 : M.w - 40, type = pick(['gloomslime', 'nightboar', 'gloamwisp']); const m = spawnMob(type, MON[type].ai === 'float' ? null : M.segs[0], side + rnd(-20, 20), F - 60); m.minX = 30; m.maxX = M.w - 30; m.trial = true; } }
    for (const m of mobs) if (m.trial && !m.dead) {
      m.dir = M.w / 2 > m.x ? 1 : -1; m.moving = true; m.aggro = 0;
      if (Math.abs(m.x - M.w / 2) < 24) { trial.flameHP -= 6 * dt; if (Math.random() < 0.1) burst(M.w / 2, F - 30, 2, '#94b0c2', 30, 0.4, 0); }
      else if (m.d.ai !== 'float' && m.state === 'wander') m.x += m.dir * m.d.speed * 0.6 * dt;
      else if (m.d.ai === 'float') { m.x += m.dir * 30 * dt; m.y += ((F - 40) - m.y) * dt; }
    }
    if (trial.flameHP <= 0) { toast('THE FLAME GOES OUT', '#ff77a8', 'THE TRIAL IS FAILED'); trial = null; after(1.2, () => loadMap('e2', 'town')); return; }
    if (trial.flameT <= 0) {
      trial.stage = 4; for (const m of mobs) if (m.trial) m.dead = 0.3;
      const w = spawnMob('trialwarden', M.segs[0], M.w * 0.7); w.minX = 60; w.maxX = M.w - 60; trial.warden = w;
      toast('STAGE 4: THE TRIAL WARDEN', '#ffcd75', 'IT CAN ONLY BE HURT WHILE ITS HEAD IS LIT'); sfx.boss();
    }
  }
  if (trial.stage === 4 && trial.warden && !trial.warden.dead) {
    trial.headT -= dt; if (trial.headT <= 0) { trial.headLit = !trial.headLit; trial.headT = trial.headLit ? 4 : 3; }
    trial.warden.immune = !trial.headLit;
  }
}
function finishTrial() {
  const first = !S.flags.trialDone;
  S.flags.trialDone = true; S.flags.trialCount = (S.flags.trialCount || 0) + 1; if (S.flags.trialCount >= 3) S.flags.trial3 = true;
  const tokens = first ? 20 : 10;
  addItem('trial_token', tokens); gainXP(Math.round(need(S.lvl) * 0.12));
  toast('TRIAL PASSED', '#ffcd75', '+' + tokens + ' TRIAL TOKENS'); sfx.questDone();
  trial = null; questDirty = true; save();
  after(2.5, () => loadMap('e2', 'town'));
}

// ---------------------------------------------------------------- the Trial of the Second Lantern
function startJobTrial() {
  removeItem('dark_marble', countItem('dark_marble'));
  jobTrial = { t: 240 };
  for (const sp of spawners) sp.timer = 0;
  toast('GATHER 30 DARK MARBLES', '#ffcd75', 'FOUR MINUTES');
}
function updateJobTrial(dt) {
  if (!jobTrial) return;
  jobTrial.t -= dt;
  if (countItem('dark_marble') >= 30) { jobTrial = null; toast('THIRTY MARBLES', '#a7f070', 'RETURN TO MAEL IN CANDLEWICK'); after(2, () => loadMap('w1', 'town')); return; }
  if (jobTrial.t <= 0) { jobTrial = null; removeItem('dark_marble', countItem('dark_marble')); toast('TIME\'S UP', '#ff77a8', 'TALK TO MAEL TO TRY AGAIN'); after(1.5, () => loadMap('w1', 'town')); }
}
function advanceSpec(sp) {
  S.spec = sp;
  const w = S.cls + '_w5'; if (!countItem(w) && !(S.worn.weapon && S.worn.weapon.id === w)) addItem(w, 1);
  recalc(); sfx.lantern(); levelBurst();
  toast('YOU ARE NOW A ' + SPECS[sp].name.toUpperCase(), '#ffcd75', 'NEW SKILLS ARE WAITING IN THE SKILLS MENU'); save();
}

// ---------------------------------------------------------------- per-map set-up and per-frame hooks
function f2OnLoad() {
  traps = []; zones = []; syncCompanions();
  if (trial && M.id !== 'tr') trial = null;
  if (jobTrial && M.id !== 'jt') jobTrial = null;
  if (M.id === 'tr') startTrial();
  if (M.id === 'jt' && questActive('n8') && !S.spec) startJobTrial();
  if (F2_POSTS[M.id] && !S.flags[F2_POSTS[M.id]]) { const t = topSeg(M); M.dyn.post = { x: Math.round((t.x1 + t.x2) / 2), y: t.y }; }
  f2bOnLoad();
}
function f2Update(dt) { updateDarkness(dt); updateTrapsZones(dt); updateCompanions(dt); updateTrial(dt); updateJobTrial(dt); f2bUpdate(dt); }
function f2OnKill(m) {
  trialKill(m);
  if (m.type === 'marblewraith' && jobTrial) { addItem('dark_marble', 1, true); num(m.x, m.y - 12, 'MARBLE ' + countItem('dark_marble') + '/30', 'xp'); }
}

// =====================================================================
//  floor 2, second half: systems
//  coloured flames, bogs, lamps that go out, monster traits, fire on the ground,
//  and the three bosses (Mother Gloam, the Cinder Stag, the Bellwether)
// =====================================================================
let hazards = [];
const FLAME_COL = { blue: 0x8ec8ff, green: 0xa7f070, violet: 0xd0a0ff };
const FLAME_NAME = { blue: 'BLUE', green: 'GREEN', violet: 'VIOLET' };
function flameTint(base) { return S.flame && FLAME_COL[S.flame] ? FLAME_COL[S.flame] : base; }
function useFlame(d) {
  if (!S.worn.lantern) { toast('NO LANTERN EQUIPPED', '#ff77a8'); return; }
  S.flame = S.flame === d.flame ? null : d.flame;
  sfx.lantern();
  toast(S.flame ? FLAME_NAME[S.flame] + ' FLAME LIT' : 'YOUR LANTERN BURNS GOLD AGAIN', S.flame ? '#' + FLAME_COL[S.flame].toString(16).padStart(6, '0') : '#ffcd75');
  burst(P.x, P.y - 12, 20, S.flame ? '#' + FLAME_COL[S.flame].toString(16).padStart(6, '0') : '#ffcd75', 50, 0.6, 30);
}

// ---------------------------------------------------------------- lamps that go out
function lampOut(lp, why) {
  if (lp.out) return;
  lp.out = true; lp.dim = 0;
  burst(lp.x, lp.y - 18, 10, '#566c86', 30, 0.8, -20);
  if (why) log(why, '#94b0c2');
}
function relightLamp(lp, cost) {
  if (cost && S.oil < cost) { if (!P.lampMsg) { log('Your lantern is too low to share its flame. You need ' + cost + ' oil.', '#94b0c2'); P.lampMsg = 3; } return false; }
  lp.out = false; lp.dim = 0; if (cost) S.oil -= cost;
  sfx.lantern(); burst(lp.x, lp.y - 18, 16, '#ffcd75', 50, 0.7, 30); num(lp.x, lp.y - 34, 'RELIT', 'heal');
  return true;
}

// ---------------------------------------------------------------- monster traits
// returns true when the trait has moved the monster itself this frame
function mobTrait(m, dt) {
  const d = m.d, tr = d.trait;
  if (tr === 'inhale') {
    if (m.inT === undefined) m.inT = rnd(2, 5);
    m.inT -= dt;
    if (m.inT <= 0 && Math.abs(P.x - m.x) < 90 && Math.abs(P.y - m.y) < 40 && P.ko <= 0) {
      m.inT = 6; P.dimT = 3; num(m.x, m.y - m.h - 8, 'INHALE', 'miss');
      for (let i = 0; i < 10; i++) parts.push({ x: P.x + rnd(-12, 12), y: P.y - rnd(4, 24), vx: (m.x - P.x) * 1.4, vy: 0, t: 0, life: 0.6, col: '#ffcd75', g: 0 });
    }
    return false;
  }
  if (tr === 'repel') {
    if (!isDark() || S.oil <= 0 || !S.worn.lantern) return false;
    const dx = m.x - P.x, dy = m.y - (P.y - 14), dist = Math.hypot(dx, dy), r = lightRadius() * 0.75;
    if (dist < r) { m.x = clamp(m.x + dx / (dist || 1) * d.speed * 1.2 * dt, 20, M.w - 20); m.y = clamp(m.y + dy / (dist || 1) * d.speed * 1.2 * dt, 30, M.segs[0].y - 4); m.dir = dx > 0 ? -1 : 1; return true; }
    return false;
  }
  if (tr === 'snuff') {
    if (m.aggro > 0 || !m.seg) return false;
    let best = null, bd = 260;
    for (const lp of M.lamps) if (!lp.out && Math.abs(lp.y - m.y) < 4 && lp.x > m.seg.x1 && lp.x < m.seg.x2) { const dd = Math.abs(lp.x - m.x); if (dd < bd) { bd = dd; best = lp; } }
    if (!best) return false;
    m.dir = best.x > m.x ? 1 : -1; m.moving = true;
    if (bd < 6) { lampOut(best); num(m.x, m.y - m.h - 8, 'SNUFF', 'miss'); m.t = 2; m.moving = false; }
    else m.x = clamp(m.x + m.dir * d.speed * dt, m.minX, m.maxX);
    return true;
  }
  if (tr === 'follow') {
    if (!m.seg || P.ko > 0) return false;
    const dx = P.x - m.x;
    if (Math.abs(dx) < 180 && Math.abs(P.y - m.y) < 30) { m.dir = dx > 0 ? 1 : -1; m.moving = Math.abs(dx) > 18; if (m.moving) m.x = clamp(m.x + m.dir * d.speed * dt, m.minX, m.maxX); return true; }
    return false;
  }
  return false;
}
// extra hit effects, called from hurt()
function traitOnHurt(src, dmg) {
  if (!src || !src.d) return dmg;
  if (src.d.trait === 'drainoil' && S.oil > 0) { const k = Math.min(S.oil, 15); S.oil -= k; num(P.x, P.y - 42, 'OIL -' + Math.round(k), 'miss'); }
  if (src.d.trait === 'repel' && S.oil <= 0) dmg *= 1.5;
  return dmg;
}

// ---------------------------------------------------------------- loading a map
function f2bOnLoad() {
  hazards = [];
  for (const lp of M.lamps) { lp.out = false; lp.dim = 0; }
  // bogs: patches of floor that drag you down, unless a green flame shows the safe ground
  M.dyn.bogs = [];
  if (M.bog) { const F = M.segs[0]; for (let x = 260 + srand() * 100; x < M.w - 300; x += 280 + srand() * 200) M.dyn.bogs.push({ x1: Math.round(x), x2: Math.round(x + 90 + srand() * 60), y: F.y }); }
  // the secret map behind the blue door
  if (M.secret && !S.flags['secret_' + M.id]) {
    S.flags['secret_' + M.id] = true;
    after(1.2, () => { toast('A SUNKEN CACHE', '#8ec8ff', 'SOMEONE HID THIS HERE ON PURPOSE'); addItem('scroll_bold', 1); addItem('lantern_oil', 10); log('You found a Bold Scroll and 10 Lantern Oil.', '#8ec8ff'); });
  }
  // the Cinder Stag comes back five minutes after it falls
  if (M.fieldBoss) M.dyn.fbT = 0;
  // Wren's trail marks
  if (M.violet) { M.dyn.marks = []; const F = M.segs[0]; for (let x = 140; x < M.w - 60; x += 130) M.dyn.marks.push({ x, y: F.y }); }
  if (M.id === 'dg3' && questActive('n14') && !S.flags.metWren) { S.flags.metWren = true; after(1, () => toast('WREN', '#e43b44', 'A LAMPLIGHTER WHO PUTS OUT LAMPS')); }
}
const fieldBossReady = () => Date.now() - (S.flags.stagT || 0) > 300000;

// ---------------------------------------------------------------- every frame
function f2bUpdate(dt) {
  if (P.dimT > 0) P.dimT -= dt;
  if (P.lampMsg > 0) P.lampMsg -= dt;
  if (M.kind === 'town') return;
  // touch a dark lamp to share your flame with it
  const inFight = mobs.some(m => m.boss && !m.dead && m.boss !== 'cinderstag');
  for (const lp of M.lamps) if (lp.out && !lp.noTouch && Math.abs(P.x - lp.x) < 12 && Math.abs(P.y - lp.y) < 4 && P.ko <= 0) relightLamp(lp, inFight ? 0 : 15);
  // glowworms are a light of their own: no oil burns while one is close
  if (isDark() && S.oil > 0 && mobs.some(m => !m.dead && m.d.trait === 'follow' && Math.hypot(m.x - P.x, m.y - P.y) < 60)) S.oil = Math.min(oilMax(), S.oil + dt / 3);
  // bogs
  if (M.dyn.bogs && M.dyn.bogs.length && S.flame !== 'green') {
    const b = M.dyn.bogs.find(b => P.x > b.x1 && P.x < b.x2 && Math.abs(P.y - b.y) < 2 && P.onGround);
    if (b) {
      P.x -= P.vx * dt * 0.55;
      P.bogT = (P.bogT || 0) - dt;
      if (P.bogT <= 0) { P.bogT = 1.5; const k = Math.max(1, Math.round(ST.mhp * 0.02)); S.hp = Math.max(1, S.hp - k); num(P.x, P.y - 30, k, 'hurt'); if (!P.bogMsg) { P.bogMsg = 1; log('The bog drags at your legs. A green flame would show you where it\'s safe.', '#a7f070'); } }
      if (Math.random() < 0.3) parts.push({ x: P.x + rnd(-6, 6), y: P.y - 1, vx: 0, vy: -20, t: 0, life: 0.4, col: '#4a7a4a', g: 0 });
    }
  }
  // fire on the ground
  for (const h of hazards) {
    h.t -= dt; h.tick -= dt;
    if (h.tick <= 0 && P.x > h.x1 && P.x < h.x2 && Math.abs(P.y - h.y) < 6 && P.invuln <= 0 && P.ko <= 0) { h.tick = 0.6; hurt(h.dmg, (h.x1 + h.x2) / 2, null); }
    if (Math.random() < 0.5) parts.push({ x: h.x1 + Math.random() * (h.x2 - h.x1), y: h.y - 2, vx: 0, vy: -50 - Math.random() * 40, t: 0, life: 0.5, col: Math.random() < 0.5 ? '#ef7d57' : '#ffcd75', g: 0 });
  }
  hazards = hazards.filter(h => h.t > 0);
  // the Cinder Stag returns
  if (M.fieldBoss && !mobs.some(m => m.boss === M.fieldBoss && !m.remove) && fieldBossReady()) {
    M.dyn.fbT -= dt;
    if (M.dyn.fbT <= 0) { M.dyn.fbT = 5; spawnBoss(M.fieldBoss); log('The ash stirs. Hooves of fire strike the ground.', '#ef7d57'); }
  }
}

// ---------------------------------------------------------------- bosses
const BOSS_SETUP = {}, BOSS_UPDATE = {}, BOSS_DRAW = {}, BOSS_KILL = {};
const bossHit = (m, mult, x1, x2, yTop) => { if (P.invuln <= 0 && !P.dash && P.ko <= 0 && P.x > x1 && P.x < x2 && P.y > (yTop === undefined ? -1e9 : yTop)) hurtPlayerFrom(m, mult); };

// Mother Gloam: she drinks light. Keep her pool's three lamps burning when she breathes in and she starves.
BOSS_SETUP.mothergloam = m => {
  const F = M.segs[0];
  M.lamps = [{ x: 210, y: F.y - 96, ph: 0 }, { x: M.w / 2, y: F.y, ph: 2 }, { x: M.w - 210, y: F.y - 96, ph: 4 }];
  m.posts = M.lamps; m.x = M.w * 0.7; m.bt = 3; m.inT = 7;
};
BOSS_UPDATE.mothergloam = (m, dt) => {
  const F = M.segs[0];
  m.takeMult = m.soft > 0 ? 1.6 : 1;
  if (m.soft > 0) { m.soft -= dt; return; }
  if (m.phase === 1 && m.hp <= m.mhp * 0.5) {
    m.phase = 2; for (const lp of m.posts) lampOut(lp);
    for (let i = 0; i < 3; i++) { const a = spawnMob('gloomslime', F, clamp(rnd(150, M.w - 150), 80, M.w - 80)); a.add = true; a.minX = 60; a.maxX = M.w - 60; }
    toast('MOTHER GLOAM DRINKS EVERY LIGHT', '#b26ef0', 'RELIGHT HER LAMPS. GUARD THE ONE NEAREST HER WHEN SHE BREATHES IN'); sfx.ko(); shake = 5;
  }
  m.inT -= dt;
  if (m.atk === 'inhale') {
    m.at -= dt;
    // a pull toward her mouth
    if (P.ko <= 0 && P.state !== 'climb') P.x += (m.x > P.x ? 1 : -1) * 34 * dt;
    if (Math.random() < 0.8) { const lp = m.posts[irnd(0, 2)]; if (!lp.out) parts.push({ x: lp.x, y: lp.y - 18, vx: (m.x - lp.x) * 1.2, vy: (m.y - 30 - lp.y) * 1.2, t: 0, life: 0.8, col: '#ffcd75', g: 0 }); }
    if (m.at <= 0) {
      m.atk = null; m.inT = m.phase === 2 ? 6 : 7.5; m.bt = 1.5;
      if (Math.hypot(P.x - m.x, P.y - m.y) < 220 && S.oil > 0) { const k = Math.min(S.oil, 20); S.oil -= k; num(P.x, P.y - 42, 'OIL -' + Math.round(k), 'miss'); }
      // she eats the lamp nearest to her, unless it's guarded: a lamp with you standing at it holds
      const lit = m.posts.filter(lp => !lp.out);
      const near = lit.filter(lp => Math.abs(lp.x - m.x) < 170 && !(Math.abs(P.x - lp.x) < 20 && Math.abs(P.y - lp.y) < 6)).sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0];
      if (near) lampOut(near);
      if (m.posts.every(lp => !lp.out)) { m.soft = 5; toast('SHE CHOKES ON THE LIGHT', '#ffcd75', 'STRIKE NOW'); sfx.boss(); burst(m.x, m.y - 30, 40, '#ffcd75', 100, 1, 60); }
      else if (!near && lit.length === 3) {}
    }
    return;
  }
  if (m.inT <= 0 && !m.atk) { m.atk = 'inhale'; m.at = 2; toast('MOTHER GLOAM BREATHES IN', '#b26ef0', 'STAND BY THE LAMP NEAREST HER'); return; }
  // creep and hop
  if (!m.atk) {
    m.dir = P.x > m.x ? 1 : -1;
    if (Math.abs(P.x - m.x) > 50) m.x = clamp(m.x + m.dir * (m.phase === 2 ? 26 : 18) * dt, m.minX, m.maxX);
    if (m.bt <= 0) { m.atk = 'slam'; m.at = 0.8; }
  } else if (m.atk === 'slam') {
    m.at -= dt;
    if (m.at <= 0) {
      sfx.stomp(); shake = 5;
      for (const dir of [-1, 1]) projs.push({ owner: 'm', ground: true, x: m.x + dir * 44, y: F.y - 5, vx: dir * 160, vy: 0, life: 3, dmg: mobDMG(m.lvl) * 1.2, col: 0x5f3c8a, r: 6 });
      m.atk = null; m.bt = m.phase === 2 ? 2.6 : 3.6;
    }
  }
  bossHit(m, 1, m.x - 36, m.x + 36, F.y - 56);
};
BOSS_KILL.mothergloam = m => {
  S.flags.mothergloam = true;
  for (const a of mobs) if (a.add) a.dead = 0.3;
  if (questActive('n11') && !countItem('wrens_pack')) after(1.5, () => { addItem('wrens_pack', 1); toast('AN ABANDONED PACK', '#c28569', 'IT WAS UNDER HER, IN THE POOL. A NAME IS SEWN IN THE FLAP'); });
};

// The Cinder Stag: a field boss in Stag's Run. While it burns, blows barely mark it. Draw it past a lantern
// post and the post drinks its fire, for a while.
BOSS_SETUP.cinderstag = m => { m.burning = true; m.burnT = 0; m.bt = 2.5; m.x = M.w * 0.75; m.field = true; };
BOSS_UPDATE.cinderstag = (m, dt) => {
  const F = M.segs[0];
  if (!m.burning) { m.burnT -= dt; if (m.burnT <= 0) { m.burning = true; toast('THE STAG REKINDLES', '#ef7d57'); } }
  m.takeMult = m.burning ? 0.2 : 1;
  if (!m.atk) {
    m.dir = P.x > m.x ? 1 : -1;
    if (Math.abs(P.x - m.x) > 60) m.x = clamp(m.x + m.dir * 26 * dt, m.minX, m.maxX);
    if (m.bt <= 0 && Math.abs(P.y - F.y) < 30) { m.atk = 'tell'; m.at = 0.7; m.chDir = m.dir; }
  } else if (m.atk === 'tell') { m.at -= dt; if (m.at <= 0) { m.atk = 'charge'; m.at = 1.6; m.lastX = m.x; } }
  else if (m.atk === 'charge') {
    m.at -= dt;
    m.x = clamp(m.x + m.chDir * 260 * dt, m.minX, m.maxX);
    // fire left behind
    if (m.burning && Math.abs(m.x - m.lastX) > 40) { hazards.push({ x1: Math.min(m.x, m.lastX), x2: Math.max(m.x, m.lastX), y: F.y, t: 4, tick: 0, dmg: mobDMG(m.lvl) * 0.5 }); m.lastX = m.x; }
    // a lit lamp in its path drinks its fire
    if (m.burning) for (const lp of M.lamps) if (!lp.out && Math.abs(lp.y - F.y) < 4 && Math.abs(lp.x - m.x) < 14) {
      m.burning = false; m.burnT = 8; lampOut(lp); toast('THE LAMP DRINKS THE STAG\'S FIRE', '#ffcd75', 'IT CAN BE HURT FOR A FEW SECONDS'); sfx.lantern(); burst(lp.x, lp.y - 18, 30, '#ef7d57', 80, 0.8, 40); break;
    }
    bossHit(m, 1.5, m.x - 28, m.x + 28, F.y - 52);
    if (m.at <= 0 || m.x <= m.minX || m.x >= m.maxX) { m.atk = null; m.bt = 2.2; }
    return;
  }
  bossHit(m, 1, m.x - 20, m.x + 20, F.y - 52);
};
BOSS_KILL.cinderstag = m => { S.flags.stagT = Date.now(); S.flags.cinderstag = true; hazards = []; after(2.5, () => log('The stag\'s embers sink into the ash. It will rise again.', '#ef7d57')); };

// The Bellwether: the lock at the top of the drowned belfry.
BOSS_SETUP.bellwether = m => {
  const F = M.segs[0];
  M.lamps = [{ x: 210, y: F.y - 96, ph: 0, noTouch: true }, { x: M.w / 2, y: F.y, ph: 2, noTouch: true }, { x: M.w - 210, y: F.y - 96, ph: 4, noTouch: true }];
  m.posts = M.lamps; m.spots = [{ x: M.w / 2, y: F.y }, { x: 210, y: F.y - 96 }, { x: M.w - 210, y: F.y - 96 }];
  m.x = M.w / 2; m.ringT = 3; m.tpT = 9; m.rings = []; m.waterT = 0;
};
BOSS_UPDATE.bellwether = (m, dt) => {
  const F = M.segs[0];
  const hush = mobs.filter(x => x.add && !x.dead).length;
  m.takeMult = hush ? 0.5 : 1;
  if (m.phase === 1 && m.hp <= m.mhp * 0.66) {
    m.phase = 2; toast('THE BELFRY FLOODS', '#73eff7', 'STAY OFF THE FLOOR WHEN YOU CAN. HUSHLINGS SHIELD THE BELL');
    for (let i = 0; i < 3; i++) { const a = spawnMob('hushling', null, rnd(150, M.w - 150), rnd(120, F.y - 80)); a.add = true; }
    sfx.boss(); shake = 5;
  }
  if (m.phase === 2 && m.hp <= m.mhp * 0.33) {
    m.phase = 3; for (const lp of m.posts) { lp.noTouch = false; lp.dim = 12; }
    toast('THE LANTERNS DIM', '#ffcd75', 'TOUCH THEM TO KEEP THEM BURNING. IF ALL GO OUT, IT MENDS');
    sfx.ko();
  }
  // phase 3: lanterns dim; all out heals it
  if (m.phase === 3) {
    for (const lp of m.posts) {
      if (!lp.out) { lp.dim -= dt; if (lp.dim <= 0) lampOut(lp); if (Math.abs(P.x - lp.x) < 14 && Math.abs(P.y - lp.y) < 6) lp.dim = 12; }
      else if (Math.abs(P.x - lp.x) < 12 && Math.abs(P.y - lp.y) < 4 && P.ko <= 0) { relightLamp(lp, 0); lp.dim = 12; }
    }
    if (m.posts.every(lp => lp.out)) {
      const h = Math.round(m.mhp * 0.08); m.hp = Math.min(m.mhp, m.hp + h); num(m.x, m.y - 90, '+' + h, 'heal');
      toast('THE DARK MENDS THE BELL', '#94b0c2'); for (const lp of m.posts) { lp.out = false; lp.dim = 12; }
    }
  }
  // water on the floor
  if (m.phase >= 2) {
    m.waterT -= dt;
    if (m.waterT <= 0 && P.onGround && Math.abs(P.y - F.y) < 2 && P.ko <= 0) { m.waterT = 1.5; const k = Math.max(1, Math.round(mobDMG(m.lvl) * 0.4)); S.hp = Math.max(1, S.hp - k); num(P.x, P.y - 30, k, 'hurt'); }
  }
  // rings of sound: jump over them
  m.ringT -= dt;
  if (m.ringT <= 0) { m.ringT = m.phase === 3 ? 2.6 : 3.4; m.rings.push({ x: m.x, y: m.y, r: 10, hit: false }); sfx.stomp(); shake = 2; }
  for (const rg of m.rings) {
    rg.r += 190 * dt;
    if (!rg.hit && P.onGround && Math.abs(P.y - rg.y) < 6 && Math.abs(Math.abs(P.x - rg.x) - rg.r) < 10 && P.invuln <= 0 && P.ko <= 0) { rg.hit = true; hurtPlayerFrom(m, 1.2); }
  }
  m.rings = m.rings.filter(rg => rg.r < 700);
  // move between the three spots
  m.tpT -= dt;
  if (m.tpT <= 0) {
    m.tpT = m.phase === 3 ? 7 : 10;
    const cur = m.spots.findIndex(s => Math.abs(s.x - m.x) < 4 && Math.abs(s.y - m.y) < 4);
    const opts = m.spots.filter((s, i) => i !== cur), to = opts[irnd(0, opts.length - 1)];
    burst(m.x, m.y - 40, 30, '#73eff7', 80, 0.7, 0); m.x = to.x; m.y = to.y; burst(m.x, m.y - 40, 30, '#73eff7', 80, 0.7, 0); sfx.spawn();
  }
  m.dir = P.x > m.x ? 1 : -1;
  bossHit(m, 1, m.x - 14, m.x + 14, m.y - 78);
};
BOSS_KILL.bellwether = m => {
  S.flags.bellwether = true; S.flags.floor2Done = true;
  for (const a of mobs) if (a.add) a.dead = 0.3;
  if (!S.flags.crown2) grantCrown(2);
  // the bell rings once more, and every lantern flickers
  shake = 12; sfx.boss();
  for (const lp of M.lamps) lampOut(lp);
  after(1.2, () => { for (const lp of M.lamps) relightLamp(lp, 0); });
  const lines = [
    [2.5, 'THE BELL RINGS', '#c79a4a', 'EVERY LANTERN ON TWO FLOORS FLICKERS'],
    [6, 'WREN', '#e43b44', '"THERE. ONE LOCK OPEN. DO YOU FEEL IT?"'],
    [9.5, 'WREN', '#e43b44', '"THE STAIR IS OPEN NOW. I\'M GOING UP. FOLLOW ME IF YOU LIKE."'],
    [13, 'FLOOR 2 CLEARED', '#ffcd75', 'GO RIGHT, TO THE SECOND STAIR']
  ];
  for (const [t, a, c, b] of lines) after(t, () => toast(a, c, b));
  after(6, () => log('Wren stands in the doorway, lantern dark. "They told you the lanterns keep the Hush out. Ask them what\'s on the other side of the locks."', '#e43b44'));
};

// ---------------------------------------------------------------- textures, drawn with code
function drawMotherGloam(mouth) {
  const c = mkCanvas(90, 60), x = c.getContext('2d');
  const r = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  for (let row = 0; row < 52; row++) {
    const half = Math.round(Math.sqrt(Math.max(0, 1 - Math.pow((52 - row) / 52, 2))) * 44);
    r(45 - half - 1, 8 + row, half * 2 + 2, 1, '#1c1016');
    r(45 - half, 8 + row, half * 2, 1, row < 8 ? '#7a54b0' : row > 44 ? '#2b1c40' : '#5f3c8a');
  }
  r(18, 20, 10, 4, '#7a54b0'); r(60, 16, 6, 3, '#7a54b0');
  for (const ex of [30, 54]) { r(ex - 1, 26, 8, 8, '#1c1016'); r(ex, 27, 6, 6, '#fff6c9'); r(ex + 2, 29, 2, 3, '#1c1016'); }
  if (mouth) { r(32, 40, 26, 12, '#1c1016'); r(34, 42, 22, 8, '#0a0612'); r(40, 46, 10, 3, '#b26ef0'); }
  else r(36, 44, 18, 2, '#1c1016');
  // lights she has swallowed, glimmering under the skin
  for (const [lx, ly] of [[22, 40], [66, 38], [50, 52], [14, 50]]) { r(lx, ly, 3, 3, '#ffcd75'); r(lx + 1, ly + 1, 1, 1, '#fff6c9'); }
  return c;
}
function drawCinderStag(burning) {
  const c = mkCanvas(64, 56), x = c.getContext('2d');
  const r = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  const body = burning ? '#5a2a1e' : '#3a3634', hi = burning ? '#ef7d57' : '#6a6460';
  for (const lx of [14, 22, 40, 48]) { r(lx - 1, 34, 5, 21, '#1c1016'); r(lx, 35, 3, 19, body); }
  r(9, 21, 46, 16, '#1c1016'); r(10, 22, 44, 14, body); r(10, 22, 44, 3, hi);
  r(46, 10, 12, 16, '#1c1016'); r(47, 11, 10, 14, body); r(50, 14, 2, 2, burning ? '#ffcd75' : '#94b0c2'); r(56, 20, 3, 3, '#1c1016');
  // antlers
  const ant = burning ? '#ffcd75' : '#8a8480';
  for (const [ax, ay] of [[48, 9], [47, 7], [46, 5], [45, 3], [44, 1], [49, 5], [50, 3], [53, 9], [54, 7], [55, 5], [56, 3], [57, 1], [52, 5]]) r(ax, ay, 2, 2, ant);
  if (burning) for (const [fx, fy] of [[14, 18], [24, 16], [34, 18], [44, 17], [20, 14], [38, 15]]) { r(fx, fy, 3, 5, '#ef7d57'); r(fx + 1, fy - 2, 1, 3, '#ffcd75'); }
  r(6, 22, 5, 4, burning ? '#ef7d57' : '#6a6460');
  return c;
}
function drawBellwether(swing) {
  const c = mkCanvas(44, 84), x = c.getContext('2d');
  const r = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  // a drowned bell on a robe of weed and rope
  for (let row = 0; row < 40; row++) {
    const half = Math.round(6 + Math.pow(row / 40, 1.6) * 15);
    r(22 - half - 1, 4 + row, half * 2 + 2, 1, '#1c1016');
    r(22 - half, 4 + row, half * 2, 1, row < 4 ? '#e0b860' : row % 9 === 0 ? '#8a6a2a' : '#c79a4a');
  }
  r(4, 42, 36, 4, '#1c1016'); r(5, 43, 34, 2, '#8a6a2a');
  r(20, 0, 4, 5, '#1c1016'); r(21, 1, 2, 3, '#c79a4a');
  r(17, 16, 10, 10, '#1c1016'); r(18, 17, 8, 8, '#12303a'); r(20, 19, 4, 4, '#73eff7'); r(21, 20, 2, 2, '#e8ffff');
  // robe
  for (let row = 0; row < 34; row++) { const half = 9 + Math.round(row / 6); r(22 - half - 1, 46 + row, half * 2 + 2, 1, '#1c1016'); r(22 - half, 46 + row, half * 2, 1, row % 5 === 0 ? '#1d4f4a' : '#29366f'); }
  // the clapper, swinging
  const cx = 22 + (swing ? 6 : 0);
  r(cx - 1, 44, 2, 8, '#1c1016'); r(cx - 3, 50, 6, 6, '#1c1016'); r(cx - 2, 51, 4, 4, '#a0a7b8');
  return c;
}
function f2bTextures() {
  TX.gloam = TEX(drawMotherGloam(false)); TX.gloamMouth = TEX(drawMotherGloam(true)); TX.gloamW = TEX(silhouette(drawMotherGloam(false)));
  TX.stag = TEX(drawCinderStag(true)); TX.stagCold = TEX(drawCinderStag(false)); TX.stagW = TEX(silhouette(drawCinderStag(true)));
  TX.bell = [TEX(drawBellwether(false)), TEX(drawBellwether(true))]; TX.bellW = TEX(silhouette(drawBellwether(false)));
}
BOSS_DRAW.mothergloam = (m, s) => {
  s.texture = m.flash > 0 ? TX.gloamW : m.atk === 'inhale' ? TX.gloamMouth : TX.gloam;
  const squish = m.atk === 'slam' ? 1 + Math.sin(T * 30) * 0.04 : 1 + Math.sin(T * 2) * 0.02;
  s.scale.set((m.dir > 0 ? 1 : -1) * squish, 2 - squish); s.position.set(Math.round(m.x), Math.round(m.y));
  s.tint = m.soft > 0 ? 0xffe0a0 : 0xffffff;
  if (!m.dead) light(m.x, m.y - 30, 80, 0xb26ef0, 0.5);
};
BOSS_DRAW.cinderstag = (m, s) => {
  s.texture = m.flash > 0 ? TX.stagW : m.burning ? TX.stag : TX.stagCold;
  s.scale.set(m.dir > 0 ? 1 : -1, 1); s.position.set(Math.round(m.x + (m.atk === 'tell' ? Math.sin(T * 50) : 0)), Math.round(m.y));
  if (m.atk === 'charge') s.scale.set(m.chDir > 0 ? 1 : -1, 1);
  s.tint = 0xffffff;
  if (!m.dead && m.burning) { light(m.x, m.y - 30, 110, 0xff8040, 0.9); glow(m.x, m.y - 46, 20, 0xffcd75, 0.5); }
};
BOSS_DRAW.bellwether = (m, s) => {
  s.texture = m.flash > 0 ? TX.bellW : TX.bell[Math.floor(T * 2) % 2];
  s.scale.set(1, 1); s.position.set(Math.round(m.x), Math.round(m.y + Math.sin(T * 1.5) * 2 - 2));
  s.tint = m.takeMult < 1 ? 0x9090b0 : 0xffffff;
  if (!m.dead) { light(m.x, m.y - 64, 70, 0x73eff7, 0.6); glow(m.x, m.y - 64, 8, 0xe8ffff, 0.7); }
  for (const rg of m.rings) { for (const dir of [-1, 1]) { const rx = rg.x + dir * rg.r; L.glowFx.rect(Math.round(rx - 1), Math.round(rg.y - 10), 3, 10).fill({ color: 0x73eff7, alpha: 0.8 }); glow(rx, rg.y - 5, 10, 0x73eff7, 0.5); } }
};

// ---------------------------------------------------------------- drawing the second half's set pieces
function f2bDraw() {
  if (!M || !M.dyn) return;
  const g = L.fx;
  for (const b of (M.dyn.bogs || [])) {
    const safe = S.flame === 'green';
    for (let x = b.x1; x < b.x2; x += 2) { const w = Math.sin(T * 2 + x * 0.2) > 0.6 ? 1 : 0; g.rect(x, b.y - 1 - w, 2, 2 + w).fill({ color: safe ? 0x38b764 : 0x2c4a3a, alpha: safe ? 0.5 : 0.95 }); }
    if (safe) glow((b.x1 + b.x2) / 2, b.y - 2, (b.x2 - b.x1) / 2, 0xa7f070, 0.25);
    else if (Math.floor(T * 3 + b.x1) % 4 === 0) g.rect(b.x1 + ((T * 37 + b.x1) % (b.x2 - b.x1)), b.y - 3, 2, 2).fill(0x4a7a4a);
  }
  if (M.dyn.marks && S.flame === 'violet') for (const k of M.dyn.marks) { g.rect(k.x - 1, k.y - 14, 2, 8).fill({ color: 0xd0a0ff, alpha: 0.9 }); g.rect(k.x - 3, k.y - 12, 6, 2).fill({ color: 0xd0a0ff, alpha: 0.9 }); glow(k.x, k.y - 10, 8, 0xd0a0ff, 0.6); }
  for (const h of hazards) { glow((h.x1 + h.x2) / 2, h.y - 6, (h.x2 - h.x1) / 2 + 6, 0xef7d57, 0.4 * Math.min(1, h.t)); light((h.x1 + h.x2) / 2, h.y - 10, (h.x2 - h.x1) * 0.6 + 20, 0xff9040, 0.7 * Math.min(1, h.t)); }
  // the blue flame shows a hidden door's outline
  if (S.flame === 'blue') for (const p of portals) if (HIDDEN_DOORS[p.key]) glow(p.x, p.y - 16, 20, 0x8ec8ff, 0.6);
}

// =====================================================================
//  the floor 1 beta: no classes, floor 2 sealed, fresh saves
//  Floor 2's maps and quests stay in the code for later builds, but
//  nothing in the beta can reach them.
// =====================================================================
const BETA = true;
for (const id in QUESTS) if (!F1_QUESTS.has(id)) QUESTS[id].locked = true;
GATES['stair>e1'] = () => 'The stair climbs on to floor 2. It opens in a later build.';

PANELS.ending = () => ({ title: 'End of the beta',
  body: h('p', 'class="say"', esc('The Gatewarden is quiet and the stair is open. Above you: the Gloaming, a floor half-lost to the dark, and somewhere on it, whoever has been snuffing the lanterns.')) +
    h('p', 'class="note"', esc('That is the end of the floor 1 beta. Thank you for playing. You can keep hunting and training on floor 1; floor 2 opens in a later build.')) +
    btn('Keep playing', 'close', 'go') });

PANELS.fresh = () => ({ title: 'A fresh start',
  body: h('p', 'class="say"', esc('This build rebuilds floor 1 without classes, so older saves can\'t carry over. Your old save has been cleared, and you start again on the shore.')) +
    btn('Begin', 'freshgo', 'go') });
ACTIONS.freshgo = () => { closePanel(); if (!S.look.chosen) { S.look.chosen = true; openPanel('look'); } };
