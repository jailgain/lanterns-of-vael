// =====================================================================
//  floor 2, second half: the Gloaming (levels 30-40)
//  The Long Descent, Mirefold and the Mire, the Weeping Caves and Mother Gloam,
//  the Ashen Orchard and the Cinder Stag, Deep Gloamwood and Wren,
//  the Sunken Belfry and the Bellwether. Coloured flames.
// =====================================================================
THEMES.mire = Object.assign({}, THEMES.gloam, { decor: 'thorns', sky: [[0, '#050a0c'], [0.5, '#0c1c1e'], [1, '#1e3a36']], ambient: 0x121c1e, mist: 0x70a090,
  far: { body: '#10201e', cap: '#142a26', rim: '#4a8a7a', haze: 'rgba(40,90,80,0.55)' }, mid: { body: '#081412', cap: '#0c1a18', rim: '#3a7a6a', haze: 'rgba(30,70,60,0.3)' },
  soil: { top: '#4a6a4a', grass: '#2c4a3a', edge: '#1a2a24', dirt: '#2a2a24', deep: '#1e1e1a', speck: '#121410', stone: '#3a4a4a' } });
THEMES.weep = Object.assign({}, THEMES.gloam, { sky: [[0, '#040406'], [1, '#0e0c18']], stars: false, ambient: 0x0e0c16, cave: true, mist: 0x6a6090,
  far: { body: '#0c0a14', cap: '#100e1a', rim: '#3a3460', haze: 'rgba(30,26,60,0.5)' }, mid: { body: '#08060e', cap: '#0a0812', rim: '#2e2a50', haze: 'rgba(20,18,40,0.3)' },
  soil: { top: '#4a4660', grass: '#34304a', edge: '#221e30', dirt: '#26222e', deep: '#1c1824', speck: '#100e16', stone: '#3a3650' }, decor: 'glowshrooms' });
THEMES.ash = Object.assign({}, THEMES.gloam, { decor: 'trees', sky: [[0, '#0a0606'], [0.5, '#2a1414'], [1, '#4a2418']], ambient: 0x1e1412, mist: 0xa08070,
  far: { body: '#241414', cap: '#2e1a18', rim: '#c06040', haze: 'rgba(120,50,30,0.5)' }, mid: { body: '#160c0c', cap: '#1e1010', rim: '#a04a30', haze: 'rgba(90,40,24,0.3)' },
  soil: { top: '#6a5a50', grass: '#4a3e36', edge: '#2e2420', dirt: '#3a2c24', deep: '#2a1e18', speck: '#160e0a', stone: '#5a4a44' } });
THEMES.deep = Object.assign({}, THEMES.gloam, { ambient: 0x0c0e1e, sky: [[0, '#020208'], [0.6, '#0a0e22'], [1, '#141a38']] });
THEMES.belfry = Object.assign({}, THEMES.gloam, { sky: [[0, '#02060a'], [0.5, '#081a24'], [1, '#12303a']], stars: false, ambient: 0x101a20, cave: true, mist: 0x70a0b0, wood: true,
  far: { body: '#0a1a22', cap: '#0e222a', rim: '#4a8aa0', haze: 'rgba(40,90,110,0.5)' }, mid: { body: '#06121a', cap: '#08161e', rim: '#3a7a90', haze: 'rgba(30,70,90,0.3)' },
  soil: { top: '#5a6a6a', grass: '#3a4a4a', edge: '#222e30', dirt: '#2a3234', deep: '#1e2628', speck: '#101618', stone: '#4a5a60' }, decor: 'rocks' });
THEMES.mireTown = Object.assign({}, THEMES.mire, { dark: false, ambient: 0x2a3a3a });

// ---------------------------------------------------------------- items
Object.assign(ITEMS, {
  toad_slick: { name: 'Bog Slick', type: 'etc', icon: 'gel', col: '#4a7a4a', price: 52 },
  leech_oil: { name: 'Leech Oil', type: 'etc', icon: 'oil', col: '#5d3a26', price: 54 },
  reed_wisp: { name: 'Reedwisp', type: 'etc', icon: 'spark', col: '#a7f070', price: 56 },
  lurk_scale: { name: 'Lurk Scale', type: 'etc', icon: 'shell', col: '#2c5a50', price: 58 },
  drip_wing: { name: 'Dripwing', type: 'etc', icon: 'wing', col: '#566c86', price: 58 },
  glow_silk: { name: 'Glow Silk', type: 'etc', icon: 'wing', col: '#d8ff7a', price: 60 },
  cave_shell: { name: 'Caveback Shell', type: 'etc', icon: 'shell', col: '#3a3650', price: 60 },
  cinder: { name: 'Cinder', type: 'etc', icon: 'spark', col: '#ef7d57', price: 62 },
  ash_wood: { name: 'Ashwood', type: 'etc', icon: 'core', col: '#6a5a50', price: 64 },
  ember_feather: { name: 'Ember Feather', type: 'etc', icon: 'wing', col: '#e43b44', price: 66 },
  snuffer_hood: { name: 'Snuffer\'s Hood', type: 'etc', icon: 'hat', col: '#333c57', price: 70 },
  hush_mote: { name: 'Hush Mote', type: 'etc', icon: 'spark', col: '#b9b4cc', price: 70 },
  bell_shard: { name: 'Bell Shard', type: 'etc', icon: 'core', col: '#c79a4a', price: 74 },
  ringer_rope: { name: 'Bell Rope', type: 'etc', icon: 'oil', col: '#8f563b', price: 74 },
  clapper_core: { name: 'Clapper Core', type: 'etc', icon: 'core', col: '#a0a7b8', price: 80 },
  gloam_pearl: { name: 'Gloam Pearl', type: 'etc', icon: 'spark', col: '#b26ef0', price: 300, boss: true, desc: 'From Mother Gloam. Used for the blue flame and level 35 weapons.' },
  stag_ember: { name: 'Stag Ember', type: 'etc', icon: 'spark', col: '#ffcd75', price: 300, boss: true, desc: 'From the Cinder Stag. Used for level 35 armour.' },
  bell_tongue: { name: 'Bellwether\'s Tongue', type: 'etc', icon: 'core', col: '#c79a4a', price: 800, boss: true, desc: 'From the Bellwether. Ranks 8 to 10 of second-job skills.' },
  wrens_pack: { name: 'Abandoned Pack', type: 'etc', icon: 'top', col: '#8f563b', quest: true, desc: 'A lamplighter\'s pack. A name is sewn inside the flap: WREN.' },
  flame_blue: { name: 'Blue Flame', type: 'use', icon: 'spark', col: '#41a6f6', flame: 'blue', price: 0, desc: 'Burn it in your lantern to see hidden doors. Use again to put it out.' },
  flame_green: { name: 'Green Flame', type: 'use', icon: 'spark', col: '#38b764', flame: 'green', price: 0, desc: 'Burn it in your lantern to see the Mire\'s safe ground: bogs no longer drag or hurt you.' },
  flame_violet: { name: 'Violet Flame', type: 'use', icon: 'spark', col: '#b26ef0', flame: 'violet', price: 0, desc: 'Burn it in your lantern to see Wren\'s trail marks in Deep Gloamwood.' }
});

// level 35 (crafted) and level 40 (shop) gear
ARMOUR_TIERS.push({ lvl: 35, tag: 'Mireweave', col: '#2c5a50' }, { lvl: 40, tag: 'Bellbronze', col: '#c79a4a' });
[7, 8].forEach(ti => {
  const t = ARMOUR_TIERS[ti];
  for (const slot in ARMOUR_SLOTS) {
    const S_ = ARMOUR_SLOTS[slot], base = S_.def[4], step = { hat: 5, top: 6, bottom: 5, shoes: 3, gloves: 3 }[slot];
    eq(slot + '_' + ti, { name: t.tag + ' ' + S_.names, slot, cls: null, lvl: t.lvl, def: base + step * (ti - 4), att: S_.att ? 4 + (ti - 4) * 2 : 0, speed: S_.speed ? 4 + (ti - 4) : 0, icon: S_.icon, col: t.col, price: ti === 8 ? 9000 : 0 });
  }
});
const F2B_WEAPONS = { vanguard: ['Mirebrand', 'Bellbronze Greatsword'], arcanist: ['Gloamglass Staff', 'Bellbronze Staff'], ranger: ['Reedstring Bow', 'Bellbronze Bow'], shade: ['Leechfang Knives', 'Bellbronze Knives'] };
for (const c in F2B_WEAPONS) { eq(c + '_w6', { name: F2B_WEAPONS[c][0], slot: 'weapon', cls: c, lvl: 35, att: 92, icon: WEAPON_LINES[c].icon, col: '#2c5a50', price: 0 }); eq(c + '_w7', { name: F2B_WEAPONS[c][1], slot: 'weapon', cls: c, lvl: 40, att: 106, icon: WEAPON_LINES[c].icon, col: '#c79a4a', price: 14000 }); }
eq('bell_hood', { name: 'Bellwether\'s Hood', slot: 'hat', cls: null, lvl: 38, def: 58, hp: 120, mp: 40, icon: 'hat', col: '#c79a4a', price: 0, rare: true });
eq('gloam_mantle', { name: 'Gloam Mantle', slot: 'top', cls: null, lvl: 32, def: 60, hp: 90, icon: 'top', col: '#5f3c8a', price: 0, rare: true });

// ---------------------------------------------------------------- monsters
// traits add a behaviour on top of the usual movement: inhale (dims your light), drainoil, repel (keeps out of
// your light, hits harder in the dark), snuff (puts out lantern posts), follow (a harmless light that tags along)
mon('bogtoad', { name: 'Bogtoad', base: 'slime', pal: { C: '#4a7a4a', G: '#2c4a3a', w: '#ffcd75' }, lvl: 30, ai: 'hop', speed: 30, scale: 1.2, drops: [['toad_slick', 0.5]], trait: 'inhale', family: 'slime' });
mon('lanternleech', { name: 'Lantern Leech', base: 'rat', pal: { P: '#5d3a26', p: '#8f563b', v: '#ffcd75' }, lvl: 31, speed: 34, drops: [['leech_oil', 0.5]], trait: 'drainoil', family: 'rat' });
mon('reedwraith', { name: 'Reedwraith', base: 'wisp', pal: { c: '#a7f070', w: '#1a1c2c' }, lvl: 32, ai: 'float', speed: 34, drops: [['reed_wisp', 0.5]], trait: 'repel', family: 'wisp' });
mon('mirelurk', { name: 'Mirelurk', base: 'boar', pal: { N: '#1a3a3a', n: '#2c5a50', w: '#a7f070' }, lvl: 33, ai: 'lurk', speed: 42, def: 8, drops: [['lurk_scale', 0.5]], family: 'boar' });
mon('dripblind', { name: 'Dripblind', base: 'moth', pal: { y: '#566c86', Y: '#94b0c2', k: '#1a1c2c' }, lvl: 32, ai: 'float', speed: 38, drops: [['drip_wing', 0.5]], family: 'moth' });
mon('glowworm', { name: 'Glowworm', base: 'sprout', pal: { y: '#d8ff7a', n: '#1a1c2c', g: '#a7f070', l: '#f2ffb0' }, lvl: 33, speed: 40, dmgMult: 0, xpMult: 0.3, coins: [0, 0], drops: [['glow_silk', 0.5]], glow: 0xd8ff7a, trait: 'follow', family: 'sprout' });
mon('caveback', { name: 'Caveback', base: 'beetle', pal: { b: '#3a3650', B: '#221e30', y: '#b26ef0' }, lvl: 34, ai: 'charge', speed: 30, def: 10, hpMult: 1.3, drops: [['cave_shell', 0.5]], family: 'beetle' });
mon('cinderling', { name: 'Cinderling', base: 'sprout', pal: { y: '#3a2c24', n: '#1a1c2c', g: '#ef7d57', l: '#ffcd75' }, lvl: 35, speed: 36, drops: [['cinder', 0.5]], glow: 0xff8040, family: 'sprout' });
mon('ashbark', { name: 'Ashbark', base: 'golem', pal: { a: '#4a3e36', A: '#2e2420', y: '#ef7d57' }, lvl: 36, speed: 20, hpMult: 1.5, dmgMult: 1.2, def: 11, drops: [['ash_wood', 0.5]], family: 'golem' });
mon('embercrow', { name: 'Ember Crow', base: 'moth', pal: { y: '#1a1c2c', Y: '#e43b44', k: '#1a1c2c' }, lvl: 36, ai: 'float', speed: 44, drops: [['ember_feather', 0.5]], glow: 0xe43b44, family: 'moth' });
mon('snuffer', { name: 'Snuffer', base: 'person', look: { pal: { h: '#2a2a40', b: '#333c57', B: '#1a1c2c', y: '#b26ef0', p: '#22263a', m: '#333c57', M: '#1a1c2c' }, hat: true }, lvl: 37, speed: 36, def: 9, drops: [['snuffer_hood', 0.5]], trait: 'snuff', family: 'person' });
mon('hushling', { name: 'Hushling', base: 'wisp', pal: { c: '#b9b4cc', w: '#333c57' }, lvl: 37, ai: 'float', speed: 36, drops: [['hush_mote', 0.5]], family: 'wisp' });
mon('bellimp', { name: 'Bell Imp', base: 'cap', pal: { R: '#c79a4a', w: '#1a1c2c', Y: '#8a6a2a' }, lvl: 38, ai: 'hop', speed: 38, def: 10, drops: [['bell_shard', 0.5]], family: 'cap' });
mon('ringer', { name: 'Drowned Ringer', base: 'person', look: { pal: { h: '#566c86', b: '#29366f', B: '#1a1c2c', y: '#73eff7', p: '#1d2a3a' }, robe: true }, lvl: 39, speed: 24, hpMult: 1.4, def: 10, drops: [['ringer_rope', 0.5]], family: 'person' });
mon('clapper', { name: 'Clapper Golem', base: 'golem', pal: { a: '#c79a4a', A: '#8a6a2a', y: '#73eff7' }, lvl: 39, speed: 18, hpMult: 1.8, dmgMult: 1.3, xpMult: 1.5, def: 13, drops: [['clapper_core', 0.5]], family: 'golem' });
// rares
mon('mireking', { name: 'The Mire King', base: 'slime', pal: { C: '#2c5a50', G: '#1a3a3a', w: '#ffcd75' }, lvl: 33, ai: 'hop', scale: 2.6, hpMult: 12, xpMult: 6, speed: 22, def: 10, rare: 'mire', coins: [18, 18], drops: [['starlight_lantern', 0.3], ['scroll_bold', 0.3], ['flame_green', 0.5]] });
mon('emberwidow', { name: 'The Ember Widow', base: 'moth', pal: { y: '#1a1c2c', Y: '#ffcd75', k: '#e43b44' }, lvl: 36, ai: 'float', scale: 2.6, hpMult: 12, xpMult: 6, speed: 30, rare: 'orchard', coins: [20, 20], drops: [['scroll_bold', 0.3], ['scroll_reckless', 0.15], ['lantern_tonic', 1]], glow: 0xffcd75 });
// bosses
mon('mothergloam', { name: 'Mother Gloam', base: 'slime', lvl: 34, boss: 'mothergloam', hpMult: 60, dmgMult: 1.4, xpMult: 60, def: 10, coins: [44, 44], drops: [['gloam_mantle', 0.6], ['scroll_bold', 0.4], ['white_potion', 1]] });
mon('cinderstag', { name: 'The Cinder Stag', base: 'boar', lvl: 37, boss: 'cinderstag', hpMult: 40, dmgMult: 1.4, xpMult: 30, def: 12, coins: [30, 30], drops: [['scroll_steady', 0.6], ['lantern_tonic', 1]] });
mon('bellwether', { name: 'The Bellwether', base: 'golem', lvl: 40, boss: 'bellwether', hpMult: 80, dmgMult: 1.5, xpMult: 90, def: 13, coins: [60, 60], drops: [['bell_hood', 0.7], ['scroll_reckless', 0.3], ['clean_slate', 0.15]] });
MON.mothergloam.w = 84; MON.mothergloam.h = 56; MON.cinderstag.w = 60; MON.cinderstag.h = 52; MON.bellwether.w = 26; MON.bellwether.h = 78;
for (const id of ['bogtoad', 'lanternleech', 'reedwraith', 'mirelurk', 'dripblind', 'glowworm', 'caveback', 'cinderling', 'ashbark', 'embercrow', 'snuffer', 'hushling', 'bellimp', 'ringer', 'clapper']) {
  const d = MON[id];
  eq('relic_' + id, { name: 'Little ' + d.name, slot: 'relic', cls: null, lvl: Math.max(1, d.lvl - 2), att: 1 + Math.floor(d.lvl / 6), def: 2 + Math.floor(d.lvl / 3), hp: d.lvl * 5, mainStat: 2 + Math.floor(d.lvl / 4), icon: 'mon:' + id, slots: 3, relic: true, rare: true, price: 0 });
}

// ---------------------------------------------------------------- maps
const F2B = (o) => Object.assign({ area: 'The Gloaming', floor: 2 }, o);
Object.assign(MAPS, {
  ld: F2B({ name: 'The Long Descent', area: 'The Mire', theme: 'canopy', w: 760, h: 1500, style: 'vertical', tiers: 9, mobs: [['reedwraith', 4], ['bogtoad', 4]], town: 'mf' }),
  mf: F2B({ name: 'Mirefold', area: 'Mirefold', theme: 'mireTown', w: 1300, h: 520, kind: 'town', tiers: 1, wood: true, npcs: [['osric', 300], ['hettie', 560], ['ura', 820], ['mire_cook', 1060]], travel: 680, town: 'mf' }),
  mi1: F2B({ name: 'Mirefold Shallows', area: 'The Mire', theme: 'mire', w: 1500, h: 560, tiers: 2, wood: true, mobs: [['bogtoad', 6], ['lanternleech', 2]], town: 'mf' }),
  mi2: F2B({ name: 'Reedmarsh', area: 'The Mire', theme: 'mire', w: 1500, h: 640, tiers: 3, mobs: [['bogtoad', 4], ['lanternleech', 4]], town: 'mf', bog: true }),
  mi3: F2B({ name: 'The Sinking Walk', area: 'The Mire', theme: 'mire', w: 1600, h: 560, tiers: 2, wood: true, mobs: [['lanternleech', 4], ['reedwraith', 4]], town: 'mf', bog: true }),
  mi4: F2B({ name: 'Foglow Pools', area: 'The Mire', theme: 'mire', w: 1500, h: 640, tiers: 3, mobs: [['reedwraith', 4], ['mirelurk', 4]], town: 'mf', bog: true }),
  mi5: F2B({ name: 'The Drowned Lamps', area: 'The Mire', theme: 'mire', w: 1600, h: 640, tiers: 3, mobs: [['mirelurk', 5], ['lanternleech', 3]], town: 'mf', rare: 'mireking', bog: true }),
  mi6: F2B({ name: 'The Weeping Mouth', area: 'The Mire', theme: 'mire', w: 1400, h: 560, tiers: 2, mobs: [['mirelurk', 4], ['reedwraith', 4]], town: 'mf' }),
  ms: F2B({ name: 'The Sunken Lamp', area: 'The Mire', theme: 'mire', w: 900, h: 480, tiers: 2, mobs: [['glowworm', 6]], town: 'mf', secret: true }),
  wc1: F2B({ name: 'The Dripping Gallery', area: 'Weeping Caves', theme: 'weep', w: 1400, h: 560, tiers: 2, mobs: [['dripblind', 5], ['glowworm', 3]], town: 'mf' }),
  wc2: F2B({ name: 'The Long Dark', area: 'Weeping Caves', theme: 'weep', w: 1700, h: 560, tiers: 2, mobs: [['dripblind', 4], ['caveback', 3], ['glowworm', 2]], town: 'mf' }),
  wc3: F2B({ name: 'Glowworm Grotto', area: 'Weeping Caves', theme: 'weep', w: 1400, h: 720, tiers: 4, mobs: [['glowworm', 5], ['caveback', 4]], town: 'mf' }),
  wc4: F2B({ name: 'Gloam\'s Larder', area: 'Weeping Caves', theme: 'weep', w: 1500, h: 640, tiers: 3, mobs: [['caveback', 5], ['dripblind', 4]], town: 'mf' }),
  wc5: F2B({ name: 'Mother Gloam\'s Pool', area: 'Weeping Caves', theme: 'weep', w: 1000, h: 480, kind: 'boss', boss: 'mothergloam', fixed: 'arena', town: 'mf' }),
  ao1: F2B({ name: 'The Orchard Gate', area: 'The Ashen Orchard', theme: 'ash', w: 1400, h: 560, tiers: 2, mobs: [['cinderling', 6], ['ashbark', 2]], town: 'mf', npcs: [['hesk', 260]] }),
  ao2: F2B({ name: 'Ashrows', area: 'The Ashen Orchard', theme: 'ash', w: 1500, h: 640, tiers: 3, mobs: [['cinderling', 4], ['ashbark', 4]], town: 'mf' }),
  ao3: F2B({ name: 'The Burnt Press', area: 'The Ashen Orchard', theme: 'ash', w: 1500, h: 640, tiers: 3, wood: true, mobs: [['ashbark', 4], ['embercrow', 4]], town: 'mf' }),
  ao4: F2B({ name: 'The Smashed Lamps', area: 'The Ashen Orchard', theme: 'ash', w: 1600, h: 640, tiers: 3, mobs: [['embercrow', 5], ['cinderling', 3]], town: 'mf', rare: 'emberwidow' }),
  ao5: F2B({ name: 'Stag\'s Run', area: 'The Ashen Orchard', theme: 'ash', w: 1800, h: 520, tiers: 1, mobs: [['cinderling', 3]], town: 'mf', fieldBoss: 'cinderstag', lampsEvery: 260 }),
  ao6: F2B({ name: 'Orchard\'s End', area: 'The Ashen Orchard', theme: 'ash', w: 1400, h: 640, tiers: 3, mobs: [['ashbark', 4], ['embercrow', 4]], town: 'mf' }),
  dg1: F2B({ name: 'The Snuffed Trail', area: 'Deep Gloamwood', theme: 'deep', w: 1500, h: 560, tiers: 2, mobs: [['snuffer', 5], ['hushling', 3]], town: 'mf', violet: true }),
  dg2: F2B({ name: 'Hollow Lights', area: 'Deep Gloamwood', theme: 'deep', w: 1500, h: 640, tiers: 3, mobs: [['hushling', 5], ['snuffer', 3]], town: 'mf', violet: true }),
  dg3: F2B({ name: 'Wren\'s Camp', area: 'Deep Gloamwood', theme: 'deep', w: 1200, h: 520, tiers: 1, mobs: [], town: 'mf', npcs: [['wren', 760]], violet: true }),
  dg4: F2B({ name: 'The Quiet', area: 'Deep Gloamwood', theme: 'deep', w: 1600, h: 640, tiers: 3, mobs: [['snuffer', 5], ['hushling', 4]], town: 'mf', violet: true }),
  dg5: F2B({ name: 'The Belfry Approach', area: 'Deep Gloamwood', theme: 'deep', w: 760, h: 1500, style: 'vertical', tiers: 9, mobs: [['hushling', 5], ['snuffer', 3]], town: 'mf' }),
  sb1: F2B({ name: 'The Flooded Nave', area: 'The Sunken Belfry', theme: 'belfry', w: 1500, h: 560, tiers: 2, mobs: [['bellimp', 6], ['ringer', 2]], town: 'mf' }),
  sb2: F2B({ name: 'The Ringing Stair', area: 'The Sunken Belfry', theme: 'belfry', w: 760, h: 1500, style: 'vertical', tiers: 9, mobs: [['bellimp', 4], ['ringer', 4]], town: 'mf' }),
  sb3: F2B({ name: 'Clapper Hall', area: 'The Sunken Belfry', theme: 'belfry', w: 1500, h: 640, tiers: 3, mobs: [['ringer', 4], ['clapper', 4]], town: 'mf' }),
  sb4: F2B({ name: 'The Choir Loft', area: 'The Sunken Belfry', theme: 'belfry', w: 1600, h: 720, tiers: 4, mobs: [['clapper', 4], ['bellimp', 4]], town: 'mf' }),
  sb5: F2B({ name: 'The Bellwether\'s Chamber', area: 'The Sunken Belfry', theme: 'belfry', w: 1100, h: 520, kind: 'boss', boss: 'bellwether', fixed: 'arena', tiers3: true, town: 'mf' }),
  st2: F2B({ name: 'The Second Stair', area: 'The Sunken Belfry', theme: 'belfry', w: 900, h: 480, kind: 'town', tiers: 1, npcs: [['stair2_odile', 380]], town: 'mf' })
});
for (const id in MAPS) MAPS[id].id = id;
TRAVEL_POINTS.push('mf');
LINKS.push(['w4', 'r', 'ld', 'tl'], ['ld', 'l', 'mf', 'l'],
  ['mf', 'r', 'mi1', 'l'], ['mi1', 'r', 'mi2', 'l'], ['mi2', 'r', 'mi3', 'l'], ['mi3', 'r', 'mi4', 'l'], ['mi4', 'r', 'mi5', 'l'], ['mi5', 'r', 'mi6', 'l'],
  ['mi3', 'd@820', 'ms', 'l', 'A door no one can see'],
  ['mi6', 'd@1100', 'wc1', 'l', 'The Weeping Caves'], ['wc1', 'r', 'wc2', 'l'], ['wc2', 'r', 'wc3', 'l'], ['wc3', 'r', 'wc4', 'l'], ['wc4', 'r', 'wc5', 'l'],
  ['mi6', 'r', 'ao1', 'l'], ['ao1', 'r', 'ao2', 'l'], ['ao2', 'r', 'ao3', 'l'], ['ao3', 'r', 'ao4', 'l'], ['ao4', 'r', 'ao5', 'l'], ['ao5', 'r', 'ao6', 'l'],
  ['ao6', 'r', 'dg1', 'l'], ['dg1', 'r', 'dg2', 'l'], ['dg2', 'r', 'dg3', 'l'], ['dg3', 'r', 'dg4', 'l'], ['dg4', 'r', 'dg5', 'l'],
  ['dg5', 'tr', 'sb1', 'l'], ['sb1', 'r', 'sb2', 'l'], ['sb2', 'tr', 'sb3', 'l'], ['sb3', 'r', 'sb4', 'l'], ['sb4', 'r', 'sb5', 'l'], ['sb5', 'r', 'st2', 'l']);
// hidden doors that only a blue flame shows
const HIDDEN_DOORS = { 'mi3>ms': 'blue' };
const portalHidden = p => HIDDEN_DOORS[p.key] && S.flame !== HIDDEN_DOORS[p.key];
Object.assign(GATES, {
  'w4>ld': () => S.spec ? null : 'Wick-mother Aba: "The way down is for those who have chosen their lantern. Pass Mael\'s trial first."',
  'mi6>wc1': () => questActiveOrDone('n11') ? null : 'Osric: "Nobody goes in the Weeping Caves. Nobody comes out."',
  'wc4>wc5': null,
  'mi6>ao1': () => questActiveOrDone('n13') ? null : 'The orchard road is choked with ash. Odile wanted a word before you go further.',
  'dg1>dg2': () => S.flame === 'violet' ? null : 'The trail vanishes in the dark. Something marks the way, but you can\'t see it.',
  'dg2>dg3': () => S.flame === 'violet' ? null : 'The trail vanishes in the dark. Something marks the way, but you can\'t see it.',
  'dg3>dg4': () => questActiveOrDone('n15') ? null : 'Wren is watching you. "Talk to me first."',
  'sb4>sb5': () => questActive('n15') || S.flags.bellwether ? null : 'The Bellwether\'s door is shut.',
  'sb5>st2': () => S.flags.bellwether ? null : 'The Bellwether bars the way up.'
});
Object.assign(F2_POSTS, { mi1: 'post_mi1', mi2: 'post_mi2', mi4: 'post_mi4' });

// ---------------------------------------------------------------- people
Object.assign(NPC_LOOKS, {
  wren: { pal: { h: '#e8e8e8', b: '#333c57', B: '#1a1c2c', y: '#e43b44', p: '#22263a' } },
  osric: { pal: { h: '#94b0c2', b: '#2c5a50', B: '#1a3a3a', y: '#ffcd75', p: '#2a2f42' }, beard: true },
  hesk: { pal: { h: '#e8e8e8', b: '#6a5a50', B: '#3a2c24', y: '#ef7d57', p: '#3a2c24' }, beard: true }
});
for (const k of ['wren', 'osric', 'hesk']) SPR['npc_' + k] = makePerson(NPC_LOOKS[k]).idle;
Object.assign(NPCS, {
  osric: { name: 'Osric', look: 'osric', role: 'Lamp-keeper of Mirefold', craft: 'lanterns', lines: ['Relight them and the bog takes them again by morning. Why bother.'] },
  hettie: { name: 'Hettie', look: 'merchant', role: 'Floating market', shop: ['white_potion', 'mana_draught', 'lantern_oil', 'return_wick', 'orange_potion'], lines: ['Everything floats if you tie it to enough barrels.'] },
  ura: { name: 'Ura', look: 'smith', role: 'Bog-smith', craft: 'forge', shop: ['vanguard_w7', 'arcanist_w7', 'ranger_w7', 'shade_w7', 'hat_8', 'top_8', 'bottom_8', 'shoes_8', 'gloves_8', 'scroll_steady'], lines: ['Mire iron rusts. Bellbronze doesn\'t. Bring me the right bits and I\'ll make you either.'] },
  mire_cook: { name: 'Pip', look: 'baker', role: 'Mirefold kitchen', craft: 'kitchen', lines: ['Bog slick soup. It\'s better than it sounds. It would have to be.'] },
  hesk: { name: 'Old Hesk', look: 'hesk', role: 'Keeper of the Ashen Orchard', lines: ['Someone smashed every lamp in my orchard. The stag\'s been trying to light them again ever since.'] },
  wren: { name: 'Wren', look: 'wren', role: 'A lamplighter who puts out lamps', lines: ['You\'re the one with the spark. I thought you\'d be taller.'] },
  stair2_odile: { name: 'Odile', look: 'odile', role: 'Guildmistress', lines: ['The stair goes on up. Wren went first. We\'ll follow, when you\'re ready. (Floor 3 is still being built.)'] }
});
Q('n9', { main: true, giver: 'mael', to: 'osric', name: 'The Long Descent', lvl: 30, pre: ['n8'],
  text: 'The lanterns that went out first were in the Mire, far below the canopy. Past the Hanging Lanterns a long way down is Mirefold. Find its lamp-keeper, Osric.',
  done: 'Mael sent you? Mael still thinks lanterns matter. Sit down. Mind the floor, it moves.',
  goal: [{ talk: 'osric' }], reward: { xpf: 0.3, glim: 2000 } });
Q('n10', { main: true, giver: 'osric', name: 'Mirefold\'s Slow Drowning', lvl: 31, pre: ['n9'],
  text: 'Fine. If you want to waste your oil, relight the three posts that hold the bog back: Mirefold Shallows, Reedmarsh and Foglow Pools. Watch the leeches. They drink lamp oil.',
  done: '...The village stopped sinking. I\'d forgotten what that felt like. All right. I\'ll keep them lit.',
  goal: [{ flag: 'post_mi1', label: 'Relight: Mirefold Shallows' }, { flag: 'post_mi2', label: 'Relight: Reedmarsh' }, { flag: 'post_mi4', label: 'Relight: Foglow Pools' }], reward: { xpf: 0.5, glim: 3000, items: [['flame_green', 1]] } });
Q('n11', { main: true, giver: 'osric', name: 'The Weeping Caves', lvl: 33, pre: ['n10'],
  text: 'The lights we lose don\'t just go out. Something drinks them. It lives in the Weeping Caves, past the Weeping Mouth. We call her Mother Gloam. Starve her: keep the lamps in her pool lit when she breathes in.',
  done: 'You came out. And with a pack. Let me see the flap... W, R, E, N. Take it to your guildmistress.',
  goal: [{ item: 'wrens_pack', n: 1 }], reward: { xpf: 0.6, glim: 4000 } });
Q('n12', { main: true, giver: 'osric', to: 'odile2', name: 'A Name Sewn In', lvl: 34, pre: ['n11'],
  text: 'Your guildmistress is back in Emberwick. Show her the pack.',
  done: 'Wren. She was my apprentice, years ago, when I still remembered why. She left the Guild the day she found out what the lanterns are for.',
  goal: [{ talk: 'odile2' }], reward: { xpf: 0.3, glim: 2000 } });
Q('n13', { main: true, giver: 'odile2', to: 'hesk', name: 'Ashes', lvl: 35, pre: ['n12'],
  text: 'Wren went through the Ashen Orchard, past Mirefold. She smashed every lamp there. Old Hesk keeps the orchard. And something there is trying to light them again: a stag made of fire. Find out why.',
  done: 'You beat the stag and it got back up. It always does. It was my wife\'s, you know, before the Hush. Here. Wren dropped this when she ran. It burns violet.',
  goal: [{ kill: 'cinderstag', n: 1 }], reward: { xpf: 0.6, glim: 5000, items: [['flame_violet', 1]] } });
Q('n14', { main: true, giver: 'hesk', to: 'wren', name: 'Wren', lvl: 37, pre: ['n13'],
  text: 'Burn the violet flame and you\'ll see her marks on the trees through Deep Gloamwood. Her Snuffers guard the trail; thin them out on your way. She\'s camped past Hollow Lights.',
  done: 'Sit. I won\'t hurt you. I know what you carry; I know what you think I am. Listen first.',
  goal: [{ kill: 'snuffer', n: 12 }, { talk: 'wren' }], reward: { xpf: 0.6, glim: 5000 } });
Q('n15', { main: true, giver: 'wren', to: 'odile2', name: 'The Sunken Belfry', lvl: 38, pre: ['n14'],
  text: '"The lanterns don\'t keep the Hush out. They keep something in. Every guardian is a lock. The Bellwether is the next one, at the top of the drowned belfry. I\'m going to open it. Follow me if you like. You won\'t stop me." Go after her.',
  done: 'The bell. We heard it from Emberwick. Every lantern on two floors flickered. And Wren is already on the stair.',
  goal: [{ kill: 'bellwether', n: 1 }], reward: { xpf: 0.8, glim: 9000 } });
SQ('n_osric', 'osric', 'Bog Lights', 31, [{ item: 'toad_slick', n: 10 }], 'Bogtoad slick burns green and smoky. Ten of them and I\'ll light a lamp just for you.', 'Smells awful. Burns beautifully.', { xpf: 0.3, glim: 1500, items: [['lantern_oil', 6]] }, ['n9']);
SQ('n_nell', 'hettie', 'The Floating Market', 32, [{ item: 'leech_oil', n: 8 }, { item: 'lurk_scale', n: 4 }], 'Leech oil sells by the barrel up in Emberwick. Lurk scales too. Get me some stock.', 'Barrels full. Market\'s open.', { xpf: 0.3, glim: 2000, items: [['white_potion', 8]] }, ['n9']);
SQ('n_ura', 'ura', 'Lurk Scales', 33, [{ item: 'lurk_scale', n: 10 }], 'Mirelurk scales make the best mireweave. Ten.', 'Good scales. I\'ll show you what they make.', { xpf: 0.3, glim: 2500, items: [['scroll_steady', 2]] }, ['n9']);
SQ('n_king', 'osric', 'The Mire King', 33, [{ kill: 'mireking', n: 1 }], 'A toad the size of a cottage sits in the Drowned Lamps and swallows the posts whole. Get rid of it.', 'The Drowned Lamps can burn again.', { xpf: 0.4, glim: 4000, items: [['scroll_bold', 1]] }, ['n10']);
SQ('n_glow', 'hettie', 'Lights in the Deep', 33, [{ item: 'glow_silk', n: 8 }], 'Glowworm silk glows for years. Eight lengths, please. Let them follow you a while first; they like company.', 'They\'ll light the whole market.', { xpf: 0.3, glim: 2500, items: [['lantern_oil', 10]] }, ['n11']);
SQ('n_hesk', 'hesk', 'Orchard Memories', 35, [{ item: 'ash_wood', n: 10 }], 'Ashbark is what my trees became. Bring me ten pieces. I\'ll carve something to remember them by.', 'There. A little tree, in ashwood. Thank you.', { xpf: 0.3, glim: 3000, items: [['scroll_steady', 2]] }, ['n13']);
SQ('n_crows', 'hesk', 'Crows in the Branches', 36, [{ kill: 'embercrow', n: 20 }], 'Ember crows peck the last fruit to cinders. Twenty of them.', 'Quieter already.', { xpf: 0.3, glim: 3500, items: [['white_potion', 8]] }, ['n13']);
SQ('n_widow', 'hesk', 'The Ember Widow', 36, [{ kill: 'emberwidow', n: 1 }], 'A great moth nests in the Smashed Lamps and lays eggs in the ash. They hatch as crows. Burn her out.', 'No more crows. Not for a while.', { xpf: 0.4, glim: 4500, items: [['scroll_bold', 1]] }, ['n13']);
SQ('n_ringers', 'osric', 'The Drowned Ringers', 39, [{ kill: 'ringer', n: 15 }], 'The belfry\'s ringers drowned when the bog rose. They still ring. Let them rest: fifteen of them.', 'The bells are quieter. Thank you, for them.', { xpf: 0.4, glim: 5000, items: [['scroll_steady', 3]] }, ['n14']);

// ---------------------------------------------------------------- crafting: floor 2, second half
R('lanterns', 'flame_blue', 1, [['gloam_pearl', 1], ['gloam_essence', 10], ['glow_silk', 6]], 3000, 33);
R('lanterns', 'flame_green', 1, [['toad_slick', 12], ['reed_wisp', 8]], 2000, 31);
R('kitchen', 'white_potion', 6, [['toad_slick', 3], ['leech_oil', 2]], 160, 30);
const F2B_ARMOUR_MATS = ['lurk_scale', 'drip_wing', 'cave_shell', 'cinder', 'ash_wood'];
['hat', 'top', 'bottom', 'shoes', 'gloves'].forEach((slot, i) => R('forge', slot + '_7', 1, [[F2B_ARMOUR_MATS[i], 14], [F2B_ARMOUR_MATS[(i + 2) % 5], 9], ['stag_ember', 1]], 4000, 35));
const F2B_WMATS = { vanguard: 'lurk_scale', arcanist: 'reed_wisp', ranger: 'ember_feather', shade: 'leech_oil' };
for (const c in F2B_WMATS) R('forge', c + '_w6', 1, [[F2B_WMATS[c], 20], ['cave_shell', 10], ['gloam_pearl', 1]], 7000, 35);
