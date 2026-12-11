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
