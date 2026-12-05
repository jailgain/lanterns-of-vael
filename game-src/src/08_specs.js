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
