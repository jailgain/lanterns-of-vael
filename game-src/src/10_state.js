// =====================================================================
//  persistent state: character, stats, inventory, quests, saving
// =====================================================================
const need = L => Math.round(16 * Math.pow(L, 2.37));
const QUEST_XP = 0.5;      // quests supply about 40% of the floor's XP; hunting the rest
const SAVE_KEY = 'vael-floor1-v1';
let S = null;          // the saved game
let uidN = 1;
function newGame() {
  S = {
    v: 1, cls: 'castaway', lvl: 1, xp: 0,
    ap: { str: 12, dex: 5, int: 4, luk: 4 }, apFree: 0, autoAP: true,
    sp: {},
    hp: 50, mp: 20, glim: 0,
    inv: { equip: [], use: { red_potion: 3 }, etc: {} },
    worn: { weapon: mkEquip('driftwood_stick') },
    binds: { atk: 'basic', sk1: null, sk2: null, sk3: null, sk4: null, sk5: null, it1: 'it:red_potion', it2: 'it:blue_potion', it3: null },
    look: { skin: 0, hair: 0, hairCol: 0, eyes: 0 },
    quests: {}, flags: {}, kills: {}, travel: {},
    map: 'd1', town: 'd3', playTime: 0, bazaar: null, deaths: 0, oil: 0, companions: [], spec: null
  };
}
function mkEquip(id, grade) {
  const d = EQUIP[id];
  const it = { uid: Date.now().toString(36) + (uidN++), id, att: d.att || 0, def: d.def || 0, slots: d.slots, used: 0, extra: d.mainStat || 0, grade: d.relic ? 'relic' : grade || (d.rare ? 'rare' : 'plain') };
  if (grade === 'fine') { it.att = d.att ? Math.max(1, d.att + irnd(-2, 3)) : 0; it.def = d.def ? Math.max(0, d.def + irnd(-1, 2)) : 0; }
  if (grade === 'rare' && !d.rare) { it.att += d.att ? 3 : 0; it.def += d.def ? 2 : 0; it.bonus = pick([{ crit: 3 }, { hp: 40 }, { mp: 30 }, { speed: 4 }, { att: 3 }]); }
  return it;
}
const cls = () => CLASSES[S.cls];
const basicKind = () => (S.spec && SPECS[S.spec].basic) || cls().basic;
const basicReach = () => (S.spec && SPECS[S.spec].reach) || cls().reach;
const className = () => S.spec ? SPECS[S.spec].name : cls().name;
const mainStat = () => S.ap[cls().main], secStat = () => S.ap[cls().sec];
const skRaw = id => S.sp[id] || 0;
// no level locks on skills: every rank is open from the start; the materials are the soft lock (see 09_skills.js)
const rankCap = id => SKILLS[id].max;
const skLv = id => Math.min(skRaw(id), rankCap(id));
function autoStats(c, L) { const C = CLASSES[c]; const a = { str: 4, dex: 4, int: 4, luk: 4 }; a[C.main] = 12 + 4 * (L - 1); a[C.sec] = 5 + (L - 1); return a; }
function baseHP(L, c) { const C = CLASSES[c]; const pre = Math.min(L, 8) - 1, post = Math.max(0, L - 8); return 50 + 11 * pre + Math.round(post * (C.hp[0] + C.hp[1]) / 2); }
function baseMP(L, c) { const C = CLASSES[c]; const pre = Math.min(L, 8) - 1, post = Math.max(0, L - 8); return 20 + 4 * pre + Math.round(post * (C.mp[0] + C.mp[1]) / 2); }

// everything that depends on gear, skills and buffs, worked out in one place
function stats() {
  const st = { att: 0, def: 0, hp: 0, mp: 0, speed: 0, jump: 0, crit: 5, critDmg: 1.5, dodge: 0, dmgPct: 0, acc: 0, hpPct: 0, mpPct: 0, mpRegen: 0.4 + 0.04 * S.lvl, hpRegen: 0.5 + 0.1 * S.lvl, ward: 0, mainBonus: 0 };
  for (const slot in S.worn) {
    const it = S.worn[slot]; if (!it) continue; const d = EQUIP[it.id];
    if (d.relic && relicType(it.id) && MON[relicType(it.id)]) { const g = relicGear(it); st.att += g.att; st.def += g.def; st.hp += g.hp + (it.hpUp || 0); st.mainBonus += g.extra; continue; }
    st.att += it.att; st.def += it.def; st.hp += (d.hp || 0) + (it.hpUp || 0); st.mp += d.mp || 0; st.speed += d.speed || 0; st.jump += d.jump || 0; st.crit += d.crit || 0; st.mainBonus += it.extra || 0;
    if (it.bonus) for (const k in it.bonus) st[k] = (st[k] || 0) + it.bonus[k];
  }
  const lv = skLv;
  st.hpPct += 4 * lv('toughness');
  st.mpPct += 3 * lv('deep_well'); st.mpRegen += 0.15 * lv('deep_well');
  st.dmgPct += 3 * lv('bow_mastery'); st.acc += 2 * lv('bow_mastery');
  st.crit += lv('keen_edge'); st.critDmg += 0.1 * lv('keen_edge');
  if (P && P.buffs) {
    if (P.buffs.iron_skin) st.def += 5 + 2 * P.buffs.iron_skin.lv;
    if (P.buffs.steady_aim) st.crit += 10 + 2 * P.buffs.steady_aim.lv;
    if (P.buffs.smoke_step) st.dodge += 10 + 2 * P.buffs.smoke_step.lv;
    if (P.buffs.mana_ward) st.ward = 0.3 + 0.03 * P.buffs.mana_ward.lv;
    for (const k in P.buffs) if (SKILLS[k] && SKILLS[k].buff) addMods(st, SKILLS[k].buff(P.buffs[k].lv));
  }
  for (const k in S.sp) if (SKILLS[k] && SKILLS[k].passive && skLv(k)) addMods(st, SKILLS[k].passive(skLv(k)));
  if (S.flags && S.flags.hallJoined && !(S.companions || []).length) st.dmgPct += 15;
  relicStats(st);
  // every stat does something for every class; damage still comes from the class's main and secondary stat
  const ap = S.ap;
  st.hp += Math.floor(ap.str * STAT_FX.strHP); st.hpRegen += ap.str * STAT_FX.strRegen; st.mp += Math.floor(ap.int * STAT_FX.intMP); st.mpRegen += ap.int * STAT_FX.intRegen;
  st.acc += ap.dex * STAT_FX.dexAcc; st.speed += Math.floor(ap.dex / STAT_FX.dexPerSpeed);
  st.crit += ap.luk * STAT_FX.lukCrit; st.dodge += ap.luk * STAT_FX.lukDodge;
  st.def = Math.round(st.def * (1 + (st.defPct || 0) / 100));
  st.hp += 5 * Object.keys(S.kills || {}).filter(k => S.kills[k] >= 100 && MON[k] && !MON[k].boss && !MON[k].rare).length;
  st.mhp = Math.round((baseHP(S.lvl, S.cls) + st.hp) * (1 + st.hpPct / 100));
  st.mmp = Math.round((baseMP(S.lvl, S.cls) + st.mp) * (1 + st.mpPct / 100));
  st.main = mainStat() + st.mainBonus; st.sec = secStat();
  st.maxHit = Math.max(1, st.att * statPower(S.lvl, st.main, st.sec) * (1 + st.dmgPct / 100));
  return st;
}
function addMods(st, m) { for (const k in m) st[k] = (st[k] || 0) + m[k]; }
let ST = null;           // cached stats; call recalc() after any change
function recalc() { ST = stats(); if (S.hp > ST.mhp) S.hp = ST.mhp; if (S.mp > ST.mmp) S.mp = ST.mmp; }

// ---------------------------------------------------------------- inventory
function countItem(id) { if (EQUIP[id]) return S.inv.equip.filter(i => i.id === id).length; return (S.inv.use[id] || 0) + (S.inv.etc[id] || 0); }
function addItem(id, n = 1, silent, grade) {
  if (EQUIP[id]) { for (let i = 0; i < n; i++) S.inv.equip.push(mkEquip(id, grade)); }
  else { const bag = ITEMS[id].type === 'use' ? S.inv.use : S.inv.etc; bag[id] = (bag[id] || 0) + n; }
  if (!silent) log('+' + (n > 1 ? n + ' ' : '') + idef(id).name, EQUIP[id] && (grade === 'rare' || EQUIP[id].rare) ? '#ff77a8' : '#a7f070');
  questItemsChanged();
}
function removeItem(id, n = 1) {
  if (EQUIP[id]) { for (let i = 0; i < n; i++) { const k = S.inv.equip.findIndex(e => e.id === id); if (k >= 0) S.inv.equip.splice(k, 1); } }
  else { const bag = ITEMS[id].type === 'use' ? S.inv.use : S.inv.etc; bag[id] = Math.max(0, (bag[id] || 0) - n); if (!bag[id]) delete bag[id]; }
  questItemsChanged();
}
function canWear(it) { const d = EQUIP[it.id]; return S.lvl >= d.lvl && (!d.cls || d.cls === S.cls); }
function wear(uid) {
  const k = S.inv.equip.findIndex(e => e.uid === uid); if (k < 0) return;
  const it = S.inv.equip[k], d = EQUIP[it.id];
  if (!canWear(it)) { toast(S.lvl < d.lvl ? 'NEEDS LEVEL ' + d.lvl : 'WRONG CLASS', '#ff77a8'); return; }
  S.inv.equip.splice(k, 1);
  if (S.worn[d.slot]) S.inv.equip.push(S.worn[d.slot]);
  S.worn[d.slot] = it; sfx.equip(); recalc(); save();
}
function unwear(slot) { if (!S.worn[slot] || slot === 'weapon' && !S.worn.weapon) return; S.inv.equip.push(S.worn[slot]); S.worn[slot] = null; recalc(); save(); }
function useItem(id) {
  const d = ITEMS[id]; if (!d || !countItem(id)) return false;
  if (d.flame) { useFlame(d); return false; }
  if (d.book) { readBook(d); return false; }
  if (d.scroll || d.slate) { openPanel('inventory', { scroll: id }); return false; }
  if (P.potCd > 0) return false;
  if (d.recall) { removeItem(id); loadMap(S.town, 'town'); return true; }
  if (d.oil) { if (!S.worn.lantern) { toast('NO LANTERN EQUIPPED', '#ff77a8'); return false; } if (S.oil >= oilMax() - 1) return false; S.oil = oilMax(); removeItem(id); sfx.pot(); num(P.x, P.y - 30, 'OIL FULL', 'heal'); return true; }
  const st = ST; let used = false;
  const pb = 1 + (st.potPct || 0) / 100, hh = Math.round((d.heal || 0) * pb), mm = Math.round((d.mp || 0) * pb);
  if (d.heal && S.hp < st.mhp) { S.hp = Math.min(st.mhp, S.hp + hh); num(P.x, P.y - 30, '+' + hh, 'heal'); used = true; }
  if (d.mp && S.mp < st.mmp) { S.mp = Math.min(st.mmp, S.mp + mm); num(P.x + 8, P.y - 22, '+' + mm, 'mana'); used = true; }
  if (d.healPct) { S.hp = Math.min(st.mhp, S.hp + st.mhp * d.healPct); S.mp = Math.min(st.mmp, S.mp + st.mmp * d.mpPct); used = true; }
  if (used) { removeItem(id); P.potCd = 0.4; sfx.pot(); }
  return used;
}
function applyScroll(scrollId, uid) {
  const d = ITEMS[scrollId];
  const it = S.inv.equip.find(e => e.uid === uid) || Object.values(S.worn).find(e => e && e.uid === uid);
  if (!it || !countItem(scrollId)) return;
  removeItem(scrollId);
  if (d.slate) { if (it.used > 0) { it.used--; it.slots++; toast('SLOT RESTORED', '#a7f070'); sfx.level(); } return; }
  if (it.slots <= 0) { toast('NO UPGRADE SLOTS LEFT', '#ff77a8'); addItem(scrollId, 1, true); return; }
  it.slots--; it.used++;
  if (Math.random() < d.scroll.chance) {
    const isW = EQUIP[it.id].slot === 'weapon' || EQUIP[it.id].slot === 'gloves';
    if (isW) it.att += d.scroll.bonus; else it.hpUp = (it.hpUp || 0) + d.scroll.hp;   // armour inscriptions add max HP
    it.extra = (it.extra || 0) + (d.scroll.extra || 0);
    it.up = (it.up || 0) + 1;
    toast('THE INSCRIPTION TAKES!', '#a7f070', idef(it.id).name + ' +' + it.up); sfx.level();
  } else { toast('THE INSCRIPTION FADES', '#ff77a8', 'The slot is used up. The item is safe.'); sfx.miss(); }
  recalc(); save();
}
function sellValue(id, it) { const d = idef(id); if (d.quest) return 0; const base = d.price || 0; return Math.max(1, Math.round(base * (EQUIP[id] ? 0.3 : 0.5) * (it && it.grade === 'rare' ? 2 : 1))); }

// ---------------------------------------------------------------- quests
const qs = id => S.quests[id];
const questDone = id => qs(id) && qs(id).state === 'done';
const questActive = id => qs(id) && qs(id).state === 'active';
const questActiveOrDone = id => !!qs(id);
function questAvailable(q) {
  if (qs(q.id)) return false;
  if (q.pre.some(p => !questDone(p))) return false;
  if (q.cls && q.cls !== S.cls) return false;
  return S.lvl >= q.lvl;
}
function goalMet(q, g, i) {
  const st = qs(q.id); if (!st) return false;
  if (g.kill) return (st.prog[i] || 0) >= g.n;
  if (g.item) return countItem(g.item) >= g.n;
  if (g.talk || g.boss) return !!st.prog[i];
  if (g.flag) return !!S.flags[g.flag];
  if (g.cls) return S.cls !== 'castaway';
  return false;
}
const questComplete = q => qs(q.id) && qs(q.id).state === 'active' && q.goal.every((g, i) => goalMet(q, g, i));
function goalText(q, g, i) {
  const st = qs(q.id), have = st ? st.prog[i] || 0 : 0;
  if (g.label) return g.label + (goalMet(q, g, i) ? ' (done)' : '');
  if (g.kill) return 'Defeat ' + MON[g.kill].name + 's: ' + Math.min(have, g.n) + '/' + g.n;
  if (g.item) return idef(g.item).name + ': ' + Math.min(countItem(g.item), g.n) + '/' + g.n;
  if (g.talk) return 'Speak to ' + NPCS[g.talk].name + (goalMet(q, g, i) ? ' (done)' : '');
  if (g.boss) return 'Defeat ' + MON[g.boss].name + (goalMet(q, g, i) ? ' (done)' : '');
  return '';
}
function acceptQuest(id) {
  const q = QUESTS[id]; S.quests[id] = { state: 'active', prog: {} };
  if (q.gives) for (const [it, n] of q.gives) addItem(it, n);
  sfx.quest(); log('New quest: ' + q.name, '#ffcd75'); S.track = id;
  // talk goals for the giver are met on the spot
  q.goal.forEach((g, i) => { if (g.talk === q.giver) S.quests[id].prog[i] = 1; });
  save();
}
function turnIn(id) {
  const q = QUESTS[id], r = q.reward;
  q.goal.forEach(g => { if (g.item) removeItem(g.item, g.n); });
  S.quests[id].state = 'done';
  const xp = Math.round((r.xpf || 0) * QUEST_XP * need(q.lvl));
  if (r.glim) { S.glim += r.glim; log('+' + r.glim + ' glim', '#ffcd75'); }
  if (r.items) for (const [it, n] of r.items) addItem(it, n);
  if (r.classWeapon !== undefined && S.cls !== 'castaway') addItem(S.cls + '_w' + r.classWeapon, 1);
  if (q.spec) setTimeout(() => openPanel('spec'), 600);
  toast('QUEST COMPLETE', '#a7f070', q.name + (xp ? '  +' + fmt(xp) + ' EXP' : ''));
  sfx.questDone();
  if (S.track === id) S.track = null;
  gainXP(xp);
  if (id === 'm12') setTimeout(() => openPanel('ending'), 1800);
  save();
}
function questKill(monId) {
  for (const id in S.quests) {
    const st = S.quests[id]; if (st.state !== 'active') continue;
    const q = QUESTS[id];
    q.goal.forEach((g, i) => {
      if (g.kill === monId) { st.prog[i] = (st.prog[i] || 0) + 1; if (st.prog[i] === g.n) log(q.name + ': ' + goalText(q, g, i), '#ffcd75'); }
      if (g.boss === monId) st.prog[i] = 1;
    });
  }
}
function questTalk(npcId) {
  let hit = false;
  for (const id in S.quests) {
    const st = S.quests[id]; if (st.state !== 'active') continue;
    QUESTS[id].goal.forEach((g, i) => { if (g.talk === npcId && !st.prog[i]) { st.prog[i] = 1; hit = true; } });
  }
  return hit;
}
function questWants(itemId) {
  for (const id in S.quests) { if (S.quests[id].state !== 'active') continue; for (const g of QUESTS[id].goal) if (g.item === itemId && countItem(itemId) < g.n) return true; }
  return false;
}
let questDirty = true;
function questItemsChanged() { questDirty = true; }
function npcMarker(npcId) {
  let mark = null;
  for (const id in QUESTS) {
    const q = QUESTS[id];
    if (q.to === npcId && questComplete(q)) return '?';
    if (q.giver === npcId && questAvailable(q)) mark = '!';
  }
  const n = NPCS[npcId];
  if (!mark && n.master && S.cls === 'castaway' && S.lvl >= 8) mark = '!';
  return mark;
}

// ---------------------------------------------------------------- levels
// the level cap: 100, over ten floors (see the outline). Jobs at 8, 30, 60 and 85.
const MAX_LVL = 100;
function gainXP(n) {
  if (!n || S.lvl >= MAX_LVL) { if (S.lvl >= MAX_LVL) S.xp = 0; return; }
  SESSION.xp.push([SESSION.t, n]);
  S.xp += n;
  while (S.lvl < MAX_LVL && S.xp >= need(S.lvl)) {
    S.xp -= need(S.lvl); S.lvl++;
    if (S.autoAP) { const a = autoStats(S.cls, S.lvl); S.ap = a; } else S.apFree += 5;
    recalc(); S.hp = ST.mhp; S.mp = ST.mmp;
    sfx.level();
    toast('LEVEL UP!', '#ffcd75', 'LEVEL ' + S.lvl + '');
    levelBurst();
    if (S.lvl === 3 && !S.sp.stone_toss) { S.sp.stone_toss = 1; bindAuto('stone_toss'); setTimeout(() => toast('NEW SKILL: STONE TOSS', '#73eff7', isTouch ? 'ON SKILL BUTTON 1' : 'PRESS A'), 1500); }
    if (S.lvl === FIRST_JOB && S.cls === 'castaway') setTimeout(() => toast('CHOOSE A CLASS', '#73eff7', 'VISIT A CLASS MASTER IN THEIR TOWN'), 1500);
  }
  questDirty = true;
  save();
}
function advanceClass(c) {
  P.buffs = {};
  S.cls = c; S.ap = autoStats(c, S.lvl); S.autoAP = true; S.apFree = 0;
  addItem(c + '_wt', 1);
  const w = S.inv.equip.find(e => e.id === c + '_wt'); if (w) wear(w.uid);
  recalc(); S.hp = ST.mhp; S.mp = ST.mmp;
  sfx.lantern(); toast('YOU ARE NOW A ' + CLASSES[c].name.toUpperCase(), '#ffcd75', 'OPEN SKILLS TO LEARN YOUR CLASS SKILLS');
  levelBurst(); questDirty = true; save();
}
function resetBuild() {
  S.ap = autoStats(S.cls, S.lvl); S.autoAP = true; S.apFree = 0;
  recalc(); save(); toast('STATS RESET', '#a7f070');
}

// ---------------------------------------------------------------- saving
function save() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {}
}
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (s && s.v === 1) { S = s; return true; }
  } catch (e) {}
  return false;
}
function exportSave() { try { return btoa(unescape(encodeURIComponent(JSON.stringify(S)))); } catch (e) { return ''; } }
function importSave(code) {
  try { const s = JSON.parse(decodeURIComponent(escape(atob(code.trim())))); if (s && s.v === 1 && s.lvl) { S = s; save(); return true; } } catch (e) {}
  return false;
}
function resetProgress() { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} location.reload(); }
