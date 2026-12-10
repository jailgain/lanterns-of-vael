// =====================================================================
//  world: themes, floor 1 maps, links, layout generator
// =====================================================================
const THEMES = {
  beach: { sky: [[0, '#17142e'], [0.22, '#2f2658'], [0.45, '#6a4384'], [0.62, '#c46a82'], [0.76, '#f19a6e'], [0.88, '#f8c27a'], [1, '#fde3a8']], stars: true,
    sun: { x: 0.74, y: 0.66, halo: 0xff9a5a, core: 0xfff0c8 }, tower: true,
    far: { body: '#6d4f86', cap: '#7d5d95', rim: '#ffb48a', haze: 'rgba(240,150,130,0.65)' }, mid: { body: '#3c2b56', cap: '#4a3566', rim: '#ff9c7a', haze: 'rgba(200,110,130,0.35)' },
    cloud: ['98,70,140', '250,160,120'], ambient: 0x8a76a6, fg: '#140d22', rays: 0xffc890, mist: 0xf2d6e6,
    soil: { top: '#a7f070', grass: '#38b764', edge: '#257179', dirt: '#8f563b', deep: '#7a482f', speck: '#5d3a26', stone: '#566c86' }, decor: 'palm' },
  meadow: { sky: [[0, '#3a5fa8'], [0.35, '#6c9ad8'], [0.65, '#f0c890'], [0.85, '#ffd99a'], [1, '#fff0c8']], stars: false,
    sun: { x: 0.2, y: 0.5, halo: 0xffc070, core: 0xfff4d0 }, tower: true,
    far: { body: '#8a8ab8', cap: '#9c9cc8', rim: '#fff0c0', haze: 'rgba(255,220,170,0.6)' }, mid: { body: '#5a6a8a', cap: '#6a7c9a', rim: '#ffe0a0', haze: 'rgba(255,200,150,0.3)' },
    cloud: ['150,150,200', '255,220,170'], ambient: 0xc8b8b0, fg: '#1c1a2a', rays: 0xffe0a0, mist: 0xfff0d8,
    soil: { top: '#a7f070', grass: '#38b764', edge: '#257179', dirt: '#8f563b', deep: '#7a482f', speck: '#5d3a26', stone: '#566c86' }, decor: 'meadow' },
  forest: { sky: [[0, '#1d3a3a'], [0.4, '#3d6b52'], [0.7, '#b8c070'], [1, '#f0e0a0']], stars: false,
    sun: { x: 0.8, y: 0.35, halo: 0xd8e870, core: 0xfff4c0 }, tower: false,
    far: { body: '#3f6b52', cap: '#4f7d5f', rim: '#e8f0a0', haze: 'rgba(200,220,140,0.55)', trees: true }, mid: { body: '#22402f', cap: '#2c5038', rim: '#d0e080', haze: 'rgba(140,180,100,0.25)', trees: true },
    cloud: ['60,100,80', '220,230,150'], ambient: 0x9fb08a, fg: '#0c1a12', rays: 0xf0f0a0, mist: 0xe0f0c8,
    soil: { top: '#a7f070', grass: '#38b764', edge: '#1d4f4a', dirt: '#6b4a32', deep: '#4a3426', speck: '#3b2a20', stone: '#4a5a4a' }, decor: 'trees' },
  cliffs: { sky: [[0, '#2a1830'], [0.3, '#6a2a40'], [0.6, '#d0603a'], [0.8, '#f09a50'], [1, '#ffd08a']], stars: false,
    sun: { x: 0.6, y: 0.78, halo: 0xff7040, core: 0xffe0a0 }, tower: true,
    far: { body: '#7a3a3a', cap: '#8a4a40', rim: '#ffb070', haze: 'rgba(240,120,80,0.6)' }, mid: { body: '#4a2228', cap: '#5a2a2e', rim: '#ff8a50', haze: 'rgba(200,80,60,0.3)' },
    cloud: ['120,50,70', '255,150,90'], ambient: 0xc09080, fg: '#1a0c10', rays: 0xffa070, mist: 0xffd8c0,
    soil: { top: '#d08a5a', grass: '#b86a3a', edge: '#8a3a2a', dirt: '#9a4a32', deep: '#7a3626', speck: '#5a2a1e', stone: '#6b5a5a' }, decor: 'rocks' },
  lake: { sky: [[0, '#0e1430'], [0.35, '#1e2e6a'], [0.65, '#4a5aa8'], [0.85, '#8a9ad8'], [1, '#c8d0f0']], stars: true,
    sun: { x: 0.3, y: 0.25, halo: 0x9ab0ff, core: 0xf0f4ff, moon: true }, tower: true,
    far: { body: '#3a4a8a', cap: '#4a5a9a', rim: '#c0d0ff', haze: 'rgba(120,140,220,0.5)' }, mid: { body: '#222c5a', cap: '#2c386a', rim: '#a0b8ff', haze: 'rgba(80,100,180,0.3)' },
    cloud: ['50,60,120', '150,170,240'], ambient: 0x8c96c8, fg: '#0a0e22', rays: 0xb0c8ff, mist: 0xd0e0ff,
    soil: { top: '#94b0c2', grass: '#566c86', edge: '#333c57', dirt: '#4a5478', deep: '#3a4262', speck: '#29366f', stone: '#73eff7' }, decor: 'crystals' },
  harbour: { sky: [[0, '#070a18'], [0.4, '#141c3a'], [0.75, '#2a3a6a'], [1, '#4a5a8a']], stars: true,
    sun: { x: 0.78, y: 0.22, halo: 0xc0d0ff, core: 0xf8f8ff, moon: true }, tower: true,
    far: { body: '#1e2848', cap: '#263258', rim: '#8aa0e0', haze: 'rgba(60,80,140,0.5)' }, mid: { body: '#121a30', cap: '#18223c', rim: '#7088c8', haze: 'rgba(40,60,110,0.3)' },
    cloud: ['30,40,80', '90,110,170'], ambient: 0x6f7aa8, fg: '#05070f', rays: 0x9ab0ff, mist: 0xb8c8e8,
    soil: { top: '#94b0c2', grass: '#566c86', edge: '#333c57', dirt: '#4a4f5e', deep: '#3a3e4c', speck: '#2a2f42', stone: '#6b7182' }, decor: 'docks', wood: true },
  outskirts: { sky: [[0, '#2a1a3a'], [0.35, '#6a3050'], [0.62, '#e07050'], [0.8, '#f0b060'], [1, '#ffe0a0']], stars: true,
    sun: { x: 0.85, y: 0.72, halo: 0xff8040, core: 0xfff0c0 }, tower: true,
    far: { body: '#6a3a5a', cap: '#7a4a62', rim: '#ffb070', haze: 'rgba(240,130,90,0.6)' }, mid: { body: '#3a2234', cap: '#48283e', rim: '#ff9060', haze: 'rgba(200,90,80,0.3)' },
    cloud: ['110,50,90', '255,160,100'], ambient: 0xa88a90, fg: '#140a12', rays: 0xffb080, mist: 0xffe0c8,
    soil: { top: '#d8c070', grass: '#a08a3a', edge: '#6a5a2a', dirt: '#7a5a3a', deep: '#5a422c', speck: '#3a2a1e', stone: '#566c86' }, decor: 'thorns' },
  pond: { cave: true, sky: [[0, '#06141a'], [0.5, '#0c2a30'], [1, '#143a40']], ambient: 0x4f7280, fg: '#020a0c', rays: 0, mist: 0x90e0d0,
    far: { body: '#123038', rim: '#3a8a80' }, mid: { body: '#0a2026', rim: '#2a6a60' },
    soil: { top: '#5a9a6a', grass: '#38b764', edge: '#1d4f4a', dirt: '#3a5a5a', deep: '#2a4448', speck: '#1d3438', stone: '#566c86' }, decor: 'glowshrooms' },
  roots: { cave: true, sky: [[0, '#0c0806'], [0.5, '#1e140e'], [1, '#2a1c12']], ambient: 0x56464a, fg: '#050302', rays: 0, mist: 0xb0a090, hush: true,
    far: { body: '#2a1c14', rim: '#8a5a30' }, mid: { body: '#1a120c', rim: '#6a4422' },
    soil: { top: '#8f563b', grass: '#6b4a32', edge: '#3b2a20', dirt: '#5d3a26', deep: '#4a2e1e', speck: '#2a1c14', stone: '#6b5a4a' }, decor: 'roots' }
};

// ---------------------------------------------------------------- floor 1 map list
// mobs: [type, count]; links are listed separately below; town: where you respawn
const MAPS = {
  d1: { name: 'Shipwreck Shore', area: 'Driftwood Isle', theme: 'beach', w: 1000, h: 480, tiers: 1, mobs: [['slime', 6]], npcs: [['marlo', 150]], town: 'd3', props: [['wreck', 520]] },
  d2: { name: 'Tide Pools', area: 'Driftwood Isle', theme: 'beach', w: 1200, h: 560, tiers: 2, mobs: [['slime', 6], ['sprout', 3]], town: 'd3' },
  d3: { name: 'Low Wick', area: 'Driftwood Isle', theme: 'beach', w: 900, h: 480, kind: 'town', tiers: 1, npcs: [['brannoch', 300], ['pell', 470], ['netter', 640]], travel: 420, town: 'd3' },
  d4: { name: 'Palm Rise', area: 'Driftwood Isle', theme: 'beach', w: 1300, h: 640, tiers: 3, mobs: [['sprout', 6], ['crab', 3]], town: 'd3' },
  d5: { name: 'Crab Flats', area: 'Driftwood Isle', theme: 'beach', w: 1400, h: 560, tiers: 2, mobs: [['crab', 7], ['sprout', 2]], town: 'd3', rare: 'bertha' },
  d6: { name: 'Lantern Bluff', area: 'Driftwood Isle', theme: 'beach', w: 1600, h: 720, fixed: 'bluff', town: 'd3', rare: 'bertha' },
  d7: { name: 'The Rope Bridge', area: 'Driftwood Isle', theme: 'beach', w: 1200, h: 420, tiers: 0, bridge: true, town: 'd3' },
  k1: { name: 'Kettle Cross', area: 'Thornmere', theme: 'meadow', w: 1400, h: 480, kind: 'town', tiers: 1, npcs: [['odile', 330], ['tamsin', 560], ['garran', 760], ['vex', 960], ['holt', 1160]], travel: 650, town: 'k1' },
  h1: { name: 'Hollowbough', area: 'Hollowbough', theme: 'forest', w: 1000, h: 520, kind: 'town', tiers: 1, npcs: [['rue', 300], ['fennick', 520], ['hollow_shop', 720]], travel: 420, town: 'h1' },
  h2: { name: 'Mushroom Hollow', area: 'Hollowbough', theme: 'forest', w: 1300, h: 640, tiers: 3, mobs: [['cap', 9], ['sprout', 2]], town: 'h1' },
  h3: { name: 'Boar Run', area: 'Hollowbough', theme: 'forest', w: 1600, h: 560, tiers: 2, mobs: [['boar', 8]], town: 'h1' },
  h4: { name: 'Mossy Deep', area: 'Hollowbough', theme: 'forest', w: 1500, h: 640, tiers: 3, mobs: [['mossboar', 5], ['elder_sprout', 4]], town: 'h1' },
  h5: { name: 'Old Oak Crown', area: 'Hollowbough', theme: 'forest', w: 760, h: 1500, style: 'vertical', tiers: 9, mobs: [['elder_sprout', 6], ['cap', 4]], town: 'h1', rare: 'kingcap' },
  hg: { name: 'Hidden Grove', area: 'Hollowbough', theme: 'forest', w: 800, h: 480, tiers: 1, mobs: [], town: 'h1', hidden: true, chest: 520, npcs: [['grove_spirit', 300]] },
  c1: { name: 'Cindercrag', area: 'Cindercrag', theme: 'cliffs', w: 1000, h: 520, kind: 'town', tiers: 1, npcs: [['ysolde', 300], ['brakka', 520], ['crag_shop', 720]], travel: 420, town: 'c1' },
  c2: { name: 'Beetle Scree', area: 'Cindercrag', theme: 'cliffs', w: 1400, h: 560, tiers: 2, mobs: [['beetle', 9]], town: 'c1' },
  c3: { name: 'Quarry Steps', area: 'Cindercrag', theme: 'cliffs', w: 1300, h: 720, tiers: 4, mobs: [['beetle', 5], ['golem', 3]], town: 'c1' },
  c4: { name: 'Golem Shelf', area: 'Cindercrag', theme: 'cliffs', w: 1500, h: 560, tiers: 2, mobs: [['golem', 8]], town: 'c1' },
  c5: { name: 'Ember Ledge', area: 'Cindercrag', theme: 'cliffs', w: 760, h: 1500, style: 'vertical', tiers: 9, mobs: [['ember_beetle', 8]], town: 'c1', rare: 'ironshell' },
  l1: { name: 'Lumen Spire', area: 'Lumen Spire', theme: 'lake', w: 1000, h: 520, kind: 'town', tiers: 1, npcs: [['sorrel', 300], ['quill', 520], ['spire_shop', 720]], travel: 420, town: 'l1' },
  l2: { name: 'Lakeshore Lights', area: 'Lumen Spire', theme: 'lake', w: 1400, h: 560, tiers: 2, mobs: [['wisp', 9]], town: 'l1' },
  l3: { name: 'Floating Shelves', area: 'Lumen Spire', theme: 'lake', w: 760, h: 1500, style: 'vertical', tiers: 9, wood: true, mobs: [['wisp', 4], ['page', 4]], town: 'l1' },
  l4: { name: 'Drowned Stacks', area: 'Lumen Spire', theme: 'lake', w: 1500, h: 640, tiers: 3, mobs: [['page', 7]], town: 'l1' },
  l5: { name: 'Moonmere', area: 'Lumen Spire', theme: 'lake', w: 1500, h: 560, tiers: 2, mobs: [['moonmoth', 8]], town: 'l1', rare: 'inkwell' },
  s1: { name: 'Saltmarrow', area: 'Saltmarrow', theme: 'harbour', w: 1000, h: 520, kind: 'town', tiers: 1, npcs: [['nell', 300], ['bry', 520], ['salt_shop', 720]], travel: 420, town: 's1' },
  s2: { name: 'The Docks', area: 'Saltmarrow', theme: 'harbour', w: 1400, h: 560, tiers: 2, wood: true, mobs: [['rat', 9]], town: 's1' },
  s3: { name: 'Under-Pier', area: 'Saltmarrow', theme: 'harbour', w: 1400, h: 640, tiers: 3, wood: true, mobs: [['rat', 4], ['bilgecrab', 5]], town: 's1' },
  s4: { name: 'Sewer Run', area: 'Saltmarrow', theme: 'harbour', w: 1600, h: 560, tiers: 2, mobs: [['brinerat', 8]], town: 's1' },
  s5: { name: 'Wreck Reef', area: 'Saltmarrow', theme: 'harbour', w: 1500, h: 640, tiers: 3, wood: true, mobs: [['brute', 6], ['brinerat', 2]], town: 's1', rare: 'whiskers' },
  // roads from Kettle Cross to the four class towns, walked on the way to a first job
  rh: { name: 'Hollowbough Road', area: 'Thornmere Roads', theme: 'forest', w: 1500, h: 560, tiers: 2, mobs: [['sprout', 4], ['cap', 4]], town: 'k1' },
  rc: { name: 'Cindercrag Road', area: 'Thornmere Roads', theme: 'cliffs', w: 1500, h: 640, tiers: 3, mobs: [['crab', 4], ['beetle', 3]], town: 'k1' },
  rl: { name: 'Lumen Road', area: 'Thornmere Roads', theme: 'lake', w: 1500, h: 560, tiers: 2, mobs: [['sprout', 4], ['wisp', 4]], town: 'k1' },
  rs: { name: 'Salt Road', area: 'Thornmere Roads', theme: 'harbour', w: 1500, h: 560, tiers: 2, wood: true, mobs: [['crab', 4], ['rat', 4]], town: 'k1' },
  o1: { name: 'Thornfield', area: 'Kettle Cross Outskirts', theme: 'outskirts', w: 1600, h: 560, tiers: 2, mobs: [['thornling', 6], ['moth', 3]], town: 'k1' },
  o2: { name: 'Lantern Road', area: 'Kettle Cross Outskirts', theme: 'outskirts', w: 1500, h: 640, tiers: 3, mobs: [['moth', 6], ['thornling', 3]], town: 'k1', rare: 'matron' },
  p1: { name: 'Pond Shallows', area: 'Hollow Pond', theme: 'pond', w: 1300, h: 560, tiers: 2, mobs: [['pondslime', 7], ['sporecap', 2]], town: 'h1' },
  p2: { name: 'Sunken Roots', area: 'Hollow Pond', theme: 'pond', w: 1300, h: 640, tiers: 3, mobs: [['rootimp', 6], ['pondslime', 3]], town: 'h1' },
  p3: { name: 'Spore Grotto', area: 'Hollow Pond', theme: 'pond', w: 1400, h: 560, tiers: 2, mobs: [['sporecap', 8]], town: 'h1' },
  p4: { name: 'Mossback\'s Hollow', area: 'Hollow Pond', theme: 'pond', w: 900, h: 480, kind: 'boss', boss: 'mossback', fixed: 'arena', town: 'h1' },
  r1: { name: 'Root Gate', area: 'Labyrinth of Roots', theme: 'roots', w: 1200, h: 560, tiers: 2, mobs: [['crawler', 6]], town: 'k1' },
  r2: { name: 'Rootway', area: 'Labyrinth of Roots', theme: 'roots', w: 1400, h: 720, tiers: 4, mobs: [['crawler', 4], ['hushwisp', 4]], town: 'k1' },
  r3: { name: 'Lamp-heart Chamber', area: 'Labyrinth of Roots', theme: 'roots', w: 1100, h: 640, tiers: 3, mobs: [['hushwisp', 4]], town: 'k1', puzzle: true },
  r4: { name: 'The Tangle', area: 'Labyrinth of Roots', theme: 'roots', w: 1500, h: 640, tiers: 3, mobs: [['rootknight', 4], ['crawler', 4]], town: 'k1' },
  r5: { name: 'Deep Roots', area: 'Labyrinth of Roots', theme: 'roots', w: 760, h: 1500, style: 'vertical', tiers: 9, mobs: [['hushwisp', 5], ['rootknight', 3]], town: 'k1' },
  r6: { name: 'Warden\'s Antechamber', area: 'Labyrinth of Roots', theme: 'roots', w: 800, h: 480, kind: 'town', tiers: 1, npcs: [['root_keeper', 300]], travel: 520, town: 'r6' },
  r7: { name: 'The Gatewarden\'s Hall', area: 'Labyrinth of Roots', theme: 'roots', w: 1000, h: 480, kind: 'boss', boss: 'gatewarden', fixed: 'arena', town: 'r6' },
  stair: { name: 'The Stair', area: 'The Tower', theme: 'meadow', w: 800, h: 480, kind: 'town', tiers: 1, npcs: [['stair_odile', 360]], town: 'stair', ending: true }
};
// [mapA, sideA, mapB, sideB, label for doors]. Sides: l, r (map edges), tl/tr (ends of the top platform), d@x (a door at x on the floor)
const LINKS = [
  ['d1', 'r', 'd2', 'l'], ['d2', 'r', 'd3', 'l'], ['d3', 'r', 'd4', 'l'], ['d4', 'r', 'd5', 'l'], ['d5', 'r', 'd6', 'l'], ['d6', 'r', 'd7', 'l'],
  ['d7', 'r', 'k1', 'l'],
  ['k1', 'd@200', 'rh', 'l', 'Hollowbough Road'], ['rh', 'r', 'h1', 'd@120'], ['k1', 'd@450', 'rc', 'l', 'Cindercrag Road'], ['rc', 'r', 'c1', 'd@120'],
  ['k1', 'd@860', 'rl', 'l', 'Lumen Road'], ['rl', 'r', 'l1', 'd@120'], ['k1', 'd@1060', 'rs', 'l', 'Salt Road'], ['rs', 'r', 's1', 'd@120'],
  ['k1', 'r', 'o1', 'l'], ['o1', 'r', 'o2', 'l'], ['o2', 'r', 'r1', 'l'],
  ['h1', 'l', 'h2', 'r'], ['h1', 'r', 'h3', 'l'], ['h3', 'r', 'h4', 'l'], ['h4', 'tl', 'h5', 'l'], ['h4', 'r', 'p1', 'l'], ['h5', 'tr', 'hg', 'l'],
  ['c1', 'r', 'c2', 'l'], ['c2', 'r', 'c3', 'l'], ['c3', 'r', 'c4', 'l'], ['c4', 'r', 'c5', 'l'],
  ['l1', 'r', 'l2', 'l'], ['l2', 'r', 'l3', 'l'], ['l3', 'tr', 'l4', 'l'], ['l4', 'r', 'l5', 'l'],
  ['s1', 'r', 's2', 'l'], ['s2', 'r', 's3', 'l'], ['s3', 'r', 's4', 'l'], ['s4', 'r', 's5', 'l'],
  ['p1', 'r', 'p2', 'l'], ['p2', 'r', 'p3', 'l'], ['p3', 'r', 'p4', 'l'],
  ['r1', 'r', 'r2', 'l'], ['r2', 'r', 'r3', 'l'], ['r3', 'r', 'r4', 'l'], ['r4', 'r', 'r5', 'l'], ['r5', 'tr', 'r6', 'l'], ['r6', 'r', 'r7', 'l'], ['r7', 'r', 'stair', 'l']
];
// portals that need something before they open: returns a message when closed
const GATES = {
  'd7>k1': null,
  'k1>d7': () => S.flags.bridgeBurnt && !S.flags.bridgeMended ? 'The rope bridge to Driftwood Isle burnt down behind you. Odile might know someone who can mend it.' : null,
  'o2>r1': () => questActiveOrDone('m10') ? null : 'Thick roots seal the way. The Lamplighters\' Guild keeps this gate shut.',
  'r3>r4': () => S.flags.lampHeart ? null : 'A wall of roots blocks the passage. Three dark lanterns hang in this chamber.',
  'r7>stair': () => S.flags.gatewarden ? null : 'The Gatewarden bars the stair.',
  'p3>p4': () => questActiveOrDone('m8') ? null : 'Something huge is breathing behind this curtain of roots. Better to come with a reason.',
  'h5>hg': null
};

// ---------------------------------------------------------------- layout generation
const TIER = 88;
function layoutMap(id) {
  const M = MAPS[id];
  if (M.built) return M;
  seed = seedFrom(id + 'v1');
  const floorY = M.h - 48;
  M.floorY = floorY;
  const segs = [{ x1: 0, x2: M.w, y: floorY, floor: true }];
  const ropes = [];
  if (M.tpl) { genTemplate(M, segs, floorY, ropes); M.segs = segs; M.ropes = ropes; placeExtras(M); planSpawns(M); M.built = true; return M; }
  if (M.fixed === 'bluff') return layoutBluff(M);
  if (M.fixed === 'trial') return layoutTrial(M);
  if (M.fixed === 'arena') {
    const y1 = floorY - 96;
    segs.push({ x1: 120, x2: 300, y: y1 }, { x1: M.w - 300, x2: M.w - 120, y: y1 });
    ropes.push({ x: 210, top: y1, bottom: floorY }, { x: M.w - 210, top: y1, bottom: floorY });
  } else if (M.bridge) {
    segs[0].bridge = true;
  } else if (M.kind !== 'town' && (M.style = M.style || pickStyle(M)) !== 'tiers') {
    genStyled(M, segs, floorY);
  } else {
    const tiers = M.tiers || 0;
    for (let t = 1; t <= tiers; t++) {
      const y = floorY - t * TIER;
      if (y < 70) break;
      let x = 20 + srand() * 120;
      if (M.kind === 'town') { if (t === 1) { segs.push({ x1: M.w * 0.12, x2: M.w * 0.3, y, deco: true }); segs.push({ x1: M.w * 0.66, x2: M.w * 0.86, y, deco: true }); } continue; }
      const narrow = M.w <= 1000 && tiers > 5;
      while (x < M.w - 90) {
        const len = narrow ? 140 + srand() * 220 : 170 + srand() * 260;
        const x2 = Math.min(x + len, M.w - 20);
        if (x2 - x > 90) segs.push({ x1: Math.round(x), x2: Math.round(x2), y, wood: !!M.wood && srand() < 0.6 });
        x = x2 + (narrow ? 60 + srand() * 110 : 90 + srand() * 200);
      }
    }
  }
  if (!M.fixed && !M.bridge && M.kind !== 'town') addSlopes(M, segs, floorY);
  if (!M.fixed && !M.bridge) {
    // ropes: every raised platform gets one or two ropes down to whatever is beneath it
    for (const s of segs) {
      if (s.floor || s.slope || s.noRope) continue;
      const n = (s.x2 - s.x1) > 300 ? 2 : 1;
      let made = 0;
      for (let tries = 0; tries < 12 && made < n; tries++) {
        const x = Math.round(s.x1 + 18 + srand() * (s.x2 - s.x1 - 36));
        if (ropes.some(r => Math.abs(r.x - x) < 40 && r.top === s.y)) continue;
        let below = null;
        for (const o of segs) if (!o.slope && o.y > s.y && x >= o.x1 + 6 && x <= o.x2 - 6 && (!below || o.y < below.y)) below = o;
        if (!below) continue;
        if (made === 0 && tries < 8 && below.y - s.y > TIER * 1.5) continue;   // prefer short ropes
        ropes.push({ x, top: s.y, bottom: below.y }); made++;
      }
    }
  }
  M.segs = segs; M.ropes = ropes;
  placeExtras(M);
  M.built = true;
  return M;
}
// layout styles, so neighbouring fields don't all look alike
function pickStyle(M) {
  if (M.style) return M.style;
  const r = srand(), tall = M.h >= 900;
  if (!M.tiers) return 'tiers';
  if (tall) return r < 0.4 ? 'stack' : r < 0.7 ? 'islands' : 'tiers';
  return r < 0.3 ? 'tiers' : r < 0.55 ? 'islands' : r < 0.8 ? 'terrace' : 'stack';
}
function genStyled(M, segs, floorY) {
  const top = Math.max(70, floorY - (M.tiers || 2) * TIER);
  if (M.style === 'vertical') return genVertical(M, segs, floorY);
  if (M.style === 'islands') {
    // many short floating platforms at uneven heights
    const rows = Math.max(2, Math.round((floorY - top) / 64));
    for (let r = 1; r <= rows; r++) {
      const y = Math.round(floorY - r * (floorY - top) / rows + (srand() - 0.5) * 16);
      let x = 30 + srand() * 140;
      while (x < M.w - 80) { const len = 70 + srand() * 110, x2 = Math.min(x + len, M.w - 20); if (x2 - x > 60) segs.push({ x1: Math.round(x), x2: Math.round(x2), y, wood: !!M.wood && srand() < 0.5 }); x = x2 + 70 + srand() * 150; }
    }
  } else if (M.style === 'stack') {
    // columns of stacked ledges with bridges between some of them
    const cols = []; for (let x = 120 + srand() * 80; x < M.w - 120; x += 240 + srand() * 140) cols.push(Math.round(x));
    for (const cx of cols) {
      const w = 110 + srand() * 70;
      for (let y = floorY - 80 - Math.round(srand() * 10); y >= top; y -= 78 + Math.round(srand() * 16)) segs.push({ x1: Math.round(cx - w / 2), x2: Math.round(cx + w / 2), y: Math.round(y) });
    }
    for (let i = 0; i + 1 < cols.length; i++) if (srand() < 0.6) { const y = Math.round(floorY - (1 + Math.floor(srand() * 3)) * 82); if (y > top) segs.push({ x1: cols[i] + 40, x2: cols[i + 1] - 40, y, wood: true }); }
  } else if (M.style === 'terrace') {
    // rising and falling terraces you can walk and jump up, with a ledge or two above
    let x = 80 + srand() * 100, h = 1;
    while (x < M.w - 140) {
      const len = 120 + srand() * 140, y = floorY - h * 20;
      segs.push({ x1: Math.round(x), x2: Math.round(Math.min(x + len, M.w - 40)), y });
      x += len - 10; h += srand() < 0.6 ? 1 : -1; h = clamp(h, 1, Math.max(1, Math.floor((floorY - top) / 20)));
    }
    for (let i = 0; i < 2; i++) { const x0 = 100 + srand() * (M.w - 400); segs.push({ x1: Math.round(x0), x2: Math.round(x0 + 160 + srand() * 120), y: Math.round(top + srand() * 30) }); }
  }
}
// the look-test map, kept as the island's set piece
function layoutBluff(M) {
  const F = M.h - 48;
  M.floorY = F;
  M.segs = [
    { x1: 0, x2: M.w, y: F, floor: true },
    { x1: 120, x2: 440, y: 584 }, { x1: 620, x2: 980, y: 584 }, { x1: 1160, x2: 1480, y: 584 },
    { x1: 300, x2: 700, y: 496 }, { x1: 860, x2: 1300, y: 496 },
    { x1: 80, x2: 380, y: 408 }, { x1: 560, x2: 900, y: 408 }, { x1: 1100, x2: 1500, y: 408 },
    { x1: 700, x2: 1060, y: 320 }, { x1: 1380, x2: 1540, y: 320 },
    { x1: 560, x2: 612, y: 628, wood: true }, { x1: 1040, x2: 1092, y: 452, wood: true }, { x1: 1336, x2: 1372, y: 364, wood: true }
  ];
  M.ropes = [[300, 584, 672], [800, 584, 672], [1300, 584, 672], [400, 496, 584], [940, 496, 584], [1200, 496, 584], [340, 408, 496], [640, 408, 496], [1150, 408, 496], [760, 320, 408], [1460, 320, 408]]
    .map(([x, top, bottom]) => ({ x, top, bottom }));
  M.mobs = [['slime', 8], ['sprout', 6], ['crab', 7]];
  M.bluffLantern = { x: 880, y: 320 };
  M.chestAt = { x: 1500, y: 320 };
  M.hushTop = 404;
  placeExtras(M);
  M.built = true;
  return M;
}
function topSeg(M) { let t = null; for (const s of M.segs) if (!s.floor && !s.slope && (!t || s.y < t.y || (s.y === t.y && s.x2 > t.x2))) t = s; return t || M.segs[0]; }
function placeExtras(M) {
  // lamps: one every so often on the floor and on a few platforms
  const lamps = [];
  const F = M.segs[0];
  const step = M.kind === 'town' ? 170 : 300;
  for (let x = 90 + srand() * 80; x < M.w - 60; x += step + srand() * 120) lamps.push({ x: Math.round(x), y: F.y, ph: srand() * 6 });
  for (const s of M.segs) if (!s.floor && !s.slope && srand() < (THEMES[M.theme].cave ? 0.5 : 0.3)) lamps.push({ x: Math.round(s.x1 + 14 + srand() * (s.x2 - s.x1 - 28)), y: s.y, ph: srand() * 6 });
  M.lamps = lamps;
  const shrooms = [];
  const dens = M.theme === 'pond' ? 1.6 : M.theme === 'forest' || M.theme === 'roots' ? 0.8 : M.theme === 'beach' ? 0.6 : 0.25;
  for (const s of M.segs) {
    if (s.wood || s.bridge || s.slope) continue;
    const n = Math.round((s.x2 - s.x1) / 180 * dens);
    for (let i = 0; i < n; i++) shrooms.push({ x: Math.round(s.x1 + 12 + srand() * (s.x2 - s.x1 - 24)), y: s.y, ph: srand() * 6, pink: M.theme === 'roots' || srand() < 0.2 });
  }
  M.shrooms = shrooms;
  M.flies = Array.from({ length: Math.round(M.w / 60) }, () => ({ x: srand() * M.w, y: 40 + srand() * (F.y - 60), ph: srand() * 6, sp: 0.3 + srand() * 0.5 }));
  M.mists = Array.from({ length: Math.round(M.w / 130) }, (_, i) => ({ x: i * 130 + srand() * 60, y: F.y - srand() * 6, r: 60 + srand() * 30, sp: 3 + srand() * 5 }));
}
// where a portal sits for a given side code
function portalPos(M, side) {
  layoutMap(M.id);
  const F = M.segs[0];
  if (side === 'l') return { x: 64, y: F.y };
  if (side === 'r') return { x: M.w - 64, y: F.y };
  if (side === 'tl' || side === 'tr') { const t = topSeg(M); return side === 'tl' ? { x: t.x1 + 20, y: t.y } : { x: t.x2 - 20, y: t.y }; }
  if (side.startsWith('d@')) return { x: +side.slice(2), y: F.y, door: true };
  return { x: M.w / 2, y: F.y };
}
for (const id in MAPS) MAPS[id].id = id;
function portalsOf(id) {
  const out = [];
  for (const [a, sa, b, sb, label] of LINKS) {
    if (a === id) out.push(Object.assign(portalPos(MAPS[a], sa), { to: b, toSide: sb, side: sa, label: label || MAPS[b].name, key: a + '>' + b }));
    if (b === id) out.push(Object.assign(portalPos(MAPS[b], sb), { to: a, toSide: sa, side: sb, label: (label && a === 'k1') ? 'Kettle Cross' : (label || MAPS[a].name), key: b + '>' + a }));
  }
  return out;
}
const TRAVEL_POINTS = Object.keys(MAPS).filter(id => MAPS[id].travel);

// ---------------------------------------------------------------- slopes and vertical climbs
// A sloped platform: { slope: true, x1, y1, x2, y2, y } where y is the higher end (for sorting).
function slopeSeg(x1, y1, x2, y2, o) { return Object.assign({ slope: true, x1: Math.round(x1), x2: Math.round(x2), y1: Math.round(y1), y2: Math.round(y2), y: Math.min(Math.round(y1), Math.round(y2)) }, o || {}); }
// Some flat platforms become humps or dips; some low platforms get a ramp you hop onto from the ground.
function addSlopes(M, segs, F) {
  if (M.style === 'vertical') return;
  const raised = segs.filter(s => !s.floor && !s.slope && !s.deco);
  for (const s of raised.slice()) {
    const w = s.x2 - s.x1;
    if (w < 200 || srand() > 0.35) continue;
    const q = Math.round(w * (0.22 + srand() * 0.1)), h = Math.round((srand() < 0.6 ? 1 : -1) * (8 + srand() * 10));
    const a = s.x1 + q, b = s.x2 - q, i = segs.indexOf(s), o = { wood: s.wood };
    segs.splice(i, 1, slopeSeg(s.x1, s.y, a, s.y - h, o), { x1: a, x2: b, y: s.y - h, wood: s.wood }, slopeSeg(b, s.y - h, s.x2, s.y, o));
  }
  if (srand() < 0.75) {
    const low = segs.filter(s => !s.floor && !s.slope && F - s.y > 30 && F - s.y <= 110).sort(() => srand() - 0.5);
    let made = 0;
    for (const s of low) {
      if (made >= 2) break;
      const rise = F - 8 - s.y, run = Math.round(rise * (1.6 + srand() * 0.5)), right = srand() < 0.5;
      const xa = right ? s.x2 : s.x1, xb = right ? s.x2 + run : s.x1 - run;
      if (xb < 120 || xb > M.w - 120) continue;
      if (segs.some(o => o !== s && !o.floor && Math.min(xa, xb) < o.x2 && Math.max(xa, xb) > o.x1 && o.y > s.y - 10 && o.y < F - 4)) continue;
      segs.push(right ? slopeSeg(xa, s.y, xb, F - 8, { wood: true, ramp: true }) : slopeSeg(xb, F - 8, xa, s.y, { wood: true, ramp: true }));
      made++;
    }
  }
}
// Tall, narrow maps you climb: ramps, ledges reached by rope, and little hop-up steps, zigzagging to the top.
function genVertical(M, segs, F) {
  const W = M.w;
  let cur = { x1: 40, x2: W - 40, y: F }, side = srand() < 0.5 ? -1 : 1, n = 0;
  while (cur.y > 150) {
    const r = srand(), mid = W / 2;
    let next;
    if (r < 0.38) {
      // ramp up from the end of this platform, then a landing
      const rise = 46 + Math.round(srand() * 30), run = Math.round(rise * (1.7 + srand() * 0.4)), land = 110 + Math.round(srand() * 70);
      let start = side > 0 ? Math.min(cur.x2, mid + 60) : Math.max(cur.x1, mid - 60);
      if (cur === segs[0] || cur.y === F) start = side > 0 ? 120 : W - 120;
      let end = start + side * run;
      if (end + side * land > W - 30 || end + side * land < 30) { side = -side; start = side > 0 ? Math.max(cur.x1, 60) : Math.min(cur.x2, W - 60); end = start + side * run; }
      const y0 = cur.y === F ? F - 8 : cur.y, y1 = y0 - rise;
      segs.push(side > 0 ? slopeSeg(start, y0, end, y1, { wood: !!M.wood }) : slopeSeg(end, y1, start, y0, { wood: !!M.wood }));
      next = side > 0 ? { x1: end, x2: Math.min(W - 30, end + land), y: y1 } : { x1: Math.max(30, end - land), x2: end, y: y1 };
      segs.push(Object.assign({ wood: !!M.wood && srand() < 0.5, noRope: true }, next));
    } else if (r < 0.75) {
      // a ledge above, reached by a rope from this platform
      const up = 64 + Math.round(srand() * 22), wdt = 150 + Math.round(srand() * 110);
      const ov = 60 + Math.round(srand() * 30);
      let x1 = side > 0 ? cur.x2 - ov : cur.x1 + ov - wdt;
      x1 = clamp(x1, 30, W - 30 - wdt);
      next = { x1, x2: x1 + wdt, y: cur.y - up, wood: !!M.wood && srand() < 0.5 };
      segs.push(next);
    } else {
      // little steps you hop up
      let x = side > 0 ? cur.x2 - 50 : cur.x1 - 20, y = cur.y;
      if (x < 30 || x > W - 100) { side = -side; x = side > 0 ? cur.x2 - 50 : cur.x1 - 20; }
      x = clamp(x, 30, W - 100) - side * 50;
      for (let k = 0; k < 3; k++) {
        y -= 18; x = clamp(x + side * 50, 30, W - 100);
        next = { x1: Math.round(x), x2: Math.round(x + 70), y, wood: true, noRope: true };
        segs.push(next);
      }
      next = { x1: clamp(next.x1 - 40, 30, W - 200), x2: 0, y: y - 18 };
      next.x2 = next.x1 + 150; segs.push(next);
    }
    cur = next; side = -side; n++;
  }
  // a wide top platform for the way out
  const top = { x1: 60, x2: W - 60, y: cur.y - 70 };
  if (top.y > 60) segs.push(top);
}
// ropes end above the ground, so you jump to catch them; ropes short enough to jump are dropped
function prepRopes(M) {
  if (M.ropesPrepped) return;
  M.ropes = M.ropes.filter(r => r.bottom - r.top > 26);
  for (const r of M.ropes) { r.foot = r.bottom; r.bottom = r.foot - 18; }
  M.ropesPrepped = true;
}
