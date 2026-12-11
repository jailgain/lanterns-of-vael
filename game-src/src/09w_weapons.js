// =====================================================================
//  weapons replace classes (beta phase 1B)
//  Six weapon types. Your weapon decides your basic attack; swapping
//  between two weapon slots is instant and does a free draw strike;
//  switching weapons inside 3 seconds builds a chain bonus.
//  Effects (Marked, Stunned, Burning, Airborne) live in 12_world.js.
// =====================================================================
// dur: seconds per basic attack. mult is set so damage per second is about level across types,
// with the greatsword trading a little single-target speed for hitting two.
const WTYPES = {
  sword:      { name: 'Sword and shield', short: 'SWORD', basic: 'melee', reach: 32, dur: 0.40, mult: 1.20, targets: 1, icon: 'sword', col: ['#a0a7b8', '#f4f4f4'], blurb: 'Close range, a shield for defence.' },
  greatsword: { name: 'Greatsword', short: 'GREATSWORD', basic: 'melee', reach: 42, dur: 0.55, mult: 1.50, targets: 2, icon: 'greatsword', col: ['#566c86', '#c9ccd6'], blurb: 'Slow, wide swings that hit two at once.' },
  staff:      { name: 'Staff', short: 'STAFF', basic: 'bolt', reach: 55, dur: 0.45, mult: 1.20, targets: 1, icon: 'staff', col: ['#8f563b', '#73eff7'], blurb: 'Homing bolts at medium range.' },
  bow:        { name: 'Longbow', short: 'LONGBOW', basic: 'arrow', reach: 105, dur: 0.45, mult: 1.20, targets: 1, icon: 'bow', col: ['#8f563b', '#c28569'], blurb: 'The longest reach.' },
  daggers:    { name: 'Daggers', short: 'DAGGERS', basic: 'melee', reach: 26, dur: 0.30, mult: 0.90, targets: 1, crit: 5, icon: 'knife', col: ['#a0a7b8', '#f4f4f4'], blurb: 'Very close, very fast, more critical hits.' },
  stars:      { name: 'Throwing stars', short: 'STARS', basic: 'star', reach: 95, dur: 0.45, mult: 0.60, targets: 1, shots: 2, icon: 'star', col: ['#c9ccd6', '#ffcd75'], blurb: 'Two stars at a time, in parallel lines.' }
};
const WTYPE_ORDER = ['sword', 'greatsword', 'staff', 'bow', 'daggers', 'stars'];
const LEGACY_WTYPE = { vanguard: 'sword', arcanist: 'staff', ranger: 'bow', shade: 'daggers', castaway: 'sword' };
const wtypeOf = it => { if (!it) return 'sword'; const d = EQUIP[it.id]; return (d && (d.wtype || LEGACY_WTYPE[d.cls])) || 'sword'; };
const curW = () => wtypeOf(S && S.worn && S.worn.weapon);
const WT = () => WTYPES[curW()];

// ---------------------------------------------------------------- weapon items, levels 1 to 20
// levels ending in 0 (and the level 1 starters) are sold; levels ending in 5 are crafted
const WEAPON_TIERS = [[1, 15, 60], [5, 24, 0], [10, 30, 400], [15, 40, 0], [20, 52, 2600]];
const WEAPON_NAMES = {
  sword:      ['Training Sword', 'Cliffsteel Sword', 'Guard Sword', 'Knight\'s Blade', 'Gatewarden Brand'],
  greatsword: ['Training Greatsword', 'Heavy Cleaver', 'Iron Greatsword', 'Rootsplitter', 'Warden\'s Claymore'],
  staff:      ['Willow Staff', 'Ember Staff', 'Lakeglass Staff', 'Spire Staff', 'Lamp-heart Staff'],
  bow:        ['Hunting Bow', 'Ash Longbow', 'Yew Longbow', 'Hollowheart Bow', 'Warden\'s Greatbow'],
  daggers:    ['Paired Knives', 'Saltsteel Daggers', 'Rogue\'s Daggers', 'Ghostglass Daggers', 'Warden\'s Fangs'],
  stars:      ['Tin Stars', 'Iron Stars', 'Steel Stars', 'Moonsteel Stars', 'Lantern Stars']
};
const TIER_COL = ['#94b0c2', '#c28569', '#38b764', '#41a6f6', '#ffcd75'];
for (const t of WTYPE_ORDER) WEAPON_TIERS.forEach(([lvl, att, price], i) => {
  eq(t + '_' + lvl, { name: WEAPON_NAMES[t][i], slot: 'weapon', wtype: t, cls: null, lvl, att, def: t === 'sword' ? 2 + 2 * i : 0, icon: WTYPES[t].icon, col: TIER_COL[i], price });
});
EQUIP.driftwood_stick.wtype = 'sword'; EQUIP.ash_cudgel.wtype = 'sword';
EQUIP.ash_cudgel.desc = 'A sword-and-shield weapon, minus the shield.';
const weaponIds = lvl => WTYPE_ORDER.map(t => t + '_' + lvl);

// crafting: level 5 from shore materials, level 15 from the inland regions
const WEAPON_CRAFT = {
  sword:      [[['crab_claw', 6], ['slime_gel', 6]], [['beetle_shell', 12], ['golem_core', 3]]],
  greatsword: [[['crab_claw', 8], ['seed_husk', 4]], [['beetle_shell', 10], ['boar_tusk', 6]]],
  staff:      [[['slime_gel', 8], ['seed_husk', 4]], [['wisp_essence', 12], ['torn_page', 4]]],
  bow:        [[['seed_husk', 8], ['slime_gel', 4]], [['boar_tusk', 10], ['shroom_cap', 8]]],
  daggers:    [[['crab_claw', 6], ['seed_husk', 6]], [['rat_tail', 12], ['bilge_claw', 6]]],
  stars:      [[['crab_claw', 5], ['slime_gel', 7]], [['rat_tail', 10], ['wisp_essence', 6]]]
};
// out with the class weapons everywhere floor 1 can reach them
for (let i = RECIPES.length - 1; i >= 0; i--) { const d = EQUIP[RECIPES[i].out]; if (d && d.slot === 'weapon' && d.cls) RECIPES.splice(i, 1); }
for (const t of WTYPE_ORDER) { R('forge', t + '_5', 1, WEAPON_CRAFT[t][0], 60, 5); R('forge', t + '_15', 1, WEAPON_CRAFT[t][1], 500, 15); }
const TOWN_WEAPONS = { crag_shop: ['sword', 'greatsword'], spire_shop: ['staff'], hollow_shop: ['bow'], salt_shop: ['daggers', 'stars'] };
for (const id in NPCS) {
  const n = NPCS[id]; if (!n.shop) continue;
  n.shop = n.shop.filter(x => !(EQUIP[x] && EQUIP[x].slot === 'weapon' && EQUIP[x].cls));
  if (TOWN_WEAPONS[id]) for (const t of TOWN_WEAPONS[id]) n.shop.push(t + '_1', t + '_10');
}
// Garran in Kettle Cross stocks every type: starters, level 10 and level 20
NPCS.garran.shop = weaponIds(1).concat(weaponIds(10), weaponIds(20), NPCS.garran.shop.filter(x => !(EQUIP[x] && EQUIP[x].slot === 'weapon')));
// the trader on Driftwood Isle has the starters, so a second weapon is in reach early
if (NPCS.pell && NPCS.pell.shop) NPCS.pell.shop = NPCS.pell.shop.concat(weaponIds(1));

// ---------------------------------------------------------------- slots, swapping, chains
const CHAIN_WIN = 3, CHAIN_STEP = 0.15, CHAIN_MAX = 3, DRAW_MULT = 1.5, DRAW_CD = 1;
const WEAPON_MASTERS = ['ysolde', 'sorrel', 'rue', 'nell'];
function grantSlot2(by) {
  if ((S.wslots || 1) >= 2) return;
  S.wslots = 2; sfx.lantern();
  toast('SECOND WEAPON SLOT', '#ffcd75', isTouch ? 'EQUIP A SPARE IN THE BAG, THEN TAP SWAP' : 'EQUIP A SPARE IN THE BAG, THEN PRESS W');
  log((by ? NPCS[by].name + ' shows you' : 'You learn') + ' how to carry a second weapon.', '#ffcd75');
  save();
}
// skill shortcuts belong to the weapon type in your hand
const SK_SLOTS = ['sk1', 'sk2', 'sk3', 'sk4', 'sk5'];
function stashBinds(t) { S.wbinds = S.wbinds || {}; const b = {}; for (const k of SK_SLOTS) b[k] = S.binds[k] || null; S.wbinds[t] = b; }
function loadBinds(t) { S.wbinds = S.wbinds || {}; const b = S.wbinds[t]; if (b) for (const k of SK_SLOTS) S.binds[k] = b[k]; }
function swapWeapon() {
  if ((S.wslots || 1) < 2) { toast('ONE WEAPON SLOT', '#94b0c2', 'A WEAPON MASTER CAN TEACH YOU TO CARRY TWO'); return false; }
  if (!S.spare) { toast('NO SECOND WEAPON', '#94b0c2', 'EQUIP ONE IN SLOT 2 FROM THE BAG'); return false; }
  const from = curW();
  stashBinds(from);
  const w = S.worn.weapon; S.worn.weapon = S.spare; S.spare = w;
  const to = curW();
  if (S.wbinds[to]) loadBinds(to); else stashBinds(to);   // a type you haven't held keeps your current shortcuts
  recalc(); refreshTouchSkills(); sfx.equip();
  P.swapT = 0.35;
  burst(P.x, P.y - 12, 10, WTYPES[to].col[1], 40, 0.4, 0);
  // the draw strike: the new weapon's basic attack, harder and free, once a second
  if (P.drawCd <= 0 && P.ko <= 0 && P.stun <= 0 && P.state !== 'climb') {
    P.drawCd = DRAW_CD; P.atkT = 0; startAtk('basic'); P.atkDraw = true; P.drawWin = 0.6;
    chainLink(to, false);
  }
  return true;
}
// a link is any skill (or draw strike) from a different weapon than the last, inside the window
function chainLink(t, move) {
  const c = P.chain;
  if (c && c.t > 0) {
    if (!move && t !== c.w) { c.n = Math.min(CHAIN_MAX, c.n + 1); c.w = t; if (c.n > 0) num(P.x, P.y - 44, 'CHAIN +' + Math.round(c.n * chainStep() * 100) + '%', 'xp'); }
    c.t = chainWin();
  } else if (!move) P.chain = { n: 0, w: t, t: chainWin() };
}
// Swap Mastery (a universal passive) widens the window and adds to each link
const chainWin = () => CHAIN_WIN + ((ST && ST.chainWin) || 0), chainStep = () => CHAIN_STEP + ((ST && ST.chainStep) || 0);
const chainBonus = () => P.chain && P.chain.t > 0 ? P.chain.n * chainStep() : 0;
function wearSpare(uid) {
  if ((S.wslots || 1) < 2) return;
  const k = S.inv.equip.findIndex(e => e.uid === uid); if (k < 0) return;
  const it = S.inv.equip[k], d = EQUIP[it.id];
  if (d.slot !== 'weapon') return;
  if (!canWear(it)) { toast('NEEDS LEVEL ' + d.lvl, '#ff77a8'); return; }
  S.inv.equip.splice(k, 1);
  if (S.spare) S.inv.equip.push(S.spare);
  S.spare = it; sfx.equip(); save();
}
function unwearSpare() { if (!S.spare) return; S.inv.equip.push(S.spare); S.spare = null; save(); }
