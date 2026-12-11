// =====================================================================
//  the skill economy (beta phase 3)
//  Rank costs are written in minutes of grinding at the level the rank is meant for, then turned into glim,
//  materials and pages from a model of what a player earns there. The model is checked by a scripted grind.
//    ranks 2-4: 5 minutes, 1 page · ranks 5-7: 10 minutes, 2 pages
//    ranks 8-10: 15 minutes, 4 pages, a pristine material and a boss material (2 at rank 10)
//  Books: ordinary monsters carry two each (1 in 1,000), mini-bosses two stronger ones (1 in 50),
//  bosses any book of the weapon in your hand that you lack (1 in 10), side quests one each, and now and
//  then one turns up in Vex's bazaar. Every ordinary monster drops loose pages (1 in 60), which pay for any skill;
//  a copy of a book you know is worth 10 pages of that skill.
// =====================================================================
// kills a minute (the balance bot in tests/p5_balance.py manages 30 to 45 on training grounds; 25 allows for a person
// climbing, looting and pausing); glim per kill at monster level L; fallback share of kills that are the material's monster;
// and how much of the material odds a real grind sees (calibrated from the scripted grind in tests/p3_economy.py)
const INCOME = { kpm: 25, glimPerKill: L => 0.6 * L, matShare: 0.45, matSeen: 0.8 };
const RANK_MIN = r => r <= 4 ? 5 : r <= 7 ? 10 : 15;
const RANK_PAGES = r => r <= 4 ? 1 : r <= 7 ? 2 : 4;
const PAGE_CHANCE = 1 / 60, MON_BOOK_CHANCE = 1 / 1000, RARE_BOOK_CHANCE = 1 / 50, BOSS_BOOK_CHANCE = 1 / 10, BAZAAR_BOOK_CHANCE = 0.25;
ITEMS.loose_page = { name: 'Loose Page', type: 'mat', icon: 'page', col: '#e8d9b0', price: 20, desc: 'A page from some skillbook. Pays for ranking up any skill (one page each).' };

// where you'd farm a material: the training ground where its monster is the biggest share of the spawns
const MAT_HOME = {};
function matHome(mat) {
  if (MAT_HOME[mat]) return MAT_HOME[mat];
  let best = { share: INCOME.matShare, lvl: MAT_FROM[mat] ? MAT_FROM[mat].lvl : 1 };
  for (const id of Object.keys(MAP_TEMPLATES)) {
    const mobs = MAPS[id].mobs || [], tot = mobs.reduce((a, [, c]) => a + c, 0); if (!tot || MAPS[id].tpl !== 'train') continue;
    for (const [t, c] of mobs) if (MON[t] && MON[t].drops[0] && MON[t].drops[0][0] === mat && c / tot > (best.map ? best.share : 0)) best = { share: c / tot, lvl: MON[t].lvl, map: id };
  }
  return (MAT_HOME[mat] = best);
}
function tierCost(id, to) {
  const min = RANK_MIN(to), mat = rankMat(id, to), home = matHome(mat);
  // glim at the level of the monsters you farm for the material; materials at their share of that map
  const glim = Math.round(min * INCOME.kpm * INCOME.glimPerKill(home.lvl) / 5) * 5;
  const n = Math.max(1, Math.round(min * INCOME.kpm * home.share * RARITY.common * INCOME.matSeen));
  const mats = [[mat, n]];
  // a pristine material only once a rank's grind is long enough to expect one (ranks 8-10)
  if (to >= 8 && ITEMS[mat + '_fine']) mats.push([mat + '_fine', 1]);
  if (to >= 8) mats.push(['warden_sigil', to === 10 ? 2 : 1]);
  return { glim, mats, pages: RANK_PAGES(to), minutes: min };
}
// pages of this skill first, then loose pages
const pagesHave = id => ((S.pages || {})[id] || 0) + countItem('loose_page');
function payPages(id, n) {
  S.pages = S.pages || {};
  const own = Math.min(n, S.pages[id] || 0); S.pages[id] = (S.pages[id] || 0) - own;
  if (n - own > 0) removeItem('loose_page', n - own);
}

// ---------------------------------------------------------------- who carries which book
// Ordinary floor 1 monsters, weakest first, each take the next two books from a list that starts with the
// simple roles (main, opener, movement) and ends with the payoffs, so early monsters carry early skills.
const BOOK_ROLE_ORDER = ['main', 'opener', 'movement', 'area', 'finisher', 'buff', 'mastery'];
const MON_BOOKS = {};
{
  const placed = new Set(); for (const id of Object.keys(MAP_TEMPLATES)) for (const [t] of (MAPS[id].mobs || [])) placed.add(t);
  const mons = [...placed].map(t => MON[t]).filter(d => d && !d.boss && !d.rare && d.dmgMult > 0).sort((a, b) => a.lvl - b.lvl || (a.id < b.id ? -1 : 1));
  const list = []; for (const r of BOOK_ROLE_ORDER) for (const w of WTYPE_ORDER) list.push(BOOKS.find(id => SKILLS[id].w === w && SKILLS[id].role === r));
  let k = 0; for (const d of mons) { MON_BOOKS[d.id] = [list[k % list.length], list[(k + 1) % list.length]]; k += 2; }
}
const RARE_BOOKS = { bertha: ['sw_guard', 'gs_mast'], matron: ['bw_mast', 'dg_mast'], kingcap: ['st_kindle', 'sr_mast'], ironshell: ['sw_slam', 'gs_sweep'], inkwell: ['st_fireball', 'st_meteor'], whiskers: ['dg_assn', 'sr_rico'] };
const QUEST_BOOKS = { s_marlo: 'recovery', s_netter: 'quick_feet', s_tamsin: 'sw_iron', s_tamsin2: 'gs_blood', s_garran: 'toughness', s_vex: 'swap_mastery', s_holt: 'bw_aim', s_holt2: 'fleet', s_fennick: 'st_ward', s_brakka: 'opportunist', s_quill: 'deep_well', s_quill2: 'sr_partner', s_bry: 'dg_spree', s_bry2: 'shadow_hop', s_fen: 'bw_mast', s_grove: 'gs_mast', s_ashwin: 'sw_guard' };
for (const q in QUEST_BOOKS) if (QUESTS[q]) { const r = QUESTS[q].reward = QUESTS[q].reward || {}; r.items = (r.items || []).concat([['book_' + QUEST_BOOKS[q], 1]]); }
// where a book comes from, for the skills panel
function bookSources(id) {
  const out = [];
  for (const m in MON_BOOKS) if (MON_BOOKS[m].includes(id)) out.push(MON[m].name + ' (rare)');
  for (const m in RARE_BOOKS) if (RARE_BOOKS[m].includes(id)) out.push(MON[m].name + ' (1 in 50)');
  for (const q in QUESTS) { const Q0 = QUESTS[q]; if (!Q0.locked && Q0.reward && (Q0.reward.items || []).some(([i]) => i === 'book_' + id)) out.push('the quest ' + Q0.name); }
  return out;
}
function dropBook(id, m, by, why) {
  dropItem('book_' + id, m.x, by, 0, 'rare');
  after(0.6, () => toast('A SKILLBOOK!', '#b26ef0', SKILLS[id].name.toUpperCase()));
  log((why || 'A skillbook') + ': ' + SKILLS[id].name + '.', '#b26ef0');
}
// called from killMob for every kill
function economyOnKill(m, by) {
  const d = m.d, T = window.BOOK_TEST || 1;
  if (d.boss) {
    if (Math.random() < BOSS_BOOK_CHANCE * T) { const c = BOOKS.filter(id => SKILLS[id].w === curW() && !skRaw(id)); if (c.length) dropBook(pick(c), m, by, d.name + ' dropped a skillbook'); }
    return;
  }
  if (d.rare) { if (RARE_BOOKS[m.type] && Math.random() < RARE_BOOK_CHANCE * T) dropBook(pick(RARE_BOOKS[m.type]), m, by, d.name + ' dropped a skillbook'); return; }
  if (m.add) return;
  if (MON_BOOKS[m.type] && Math.random() < MON_BOOK_CHANCE * T * (m.hunt ? 2 : 1)) dropBook(pick(MON_BOOKS[m.type]), m, by);
  if (Math.random() < PAGE_CHANCE * (window.PAGE_TEST || 1) * (m.hunt ? 2 : 1)) dropItem('loose_page', m.x, by);
}

// ---------------------------------------------------------------- the session overlay's other rates
function rateOf(list) { const win = Math.min(300, SESSION.t), from = SESSION.t - 300; while (list.length && list[0][0] < from) list.shift(); const sum = list.reduce((a, e) => a + e[1], 0); return win > 20 ? sum / win * 60 : 0; }
