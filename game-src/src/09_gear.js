// =====================================================================
//  gear rule: equipment for levels ending in 5 is crafted, never sold;
//  equipment for levels ending in 0 is sold in shops, never crafted.
//  Boss drops, relics, rares and lanterns are outside the rule.
// =====================================================================
const isCraftTier = d => d.lvl % 10 === 5 && !d.rare && !d.relic && d.slot !== 'lantern';
const isShopTier = d => d.lvl > 0 && d.lvl % 10 === 0 && !d.rare && !d.relic && d.slot !== 'lantern';

// trainee weapons, handed over by the class master at level 8 (the level-10 weapon is then a shop upgrade)
const TRAINEE = { vanguard: 'Trainee Sword', arcanist: 'Trainee Wand', ranger: 'Trainee Bow', shade: 'Trainee Knives' };
for (const c in TRAINEE) { EQUIP[c + '_w0'].lvl = 10; eq(c + '_wt', { name: TRAINEE[c], slot: 'weapon', cls: c, lvl: FIRST_JOB, att: 26, icon: WEAPON_LINES[c].icon, col: '#94b0c2', price: 60 }); }
for (const c in TRAINEE) { const d = EQUIP[c + '_w5']; if (!d.price) d.price = 9000; }
for (const slot in ARMOUR_SLOTS) { const d = EQUIP[slot + '_6']; if (d && !d.price) d.price = slot === 'top' ? 7500 : 5000; }

// crafting recipes: drop shop-tier equipment, add the missing craft tiers (level 5 gear)
for (let i = RECIPES.length - 1; i >= 0; i--) { const d = EQUIP[RECIPES[i].out]; if (d && isShopTier(d)) RECIPES.splice(i, 1); }
R('forge', 'ash_cudgel', 1, [['slime_gel', 8], ['seed_husk', 4]], 60, 5);
['hat', 'top', 'bottom', 'shoes', 'gloves'].forEach((slot, i) => {
  const m = ['slime_gel', 'seed_husk', 'crab_claw', 'slime_gel', 'crab_claw'];
  R('forge', slot + '_1', 1, [[m[i], 5], [m[(i + 2) % 5], 3]], 40, 5);
});

// shops: take crafted tiers out, put the shop tiers in
const ARMOUR_OF = t => ['hat', 'top', 'bottom', 'shoes', 'gloves'].map(s => s + '_' + t);
const CLASS_SHOP = { hollow_shop: 'ranger', crag_shop: 'vanguard', spire_shop: 'arcanist', salt_shop: 'shade' };
for (const id in NPCS) {
  const n = NPCS[id]; if (!n.shop) continue;
  n.shop = n.shop.filter(x => !(EQUIP[x] && isCraftTier(EQUIP[x])));
  if (CLASS_SHOP[id]) n.shop.push(CLASS_SHOP[id] + '_w2');
}
NPCS.garran.shop = NPCS.garran.shop.filter(x => !EQUIP[x]).concat(['vanguard_w0', 'arcanist_w0', 'ranger_w0', 'shade_w0', 'vanguard_w2', 'arcanist_w2', 'ranger_w2', 'shade_w2'], ARMOUR_OF(2), ARMOUR_OF(4));
NPCS.hobb.shop = NPCS.hobb.shop.filter(x => !EQUIP[x]).concat(['vanguard_w5', 'arcanist_w5', 'ranger_w5', 'shade_w5'], ARMOUR_OF(6));
NPCS.wick_shop.shop = NPCS.wick_shop.shop.filter(x => !EQUIP[x]).concat(ARMOUR_OF(6));
// Pell on Driftwood Isle can now patch together level 5 gear
NPCS.pell.craft = 'forge';
