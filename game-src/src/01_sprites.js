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
