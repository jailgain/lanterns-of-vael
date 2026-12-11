// =====================================================================
//  HUD: crisp pixel overlay drawn on the 2D canvas above the scene
// =====================================================================
const SKILL_COL = { attack: '#b13e53', move: '#3b5dc9', buff: '#38b764', passive: '#566c86' };
function skillAbbr(id) { const w = SKILLS[id].name.split(' '); return (w.length > 1 ? w[0][0] + w[1][0] : w[0].slice(0, 2)).toUpperCase(); }
function bar(x, y, w, h, fr, col, label) {
  ctx.fillStyle = '#1a1c2c'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = '#333c57'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = col; ctx.fillRect(x, y, Math.round(w * clamp(fr, 0, 1)), h);
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x, y, Math.round(w * clamp(fr, 0, 1)), 1);
  if (label) text(ctx, label, x + w + 4, y + Math.round((h - 5) / 2), '#f4f4f4');
}
function box(x, y, w, h, fill = 'rgba(26,28,44,0.72)', edge = '#566c86') { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); ctx.fillStyle = edge; ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y + h - 1, w, 1); ctx.fillRect(x, y, 1, h); ctx.fillRect(x + w - 1, y, 1, h); }
let miniFor = null, miniC = null;
function minimap() {
  if (miniFor === M.id && miniC) return miniC;
  const w = 96, h = Math.max(30, Math.min(56, Math.round(96 * M.h / M.w))), sx = w / M.w, sy = h / M.h;
  miniC = mkCanvas(w, h); const x = miniC.getContext('2d');
  x.fillStyle = 'rgba(26,28,44,0.72)'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#566c86'; x.fillRect(0, 0, w, 1); x.fillRect(0, h - 1, w, 1); x.fillRect(0, 0, 1, h); x.fillRect(w - 1, 0, 1, h);
  for (const s of M.segs) { if (s.temp) continue; x.fillStyle = s.wood ? '#c28569' : '#38b764'; x.fillRect(Math.round(s.x1 * sx), Math.round(s.y * sy), Math.max(2, Math.round((s.x2 - s.x1) * sx)), 1); }
  for (const r of M.ropes) { x.fillStyle = '#8f563b'; x.fillRect(Math.round(r.x * sx), Math.round(r.top * sy), 1, Math.max(1, Math.round((r.bottom - r.top) * sy))); }
  miniC.sx = sx; miniC.sy = sy; miniFor = M.id;
  return miniC;
}
function trackedQuest() {
  if (S.track && questActive(S.track)) return QUESTS[S.track];
  const act = Object.keys(S.quests).filter(id => questActive(id)).map(id => QUESTS[id]);
  return act.find(q => q.main) || act[0] || null;
}
function drawHUD() {
  HUD_HITS.length = 0;
  const st = ST;
  // exp strip
  const fr = S.xp / need(S.lvl);
  ctx.fillStyle = '#1a1c2c'; ctx.fillRect(0, 0, HW, 3);
  ctx.fillStyle = '#ffcd75'; ctx.fillRect(0, 0, Math.round(HW * fr), 2);
  // character
  text(ctx, 'LV ' + S.lvl, 6, 7, '#ffcd75', 2);
  // the weapon in your hand, and the one in slot 2
  { const wx0 = 6 + textW('LV ' + S.lvl, 2) + 6, cur = WT().short;
    text(ctx, cur, wx0, 8, '#f4f4f4');
    if ((S.wslots || 1) >= 2) { const sx = wx0 + textW(cur) + 4; text(ctx, '/ ' + (S.spare ? WTYPES[wtypeOf(S.spare)].short : 'EMPTY'), sx, 8, '#566c86'); if (S.spare) HUD_HITS.push({ x: wx0 - 2, y: 4, w: 120, h: 12, fn: () => { swapWeapon(); } }); }
    if (P.chain && P.chain.n > 0) { const cw = 46, fr2 = P.chain.t / chainWin(); text(ctx, 'CHAIN +' + Math.round(P.chain.n * chainStep() * 100) + '%', wx0, 15, '#ffcd75'); ctx.fillStyle = '#1a1c2c'; ctx.fillRect(wx0 + 50, 16, cw, 3); ctx.fillStyle = '#ffcd75'; ctx.fillRect(wx0 + 50, 16, Math.round(cw * fr2), 3); }
  }
  bar(6, 21, 80, 5, S.hp / st.mhp, '#e43b44', 'HP ' + Math.ceil(S.hp) + '/' + st.mhp);
  bar(6, 29, 80, 5, S.mp / st.mmp, '#41a6f6', 'MP ' + Math.floor(S.mp) + '/' + st.mmp);
  text(ctx, 'EXP ' + (fr * 100).toFixed(1) + '%', 6, 38, '#ffcd75');
  if (S.worn.lantern) { const om = oilMax(); ctx.fillStyle = '#1a1c2c'; ctx.fillRect(50, 37, 38, 6); ctx.fillStyle = S.oil > om * 0.25 ? '#ffcd75' : '#ef7d57'; ctx.fillRect(51, 38, Math.round(36 * S.oil / Math.max(1, om)), 4); text(ctx, 'OIL', 92, 38, S.oil > 0 ? '#ffcd75' : '#ef7d57'); }
  ctx.drawImage(SPR.coin, 6, 46); text(ctx, fmt(S.glim), 14, 46, '#ffcd75');
  // menu button and alerts
  const alerts = (trainableCount() > 0 ? 1 : 0) + (S.apFree > 0 ? 1 : 0);
  box(6, 56, 34, 12); text(ctx, 'MENU', 9, 60, '#f4f4f4', 1, 'left', null);
  if (alerts) { ctx.fillStyle = '#e43b44'; ctx.fillRect(36, 54, 6, 6); }
  HUD_HITS.push({ x: 4, y: 52, w: 40, h: 18, fn: () => openPanel('menu') });
  // buffs
  let bx = 46;
  for (const k in P.buffs) { const b = P.buffs[k]; box(bx, 56, 12, 12, SKILL_COL.buff, '#a7f070'); text(ctx, skillAbbr(k), bx + 2, 59, '#f4f4f4', 1, 'left', null); text(ctx, Math.ceil(b.t), bx + 6, 70, '#a7f070', 1, 'center'); bx += 15; }
  // minimap
  const mm = minimap(), mx = HW - 100, my = 6;
  ctx.drawImage(mm, mx, my);
  HUD_HITS.push({ x: mx, y: my, w: mm.width, h: mm.height + 10, fn: () => openPanel('worldmap') });
  for (const m of mobs) if (!m.dead) { ctx.fillStyle = m.boss || m.d.rare ? '#ff77a8' : '#e43b44'; ctx.fillRect(mx + Math.round(m.x * mm.sx), my + Math.round(m.y * mm.sy) - 2, 1, 1); }
  for (const p of portals) { if (portalHidden(p)) continue; ctx.fillStyle = '#73eff7'; ctx.fillRect(mx + Math.round(p.x * mm.sx), my + Math.round(p.y * mm.sy) - 3, 1, 2); }
  for (const n of npcsHere) { ctx.fillStyle = npcMarker(n.id) ? '#ffcd75' : '#a7f070'; ctx.fillRect(mx + Math.round(n.x * mm.sx), my + Math.round(n.y * mm.sy) - 3, 1, 2); }
  ctx.fillStyle = '#fff6c9'; ctx.fillRect(mx + Math.round(P.x * mm.sx) - 1, my + Math.round(P.y * mm.sy) - 3, 2, 2);
  text(ctx, M.name, mx + 48, my + mm.height + 3, '#f4f4f4', 1, 'center');
  if (S.opts && S.opts.overlay) drawSessionOverlay();
  // quest tracker
  const q = trackedQuest();
  let qy = my + mm.height + 13;
  if (q) {
    text(ctx, (questComplete(q) ? 'DONE: ' : '') + q.name, mx, qy, questComplete(q) ? '#a7f070' : '#ffcd75'); qy += 8;
    if (questComplete(q)) { text(ctx, 'RETURN TO ' + NPCS[q.to].name, mx, qy, '#f4f4f4'); }
    else q.goal.forEach((g, i) => { if (qy < HH * 0.46) { const t = goalText(q, g, i); text(ctx, t.length > 25 ? t.slice(0, 24) + '.' : t, mx, qy, goalMet(q, g, i) ? '#a7f070' : '#f4f4f4'); qy += 7; } });
    HUD_HITS.push({ x: mx, y: my + mm.height + 10, w: 100, h: 30, fn: () => openPanel('quests') });
  }
  // trial status
  if (trial || jobTrial) {
    const tt = Math.max(0, Math.ceil((trial || jobTrial).t)), clock = Math.floor(tt / 60) + ':' + String(tt % 60).padStart(2, '0');
    let line = '';
    if (trial) line = ['', 'LIGHT SHARDS ' + trial.shards + '/20', 'LIGHT THREE LANTERNS', 'HOLD THE FLAME ' + Math.ceil(trial.flameT) + 'S  -  FLAME ' + Math.ceil(trial.flameHP) + '%', 'THE TRIAL WARDEN' + (trial.headLit ? '' : '  -  HEAD DARK'), 'PASSED'][trial.stage];
    else line = 'DARK MARBLES ' + countItem('dark_marble') + '/30';
    text(ctx, clock, HW / 2, 24, tt < 30 ? '#ef7d57' : '#fff6c9', 2, 'center'); text(ctx, line, HW / 2, 38, '#ffcd75', 1, 'center');
  }
  // boss bar
  const boss = mobs.find(m => m.boss && !m.dead);
  if (boss) {
    const bw = Math.min(200, HW - 230), bxx = Math.round(HW / 2 - bw / 2);
    text(ctx, boss.d.name + (boss.immune ? '  -  IMMUNE' : ''), HW / 2, 7, boss.immune ? '#94b0c2' : '#ff77a8', 1, 'center');
    bar(bxx, 15, bw, 4, boss.hp / boss.mhp, '#e43b44');
  }
  // hotbar: the five skill shortcuts, then the three hotbar shortcuts; any of them can hold a skill or an item
  const HB = ['sk4', 'sk5', 'sk1', 'sk2', 'sk3', 'it1', 'it2', 'it3'];
  const sz = 18, gap = 3, hbw = HB.length * sz + (HB.length - 1) * gap + 8, hx = Math.round(HW / 2 - hbw / 2), hy = HH - sz - 5;
  HB.forEach((k, i) => {
    const x = hx + i * (sz + gap) + (i >= 5 ? 8 : 0), y = hy, v = S.binds[k];
    box(x, y, sz, sz, 'rgba(26,28,44,0.78)', i < 5 ? '#41a6f6' : '#ffcd75');
    if (v && v.startsWith('sk:') && SKILLS[v.slice(3)]) {
      const id = v.slice(3), sk = SKILLS[id], lv = skLv(id);
      ctx.fillStyle = lv ? SKILL_COL[sk.kind] : '#333c57'; ctx.fillRect(x + 2, y + 2, sz - 4, sz - 4);
      text(ctx, skillAbbr(id), x + sz / 2, y + 5, '#f4f4f4', 1, 'center');
      if (sk.mp && S.mp < sk.mp(lv || 1)) { ctx.fillStyle = 'rgba(10,10,40,0.5)'; ctx.fillRect(x + 1, y + 1, sz - 2, sz - 2); }
    } else if (v && v.startsWith('it:')) {
      const id = v.slice(3); ctx.drawImage(itemIcon(idef(id)), x + 4, y + 3); const c = countItem(id); text(ctx, String(c), x + sz - 2, y + sz - 6, c ? '#f4f4f4' : '#e43b44', 1, 'right');
    }
    if (padOn) { const pk = padKeyOf(k); if (pk) text(ctx, pk, x + 2, y + 2, '#94b0c2', 1, 'left', null); }
    else if (!isTouch) text(ctx, KEY_NAMES[k][1], x + 2, y + 2, '#94b0c2', 1, 'left', null);
    HUD_HITS.push({ x, y, w: sz, h: sz, fn: () => { if (S.binds[k]) press[k] = true; else openPanel('keys', { slot: k }); } });
  });
  // log, above the hotbar
  let ly = hy - 10;
  for (let i = logs.length - 1; i >= 0; i--) { const l = logs[i]; ctx.globalAlpha = l.t > 5 ? 6 - l.t : 1; text(ctx, l.msg, HW / 2, ly, l.col, 1, 'center'); ly -= 8; }
  ctx.globalAlpha = 1;
  // area title
  if (areaTitle) {
    const a = areaTitle.t < 0.4 ? areaTitle.t / 0.4 : areaTitle.t > 2.8 ? (3.5 - areaTitle.t) / 0.7 : 1;
    ctx.globalAlpha = clamp(a, 0, 1);
    text(ctx, areaTitle.area, HW / 2, 34, '#94b0c2', 1, 'center');
    text(ctx, areaTitle.name, HW / 2, 42, '#fff6c9', 2, 'center');
    if (areaTitle.lvl) text(ctx, areaTitle.lvl, HW / 2, 56, '#ffcd75', 1, 'center');
    ctx.globalAlpha = 1;
  }
  // toasts
  if (toasts.length) {
    const t = toasts[0], a = t.t < 0.2 ? t.t / 0.2 : t.t > 2.2 ? (2.6 - t.t) / 0.4 : 1;
    ctx.globalAlpha = clamp(a, 0, 1);
    const yy = 76 - (t.t < 0.2 ? (0.2 - t.t) * 40 : 0);
    text(ctx, t.msg, HW / 2, yy, t.col, textW(t.msg, 3) > HW - 230 ? 2 : 3, 'center');
    if (t.sub) text(ctx, t.sub, HW / 2, yy + 20, '#f4f4f4', 1, 'center');
    ctx.globalAlpha = 1;
  }
  if (P.ko > 0) text(ctx, 'KNOCKED OUT...', HW / 2, HH / 2 - 10, '#ff77a8', 2, 'center');
}
function drawWorldText() {
  // world positions -> interface positions
  const k = HH / VH, wx = x => (x - cam.x) * k, wy = y => (y - cam.y) * k;
  for (const n of npcsHere) {
    const mk = npcMarker(n.id);
    text(ctx, NPCS[n.id].name, wx(n.x), wy(n.y + 3), '#fff6c9', 1, 'center');
    if (mk) text(ctx, mk, wx(n.x), wy(n.y - 34) + Math.round(Math.sin(T * 4) * 2), mk === '?' ? '#a7f070' : '#ffcd75', 2, 'center');
  }
  for (const p of portals) {
    if (portalHidden(p)) continue;
    const shut = GATES[p.key] && GATES[p.key]();
    const lab = (p.side === 'l' ? '< ' : '') + p.label + (p.side === 'r' ? ' >' : '') + (shut ? ' (SHUT)' : '');
    const bob = Math.round(Math.sin(T * 2.5 + p.x) * 1.5);
    text(ctx, lab, wx(p.x), wy(p.y - 52) + bob, shut ? '#94b0c2' : p.door ? '#ffcd75' : '#9fe8ff', 1, 'center');
  }
  if (P.hint && P.ko <= 0) text(ctx, (isTouch ? 'PUSH UP: ' : 'UP: ') + P.hint.label, wx(P.x), wy(P.y - 40), '#a7f070', 1, 'center');
  for (const m of mobs) {
    const d = m.d;
    if (m.boss) continue;
    const top = d.ai === 'float' ? m.y - m.h / 2 : m.y - m.h;
    if (m.state === 'tell') text(ctx, '!', wx(m.x), wy(top) - 10, '#ffcd75', 1, 'center');
    if (!m.dead && (m.hp < m.mhp || d.rare)) {
      const bw = d.rare ? 34 : 18, bx = Math.round(wx(m.x) - bw / 2), byy = Math.round(wy(top) - 5);
      ctx.fillStyle = '#1a1c2c'; ctx.fillRect(bx - 1, byy - 1, bw + 2, 4);
      ctx.fillStyle = '#b13e53'; ctx.fillRect(bx, byy, bw, 2);
      ctx.fillStyle = '#38b764'; ctx.fillRect(bx, byy, Math.round(bw * m.hp / m.mhp), 2);
      if (d.rare) text(ctx, d.name + '  LV ' + d.lvl, wx(m.x), byy - 8, '#ff77a8', 1, 'center');
    }
  }
  const COLS = { hit: '#ef7d57', crit: '#ffcd75', hurt: '#b26ef0', miss: '#94b0c2', coin: '#ffcd75', heal: '#a7f070', mana: '#73eff7', xp: '#fff6c9', mark: '#e43b44' };
  for (const nn of nums) {
    const a = nn.t > 0.7 ? (1 - nn.t) / 0.3 : 1, y = nn.y - nn.t * 22;
    ctx.globalAlpha = clamp(a, 0, 1);
    const sc = nn.kind === 'crit' ? 3 : nn.kind === 'coin' || nn.kind === 'miss' || nn.kind === 'xp' || nn.kind === 'mark' ? 1 : 2;
    text(ctx, nn.v, wx(nn.x), wy(y), COLS[nn.kind], sc, 'center');
  }
  ctx.globalAlpha = 1;
}
function drawStart() {
  ctx.fillStyle = 'rgba(14,10,26,0.78)'; ctx.fillRect(0, 0, HW, HH);
  text(ctx, 'LANTERNS OF VAEL', HW / 2, 40, '#ffcd75', 3, 'center');
  text(ctx, 'FLOOR 1: THORNMERE', HW / 2, 62, '#73eff7', 1, 'center');
  const lines = isTouch
    ? ['LEFT PAD: MOVE. PUSH UP TO CLIMB, TALK OR USE A DOOR.', 'JUMP, ATK, AND THREE SKILL BUTTONS ON THE RIGHT.', 'TAP THE HOTBAR AT THE BOTTOM TO USE ITEMS.', 'MENU (TOP LEFT): BAG, SKILLS, STATS, QUESTS, SAVE.']
    : ['ARROWS: MOVE. UP: CLIMB, TALK, USE A DOOR.', 'SPACE: JUMP. Z: ATTACK. A S D: SKILLS. 1 2 3: ITEMS.', 'I: BAG. K: SKILLS. C: STATS. Q: QUESTS. B: BESTIARY.', 'ESC: MENU, SAVE CODES AND SETTINGS.'];
  lines.forEach((l, i) => text(ctx, l, HW / 2, 92 + i * 12, '#f4f4f4', 1, 'center'));
  text(ctx, S.lvl > 1 || S.map !== 'd1' ? 'WELCOME BACK: LEVEL ' + S.lvl + ', ' + MAPS[S.map].name.toUpperCase() : 'A NEW CLIMB BEGINS', HW / 2, 154, '#a7f070', 1, 'center');
  if (Math.floor(performance.now() / 500) % 2 === 0) text(ctx, isTouch ? 'TAP TO START' : 'PRESS ANY KEY TO START', HW / 2, 176, '#ffcd75', 1, 'center');
}

// optional overlay: this session's play time, EXP per minute over the last five minutes, time to the next level
function fmtDur(sec) { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec % 60; return h ? h + 'h ' + String(m).padStart(2, '0') + 'm' : m + 'm ' + String(s).padStart(2, '0') + 's'; }
function sessionRate() {
  const win = Math.min(300, SESSION.t), from = SESSION.t - 300;
  while (SESSION.xp.length && SESSION.xp[0][0] < from) SESSION.xp.shift();
  const sum = SESSION.xp.reduce((a, e) => a + e[1], 0);
  return win > 20 ? sum / win * 60 : 0;
}
function drawSessionOverlay() {
  const rate = sessionRate(), left = need(S.lvl) - S.xp;
  const gr = rateOf(SESSION.glim = SESSION.glim || []), dr = rateOf(SESSION.drops = SESSION.drops || []);
  const lines = [['SESSION', fmtDur(SESSION.t)], ['EXP/MIN', rate ? fmt(Math.round(rate)) : '-'], ['TO LEVEL', rate ? fmtDur(left / rate * 60) : '-'], ['GLIM/MIN', gr ? fmt(Math.round(gr)) : '-'], ['DROPS/MIN', dr ? dr.toFixed(1) : '-']];
  const x = 4, y = 74, w = 92, hgt = lines.length * 9 + 5;
  box(x, y, w, hgt, 'rgba(26,28,44,0.7)', '#566c86');
  lines.forEach(([a, b], i) => { text(ctx, a, x + 4, y + 4 + i * 9, '#94b0c2', 1, 'left', null); text(ctx, b, x + w - 4, y + 4 + i * 9, '#f4f4f4', 1, 'right', null); });
}
