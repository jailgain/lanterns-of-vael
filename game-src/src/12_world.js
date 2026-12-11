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
