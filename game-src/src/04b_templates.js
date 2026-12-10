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
