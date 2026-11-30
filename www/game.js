'use strict';
// =====================================================================
//  Lanterns of Vael — floor 1 build
//  core: constants, helpers, palette, pixel sprites, bitmap font
// =====================================================================
window.addEventListener('error', e => { const d = document.getElementById('err'); if (d) { d.style.display = 'block'; d.textContent = 'Error: ' + e.message + ' (line ' + e.lineno + ')'; } });

let VW = 432; const VH = 243;          // internal pixel-art units; VW follows the screen's shape
const STEP = 1 / 120;
const SPEED = 85, JUMPV = 405, GRAV = 1700, FALLX = 1.35, MAXFALL = 520, CLIMB = 55;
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
  '..khhssssssk....', '..khsssskssk....', '..khssssssssk...', '...ksssSSssk....',
  '....ksssssk.....', '.....kkkkk......',
  '....kbbbbbk.....', '...kbbbbbbbk....', '...kbbwbbbsk....', '...kbbbbbbsk....',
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
function personRows(look, legKey) {
  let head = HEAD.slice();
  if (look.helmet) head = head.map((r, i) => i === 5 ? '..khsssskssk....'.replace(/h/g, 'a') : r);
  if (look.hat) head = ['......kk........', '.....kmmk.......', '....kmmmmk......', '..kkmmmmmmkk....'].concat(head.slice(3));
  if (look.mask) head = head.map((r, i) => (i === 7 || i === 8) ? r.replace(/[sS]/g, 'h') : r);
  if (look.beard) head = head.map((r, i) => (i >= 6 && i <= 9) ? r.replace(/[sS]/g, 'w').replace('k', 'k') : r);
  const legs = (look.robe ? ROBE : LEGS)[legKey];
  return head.concat(legs);
}
function makePerson(look) {
  const p = pal(look.pal), out = {};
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
function makeMonster(key, base, palOver) {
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

// ---------------------------------------------------------------- item icons (10x10)
const ICON_CACHE = {};
function itemIcon(item) {
  const key = item.icon + '|' + (item.col || '');
  if (ICON_CACHE[key]) return ICON_CACHE[key];
  const c = mkCanvas(10, 10), x = c.getContext('2d');
  const col = item.col || '#a0a7b8', dk = shade(col, 0.6), lt = mix(col, '#ffffff', 0.45);
  const r = (a, b, w, h, cc) => { x.fillStyle = cc; x.fillRect(a, b, w, h); };
  const K = '#1a1c2c';
  switch (item.icon) {
    case 'sword': for (let i = 0; i < 7; i++) { r(2 + i, 7 - i, 2, 2, K); } for (let i = 0; i < 6; i++) r(3 + i, 7 - i, 1, 1, lt); r(1, 7, 3, 1, '#c79a4a'); r(2, 6, 1, 3, '#c79a4a'); r(0, 9, 2, 1, '#5d3a26'); break;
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
  scroll_steady: { name: 'Steady Inscription', type: 'use', icon: 'scroll', col: '#38b764', scroll: { chance: 1, bonus: 1 }, price: 150, desc: 'Always works: +1 to a weapon\'s attack or armour\'s defence. Uses one upgrade slot.' },
  scroll_bold: { name: 'Bold Inscription', type: 'use', icon: 'scroll', col: '#41a6f6', scroll: { chance: 0.6, bonus: 2, extra: 1 }, price: 500, desc: '60% chance: +2, and +1 to the main stat. Uses one upgrade slot either way.' },
  scroll_reckless: { name: 'Reckless Inscription', type: 'use', icon: 'scroll', col: '#e43b44', scroll: { chance: 0.1, bonus: 5, extra: 3 }, price: 1500, desc: '10% chance: +5, and +3 to the main stat. Uses one upgrade slot either way. Never destroys the item.' },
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
  [[10, 30, 400], [15, 40, 1100], [20, 52, 2600], [20, 58, 0]].forEach(([lvl, att, price], i) => {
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
const SLOT_ORDER = ['weapon', 'hat', 'top', 'bottom', 'shoes', 'gloves'];
const SLOT_NAMES = { weapon: 'Weapon', hat: 'Hat', top: 'Top', bottom: 'Bottom', shoes: 'Shoes', gloves: 'Gloves' };
const idef = id => ITEMS[id] || EQUIP[id];

// ---------------------------------------------------------------- monsters
// hp and damage come from level, so every area keeps the same feel: about three basic hits to kill
const weaponAtLevel = L => L < 5 ? 15 : L < 10 ? 24 : L < 15 ? 30 : L < 20 ? 40 : 52;
function basicHitAt(L) { const main = 12 + 4 * (L - 1), sec = 5 + (L - 1); return 0.9 * weaponAtLevel(L) * (4 * main + sec) / 100 * 1.2; }
const mobHP = L => Math.round(3 * basicHitAt(L));
const mobDMG = L => Math.round(4 + 1.6 * L);
const mobXP = L => Math.round(3 + 1.6 * Math.pow(L, 1.35));
const MON = {};
function mon(id, o) {
  MON[id] = Object.assign({ id, ai: 'wander', speed: 26, hpMult: 1, dmgMult: 1, xpMult: 1, scale: 1, def: 0, drops: [], family: id, coins: [1, 2] }, o);
  makeMonster(id, o.base, o.pal);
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

// =====================================================================
//  classes and skills
// =====================================================================
const CLASSES = {
  castaway: { name: 'Castaway', main: 'str', sec: 'dex', hp: [10, 13], mp: [3, 5], basic: 'melee', reach: 30, town: null },
  vanguard: { name: 'Vanguard', main: 'str', sec: 'dex', hp: [15, 19], mp: [3, 5], basic: 'melee', reach: 32, town: 'c1', blurb: 'Sword and shield. Close range, high health, knocks enemies back.' },
  arcanist: { name: 'Arcanist', main: 'int', sec: 'luk', hp: [7, 10], mp: [11, 15], basic: 'bolt', reach: 110, town: 'l1', blurb: 'Lantern-light magic. Medium range, homing bolts, blinks short distances.' },
  ranger: { name: 'Ranger', main: 'dex', sec: 'str', hp: [11, 14], mp: [5, 8], basic: 'arrow', reach: 210, town: 'h1', blurb: 'Bow and arrow. Longest range, leaps away from danger.' },
  shade: { name: 'Shade', main: 'luk', sec: 'dex', hp: [11, 14], mp: [5, 8], basic: 'knife', reach: 160, town: 's1', blurb: 'Thrown knives. Fast, critical hits, double jump.' }
};
const STAT_NAMES = { str: 'Strength', dex: 'Dexterity', int: 'Intelligence', luk: 'Luck' };

// lv is the skill's level (1..max). Numbers are written to be readable on a tooltip.
const SKILLS = {
  power_swing: { cls: 'castaway', name: 'Power Swing', kind: 'attack', max: 1, unlock: 3, free: true, mp: () => 6, cd: 0.55,
    mult: () => 2.6, targets: () => 4, reach: 46, desc: lv => 'A wide swing that hits up to 4 enemies for 260% damage.' },
  // Vanguard
  cleave: { cls: 'vanguard', name: 'Cleave', kind: 'attack', max: 10, unlock: 10, mp: lv => 4 + Math.floor(lv / 3), cd: 0.1,
    mult: lv => 1.4 + 0.1 * lv, targets: () => 3, reach: 42, desc: lv => `Hit up to 3 enemies in front for ${pc(1.4 + 0.1 * lv)} damage.` },
  charge: { cls: 'vanguard', name: 'Bulwark Charge', kind: 'move', max: 10, unlock: 10, mp: () => 8, cd: lv => 3 - lv * 0.1,
    mult: lv => 1.2 + 0.08 * lv, targets: () => 4, dist: lv => 60 + lv * 3, desc: lv => `Dash ${60 + lv * 3}px forward, hitting up to 4 enemies for ${pc(1.2 + 0.08 * lv)} and knocking them back.` },
  iron_skin: { cls: 'vanguard', name: 'Iron Skin', kind: 'buff', max: 10, unlock: 10, mp: () => 10, cd: 1,
    dur: lv => 60 + 6 * lv, desc: lv => `Defence +${5 + 2 * lv} for ${60 + 6 * lv} seconds.` },
  toughness: { cls: 'vanguard', name: 'Toughness', kind: 'passive', max: 10, unlock: 10, desc: lv => `Maximum HP +${4 * lv}%.` },
  ground_slam: { cls: 'vanguard', name: 'Ground Slam', kind: 'attack', max: 10, unlock: 20, mp: lv => 14 + lv, cd: 1.8,
    mult: lv => 1.8 + 0.15 * lv, targets: () => 6, reach: 64, around: true, desc: lv => `Slam the ground, hitting up to 6 enemies on both sides for ${pc(1.8 + 0.15 * lv)}.` },
  // Arcanist
  ember_bolt: { cls: 'arcanist', name: 'Ember Bolt', kind: 'attack', max: 10, unlock: 10, mp: lv => 5 + Math.floor(lv / 3), cd: 0.1,
    mult: lv => 1.6 + 0.15 * lv, desc: lv => `A homing bolt of lantern fire for ${pc(1.6 + 0.15 * lv)} damage.` },
  blink: { cls: 'arcanist', name: 'Blink', kind: 'move', max: 10, unlock: 10, mp: lv => 8 - Math.floor(lv / 3), cd: lv => 1.2 - lv * 0.05,
    dist: lv => 60 + 4 * lv, desc: lv => `Teleport ${60 + 4 * lv}px in the direction you face. Works in the air.` },
  mana_ward: { cls: 'arcanist', name: 'Mana Ward', kind: 'buff', max: 10, unlock: 10, mp: () => 12, cd: 1,
    dur: lv => 120, desc: lv => `For 120 seconds, ${30 + 3 * lv}% of damage taken comes off MP instead of HP.` },
  deep_well: { cls: 'arcanist', name: 'Deep Well', kind: 'passive', max: 10, unlock: 10, desc: lv => `Maximum MP +${3 * lv}%, MP recovery +${10 * lv}%.` },
  chain_spark: { cls: 'arcanist', name: 'Chain Spark', kind: 'attack', max: 10, unlock: 20, mp: lv => 12 + lv, cd: 0.6,
    mult: lv => 1.3 + 0.12 * lv, targets: lv => 3 + Math.floor(lv / 4), desc: lv => `A spark that jumps between up to ${3 + Math.floor(lv / 4)} enemies for ${pc(1.3 + 0.12 * lv)} each.` },
  // Ranger
  twin_shot: { cls: 'ranger', name: 'Twin Shot', kind: 'attack', max: 10, unlock: 10, mp: lv => 4 + Math.floor(lv / 3), cd: 0.1,
    mult: lv => 1.0 + 0.08 * lv, desc: lv => `Fire two arrows, each for ${pc(1.0 + 0.08 * lv)} damage.` },
  vault: { cls: 'ranger', name: 'Vault', kind: 'move', max: 10, unlock: 10, mp: () => 5, cd: lv => 1.6 - lv * 0.05,
    dist: lv => 55 + 3 * lv, desc: lv => `Backflip ${55 + 3 * lv}px away while still facing forward.` },
  steady_aim: { cls: 'ranger', name: 'Steady Aim', kind: 'buff', max: 10, unlock: 10, mp: () => 10, cd: 1,
    dur: lv => 90, desc: lv => `Critical chance +${10 + 2 * lv}% for 90 seconds.` },
  bow_mastery: { cls: 'ranger', name: 'Bow Mastery', kind: 'passive', max: 10, unlock: 10, desc: lv => `Damage +${3 * lv}%, and fewer misses against stronger monsters.` },
  arrow_rain: { cls: 'ranger', name: 'Arrow Rain', kind: 'attack', max: 10, unlock: 20, mp: lv => 14 + lv, cd: 1.8,
    mult: lv => 1.5 + 0.12 * lv, targets: () => 6, reach: 90, desc: lv => `Arrows fall on a patch in front of you, hitting up to 6 enemies for ${pc(1.5 + 0.12 * lv)}.` },
  // Shade
  fan_of_knives: { cls: 'shade', name: 'Fan of Knives', kind: 'attack', max: 10, unlock: 10, mp: lv => 5 + Math.floor(lv / 3), cd: 0.1,
    mult: lv => 0.9 + 0.07 * lv, desc: lv => `Throw three knives in a spread, each for ${pc(0.9 + 0.07 * lv)}.` },
  shadow_hop: { cls: 'shade', name: 'Shadow Hop', kind: 'passive', max: 10, unlock: 10, desc: lv => `Press jump in mid-air to jump again, carrying you ${30 + 4 * lv}px further.` },
  smoke_step: { cls: 'shade', name: 'Smoke Step', kind: 'buff', max: 10, unlock: 10, mp: () => 10, cd: 1,
    dur: lv => 90, desc: lv => `${10 + 2 * lv}% chance to dodge attacks for 90 seconds.` },
  keen_edge: { cls: 'shade', name: 'Keen Edge', kind: 'passive', max: 10, unlock: 10, desc: lv => `Critical chance +${lv}%, critical damage +${10 * lv}%.` },
  mark: { cls: 'shade', name: 'Mark for Death', kind: 'attack', max: 10, unlock: 20, mp: () => 8, cd: 2,
    mult: lv => 1.0, desc: lv => `Mark the nearest enemy: it takes ${20 + 3 * lv}% more damage for 20 seconds.` }
};
function pc(x) { return Math.round(x * 100) + '%'; }
const skillsOf = cls => ['power_swing'].concat(cls === 'castaway' ? [] : Object.keys(SKILLS).filter(k => SKILLS[k].cls === cls));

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
  h5: { name: 'Old Oak Crown', area: 'Hollowbough', theme: 'forest', w: 900, h: 1000, tiers: 9, mobs: [['elder_sprout', 6], ['cap', 4]], town: 'h1', rare: 'kingcap' },
  hg: { name: 'Hidden Grove', area: 'Hollowbough', theme: 'forest', w: 800, h: 480, tiers: 1, mobs: [], town: 'h1', hidden: true, chest: 520, npcs: [['grove_spirit', 300]] },
  c1: { name: 'Cindercrag', area: 'Cindercrag', theme: 'cliffs', w: 1000, h: 520, kind: 'town', tiers: 1, npcs: [['ysolde', 300], ['brakka', 520], ['crag_shop', 720]], travel: 420, town: 'c1' },
  c2: { name: 'Beetle Scree', area: 'Cindercrag', theme: 'cliffs', w: 1400, h: 560, tiers: 2, mobs: [['beetle', 9]], town: 'c1' },
  c3: { name: 'Quarry Steps', area: 'Cindercrag', theme: 'cliffs', w: 1300, h: 720, tiers: 4, mobs: [['beetle', 5], ['golem', 3]], town: 'c1' },
  c4: { name: 'Golem Shelf', area: 'Cindercrag', theme: 'cliffs', w: 1500, h: 560, tiers: 2, mobs: [['golem', 8]], town: 'c1' },
  c5: { name: 'Ember Ledge', area: 'Cindercrag', theme: 'cliffs', w: 1000, h: 1000, tiers: 9, mobs: [['ember_beetle', 8]], town: 'c1', rare: 'ironshell' },
  l1: { name: 'Lumen Spire', area: 'Lumen Spire', theme: 'lake', w: 1000, h: 520, kind: 'town', tiers: 1, npcs: [['sorrel', 300], ['quill', 520], ['spire_shop', 720]], travel: 420, town: 'l1' },
  l2: { name: 'Lakeshore Lights', area: 'Lumen Spire', theme: 'lake', w: 1400, h: 560, tiers: 2, mobs: [['wisp', 9]], town: 'l1' },
  l3: { name: 'Floating Shelves', area: 'Lumen Spire', theme: 'lake', w: 1000, h: 1000, tiers: 9, wood: true, mobs: [['wisp', 4], ['page', 4]], town: 'l1' },
  l4: { name: 'Drowned Stacks', area: 'Lumen Spire', theme: 'lake', w: 1500, h: 640, tiers: 3, mobs: [['page', 7]], town: 'l1' },
  l5: { name: 'Moonmere', area: 'Lumen Spire', theme: 'lake', w: 1500, h: 560, tiers: 2, mobs: [['moonmoth', 8]], town: 'l1', rare: 'inkwell' },
  s1: { name: 'Saltmarrow', area: 'Saltmarrow', theme: 'harbour', w: 1000, h: 520, kind: 'town', tiers: 1, npcs: [['nell', 300], ['bry', 520], ['salt_shop', 720]], travel: 420, town: 's1' },
  s2: { name: 'The Docks', area: 'Saltmarrow', theme: 'harbour', w: 1400, h: 560, tiers: 2, wood: true, mobs: [['rat', 9]], town: 's1' },
  s3: { name: 'Under-Pier', area: 'Saltmarrow', theme: 'harbour', w: 1400, h: 640, tiers: 3, wood: true, mobs: [['rat', 4], ['bilgecrab', 5]], town: 's1' },
  s4: { name: 'Sewer Run', area: 'Saltmarrow', theme: 'harbour', w: 1600, h: 560, tiers: 2, mobs: [['brinerat', 8]], town: 's1' },
  s5: { name: 'Wreck Reef', area: 'Saltmarrow', theme: 'harbour', w: 1500, h: 640, tiers: 3, wood: true, mobs: [['brute', 6], ['brinerat', 2]], town: 's1', rare: 'whiskers' },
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
  r5: { name: 'Deep Roots', area: 'Labyrinth of Roots', theme: 'roots', w: 1100, h: 1000, tiers: 9, mobs: [['hushwisp', 5], ['rootknight', 3]], town: 'k1' },
  r6: { name: 'Warden\'s Antechamber', area: 'Labyrinth of Roots', theme: 'roots', w: 800, h: 480, kind: 'town', tiers: 1, npcs: [['root_keeper', 300]], travel: 520, town: 'r6' },
  r7: { name: 'The Gatewarden\'s Hall', area: 'Labyrinth of Roots', theme: 'roots', w: 1000, h: 480, kind: 'boss', boss: 'gatewarden', fixed: 'arena', town: 'r6' },
  stair: { name: 'The Stair', area: 'The Tower', theme: 'meadow', w: 800, h: 480, kind: 'town', tiers: 1, npcs: [['stair_odile', 360]], town: 'stair', ending: true }
};
// [mapA, sideA, mapB, sideB, label for doors]. Sides: l, r (map edges), tl/tr (ends of the top platform), d@x (a door at x on the floor)
const LINKS = [
  ['d1', 'r', 'd2', 'l'], ['d2', 'r', 'd3', 'l'], ['d3', 'r', 'd4', 'l'], ['d4', 'r', 'd5', 'l'], ['d5', 'r', 'd6', 'l'], ['d6', 'r', 'd7', 'l'],
  ['d7', 'r', 'k1', 'l'],
  ['k1', 'd@200', 'h1', 'd@120', 'Hollowbough Road'], ['k1', 'd@450', 'c1', 'd@120', 'Cindercrag Road'], ['k1', 'd@860', 'l1', 'd@120', 'Lumen Road'], ['k1', 'd@1060', 's1', 'd@120', 'Salt Road'],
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
  if (M.fixed === 'bluff') return layoutBluff(M);
  if (M.fixed === 'arena') {
    const y1 = floorY - 96;
    segs.push({ x1: 120, x2: 300, y: y1 }, { x1: M.w - 300, x2: M.w - 120, y: y1 });
    ropes.push({ x: 210, top: y1, bottom: floorY }, { x: M.w - 210, top: y1, bottom: floorY });
  } else if (M.bridge) {
    segs[0].bridge = true;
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
    // ropes: every raised platform gets one or two ropes down to whatever is beneath it
    for (const s of segs) {
      if (s.floor) continue;
      const n = (s.x2 - s.x1) > 300 ? 2 : 1;
      let made = 0;
      for (let tries = 0; tries < 12 && made < n; tries++) {
        const x = Math.round(s.x1 + 18 + srand() * (s.x2 - s.x1 - 36));
        if (ropes.some(r => Math.abs(r.x - x) < 40 && r.top === s.y)) continue;
        let below = null;
        for (const o of segs) if (o.y > s.y && x >= o.x1 + 6 && x <= o.x2 - 6 && (!below || o.y < below.y)) below = o;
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
  M.ropes = [[300, 584, 672], [800, 584, 672], [1300, 584, 672], [400, 496, 584], [940, 496, 584], [1200, 496, 584], [340, 408, 496], [640, 408, 496], [1150, 408, 496], [760, 320, 408]]
    .map(([x, top, bottom]) => ({ x, top, bottom }));
  M.mobs = [['slime', 8], ['sprout', 6], ['crab', 7]];
  M.bluffLantern = { x: 880, y: 320 };
  M.chestAt = { x: 1500, y: 320 };
  M.hushTop = 404;
  placeExtras(M);
  M.built = true;
  return M;
}
function topSeg(M) { let t = null; for (const s of M.segs) if (!s.floor && (!t || s.y < t.y || (s.y === t.y && s.x2 > t.x2))) t = s; return t || M.segs[0]; }
function placeExtras(M) {
  // lamps: one every so often on the floor and on a few platforms
  const lamps = [];
  const F = M.segs[0];
  const step = M.kind === 'town' ? 170 : 300;
  for (let x = 90 + srand() * 80; x < M.w - 60; x += step + srand() * 120) lamps.push({ x: Math.round(x), y: F.y, ph: srand() * 6 });
  for (const s of M.segs) if (!s.floor && srand() < (THEMES[M.theme].cave ? 0.5 : 0.3)) lamps.push({ x: Math.round(s.x1 + 14 + srand() * (s.x2 - s.x1 - 28)), y: s.y, ph: srand() * 6 });
  M.lamps = lamps;
  const shrooms = [];
  const dens = M.theme === 'pond' ? 1.6 : M.theme === 'forest' || M.theme === 'roots' ? 0.8 : M.theme === 'beach' ? 0.6 : 0.25;
  for (const s of M.segs) {
    if (s.wood || s.bridge) continue;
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
  if (side === 'l') return { x: 16, y: F.y };
  if (side === 'r') return { x: M.w - 16, y: F.y };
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
  rue: { name: 'Rue', look: 'tracker', role: 'Ranger master', master: 'ranger', lines: ['Patience, a steady hand, and a long way between you and the thing that wants to eat you.'] },
  fennick: { name: 'Old Fennick', look: 'hermit', role: 'Seed-keeper', lines: ['The elder sproutlings carry the old oak\'s seeds. The oak is dying.'] },
  hollow_shop: { name: 'Bramble', look: 'farmer', role: 'Hollowbough supplies', shop: ['red_potion', 'orange_potion', 'blue_potion', 'return_wick', 'ranger_w0', 'ranger_w1', 'hat_2', 'top_2', 'bottom_2', 'shoes_2', 'gloves_2'], lines: ['Arrows are free, love. It\'s the bows that cost.'] },
  ysolde: { name: 'Commander Ysolde', look: 'guard', role: 'Vanguard master', master: 'vanguard', lines: ['A Vanguard stands where others fall back. Shield up, chin down.'] },
  brakka: { name: 'Foreman Brakka', look: 'smith', role: 'Quarry foreman', lines: ['The beetles chew the cliff, the golems wander off with the rubble. Never a dull day.'] },
  crag_shop: { name: 'Kettle-Iron Shop', look: 'merchant', role: 'Cindercrag supplies', shop: ['red_potion', 'orange_potion', 'blue_potion', 'return_wick', 'vanguard_w0', 'vanguard_w1', 'hat_2', 'top_2', 'bottom_2', 'shoes_2', 'gloves_2'], lines: ['Swords, shields, and something for the burns.'] },
  sorrel: { name: 'Archmage Sorrel', look: 'sage', role: 'Arcanist master', master: 'arcanist', lines: ['Magic is only light, remembered. The Hush is forgetting. You see why we are worried.'] },
  quill: { name: 'Archivist Quill', look: 'scholar', role: 'Archivist', lines: ['The lower stacks flooded. The pages swim away. They have opinions now.'] },
  spire_shop: { name: 'Spire Stores', look: 'scholar', role: 'Lumen Spire supplies', shop: ['red_potion', 'orange_potion', 'blue_potion', 'mana_draught', 'return_wick', 'arcanist_w0', 'arcanist_w1', 'hat_2', 'top_2', 'bottom_2', 'shoes_2', 'gloves_2'], lines: ['Staves, robes, and blue potions by the crate.'] },
  nell: { name: 'Nell', look: 'rogue', role: 'Shade master', master: 'shade', lines: ['Quick hands, quiet feet. And always know where the exits are.'] },
  bry: { name: 'Quartermaster Bry', look: 'sailor', role: 'Harbour quartermaster', lines: ['Half my stores are chewed and the other half are crawling.'] },
  salt_shop: { name: 'The Salt Stall', look: 'merchant', role: 'Saltmarrow supplies', shop: ['red_potion', 'orange_potion', 'blue_potion', 'return_wick', 'shade_w0', 'shade_w1', 'hat_2', 'top_2', 'bottom_2', 'shoes_2', 'gloves_2'], lines: ['Knives by the dozen. Don\'t ask where from.'] },
  fen: { name: 'Fen', look: 'hermit', role: 'Pond hermit', lines: ['The pond used to glow green. Now it glows sick.'] },
  grove_spirit: { name: 'The Grove', look: 'hermit', role: 'Something old', lines: ['You found us. Few do.'] },
  root_keeper: { name: 'Ashwin', look: 'sage', role: 'Last lamplighter of the roots', shop: ['orange_potion', 'white_potion', 'mana_draught', 'return_wick'], lines: ['I tend the root lanterns. Alone, these days.'] },
  stair_odile: { name: 'Guildmistress Odile', look: 'odile', role: 'At the foot of the stair', lines: ['You did it. Look up.'] }
};
MAPS.p1.npcs = [['fen', 160]];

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
  text: 'The Guild should know what your spark means. We don\'t. Each of the four class masters remembers a piece of the old story: Ysolde in Cindercrag, Sorrel in Lumen Spire, Rue in Hollowbough, Nell in Saltmarrow. The roads leave from this square. Visit them all, and when you reach level 10, train with one of them.',
  done: 'Four pieces. "The lanterns were lit by the first climbers." "Every floor has a warden." "The Hush is not weather." "Something below is listening." And now you wear a master\'s colours. Good.',
  goal: [{ talk: 'ysolde' }, { talk: 'sorrel' }, { talk: 'rue' }, { talk: 'nell' }, { cls: true, label: 'Choose a class at level 10' }], reward: { xpf: 0.5, glim: 300, items: [['scroll_steady', 2]] } });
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
  vanguard: { master: 'ysolde', q: [['Stand Your Ground', 10, 'kill', 'beetle', 15], ['Cliffsteel', 13, 'item', 'beetle_shell', 10, 'vanguard_w1'], ['Hold the Shelf', 17, 'kill', 'golem', 12]] },
  arcanist: { master: 'sorrel', q: [['Lights on the Lake', 10, 'kill', 'wisp', 15], ['Lakeglass', 13, 'item', 'wisp_essence', 10, 'arcanist_w1'], ['Moon over the Mere', 17, 'kill', 'moonmoth', 12]] },
  ranger: { master: 'rue', q: [['Caps and Hops', 10, 'kill', 'cap', 15], ['A Better Bow', 13, 'item', 'boar_tusk', 8, 'ranger_w1'], ['The Mossback Boars', 16, 'kill', 'mossboar', 12]] },
  shade: { master: 'nell', q: [['Rats in the Ropes', 10, 'kill', 'rat', 15], ['Saltsteel', 13, 'item', 'bilge_claw', 10, 'shade_w1'], ['Break the Brutes', 17, 'kill', 'brute', 10]] }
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
//  persistent state: character, stats, inventory, quests, saving
// =====================================================================
const need = L => Math.round(16 * Math.pow(L, 2.37));
const QUEST_XP = 0.5;      // quests supply about 40% of the floor's XP; hunting the rest
const SAVE_KEY = 'vael-floor1-v1';
let S = null;          // the saved game
let uidN = 1;
function newGame() {
  S = {
    v: 1, cls: 'castaway', lvl: 1, xp: 0,
    ap: { str: 12, dex: 5, int: 4, luk: 4 }, apFree: 0, autoAP: true,
    sp: {}, spFree: 0,
    hp: 50, mp: 20, glim: 0,
    inv: { equip: [], use: { red_potion: 3 }, etc: {} },
    worn: { weapon: mkEquip('driftwood_stick') },
    slotsSkill: [null, null, null], slotsItem: ['red_potion', 'blue_potion', null],
    quests: {}, flags: {}, kills: {}, travel: {},
    map: 'd1', town: 'd3', playTime: 0, bazaar: null, deaths: 0
  };
}
function mkEquip(id, grade) {
  const d = EQUIP[id];
  const it = { uid: Date.now().toString(36) + (uidN++), id, att: d.att || 0, def: d.def || 0, slots: d.slots, used: 0, extra: 0, grade: grade || (d.rare ? 'rare' : 'plain') };
  if (grade === 'fine') { it.att = d.att ? Math.max(1, d.att + irnd(-2, 3)) : 0; it.def = d.def ? Math.max(0, d.def + irnd(-1, 2)) : 0; }
  if (grade === 'rare' && !d.rare) { it.att += d.att ? 3 : 0; it.def += d.def ? 2 : 0; it.bonus = pick([{ crit: 3 }, { hp: 40 }, { mp: 30 }, { speed: 4 }, { att: 3 }]); }
  return it;
}
const cls = () => CLASSES[S.cls];
const mainStat = () => S.ap[cls().main], secStat = () => S.ap[cls().sec];
const skLv = id => S.sp[id] || 0;
function autoStats(c, L) { const C = CLASSES[c]; const a = { str: 4, dex: 4, int: 4, luk: 4 }; a[C.main] = 12 + 4 * (L - 1); a[C.sec] = 5 + (L - 1); return a; }
function baseHP(L, c) { const C = CLASSES[c]; const pre = Math.min(L, 10) - 1, post = Math.max(0, L - 10); return 50 + 11 * pre + Math.round(post * (C.hp[0] + C.hp[1]) / 2); }
function baseMP(L, c) { const C = CLASSES[c]; const pre = Math.min(L, 10) - 1, post = Math.max(0, L - 10); return 20 + 4 * pre + Math.round(post * (C.mp[0] + C.mp[1]) / 2); }

// everything that depends on gear, skills and buffs, worked out in one place
function stats() {
  const st = { att: 0, def: 0, hp: 0, mp: 0, speed: 0, jump: 0, crit: 5, critDmg: 1.5, dodge: 0, dmgPct: 0, acc: 0, hpPct: 0, mpPct: 0, mpRegen: 1, ward: 0, mainBonus: 0 };
  for (const slot in S.worn) {
    const it = S.worn[slot]; if (!it) continue; const d = EQUIP[it.id];
    st.att += it.att; st.def += it.def; st.hp += d.hp || 0; st.mp += d.mp || 0; st.speed += d.speed || 0; st.jump += d.jump || 0; st.crit += d.crit || 0; st.mainBonus += it.extra || 0;
    if (it.bonus) for (const k in it.bonus) st[k] = (st[k] || 0) + it.bonus[k];
  }
  const lv = skLv;
  st.hpPct += 4 * lv('toughness');
  st.mpPct += 3 * lv('deep_well'); st.mpRegen += 0.1 * lv('deep_well');
  st.dmgPct += 3 * lv('bow_mastery'); st.acc += 2 * lv('bow_mastery');
  st.crit += lv('keen_edge'); st.critDmg += 0.1 * lv('keen_edge');
  if (P && P.buffs) {
    if (P.buffs.iron_skin) st.def += 5 + 2 * P.buffs.iron_skin.lv;
    if (P.buffs.steady_aim) st.crit += 10 + 2 * P.buffs.steady_aim.lv;
    if (P.buffs.smoke_step) st.dodge += 10 + 2 * P.buffs.smoke_step.lv;
    if (P.buffs.mana_ward) st.ward = 0.3 + 0.03 * P.buffs.mana_ward.lv;
  }
  st.mhp = Math.round((baseHP(S.lvl, S.cls) + st.hp) * (1 + st.hpPct / 100));
  st.mmp = Math.round((baseMP(S.lvl, S.cls) + st.mp) * (1 + st.mpPct / 100));
  st.main = mainStat() + st.mainBonus; st.sec = secStat();
  st.maxHit = Math.max(1, st.att * (4 * st.main + st.sec) / 100 * 1.2 * (1 + st.dmgPct / 100));
  return st;
}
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
function canWear(it) { const d = EQUIP[it.id]; return S.lvl >= d.lvl && (!d.cls || d.cls === S.cls); }
function wear(uid) {
  const k = S.inv.equip.findIndex(e => e.uid === uid); if (k < 0) return;
  const it = S.inv.equip[k], d = EQUIP[it.id];
  if (!canWear(it)) { toast(S.lvl < d.lvl ? 'NEEDS LEVEL ' + d.lvl : 'WRONG CLASS', '#ff77a8'); return; }
  S.inv.equip.splice(k, 1);
  if (S.worn[d.slot]) S.inv.equip.push(S.worn[d.slot]);
  S.worn[d.slot] = it; sfx.equip(); recalc(); save();
}
function unwear(slot) { if (!S.worn[slot] || slot === 'weapon' && !S.worn.weapon) return; S.inv.equip.push(S.worn[slot]); S.worn[slot] = null; recalc(); save(); }
function useItem(id) {
  const d = ITEMS[id]; if (!d || !countItem(id)) return false;
  if (d.scroll || d.slate) { openPanel('inventory', { scroll: id }); return false; }
  if (P.potCd > 0) return false;
  if (d.recall) { removeItem(id); loadMap(S.town, 'town'); return true; }
  const st = ST; let used = false;
  if (d.heal && S.hp < st.mhp) { S.hp = Math.min(st.mhp, S.hp + d.heal); num(P.x, P.y - 30, '+' + d.heal, 'heal'); used = true; }
  if (d.mp && S.mp < st.mmp) { S.mp = Math.min(st.mmp, S.mp + d.mp); num(P.x + 8, P.y - 22, '+' + d.mp, 'mana'); used = true; }
  if (d.healPct) { S.hp = Math.min(st.mhp, S.hp + st.mhp * d.healPct); S.mp = Math.min(st.mmp, S.mp + st.mmp * d.mpPct); used = true; }
  if (used) { removeItem(id); P.potCd = 0.4; sfx.pot(); }
  return used;
}
function applyScroll(scrollId, uid) {
  const d = ITEMS[scrollId];
  const it = S.inv.equip.find(e => e.uid === uid) || Object.values(S.worn).find(e => e && e.uid === uid);
  if (!it || !countItem(scrollId)) return;
  removeItem(scrollId);
  if (d.slate) { if (it.used > 0) { it.used--; it.slots++; toast('SLOT RESTORED', '#a7f070'); sfx.level(); } return; }
  if (it.slots <= 0) { toast('NO UPGRADE SLOTS LEFT', '#ff77a8'); addItem(scrollId, 1, true); return; }
  it.slots--; it.used++;
  if (Math.random() < d.scroll.chance) {
    const isW = EQUIP[it.id].slot === 'weapon' || EQUIP[it.id].slot === 'gloves';
    if (isW) it.att += d.scroll.bonus; else it.def += d.scroll.bonus;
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
  if (!mark && n.master && S.cls === 'castaway' && S.lvl >= 10) mark = '!';
  return mark;
}

// ---------------------------------------------------------------- levels
function gainXP(n) {
  if (!n) return;
  S.xp += n;
  while (S.xp >= need(S.lvl)) {
    S.xp -= need(S.lvl); S.lvl++;
    if (S.autoAP) { const a = autoStats(S.cls, S.lvl); S.ap = a; } else S.apFree += 5;
    if (S.cls !== 'castaway') S.spFree += 3;
    recalc(); S.hp = ST.mhp; S.mp = ST.mmp;
    sfx.level();
    toast('LEVEL UP!', '#ffcd75', 'LEVEL ' + S.lvl + (S.cls !== 'castaway' ? '  -  +3 SKILL POINTS' : ''));
    levelBurst();
    if (S.lvl === 3 && !S.sp.power_swing) { S.sp.power_swing = 1; if (!S.slotsSkill.includes('power_swing')) S.slotsSkill[0] = 'power_swing'; setTimeout(() => toast('NEW SKILL: POWER SWING', '#73eff7', isTouch ? 'ON SKILL BUTTON 1' : 'PRESS A'), 1500); }
    if (S.lvl === 10 && S.cls === 'castaway') setTimeout(() => toast('CHOOSE A CLASS', '#73eff7', 'VISIT A CLASS MASTER IN THEIR TOWN'), 1500);
    if (S.lvl === 20 && S.cls !== 'castaway') setTimeout(() => toast('NEW SKILL AVAILABLE', '#73eff7', 'OPEN SKILLS TO LEARN IT'), 1500);
  }
  questDirty = true;
  save();
}
function advanceClass(c) {
  S.cls = c; S.ap = autoStats(c, S.lvl); S.autoAP = true; S.apFree = 0;
  S.sp = { power_swing: S.sp.power_swing || 0 }; S.spFree = 3 + 3 * (S.lvl - 10);
  S.slotsSkill = [null, null, S.sp.power_swing ? 'power_swing' : null];
  addItem(c + '_w0', 1);
  const w = S.inv.equip.find(e => e.id === c + '_w0'); if (w) wear(w.uid);
  recalc(); S.hp = ST.mhp; S.mp = ST.mmp;
  sfx.lantern(); toast('YOU ARE NOW A ' + CLASSES[c].name.toUpperCase(), '#ffcd75', 'OPEN SKILLS TO SPEND ' + S.spFree + ' SKILL POINTS');
  levelBurst(); questDirty = true; save();
}
function resetBuild() {
  S.ap = autoStats(S.cls, S.lvl); S.autoAP = true; S.apFree = 0;
  const ps = S.sp.power_swing; S.sp = ps ? { power_swing: ps } : {};
  S.spFree = S.cls === 'castaway' ? 0 : 3 + 3 * (S.lvl - 10);
  S.slotsSkill = S.slotsSkill.map(k => k === 'power_swing' ? k : null);
  recalc(); save(); toast('STATS AND SKILLS RESET', '#a7f070');
}

// ---------------------------------------------------------------- saving
function save() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {}
}
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (s && s.v === 1) { S = s; return true; }
  } catch (e) {}
  return false;
}
function exportSave() { try { return btoa(unescape(encodeURIComponent(JSON.stringify(S)))); } catch (e) { return ''; } }
function importSave(code) {
  try { const s = JSON.parse(decodeURIComponent(escape(atob(code.trim())))); if (s && s.v === 1 && s.lvl) { S = s; save(); return true; } } catch (e) {}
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
  KeyA: 'sk1', KeyS: 'sk2', KeyD: 'sk3', Digit1: 'it1', Digit2: 'it2', Digit3: 'it3',
  KeyI: 'p_inventory', KeyK: 'p_skills', KeyQ: 'p_quests', KeyC: 'p_stats', KeyB: 'p_bestiary', Escape: 'p_menu', KeyM: 'p_menu', KeyH: 'p_help'
};
const kHeld = {}, tHeld = {}, press = {};
const held = k => !!(kHeld[k] || tHeld[k]);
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
  dropSeg: null, dropT: 0, invuln: 0, stun: 0, atkT: 0, atkDur: 0.4, atkKind: 'basic', atkHit: false, potCd: 0,
  anim: 0, climbAnim: 0, sinceHit: 99, ko: 0, cd: {}, buffs: {}, dash: null, vaultT: 0, doubleUsed: false, hint: null
};
function log(msg, col = '#f4f4f4') { logs.push({ msg, col, t: 0 }); if (logs.length > 5) logs.shift(); }
function toast(msg, col = '#ffcd75', sub = '') { toasts.push({ msg, col, sub, t: 0 }); if (toasts.length > 4) toasts.shift(); }
function num(x, y, v, kind) { nums.push({ x, y, v: String(v), kind, t: 0 }); }
function after(t, fn) { later.push({ t, fn }); }
function burst(x, y, n, col, sp = 60, life = 0.5, g = 200) { for (let i = 0; i < n; i++) parts.push({ x, y, vx: rnd(-sp, sp), vy: rnd(-sp * 1.3, sp * 0.2), t: 0, life: rnd(life * 0.6, life), col, g }); }
function levelBurst() { for (let i = 0; i < 40; i++) parts.push({ x: P.x + rnd(-8, 8), y: P.y - rnd(0, 6), vx: rnd(-10, 10), vy: rnd(-120, -40), t: 0, life: rnd(0.6, 1.2), col: i % 3 ? '#ffcd75' : '#fff6c9', g: -20 }); }

// ---------------------------------------------------------------- geometry on the current map
function segAt(x, y) { for (const s of M.segs) if (Math.abs(s.y - y) < 1.5 && x >= s.x1 - 2 && x <= s.x2 + 2) return s; return null; }
function landCheck(x, py, ny, skip) {
  let best = null;
  for (const s of M.segs) {
    if (s === skip) continue;
    if (x < s.x1 - 2 || x > s.x2 + 2) continue;
    if (py <= s.y + 0.01 && ny >= s.y && (!best || s.y < best.y)) best = s;
  }
  return best;
}
function ropeNear(x, y, mode) {
  for (const r of M.ropes) {
    if (Math.abs(r.x - x) > 6) continue;
    if (mode === 'up' && y > r.top + 2 && y <= r.bottom + 1) return r;
    if (mode === 'down' && Math.abs(y - r.top) < 1.5) return r;
  }
  return null;
}

// ---------------------------------------------------------------- loading a map
function loadMap(id, how) {
  const fromMap = S.map;
  S.map = id; M = layoutMap(id);
  mobs = []; items = []; projs = []; parts = []; nums = []; spawners = []; rareMob = null;
  toasts = toasts.filter(t => /LEVEL|QUEST|SKILL|CLASS|YOU ARE/.test(t.msg));
  rareT = M.rare ? rnd(90, 180) : 0;
  portals = portalsOf(id);
  npcsHere = (M.npcs || []).map(([nid, x]) => ({ id: nid, x, y: M.segs[0].y }));
  // where the player appears
  let px = 80, py = M.segs[0].y;
  if (how && how.side) { const pp = portalPos(M, how.side); px = pp.x + (how.side === 'l' ? 34 : how.side === 'r' ? -34 : 0); py = pp.y; }
  else if (how === 'town') { px = M.travel || M.w / 2; }
  else if (how && how.x !== undefined) { px = how.x; py = how.y; }
  P.x = px; P.y = py; P.vx = P.vy = 0; P.state = 'normal'; P.rope = null; P.dash = null; P.vaultT = 0;
  const s = landCheck(P.x, P.y - 1, P.y + 1, null) || M.segs[0]; P.y = s.y; land(s);
  // spawners
  const ground = M.segs.filter(sg => !sg.bridge && sg.x2 - sg.x1 >= 70);
  const total = ground.reduce((a, sg) => a + sg.x2 - sg.x1, 0);
  for (const [type, count] of (M.mobs || [])) {
    for (let i = 0; i < count; i++) {
      const d = MON[type];
      if (d.ai === 'float') { spawners.push({ type, x: rnd(60, M.w - 60), fy: rnd(60, M.segs[0].y - 30), timer: 0 }); continue; }
      let r = Math.random() * total, sg = ground[0];
      for (const g of ground) { r -= g.x2 - g.x1; if (r <= 0) { sg = g; break; } }
      const x = rnd(sg.x1 + d.w / 2 + 4, sg.x2 - d.w / 2 - 4);
      if (Math.abs(x - P.x) < 60 && sg === s) continue;
      spawners.push({ type, seg: sg, x, timer: 0 });
    }
  }
  for (const sp of spawners) sp.mob = spawnMob(sp.type, sp.seg, sp.x, sp.fy, true);
  if (M.boss && !(M.boss === 'gatewarden' && S.flags.gatewarden && !S.flags.wardenRematch)) spawnBoss(M.boss);
  // set pieces
  M.dyn = {};
  if (M.puzzle) {
    const tops = M.segs.filter(sg => !sg.floor).sort((a, b) => a.y - b.y || a.x1 - b.x1).slice(0, 3);
    M.dyn.puzzle = tops.map(sg => ({ x: Math.round((sg.x1 + sg.x2) / 2), y: sg.y, lit: !!S.flags.lampHeart }));
  }
  if (SNUFF_LANTERNS[id] && questActive('m9') && !S.flags[SNUFF_LANTERNS[id]]) { const t = topSeg(M); M.dyn.snuff = { x: Math.round((t.x1 + t.x2) / 2), y: t.y, flag: SNUFF_LANTERNS[id] }; }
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
  const lv = (m.mobs || []).map(([t]) => MON[t].lvl);
  if (m.boss) return 'BOSS  LV ' + MON[m.boss].lvl;
  if (!lv.length) return '';
  const a = Math.min(...lv), b = Math.max(...lv);
  return 'MONSTERS LV ' + (a === b ? a : a + '-' + b);
}

// ---------------------------------------------------------------- monsters
function spawnMob(type, seg, x, fy, quiet) {
  const d = MON[type];
  const m = {
    type, d, seg, x, y: seg ? seg.y : fy, homeX: x, homeY: fy, dir: Math.random() < 0.5 ? -1 : 1, hp: Math.round(mobHP(d.lvl) * d.hpMult), lvl: d.lvl,
    w: d.w, h: d.h, t: rnd(0, 2), moving: false, state: 'wander', flash: 0, aggro: 0, kb: 0, kbv: 0, cool: rnd(0, 2), anim: Math.random() * 3,
    dead: 0, appear: quiet ? 0 : 0.4, hop: 0, shotT: rnd(0.5, 2), mark: null
  };
  m.mhp = m.hp;
  if (seg) { m.minX = seg.x1 + d.w / 2 + 2; m.maxX = seg.x2 - d.w / 2 - 2; }
  mobs.push(m);
  if (!quiet) burst(x, m.y - 6, 6, '#f4f4f4', 20, 0.5, 0);
  return m;
}
function spawnBoss(type) {
  const d = MON[type], F = M.segs[0];
  const m = spawnMob(type, F, M.w * 0.65, 0, true);
  m.boss = d.boss; m.phase = 1; m.bt = 2; m.atk = null; m.immune = false;
  m.minX = 60 + d.w / 2; m.maxX = M.w - 60 - d.w / 2;
  if (type === 'gatewarden') {
    m.pillars = [{ x: 70, y: F.y }, { x: M.w - 70, y: F.y }, { x: 210, y: F.y - 96 }, { x: M.w - 210, y: F.y - 96 }].map(p => Object.assign(p, { lit: true }));
  }
  after(0.6, () => { toast(d.name.toUpperCase(), '#e43b44', 'LEVEL ' + d.lvl); sfx.boss(); });
  return m;
}
function hurtPlayerFrom(m, dmgMult = 1) { hurt(mobDMG(m.lvl) * m.d.dmgMult * dmgMult, m.x); }
function updateMobs(dt) {
  for (const m of mobs) {
    if (m.dead > 0) { m.dead -= dt; if (m.dead <= 0) m.remove = true; continue; }
    m.anim += dt; m.flash -= dt; m.aggro -= dt; m.cool -= dt; m.t -= dt;
    if (m.mark) { m.mark.t -= dt; if (m.mark.t <= 0) m.mark = null; }
    if (m.appear > 0) { m.appear -= dt; continue; }
    if (m.boss) { bossUpdate(m, dt); continue; }
    const d = m.d, alive = P.ko <= 0;
    const sameTier = m.seg && Math.abs(P.y - m.y) < 28 && P.x > m.seg.x1 - 10 && P.x < m.seg.x2 + 10 && alive;
    if (m.kb > 0) { m.kb -= dt; m.x = m.seg ? clamp(m.x + m.kbv * dt, m.minX, m.maxX) : m.x + m.kbv * dt; }
    else if (d.ai === 'float') {
      const dx = P.x - m.x, dy = (P.y - 14) - m.y, dist = Math.hypot(dx, dy);
      if ((m.aggro > 0 || dist < 120) && alive) { m.x += dx / (dist || 1) * d.speed * dt; m.y += dy / (dist || 1) * d.speed * dt; m.dir = dx > 0 ? 1 : -1; }
      else { m.x = m.homeX + Math.sin(T * 0.6 + m.anim) * 40; m.y = m.homeY + Math.sin(T * 1.1 + m.anim * 2) * 12; m.dir = Math.cos(T * 0.6 + m.anim) > 0 ? 1 : -1; }
      m.x = clamp(m.x, 20, M.w - 20); m.y = clamp(m.y, 30, M.segs[0].y - 4);
    } else if (d.ai === 'shoot') {
      m.dir = P.x > m.x ? 1 : -1;
      m.shotT -= dt;
      const inRange = Math.abs(P.x - m.x) < d.shot.range && Math.abs(P.y - m.y) < 70 && alive;
      if (inRange && m.shotT <= 0) { m.shotT = d.shot.every * rnd(0.85, 1.15); mobShoot(m); }
    } else if (d.ai === 'charge' && m.state === 'tell') { if (m.t <= 0) { m.state = 'charge'; m.t = 0.9; } }
    else if (d.ai === 'charge' && m.state === 'charge') {
      m.x += m.dir * d.speed * 3.4 * dt;
      if (m.x <= m.minX || m.x >= m.maxX || m.t <= 0) { m.x = clamp(m.x, m.minX, m.maxX); m.state = 'wander'; m.cool = 2.4; m.t = 1; m.moving = false; }
    } else {
      let spd = d.speed;
      if (d.ai === 'charge' && m.cool <= 0 && Math.abs(P.y - m.y) < 16 && sameTier && Math.abs(P.x - m.x) < 110) { m.state = 'tell'; m.t = 0.55; m.dir = P.x > m.x ? 1 : -1; m.moving = false; }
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
    if (alive && P.invuln <= 0 && !P.dash && Math.abs(P.x - m.x) < (m.w / 2 + 4) && P.y - 20 < bot && P.y > top + 2) hurtPlayerFrom(m);
  }
  const before = mobs.length;
  mobs = mobs.filter(m => !m.remove);
  for (const sp of spawners) {
    if (sp.mob && sp.mob.remove) { sp.mob = null; sp.timer = 8; }
    else if (!sp.mob) { sp.timer -= dt; if (sp.timer <= 0) sp.mob = spawnMob(sp.type, sp.seg, sp.x, sp.fy); }
  }
  if (M.rare) {
    if (rareMob && rareMob.remove) { rareMob = null; rareT = rnd(180, 300); }
    if (!rareMob) { rareT -= dt; if (rareT <= 0) { const g = M.segs[0]; rareMob = spawnMob(M.rare, g, rnd(200, M.w - 200)); sfx.spawn(); log('Something large stirs nearby... ' + MON[M.rare].name + ' appears!', '#ff77a8'); } }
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
function land(s) { P.onGround = true; P.ground = s; P.vy = 0; P.doubleUsed = false; P.vaultT = 0; }
function grab(r) { P.state = 'climb'; P.rope = r; P.x = r.x; P.vx = 0; P.vy = 0; P.onGround = false; P.ground = null; P.atkT = 0; }
function hurt(dmg, fromX) {
  const st = ST;
  if (st.dodge && Math.random() * 100 < st.dodge) { num(P.x, P.y - 30, 'DODGE', 'miss'); P.invuln = 0.6; return; }
  let d = Math.max(1, Math.round(dmg * rnd(0.9, 1.1) - st.def * 0.25));
  if (st.ward && S.mp > 0) { const w = Math.min(S.mp, Math.round(d * st.ward)); S.mp -= w; d -= w; }
  S.hp -= d; num(P.x, P.y - 30, d, 'hurt');
  P.invuln = 1.2; P.stun = 0.18; P.sinceHit = 0;
  P.vx = (P.x < fromX ? -1 : 1) * 65; P.vy = -120; P.dash = null;
  P.onGround = false; P.ground = null; P.state = 'normal'; P.atkT = 0;
  sfx.hurt(); shake = 2;
  if (S.hp <= 0) {
    S.hp = 0; P.ko = 2.2; sfx.ko(); S.deaths++;
    if (S.lvl >= 10) { const loss = Math.min(S.xp, Math.round(need(S.lvl) * 0.03)); S.xp -= loss; log('You were knocked out and lost ' + fmt(loss) + ' EXP.', '#ff77a8'); }
    else log('You were knocked out. No EXP is lost before level 10.', '#ff77a8');
  }
}
function respawn() { recalc(); S.hp = ST.mhp; S.mp = ST.mmp; P.ko = 0; P.invuln = 2; loadMap(S.town, 'town'); }

function startAtk(kind) {
  P.atkKind = kind; P.atkDur = kind === 'basic' ? (cls().basic === 'melee' ? 0.4 : 0.45) : 0.5;
  P.atkT = P.atkDur; P.atkHit = false;
  if (cls().basic === 'melee' || kind === 'power_swing' || kind === 'cleave' || kind === 'ground_slam') sfx.swing();
}
function castSkill(id) {
  if (!id) return;
  const sk = SKILLS[id], lv = skLv(id);
  if (!lv) { toast('LEARN ' + sk.name.toUpperCase() + ' FIRST', '#ff77a8'); return; }
  if (sk.kind === 'passive') { toast(sk.name.toUpperCase() + ' IS ALWAYS ON', '#94b0c2'); return; }
  if ((P.cd[id] || 0) > 0 || P.atkT > 0 || P.stun > 0 || P.state === 'climb') return;
  const mp = sk.mp ? sk.mp(lv) : 0;
  if (S.mp < mp) { if (!P.noMpT || P.noMpT <= 0) { num(P.x, P.y - 34, 'NO MP', 'miss'); P.noMpT = 1; } return; }
  S.mp -= mp;
  const cd = typeof sk.cd === 'function' ? sk.cd(lv) : (sk.cd || 0);
  P.cd[id] = cd;
  if (sk.kind === 'attack') { startAtk(id); return; }
  if (sk.kind === 'buff') { P.buffs[id] = { t: sk.dur(lv), lv }; recalc(); sfx.buff(); burst(P.x, P.y - 12, 18, '#73eff7', 40, 0.8, -30); toast(sk.name.toUpperCase(), '#73eff7'); return; }
  // movement skills
  const dist = sk.dist(lv);
  if (id === 'charge') { P.dash = { t: 0.24, v: P.face * dist / 0.24, hit: new Set(), mult: sk.mult(lv), max: 4 }; P.invuln = Math.max(P.invuln, 0.3); sfx.swing(); }
  if (id === 'blink') { const nx = clamp(P.x + P.face * dist, 8, M.w - 8); burst(P.x, P.y - 12, 14, '#b26ef0', 40, 0.5, 0); P.x = nx; P.invuln = Math.max(P.invuln, 0.25); sfx.blink(); burst(P.x, P.y - 12, 14, '#73eff7', 40, 0.5, 0); if (P.onGround && P.ground && (P.x < P.ground.x1 - 2 || P.x > P.ground.x2 + 2)) { P.onGround = false; P.ground = null; } }
  if (id === 'vault') { P.vx = -P.face * dist / 0.5; P.vy = -320; P.onGround = false; P.ground = null; P.vaultT = 0.5; sfx.jump(); }
}
function nearestMob(x, y, range, exclude) {
  let best = null, bd = range;
  for (const m of mobs) { if (m.dead || m.appear > 0 || (exclude && exclude.has(m))) continue; const d = Math.hypot(m.x - x, (m.d.ai === 'float' ? m.y : m.y - m.h / 2) - y); if (d < bd) { bd = d; best = m; } }
  return best;
}
function shoot(kind, mult, opts = {}) {
  const y = P.y - 13 + (opts.dy || 0);
  const speeds = { arrow: 330, knife: 300, bolt: 220, ember: 200, chain: 260 };
  const ranges = { arrow: 210, knife: 160, bolt: 110, ember: 180, chain: 160 };
  const sp = speeds[kind];
  projs.push({ owner: 'p', kind, x: P.x + P.face * 8, y, vx: P.face * sp, vy: opts.vy || 0, life: ranges[kind] / sp, mult, home: kind === 'bolt' || kind === 'ember' || kind === 'chain', hits: new Set(), chain: opts.chain || 0 });
}
function attackHit() {
  const k = P.atkKind, c = cls();
  if (k === 'basic') {
    if (c.basic === 'melee') meleeHit(c.reach, 1.2, 1);
    else if (c.basic === 'arrow') { shoot('arrow', 1.2); sfx.shoot(); }
    else if (c.basic === 'knife') { shoot('knife', 1.2); sfx.shoot(); }
    else if (c.basic === 'bolt') { shoot('bolt', 1.2); sfx.magic(); }
    return;
  }
  const sk = SKILLS[k], lv = skLv(k);
  if (k === 'power_swing' || k === 'cleave') meleeHit(sk.reach, sk.mult(lv), sk.targets(lv), k === 'power_swing' ? '#73eff7' : '#e43b44');
  else if (k === 'ground_slam') { meleeHit(sk.reach, sk.mult(lv), sk.targets(lv), '#ffcd75', true); shake = 4; sfx.stomp(); burst(P.x, P.y, 26, '#c28569', 120, 0.5, 300); }
  else if (k === 'ember_bolt') { shoot('ember', sk.mult(lv)); sfx.magic(); }
  else if (k === 'chain_spark') { shoot('chain', sk.mult(lv), { chain: sk.targets(lv) - 1 }); sfx.magic(); }
  else if (k === 'twin_shot') { shoot('arrow', sk.mult(lv), { dy: -2 }); after(0.08, () => shoot('arrow', sk.mult(lv), { dy: 2 })); sfx.shoot(); }
  else if (k === 'fan_of_knives') { for (const vy of [-45, 0, 45]) shoot('knife', sk.mult(lv), { vy }); sfx.shoot(); }
  else if (k === 'arrow_rain') {
    const x0 = P.x + P.face * 20, x1 = P.x + P.face * (20 + sk.reach), lo = Math.min(x0, x1), hi = Math.max(x0, x1), py = P.y;
    for (let i = 0; i < 16; i++) parts.push({ x: rnd(lo, hi), y: py - 90 - rnd(0, 40), vx: 0, vy: 380, t: 0, life: 0.3, col: '#c28569', g: 0, streak: true });
    after(0.25, () => { let n = 0; for (const m of mobs) { if (n >= sk.targets(lv)) break; if (!m.dead && m.x > lo && m.x < hi && m.y > py - 70 && m.y < py + 30) { hitMob(m, sk.mult(lv)); n++; } } });
    sfx.shoot();
  } else if (k === 'mark') {
    const m = nearestMob(P.x, P.y - 12, 170);
    if (m) { m.mark = { t: 20, pct: (20 + 3 * lv) / 100 }; num(m.x, m.y - m.h - 8, 'MARKED', 'mark'); sfx.magic(); }
    else num(P.x, P.y - 34, 'NO TARGET', 'miss');
  }
}
function meleeHit(reach, mult, maxT, col, around) {
  const x1 = around ? P.x - reach : P.face > 0 ? P.x - 4 : P.x - reach, x2 = around ? P.x + reach : P.face > 0 ? P.x + reach : P.x + 4;
  const y1 = P.y - 32, y2 = P.y + 6;
  let tg = mobs.filter(m => !m.dead && m.appear <= 0 && m.x + m.w / 2 > x1 && m.x - m.w / 2 < x2 && (m.d.ai === 'float' ? m.y + m.h / 2 > y1 && m.y - m.h / 2 < y2 : m.y > y1 && m.y - m.h < y2));
  tg.sort((a, b) => Math.abs(a.x - P.x) - Math.abs(b.x - P.x));
  for (const m of tg.slice(0, maxT)) hitMob(m, mult);
  if (col) for (let i = 0; i < 12; i++) parts.push({ x: P.x + (around ? rnd(-reach, reach) : P.face * rnd(8, reach)), y: P.y - rnd(4, 24), vx: P.face * rnd(20, 70), vy: rnd(-40, 10), t: 0, life: 0.4, col, g: 0 });
}
function hitMob(m, mult, isDash) {
  if (m.dead) return;
  if (m.immune) { num(m.x, m.y - m.h - 6, 'IMMUNE', 'miss'); return; }
  const st = ST;
  const miss = clamp((m.lvl - S.lvl) * 0.08 - st.acc / 100, 0, 0.6);
  if (Math.random() < miss) { num(m.x, (m.d.ai === 'float' ? m.y - m.h / 2 : m.y - m.h) - 6, 'MISS', 'miss'); sfx.miss(); return; }
  let d = st.maxHit * mult * rnd(0.8, 1);
  const crit = Math.random() * 100 < st.crit;
  if (crit) d *= st.critDmg;
  if (m.mark) d *= 1 + m.mark.pct;
  if (m.boss === 'gatewarden' && m.phase === 3) d *= 1.25;
  d = Math.max(1, Math.round(d - (m.d.def || 0)));
  m.hp -= d; m.flash = 0.1; m.aggro = 6;
  if (!m.boss && !m.d.crystal) { m.kb = 0.15; m.kbv = (m.x > P.x ? 1 : -1) * (m.d.rare ? 20 : isDash ? 140 : 45); }
  if (m.state === 'charge') { m.state = 'wander'; m.cool = 1.5; }
  const ny = (m.d.ai === 'float' ? m.y - m.h / 2 : m.y - m.h) - 6 - (m.boss ? 30 : 0);
  num(m.x + rnd(-4, 4), ny, d, crit ? 'crit' : 'hit');
  crit ? sfx.crit() : sfx.hit();
  burst(m.x, m.d.ai === 'float' ? m.y : m.y - m.h / 2, 5, crit ? '#ffcd75' : '#f4f4f4', 60, 0.3, 300);
  if (m.hp <= 0) killMob(m);
}
function killMob(m) {
  m.hp = 0; m.dead = m.boss ? 1.5 : 0.5; sfx.kill();
  const d = m.d;
  if (d.crystal) { burst(m.x, m.y - 8, 24, '#94b0c2', 90, 0.7, 200); return; }
  const diff = S.lvl - m.lvl;
  let xp = mobXP(m.lvl) * (d.xpMult || 1) * (m.add ? 0.3 : 1);
  if (diff > 10) xp *= 0.1; else if (diff > 5) xp *= 0.5;
  xp = Math.max(1, Math.round(xp));
  num(P.x, P.y - 40, '+' + xp + ' EXP', 'xp');
  S.kills[m.type] = (S.kills[m.type] || 0) + 1;
  if (S.kills[m.type] === 100 && !d.boss && !d.rare) { toast('BESTIARY: ' + d.name.toUpperCase(), '#a7f070', 'ENTRY COMPLETE  -  MAX HP +5'); recalc(); }
  questKill(m.type);
  gainXP(xp);
  if (m.add) return;
  const [c0, c1] = d.coins;
  const coins = irnd(c0, c1);
  for (let i = 0; i < coins; i++) dropItem('glim', m.x, m.y - 6, irnd(m.lvl * 2, m.lvl * 4));
  const by = d.ai === 'float' ? m.y + 8 : m.y - 6;
  for (const [it, ch] of d.drops) if (Math.random() < ch) dropItem(it, m.x, by);
  if (!d.boss && !d.rare) {
    if (Math.random() < 0.06) dropItem(m.lvl >= 15 ? 'orange_potion' : 'red_potion', m.x, by);
    if (Math.random() < 0.03) dropItem(Math.random() < 0.5 ? 'blue_potion' : 'red_potion', m.x, by);
    if (Math.random() < 0.012) dropItem('scroll_steady', m.x, by);
    if (Math.random() < 0.002) dropItem('scroll_bold', m.x, by);
    if (Math.random() < 0.03) dropRandomEquip(m);
  }
  if (d.boss) {
    if (m.boss === 'mossback') { S.flags.mossback = true; if (questActive('m8') && !countItem('q_mossback_shard')) addItem('q_mossback_shard', 1); M.segs = M.segs.filter(s => !s.temp); for (const a of mobs) if (a.add) a.dead = 0.3; }
    if (m.boss === 'gatewarden') { S.flags.gatewarden = true; S.flags.wardenRematch = false; after(2, () => toast('THE STAIR IS OPEN', '#ffcd75', 'GO RIGHT, THROUGH THE HALL')); }
    toast(d.name.toUpperCase() + ' DEFEATED', '#ffcd75'); shake = 8;
    burst(m.x, m.y - 30, 60, '#ffcd75', 140, 1.2, 100);
  }
  if (d.rare) log(d.name + ' bursts into a shower of glim!', '#ff77a8');
  save();
}
function dropRandomEquip(m) {
  const tier = clamp(Math.floor(m.lvl / 5), 0, 4);
  const g = Math.random() < 0.05 ? 'rare' : Math.random() < 0.3 ? 'fine' : 'plain';
  if (Math.random() < 0.3 && m.lvl >= 9) {
    const c = pick(['vanguard', 'arcanist', 'ranger', 'shade']);
    dropItem(c + '_w' + clamp(tier - 2, 0, 2), m.x, m.y - 6, 0, g);
  } else dropItem(pick(['hat', 'top', 'bottom', 'shoes', 'gloves']) + '_' + tier, m.x, m.y - 6, 0, g);
}
function dropItem(id, x, y, val = 0, grade) { items.push({ id, x, y, vx: rnd(-50, 50), vy: rnd(-230, -170), val, grade, t: 0, settled: false }); }

// ---------------------------------------------------------------- interaction
function nearInteract() {
  if (!P.onGround || P.ko > 0) return null;
  if (M.ropes.some(r => Math.abs(r.x - P.x) < 5 && P.y > r.top + 2 && P.y <= r.bottom + 1)) return null;   // standing at a rope: up means climb
  for (const n of npcsHere) if (Math.abs(P.x - n.x) < 20 && Math.abs(P.y - n.y) < 4) return { kind: 'npc', n, label: 'TALK' };
  for (const p of portals) if (Math.abs(P.x - p.x) < 16 && Math.abs(P.y - p.y) < 4) return { kind: 'portal', p, label: p.label.toUpperCase() };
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
  p.invuln = Math.max(0, p.invuln - dt); p.stun = Math.max(0, p.stun - dt); p.dropT = Math.max(0, p.dropT - dt);
  p.coyote = Math.max(0, p.coyote - dt); p.jumpBuf = Math.max(0, p.jumpBuf - dt); p.potCd = Math.max(0, p.potCd - dt);
  if (p.noMpT) p.noMpT -= dt;
  for (const k in p.cd) p.cd[k] = Math.max(0, p.cd[k] - dt);
  let buffChanged = false;
  for (const k in p.buffs) { p.buffs[k].t -= dt; if (p.buffs[k].t <= 0) { delete p.buffs[k]; buffChanged = true; } }
  if (buffChanged) recalc();
  p.sinceHit += dt; p.anim += dt;
  if (press.jump) p.jumpBuf = 0.12;
  for (let i = 1; i <= 3; i++) { if (press['it' + i] && S.slotsItem[i - 1]) useItem(S.slotsItem[i - 1]); }
  const L = held('left'), R = held('right'), U = held('up'), D = held('down');
  const dir = p.stun > 0 || p.vaultT > 0 ? 0 : (R ? 1 : 0) - (L ? 1 : 0);
  const st = ST;
  if (p.sinceHit > 4) S.hp = Math.min(st.mhp, S.hp + st.mhp * 0.012 * dt);
  S.mp = Math.min(st.mmp, S.mp + st.mmp * 0.03 * st.mpRegen * dt);

  if (p.atkT > 0) {
    p.atkT -= dt;
    if (!p.atkHit && p.atkDur - p.atkT >= p.atkDur * 0.3) { p.atkHit = true; attackHit(); }
    if (p.atkT < 0) p.atkT = 0;
  }
  // interaction comes before climbing: up at a door, a person or a lantern
  p.hint = nearInteract();
  if (press.up && p.hint && p.state !== 'climb') { interact(p.hint); press.up = false; return; }

  if (p.state === 'climb') {
    const r = p.rope, v = (D ? 1 : 0) - (U ? 1 : 0);
    p.y += v * CLIMB * dt; if (v) p.climbAnim += dt;
    if (p.y <= r.top) { p.y = r.top; p.state = 'normal'; const s = segAt(r.x, r.top); if (s) land(s); }
    else if (p.y >= r.bottom) { p.y = r.bottom; p.state = 'normal'; const s = segAt(r.x, r.bottom); if (s) land(s); }
    else if (p.jumpBuf > 0) { if (dir) { p.state = 'normal'; p.vx = dir * SPEED; p.vy = -250; p.face = dir; sfx.jump(); } p.jumpBuf = 0; }
    return;
  }
  if (p.dash) {
    p.dash.t -= dt; p.x = clamp(p.x + p.dash.v * dt, 6, M.w - 6);
    for (const m of mobs) if (!m.dead && !p.dash.hit.has(m) && p.dash.hit.size < p.dash.max && Math.abs(m.x - p.x) < m.w / 2 + 8 && Math.abs((m.d.ai === 'float' ? m.y : m.y - m.h / 2) - (p.y - 12)) < m.h / 2 + 14) { p.dash.hit.add(m); hitMob(m, p.dash.mult, true); }
    burst(p.x - p.face * 6, p.y - 10, 1, '#c9ccd6', 20, 0.3, 0);
    if (p.dash.t <= 0) p.dash = null;
    if (p.onGround && p.ground && (p.x < p.ground.x1 - 2 || p.x > p.ground.x2 + 2)) { p.onGround = false; p.ground = null; p.coyote = 0.08; }
    if (!p.onGround) { const py = p.y; p.vy = Math.min(MAXFALL, p.vy + GRAV * dt); p.y += p.vy * dt; if (p.vy >= 0) { const s = landCheck(p.x, py, p.y, null); if (s) { p.y = s.y; land(s); } } }
    return;
  }
  for (let i = 1; i <= 3; i++) if (press['sk' + i] && !S.slotsSkill[i - 1]) { openPanel('skills'); return; }
  if (p.atkT <= 0 && p.stun <= 0) {
    let fired = false;
    for (let i = 1; i <= 3; i++) if ((press['sk' + i] || held('sk' + i)) && S.slotsSkill[i - 1] && !fired) { const id = S.slotsSkill[i - 1]; if (SKILLS[id].kind === 'attack' || press['sk' + i]) { castSkill(id); fired = p.atkT > 0 || true; } }
    if (!fired && p.atkT <= 0 && (press.atk || held('atk'))) startAtk('basic');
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

  if (p.jumpBuf > 0 && (p.onGround || p.coyote > 0) && p.stun <= 0 && !(p.atkT > 0 && p.onGround)) {
    if (D && p.onGround && p.ground && !p.ground.floor) { p.dropSeg = p.ground; p.dropT = 0.3; p.onGround = false; p.ground = null; p.y += 1; p.vy = 20; }
    else { p.vy = -(JUMPV + st.jump * 6); p.onGround = false; p.ground = null; sfx.jump(); }
    p.jumpBuf = 0; p.coyote = 0;
  } else if (p.jumpBuf > 0 && !p.onGround && !p.doubleUsed && skLv('shadow_hop') && p.stun <= 0) {
    p.doubleUsed = true; p.jumpBuf = 0; p.vy = -330; p.vx = p.face * (spd + 30 + 4 * skLv('shadow_hop')); sfx.jump();
    burst(p.x, p.y, 10, '#566c86', 40, 0.4, 0);
  }
  if (p.vaultT > 0) p.vaultT -= dt;
  if (!p.onGround) p.vy = Math.min(MAXFALL, p.vy + GRAV * (p.vy > 0 ? FALLX : 1) * dt);
  const py = p.y; p.y += p.vy * dt;
  if (!p.onGround && p.vy >= 0) { const s = landCheck(p.x, py, p.y, p.dropT > 0 ? p.dropSeg : null); if (s) { p.y = s.y; land(s); } }
  p.x = clamp(p.x + p.vx * dt, 6, M.w - 6);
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
        const top = m.d.ai === 'float' ? m.y - m.h / 2 : m.y - m.h, bot = m.d.ai === 'float' ? m.y + m.h / 2 : m.y;
        if (Math.abs(b.x - m.x) < m.w / 2 + 3 && b.y > top - 3 && b.y < bot + 3) {
          b.hits.add(m); hitMob(m, b.mult);
          if (b.chain > 0) { const n = nearestMob(m.x, m.y - m.h / 2, 110, b.hits); if (n) { b.chain--; const ty = n.d.ai === 'float' ? n.y : n.y - n.h / 2; const a = Math.atan2(ty - b.y, n.x - b.x); b.vx = Math.cos(a) * 260; b.vy = Math.sin(a) * 260; b.life = 0.8; break; } }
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
      if (it.vy >= 0) { const s = landCheck(it.x, py, it.y, null); if (s) { it.y = s.y; it.vy = 0; it.vx = 0; it.settled = true; } }
    }
    if (it.t > 0.35 && P.ko <= 0 && Math.abs(it.x - P.x) < 12 && it.y > P.y - 28 && it.y < P.y + 4) {
      it.gone = true;
      if (it.id === 'glim') { S.glim += it.val; sfx.coin(); num(it.x, it.y - 10, '+' + it.val, 'coin'); }
      else { addItem(it.id, 1, false, it.grade); sfx.coin(); }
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
  T += dt; S.playTime += dt;
  updatePlayer(dt); updateMobs(dt); updateProjs(dt); updateItems(dt); updateFx(dt);
  const vw = Math.min(VW, M.w), vh = Math.min(VH, M.h);
  const tx = clamp(P.x - VW / 2 + P.face * 24, 0, Math.max(0, M.w - VW)) - (VW > M.w ? (VW - M.w) / 2 : 0);
  const ty = clamp(P.y - VH * 0.62, 0, Math.max(0, M.h - VH)) - (VH > M.h ? (VH - M.h) / 2 : 0);
  cam.x += (tx - cam.x) * Math.min(1, dt * 5); cam.y += (ty - cam.y) * Math.min(1, dt * 6);
  for (const k in press) press[k] = false;
  saveT += dt; if (saveT > 10) { saveT = 0; save(); }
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
    if (s.wood || s.bridge || th.wood && s.floor) continue;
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
  for (const k of ['lanternOff', 'lanternOn', 'chest', 'coin', 'lamp', 'shroom', 'shroomPink', 'sign', 'crystal']) TX[k] = TEX(SPR[k]);
  TX.moss = TEX(drawMossback(false, false)); TX.mossMouth = TEX(drawMossback(false, true)); TX.mossShell = TEX(drawMossback(true));
  TX.mossW = TEX(silhouette(drawMossback(false, false))); TX.mossShellW = TEX(silhouette(drawMossback(true)));
  TX.warden = [0, 1, 2, 3].map(p => TEX(drawGatewarden(p))); TX.wardenW = TEX(silhouette(drawGatewarden(0)));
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
  VW = Math.max(300, Math.round(VH * innerWidth / Math.max(1, innerHeight)));
  cv.width = VW; cv.height = VH; ctx.imageSmoothingEnabled = false;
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
  for (const lp of M.lamps) { const s = new PIXI.Sprite(TX.lamp); s.anchor.set(0.5, 1); s.position.set(lp.x, lp.y); L.props.addChild(s); }
  for (const m of M.shrooms) { const s = new PIXI.Sprite(m.pink ? TX.shroomPink : TX.shroom); s.anchor.set(0.5, 1); s.position.set(m.x, m.y); L.props.addChild(s); }
  L.dynProps = new PIXI.Container(); L.world.addChild(L.dynProps);
  L.npcs = new PIXI.Container(); L.world.addChild(L.npcs);
  L.items = new PIXI.Container(); L.world.addChild(L.items);
  L.mobs = new PIXI.Container(); L.world.addChild(L.mobs);
  L.fxBack = new PIXI.Graphics(); L.world.addChild(L.fxBack);
  L.player = new PIXI.Sprite(TX.pc_castaway.idle[0]); L.player.anchor.set(0.5, 1); L.world.addChild(L.player);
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
  const boss = mobs.find(m => m.boss && !m.remove);
  if (boss && boss.pillars) for (const p of boss.pillars) lantern(p.x, p.y, p.lit);
  // portals: a column of soft light, or a signposted door
  for (const p of portals) {
    const gate = GATES[p.key] && GATES[p.key]();
    const col = gate ? 0x94b0c2 : p.door ? 0xffd27a : 0x9fe8ff;
    if (p.door) { prop(TX.sign, p.x, p.y, 1); glow(p.x, p.y - 12, 16, col, 0.5); }
    else {
      const pulse = 0.75 + 0.25 * Math.sin(T * 3 + p.x);
      glow(p.x, p.y - 14, 22, col, 0.55 * pulse); light(p.x, p.y - 14, 50, col, 0.7);
      for (let k = 0; k < 3; k++) { const a = T * 2 + k * 2.1; L.glowFx.rect(Math.round(p.x + Math.cos(a) * 6), Math.round(p.y - 14 + Math.sin(a) * 12), 2, 2).fill({ color: col, alpha: 0.8 }); }
    }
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
    const facing = d.base === 'sprout' || d.base === 'boar' || d.base === 'rat' || d.base === 'beetle' ? (m.dir > 0 ? -1 : 1) * (d.base === 'boar' || d.base === 'rat' || d.base === 'beetle' ? -1 : 1) : 1;
    kx *= facing;
    s.scale.set(kx, ky);
    const lift = m.hop > 0 ? Math.sin((0.5 - m.hop) / 0.5 * Math.PI) * 14 : 0;
    if (d.ai === 'float') { s.anchor.set(0.5, 0.5); s.position.set(Math.round(m.x), Math.round(m.y + Math.sin(T * 4 + m.anim) * 2)); }
    else { s.anchor.set(0.5, 1); s.position.set(Math.round(m.x + (m.state === 'tell' ? Math.sin(T * 60) * 1.2 : 0)), Math.round(m.y - lift)); }
    s.alpha = m.dead > 0 ? m.dead / 0.5 : m.appear > 0 ? 1 - m.appear / 0.4 : 1;
    if (!m.dead && d.glow) { const gy = d.ai === 'float' ? m.y : m.y - m.h / 2; light(m.x, gy, 30 * sc, d.glow, 0.5); glow(m.x, gy, 10 * sc, d.glow, 0.25); }
    if (m.mark && !m.dead) glow(m.x, (d.ai === 'float' ? m.y : m.y - m.h / 2), 16, 0xe43b44, 0.4);
  }
  hidePool(pools.mob, n);
  drawPlayerPixi();
  // projectiles
  for (const b of projs) {
    if (b.owner === 'p') {
      const col = { arrow: 0xc28569, knife: 0xc9ccd6, bolt: 0x73eff7, ember: 0xffa040, chain: 0x9fd8ff }[b.kind];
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
  light(P.x, P.y - 12, 75, 0xffe0b0, 0.5);
  for (const lp of M.lamps) { const fl = 0.93 + 0.07 * Math.sin(T * 9 + lp.ph) * Math.sin(T * 3.3 + lp.ph); light(lp.x, lp.y - 18, 100, 0xffb35c, 0.95 * fl); glow(lp.x, lp.y - 18, 32, 0xffa040, 0.8 * fl); glow(lp.x, lp.y - 18, 7, 0xfff2c8, 0.9); }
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
  const p = P, s = L.player, g = L.fx, look = TX['pc_' + S.cls];
  if (p.ko > 0) { s.visible = true; s.texture = look.idle[p.face > 0 ? 0 : 1]; s.alpha = Math.min(1, p.ko); s.anchor.set(0.5, 0.5); s.position.set(Math.round(p.x), Math.round(p.y - 8)); s.rotation = -Math.PI / 2 * p.face; return; }
  s.rotation = 0; s.alpha = 1; s.anchor.set(0.5, 1);
  s.visible = !(p.invuln > 0 && Math.floor(p.invuln * 14) % 2 === 0);
  let key = 'idle', bob = 0, f = p.face > 0 ? 0 : 1;
  if (p.state === 'climb') { key = Math.floor(p.climbAnim * 6) % 2 ? 'jump' : 'idle'; f = Math.floor(p.climbAnim * 3) % 2; }
  else if (!p.onGround) key = 'jump';
  else if (Math.abs(p.vx) > 5) { const fr = Math.floor(p.anim * 9) % 4; key = fr % 2 === 0 ? 'walk' : 'idle'; bob = fr % 2 === 0 ? 0 : -1; }
  s.texture = look[key][f];
  s.position.set(Math.round(p.x), Math.round(p.y + bob));
  if (!s.visible || p.state === 'climb') return;
  const hx = p.x + 3 * p.face, hy = p.y - 11 + bob, [cA, cB] = WEAPON_COL[S.cls], basic = cls().basic;
  const line = (ang, len, colA, colB, target, w = 2) => { for (let i = 0; i <= len; i++) target.rect(Math.round(hx + Math.cos(ang) * i * p.face), Math.round(hy + Math.sin(ang) * i), w, w).fill(i > len - 3 ? colB : colA); };
  const meleeKind = p.atkKind === 'basic' ? basic === 'melee' : ['power_swing', 'cleave', 'ground_slam'].includes(p.atkKind);
  if (p.atkT > 0 && meleeKind) {
    const q = 1 - p.atkT / p.atkDur, e = q < 0.3 ? q / 0.3 * 0.25 : 0.25 + (q - 0.3) / 0.7 * 0.75;
    const a = -2.2 + 2.8 * Math.min(1, e * 1.3), power = p.atkKind !== 'basic';
    const col = p.atkKind === 'power_swing' ? 0x73eff7 : p.atkKind === 'cleave' ? 0xff8060 : p.atkKind === 'ground_slam' ? 0xffcd75 : 0xfff2dc;
    line(a, power ? 15 : 13, cA, power ? col : cB, g);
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
  } else if (basic === 'knife') {
    if (p.atkT <= 0) for (let i = 0; i < 4; i++) L.fxBack.rect(Math.round(hx + p.face * i), Math.round(hy + 2 + i), 1, 1).fill(0xc9ccd6);
  } else {
    for (let i = 0; i <= 11; i++) L.fxBack.rect(Math.round(hx - p.face + Math.cos(1.15) * i * p.face), Math.round(hy + Math.sin(1.15) * i), 2, 2).fill(i > 8 ? cB : cA);
  }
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
  ctx.fillStyle = '#1a1c2c'; ctx.fillRect(0, 0, VW, 3);
  ctx.fillStyle = '#ffcd75'; ctx.fillRect(0, 0, Math.round(VW * fr), 2);
  // character
  text(ctx, 'LV ' + S.lvl, 6, 7, '#ffcd75', 2);
  text(ctx, cls().name, 6 + textW('LV ' + S.lvl, 2) + 6, 12, '#f4f4f4');
  bar(6, 21, 80, 5, S.hp / st.mhp, '#e43b44', 'HP ' + Math.ceil(S.hp) + '/' + st.mhp);
  bar(6, 29, 80, 5, S.mp / st.mmp, '#41a6f6', 'MP ' + Math.floor(S.mp) + '/' + st.mmp);
  text(ctx, 'EXP ' + (fr * 100).toFixed(1) + '%', 6, 38, '#ffcd75');
  ctx.drawImage(SPR.coin, 6, 46); text(ctx, fmt(S.glim), 14, 46, '#ffcd75');
  // menu button and alerts
  const alerts = (S.spFree > 0 ? 1 : 0) + (S.apFree > 0 ? 1 : 0);
  box(6, 56, 34, 12); text(ctx, 'MENU', 9, 60, '#f4f4f4', 1, 'left', null);
  if (alerts) { ctx.fillStyle = '#e43b44'; ctx.fillRect(36, 54, 6, 6); }
  HUD_HITS.push({ x: 4, y: 52, w: 40, h: 18, fn: () => openPanel('menu') });
  // buffs
  let bx = 46;
  for (const k in P.buffs) { const b = P.buffs[k]; box(bx, 56, 12, 12, SKILL_COL.buff, '#a7f070'); text(ctx, skillAbbr(k), bx + 2, 59, '#f4f4f4', 1, 'left', null); text(ctx, Math.ceil(b.t), bx + 6, 70, '#a7f070', 1, 'center'); bx += 15; }
  // minimap
  const mm = minimap(), mx = VW - 100, my = 6;
  ctx.drawImage(mm, mx, my);
  for (const m of mobs) if (!m.dead) { ctx.fillStyle = m.boss || m.d.rare ? '#ff77a8' : '#e43b44'; ctx.fillRect(mx + Math.round(m.x * mm.sx), my + Math.round(m.y * mm.sy) - 2, 1, 1); }
  for (const p of portals) { ctx.fillStyle = '#73eff7'; ctx.fillRect(mx + Math.round(p.x * mm.sx), my + Math.round(p.y * mm.sy) - 3, 1, 2); }
  for (const n of npcsHere) { ctx.fillStyle = npcMarker(n.id) ? '#ffcd75' : '#a7f070'; ctx.fillRect(mx + Math.round(n.x * mm.sx), my + Math.round(n.y * mm.sy) - 3, 1, 2); }
  ctx.fillStyle = '#fff6c9'; ctx.fillRect(mx + Math.round(P.x * mm.sx) - 1, my + Math.round(P.y * mm.sy) - 3, 2, 2);
  text(ctx, M.name, mx + 48, my + mm.height + 3, '#f4f4f4', 1, 'center');
  // quest tracker
  const q = trackedQuest();
  let qy = my + mm.height + 13;
  if (q) {
    text(ctx, (questComplete(q) ? 'DONE: ' : '') + q.name, mx, qy, questComplete(q) ? '#a7f070' : '#ffcd75'); qy += 8;
    if (questComplete(q)) { text(ctx, 'RETURN TO ' + NPCS[q.to].name, mx, qy, '#f4f4f4'); }
    else q.goal.forEach((g, i) => { if (qy < VH - 40) { const t = goalText(q, g, i); text(ctx, t.length > 25 ? t.slice(0, 24) + '.' : t, mx, qy, goalMet(q, g, i) ? '#a7f070' : '#f4f4f4'); qy += 7; } });
    HUD_HITS.push({ x: mx, y: my + mm.height + 10, w: 100, h: 30, fn: () => openPanel('quests') });
  }
  // boss bar
  const boss = mobs.find(m => m.boss && !m.dead);
  if (boss) {
    const bw = Math.min(200, VW - 230), bxx = Math.round(VW / 2 - bw / 2);
    text(ctx, boss.d.name + (boss.immune ? '  -  IMMUNE' : ''), VW / 2, 7, boss.immune ? '#94b0c2' : '#ff77a8', 1, 'center');
    bar(bxx, 15, bw, 4, boss.hp / boss.mhp, '#e43b44');
  }
  // hotbar: three skills, then three items
  const sz = 18, gap = 3, hbw = 6 * sz + 5 * gap + 8, hx = Math.round(VW / 2 - hbw / 2), hy = VH - sz - 5;
  for (let i = 0; i < 6; i++) {
    const x = hx + i * (sz + gap) + (i >= 3 ? 8 : 0), y = hy;
    box(x, y, sz, sz, 'rgba(26,28,44,0.78)', i < 3 ? '#41a6f6' : '#ffcd75');
    if (i < 3) {
      const id = S.slotsSkill[i];
      if (id) {
        const sk = SKILLS[id], lv = skLv(id);
        ctx.fillStyle = lv ? SKILL_COL[sk.kind] : '#333c57'; ctx.fillRect(x + 2, y + 2, sz - 4, sz - 4);
        text(ctx, skillAbbr(id), x + sz / 2, y + 5, '#f4f4f4', 1, 'center');
        const cd = P.cd[id] || 0, full = typeof sk.cd === 'function' ? sk.cd(lv) : sk.cd || 0;
        if (cd > 0 && full) { ctx.fillStyle = 'rgba(10,10,20,0.65)'; ctx.fillRect(x + 1, y + 1, sz - 2, Math.round((sz - 2) * cd / full)); }
        if (sk.mp && S.mp < sk.mp(lv || 1)) { ctx.fillStyle = 'rgba(10,10,40,0.5)'; ctx.fillRect(x + 1, y + 1, sz - 2, sz - 2); }
      }
      if (!isTouch) text(ctx, 'ASD'[i], x + 2, y + sz - 6, '#94b0c2', 1, 'left', null);
      HUD_HITS.push({ x, y, w: sz, h: sz, fn: () => { if (S.slotsSkill[i]) castSkill(S.slotsSkill[i]); else openPanel('skills'); } });
    } else {
      const id = S.slotsItem[i - 3];
      if (id) { ctx.drawImage(itemIcon(idef(id)), x + 4, y + 3); const c = countItem(id); text(ctx, String(c), x + sz - 2, y + sz - 6, c ? '#f4f4f4' : '#e43b44', 1, 'right'); }
      if (!isTouch) text(ctx, String(i - 2), x + 2, y + 2, '#94b0c2', 1, 'left', null);
      HUD_HITS.push({ x, y, w: sz, h: sz, fn: () => { if (S.slotsItem[i - 3]) useItem(S.slotsItem[i - 3]); else openPanel('inventory'); } });
    }
  }
  // log, above the hotbar
  let ly = hy - 10;
  for (let i = logs.length - 1; i >= 0; i--) { const l = logs[i]; ctx.globalAlpha = l.t > 5 ? 6 - l.t : 1; text(ctx, l.msg, VW / 2, ly, l.col, 1, 'center'); ly -= 8; }
  ctx.globalAlpha = 1;
  // area title
  if (areaTitle) {
    const a = areaTitle.t < 0.4 ? areaTitle.t / 0.4 : areaTitle.t > 2.8 ? (3.5 - areaTitle.t) / 0.7 : 1;
    ctx.globalAlpha = clamp(a, 0, 1);
    text(ctx, areaTitle.area, VW / 2, 34, '#94b0c2', 1, 'center');
    text(ctx, areaTitle.name, VW / 2, 42, '#fff6c9', 2, 'center');
    if (areaTitle.lvl) text(ctx, areaTitle.lvl, VW / 2, 56, '#ffcd75', 1, 'center');
    ctx.globalAlpha = 1;
  }
  // toasts
  if (toasts.length) {
    const t = toasts[0], a = t.t < 0.2 ? t.t / 0.2 : t.t > 2.2 ? (2.6 - t.t) / 0.4 : 1;
    ctx.globalAlpha = clamp(a, 0, 1);
    const yy = 76 - (t.t < 0.2 ? (0.2 - t.t) * 40 : 0);
    text(ctx, t.msg, VW / 2, yy, t.col, textW(t.msg, 3) > VW - 230 ? 2 : 3, 'center');
    if (t.sub) text(ctx, t.sub, VW / 2, yy + 20, '#f4f4f4', 1, 'center');
    ctx.globalAlpha = 1;
  }
  if (P.ko > 0) text(ctx, 'KNOCKED OUT...', VW / 2, VH / 2 - 10, '#ff77a8', 2, 'center');
}
function drawWorldText() {
  const cx = cam.x, cy = cam.y;
  for (const n of npcsHere) {
    const mk = npcMarker(n.id);
    text(ctx, NPCS[n.id].name, n.x - cx, n.y + 3 - cy, '#fff6c9', 1, 'center');
    if (mk) text(ctx, mk, n.x - cx, n.y - 34 - cy + Math.round(Math.sin(T * 4) * 2), mk === '?' ? '#a7f070' : '#ffcd75', 2, 'center');
  }
  for (const p of portals) if (p.door) text(ctx, p.label, p.x - cx, p.y - 24 - cy, '#ffcd75', 1, 'center');
  if (P.hint && P.ko <= 0) text(ctx, (isTouch ? 'PUSH UP: ' : 'UP: ') + P.hint.label, P.x - cx, P.y - 40 - cy, '#a7f070', 1, 'center');
  for (const m of mobs) {
    const d = m.d;
    if (m.boss) continue;
    const top = d.ai === 'float' ? m.y - m.h / 2 : m.y - m.h;
    if (m.state === 'tell') text(ctx, '!', m.x - cx, top - 10 - cy, '#ffcd75', 1, 'center');
    if (!m.dead && (m.hp < m.mhp || d.rare)) {
      const bw = d.rare ? 34 : 18, bx = Math.round(m.x - bw / 2 - cx), byy = Math.round(top - 5 - cy);
      ctx.fillStyle = '#1a1c2c'; ctx.fillRect(bx - 1, byy - 1, bw + 2, 4);
      ctx.fillStyle = '#b13e53'; ctx.fillRect(bx, byy, bw, 2);
      ctx.fillStyle = '#38b764'; ctx.fillRect(bx, byy, Math.round(bw * m.hp / m.mhp), 2);
      if (d.rare) text(ctx, d.name + '  LV ' + d.lvl, m.x - cx, byy - 8, '#ff77a8', 1, 'center');
    }
  }
  const COLS = { hit: '#ef7d57', crit: '#ffcd75', hurt: '#b26ef0', miss: '#94b0c2', coin: '#ffcd75', heal: '#a7f070', mana: '#73eff7', xp: '#fff6c9', mark: '#e43b44' };
  for (const nn of nums) {
    const a = nn.t > 0.7 ? (1 - nn.t) / 0.3 : 1, y = nn.y - nn.t * 22;
    ctx.globalAlpha = clamp(a, 0, 1);
    const sc = nn.kind === 'crit' ? 3 : nn.kind === 'coin' || nn.kind === 'miss' || nn.kind === 'xp' || nn.kind === 'mark' ? 1 : 2;
    text(ctx, nn.v, nn.x - cx, y - cy, COLS[nn.kind], sc, 'center');
  }
  ctx.globalAlpha = 1;
}
function drawStart() {
  ctx.fillStyle = 'rgba(14,10,26,0.78)'; ctx.fillRect(0, 0, VW, VH);
  text(ctx, 'LANTERNS OF VAEL', VW / 2, 40, '#ffcd75', 3, 'center');
  text(ctx, 'FLOOR 1: THORNMERE', VW / 2, 62, '#73eff7', 1, 'center');
  const lines = isTouch
    ? ['LEFT PAD: MOVE. PUSH UP TO CLIMB, TALK OR USE A DOOR.', 'JUMP, ATK, AND THREE SKILL BUTTONS ON THE RIGHT.', 'TAP THE HOTBAR AT THE BOTTOM TO USE ITEMS.', 'MENU (TOP LEFT): BAG, SKILLS, STATS, QUESTS, SAVE.']
    : ['ARROWS: MOVE. UP: CLIMB, TALK, USE A DOOR.', 'SPACE: JUMP. Z: ATTACK. A S D: SKILLS. 1 2 3: ITEMS.', 'I: BAG. K: SKILLS. C: STATS. Q: QUESTS. B: BESTIARY.', 'ESC: MENU, SAVE CODES AND SETTINGS.'];
  lines.forEach((l, i) => text(ctx, l, VW / 2, 92 + i * 12, '#f4f4f4', 1, 'center'));
  text(ctx, S.lvl > 1 || S.map !== 'd1' ? 'WELCOME BACK: LEVEL ' + S.lvl + ' ' + cls().name.toUpperCase() + ', ' + MAPS[S.map].name.toUpperCase() : 'A NEW CLIMB BEGINS', VW / 2, 154, '#a7f070', 1, 'center');
  if (Math.floor(performance.now() / 500) % 2 === 0) text(ctx, isTouch ? 'TAP TO START' : 'PRESS ANY KEY TO START', VW / 2, 176, '#ffcd75', 1, 'center');
}

// =====================================================================
//  panels: dialogue, shops, bag, skills, stats, quests, bestiary, travel, menu
// =====================================================================
const UIROOT = document.getElementById('ui'), UITITLE = document.getElementById('ui-title'), UIBODY = document.getElementById('ui-body');
let currentPanel = null, panelOpts = {};
const panelOpen = () => !!currentPanel;
document.getElementById('ui-x').addEventListener('click', () => closePanel());
UIROOT.addEventListener('pointerdown', e => { if (e.target === UIROOT) closePanel(); });
function closePanel() { currentPanel = null; UIROOT.classList.add('hidden'); for (const k in kHeld) kHeld[k] = false; for (const k in tHeld) tHeld[k] = false; refreshTouchSkills(); save(); }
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
  if (n.master) {
    const C = CLASSES[n.master];
    if (S.cls === 'castaway' && S.lvl >= 10) opts.push(btn('Become a ' + C.name, 'askclass|' + n.master, 'go'));
    else if (S.cls === 'castaway') opts.push(btn('About the ' + C.name + 's', 'aboutclass|' + n.master));
    if (S.cls === n.master && S.lvl < 30) opts.push(btn('Reset my stats and skills (free until level 30)', 'reset'));
  }
  if (n.shop) opts.push(btn('Shop', 'shop|' + o.npc));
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
ACTIONS.aboutclass = c => { panelOpts = { npc: panelOpts.npc, say: CLASSES[c].blurb + ' Come back at level 10 if you want to train with me.' }; renderPanel(); };
ACTIONS.askclass = c => { const C = CLASSES[c]; UIBODY.innerHTML = h('p', 'class="say"', esc(C.blurb)) + h('p', 'class="note"', esc('Becoming a ' + C.name + ' is permanent. You keep your level and items, and your stats are rebuilt for the class. You get a starter weapon and skill points to spend.')) + h('div', 'class="row"', btn('Become a ' + C.name, 'doclass|' + c, 'go') + btn('Not yet', 'talk|' + panelOpts.npc)); };
ACTIONS.doclass = c => { advanceClass(c); panelOpts = { npc: panelOpts.npc, say: 'Welcome. Spend your skill points, then put your favourite skills on the three shortcuts.' }; renderPanel(); };
ACTIONS.reset = () => { resetBuild(); panelOpts = { npc: panelOpts.npc, say: 'Done. Spend your points again, wisely this time.' }; renderPanel(); };
ACTIONS.mend = () => { if (S.glim >= 300) { S.glim -= 300; S.flags.bridgeMended = true; panelOpts = { npc: 'odile', say: 'Three hundred glim and a crew of rope-makers. The bridge is mended: you can cross back to Driftwood Isle whenever you like.' }; } else panelOpts = { npc: 'odile', say: 'I can have it mended, but rope-makers cost 300 glim. Come back when you have it.' }; renderPanel(); };
ACTIONS.shop = id => openPanel('shop', { npc: id, tab: 'buy' });

// ---------------------------------------------------------------- shop
function bazaarStock() {
  const hour = Math.floor(S.playTime / 3600);
  if (!S.bazaar || S.bazaar.hour !== hour) {
    const L = S.lvl, tier = clamp(Math.floor(L / 5), 1, 4), stock = [];
    for (let i = 0; i < 5; i++) {
      const grade = Math.random() < 0.3 ? 'rare' : 'fine';
      const id = Math.random() < 0.35 && L >= 9 ? pick(['vanguard', 'arcanist', 'ranger', 'shade']) + '_w' + clamp(tier - 2, 0, 2) : pick(['hat', 'top', 'bottom', 'shoes', 'gloves']) + '_' + tier;
      stock.push({ id, grade, item: mkEquip(id, grade) });
    }
    stock.push({ id: 'scroll_bold' }); if (Math.random() < 0.5) stock.push({ id: 'lantern_tonic' }); if (Math.random() < 0.2) stock.push({ id: 'clean_slate' });
    S.bazaar = { hour, stock };
  }
  return S.bazaar.stock;
}
const priceOf = (e) => { const d = idef(e.id); return Math.round((d.price || 500) * (e.grade === 'rare' ? 3 : e.grade === 'fine' ? 1.6 : 1) * (NPCS[panelOpts.npc] && NPCS[panelOpts.npc].bazaar && !EQUIP[e.id] ? 1.2 : 1)); };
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
  if (d.lvl) bits.push('Lv ' + d.lvl);
  if (d.cls) bits.push(CLASSES[d.cls].name); else if (d.slot === 'weapon') bits.push('Any class');
  else bits.push(SLOT_NAMES[d.slot]);
  if (it.att) bits.push('Att ' + it.att); if (it.def) bits.push('Def ' + it.def);
  if (d.hp) bits.push('HP +' + d.hp); if (d.mp) bits.push('MP +' + d.mp); if (d.speed) bits.push('Speed +' + d.speed); if (d.crit) bits.push('Crit +' + d.crit + '%'); if (d.jump) bits.push('Jump +');
  if (it.extra) bits.push('Main stat +' + it.extra);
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
    const all = Object.values(S.worn).filter(Boolean).concat(S.inv.equip);
    body += h('div', 'class="list"', all.map(it => h('div', 'class="it ' + it.grade + '"', iconImg(it.id) + h('div', 'class="nm"', h('b', '', esc(idef(it.id).name + (Object.values(S.worn).includes(it) ? ' (worn)' : ''))) + h('small', '', esc(equipLine(it, EQUIP[it.id])))) + btn(d.slate ? 'Restore' : 'Inscribe', 'inscribe|' + o.scroll + '|' + it.uid, (d.slate ? it.used : it.slots) ? 'go' : 'off'))).join(''));
    body += h('div', 'class="row"', btn('Cancel', 'invtab|use'));
    return { title: 'Inscribe', body };
  }
  body += h('div', 'class="worn"', SLOT_ORDER.map(sl => { const it = S.worn[sl]; return h('div', 'class="slot ' + (it ? it.grade : '') + '"', h('small', '', SLOT_NAMES[sl]) + (it ? iconImg(it.id) + h('span', '', esc(idef(it.id).name)) + (sl !== 'weapon' ? btn('Remove', 'unwear|' + sl) : '') : h('span', 'class="note"', 'Empty'))); }).join(''));
  body += tabs([['equip', 'Equipment'], ['use', 'Use'], ['etc', 'Materials']], tab, 'invtab');
  const rows = [];
  if (tab === 'equip') {
    for (const it of S.inv.equip) { const d = EQUIP[it.id], ok = canWear(it); rows.push(h('div', 'class="it ' + it.grade + '"', iconImg(it.id) + h('div', 'class="nm"', h('b', '', esc((it.grade === 'rare' ? 'Rare ' : it.grade === 'fine' ? 'Fine ' : '') + d.name)) + h('small', '', esc(equipLine(it, d) + compareLine(it)))) + btn('Equip', 'wear|' + it.uid, ok ? 'go' : 'off'))); }
  } else if (tab === 'use') {
    for (const id in S.inv.use) { const d = ITEMS[id]; rows.push(h('div', 'class="it"', iconImg(id) + h('div', 'class="nm"', h('b', '', esc(d.name + ' × ' + S.inv.use[id])) + h('small', '', esc(d.desc || ''))) + btn(d.scroll || d.slate ? 'Inscribe' : 'Use', 'use|' + id) + (d.scroll || d.slate || d.recall ? '' : h('span', 'class="hk"', [1, 2, 3].map(k => btn(String(k), 'hot|' + id + '|' + (k - 1), S.slotsItem[k - 1] === id ? 'on' : '')).join(''))))); }
  } else {
    for (const id in S.inv.etc) { const d = ITEMS[id]; rows.push(h('div', 'class="it"', iconImg(id) + h('div', 'class="nm"', h('b', '', esc(d.name + ' × ' + S.inv.etc[id])) + h('small', '', d.quest ? 'Quest item' : 'Sells for ' + sellValue(id) + 'g at any shop')))); }
  }
  body += h('div', 'class="list"', rows.join('') || h('p', 'class="note"', 'Empty.'));
  if (tab === 'use') body += h('p', 'class="note"', 'Tap 1, 2 or 3 to put a potion on the hotbar.');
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
ACTIONS.unwear = sl => { unwear(sl); rerender(); };
ACTIONS.use = id => { const d = ITEMS[id]; if (d.scroll || d.slate) { panelOpts = { scroll: id }; renderPanel(); return; } if (d.recall) { closePanel(); useItem(id); return; } useItem(id); rerender(); };
ACTIONS.hot = (id, k) => { k = +k; S.slotsItem = S.slotsItem.map(x => x === id ? null : x); S.slotsItem[k] = id; rerender(); };
ACTIONS.inscribe = (sc, uid) => { applyScroll(sc, uid); panelOpts = countItem(sc) ? { scroll: sc } : { tab: 'use' }; renderPanel(); };

// ---------------------------------------------------------------- skills
PANELS.skills = () => {
  const list = skillsOf(S.cls);
  let body = h('p', 'class="money"', esc((S.cls === 'castaway' ? 'Choose a class at level 10 to learn class skills.' : 'Skill points to spend: ' + S.spFree)));
  body += h('div', 'class="slots"', [0, 1, 2].map(i => { const id = S.slotsSkill[i]; return h('div', 'class="slot"', h('small', '', 'Shortcut ' + (i + 1) + (isTouch ? '' : ' (' + 'ASD'[i] + ')')) + h('span', '', id ? esc(SKILLS[id].name) : '<i>empty</i>') + (id ? btn('Clear', 'skclear|' + i) : '')); }).join(''));
  body += h('div', 'class="list"', list.map(id => {
    const sk = SKILLS[id], lv = skLv(id), locked = S.lvl < sk.unlock;
    const can = !sk.free && S.spFree > 0 && lv < sk.max && !locked;
    const assign = sk.kind !== 'passive' && lv ? h('span', 'class="hk"', [0, 1, 2].map(i => btn(String(i + 1), 'skslot|' + id + '|' + i, S.slotsSkill[i] === id ? 'on' : '')).join('')) : '';
    return h('div', 'class="it sk"', h('span', 'class="kind" style="background:' + SKILL_COL[sk.kind] + '"', skillAbbr(id)) + h('div', 'class="nm"', h('b', '', esc(sk.name) + ' <em>' + lv + '/' + sk.max + '</em> ' + h('em', 'class="tag"', sk.kind)) + h('small', '', esc(locked ? 'Unlocks at level ' + sk.unlock + '. ' + sk.desc(1) : sk.desc(Math.max(1, lv)) + (sk.mp ? ' MP ' + sk.mp(Math.max(1, lv)) + '.' : '')))) + (can ? btn('+', 'learn|' + id, 'go') : '') + assign);
  }).join(''));
  body += h('p', 'class="note"', 'Tap 1, 2 or 3 to put a skill on a shortcut. Attack skills repeat while you hold their button.');
  return { title: 'Skills · ' + cls().name, body };
};
ACTIONS.learn = id => { if (S.spFree <= 0) return; S.sp[id] = (S.sp[id] || 0) + 1; S.spFree--; if (S.sp[id] === 1 && SKILLS[id].kind !== 'passive') { const k = S.slotsSkill.indexOf(null); if (k >= 0 && !S.slotsSkill.includes(id)) S.slotsSkill[k] = id; } recalc(); rerender(); };
ACTIONS.skslot = (id, i) => { S.slotsSkill = S.slotsSkill.map(x => x === id ? null : x); S.slotsSkill[+i] = id; rerender(); };
ACTIONS.skclear = i => { S.slotsSkill[+i] = null; rerender(); };
function refreshTouchSkills() {
  for (let i = 0; i < 3; i++) {
    const b = document.getElementById('b-sk' + (i + 1)), id = S && S.slotsSkill[i];
    if (!b) continue; b.textContent = id ? skillAbbr(id) : '+'; b.style.borderColor = id ? SKILL_COL[SKILLS[id].kind] : '';
  }
}

// ---------------------------------------------------------------- stats
PANELS.stats = () => {
  const st = ST, C = cls();
  let body = h('p', 'class="money"', esc('Level ' + S.lvl + ' ' + C.name + ' · Main stat ' + STAT_NAMES[C.main] + ', secondary ' + STAT_NAMES[C.sec]));
  body += h('div', 'class="list"', ['str', 'dex', 'int', 'luk'].map(k => h('div', 'class="it"', h('div', 'class="nm"', h('b', '', STAT_NAMES[k] + ' ' + S.ap[k]) + h('small', '', k === C.main ? 'Main stat: most of your damage' : k === C.sec ? 'Secondary: a little damage' : 'Not used by your class')) + (S.apFree > 0 ? btn('+', 'ap|' + k, 'go') : ''))).join(''));
  body += h('div', 'class="row"', btn(S.autoAP ? 'Auto-assign: ON' : 'Auto-assign: OFF', 'autoap', S.autoAP ? 'on' : '') + (S.apFree ? h('span', 'class="note"', S.apFree + ' points to place') : ''));
  const lo = Math.round(st.maxHit * 0.8), hi = Math.round(st.maxHit);
  body += h('div', 'class="grid"', [['Damage', lo + ' – ' + hi], ['Weapon attack', st.att], ['Defence', st.def], ['Max HP', st.mhp], ['Max MP', st.mmp], ['Critical', Math.round(st.crit) + '% for ' + Math.round(st.critDmg * 100) + '%'], ['Speed', '+' + st.speed], ['Dodge', st.dodge + '%'], ['Play time', Math.floor(S.playTime / 3600) + 'h ' + Math.floor(S.playTime / 60 % 60) + 'm'], ['Knock-outs', S.deaths]].map(([a, b]) => h('div', '', h('small', '', a) + h('b', '', esc(String(b))))).join(''));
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
    btn('Bag', 'p|inventory'), btn('Skills' + alert(S.spFree), 'p|skills'), btn('Stats' + alert(S.apFree), 'p|stats'), btn('Quests', 'p|quests'),
    btn('Bestiary', 'p|bestiary'), btn('Controls', 'p|help'), btn(muted ? 'Sound: off' : 'Sound: on', 'mute'), btn('Save code', 'p|saves')
  ].join(''));
  body += h('p', 'class="note"', esc('Progress saves automatically in this browser or app. Use a save code to back it up or move it to another device.'));
  return { title: 'Menu', body };
};
ACTIONS.p = name => openPanel(name);
ACTIONS.mute = () => { muted = !muted; rerender(); };
PANELS.help = () => ({ title: 'Controls', body: h('div', 'class="list"', (isTouch ? [
  ['Move', 'Left pad'], ['Climb, talk, doors', 'Push the pad up'], ['Drop through a platform', 'Pad down + Jump'], ['Attack', 'ATK (hold to keep attacking)'], ['Skills', 'The three round buttons above ATK'], ['Items', 'Tap the hotbar at the bottom'], ['Menu', 'MENU, top left']
] : [
  ['Move', 'Arrow keys'], ['Climb, talk, doors', 'Up'], ['Jump / drop through', 'Space (Down + Space to drop)'], ['Attack', 'Z or Ctrl (hold to repeat)'], ['Skill shortcuts', 'A, S, D'], ['Item hotbar', '1, 2, 3'], ['Bag / Skills / Stats', 'I / K / C'], ['Quests / Bestiary', 'Q / B'], ['Menu', 'Esc']
]).map(([a, b]) => h('div', 'class="it"', h('div', 'class="nm"', h('b', '', a) + h('small', '', b)))).join('')) });
PANELS.saves = () => ({ title: 'Save code', body: h('p', 'class="note"', 'Copy this code somewhere safe. Paste a code below to load it on any device.') + `<textarea id="savecode" readonly>${esc(exportSave())}</textarea>` + h('div', 'class="row"', btn('Copy', 'copysave', 'go')) + '<textarea id="loadcode" placeholder="Paste a save code here"></textarea>' + h('div', 'class="row"', btn('Load this code', 'loadsave') + btn('Start over', 'askreset', 'danger')) });
ACTIONS.copysave = () => { const t = document.getElementById('savecode'); t.select(); try { navigator.clipboard.writeText(t.value).then(() => toast('COPIED', '#a7f070')).catch(() => { document.execCommand('copy'); toast('COPIED', '#a7f070'); }); } catch (e) { document.execCommand('copy'); } };
ACTIONS.loadsave = () => { const v = document.getElementById('loadcode').value; if (importSave(v)) location.reload(); else toast('THAT CODE DID NOT WORK', '#ff77a8'); };
ACTIONS.askreset = () => { UIBODY.innerHTML = h('p', 'class="say"', 'Start a new game? Your current progress in this browser will be deleted. Copy your save code first if you might want it back.') + h('div', 'class="row"', btn('Delete and start over', 'doreset', 'danger') + btn('Keep playing', 'p|menu')); };
ACTIONS.doreset = () => resetProgress();
PANELS.ending = () => ({ title: 'Floor 1 complete', body: h('p', 'class="say"', esc('The Gatewarden is quiet and the stair is open. Above you: the Gloaming, a floor half-lost to the dark, and somewhere on it, whoever has been snuffing the lanterns.')) + h('p', 'class="note"', esc('That is the end of floor 1 in this build: ' + Math.floor(S.playTime / 3600) + 'h ' + Math.floor(S.playTime / 60 % 60) + 'm played, level ' + S.lvl + '. Floor 2 comes next. You can keep exploring floor 1, finish side quests and fill the bestiary.')) + h('div', 'class="row"', btn('Keep exploring', 'close', 'go')) });

// =====================================================================
//  start-up and main loop
// =====================================================================
function startGame() {
  if (screen !== 'start') return;
  screen = 'play'; audioInit();
  for (const k in press) press[k] = false;
}
async function boot() {
  if (!window.PIXI) throw new Error('The graphics library did not load. Check your connection and reload.');
  if (!load()) newGame();
  // older saves may lack newer fields
  S.flags = S.flags || {}; S.kills = S.kills || {}; S.travel = S.travel || {}; S.slotsSkill = S.slotsSkill || [null, null, null]; S.slotsItem = S.slotsItem || [null, null, null];
  recalc();
  app = new PIXI.Application();
  await app.init({ width: 320, height: 180, background: '#120e1f', antialias: false, resolution: 1, autoDensity: false, preference: 'webgl', powerPreference: 'high-performance' });
  app.ticker.stop();
  document.getElementById('wrap').insertBefore(app.canvas, cv);
  texturesInit();
  M = layoutMap(S.map);
  buildScene();
  loadMap(S.map, S.map === 'd1' && S.lvl === 1 && !S.quests.m1 ? { x: 80, y: 0 } : 'town');
  refreshTouchSkills();
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { buildScene(); miniFor = null; }, 150); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  let last = performance.now(), acc = 0, touchSync = 0;
  const frame = now => {
    let d = (now - last) / 1000; last = now; if (d > 0.1) d = 0.1;
    if (screen === 'play' && !panelOpen()) { acc += d; while (acc >= STEP) { update(STEP); acc -= STEP; } }
    else { acc = 0; T += d * 0.5; for (const k in press) press[k] = false; }
    renderScene();
    ctx.clearRect(0, 0, VW, VH);
    if (screen === 'play') { drawWorldText(); drawHUD(); } else drawStart();
    if ((touchSync += d) > 0.5) { touchSync = 0; refreshTouchSkills(); }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
boot().catch(e => { const d = document.getElementById('err'); d.style.display = 'block'; d.textContent = 'Could not start: ' + (e && e.message || e); console.error(e); });
