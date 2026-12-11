// =====================================================================
//  classes and skills
// =====================================================================
const CLASSES = {
  castaway: { name: 'Castaway', main: 'str', sec: 'dex', hp: [10, 13], mp: [3, 5], basic: 'melee', reach: 30, town: null },
  vanguard: { name: 'Vanguard', main: 'str', sec: 'dex', hp: [15, 19], mp: [3, 5], basic: 'melee', reach: 32, town: 'c1', blurb: 'Sword and shield. Close range, high health, knocks enemies back.' },
  arcanist: { name: 'Arcanist', main: 'int', sec: 'luk', hp: [7, 10], mp: [11, 15], basic: 'bolt', reach: 55, town: 'l1', blurb: 'Lantern-light magic. Medium range, homing bolts, blinks short distances.' },
  ranger: { name: 'Ranger', main: 'dex', sec: 'str', hp: [11, 14], mp: [5, 8], basic: 'arrow', reach: 105, town: 'h1', blurb: 'Bow and arrow. Longest range, leaps away from danger.' },
  shade: { name: 'Shade', main: 'luk', sec: 'dex', hp: [11, 14], mp: [5, 8], basic: 'knife', reach: 80, town: 's1', blurb: 'Thrown knives. Fast, critical hits, double jump.' }
};
const STAT_NAMES = { mig: 'Might', vig: 'Vigour', foc: 'Focus', fin: 'Finesse' };
const STAT_KEYS = ['mig', 'vig', 'foc', 'fin'];
// every stat helps every weapon
const STAT_FX = { vigHP: 6, vigDef: 0.2, vigRegen: 0.02, focMP: 4, focRegen: 0.02, focCast: 0.1, focCastMax: 40, finCrit: 0.15, finCritDmg: 0.3, finAcc: 0.25, finPerSpeed: 25 };
function statEffect(k, n) {
  if (k === 'mig') return 'Damage with every weapon (power ' + ((8 * S.lvl + 3 * n) / 100).toFixed(2) + ')';
  if (k === 'vig') return '+' + Math.floor(n * STAT_FX.vigHP) + ' max HP, +' + (n * STAT_FX.vigDef).toFixed(1) + ' defence, +' + (n * STAT_FX.vigRegen).toFixed(2) + ' HP per second';
  if (k === 'foc') return '+' + Math.floor(n * STAT_FX.focMP) + ' max MP, +' + (n * STAT_FX.focRegen).toFixed(2) + ' MP per second, heavy skills ' + Math.min(STAT_FX.focCastMax, n * STAT_FX.focCast).toFixed(1) + '% faster';
  return '+' + (n * STAT_FX.finCrit).toFixed(1) + '% critical chance, +' + (n * STAT_FX.finCritDmg).toFixed(0) + '% critical damage, +' + (n * STAT_FX.finAcc).toFixed(0) + ' accuracy, +' + Math.floor(n / STAT_FX.finPerSpeed) + ' speed';
}

// lv is the skill's level (1..max). Numbers are written to be readable on a tooltip.
const SKILLS = {
  power_swing: { cls: 'castaway', name: 'Power Swing', kind: 'attack', max: 10, unlock: 3, mp: lv => 6 + Math.floor(lv / 3),
    mult: lv => 2 + 0.065 * lv, targets: () => 3, reach: 44, desc: lv => `A wide swing that hits up to 3 enemies for ${pc(2 + 0.065 * lv)} damage.` },
  // Vanguard
  cleave: { cls: 'vanguard', name: 'Cleave', kind: 'attack', max: 10, unlock: 8, mp: lv => 4 + Math.floor(lv / 3), cd: 0.1,
    mult: lv => 2.25 + 0.13 * lv, targets: () => 3, reach: 42, desc: lv => `Hit up to 3 enemies in front for ${pc(2.25 + 0.13 * lv)} damage.` },
  charge: { cls: 'vanguard', name: 'Bulwark Charge', kind: 'move', max: 10, unlock: 8, mp: () => 8, cd: lv => 3 - lv * 0.1,
    mult: lv => 1.9 + 0.104 * lv, targets: () => 4, dist: lv => 60 + lv * 3, desc: lv => `Dash ${60 + lv * 3}px forward, hitting up to 4 enemies for ${pc(1.9 + 0.104 * lv)} and knocking them back.` },
  iron_skin: { cls: 'vanguard', name: 'Iron Skin', kind: 'buff', max: 10, unlock: 8, mp: () => 10, cd: 1,
    dur: lv => 60 + 6 * lv, desc: lv => `Defence +${5 + 2 * lv} for ${60 + 6 * lv} seconds.` },
  toughness: { cls: 'vanguard', name: 'Toughness', kind: 'passive', max: 10, unlock: 8, desc: lv => `Maximum HP +${4 * lv}%.` },
  ground_slam: { cls: 'vanguard', name: 'Ground Slam', kind: 'attack', max: 10, unlock: 20, mp: lv => 14 + lv, cd: 1.8,
    mult: lv => 2.9 + 0.195 * lv, targets: () => 6, reach: 64, around: true, desc: lv => `Slam the ground, hitting up to 6 enemies on both sides for ${pc(2.9 + 0.195 * lv)}.` },
  // Arcanist
  ember_bolt: { cls: 'arcanist', name: 'Ember Bolt', kind: 'attack', max: 10, unlock: 8, mp: lv => 5 + Math.floor(lv / 3), cd: 0.1,
    mult: lv => 2.55 + 0.195 * lv, desc: lv => `A homing bolt of lantern fire for ${pc(2.55 + 0.195 * lv)} damage.` },
  blink: { cls: 'arcanist', name: 'Blink', kind: 'move', max: 10, unlock: 8, mp: lv => 8 - Math.floor(lv / 3), cd: lv => 1.2 - lv * 0.05,
    dist: lv => 60 + 4 * lv, desc: lv => `Teleport ${60 + 4 * lv}px in the direction you face. Works in the air.` },
  mana_ward: { cls: 'arcanist', name: 'Mana Ward', kind: 'buff', max: 10, unlock: 8, mp: () => 12, cd: 1,
    dur: lv => 120, desc: lv => `For 120 seconds, ${30 + 3 * lv}% of damage taken comes off MP instead of HP.` },
  deep_well: { cls: 'arcanist', name: 'Deep Well', kind: 'passive', max: 10, unlock: 8, desc: lv => `Maximum MP +${3 * lv}%, MP recovery +${(0.15 * lv).toFixed(2)} per second.` },
  chain_spark: { cls: 'arcanist', name: 'Chain Spark', kind: 'attack', max: 10, unlock: 20, mp: lv => 12 + lv, cd: 0.6,
    mult: lv => 2.1 + 0.156 * lv, targets: lv => 3 + Math.floor(lv / 4), desc: lv => `A spark that jumps between up to ${3 + Math.floor(lv / 4)} enemies for ${pc(2.1 + 0.156 * lv)} each.` },
  // Ranger
  twin_shot: { cls: 'ranger', name: 'Twin Shot', kind: 'attack', max: 10, unlock: 8, mp: lv => 4 + Math.floor(lv / 3), cd: 0.1,
    mult: lv => 1.6 + 0.104 * lv, desc: lv => `Fire two arrows, each for ${pc(1.6 + 0.104 * lv)} damage.` },
  vault: { cls: 'ranger', name: 'Vault', kind: 'move', max: 10, unlock: 8, mp: () => 5, cd: lv => 1.6 - lv * 0.05,
    dist: lv => 55 + 3 * lv, desc: lv => `Backflip ${55 + 3 * lv}px away while still facing forward.` },
  steady_aim: { cls: 'ranger', name: 'Steady Aim', kind: 'buff', max: 10, unlock: 8, mp: () => 10, cd: 1,
    dur: lv => 90, desc: lv => `Critical chance +${10 + 2 * lv}% for 90 seconds.` },
  bow_mastery: { cls: 'ranger', name: 'Bow Mastery', kind: 'passive', max: 10, unlock: 8, desc: lv => `Damage +${3 * lv}%, and fewer misses against stronger monsters.` },
  arrow_rain: { cls: 'ranger', name: 'Arrow Rain', kind: 'attack', max: 10, unlock: 20, mp: lv => 14 + lv, cd: 1.8,
    mult: lv => 2.4 + 0.156 * lv, targets: () => 6, reach: 45, desc: lv => `Arrows fall on a patch in front of you, hitting up to 6 enemies for ${pc(2.4 + 0.156 * lv)}.` },
  // Shade
  fan_of_knives: { cls: 'shade', name: 'Fan of Knives', kind: 'attack', max: 10, unlock: 8, mp: lv => 5 + Math.floor(lv / 3), cd: 0.1,
    mult: lv => 1.45 + 0.091 * lv, desc: lv => `Throw three knives in parallel lines, each for ${pc(1.45 + 0.091 * lv)}.` },
  shadow_hop: { cls: 'shade', name: 'Shadow Hop', kind: 'passive', max: 10, unlock: 8, desc: lv => `Press jump in mid-air to jump again, carrying you ${30 + 4 * lv}px further.` },
  smoke_step: { cls: 'shade', name: 'Smoke Step', kind: 'buff', max: 10, unlock: 8, mp: () => 10, cd: 1,
    dur: lv => 90, desc: lv => `${10 + 2 * lv}% chance to dodge attacks for 90 seconds.` },
  keen_edge: { cls: 'shade', name: 'Keen Edge', kind: 'passive', max: 10, unlock: 8, desc: lv => `Critical chance +${lv}%, critical damage +${10 * lv}%.` },
  mark: { cls: 'shade', name: 'Mark for Death', kind: 'attack', max: 10, unlock: 20, mp: () => 8, cd: 2,
    mult: lv => 1.0, desc: lv => `Mark the nearest enemy: it takes ${20 + 3 * lv}% more damage for 20 seconds.` }
};
function pc(x) { return Math.round(x * 100) + '%'; }
const skillsOf = cls => BOOKS.slice();
const skillsOfOld = cls => Object.keys(SKILLS).filter(k => SKILLS[k].cls === 'castaway').concat(cls === 'castaway' ? [] : Object.keys(SKILLS).filter(k => SKILLS[k].cls === cls || (S && S.spec && SKILLS[k].cls === S.spec)));
