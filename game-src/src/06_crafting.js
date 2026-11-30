// =====================================================================
//  crafting: turn monster materials into gear, potions and inscriptions
//  Crafting never fails. Crafted equipment is always at least Fine, and
//  sometimes Rare, so it is the dependable way to gear up now that
//  equipment drops are scarce.
// =====================================================================
const STATIONS = {
  forge: { name: 'Forge', blurb: 'Weapons and armour. Always Fine quality, sometimes Rare.' },
  kitchen: { name: 'Kitchen', blurb: 'Potions in batches, cheaper than buying them.' },
  scribe: { name: 'Scribe\'s desk', blurb: 'Upgrade inscriptions, and the rare Clean Slate.' },
  lanterns: { name: 'Lantern bench', blurb: 'Hand-lanterns and lantern oil for the dark of floor 2.' }
};
const RECIPES = [];
function R(station, out, n, needs, glim, lvl, extra) { RECIPES.push(Object.assign({ id: station + ':' + out, station, out, n, needs, glim, lvl }, extra || {})); }
// armour tiers 2-4 (levels 10, 15, 20): each slot asks for materials from different regions, so crafting a full set means travelling
const ARMOUR_MATS = {
  2: ['shroom_cap', 'beetle_shell', 'wisp_essence', 'rat_tail', 'seed_husk'],
  3: ['boar_tusk', 'torn_page', 'bilge_claw', 'pond_gel', 'golem_core'],
  4: ['moth_wing', 'thorn_barb', 'ember_shell', 'moon_dust', 'barnacle']
};
['hat', 'top', 'bottom', 'shoes', 'gloves'].forEach((slot, i) => {
  for (const t of [2, 3, 4]) {
    const m = ARMOUR_MATS[t], a = m[i], b = m[(i + 2) % 5];
    R('forge', slot + '_' + t, 1, [[a, 4 + t], [b, 2 + t]], [0, 0, 120, 320, 700][t], ARMOUR_TIERS[t].lvl);
  }
});
const WEAPON_MATS = {
  vanguard: [[['beetle_shell', 12], ['golem_core', 3]], [['ember_shell', 10], ['golem_core', 8]]],
  arcanist: [[['wisp_essence', 12], ['torn_page', 4]], [['moon_dust', 10], ['torn_page', 10]]],
  ranger: [[['boar_tusk', 10], ['shroom_cap', 8]], [['boar_tusk', 15], ['thorn_barb', 6]]],
  shade: [[['rat_tail', 12], ['bilge_claw', 6]], [['barnacle', 8], ['brine_tail', 10]]]
};
for (const c in WEAPON_MATS) { R('forge', c + '_w1', 1, WEAPON_MATS[c][0], 500, 15); R('forge', c + '_w2', 1, WEAPON_MATS[c][1], 1200, 20); }
R('kitchen', 'red_potion', 5, [['slime_gel', 3]], 20, 1);
R('kitchen', 'blue_potion', 5, [['wisp_essence', 2]], 40, 8);
R('kitchen', 'orange_potion', 5, [['pond_gel', 2], ['shroom_cap', 2]], 60, 10);
R('kitchen', 'white_potion', 5, [['moth_wing', 2], ['spore_sac', 2]], 150, 18);
R('kitchen', 'mana_draught', 5, [['moon_dust', 2], ['wisp_essence', 3]], 110, 15);
R('kitchen', 'return_wick', 3, [['seed_husk', 4], ['slime_gel', 2]], 30, 1);
R('kitchen', 'lantern_tonic', 1, [['moon_dust', 3], ['hush_ash', 2]], 200, 20);
R('scribe', 'scroll_steady', 1, [['torn_page', 3], ['root_knot', 1]], 80, 12);
R('scribe', 'scroll_bold', 1, [['torn_page', 6], ['hush_ash', 3], ['golem_core', 2]], 600, 18);
R('scribe', 'clean_slate', 1, [['bark_plate', 5], ['moon_dust', 5], ['hush_ash', 5]], 2000, 20);

function canCraft(r) { return S.lvl >= r.lvl && S.glim >= r.glim && r.needs.every(([id, n]) => countItem(id) >= n); }
function craft(id) {
  const r = RECIPES.find(x => x.id === id); if (!r || !canCraft(r)) return;
  for (const [it, n] of r.needs) removeItem(it, n);
  S.glim -= r.glim;
  if (EQUIP[r.out]) {
    const grade = Math.random() < 0.15 ? 'rare' : 'fine';
    addItem(r.out, 1, false, grade);
    toast(grade === 'rare' ? 'RARE CRAFT!' : 'CRAFTED', grade === 'rare' ? '#ff77a8' : '#a7f070', idef(r.out).name.toUpperCase());
  } else { addItem(r.out, r.n, false); toast('CRAFTED', '#a7f070', (r.n > 1 ? r.n + ' X ' : '') + idef(r.out).name.toUpperCase()); }
  sfx.equip(); save();
}
