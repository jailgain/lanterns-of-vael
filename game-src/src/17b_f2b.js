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
