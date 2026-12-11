// =====================================================================
//  data: items, equipment, monsters
// =====================================================================

// ---------------------------------------------------------------- consumables, scrolls, materials, quest items
const ITEMS = {
  red_potion: { name: 'Red Potion', type: 'use', icon: 'potion', col: '#e43b44', heal: 50, price: 25, desc: 'Restores 50 HP.' },
  orange_potion: { name: 'Orange Potion', type: 'use', icon: 'potion', col: '#ef7d57', heal: 150, price: 70, desc: 'Restores 150 HP.' },
  white_potion: { name: 'White Potion', type: 'use', icon: 'potion', col: '#f4f4f4', heal: 300, price: 150, desc: 'Restores 300 HP.' },
  blue_potion: { name: 'Blue Potion', type: 'use', icon: 'potion', col: '#41a6f6', mp: 60, price: 40, desc: 'Restores 60 MP.' },
  mana_draught: { name: 'Mana Draught', type: 'use', icon: 'potion', col: '#5f3c8a', mp: 150, price: 110, desc: 'Restores 150 MP.' },
  lantern_tonic: { name: 'Lantern Tonic', type: 'use', icon: 'potion', col: '#ffcd75', healPct: 0.5, mpPct: 0.5, price: 300, desc: 'Restores half your HP and MP.' },
  return_wick: { name: 'Return Wick', type: 'use', icon: 'oil', col: '#ffcd75', recall: true, price: 60, desc: 'Burn it to return to the last town you rested in.' },
  scroll_steady: { name: 'Steady Inscription', type: 'use', icon: 'scroll', col: '#38b764', scroll: { chance: 1, bonus: 1, hp: 15 }, price: 150, desc: 'Always works. Weapon or gloves: +1 attack. Other gear: +15 max HP. Uses one upgrade slot.' },
  scroll_bold: { name: 'Bold Inscription', type: 'use', icon: 'scroll', col: '#41a6f6', scroll: { chance: 0.6, bonus: 2, hp: 35, extra: 1 }, price: 500, desc: '60% chance. Weapon or gloves: +2 attack. Other gear: +35 max HP. Either way +1 main stat. Uses one upgrade slot even if it fails.' },
  scroll_reckless: { name: 'Reckless Inscription', type: 'use', icon: 'scroll', col: '#e43b44', scroll: { chance: 0.1, bonus: 7, hp: 125, extra: 3 }, price: 1500, desc: '10% chance. Weapon or gloves: +7 attack. Other gear: +125 max HP. Either way +3 main stat. Uses one upgrade slot even if it fails; never destroys the item.' },
  clean_slate: { name: 'Clean Slate', type: 'use', icon: 'scroll', col: '#f4f4f4', slate: true, price: 2000, desc: 'Restores one used upgrade slot.' },
  // materials (monster drops)
  slime_gel: { name: 'Slime Gel', type: 'etc', icon: 'gel', col: '#41a6f6', price: 4 },
  seed_husk: { name: 'Seed Husk', type: 'etc', icon: 'gel', col: '#ffcd75', price: 6 },
  crab_claw: { name: 'Crab Claw', type: 'etc', icon: 'claw', col: '#ef7d57', price: 9 },
  shroom_cap: { name: 'Shroom Cap', type: 'etc', icon: 'cap', col: '#e43b44', price: 10 },
  boar_tusk: { name: 'Boar Tusk', type: 'etc', icon: 'tusk', col: '#f4f4f4', price: 16 },
  beetle_shell: { name: 'Rust Shell', type: 'etc', icon: 'shell', col: '#b86a3a', price: 12 },
  golem_core: { name: 'Pebble Core', type: 'etc', icon: 'core', col: '#ffcd75', price: 22 },
  ember_shell: { name: 'Ember Shell', type: 'etc', icon: 'shell', col: '#e43b44', price: 24 },
  wisp_essence: { name: 'Wisp Essence', type: 'etc', icon: 'spark', col: '#73eff7', price: 11 },
  torn_page: { name: 'Torn Page', type: 'etc', icon: 'page', col: '#f4f4f4', price: 18 },
  moon_dust: { name: 'Moon Dust', type: 'etc', icon: 'spark', col: '#94b0c2', price: 26 },
  rat_tail: { name: 'Rat Tail', type: 'etc', icon: 'tail', col: '#ff77a8', price: 10 },
  bilge_claw: { name: 'Bilge Claw', type: 'etc', icon: 'claw', col: '#94b0c2', price: 14 },
  barnacle: { name: 'Barnacle Plate', type: 'etc', icon: 'shell', col: '#257179', price: 22 },
  brine_tail: { name: 'Brine Tail', type: 'etc', icon: 'tail', col: '#38b764', price: 17 },
  moth_wing: { name: 'Lantern Wing', type: 'etc', icon: 'wing', col: '#ffcd75', price: 28 },
  thorn_barb: { name: 'Thorn Barb', type: 'etc', icon: 'thorn', col: '#e43b44', price: 28 },
  pond_gel: { name: 'Pond Gel', type: 'etc', icon: 'gel', col: '#38b764', price: 19 },
  spore_sac: { name: 'Spore Sac', type: 'etc', icon: 'cap', col: '#5f3c8a', price: 21 },
  root_knot: { name: 'Root Knot', type: 'etc', icon: 'core', col: '#8f563b', price: 20 },
  hush_ash: { name: 'Hush Ash', type: 'etc', icon: 'spark', col: '#566c86', price: 30 },
  bark_plate: { name: 'Bark Plate', type: 'etc', icon: 'shell', col: '#5d3a26', price: 32 },
  // quest items (no sale value, never dropped outside their quest)
  q_lamp_oil: { name: 'Jar of Lamp Oil', type: 'etc', icon: 'oil', col: '#ffcd75', quest: true },
  q_letter: { name: 'Sealed Letter', type: 'etc', icon: 'page', col: '#ffcd75', quest: true },
  q_mossback_shard: { name: 'Hush Crystal Shard', type: 'etc', icon: 'spark', col: '#94b0c2', quest: true },
  q_guild_seal: { name: 'Guild Seal', type: 'etc', icon: 'core', col: '#ffcd75', quest: true },
  q_wick_bundle: { name: 'Bundle of Wicks', type: 'etc', icon: 'oil', col: '#f4f4f4', quest: true }
};

// ---------------------------------------------------------------- equipment
const EQUIP = {};
function eq(id, o) { EQUIP[id] = Object.assign({ type: 'equip', slots: o.slot === 'weapon' ? 7 : 5 }, o); }
eq('driftwood_stick', { name: 'Driftwood Stick', slot: 'weapon', cls: null, lvl: 0, att: 15, icon: 'stick', price: 10 });
eq('ash_cudgel', { name: 'Ash Cudgel', slot: 'weapon', cls: null, lvl: 5, att: 24, icon: 'stick', price: 160, desc: 'Any class can swing it.' });
const WEAPON_LINES = {
  vanguard: { icon: 'sword', col: '#c9ccd6', names: ['Iron Shortsword', 'Cliffsteel Blade', 'Emberforged Sword', 'Gatebreaker'] },
  arcanist: { icon: 'staff', col: '#73eff7', names: ['Willow Staff', 'Lakeglass Staff', 'Spire Staff', 'Rootheart Staff'] },
  ranger: { icon: 'bow', col: '#8f563b', names: ['Hunting Bow', 'Yew Longbow', 'Hollowheart Bow', 'Wardenstring'] },
  shade: { icon: 'knife', col: '#a0a7b8', names: ['Throwing Knives', 'Saltsteel Knives', 'Ghostglass Knives', 'Gatefang Knives'] }
};
for (const cls in WEAPON_LINES) {
  const L = WEAPON_LINES[cls];
  [[8, 30, 400], [15, 40, 1100], [20, 52, 2600], [20, 58, 0]].forEach(([lvl, att, price], i) => {
    eq(cls + '_w' + i, { name: L.names[i], slot: 'weapon', cls, lvl, att, icon: L.icon, col: i === 3 ? '#ffcd75' : L.col, price, rare: i === 3 });
  });
}
const ARMOUR_TIERS = [
  { lvl: 0, tag: 'Castaway', col: '#94b0c2' }, { lvl: 5, tag: 'Driftwood', col: '#c28569' },
  { lvl: 10, tag: 'Thornmere', col: '#38b764' }, { lvl: 15, tag: 'Wayfarer', col: '#41a6f6' },
  { lvl: 20, tag: 'Lamplighter', col: '#ffcd75' }
];
const ARMOUR_SLOTS = {
  hat: { names: 'Cap', def: [1, 4, 8, 12, 17], icon: 'hat' },
  top: { names: 'Coat', def: [2, 6, 11, 16, 22], icon: 'top' },
  bottom: { names: 'Trousers', def: [1, 5, 9, 13, 18], icon: 'bottom' },
  shoes: { names: 'Boots', def: [1, 3, 6, 9, 12], icon: 'shoes', speed: [0, 1, 2, 3, 4] },
  gloves: { names: 'Gloves', def: [0, 2, 5, 8, 11], icon: 'gloves', att: [0, 1, 2, 3, 4] }
};
ARMOUR_TIERS.forEach((t, ti) => {
  for (const slot in ARMOUR_SLOTS) {
    const S_ = ARMOUR_SLOTS[slot];
    eq(slot + '_' + ti, { name: t.tag + ' ' + S_.names, slot, cls: null, lvl: t.lvl, def: S_.def[ti], att: S_.att ? S_.att[ti] : 0, speed: S_.speed ? S_.speed[ti] : 0, icon: S_.icon, col: t.col, price: [5, 60, 260, 700, 1500][ti] * (slot === 'top' ? 1.5 : 1) });
  }
});
eq('mossback_top', { name: 'Mossback Shell Coat', slot: 'top', cls: null, lvl: 15, def: 21, hp: 60, icon: 'top', col: '#4a8a3c', price: 0, rare: true });
eq('mossback_cap', { name: 'Mossback Cap', slot: 'hat', cls: null, lvl: 15, def: 15, hp: 30, icon: 'hat', col: '#e43b44', price: 0, rare: true });
eq('kingcap_hat', { name: 'King Cap\'s Crown', slot: 'hat', cls: null, lvl: 10, def: 10, crit: 3, icon: 'hat', col: '#ffcd75', price: 0, rare: true });
eq('ironshell_gloves', { name: 'Ironshell Gauntlets', slot: 'gloves', cls: null, lvl: 12, def: 8, att: 4, icon: 'gloves', col: '#a0a7b8', price: 0, rare: true });
eq('inkwell_cap', { name: 'Inkwell Hood', slot: 'hat', cls: null, lvl: 14, def: 11, mp: 50, icon: 'hat', col: '#333c57', price: 0, rare: true });
eq('whiskers_boots', { name: 'Captain\'s Boots', slot: 'shoes', cls: null, lvl: 14, def: 9, speed: 6, icon: 'shoes', col: '#e43b44', price: 0, rare: true });
eq('bertha_ring', { name: 'Bertha\'s Bouncy Boots', slot: 'shoes', cls: null, lvl: 5, def: 4, speed: 5, jump: 6, icon: 'shoes', col: '#ff77a8', price: 0, rare: true });
eq('matron_gloves', { name: 'Thornweave Gloves', slot: 'gloves', cls: null, lvl: 18, def: 10, att: 6, icon: 'gloves', col: '#257179', price: 0, rare: true });
eq('warden_hat', { name: 'Warden\'s Visor', slot: 'hat', cls: null, lvl: 20, def: 20, hp: 80, icon: 'hat', col: '#c79a4a', price: 0, rare: true });
const SLOT_ORDER = ['weapon', 'hat', 'top', 'bottom', 'shoes', 'gloves', 'relic'];
const SLOT_NAMES = { weapon: 'Weapon', hat: 'Hat', top: 'Top', bottom: 'Bottom', shoes: 'Shoes', gloves: 'Gloves', relic: 'Relic' };
// tuning: dense maps, lean drops
const SPAWN_MULT = 3;          // three times as many monsters per map
const DROP_MULT = 1 / 3;       // coins, materials, potions and scrolls drop a third as often
const XP_MULT = 1 / 3;         // each kill is worth a third as much EXP
const EQUIP_DROP = 0.004;      // about 1 kill in 250 drops a piece of equipment
const RELIC_DROP = 1 / 10000;  // each monster's ultra-rare relic
const idef = id => ITEMS[id] || EQUIP[id];

// ---------------------------------------------------------------- monsters
// hp and damage come from level, so every area keeps the same feel: about three basic hits to kill
const weaponAtLevel = L => L < 5 ? 15 : L < 10 ? 24 : L < 15 ? 30 : L < 20 ? 40 : L < 25 ? 52 : L < 30 ? 64 : L < 35 ? 78 : L < 40 ? 92 : 106;
// Damage from stats: a base that grows with level, plus 3 x main stat and 1 x secondary.
// The level base means moving points out of your main stat costs less damage than it used to.
// power from level and Might (the second argument); the third is ignored, kept so old callers still work
const statPower = (L, might) => (8 * L + 3 * might) / 100;
function basicHitAt(L) { return 0.9 * weaponAtLevel(L) * statPower(L, 12 + 4 * (L - 1)); }
// 4.5 basic hits: a basic attack is the fallback, skills are the main way to fight (MapleStory-style)
// Basic hits to kill a monster, set so a job's typical main attack (the median, counting every line of a volley)
// kills in about 1.9 casts at rank 1 when the job starts and 1.6 casts at rank 10 when it ends: the 1.5-2 cast band.
// First job: median 262% -> 391%. Second job: 404% -> 573%. Past 58 the curve keeps the second job's slope;
// third- and fourth-job skills are to be built to fit it (rank 1 about HTK/1.9, rank 10 about HTK/1.6).
// smooth since the beta: no job jumps, so monster HP rises steadily (classless plan, 'The HP curve gets smoother')
const HTK_POINTS = [[1, 4.5], [40, 7.5], [60, 9], [84, 10.5], [100, 11.4]];
function HITS_TO_KILL(L) {
  const P_ = HTK_POINTS; if (L <= P_[0][0]) return P_[0][1];
  for (let i = 1; i < P_.length; i++) if (L <= P_[i][0]) { const [a, va] = P_[i - 1], [b, vb] = P_[i]; return va + (vb - va) * (L - a) / (b - a); }
  return P_[P_.length - 1][1];
}
const mobHP = L => Math.round(HITS_TO_KILL(L) * basicHitAt(L));
const mobDMG = L => Math.round(4 + 1.6 * L);
const mobXP = L => Math.round(3 + 1.6 * Math.pow(L, 1.35));
const MON = {};
function mon(id, o) {
  MON[id] = Object.assign({ id, ai: 'wander', speed: 26, hpMult: 1, dmgMult: 1, xpMult: 1, scale: 1, def: 0, drops: [], family: id, coins: [1, 2] }, o);
  makeMonster(id, o.base, o.pal, o.look);
  const t = monTex[id].frames[0];
  MON[id].w = Math.round(t.width * (o.scale || 1) * 0.85); MON[id].h = Math.round(t.height * (o.scale || 1) * 0.9);
}
// Driftwood Isle
mon('slime', { name: 'Puddle Slime', base: 'slime', lvl: 2, speed: 22, drops: [['slime_gel', 0.55]], glow: 0x41a6f6 });
mon('sprout', { name: 'Sproutling', base: 'sprout', lvl: 4, speed: 30, drops: [['seed_husk', 0.5]] });
mon('crab', { name: 'Driftcrab', base: 'crab', lvl: 6, ai: 'charge', speed: 26, def: 1, drops: [['crab_claw', 0.5]] });
mon('bertha', { name: 'Big Bertha', base: 'slime', pal: { C: '#ff77a8', G: '#b13e53' }, lvl: 7, scale: 2, hpMult: 10, xpMult: 6, speed: 16, rare: 'driftwood', coins: [8, 8], drops: [['red_potion', 1], ['bertha_ring', 0.25], ['scroll_steady', 0.5]], glow: 0xff77a8 });
// Thornmere meadows and Hollowbough
mon('cap', { name: 'Cap Shroom', base: 'cap', lvl: 9, ai: 'hop', speed: 30, drops: [['shroom_cap', 0.5]] });
mon('boar', { name: 'Bristleboar', base: 'boar', lvl: 13, ai: 'charge', speed: 30, def: 2, drops: [['boar_tusk', 0.45]] });
mon('mossboar', { name: 'Mossback Boar', base: 'boar', pal: { N: '#3f6b3a', n: '#5d8a4a' }, lvl: 15, ai: 'charge', speed: 32, def: 3, drops: [['boar_tusk', 0.5]], family: 'boar' });
mon('elder_sprout', { name: 'Elder Sproutling', base: 'sprout', pal: { y: '#c28569', n: '#5d3a26', g: '#257179', l: '#38b764' }, lvl: 14, speed: 34, scale: 1.2, drops: [['seed_husk', 0.6]], family: 'sprout' });
mon('kingcap', { name: 'King Cap', base: 'cap', pal: { R: '#ffcd75', w: '#f4f4f4' }, lvl: 14, ai: 'hop', scale: 2.2, hpMult: 12, xpMult: 6, rare: 'hollowbough', coins: [10, 10], drops: [['kingcap_hat', 0.3], ['scroll_bold', 0.3], ['orange_potion', 1]] });
// Cindercrag
mon('beetle', { name: 'Rustbeetle', base: 'beetle', lvl: 11, speed: 24, def: 3, drops: [['beetle_shell', 0.5]] });
mon('golem', { name: 'Pebble Golem', base: 'golem', lvl: 17, speed: 16, hpMult: 1.5, dmgMult: 1.2, def: 4, xpMult: 1.4, drops: [['golem_core', 0.45]] });
mon('ember_beetle', { name: 'Ember Beetle', base: 'beetle', pal: { o: '#e43b44', O: '#ffcd75' }, lvl: 18, speed: 30, def: 4, drops: [['ember_shell', 0.45]], family: 'beetle', glow: 0xef7d57 });
mon('ironshell', { name: 'Old Ironshell', base: 'beetle', pal: { o: '#a0a7b8', O: '#566c86' }, lvl: 15, scale: 2.4, hpMult: 12, xpMult: 6, def: 8, speed: 14, rare: 'cindercrag', coins: [10, 10], drops: [['ironshell_gloves', 0.3], ['scroll_bold', 0.3], ['orange_potion', 1]] });
// Lumen Spire
mon('wisp', { name: 'Wispling', base: 'wisp', lvl: 10, ai: 'float', speed: 22, drops: [['wisp_essence', 0.5]], glow: 0x73eff7 });
mon('page', { name: 'Ink Page', base: 'page', lvl: 15, ai: 'shoot', speed: 0, shot: { speed: 90, col: 0x333c57, every: 2.4, range: 150 }, drops: [['torn_page', 0.5]] });
mon('moonmoth', { name: 'Moonmoth', base: 'moth', pal: { y: '#94b0c2', Y: '#f4f4f4' }, lvl: 18, ai: 'float', speed: 30, drops: [['moon_dust', 0.45]], family: 'moth', glow: 0xb8d0ff });
mon('inkwell', { name: 'Inkwell Tome', base: 'page', pal: { w: '#333c57', E: '#e43b44' }, lvl: 16, ai: 'shoot', scale: 2, hpMult: 12, xpMult: 6, rare: 'lumen', coins: [10, 10], shot: { speed: 100, col: 0xe43b44, every: 1.6, range: 200, spread: 3 }, drops: [['inkwell_cap', 0.3], ['scroll_bold', 0.3], ['mana_draught', 1]] });
// Saltmarrow
mon('rat', { name: 'Dock Rat', base: 'rat', lvl: 10, speed: 40, drops: [['rat_tail', 0.5]] });
mon('bilgecrab', { name: 'Bilge Crab', base: 'crab', pal: { o: '#94b0c2', O: '#566c86' }, lvl: 12, ai: 'charge', speed: 28, def: 3, drops: [['bilge_claw', 0.5]], family: 'crab' });
mon('brinerat', { name: 'Brine Rat', base: 'rat', pal: { v: '#38b764', P: '#257179' }, lvl: 15, speed: 46, drops: [['brine_tail', 0.45]], family: 'rat' });
mon('brute', { name: 'Barnacle Brute', base: 'crab', pal: { o: '#257179', O: '#1d3f4a', w: '#ffcd75' }, lvl: 17, ai: 'charge', scale: 1.5, speed: 26, hpMult: 1.6, dmgMult: 1.3, xpMult: 1.5, def: 5, drops: [['barnacle', 0.45]] });
mon('whiskers', { name: 'Captain Whiskers', base: 'rat', pal: { v: '#5d3a26', P: '#e43b44' }, lvl: 16, scale: 2.6, hpMult: 12, xpMult: 6, speed: 34, rare: 'saltmarrow', coins: [10, 10], drops: [['whiskers_boots', 0.3], ['scroll_bold', 0.3], ['orange_potion', 1]] });
// Kettle Cross outskirts
mon('moth', { name: 'Lantern Moth', base: 'moth', lvl: 19, ai: 'float', speed: 30, drops: [['moth_wing', 0.45]], glow: 0xffcd75 });
mon('thornling', { name: 'Thornling', base: 'thorn', lvl: 20, ai: 'shoot', shot: { speed: 110, col: 0x38b764, every: 2.2, range: 170 }, def: 3, drops: [['thorn_barb', 0.45]] });
mon('matron', { name: 'Thorn Matron', base: 'thorn', pal: { g: '#b13e53', G: '#5d3a26' }, lvl: 20, ai: 'shoot', scale: 2.2, hpMult: 12, xpMult: 6, rare: 'outskirts', coins: [12, 12], shot: { speed: 120, col: 0xe43b44, every: 1.4, range: 220, spread: 3 }, drops: [['matron_gloves', 0.3], ['scroll_bold', 0.4], ['white_potion', 1]] });
// Hollow Pond
mon('pondslime', { name: 'Pond Slime', base: 'slime', pal: { C: '#38b764', G: '#257179' }, lvl: 15, speed: 24, drops: [['pond_gel', 0.5]], family: 'slime', glow: 0x38b764 });
mon('sporecap', { name: 'Spore Cap', base: 'cap', pal: { R: '#5f3c8a', w: '#ff77a8' }, lvl: 16, ai: 'hop', speed: 32, drops: [['spore_sac', 0.5]], family: 'cap', glow: 0xb26ef0 });
mon('rootimp', { name: 'Root Imp', base: 'sprout', pal: { y: '#8f563b', n: '#3b2a20', g: '#5d3a26', l: '#8f563b' }, lvl: 16, speed: 36, drops: [['root_knot', 0.45]], family: 'sprout' });
// Labyrinth of Roots
mon('crawler', { name: 'Root Crawler', base: 'beetle', pal: { o: '#5d3a26', O: '#38b764' }, lvl: 20, speed: 30, def: 5, drops: [['root_knot', 0.5]], family: 'beetle' });
mon('hushwisp', { name: 'Hush Wisp', base: 'wisp', pal: { c: '#94b0c2', w: '#f4f4f4' }, lvl: 21, ai: 'float', speed: 30, drops: [['hush_ash', 0.45]], family: 'wisp', glow: 0x94b0c2 });
mon('rootknight', { name: 'Root Knight', base: 'golem', pal: { a: '#5d3a26', A: '#3b2a20', y: '#ffcd75' }, lvl: 21, speed: 18, hpMult: 1.6, dmgMult: 1.3, xpMult: 1.5, def: 7, drops: [['bark_plate', 0.45]], family: 'golem' });
// bosses
mon('mossback', { name: 'Old Mossback', base: 'slime', lvl: 16, boss: 'mossback', hpMult: 46, dmgMult: 1.4, xpMult: 40, def: 6, coins: [30, 30], drops: [['mossback_top', 0.6], ['mossback_cap', 0.6], ['scroll_bold', 1], ['orange_potion', 1], ['orange_potion', 1]] });
mon('gatewarden', { name: 'The Gatewarden', base: 'golem', lvl: 21, boss: 'gatewarden', hpMult: 56, dmgMult: 1.5, xpMult: 60, def: 9, coins: [40, 40], drops: [['warden_hat', 0.7], ['scroll_reckless', 0.5], ['clean_slate', 0.5], ['white_potion', 1]] });
MON.mossback.w = 90; MON.mossback.h = 48; MON.gatewarden.w = 34; MON.gatewarden.h = 58;

// ultra-rare relics: a tiny version of the monster that rides on your head. Equipment and cosmetic in one.
for (const id in MON) {
  const d = MON[id]; if (d.boss || d.rare) continue;
  eq('relic_' + id, { name: 'Little ' + d.name, slot: 'relic', cls: null, lvl: Math.max(1, d.lvl - 2), att: 1 + Math.floor(d.lvl / 6), def: 2 + Math.floor(d.lvl / 3), hp: d.lvl * 5, mainStat: 2 + Math.floor(d.lvl / 4), icon: 'mon:' + id, slots: 3, relic: true, rare: true, price: 0,
    desc: 'Ultra rare. A tiny ' + d.name + ' rides on your head.' });
}
