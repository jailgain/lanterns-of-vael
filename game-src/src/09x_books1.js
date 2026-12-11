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
