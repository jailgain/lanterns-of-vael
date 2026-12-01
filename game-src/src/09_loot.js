// =====================================================================
//  loot: five rarity tiers, pristine material variants, boss materials,
//  Lantern Crowns, and relics with abilities of their own.
// =====================================================================
const RARITY = { common: 1 / 10, uncommon: 1 / 100, rare: 1 / 1000, very_rare: 1 / 10000, legendary: 1 / 100000 };
const RARITY_NAME = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', very_rare: 'Very rare', legendary: 'Legendary' };
// what an ordinary monster can drop, and how often (rares and bosses keep their own tables)
const LOOT = { material: 'common', pristine: 'uncommon', potion: 'uncommon', equipment: 'rare', steady: 'very_rare', bold: 'very_rare', reckless: 'very_rare', slate: 'legendary', relic: 'legendary' };
const QUEST_MAT_CHANCE = 0.5;   // a material an active quest is asking for drops this often instead

// pristine variants: every ordinary monster's material has an uncommon, better version
for (const id in MON) {
  const d = MON[id]; if (d.boss || d.rare) continue;
  for (const [it] of d.drops) {
    const b = ITEMS[it]; if (!b || ITEMS[it + '_fine'] || b.type !== 'etc') continue;
    ITEMS[it + '_fine'] = Object.assign({}, b, { name: 'Pristine ' + b.name, price: (b.price || 4) * 12, fine: true, desc: 'An uncommon, flawless ' + b.name.toLowerCase() + '. Used for higher skill ranks.' });
  }
}
// boss materials (no limit: fight the boss again for more) and the Lantern Crown
ITEMS.moss_heartwood = { name: 'Mossback Heartwood', type: 'etc', icon: ITEMS.bark_plate.icon, col: '#38b764', price: 200, boss: true, desc: 'From the Mossback. Ranks 8 to 10 of castaway skills.' };
ITEMS.warden_sigil = { name: 'Warden\'s Sigil', type: 'etc', icon: ITEMS.golem_core.icon, col: '#ffcd75', price: 400, boss: true, desc: 'From the Gatewarden. Ranks 8 to 10 of first-job skills.' };
ITEMS.jaw_ember = { name: 'Lanternjaw Ember', type: 'etc', icon: ITEMS.golem_core.icon, col: '#ef7d57', price: 600, boss: true, desc: 'From Old Lanternjaw. Used in level 30 lanterns and sold for a good price.' };
ITEMS.lantern_crown = { name: 'Lantern Crown', type: 'etc', icon: ITEMS.light_shard ? ITEMS.light_shard.icon : ITEMS.golem_core.icon, col: '#fff6c9', price: 0, boss: true, desc: 'Given for completing a floor. Needed to take any skill to rank 10.' };
const BOSS_MAT = { mossback: 'moss_heartwood', gatewarden: 'warden_sigil', lanternjaw: 'jaw_ember', mothergloam: 'gloam_pearl', cinderstag: 'stag_ember', bellwether: 'bell_tongue' };

// scrolls and Clean Slates can't be crafted; Trial Tokens buy them at a steep price
for (let i = RECIPES.length - 1; i >= 0; i--) if (/^scroll_|^clean_slate$/.test(RECIPES[i].out)) RECIPES.splice(i, 1);
for (const t of TOKEN_SHOP) { if (t[0] === 'scroll_bold') t[1] = 40; if (t[0] === 'clean_slate') t[1] = 60; }

// ---------------------------------------------------------------- relics
// Each relic is a tiny version of a monster that rides on your head and lends you that monster's trick.
// The bond grows as you defeat more of its kind while wearing it, strengthening the trick (bond 1 to 5).
const BOND_AT = [0, 100, 300, 800, 2000];
const RELIC_FX = {
  slime:  { name: 'Bubble',          text: b => `Once every ${120 - 15 * b}s, a hit that would knock you out leaves you on 1 HP instead.` },
  sprout: { name: 'Sapling',         text: b => `Recover ${1 + b} HP per second, even in a fight.`, st: b => ({ hpRegenAlways: 1 + b }) },
  crab:   { name: 'Hard Shell',      text: b => `${6 + 2 * b}% chance to block a hit completely.`, st: b => ({ block: 6 + 2 * b }) },
  beetle: { name: 'Carapace',        text: b => `Defence +${10 + 4 * b}%.`, st: b => ({ defPct: 10 + 4 * b }) },
  golem:  { name: 'Stonebody',       text: b => `Hits never knock you back or stun you. Max HP +${4 + 2 * b}%.`, st: b => ({ steady: 1, hpPct: 4 + 2 * b }) },
  wisp:   { name: 'Will-o\'-light',  text: b => `Your light reaches ${20 + 5 * b}px further in the dark, and you recover ${(0.3 + 0.1 * b).toFixed(1)} more MP per second.`, st: b => ({ lightPlus: 20 + 5 * b, mpRegen: 0.3 + 0.1 * b }) },
  moth:   { name: 'Lure',            text: b => `Drops fly to you from ${60 + 20 * b}px away.`, st: b => ({ magnet: 60 + 20 * b }) },
  boar:   { name: 'Stampede',        text: b => `Every ${12 - b}s, your next hit deals 60% more and knocks the monster flying.`, st: b => ({ stampede: 12 - b }) },
  rat:    { name: 'Scavenger',       text: b => `${10 + 5 * b}% more glim from every drop.`, st: b => ({ glimPct: 10 + 5 * b }) },
  cap:    { name: 'Spore Burst',     text: b => `When you are hit, spores burst out and deal ${40 + 15 * b}% of your top damage to monsters close by.`, st: b => ({ spores: 0.4 + 0.15 * b }) },
  page:   { name: 'Margin Notes',    text: b => `Skills cost ${8 + 3 * b}% less MP.`, st: b => ({ mpCut: 8 + 3 * b }) },
  person: { name: 'Second Shadow',   text: b => `${4 + 2 * b}% chance to slip any hit completely.`, st: b => ({ dodge: 4 + 2 * b }) },
  thorn:  { name: 'Thornback',       text: b => `Monsters that hurt you take ${25 + 10 * b}% of the damage back.`, st: b => ({ reflect: 25 + 10 * b }) },
};
function relicType(id) { return id && id.startsWith('relic_') ? id.slice(6) : null; }
function relicFam(type) { return MON[type] ? MON[type].base : null; }
function bondKills(type) { return (S.bond && S.bond[type]) || 0; }
function bondLevel(type) { const k = bondKills(type); let b = 1; for (let i = 1; i < BOND_AT.length; i++) if (k >= BOND_AT[i]) b = i + 1; return b; }
function wornRelic() { const r = S && S.worn && S.worn.relic; const t = r && relicType(r.id); return t && RELIC_FX[relicFam(t)] ? t : null; }
function relicStats(st) {
  const t = wornRelic(); if (!t) return;
  const fx = RELIC_FX[relicFam(t)]; if (!fx.st) return;
  const add = fx.st(bondLevel(t));
  for (const k in add) st[k] = (st[k] || 0) + add[k];
}
// relic descriptions read live, so the bag shows the current bond
for (const id in EQUIP) {
  const t = relicType(id); if (!t || !RELIC_FX[relicFam(t)]) continue;
  const fx = RELIC_FX[relicFam(t)], nm = MON[t].name;
  Object.defineProperty(EQUIP[id], 'desc', { configurable: true, enumerable: true, get() {
    const b = S ? bondLevel(t) : 1, next = BOND_AT[b];
    const ceil = relicCeiling(t), growing = S && S.lvl < ceil;
    return 'Legendary. A tiny ' + nm + ' rides on your head. ' + fx.name + ': ' + fx.text(b) + ' Its stats ' + (growing ? 'grow with your level until level ' + ceil : 'stopped growing at level ' + ceil) + (b < 5 ? '; a deeper bond raises that' : '') + '. Bond ' + b + '/5' + (next !== undefined ? ' (' + bondKills(t) + '/' + next + ' ' + nm + 's defeated while worn).' : ', the deepest bond.');
  } });
}
// Relic stats grow with your level, but only up to a ceiling: the monster's level plus 10 at bond 1,
// rising by 5 per bond level to plus 30 at bond 5. Past the ceiling they stop growing while your gear keeps
// improving, so every relic eventually falls off as a stat source; its trick stays.
const relicReach = t => 5 + 5 * bondLevel(t);
const relicCeiling = t => MON[t].lvl + relicReach(t);
function relicGear(it) {
  const d = EQUIP[it.id], t = relicType(it.id), L = Math.min(S.lvl, relicCeiling(t));
  // anything inscriptions added on top of the base stays on top
  return { att: 1 + Math.floor(L / 6) + ((it.att || 0) - (d.att || 0)), def: 2 + Math.floor(L / 3) + ((it.def || 0) - (d.def || 0)), hp: 5 * L,
    extra: 2 + Math.floor(L / 4) + ((it.extra || 0) - (d.mainStat || 0)), level: L, ceiling: relicCeiling(t) };
}
function relicOnKill(m) {
  const t = wornRelic(); if (!t || m.type !== t) return;
  S.bond = S.bond || {}; const before = bondLevel(t); S.bond[t] = (S.bond[t] || 0) + 1;
  if (bondLevel(t) > before) { toast('BOND ' + bondLevel(t) + ': LITTLE ' + MON[t].name.toUpperCase(), '#ff77a8', RELIC_FX[relicFam(t)].name.toUpperCase() + ' GROWS STRONGER'); recalc(); }
}
// the slime's bubble: a once-in-a-while save from a knock-out
function relicSave() {
  const t = wornRelic(); if (!t || relicFam(t) !== 'slime') return false;
  if ((P.bubbleT || 0) > 0) return false;
  P.bubbleT = 120 - 15 * bondLevel(t);
  S.hp = 1; num(P.x, P.y - 40, 'BUBBLE!', 'heal'); burst(P.x, P.y - 12, 30, '#73eff7', 80, 0.8, 40);
  return true;
}
// Lantern Crowns: one for each floor completed
function grantCrown(floor) {
  S.flags['crown' + floor] = true; addItem('lantern_crown', 1, true);
  after(3, () => toast('LANTERN CROWN', '#fff6c9', 'FOR COMPLETING FLOOR ' + floor + '. TAKES A SKILL TO RANK 10'));
}
