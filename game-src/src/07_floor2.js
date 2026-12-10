// =====================================================================
//  floor 2, first half: the Gloaming (levels 21-30)
//  Emberwick, the Lamplighters' Hall and Trial, Gloamwood, Candlewick,
//  hand-lanterns and darkness, companions, second job
// =====================================================================
const F1_QUESTS = new Set(Object.keys(QUESTS));   // everything defined before this file is floor 1
THEMES.gloam = { sky: [[0, '#05060f'], [0.4, '#0d1430'], [0.75, '#1c2650'], [1, '#2c3868']], stars: true,
  sun: { x: 0.2, y: 0.2, halo: 0x8090d0, core: 0xe0e8ff, moon: true }, tower: true, dark: true,
  far: { body: '#151c38', cap: '#1a2242', rim: '#5a6aa8', haze: 'rgba(40,50,100,0.6)', trees: true }, mid: { body: '#0b1026', cap: '#0e1430', rim: '#4a5a98', haze: 'rgba(30,40,80,0.3)', trees: true },
  cloud: ['20,26,60', '60,70,130'], ambient: 0x14182c, fg: '#03040a', rays: 0, mist: 0x8090c0,
  soil: { top: '#4a7a6a', grass: '#2c5a50', edge: '#1a3a3a', dirt: '#2e2a3a', deep: '#221e2c', speck: '#14121c', stone: '#3a4a6a' }, decor: 'trees' };
THEMES.ember = { sky: [[0, '#140c1e'], [0.4, '#3a1c3a'], [0.7, '#8a3a40'], [1, '#d87040']], stars: true,
  sun: { x: 0.8, y: 0.85, halo: 0xff6030, core: 0xffd0a0 }, tower: true,
  far: { body: '#3a1e34', cap: '#4a2840', rim: '#ff9060', haze: 'rgba(200,80,60,0.5)' }, mid: { body: '#22101e', cap: '#2c1628', rim: '#ff7a40', haze: 'rgba(160,60,40,0.3)' },
  cloud: ['60,30,60', '220,110,70'], ambient: 0x8a6a70, fg: '#0c0508', rays: 0xff9060, mist: 0xffc8a0,
  soil: { top: '#8a7a6a', grass: '#5a4a3e', edge: '#3a2a22', dirt: '#4a3428', deep: '#3a281e', speck: '#22160e', stone: '#6b5a4a' }, decor: 'meadow', wood: true };
THEMES.canopy = Object.assign({}, THEMES.gloam, { ambient: 0x1a1e34, decor: 'trees', soil: { top: '#8f563b', grass: '#6b4a32', edge: '#3b2a20', dirt: '#5d3a26', deep: '#4a2e1e', speck: '#2a1c14', stone: '#4a4a6a' } });

// ---------------------------------------------------------------- items, lanterns, equipment
Object.assign(ITEMS, {
  lantern_oil: { name: 'Lantern Oil', type: 'use', icon: 'oil', col: '#ffcd75', oil: 100, price: 45, desc: 'Refills your hand-lantern completely.' },
  trial_token: { name: 'Trial Token', type: 'etc', icon: 'core', col: '#ffcd75', desc: 'Earned in the Lamplighters\' Trial. Spend them with Marshal Tove.' },
  dark_marble: { name: 'Dark Marble', type: 'etc', icon: 'core', col: '#333c57', quest: true },
  light_shard: { name: 'Light Shard', type: 'etc', icon: 'spark', col: '#fff6c9', quest: true },
  gloom_gel: { name: 'Gloom Gel', type: 'etc', icon: 'gel', col: '#5f3c8a', price: 34 },
  night_spore: { name: 'Night Spore', type: 'etc', icon: 'cap', col: '#29366f', price: 36 },
  night_hide: { name: 'Night Hide', type: 'etc', icon: 'shell', col: '#1a1c2c', price: 40 },
  gloam_essence: { name: 'Gloam Essence', type: 'etc', icon: 'spark', col: '#b26ef0', price: 42 },
  hound_fang: { name: 'Hound Fang', type: 'etc', icon: 'tusk', col: '#94b0c2', price: 46 },
  candle_wax: { name: 'Candle Wax', type: 'etc', icon: 'gel', col: '#fff6c9', price: 44 },
  bark_heart: { name: 'Bark Heart', type: 'etc', icon: 'core', col: '#38b764', price: 48 },
  thorn_ink: { name: 'Thorn Ink', type: 'etc', icon: 'oil', col: '#333c57', price: 50 },
  owl_feather: { name: 'Owl Feather', type: 'etc', icon: 'wing', col: '#c28569', price: 52 },
  mossy_core: { name: 'Mossy Core', type: 'etc', icon: 'core', col: '#257179', price: 60 }
});
// hand-lanterns: their own slot. Radius is how far you can see in the dark; oil is how long it lasts.
const LANTERNS = [['tin_lantern', 'Tin Lantern', 21, 70, 100, 0], ['brass_lantern', 'Brass Lantern', 24, 90, 140, 3], ['emberglass_lantern', 'Emberglass Lantern', 27, 110, 180, 6], ['starlight_lantern', 'Starlight Lantern', 30, 135, 240, 10]];
for (const [id, name, lvl, radius, oil, def] of LANTERNS) eq(id, { name, slot: 'lantern', cls: null, lvl, def, radius, oil, icon: 'oil', col: lvl >= 30 ? '#73eff7' : lvl >= 27 ? '#ef7d57' : lvl >= 24 ? '#ffcd75' : '#a0a7b8', slots: 2, price: 0, desc: 'Light radius ' + radius + ', oil ' + oil + '.' });
SLOT_ORDER.push('lantern'); SLOT_NAMES.lantern = 'Lantern';
ARMOUR_TIERS.push({ lvl: 25, tag: 'Gloamweave', col: '#5f3c8a' }, { lvl: 30, tag: 'Emberglass', col: '#ef7d57' });
[5, 6].forEach(ti => {
  const t = ARMOUR_TIERS[ti];
  for (const slot in ARMOUR_SLOTS) {
    const S_ = ARMOUR_SLOTS[slot], base = S_.def[4], step = { hat: 5, top: 6, bottom: 5, shoes: 3, gloves: 3 }[slot];
    eq(slot + '_' + ti, { name: t.tag + ' ' + S_.names, slot, cls: null, lvl: t.lvl, def: base + step * (ti - 4), att: S_.att ? 4 + (ti - 4) * 2 : 0, speed: S_.speed ? 4 + (ti - 4) : 0, icon: S_.icon, col: t.col, price: ti === 5 ? 2600 : 0 });
  }
});
const F2_WEAPONS = { vanguard: ['Gloamsteel Blade', 'Emberglass Greatsword'], arcanist: ['Nightwood Staff', 'Emberglass Staff'], ranger: ['Gloamyew Bow', 'Emberglass Bow'], shade: ['Gloam Knives', 'Emberglass Knives'] };
for (const c in F2_WEAPONS) { eq(c + '_w4', { name: F2_WEAPONS[c][0], slot: 'weapon', cls: c, lvl: 25, att: 64, icon: WEAPON_LINES[c].icon, col: '#5f3c8a', price: 4200 }); eq(c + '_w5', { name: F2_WEAPONS[c][1], slot: 'weapon', cls: c, lvl: 30, att: 78, icon: WEAPON_LINES[c].icon, col: '#ef7d57', price: 0 }); }
// the Lamplighter's Oath set, bought with Trial Tokens
const OATH = { hat: 'Oath Hood', top: 'Oath Coat', bottom: 'Oath Leggings', shoes: 'Oath Boots', gloves: 'Oath Gloves' };
for (const slot in OATH) eq('oath_' + slot, { name: OATH[slot], slot, cls: null, lvl: 25, def: ARMOUR_SLOTS[slot].def[4] + 7, att: slot === 'gloves' ? 8 : 0, hp: 40, mp: 20, icon: ARMOUR_SLOTS[slot].icon, col: '#fff6c9', price: 0, rare: true });

// ---------------------------------------------------------------- monsters
mon('gloomslime', { name: 'Gloom Slime', base: 'slime', pal: { C: '#5f3c8a', G: '#3b2457', w: '#73eff7' }, lvl: 21, speed: 24, drops: [['gloom_gel', 0.5]], glow: 0xb26ef0, family: 'slime' });
mon('shadecap', { name: 'Shadecap', base: 'cap', pal: { R: '#29366f', w: '#73eff7', Y: '#94b0c2' }, lvl: 22, ai: 'hop', speed: 32, drops: [['night_spore', 0.5]], glow: 0x41a6f6, family: 'cap' });
mon('nightboar', { name: 'Nightboar', base: 'boar', pal: { N: '#1a1c2c', n: '#333c57', w: '#ffcd75' }, lvl: 23, ai: 'charge', speed: 34, def: 6, drops: [['night_hide', 0.45]], family: 'boar' });
mon('gloamwisp', { name: 'Gloamwisp', base: 'wisp', pal: { c: '#b26ef0', w: '#f4f4f4' }, lvl: 24, ai: 'float', speed: 28, drops: [['gloam_essence', 0.45]], glow: 0xb26ef0, family: 'wisp' });
mon('hound', { name: 'Hush Hound', base: 'boar', pal: { N: '#566c86', n: '#94b0c2', w: '#e43b44' }, lvl: 25, ai: 'lurk', speed: 40, def: 6, drops: [['hound_fang', 0.45]], family: 'boar' });
mon('candlemoth', { name: 'Candlemoth', base: 'moth', pal: { y: '#ef7d57', Y: '#fff6c9' }, lvl: 26, ai: 'float', speed: 32, drops: [['candle_wax', 0.45]], glow: 0xffa040, family: 'moth' });
mon('barkling', { name: 'Barkling', base: 'sprout', pal: { y: '#3b2a20', n: '#1a1c2c', g: '#257179', l: '#38b764' }, lvl: 27, speed: 34, scale: 1.4, hpMult: 1.3, def: 7, drops: [['bark_heart', 0.45]], family: 'sprout' });
mon('thornshade', { name: 'Thornshade', base: 'thorn', pal: { g: '#3b2457', G: '#1a1c2c' }, lvl: 28, ai: 'shoot', shot: { speed: 120, col: 0xb26ef0, every: 2.0, range: 180 }, def: 6, drops: [['thorn_ink', 0.45]], family: 'thorn' });
mon('owl', { name: 'Hollow Owl', base: 'moth', pal: { y: '#8f563b', Y: '#ffcd75', k: '#1a1c2c' }, lvl: 29, ai: 'float', speed: 36, scale: 1.3, drops: [['owl_feather', 0.45]], family: 'moth' });
mon('gloamgolem', { name: 'Gloam Golem', base: 'golem', pal: { a: '#2c5a50', A: '#1a3a3a', y: '#b26ef0' }, lvl: 30, speed: 18, hpMult: 1.6, dmgMult: 1.3, xpMult: 1.5, def: 10, drops: [['mossy_core', 0.45]], family: 'golem' });
mon('lanternjaw', { name: 'Old Lanternjaw', base: 'boar', pal: { N: '#1a1c2c', n: '#5d3a26', w: '#ffcd75' }, lvl: 26, ai: 'charge', scale: 2.4, hpMult: 12, xpMult: 6, def: 10, speed: 30, rare: 'gloamwood', coins: [14, 14], drops: [['brass_lantern', 0.4], ['scroll_bold', 0.4], ['lantern_oil', 1]] });
mon('mothermoth', { name: 'Mother Moth', base: 'moth', pal: { y: '#ff77a8', Y: '#fff6c9' }, lvl: 29, ai: 'float', scale: 2.6, hpMult: 12, xpMult: 6, speed: 24, rare: 'candlewick', coins: [16, 16], drops: [['emberglass_lantern', 0.4], ['scroll_bold', 0.4], ['lantern_tonic', 1]] });
mon('shardmoth', { name: 'Shard Moth', base: 'moth', pal: { y: '#fff6c9', Y: '#f4f4f4' }, lvl: 25, ai: 'float', speed: 30, drops: [], coins: [0, 0], glow: 0xfff6c9, xpMult: 0.5, family: 'moth' });
mon('trialwarden', { name: 'The Trial Warden', base: 'golem', pal: { a: '#c79a4a', A: '#8a6a2a', y: '#fff6c9' }, lvl: 27, speed: 20, scale: 1.8, hpMult: 14, dmgMult: 1.3, xpMult: 10, def: 10, coins: [0, 0], drops: [] });
mon('marblewraith', { name: 'Marble Wraith', base: 'wisp', pal: { c: '#566c86', w: '#1a1c2c' }, lvl: 30, ai: 'float', speed: 26, drops: [], coins: [0, 0], xpMult: 0.3, glow: 0x94b0c2, family: 'wisp' });
for (const id of ['gloomslime', 'shadecap', 'nightboar', 'gloamwisp', 'hound', 'candlemoth', 'barkling', 'thornshade', 'owl', 'gloamgolem']) {
  const d = MON[id];
  eq('relic_' + id, { name: 'Little ' + d.name, slot: 'relic', cls: null, lvl: Math.max(1, d.lvl - 2), att: 1 + Math.floor(d.lvl / 6), def: 2 + Math.floor(d.lvl / 3), hp: d.lvl * 5, mainStat: 2 + Math.floor(d.lvl / 4), icon: 'mon:' + id, slots: 3, relic: true, rare: true, price: 0, desc: 'Ultra rare. A tiny ' + d.name + ' rides on your head.' });
}

// ---------------------------------------------------------------- maps
Object.assign(MAPS, {
  e1: { name: 'Emberwick', area: 'The Gloaming', floor: 2, theme: 'ember', w: 1400, h: 520, kind: 'town', tiers: 1, npcs: [['corrin', 300], ['ida', 520], ['hobb', 760], ['sella', 980], ['odile2', 1180]], travel: 640, town: 'e1' },
  e2: { name: 'Lamplighters\' Hall', area: 'The Gloaming', floor: 2, theme: 'ember', w: 900, h: 480, kind: 'town', tiers: 1, npcs: [['tove', 450]], town: 'e1' },
  g1: { name: 'Gloamwood Edge', area: 'Gloamwood', floor: 2, theme: 'gloam', w: 1400, h: 560, tiers: 2, mobs: [['gloomslime', 6], ['shadecap', 2]], town: 'e1' },
  g2: { name: 'Lantern Ford', area: 'Gloamwood', floor: 2, theme: 'gloam', w: 1500, h: 640, tiers: 3, mobs: [['shadecap', 5], ['nightboar', 3]], town: 'e1' },
  g3: { name: 'Briarway', area: 'Gloamwood', floor: 2, theme: 'gloam', w: 1500, h: 560, tiers: 2, mobs: [['nightboar', 5], ['gloamwisp', 3]], town: 'e1' },
  g4: { name: 'Hushfall Glade', area: 'Gloamwood', floor: 2, theme: 'gloam', w: 1400, h: 640, tiers: 3, mobs: [['gloamwisp', 4], ['hound', 4]], town: 'e1' },
  g5: { name: 'The Black Pines', area: 'Gloamwood', floor: 2, theme: 'gloam', w: 1600, h: 640, tiers: 3, mobs: [['hound', 5], ['candlemoth', 3]], town: 'e1', rare: 'lanternjaw' },
  g6: { name: 'Old Lamp Road', area: 'Gloamwood', floor: 2, theme: 'gloam', w: 1600, h: 560, tiers: 2, mobs: [['candlemoth', 5], ['barkling', 3]], town: 'e1' },
  g7: { name: 'The Rope Lift', area: 'Gloamwood', floor: 2, theme: 'canopy', w: 760, h: 1500, style: 'vertical', tiers: 9, mobs: [['barkling', 5], ['candlemoth', 3]], town: 'e1' },
  w1: { name: 'Candlewick', area: 'Candlewick', floor: 2, theme: 'ember', w: 1100, h: 520, kind: 'town', tiers: 1, npcs: [['mael', 320], ['aba', 560], ['wick_shop', 800]], travel: 440, town: 'w1' },
  w2: { name: 'Canopy Walk', area: 'Candlewick', floor: 2, theme: 'canopy', w: 1500, h: 640, tiers: 3, wood: true, mobs: [['thornshade', 4], ['barkling', 4]], town: 'w1' },
  w3: { name: 'Owl Hollow', area: 'Candlewick', floor: 2, theme: 'canopy', w: 1500, h: 640, tiers: 3, wood: true, mobs: [['owl', 5], ['thornshade', 3]], town: 'w1' },
  w4: { name: 'The Hanging Lanterns', area: 'Candlewick', floor: 2, theme: 'canopy', w: 1400, h: 720, tiers: 4, wood: true, mobs: [['owl', 4], ['gloamgolem', 4]], town: 'w1', rare: 'mothermoth' },
  tr: { name: 'The Lamplighters\' Trial', area: 'Lamplighters\' Hall', floor: 2, theme: 'ember', w: 1100, h: 560, kind: 'trial', fixed: 'trial', town: 'e2' },
  jt: { name: 'Trial of the Second Lantern', area: 'Candlewick', floor: 2, theme: 'gloam', w: 1300, h: 560, tiers: 2, kind: 'jobtrial', mobs: [['marblewraith', 4]], town: 'w1' }
});
for (const id in MAPS) MAPS[id].id = id;
TRAVEL_POINTS.push('e1', 'w1');
MAPS.stair.npcs = [['stair_odile', 360]];
LINKS.push(['stair', 'r', 'e1', 'l'], ['e1', 'd@860', 'e2', 'd@120', 'Lamplighters\' Hall'], ['e2', 'd@760', 'tr', 'l', 'The Trial'],
  ['e1', 'r', 'g1', 'l'], ['g1', 'r', 'g2', 'l'], ['g2', 'r', 'g3', 'l'], ['g3', 'r', 'g4', 'l'], ['g4', 'r', 'g5', 'l'], ['g5', 'r', 'g6', 'l'], ['g6', 'r', 'g7', 'l'],
  ['g7', 'tr', 'w1', 'l'], ['w1', 'r', 'w2', 'l'], ['w2', 'r', 'w3', 'l'], ['w3', 'r', 'w4', 'l'], ['w1', 'd@980', 'jt', 'l', 'Trial of the Second Lantern']);
Object.assign(GATES, {
  'stair>e1': () => S.flags.gatewarden ? null : 'The stair is sealed.',
  'e2>tr': () => S.lvl < 24 ? 'Marshal Tove: "Level 24 first. The Trial is no place to learn the basics."' : !questActiveOrDone('n4') ? 'Marshal Tove hasn\'t signed you up for the Trial yet.' : null,
  'tr>e2': null,
  'w1>jt': () => S.lvl < 30 ? 'Mael: "At level 30, not before."' : S.spec ? 'You have already passed the Trial of the Second Lantern.' : !questActive('n8') ? 'Mael has to send you in.' : null,
  'e1>g1': () => S.worn.lantern ? null : 'It\'s pitch black past the gate. Corrin won\'t let you through without a hand-lantern.'
});
// a few lantern posts that start dark, relit for the first main quest
const F2_POSTS = { g1: 'post_g1', g2: 'post_g2', g3: 'post_g3' };

// ---------------------------------------------------------------- people and quests
Object.assign(NPCS, {
  odile2: { name: 'Odile', look: 'odile', role: 'Guildmistress, a long way from home', lines: ['I keep forgetting to be afraid. That\'s the Hush, I suppose. Or courage. Hard to tell.'] },
  corrin: { name: 'Lampwarden Corrin', look: 'guard', role: 'Emberwick watch', lines: ['Every lantern on this floor is a candle in a storm. We keep the ones we can.'] },
  ida: { name: 'Ida', look: 'baker', role: 'Lantern-maker', craft: 'lanterns', shop: ['lantern_oil'], lines: ['Brighter lantern, longer oil, longer life. That\'s the whole trade.'] },
  hobb: { name: 'Hobb', look: 'smith', role: 'Smith', craft: 'forge', shop: ['vanguard_w4', 'arcanist_w4', 'ranger_w4', 'shade_w4', 'hat_5', 'top_5', 'bottom_5', 'shoes_5', 'gloves_5', 'scroll_steady'], lines: ['Gloamsteel takes an edge and keeps it. Like the people here.'] },
  sella: { name: 'Sella', look: 'merchant', role: 'Emberwick stores', shop: ['orange_potion', 'white_potion', 'mana_draught', 'lantern_oil', 'return_wick'], lines: ['Oil, potions, wicks. Everything that keeps you alive out there.'] },
  tove: { name: 'Marshal Tove', look: 'guard', role: 'Lamplighters\' Hall', companions: true, tokens: true, lines: ['Nobody fights the dark alone in my Hall. Pick your companions.'] },
  mael: { name: 'Mael', look: 'sage', role: 'Teacher of the second lantern', lines: ['Your first master taught you how. I teach you which way.'] },
  aba: { name: 'Wick-mother Aba', look: 'hermit', role: 'Candlewick elder', lines: ['We live in the canopy because the dark lives on the ground.'] },
  wick_shop: { name: 'Candlewick Stores', look: 'farmer', role: 'Canopy supplies', shop: ['white_potion', 'mana_draught', 'lantern_oil', 'return_wick', 'hat_5', 'top_5', 'bottom_5', 'shoes_5', 'gloves_5'], lines: ['Everything up here came up on a rope.'] }
});
Q('n1', { main: true, giver: 'stair_odile', to: 'corrin', name: 'The Gloaming', lvl: 21, pre: ['m12'],
  text: 'Above the stair is Emberwick, the last bright town on the second floor. Find Lampwarden Corrin. Whoever snuffed our lanterns came through here.',
  done: 'Odile sent you? Then you\'ll want this. Nobody walks the Gloaming without a lantern of their own.',
  goal: [{ talk: 'corrin' }], reward: { xpf: 0.3, items: [['tin_lantern', 1], ['lantern_oil', 5]] } });
Q('n2', { main: true, giver: 'corrin', name: 'Carry the Light', lvl: 21, pre: ['n1'],
  text: 'Equip your lantern and step past the gate. Three posts along the edge of Gloamwood went dark: one each in Gloamwood Edge, Lantern Ford and Briarway. Relight them. Touch any lit post to refill your oil.',
  done: 'Three posts burning. That road stays open another week.',
  goal: [{ flag: 'post_g1', label: 'Relight: Gloamwood Edge' }, { flag: 'post_g2', label: 'Relight: Lantern Ford' }, { flag: 'post_g3', label: 'Relight: Briarway' }], reward: { xpf: 0.5, glim: 900, items: [['lantern_oil', 5]] } });
Q('n3', { main: true, giver: 'corrin', to: 'tove', name: 'The Lamplighters\' Hall', lvl: 22, pre: ['n2'],
  text: 'You fight alone. That\'s brave, and on this floor it\'s foolish. Marshal Tove in the Lamplighters\' Hall will lend you companions.',
  done: 'Corrin sent you. Good. Take your pick: two companions, any classes but your own. Or go alone, if you must, and hit harder for it.',
  goal: [{ talk: 'tove' }], reward: { xpf: 0.2, glim: 300 } });
Q('n4', { main: true, giver: 'tove', name: 'The Lamplighters\' Trial', lvl: 24, pre: ['n3'],
  text: 'Every lamplighter passes the Trial: gather the light, read the lanterns, hold the flame, and face the Warden. The door is at the back of the Hall. Fifteen minutes. Don\'t dawdle.',
  done: 'You passed. Here are your tokens. The Guild\'s records are yours to read now. Corrin will want to hear what\'s in them.',
  goal: [{ flag: 'trialDone', label: 'Pass the Lamplighters\' Trial' }], reward: { xpf: 0.5, glim: 1200 } });
Q('n5', { main: true, giver: 'tove', to: 'corrin', name: 'What the Records Say', lvl: 25, pre: ['n4'],
  text: 'The oldest record in the Hall is a single line: "The lanterns are not for seeing by. They are for keeping in." Take that to Corrin.',
  done: '"Keeping in." Keeping what in? Candlewick\'s teachers are older than the Guild. Mael might know.',
  goal: [{ talk: 'corrin' }], reward: { xpf: 0.25, glim: 400 } });
Q('n6', { main: true, giver: 'corrin', to: 'mael', name: 'The Road to Candlewick', lvl: 26, pre: ['n5'],
  text: 'Candlewick hangs in the canopy at the far end of Gloamwood, past the Old Lamp Road and up the Rope Lift. Find Mael.',
  done: 'Keeping in. Yes. Your Guild forgot. We didn\'t. Sit, and I\'ll tell you what the first climbers were afraid of.',
  goal: [{ talk: 'mael' }], reward: { xpf: 0.3, glim: 600 } });
Q('n7', { main: true, giver: 'mael', name: 'Lantern Thieves', lvl: 27, pre: ['n6'],
  text: 'The hounds aren\'t animals. They are the Hush, shaped like hunger. Someone taught them to carry off lanterns. Thin them out: 15 Hush Hounds.',
  done: 'Fewer lanterns stolen. And you\'re getting strong. Strong enough, soon, for the second lantern.',
  goal: [{ kill: 'hound', n: 15 }], reward: { xpf: 0.4, glim: 900, items: [['scroll_bold', 1]] } });
Q('n8', { main: true, giver: 'mael', name: 'The Second Lantern', lvl: 30, pre: ['n7'],
  text: 'At level 30 a lamplighter chooses which way to burn. Go through the door behind me. Gather 30 dark marbles from the wraiths before four minutes pass. Then come back and choose.',
  done: 'Thirty marbles, and you\'re still standing. Choose your way.',
  goal: [{ item: 'dark_marble', n: 30 }], reward: { xpf: 0.3, glim: 1000 }, spec: true });
SQ('n_ida', 'ida', 'Oil and Wick', 21, [{ item: 'gloom_gel', n: 10 }], 'Gloom gel burns slow and bright. Ten of them, and I\'ll pay you in oil.', 'This will keep a few lanterns burning.', { xpf: 0.3, glim: 300, items: [['lantern_oil', 8]] });
SQ('n_ida2', 'ida', 'A Brighter Flame', 24, [{ item: 'candle_wax', n: 6 }, { item: 'night_hide', n: 4 }], 'Bring me candlemoth wax and nightboar hide, and I\'ll show you how a brass lantern is made. After that you can make them yourself at my bench.', 'There. Brass, and twice the light. The recipe is yours.', { xpf: 0.3, items: [['brass_lantern', 1]] }, ['n_ida']);
SQ('n_hobb', 'hobb', 'Night Hide', 23, [{ item: 'night_hide', n: 8 }], 'Nightboar hide makes the best gloamweave. Eight, please.', 'Good hides. No holes.', { xpf: 0.3, glim: 500, items: [['scroll_steady', 2]] });
SQ('n_sella', 'sella', 'Moths at the Window', 26, [{ kill: 'candlemoth', n: 15 }], 'Candlemoths come for the lights and eat the wicks. Fifteen fewer, please.', 'I can see out of my own window again.', { xpf: 0.3, glim: 600, items: [['white_potion', 6]] });
SQ('n_corrin', 'corrin', 'Hounds at Night', 25, [{ kill: 'hound', n: 12 }], 'The hounds take a sentry a week. Twelve of them, before they take another.', 'The sentries thank you. So do I.', { xpf: 0.3, glim: 700, items: [['white_potion', 4]] });
SQ('n_tove', 'tove', 'Trial Regular', 25, [{ flag: 'trial3', label: 'Pass the Trial three times' }], 'Anyone can pass once. Pass it three times and I\'ll believe you weren\'t lucky.', 'Not luck, then. Take these.', { xpf: 0.4, items: [['clean_slate', 1], ['trial_token', 10]] }, ['n4']);
SQ('n_aba', 'aba', 'Owl Feathers', 28, [{ item: 'owl_feather', n: 10 }], 'The owls nest in our lanterns. Their feathers make fine fletching. Ten.', 'Soft as smoke. Thank you.', { xpf: 0.3, glim: 800, items: [['scroll_steady', 3]] });
SQ('n_aba2', 'aba', 'Bark Hearts', 28, [{ item: 'bark_heart', n: 8 }], 'The barklings are what\'s left of trees the Hush got to. Their hearts still burn. Eight.', 'We\'ll plant them in the canopy. Something might grow.', { xpf: 0.3, glim: 800, items: [['lantern_tonic', 2]] });
SQ('n_mother', 'aba', 'The Mother of Moths', 29, [{ kill: 'mothermoth', n: 1 }], 'A great pink moth haunts the Hanging Lanterns. She dims a lantern every time she lands. Drive her off.', 'The lanterns are steadier already.', { xpf: 0.4, items: [['scroll_bold', 1], ['clean_slate', 1]] });
SQ('n_jaw', 'corrin', 'Old Lanternjaw', 26, [{ kill: 'lanternjaw', n: 1 }], 'A huge boar carries a lantern in its jaws through the Black Pines. That lantern belonged to my brother.', 'Brother\'s lantern. Thank you. Keep the bounty.', { xpf: 0.4, glim: 1500 });

// ---------------------------------------------------------------- crafting: floor 2
R('lanterns', 'lantern_oil', 3, [['gloom_gel', 2]], 40, 21);
R('lanterns', 'brass_lantern', 1, [['candle_wax', 6], ['night_hide', 4]], 800, 24, { after: 'n_ida2' });
R('lanterns', 'emberglass_lantern', 1, [['candle_wax', 10], ['gloam_essence', 8], ['bark_heart', 4]], 2000, 27, { after: 'n_ida2' });
R('lanterns', 'starlight_lantern', 1, [['owl_feather', 10], ['mossy_core', 6], ['gloam_essence', 10]], 4000, 30, { after: 'n_ida2' });
const F2_ARMOUR_MATS = { 5: ['gloom_gel', 'night_spore', 'night_hide', 'gloam_essence', 'hound_fang'], 6: ['candle_wax', 'bark_heart', 'thorn_ink', 'owl_feather', 'mossy_core'] };
['hat', 'top', 'bottom', 'shoes', 'gloves'].forEach((slot, i) => { for (const t of [5, 6]) { const m = F2_ARMOUR_MATS[t]; R('forge', slot + '_' + t, 1, [[m[i], 6 + t], [m[(i + 2) % 5], 3 + t]], t === 5 ? 1200 : 2400, ARMOUR_TIERS[t].lvl); } });
const F2_WMATS = { vanguard: ['night_hide', 'mossy_core'], arcanist: ['gloam_essence', 'owl_feather'], ranger: ['hound_fang', 'owl_feather'], shade: ['night_spore', 'thorn_ink'] };
for (const c in F2_WMATS) { R('forge', c + '_w4', 1, [[F2_WMATS[c][0], 14], ['gloom_gel', 8]], 2200, 25); R('forge', c + '_w5', 1, [[F2_WMATS[c][1], 12], ['bark_heart', 8], ['mossy_core', 4]], 4800, 30); }
R('kitchen', 'white_potion', 5, [['gloom_gel', 3], ['night_spore', 2]], 120, 21);
// Trial Token prices at Marshal Tove's counter
const TOKEN_SHOP = [['oath_hat', 12], ['oath_top', 16], ['oath_bottom', 14], ['oath_shoes', 10], ['oath_gloves', 12], ['scroll_bold', 6], ['clean_slate', 20], ['lantern_tonic', 3]];
