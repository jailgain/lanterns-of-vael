// =====================================================================
//  map templates (beta phase 1A)
//  Floor 1 is rebuilt from five templates instead of a free random layout:
//    train  training ground: big, three long tiers, dense weak monsters, back in 4 s
//    hunt   hunting ground: medium, three tiers, sparse monsters with triple HP and EXP, double drops, back in 8 s
//    path   small, the floor and one tier, a few monsters, for getting between places
//    climb  narrow and tall, an even stair of platforms, a few monsters
//    den    a small arena: a mini-boss that is always there, plus a few others
//  Loop rules (train and hunt): tiers are TY apart (inside one jump), run at least 80% of the width,
//  and join end to end with ramps: hop up at the left, run right along tier 1, up the ramp, left along
//  tier 2, up the ramp, right along tier 3, then fall off its far end straight back to the floor.
//  Towns, boss arenas, Lantern Bluff, the Rope Bridge and the Hidden Grove keep their own layouts.
// =====================================================================
const TY = 34;          // tier spacing: jump height is about 38 px
const RAMP = 52;        // horizontal run of a ramp between tiers
const TEMPLATES = {
  train: { name: 'Training ground', letter: 'T', col: '#a7f070', blurb: 'Dense, weak monsters: built for area skills.', per: 100, cap: 40, respawn: 4 },
  hunt:  { name: 'Hunting ground', letter: 'H', col: '#ef7d57', blurb: 'Fewer, tougher monsters (triple HP and EXP, double drops): built for single-target skills.', per: 200, cap: 14, respawn: 8 },
  path:  { name: 'Path', letter: 'P', col: '#94b0c2', blurb: 'A way between places.', per: 0, cap: 6, respawn: 8 },
  climb: { name: 'Climb', letter: 'C', col: '#73eff7', blurb: 'An even stair of platforms, going up.', per: 0, cap: 10, respawn: 8 },
  den:   { name: 'Den', letter: 'D', col: '#ff77a8', blurb: 'A mini-boss lives here, always.', per: 0, cap: 4, respawn: 10 }
};
// [template, width, height]
const MAP_TEMPLATES = {
  d1: ['path', 1000, 400], d2: ['train', 1600, 420], d4: ['hunt', 1200, 420], d5: ['train', 1800, 420],
  rh: ['path', 900, 400], rc: ['path', 900, 400], rl: ['path', 900, 400], rs: ['path', 900, 400],
  o1: ['train', 2000, 420], o2: ['hunt', 1300, 420],
  h2: ['train', 1800, 420], h3: ['train', 2000, 420], h4: ['hunt', 1300, 420], h5: ['climb', 560, 1000],
  c2: ['train', 1900, 420], c3: ['path', 900, 400], c4: ['hunt', 1400, 420], c5: ['climb', 560, 1000],
  l2: ['train', 1900, 420], l3: ['climb', 560, 1000], l4: ['hunt', 1300, 420], l5: ['train', 2000, 420],
  s2: ['train', 1900, 420], s3: ['path', 900, 400], s4: ['hunt', 1400, 420], s5: ['train', 2000, 420],
  p1: ['train', 1700, 420], p2: ['hunt', 1200, 420], p3: ['train', 1800, 420],
  r1: ['path', 900, 400], r2: ['train', 1900, 420], r3: ['hunt', 1100, 420], r4: ['hunt', 1400, 420], r5: ['climb', 560, 1000]
};
// one den per region, through a door on one of its fields; the mini-boss leaves the open maps
const DENS = {
  den_d: { name: 'Bertha\'s Burrow', area: 'Driftwood Isle', theme: 'beach', rare: 'bertha', adds: 'slime', from: 'd5', at: 900, town: 'd3' },
  den_o: { name: 'The Matron\'s Briar', area: 'Kettle Cross Outskirts', theme: 'outskirts', rare: 'matron', adds: 'thornling', from: 'o1', at: 1000, town: 'k1' },
  den_h: { name: 'King Cap\'s Ring', area: 'Hollowbough', theme: 'forest', rare: 'kingcap', adds: 'cap', from: 'h2', at: 900, town: 'h1' },
  den_c: { name: 'Ironshell\'s Hollow', area: 'Cindercrag', theme: 'cliffs', rare: 'ironshell', adds: 'beetle', from: 'c5', side: 'tr', town: 'c1' },
  den_l: { name: 'The Inkwell Reading Room', area: 'Lumen Spire', theme: 'lake', rare: 'inkwell', adds: 'page', from: 'l5', at: 1000, town: 'l1' },
  den_s: { name: 'Whiskers\' Hold', area: 'Saltmarrow', theme: 'harbour', rare: 'whiskers', adds: 'rat', from: 's5', at: 1000, town: 's1', wood: true }
};
for (const id in MAPS) if (MAPS[id].rare && (!MAPS[id].floor || MAPS[id].floor === 1)) delete MAPS[id].rare;
for (const id in DENS) {
  const D = DENS[id];
  MAPS[id] = { id, name: D.name, area: D.area, theme: D.theme, w: 800, h: 360, mobs: [[D.adds, 4]], rare: D.rare, den: true, town: D.town, wood: D.wood };
  MAP_TEMPLATES[id] = ['den', 800, 360];
  LINKS.push([D.from, D.side || 'd@' + D.at, id, 'l', D.name]);
}
for (const id in MAP_TEMPLATES) {
  const [tpl, w, h] = MAP_TEMPLATES[id], M = MAPS[id];
  M.tpl = tpl; M.w = w; M.h = h; M.respawn = TEMPLATES[tpl].respawn;
  delete M.style; delete M.fixed;
}
const mapTemplate = id => MAPS[id] && MAPS[id].tpl ? TEMPLATES[MAPS[id].tpl] : null;

// ---------------------------------------------------------------- geometry
function genTemplate(M, segs, F) {
  const w = M.w, wood = () => !!M.wood && srand() < 0.6;
  if (M.tpl === 'train' || M.tpl === 'hunt') {
    // ramps lie past a tier's end and climb outward; the tier above reaches out over the ramp's top,
    // so you walk up, step onto it and turn back (switchbacks). Walking on, the ground follower picks the higher surface.
    const y1 = F - TY, y2 = F - 2 * TY, y3 = F - 3 * TY;
    const a1 = Math.round(0.04 * w + RAMP), b3 = Math.round(0.95 * w), b1 = b3 - 30 - 30 - RAMP;
    const a2 = a1 + 70, e2 = b1 + RAMP + 30, a3 = a2 - RAMP - 30;
    segs.push(
      slopeSeg(a1 - RAMP, F - 8, a1, y1, { wood: true, ramp: true }),            // hop up from the floor at the left
      { x1: a1, x2: b1, y: y1, wood: wood(), tier: 1 },
      slopeSeg(b1, y1, b1 + RAMP, y2, { ramp: true }),                           // walk on past tier 1's right end and up
      { x1: a2, x2: e2, y: y2, wood: wood(), tier: 2 },
      slopeSeg(a2 - RAMP, y3, a2, y2, { ramp: true }),                           // and past tier 2's left end and up
      { x1: a3, x2: b3, y: y3, wood: wood(), tier: 3 }                           // its right end overhangs: fall back to the floor
    );
    M.loop = { tiers: 3, dropX: b3 + 12 };
  } else if (M.tpl === 'path') {
    const a = Math.round(0.2 * w), b = Math.round(0.8 * w), y = F - TY;
    segs.push(slopeSeg(a - RAMP, F - 8, a, y, { wood: true, ramp: true }), { x1: a, x2: b, y, wood: wood(), tier: 1 }, slopeSeg(b, y, b + RAMP, F - 8, { wood: true, ramp: true }));
  } else if (M.tpl === 'den') {
    segs.push({ x1: 80, x2: 240, y: F - TY, tier: 1 }, { x1: w - 240, x2: w - 80, y: F - TY, tier: 1 });
  } else if (M.tpl === 'climb') {
    // an even stair: platforms alternate left and right, each TY higher, overlapping in the middle so you can jump straight up
    const L = [40, Math.round(w * 0.56)], Rr = [Math.round(w * 0.44), w - 40];
    let y = F - TY, k = 0;
    while (y > 150) { const [x1, x2] = k % 2 ? Rr : L; segs.push({ x1, x2, y, wood: wood(), noRope: true, step: k + 1 }); y -= TY; k++; }
    segs.push({ x1: 40, x2: w - 40, y, noRope: true, top: true });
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
    if (s.floor) for (const px of keepOut) cuts = cuts.flatMap(([a, b]) => px - 80 > a && px + 80 < b ? [[a, px - 80], [px + 80, b]] : px + 80 <= a || px - 80 >= b ? [[a, b]] : px - 80 <= a ? [[Math.max(a, px + 80), b]] : [[a, Math.min(b, px - 80)]]);
    for (const [a, b] of cuts) if (b - a >= 30) runs.push([s, a, b]);
  }
  const total = runs.reduce((t, [, a, b]) => t + b - a, 0);
  const n = Math.max(1, Math.min(T.cap, T.per ? Math.round(total / T.per) : T.cap));
  // monster types in the map's proportions, interleaved
  const want = M.mobs || [], sum = want.reduce((t, [, c]) => t + c, 0) || 1, got = want.map(() => 0), seq = [];
  for (let i = 0; i < n; i++) { let bi = 0, bv = 1e9; want.forEach(([, c], j) => { const v = got[j] / (c / sum); if (v < bv) { bv = v; bi = j; } }); got[bi]++; seq.push(want[bi] ? want[bi][0] : null); }
  const plan = [], step = total / n;
  let i = 0, pos = step / 2;
  for (const [s, a, b] of runs) {
    while (i < n && pos <= b - a) {
      const type = seq[i++]; const x = Math.round(a + pos);
      if (type) { const d = MON[type]; plan.push(d.ai === 'float' ? { type, x, fy: sy(s, x) - (20 + srand() * 6) } : { type, seg: s, x: clamp(x, s.x1 + d.w / 2 + 4, s.x2 - d.w / 2 - 4) }); }
      pos += step;
    }
    pos -= b - a;
  }
  M.spawnPlan = plan;
}
// portals without going through layoutMap (it is still being built)
function portalsOfRaw(id) {
  const out = [], M = MAPS[id], F = { y: M.floorY };
  const at = side => side === 'l' ? { x: 64, y: F.y } : side === 'r' ? { x: M.w - 64, y: F.y } : side.startsWith('d@') ? { x: +side.slice(2), y: F.y } : { x: -999, y: -999 };
  for (const [a, sa, b, sb] of LINKS) { if (a === id) out.push(at(sa)); if (b === id) out.push(at(sb)); }
  return out;
}
