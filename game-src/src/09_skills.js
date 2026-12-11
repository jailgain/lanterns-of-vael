// =====================================================================
//  skills, part two: more skills for everyone, no cooldowns on actives,
//  and training with glim and materials instead of skill points.
// =====================================================================

// ---------------------------------------------------------------- new skills
function NS(id, o) { SKILLS[id] = Object.assign({ max: 10 }, o); }
// Castaway skills: everyone keeps these for good
NS('stone_toss', { cls: 'castaway', name: 'Stone Toss', kind: 'attack', max: 5, unlock: 1, mp: () => 4,
  desc: lv => `Throw a stone up to 75px for ${pc(1.6 + 0.13 * lv)} damage.`, fx: lv => { fxShot('stone', 1.6 + 0.13 * lv); sfx.shoot(); } });
NS('quick_feet', { cls: 'castaway', name: 'Quick Feet', kind: 'passive', max: 5, unlock: 1, desc: lv => `Walking speed +${2 * lv}.`, passive: lv => ({ speed: 2 * lv }) });
NS('recovery', { cls: 'castaway', name: 'Recovery', kind: 'passive', max: 5, unlock: 1, desc: lv => `Recover ${(0.4 * lv).toFixed(1)} more HP and ${(0.2 * lv).toFixed(1)} more MP per second.`, passive: lv => ({ hpRegen: 0.4 * lv, mpRegen: 0.2 * lv }) });
// castaways keep only these three; their training ends by level 8, when they choose a class
const CASTAWAY_GONE = ['power_swing', 'hardy', 'second_wind', 'thrifty'];
for (const id of CASTAWAY_GONE) delete SKILLS[id];
// one more buff and passive for each first-job class, at level 15
NS('war_cry', { cls: 'vanguard', name: 'War Cry', kind: 'buff', unlock: 15, mp: () => 14, dur: () => 90, desc: lv => `Damage +${8 + lv}% for 90s.`, buff: lv => ({ dmgPct: 8 + lv }) });
NS('brace', { cls: 'vanguard', name: 'Brace', kind: 'passive', unlock: 15, desc: lv => `Defence +${2 * lv}%, and ${lv}% more HP.`, passive: lv => ({ defPct: 2 * lv, hpPct: lv }) });
NS('arcane_focus', { cls: 'arcanist', name: 'Arcane Focus', kind: 'buff', unlock: 15, mp: () => 16, dur: () => 90, desc: lv => `Damage +${8 + lv}% for 90s.`, buff: lv => ({ dmgPct: 8 + lv }) });
NS('spell_mastery', { cls: 'arcanist', name: 'Spell Mastery', kind: 'passive', unlock: 15, desc: lv => `Critical chance +${lv}%, critical damage +${5 * lv}%.`, passive: lv => ({ crit: lv, critDmg: 0.05 * lv }) });
NS('quickdraw', { cls: 'ranger', name: 'Quickdraw', kind: 'buff', unlock: 15, mp: () => 14, dur: () => 90, desc: lv => `Damage +${8 + lv}% for 90s.`, buff: lv => ({ dmgPct: 8 + lv }) });
NS('fleet', { cls: 'ranger', name: 'Fleet', kind: 'passive', unlock: 15, desc: lv => `Walking speed +${lv}, dodge +${Math.ceil(lv / 2)}%.`, passive: lv => ({ speed: lv, dodge: Math.ceil(lv / 2) }) });
NS('killing_spree', { cls: 'shade', name: 'Killing Spree', kind: 'buff', unlock: 15, mp: () => 14, dur: () => 90, desc: lv => `Critical chance +${5 + lv}% and critical damage +${10 + 2 * lv}% for 90s.`, buff: lv => ({ crit: 5 + lv, critDmg: 0.1 + 0.02 * lv }) });
NS('venom', { cls: 'shade', name: 'Venom', kind: 'passive', unlock: 15, desc: lv => `Damage +${2 * lv}%.`, passive: lv => ({ dmgPct: 2 * lv }) });

// ---------------------------------------------------------------- no cooldowns on actives
// Attacks and movement skills are limited by MP and by how long they take to perform, as in the old games.
const HEAVY = ['ground_slam', 'arrow_rain', 'bulwark_slam', 'whirlwind', 'flame_wall', 'meteor', 'sanctuary', 'arrow_storm', 'assassinate', 'starfall', 'blast_trap', 'snare_net', 'heal', 'chain_spark', 'mark'];
for (const id in SKILLS) {
  const sk = SKILLS[id];
  if (sk.kind === 'attack' || sk.kind === 'move' || (sk.kind === 'buff' && sk.fx && !sk.buff)) {
    delete sk.cd;
    if (HEAVY.includes(id)) {
      sk.cast = 0.8;
      const base = sk.mp; if (base) sk.mp = lv => Math.round(base(lv) * 1.4);
    }
  }
}

// ---------------------------------------------------------------- training
// Rank 1 costs a little glim. Every rank after that costs more glim and a stack of materials;
// from rank 5 a second, rarer material too. Materials depend on the skill's class.
const TRAIN_MATS = {
  castaway: [['slime_gel', 'crab_claw'], ['seed_husk', 'moth_wing'], ['crab_claw', 'thorn_barb'], ['shroom_cap', 'pond_gel'], ['moth_wing', 'hush_ash'], ['seed_husk', 'spore_sac']],
  vanguard: [['beetle_shell', 'golem_core'], ['golem_core', 'ember_shell'], ['beetle_shell', 'ember_shell'], ['ember_shell', 'root_knot'], ['golem_core', 'bark_plate'], ['beetle_shell', 'hush_ash'], ['ember_shell', 'thorn_barb'], ['golem_core', 'root_knot']],
  arcanist: [['wisp_essence', 'torn_page'], ['torn_page', 'moon_dust'], ['wisp_essence', 'moon_dust'], ['moon_dust', 'hush_ash'], ['torn_page', 'root_knot'], ['wisp_essence', 'spore_sac'], ['moon_dust', 'bark_plate'], ['torn_page', 'hush_ash']],
  ranger: [['shroom_cap', 'boar_tusk'], ['boar_tusk', 'thorn_barb'], ['shroom_cap', 'thorn_barb'], ['boar_tusk', 'root_knot'], ['seed_husk', 'pond_gel'], ['shroom_cap', 'bark_plate'], ['boar_tusk', 'hush_ash'], ['thorn_barb', 'spore_sac']],
  shade: [['rat_tail', 'bilge_claw'], ['bilge_claw', 'barnacle'], ['rat_tail', 'brine_tail'], ['brine_tail', 'barnacle'], ['rat_tail', 'root_knot'], ['bilge_claw', 'hush_ash'], ['brine_tail', 'bark_plate'], ['barnacle', 'spore_sac']],
  f2: [['gloom_gel', 'night_hide'], ['night_spore', 'gloam_essence'], ['night_hide', 'hound_fang'], ['gloam_essence', 'candle_wax'], ['hound_fang', 'bark_heart'], ['candle_wax', 'thorn_ink'], ['bark_heart', 'owl_feather'], ['thorn_ink', 'mossy_core'], ['owl_feather', 'mossy_core'], ['gloom_gel', 'thorn_ink']]
};
// Costs grow exponentially: each rank costs about 1.8 times the glim of the last, and about 1.4 times the materials.
const TRAIN_BASE = { castaway: 12, first: 30, spec: 100 }, TRAIN_GROW = 1.8, MAT_BASE = 2, MAT_GROW = 1.4;
function skillTier(id) { const c = SKILLS[id].cls; return c === 'castaway' ? 'castaway' : SPECS[c] ? 'spec' : 'first'; }
// Genshin-style training: glim every rank (growing ~1.8x), the skill's common material every rank (~1.4x),
// its pristine variant from rank 5, the matching boss material at ranks 8 to 10, and a Lantern Crown for rank 10.
const BOSS_FOR_TIER = { castaway: 'moss_heartwood', first: 'warden_sigil', spec: 'bell_tongue' };
// Nothing is locked by level. Instead each rank asks for materials from monsters around the level that rank
// used to unlock at (the skill's home level + 2 per rank). Train early and you have to go and fight for them.
let MAT_LADDER = null, MAT_FROM = {};
function matLadder() {
  if (MAT_LADDER) return MAT_LADDER;
  const placed = new Set(); for (const id in MAPS) for (const [t] of (MAPS[id].mobs || [])) placed.add(t);
  MAT_LADDER = Object.values(MON).filter(d => placed.has(d.id) && !d.boss && !d.rare && d.drops.length && ITEMS[d.drops[0][0]] && d.dmgMult > 0)
    .map(d => ({ lvl: d.lvl, mat: d.drops[0][0], mon: d.name })).sort((a, b) => a.lvl - b.lvl || (a.mat < b.mat ? -1 : 1));
  for (const e of MAT_LADDER) if (!MAT_FROM[e.mat]) MAT_FROM[e.mat] = e;   // the weakest monster that drops it
  return MAT_LADDER;
}
const skillHome = id => SKILLS[id].unlock || 1;
// where each tier's training ends: castaways by level 7 (a class at 8), first job by level 28 (second job at 30).
const TRAIN_END = { castaway: 20, first: 28, spec: 58 };   // jobs at 8, 30, 60 (third) and 85 (fourth)
function rankLevel(id, to) {
  if (SKILLS[id].tier) return Math.round(rankLvl(to));
  const sk = SKILLS[id], tier = skillTier(id), home = skillHome(id), end = TRAIN_END[tier];
  if (end === undefined || sk.max <= 1) return home + 2 * (to - 1);
  return home + Math.max(0, end - home) * (to - 1) / (sk.max - 1);
}
function rankMat(id, to) {
  const lad = matLadder(), target = rankLevel(id, to), seed = Object.keys(SKILLS).indexOf(id);
  let pool = lad.filter(e => e.lvl <= target && e.lvl >= target - 2);
  if (!pool.length) { const below = lad.filter(e => e.lvl <= target); const top = below.length ? below[below.length - 1].lvl : lad[0].lvl; pool = lad.filter(e => e.lvl === top); }
  return pool[(seed + to) % pool.length].mat;
}
function trainCost(id, to) {
  if (SKILLS[id].tier) return tierCost(id, to);
  const sk = SKILLS[id], tier = skillTier(id);
  const mat = rankMat(id, to);
  const glim = Math.round(TRAIN_BASE[tier] * Math.pow(TRAIN_GROW, to - 1) / 5) * 5;
  const mats = [];
  const n = Math.round(MAT_BASE * Math.pow(MAT_GROW, to - 1));
  if (to >= 2) mats.push([mat, n]);
  if (to >= 5 && tier !== 'castaway' && ITEMS[mat + '_fine']) mats.push([mat + '_fine', Math.ceil(n / 10)]);
  if (to >= 8) mats.push([BOSS_FOR_TIER[tier], to === 10 ? 2 : 1]);
  if (to === 10) mats.push(['lantern_crown', 1]);
  return { glim, mats };
}
function canTrain(id) {
  const sk = SKILLS[id], lv = skRaw(id);
  if (lv >= sk.max || (sk.book && !lv)) return false;
  const c = trainCost(id, lv + 1);
  return S.glim >= c.glim && c.mats.every(([m, n]) => countItem(m) >= n) && (!c.pages || pagesHave(id) >= c.pages);
}
function trainSkill(id) {
  if (!canTrain(id)) return false;
  const lv = skRaw(id), c = trainCost(id, lv + 1);
  S.glim -= c.glim; for (const [m, n] of c.mats) removeItem(m, n); if (c.pages) payPages(id, c.pages);
  S.sp[id] = lv + 1;
  if (lv === 0 && SKILLS[id].kind !== 'passive') bindAuto(id);
  recalc(); sfx.buff(); save();
  return true;
}
function trainableCount() { return S ? skillsOf(S.cls).filter(id => canTrain(id)).length : 0; }
function newSkillsAt(L) { return skillsOf(S.cls).some(id => SKILLS[id].unlock === L); }

// ---------------------------------------------------------------- shortcuts
// Nine shortcuts: the attack button, three skill buttons on the right, two on the left, three on the hotbar.
// Each holds 'basic', 'sk:<skill>' or 'it:<item>', or nothing.
const KEY_SLOTS = ['atk', 'sk1', 'sk2', 'sk3', 'sk4', 'sk5', 'it1', 'it2', 'it3'];
const KEY_NAMES = { atk: ['Attack button', 'Z'], sk1: ['Right 1', 'A'], sk2: ['Right 2', 'S'], sk3: ['Right 3', 'D'], sk4: ['Left 1', 'F'], sk5: ['Left 2', 'G'], it1: ['Hotbar 1', '1'], it2: ['Hotbar 2', '2'], it3: ['Hotbar 3', '3'] };
function bindAuto(id) {
  const v = 'sk:' + id; if (KEY_SLOTS.some(k => S.binds[k] === v)) return;
  const k = ['sk1', 'sk2', 'sk3', 'sk4', 'sk5'].find(k => !S.binds[k]); if (k) S.binds[k] = v;
}
function setBind(slot, v) {
  if (v) for (const k of KEY_SLOTS) if (S.binds[k] === v && v !== 'basic') S.binds[k] = null;
  S.binds[slot] = v || null;
  if (slot === 'atk' && !v) S.binds.atk = 'basic';
}
function bindLabel(v) { if (!v) return ''; if (v === 'basic') return 'Basic attack'; const id = v.slice(3); return v.startsWith('sk:') ? (SKILLS[id] ? SKILLS[id].name : '') : idef(id) ? idef(id).name : ''; }
function migrateSkills() {
  let refund = 0;
  for (const id of CASTAWAY_GONE) if (S.sp[id]) { for (let r = 1; r <= S.sp[id]; r++) refund += Math.round(TRAIN_BASE.castaway * Math.pow(TRAIN_GROW, r - 1) / 5) * 5; delete S.sp[id]; }
  for (const id in S.sp) { if (!SKILLS[id]) delete S.sp[id]; else if (S.sp[id] > SKILLS[id].max) S.sp[id] = SKILLS[id].max; }
  for (const k of KEY_SLOTS) { const v = S.binds[k]; if (v && v.startsWith('sk:') && !SKILLS[v.slice(3)]) S.binds[k] = null; }
  if (refund) { S.glim += refund; setTimeout(() => toast('CASTAWAY SKILLS CHANGED', '#73eff7', 'REFUNDED ' + fmt(refund) + ' GLIM FOR REMOVED SKILLS'), 2500); }
}
function migrateBinds() {
  if (S.binds) { for (const k of KEY_SLOTS) if (!(k in S.binds)) S.binds[k] = k === 'atk' ? 'basic' : null; return; }
  const ss = S.slotsSkill || [], si = S.slotsItem || [];
  S.binds = { atk: 'basic', sk1: ss[0] ? 'sk:' + ss[0] : null, sk2: ss[1] ? 'sk:' + ss[1] : null, sk3: ss[2] ? 'sk:' + ss[2] : null, sk4: null, sk5: null,
    it1: si[0] ? 'it:' + si[0] : null, it2: si[1] ? 'it:' + si[1] : null, it3: si[2] ? 'it:' + si[2] : null };
  delete S.slotsSkill; delete S.slotsItem; delete S.spFree;
}
