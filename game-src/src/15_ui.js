// =====================================================================
//  panels: dialogue, shops, bag, skills, stats, quests, bestiary, travel, menu
// =====================================================================
const UIROOT = document.getElementById('ui'), UITITLE = document.getElementById('ui-title'), UIBODY = document.getElementById('ui-body');
let currentPanel = null, panelOpts = {};
const panelOpen = () => !!currentPanel;
document.getElementById('ui-x').addEventListener('click', () => closePanel());
UIROOT.addEventListener('pointerdown', e => { if (e.target === UIROOT) closePanel(); });
function closePanel() { currentPanel = null; UIROOT.classList.add('hidden'); for (const k in kHeld) kHeld[k] = false; for (const k in tHeld) tHeld[k] = false; if (typeof gHeld !== 'undefined') for (const k in gHeld) gHeld[k] = false; refreshTouchSkills(); save(); }
function openPanel(name, opts = {}) {
  if (screen !== 'play') return;
  currentPanel = name; panelOpts = opts; UIROOT.classList.remove('hidden');
  renderPanel(); sfx.click();
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function h(tag, attrs, html) { return `<${tag} ${attrs || ''}>${html || ''}</${tag}>`; }
function btn(label, act, cls) { return `<button class="b ${cls || ''}" data-act="${esc(act)}">${esc(label)}</button>`; }
function iconImg(id) { return `<img class="ic" src="${itemIconURL(idef(id))}" alt="">`; }
const ACTIONS = {};
UIBODY.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const [fn, ...args] = b.dataset.act.split('|');
  if (ACTIONS[fn]) { sfx.click(); ACTIONS[fn](...args); }
});
function renderPanel() {
  const fn = PANELS[currentPanel];
  if (!fn) return closePanel();
  const out = fn(panelOpts);
  UITITLE.textContent = out.title; UIBODY.innerHTML = out.body;
  UIBODY.scrollTop = panelOpts.keepScroll ? UIBODY.scrollTop : 0;
}
function rerender() { const top = UIBODY.scrollTop; renderPanel(); UIBODY.scrollTop = top; }
function tabs(list, cur, act) { return h('div', 'class="tabs"', list.map(([k, l]) => `<button class="tab ${k === cur ? 'on' : ''}" data-act="${act}|${k}">${esc(l)}</button>`).join('')); }

// ---------------------------------------------------------------- dialogue
// until the weapon masters' quests arrive (beta phase 4), meeting any of them teaches the second weapon slot
function openDialog(npcId) { questTalk(npcId); const first = WEAPON_MASTERS.includes(npcId) && (S.wslots || 1) < 2; if (first) grantSlot2(npcId); openPanel('dialog', first ? { npc: npcId, say: 'A climber with one weapon has one answer to every problem. Carry two. Swap without thinking, and let the first swing of the second weapon land while they are still looking at the first.' } : { npc: npcId }); }
const PANELS = {};
PANELS.dialog = o => {
  const n = NPCS[o.npc];
  let body = '';
  if (o.quest) {
    const q = QUESTS[o.quest];
    if (o.mode === 'offer') {
      body += h('p', 'class="say"', esc(q.text));
      body += h('div', 'class="goals"', '<b>Goal</b>' + q.goal.map(g => h('div', '', esc(g.label || goalLabelPlain(g)))).join('') + '<b>Reward</b>' + h('div', '', esc(rewardText(q))));
      body += h('div', 'class="row"', btn('Accept', 'accept|' + q.id, 'go') + btn('Not now', 'talk|' + o.npc));
    } else if (o.mode === 'done') {
      body += h('p', 'class="say"', esc(q.done)) + h('div', 'class="goals"', '<b>Reward</b>' + h('div', '', esc(rewardText(q))));
      body += h('div', 'class="row"', btn('Hand in', 'turnin|' + q.id, 'go'));
    } else {
      body += h('p', 'class="say"', esc(q.text)) + h('div', 'class="goals"', q.goal.map((g, i) => h('div', goalMet(q, g, i) ? 'class="ok"' : '', esc(goalText(q, g, i)))).join(''));
      body += h('div', 'class="row"', btn('Back', 'talk|' + o.npc));
    }
    return { title: n.name, body };
  }
  if (o.say) body += h('p', 'class="say"', esc(o.say));
  else body += h('p', 'class="say"', esc(npcLine(o.npc)));
  const opts = [];
  for (const id in QUESTS) { const q = QUESTS[id]; if (q.to === o.npc && questComplete(q)) opts.push(btn('★ Hand in: ' + q.name, 'qdone|' + id, 'go')); }
  for (const id in QUESTS) { const q = QUESTS[id]; if (q.giver === o.npc && questAvailable(q)) opts.push(btn('! ' + q.name, 'qoffer|' + id, 'warm')); }
  for (const id in QUESTS) { const q = QUESTS[id]; if ((q.giver === o.npc || q.to === o.npc) && questActive(id) && !questComplete(q)) opts.push(btn('… ' + q.name, 'qview|' + id)); }
  if (n.shop) opts.push(btn('Shop', 'shop|' + o.npc));
  if (n.craft) opts.push(btn('Craft at the ' + STATIONS[n.craft].name.toLowerCase(), 'crafting|' + n.craft, 'warm'));
  if (n.companions && questActiveOrDone('n3')) opts.push(btn('Companions', 'p|companions', 'warm'));
  if (n.tokens && S.flags.trialDone) opts.push(btn('Trial Token counter (' + countItem('trial_token') + ')', 'p|tokens'));
  if (n.bazaar) opts.push(btn('Browse the Bazaar', 'shop|' + o.npc));
  if (o.npc === 'odile' && S.flags.bridgeBurnt && !S.flags.bridgeMended) opts.push(btn('The bridge to Driftwood burnt…', 'mend'));
  opts.push(btn('Goodbye', 'close'));
  body += h('div', 'class="opts"', opts.join(''));
  return { title: n.name + (n.role ? ' · ' + n.role : ''), body };
};
function npcLine(id) {
  const n = NPCS[id];
  if (n.master) {
    const lore = { ysolde: 'Every floor has a warden. That much I remember. Built by the same hands that lit the lanterns.', sorrel: 'The Hush is not weather. It is something forgetting us, a little at a time.', rue: 'The first climbers lit these lanterns. They climbed, and they lit, and they did not come back down.', nell: 'Something below is listening. You can hear it in the docks at low tide, if you are very quiet.' }[id];
    if (questActive('m5')) return lore;
  }
  return n.lines[Math.floor((T * 0.3) % n.lines.length)];
}
function goalLabelPlain(g) {
  if (g.kill) return 'Defeat ' + g.n + ' ' + MON[g.kill].name + (g.n > 1 ? 's' : '');
  if (g.item) return 'Collect ' + g.n + ' ' + idef(g.item).name;
  if (g.talk) return 'Speak to ' + NPCS[g.talk].name;
  if (g.boss) return 'Defeat ' + MON[g.boss].name;
  return '';
}
function rewardText(q) {
  const r = q.reward, parts = [];
  const xp = Math.round((r.xpf || 0) * QUEST_XP * need(q.lvl)); if (xp) parts.push(fmt(xp) + ' EXP');
  if (r.glim) parts.push(fmt(r.glim) + ' glim');
  if (r.items) for (const [it, n] of r.items) parts.push((n > 1 ? n + ' × ' : '') + idef(it).name);
  if (r.classWeapon !== undefined) parts.push('a weapon for your class');
  return parts.join(', ') || 'Thanks';
}
ACTIONS.close = () => closePanel();
ACTIONS.talk = id => { panelOpts = { npc: id }; renderPanel(); };
ACTIONS.qoffer = id => { panelOpts = { npc: panelOpts.npc, quest: id, mode: 'offer' }; renderPanel(); };
ACTIONS.qview = id => { panelOpts = { npc: panelOpts.npc, quest: id, mode: 'view' }; renderPanel(); };
ACTIONS.qdone = id => { panelOpts = { npc: panelOpts.npc, quest: id, mode: 'done' }; renderPanel(); };
ACTIONS.accept = id => { acceptQuest(id); panelOpts = { npc: panelOpts.npc }; renderPanel(); };
ACTIONS.turnin = id => { turnIn(id); panelOpts = { npc: panelOpts.npc }; renderPanel(); };
ACTIONS.aboutclass = c => { panelOpts = { npc: panelOpts.npc, say: CLASSES[c].blurb + ' Come back at level 8 if you want to train with me.' }; renderPanel(); };
ACTIONS.askclass = c => { const C = CLASSES[c]; UIBODY.innerHTML = h('p', 'class="say"', esc(C.blurb)) + h('p', 'class="note"', esc('Becoming a ' + C.name + ' is permanent. You keep your level and items, and your stats are rebuilt for the class. You get a starter weapon and skill points to spend.')) + h('div', 'class="row"', btn('Become a ' + C.name, 'doclass|' + c, 'go') + btn('Not yet', 'talk|' + panelOpts.npc)); };
ACTIONS.doclass = c => { advanceClass(c); panelOpts = { npc: panelOpts.npc, say: 'Welcome. Spend your skill points, then put your favourite skills on the three shortcuts.' }; renderPanel(); };
ACTIONS.reset = () => { resetBuild(); panelOpts = { npc: panelOpts.npc, say: 'Done. Your stat points are back. Spend them wisely this time.' }; renderPanel(); };
ACTIONS.mend = () => { if (S.glim >= 300) { S.glim -= 300; S.flags.bridgeMended = true; panelOpts = { npc: 'odile', say: 'Three hundred glim and a crew of rope-makers. The bridge is mended: you can cross back to Driftwood Isle whenever you like.' }; } else panelOpts = { npc: 'odile', say: 'I can have it mended, but rope-makers cost 300 glim. Come back when you have it.' }; renderPanel(); };
ACTIONS.shop = id => openPanel('shop', { npc: id, tab: 'buy' });

// ---------------------------------------------------------------- shop
function bazaarStock() {
  const hour = Math.floor(S.playTime / 3600);
  if (!S.bazaar || S.bazaar.hour !== hour) {
    const L = S.lvl, tier = clamp(Math.floor(L / 5), 1, 4), stock = [];
    for (let i = 0; i < 5; i++) {
      const grade = Math.random() < 0.3 ? 'rare' : 'fine';
      const id = Math.random() < 0.35 && L >= 5 ? pick(WTYPE_ORDER) + '_' + [20, 15, 10, 5].find(l => l <= L) : pick(['hat', 'top', 'bottom', 'shoes', 'gloves']) + '_' + tier;
      stock.push({ id, grade, item: mkEquip(id, grade) });
    }
    stock.push({ id: 'scroll_steady' }); if (Math.random() < 0.5) stock.push({ id: 'lantern_tonic' });
    // now and then, a skillbook
    if (Math.random() < BAZAAR_BOOK_CHANCE) { const c = BOOKS.filter(id => !skRaw(id)); if (c.length) stock.push({ id: 'book_' + pick(c), price: 1500 }); }
    S.bazaar = { hour, stock };
  }
  return S.bazaar.stock;
}
const priceOf = (e) => { const d = idef(e.id); if (e.price) return e.price; return Math.round((d.price || 500) * (e.grade === 'rare' ? 3 : e.grade === 'fine' ? 1.6 : 1) * (NPCS[panelOpts.npc] && NPCS[panelOpts.npc].bazaar && !EQUIP[e.id] ? 1.2 : 1)); };
PANELS.shop = o => {
  const n = NPCS[o.npc];
  let body = tabs([['buy', 'Buy'], ['sell', 'Sell']], o.tab, 'shoptab') + h('div', 'class="money"', fmt(S.glim) + ' glim');
  if (o.tab === 'buy') {
    const stock = n.bazaar ? bazaarStock().map((e, i) => Object.assign({ idx: i }, e)) : n.shop.map(id => ({ id }));
    if (n.bazaar) body += h('p', 'class="note"', 'New stock every hour of play.');
    body += h('div', 'class="list"', stock.map(e => {
      const d = idef(e.id), price = priceOf(e), eqp = EQUIP[e.id];
      const info = eqp ? equipLine(e.item || { att: d.att || 0, def: d.def || 0, slots: d.slots, grade: e.grade || 'plain' }, d) : (d.desc || '');
      const sold = e.sold;
      return h('div', 'class="it ' + (e.grade || '') + '"', iconImg(e.id) + h('div', 'class="nm"', h('b', '', esc((e.grade === 'rare' ? 'Rare ' : e.grade === 'fine' ? 'Fine ' : '') + d.name)) + h('small', '', esc(info))) +
        (sold ? h('span', 'class="note"', 'Sold') : btn(fmt(price) + 'g', (n.bazaar ? 'bbuy|' + e.idx : 'buy|' + e.id), S.glim >= price ? 'go' : 'off')));
    }).join(''));
  } else {
    const rows = [];
    for (const it of S.inv.equip) rows.push(h('div', 'class="it ' + it.grade + '"', iconImg(it.id) + h('div', 'class="nm"', h('b', '', esc(idef(it.id).name)) + h('small', '', esc(equipLine(it, EQUIP[it.id])))) + btn(sellValue(it.id, it) + 'g', 'sellq|' + it.uid)));
    for (const bag of [S.inv.use, S.inv.etc]) for (const id in bag) { const v = sellValue(id); if (!v) continue; rows.push(h('div', 'class="it"', iconImg(id) + h('div', 'class="nm"', h('b', '', esc(idef(id).name + ' × ' + bag[id])) + h('small', '', v + 'g each')) + btn('Sell 1', 'sell1|' + id) + btn('All', 'sellall|' + id))); }
    body += h('div', 'class="list"', rows.join('') || h('p', 'class="note"', 'Nothing to sell.'));
  }
  return { title: n.name + ' · Shop', body };
};
function equipLine(it, d) {
  const bits = [];
  if (d.relic && relicType(it.id) && MON[relicType(it.id)]) { const g = relicGear(it); return ['Legendary relic', 'Lv ' + d.lvl, 'Att ' + g.att, 'Def ' + g.def, 'HP +' + (g.hp + (it.hpUp || 0)), 'Main stat +' + g.extra, (S.lvl < g.ceiling ? 'Grows to level ' + g.ceiling : 'Peaked at level ' + g.ceiling), 'Slots ' + it.slots + (it.up ? ' (+' + it.up + ')' : '')].join(' · '); }
  if (d.lvl) bits.push('Lv ' + d.lvl);
  bits.push(d.slot === 'weapon' ? WTYPES[wtypeOf({ id: it.id })].name : SLOT_NAMES[d.slot]);
  if (it.att) bits.push('Att ' + it.att); if (it.def) bits.push('Def ' + it.def);
  if (d.hp || it.hpUp) bits.push('HP +' + ((d.hp || 0) + (it.hpUp || 0))); if (d.mp) bits.push('MP +' + d.mp); if (d.speed) bits.push('Speed +' + d.speed); if (d.crit) bits.push('Crit +' + d.crit + '%'); if (d.jump) bits.push('Jump +');
  if (it.extra) bits.push('Main stat +' + it.extra);
  if (d.relic) bits.unshift('Ultra rare relic');
  if (it.bonus) for (const k in it.bonus) bits.push(k[0].toUpperCase() + k.slice(1) + ' +' + it.bonus[k]);
  bits.push('Slots ' + it.slots + (it.up ? ' (+' + it.up + ')' : ''));
  return bits.join(' · ');
}
ACTIONS.shoptab = t => { panelOpts.tab = t; renderPanel(); };
ACTIONS.buy = id => { const price = priceOf({ id }); if (S.glim < price) return toast('NOT ENOUGH GLIM', '#ff77a8'); S.glim -= price; addItem(id, 1); sfx.coin(); rerender(); };
ACTIONS.bbuy = i => { const e = S.bazaar.stock[+i]; if (!e || e.sold) return; const price = priceOf(e); if (S.glim < price) return toast('NOT ENOUGH GLIM', '#ff77a8'); S.glim -= price; e.sold = true; if (e.item) { S.inv.equip.push(e.item); log('+' + idef(e.id).name, '#a7f070'); } else addItem(e.id, 1); sfx.coin(); rerender(); };
ACTIONS.sellq = uid => { const k = S.inv.equip.findIndex(e => e.uid === uid); if (k < 0) return; const it = S.inv.equip[k]; S.glim += sellValue(it.id, it); S.inv.equip.splice(k, 1); sfx.coin(); rerender(); };
ACTIONS.sell1 = id => { if (!countItem(id)) return; S.glim += sellValue(id); removeItem(id, 1); sfx.coin(); rerender(); };
ACTIONS.sellall = id => { const n = countItem(id); S.glim += sellValue(id) * n; removeItem(id, n); sfx.coin(); rerender(); };

// ---------------------------------------------------------------- bag
PANELS.inventory = o => {
  const tab = o.tab || 'equip';
  let body = '';
  if (o.scroll) {
    const d = ITEMS[o.scroll];
    body += h('p', 'class="note"', esc('Choose an item for the ' + d.name + '. ' + d.desc));
    const all = Object.values(S.worn).filter(Boolean).concat(S.spare ? [S.spare] : [], S.inv.equip);
    body += h('div', 'class="list"', all.map(it => h('div', 'class="it ' + it.grade + '"', iconImg(it.id) + h('div', 'class="nm"', h('b', '', esc(idef(it.id).name + (Object.values(S.worn).includes(it) ? ' (worn)' : ''))) + h('small', '', esc(equipLine(it, EQUIP[it.id])))) + btn(d.slate ? 'Restore' : 'Inscribe', 'inscribe|' + o.scroll + '|' + it.uid, (d.slate ? it.used : it.slots) ? 'go' : 'off'))).join(''));
    body += h('div', 'class="row"', btn('Cancel', 'invtab|use'));
    return { title: 'Inscribe', body };
  }
  if ((S.wslots || 1) >= 2) body += h('div', 'class="row"', h('span', 'class="note"', esc('Slot 2: ' + (S.spare ? idef(S.spare.id).name + ' (' + WTYPES[wtypeOf(S.spare)].name + ')' : 'empty'))) + (S.spare ? btn('Swap', 'invswap', 'go') + btn('Remove', 'unspare') : ''));
  body += h('div', 'class="worn"', SLOT_ORDER.map(sl => { const it = S.worn[sl]; return h('div', 'class="slot ' + (it ? it.grade : '') + '"', h('small', '', SLOT_NAMES[sl]) + (it ? iconImg(it.id) + h('span', '', esc(idef(it.id).name)) + (sl !== 'weapon' ? btn('Remove', 'unwear|' + sl) : '') : h('span', 'class="note"', 'Empty'))); }).join(''));
  body += tabs([['equip', 'Equipment'], ['use', 'Use'], ['etc', 'Materials']], tab, 'invtab');
  const rows = [];
  if (tab === 'equip') {
    for (const it of S.inv.equip) { const d = EQUIP[it.id], ok = canWear(it); rows.push(h('div', 'class="it ' + it.grade + '"', iconImg(it.id) + h('div', 'class="nm"', h('b', '', esc((it.grade === 'relic' ? '✦ ' : it.grade === 'rare' ? 'Rare ' : it.grade === 'fine' ? 'Fine ' : '') + d.name)) + h('small', '', esc(equipLine(it, d) + compareLine(it)))) + btn('Equip', 'wear|' + it.uid, ok ? 'go' : 'off') + (d.slot === 'weapon' && (S.wslots || 1) >= 2 ? btn('Slot 2', 'spare|' + it.uid, ok ? '' : 'off') : ''))); }
  } else if (tab === 'use') {
    for (const id in S.inv.use) { const d = ITEMS[id]; rows.push(h('div', 'class="it"', iconImg(id) + h('div', 'class="nm"', h('b', '', esc(d.name + ' × ' + S.inv.use[id])) + h('small', '', esc(d.desc || ''))) + btn(d.scroll || d.slate ? 'Inscribe' : 'Use', 'use|' + id) + (d.scroll || d.slate ? '' : btn('Shortcut', 'p|keys|it:' + id)))); }
  } else {
    for (const id in S.inv.etc) { const d = ITEMS[id]; rows.push(h('div', 'class="it"', iconImg(id) + h('div', 'class="nm"', h('b', '', esc(d.name + ' × ' + S.inv.etc[id])) + h('small', '', d.quest ? 'Quest item' : 'Sells for ' + sellValue(id) + 'g at any shop')))); }
  }
  body += h('div', 'class="list"', rows.join('') || h('p', 'class="note"', 'Empty.'));
  if (tab === 'use') body += h('p', 'class="note"', 'Tap Shortcut to put an item on any button or the hotbar.');
  return { title: 'Bag · ' + fmt(S.glim) + ' glim', body };
};
function compareLine(it) {
  const d = EQUIP[it.id], cur = S.worn[d.slot]; if (!cur) return '';
  const da = (it.att || 0) - (cur.att || 0), dd = (it.def || 0) - (cur.def || 0), bits = [];
  if (da) bits.push((da > 0 ? '▲' : '▼') + ' att ' + Math.abs(da)); if (dd) bits.push((dd > 0 ? '▲' : '▼') + ' def ' + Math.abs(dd));
  return bits.length ? '  (' + bits.join(', ') + ' vs worn)' : '';
}
ACTIONS.invtab = t => { panelOpts = { tab: t }; renderPanel(); };
ACTIONS.wear = uid => { wear(uid); rerender(); };
ACTIONS.spare = uid => { wearSpare(uid); refreshTouchSkills(); rerender(); };
ACTIONS.unspare = () => { unwearSpare(); refreshTouchSkills(); rerender(); };
ACTIONS.invswap = () => { closePanel(); swapWeapon(); };
ACTIONS.unwear = sl => { unwear(sl); rerender(); };
ACTIONS.use = id => { const d = ITEMS[id]; if (d.scroll || d.slate) { panelOpts = { scroll: id }; renderPanel(); return; } if (d.recall) { closePanel(); useItem(id); return; } useItem(id); rerender(); };
ACTIONS.inscribe = (sc, uid) => { applyScroll(sc, uid); panelOpts = countItem(sc) ? { scroll: sc } : { tab: 'use' }; renderPanel(); };

// ---------------------------------------------------------------- skills
PANELS.skills = o => {
  // one tab per weapon (the one in your hand first) and one for the universal passives
  const tabsList = WTYPE_ORDER.map(t => [t, WTYPES[t].short]).concat([['uni', 'ANY']]);
  const tab = (o && o.tab) || curW();
  const list = BOOKS.filter(id => tab === 'uni' ? SKILLS[id].universal : SKILLS[id].w === tab);
  let body = tabs(tabsList, tab, 'sktab');
  body += h('p', 'class="money"', esc(fmt(S.glim) + ' glim. ' + (tab === 'uni' ? 'Universal passives work with every weapon.' : WTYPES[tab].name + ' skills work while you hold it; its buff lasts after you swap.')));
  body += h('div', 'class="list"', list.map(id => {
    const sk = SKILLS[id], lv = skRaw(id), maxed = lv >= sk.max, has = countItem('book_' + id);
    let cost = '';
    if (!lv) { const src = bookSources(id); cost = h('small', 'class="needs"', esc(has ? 'You have its skillbook.' : 'From its skillbook: ' + (src.length ? src.join(', ') : 'a boss, or the bazaar') + '. For now Odile in Kettle Cross also lends every book.')); }
    else if (!maxed) {
      const c = trainCost(id, lv + 1);
      cost = h('small', 'class="needs"', esc('Rank ' + (lv + 1) + ' (about ' + (c.minutes || '?') + ' min of grinding): ' + fmt(c.glim) + 'g') + c.mats.map(([m, n]) => ' · ' + h('span', countItem(m) >= n ? '' : 'class="short"', esc(n + ' ' + idef(m).name + ' (' + countItem(m) + ')'))).join('') + (c.pages ? ' · ' + h('span', pagesHave(id) >= c.pages ? '' : 'class="short"', esc(c.pages + ' page' + (c.pages > 1 ? 's' : '') + ' (' + pagesHave(id) + ')')) : ''));
    }
    const up = lv >= 1 && lv < 5 ? ' Rank 5: ' + RANK5[sk.role] : lv >= 5 && lv < 10 ? ' Rank 10: ' + RANK10[sk.role] : '';
    const tag = sk.role === 'universal' ? 'passive' : ROLES[sk.role].name.toLowerCase() + (sk.bkind ? ' · ' + sk.bkind : '') + (sk.apply ? ' · ' + FX_NAME[sk.apply] : '') + (sk.cash ? ' · vs ' + FX_NAME[sk.cash] : '');
    const sc = sk.kind !== 'passive' && lv ? btn('Shortcut', 'p|keys|sk:' + id) : '';
    return h('div', 'class="it sk"', h('span', 'class="kind" style="background:' + SKILL_COL[sk.kind] + '"', skillAbbr(id)) +
      h('div', 'class="nm"', h('b', '', esc(sk.name) + ' <em>' + lv + '/' + sk.max + '</em> ' + h('em', 'class="tag"', esc(tag))) +
        h('small', '', esc(sk.desc(Math.max(1, lv)) + (sk.mp ? ' MP ' + sk.mp(Math.max(1, lv)) + '.' : '') + up)) + cost) +
      (!lv && has ? btn('Read', 'use|book_' + id, 'go') : '') + (lv && !maxed ? btn('Train', 'train|' + id, canTrain(id) ? 'go' : 'off') : '') + sc);
  }).join(''));
  body += h('p', 'class="note"', 'Set up on one weapon, pay off on another: openers apply an effect, finishers hit far harder against it, and switching weapons within 3 seconds adds a chain bonus. One buff of each kind (Offence, Defence, Utility) at a time.');
  return { title: 'Skills', body };
};
ACTIONS.sktab = t => { panelOpts = { tab: t }; renderPanel(); };
const RANK5 = { main: '+1 target.', area: '+1 target.', opener: 'its effect lasts 30% longer.', finisher: 'casts 0.2s faster.', movement: '20% further.', buff: '30s longer.', mastery: '5% more damage.', universal: '' };
const RANK10 = { main: '+1 more target, or an extra shot.', area: 'adds its own effect.', opener: 'one more target.', finisher: 'a bigger payoff.', movement: 'applies its weapon\'s effect on the way.', buff: 'a small extra.', mastery: 'its quirk doubles.', universal: '' };
ACTIONS.train = id => { if (!trainSkill(id)) { const c = trainCost(id, skRaw(id) + 1); toast(S.glim < c.glim ? 'NOT ENOUGH GLIM' : 'NOT ENOUGH MATERIALS', '#ff77a8'); return; } toast(SKILLS[id].name.toUpperCase() + ' RANK ' + skRaw(id), '#73eff7'); rerender(); };
// the shortcuts panel: tap a shortcut to change it, or arrive with something to place
PANELS.keys = () => {
  const pick = panelOpts.pick, slot = panelOpts.slot;
  let body = '';
  if (pick) body += h('p', 'class="say"', esc('Where should ' + bindLabel(pick) + ' go? Tap a shortcut.'));
  else if (slot) body += h('p', 'class="say"', esc('Choose what goes on ' + KEY_NAMES[slot][0] + '.'));
  else body += h('p', 'class="note"', 'Every shortcut can hold a skill or an item. The attack button can hold a skill too.');
  body += h('div', 'class="list"', KEY_SLOTS.map(k => {
    const v = S.binds[k], nm = KEY_NAMES[k];
    const ok = !(pick && k === 'atk' && pick.startsWith('it:'));
    return h('div', 'class="it' + (slot === k ? ' sel' : '') + '"', h('div', 'class="nm"', h('b', '', esc(nm[0]) + (isTouch ? '' : ' <em>' + nm[1] + '</em>')) + h('small', '', esc(bindLabel(v) || 'Empty'))) +
      (pick ? (ok ? btn('Put here', 'bindset|' + k + '|' + pick, 'go') : '') : btn('Change', 'bindpick|' + k) + (v && k !== 'atk' ? btn('Clear', 'bindset|' + k + '|') : ''))
    );
  }).join(''));
  if (slot && !pick) {
    const opts = [];
    opts.push('basic');
    for (const id of skillsOf(S.cls)) if (skLv(id) && SKILLS[id].kind !== 'passive' && (!SKILLS[id].w || SKILLS[id].w === curW())) opts.push('sk:' + id);
    if (slot !== 'atk') for (const id in S.inv.use) { const d = ITEMS[id]; if (!d.scroll && !d.slate) opts.push('it:' + id); }
    body += h('p', 'class="note"', 'Choose:');
    body += h('div', 'class="list"', opts.map(o => h('div', 'class="it"', (o.startsWith('it:') ? iconImg(o.slice(3)) : o.startsWith('sk:') ? h('span', 'class="kind" style="background:' + SKILL_COL[SKILLS[o.slice(3)].kind] + '"', skillAbbr(o.slice(3))) : '') + h('div', 'class="nm"', h('b', '', esc(bindLabel(o)))) + btn('Use', 'bindset|' + slot + '|' + o, 'go'))).join('') || h('p', 'class="note"', 'Nothing to put here yet.'));
  }
  return { title: 'Shortcuts', body };
};
ACTIONS.bindpick = k => { panelOpts = { slot: k }; renderPanel(); };
ACTIONS.bindset = (k, v) => { setBind(k, v || null); panelOpts = {}; refreshTouchSkills(); renderPanel(); };
function iconURL(id) { return itemIconURL(idef(id)); }
function refreshTouchSkills() {
  const sw = document.getElementById('b-swap');
  if (sw && S) { const lab = (S.wslots || 1) >= 2 && S.spare ? WTYPES[wtypeOf(S.spare)].short.slice(0, 6) : 'SWAP'; if (sw.textContent !== lab) sw.textContent = lab; sw.classList.toggle('off', !((S.wslots || 1) >= 2 && S.spare)); }
  for (const k of ['atk', 'sk1', 'sk2', 'sk3', 'sk4', 'sk5']) {
    const b = document.getElementById('b-' + k), v = S && S.binds && S.binds[k];
    if (!b) continue;
    const key = v || '';
    if (b.dataset.v === key + '|' + (v && v.startsWith('it:') ? countItem(v.slice(3)) : '')) continue;
    b.dataset.v = key + '|' + (v && v.startsWith('it:') ? countItem(v.slice(3)) : '');
    if (!v) { b.textContent = '+'; b.style.borderColor = ''; }
    else if (v === 'basic') { b.textContent = 'ATK'; b.style.borderColor = ''; }
    else if (v.startsWith('sk:')) { const id = v.slice(3); b.textContent = SKILLS[id] ? skillAbbr(id) : '?'; b.style.borderColor = SKILLS[id] ? SKILL_COL[SKILLS[id].kind] : ''; }
    else { const id = v.slice(3); b.innerHTML = '<img src="' + iconURL(id) + '" style="width:60%;image-rendering:pixelated"><small>' + countItem(id) + '</small>'; b.style.borderColor = '#ffcd75'; }
  }
}

// ---------------------------------------------------------------- stats
PANELS.stats = () => {
  const st = ST;
  let body = h('p', 'class="money"', esc('Level ' + S.lvl + ' · Every stat helps every weapon. Holding: ' + WT().name + '.'));
  body += h('div', 'class="list"', STAT_KEYS.map(k => h('div', 'class="it"', h('div', 'class="nm"', h('b', '', STAT_NAMES[k] + ' ' + S.ap[k]) + h('small', '', statEffect(k, S.ap[k]))) + (S.apFree > 0 ? btn('+', 'ap|' + k, 'go') : ''))).join(''));
  body += h('div', 'class="row"', btn(S.autoAP ? 'Auto-assign: ON' : 'Auto-assign: OFF', 'autoap', S.autoAP ? 'on' : '') + (S.apFree ? h('span', 'class="note"', S.apFree + ' points to place') : ''));
  const lo = Math.round(st.maxHit * 0.8), hi = Math.round(st.maxHit);
  body += h('div', 'class="grid"', [['Damage', lo + ' – ' + hi], ['Weapon attack', st.att], ['Defence', st.def], ['Max HP', st.mhp], ['Max MP', st.mmp], ['Critical', Math.round(st.crit) + '% for ' + Math.round(st.critDmg * 100) + '%'], ['Speed', '+' + st.speed], ['Dodge', st.dodge.toFixed(1) + '%'], ['Accuracy', Math.round(st.acc)], ['HP recovery', st.hpRegen.toFixed(1) + '/s'], ['MP recovery', st.mpRegen.toFixed(1) + '/s'], ['Play time', Math.floor(S.playTime / 3600) + 'h ' + Math.floor(S.playTime / 60 % 60) + 'm'], ['Knock-outs', S.deaths]].map(([a, b]) => h('div', '', h('small', '', a) + h('b', '', esc(String(b))))).join(''));
  return { title: 'Stats', body };
};
ACTIONS.ap = k => { if (S.apFree <= 0) return; S.ap[k]++; S.apFree--; recalc(); rerender(); };
ACTIONS.autoap = () => { S.autoAP = !S.autoAP; if (S.autoAP) { S.ap = autoStats(S.cls, S.lvl); S.apFree = 0; recalc(); } rerender(); };

// ---------------------------------------------------------------- quests
PANELS.quests = o => {
  const tab = o.tab || 'active';
  let body = tabs([['active', 'Active'], ['open', 'Available'], ['done', 'Done']], tab, 'qtab');
  let ids = Object.keys(QUESTS);
  if (tab === 'active') ids = ids.filter(id => questActive(id));
  else if (tab === 'done') ids = ids.filter(id => questDone(id));
  else ids = ids.filter(id => questAvailable(QUESTS[id]));
  ids.sort((a, b) => (QUESTS[b].main ? 1 : 0) - (QUESTS[a].main ? 1 : 0) || QUESTS[a].lvl - QUESTS[b].lvl);
  body += h('div', 'class="list"', ids.map(id => {
    const q = QUESTS[id], giver = NPCS[q.giver], where = Object.keys(MAPS).find(m => (MAPS[m].npcs || []).some(([n]) => n === (tab === 'active' && questComplete(q) ? q.to : q.giver)));
    const lines = tab === 'active' ? q.goal.map((g, i) => h('div', goalMet(q, g, i) ? 'class="ok"' : '', esc(goalText(q, g, i)))).join('') + (questComplete(q) ? h('div', 'class="ok"', esc('Return to ' + NPCS[q.to].name + (where ? ' in ' + MAPS[where].name : ''))) : '') : h('small', '', esc('Lv ' + q.lvl + ' · from ' + giver.name + (where ? ' in ' + MAPS[where].name : '')));
    return h('div', 'class="it q"', h('div', 'class="nm"', h('b', '', (q.main ? '◆ ' : '') + esc(q.name)) + lines) + (tab === 'active' ? btn(S.track === id ? 'Tracking' : 'Track', 'track|' + id, S.track === id ? 'on' : '') : ''));
  }).join('') || h('p', 'class="note"', tab === 'open' ? 'Nothing new right now. Level up, or look for ! above people.' : 'None yet.'));
  return { title: 'Quests', body };
};
ACTIONS.qtab = t => { panelOpts = { tab: t }; renderPanel(); };
ACTIONS.track = id => { S.track = id; rerender(); };

// ---------------------------------------------------------------- bestiary
PANELS.bestiary = () => {
  const ids = Object.keys(MON).filter(id => S.kills[id]);
  const done = ids.filter(id => S.kills[id] >= 100 && !MON[id].boss && !MON[id].rare).length;
  let body = h('p', 'class="money"', esc(ids.length + ' of ' + Object.keys(MON).length + ' monsters seen · ' + done + ' entries complete (+5 max HP each)'));
  body += h('div', 'class="list"', ids.map(id => { const d = MON[id], k = S.kills[id]; const where = Object.keys(MAPS).filter(m => (MAPS[m].mobs || []).some(([t]) => t === id) || MAPS[m].rare === id || MAPS[m].boss === id).map(m => MAPS[m].name).slice(0, 3).join(', '); return h('div', 'class="it"', h('div', 'class="nm"', h('b', '', esc(d.name) + ' <em>Lv ' + d.lvl + '</em>') + h('small', '', esc((d.boss ? 'Boss' : d.rare ? 'Rare' : k >= 100 ? 'Complete' : k + '/100') + ' · defeated ' + k + ' · ' + where)))); }).join('') || h('p', 'class="note"', 'Defeat monsters to fill the bestiary.'));
  return { title: 'Bestiary', body };
};

// ---------------------------------------------------------------- travel
PANELS.travel = () => {
  const pts = TRAVEL_POINTS.filter(id => S.travel[id] && id !== S.map);
  const fee = id => MAPS[id].area === MAPS[S.map].area ? 0 : 20 + S.lvl * 3;
  let body = h('p', 'class="note"', 'Lanterns you have lit. Travelling to another region costs a small fee.');
  body += h('div', 'class="list"', pts.map(id => h('div', 'class="it"', h('div', 'class="nm"', h('b', '', esc(MAPS[id].name)) + h('small', '', esc(MAPS[id].area))) + btn(fee(id) ? fee(id) + 'g' : 'Free', 'go|' + id, S.glim >= fee(id) ? 'go' : 'off'))).join('') || h('p', 'class="note"', 'Light more town lanterns to travel between them.'));
  return { title: 'Travel', body };
};
ACTIONS.go = id => { const f = MAPS[id].area === MAPS[S.map].area ? 0 : 20 + S.lvl * 3; if (S.glim < f) return toast('NOT ENOUGH GLIM', '#ff77a8'); S.glim -= f; closePanel(); sfx.portal(); loadMap(id, 'town'); };

// ---------------------------------------------------------------- menu, help, saves, ending
PANELS.menu = () => {
  const alert = (n) => n ? ' •' : '';
  let body = h('div', 'class="menu"', [
    btn('Bag', 'p|inventory'), btn('Skills' + alert(trainableCount()), 'p|skills'), btn('Shortcuts', 'p|keys'), btn('Stats' + alert(S.apFree), 'p|stats'), btn('Quests', 'p|quests'),
    btn('World map', 'p|worldmap'), btn('Bestiary', 'p|bestiary'), btn('Appearance', 'p|look'), btn('Controls', 'p|help'), btn('Controller', 'p|pad'), btn('Zoom: ' + Math.round(ZOOM * 100) + '%', 'zoom'), btn('Sound: ' + Math.round(AUD.sfx * 100) + '%', 'vol|sfx'), btn('Music: ' + Math.round(AUD.music * 100) + '%', 'vol|music'), btn(S.opts && S.opts.overlay ? 'Session overlay: on' : 'Session overlay: off', 'overlay'), btn('Save code', 'p|saves')
  ].join(''));
  body += h('p', 'class="money"', esc('Total time played: ' + fmtDur(S.playTime) + ' · this session: ' + fmtDur(SESSION.t)));
  body += h('p', 'class="note"', esc('Progress saves automatically in this browser or app. Use a save code to back it up or move it to another device.'));
  return { title: 'Menu', body };
};
ACTIONS.p = (name, pick) => openPanel(name, pick ? { pick } : undefined);
ACTIONS.zoom = () => { ZOOM = ZOOMS[(ZOOMS.indexOf(ZOOM) + 1) % ZOOMS.length]; try { localStorage.setItem('vael_zoom', ZOOM); } catch (e) {} buildScene(); rerender(); };
ACTIONS.mute = () => { muted = !muted; busVolumes(); rerender(); };
ACTIONS.vol = k => { audioInit(); AUD[k] = VOL_STEPS[(VOL_STEPS.indexOf(AUD[k]) + 1) % VOL_STEPS.length]; if (!VOL_STEPS.includes(AUD[k])) AUD[k] = 0.5; audioSave(); busVolumes(); if (k === 'sfx') sfx.coin(); rerender(); };
ACTIONS.overlay = () => { S.opts = S.opts || {}; S.opts.overlay = !S.opts.overlay; save(); rerender(); };
PANELS.help = () => ({ title: 'Controls', body: h('div', 'class="list"', (padOn ? [
  ['Move', 'Left stick or D-pad'], ['Climb a rope', 'Up (jump to grab it)'], ['Talk, doors, posts', padKeyOf('interact') + ' (or up)'], ['Jump / drop through', padKeyOf('jump') + ' (down + ' + padKeyOf('jump') + ' to drop)'], ['Attack', padKeyOf('atk') + ' (hold to keep attacking; works in the air too)'],
  ['Left shortcuts', [padKeyOf('sk4'), padKeyOf('sk5')].filter(Boolean).join(', ')], ['Right shortcuts', [padKeyOf('sk1'), padKeyOf('sk2'), padKeyOf('sk3')].filter(Boolean).join(', ')], ['Hotbar', [padKeyOf('it1'), padKeyOf('it2'), padKeyOf('it3')].filter(Boolean).join(', ') || 'none'],
  ['Menu / Bag', padKeyOf('menu') + ' / ' + padKeyOf('bag')], ['In menus', 'D-pad to move, ' + padKeyOf('atk') + ' to press, ' + padKeyOf('jump') + ' to go back'], ['Change buttons', 'Menu, Controller']
] : isTouch ? [
  ['Move', 'Left pad'], ['Climb, talk, doors', 'Push the pad up'], ['Drop through a platform', 'Pad down + Jump'], ['Attack', 'ATK (hold to keep attacking)'], ['Skills and items', 'Five round buttons, three on the right and two above the pad; set them in Menu, Shortcuts'], ['Items', 'Tap the hotbar at the bottom'], ['Menu', 'MENU, top left']
] : [
  ['Move', 'Arrow keys'], ['Climb, talk, doors', 'Up'], ['Jump / drop through', 'Space (Down + Space to drop)'], ['Attack', 'Z or Ctrl (hold to repeat)'], ['Shortcuts', 'A, S, D, F, G and 1, 2, 3 (set them in Menu, Shortcuts)'], ['Bag / Skills / Stats', 'I / K / C'], ['Quests / Bestiary', 'Q / B'], ['Menu', 'Esc']
]).map(([a, b]) => h('div', 'class="it"', h('div', 'class="nm"', h('b', '', a) + h('small', '', b)))).join('')) });
PANELS.saves = () => ({ title: 'Save code', body: h('p', 'class="note"', 'Copy this code somewhere safe. Paste a code below to load it on any device.') + `<textarea id="savecode" readonly>${esc(exportSave())}</textarea>` + h('div', 'class="row"', btn('Copy', 'copysave', 'go')) + '<textarea id="loadcode" placeholder="Paste a save code here"></textarea>' + h('div', 'class="row"', btn('Load this code', 'loadsave') + btn('Start over', 'askreset', 'danger')) });
ACTIONS.copysave = () => { const t = document.getElementById('savecode'); t.select(); try { navigator.clipboard.writeText(t.value).then(() => toast('COPIED', '#a7f070')).catch(() => { document.execCommand('copy'); toast('COPIED', '#a7f070'); }); } catch (e) { document.execCommand('copy'); } };
ACTIONS.loadsave = () => { const v = document.getElementById('loadcode').value; if (importSave(v)) location.reload(); else toast('THAT CODE DID NOT WORK', '#ff77a8'); };
ACTIONS.askreset = () => { UIBODY.innerHTML = h('p', 'class="say"', 'Start a new game? Your current progress in this browser will be deleted. Copy your save code first if you might want it back.') + h('div', 'class="row"', btn('Delete and start over', 'doreset', 'danger') + btn('Keep playing', 'p|menu')); };
ACTIONS.doreset = () => resetProgress();
PANELS.ending = () => ({ title: 'Floor 1 complete', body: h('p', 'class="say"', esc('The Gatewarden is quiet and the stair is open. Above you: the Gloaming, a floor half-lost to the dark, and somewhere on it, whoever has been snuffing the lanterns.')) + h('p', 'class="note"', esc('Floor 1 done in ' + Math.floor(S.playTime / 3600) + 'h ' + Math.floor(S.playTime / 60 % 60) + 'm, at level ' + S.lvl + '. The stair to the right leads up to Emberwick, the first town of floor 2. Odile will meet you there.')) + h('div', 'class="row"', btn('Keep exploring', 'close', 'go')) });

// ---------------------------------------------------------------- crafting
ACTIONS.crafting = st => openPanel('craft', { station: st });
PANELS.craft = o => {
  const st = STATIONS[o.station];
  let body = h('p', 'class="note"', esc(st.blurb)) + h('div', 'class="money"', fmt(S.glim) + ' glim');
  const list = RECIPES.filter(r => r.station === o.station && (!r.after || questDone(r.after)) && true);
  list.sort((a, b) => a.lvl - b.lvl);
  body += h('div', 'class="list"', list.map(r => {
    const d = idef(r.out), ok = canCraft(r), locked = false;
    const needs = r.needs.map(([id, n]) => { const have = countItem(id); return h('span', have >= n ? 'class="ok"' : 'class="lack"', esc(idef(id).name + ' ' + Math.min(have, n) + '/' + n)); }).join(' · ') + (r.glim ? ' · ' + h('span', S.glim >= r.glim ? 'class="ok"' : 'class="lack"', r.glim + 'g') : '');
    const info = EQUIP[r.out] ? equipLine({ att: d.att || 0, def: d.def || 0, slots: d.slots, grade: 'fine' }, d) : (d.desc || '');
    return h('div', 'class="it"', iconImg(r.out) + h('div', 'class="nm"', h('b', '', esc((r.n > 1 ? r.n + ' × ' : '') + d.name) + (locked ? ' <em>Lv ' + r.lvl + '</em>' : '')) + h('small', '', esc(info)) + h('small', 'class="needs"', needs)) + btn('Craft', 'docraft|' + r.id, ok ? 'go' : 'off'));
  }).join(''));
  return { title: st.name, body };
};
ACTIONS.docraft = id => { craft(id); rerender(); };

// ---------------------------------------------------------------- floor 2: companions, tokens, second job
PANELS.companions = () => {
  const opts = ['vanguard', 'arcanist', 'ranger', 'shade'].filter(c => c !== S.cls);
  const cur = S.companions || [];
  let body = h('p', 'class="note"', esc('Up to two companions fight beside you in the field. They take 15% of the EXP. Fight alone and you deal 15% more damage instead.'));
  body += h('div', 'class="list"', opts.map(c => h('div', 'class="it"', h('div', 'class="nm"', h('b', '', esc(COMP_NAMES[c] + ', ' + CLASSES[c].name)) + h('small', '', esc(c === 'vanguard' ? 'Fights up close.' : c === 'arcanist' ? 'Casts bolts from a distance.' : c === 'ranger' ? 'Shoots from a distance.' : 'Throws knives from a distance.'))) + btn(cur.includes(c) ? 'Dismiss' : 'Hire', 'comp|' + c, cur.includes(c) ? 'on' : cur.length >= 2 ? 'off' : 'go'))).join(''));
  body += h('div', 'class="row"', btn('Go alone', 'compnone'));
  return { title: 'Companions', body };
};
ACTIONS.comp = c => { S.flags.hallJoined = true; S.companions = S.companions || []; if (S.companions.includes(c)) S.companions = S.companions.filter(x => x !== c); else if (S.companions.length < 2) S.companions.push(c); syncCompanions(); recalc(); rerender(); };
ACTIONS.compnone = () => { S.flags.hallJoined = true; S.companions = []; syncCompanions(); recalc(); rerender(); };
PANELS.tokens = () => {
  let body = h('div', 'class="money"', countItem('trial_token') + ' Trial Tokens');
  body += h('div', 'class="list"', TOKEN_SHOP.map(([id, cost]) => { const d = idef(id); return h('div', 'class="it ' + (d.rare ? 'rare' : '') + '"', iconImg(id) + h('div', 'class="nm"', h('b', '', esc(d.name)) + h('small', '', esc(EQUIP[id] ? equipLine({ att: d.att || 0, def: d.def || 0, slots: d.slots, grade: 'rare' }, d) : d.desc || ''))) + btn(cost + ' tokens', 'tbuy|' + id + '|' + cost, countItem('trial_token') >= cost ? 'go' : 'off')); }).join(''));
  return { title: 'Trial Token counter', body };
};
ACTIONS.tbuy = (id, cost) => { cost = +cost; if (countItem('trial_token') < cost) return; removeItem('trial_token', cost); addItem(id, 1, false, EQUIP[id] ? 'rare' : undefined); sfx.coin(); rerender(); };
PANELS.spec = () => {
  if (S.spec) return { title: 'Second lantern', body: h('p', 'class="say"', esc('You are a ' + SPECS[S.spec].name + '.')) };
  const opts = Object.keys(SPECS).filter(k => SPECS[k].cls === S.cls);
  let body = h('p', 'class="say"', esc('Mael: "Which way will you burn?" This choice is permanent.'));
  body += h('div', 'class="list"', opts.map(k => h('div', 'class="it"', h('div', 'class="nm"', h('b', '', esc(SPECS[k].name)) + h('small', '', esc(SPECS[k].blurb)) + h('small', '', esc('Skills: ' + Object.keys(SKILLS).filter(id => SKILLS[id].cls === k).map(id => SKILLS[id].name).join(', ')))) + btn('Choose', 'dospec|' + k, 'go'))).join(''));
  return { title: 'The second lantern', body };
};
ACTIONS.dospec = k => { advanceSpec(k); openPanel('skills'); };

// ---------------------------------------------------------------- appearance
PANELS.look = () => {
  const L = S.look;
  const row = (k, label, names) => h('div', 'class="it"', h('div', 'class="nm"', h('b', '', label) + h('small', '', esc(names[L[k] || 0]))) + btn('◀', 'lk|' + k + '|-1') + btn('▶', 'lk|' + k + '|1'));
  let body = h('div', 'style="text-align:center"', '<img src="' + lookPreviewURL() + '" style="image-rendering:pixelated;height:120px">');
  body += h('div', 'class="list"', [
    row('skin', 'Skin', LOOK_OPTS.skin.map(x => x[0])), row('hair', 'Hair', LOOK_OPTS.hair), row('hairCol', 'Hair colour', LOOK_OPTS.hairCol.map(x => x[0])), row('eyes', 'Eyes', LOOK_OPTS.eyes.map(x => x[0])),
    h('div', 'class="it"', h('div', 'class="nm"', h('b', '', 'Headgear') + h('small', '', S.look.hideHat ? 'Hidden: your hair shows' : 'Shown when you wear a hat')) + btn(S.look.hideHat ? 'Show' : 'Hide', 'lkhat'))
  ].join(''));
  body += h('p', 'class="note"', 'What you wear shows too: tops, trousers, boots, gloves and hats take on the colour of the item, and your weapon glows in its colour. Change your look here any time.');
  return { title: 'Appearance', body };
};
ACTIONS.lk = (k, d) => { const n = { skin: LOOK_OPTS.skin.length, hair: LOOK_OPTS.hair.length, hairCol: LOOK_OPTS.hairCol.length, eyes: LOOK_OPTS.eyes.length }[k]; S.look[k] = ((S.look[k] || 0) + (+d) + n) % n; rerender(); };
ACTIONS.lkhat = () => { S.look.hideHat = !S.look.hideHat; rerender(); };
