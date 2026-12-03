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
