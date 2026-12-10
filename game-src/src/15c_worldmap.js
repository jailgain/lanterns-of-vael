// =====================================================================
//  world map: tap the minimap (or Menu, World map)
//  Each floor's maps are laid out from how they link (right, left, up, down), with the routes between them.
//  Towns, bosses and mini-bosses are marked. The finder lights up every map a chosen monster lives on.
//  Maps you haven't visited are faded; secret maps stay hidden until found.
// =====================================================================
const mapFloor = id => MAPS[id].floor || 1;
const sideVec = s => s.startsWith('r') ? [1, 0] : s.startsWith('l') ? [-1, 0] : s.startsWith('t') ? [0, -1] : [0, 1];
const WM_LAYOUT = {};
// floor 1 is laid out by hand: the main road along the middle, Lumen Spire and Saltmarrow above, Hollowbough and Cindercrag below
const WM_FIXED = { 1: {
  d1: [0, 0], d2: [1, 0], d3: [2, 0], d4: [3, 0], d5: [4, 0], d6: [5, 0], d7: [6, 0], k1: [7, 0], o1: [8, 0], o2: [9, 0],
  r1: [10, 0], r2: [11, 0], r3: [12, 0], r4: [13, 0], r5: [14, 0], r6: [15, 0], r7: [16, 0], stair: [17, 0],
  den_d: [4, 1], den_o: [9, -1],
  rh: [7, 1], h1: [7, 2], h2: [6, 2], den_h: [6, 3], h3: [8, 2], h4: [9, 2], h5: [9, 3], hg: [10, 3], p1: [10, 2], p2: [11, 2], p3: [12, 2], p4: [13, 2],
  rc: [6, 1], c1: [5, 2], c2: [4, 2], c3: [3, 2], c4: [2, 2], c5: [1, 2], den_c: [1, 3],
  rl: [7, -1], l1: [7, -2], l2: [8, -2], l3: [9, -2], l4: [10, -2], l5: [11, -2], den_l: [11, -3],
  rs: [6, -1], s1: [5, -2], s2: [4, -2], s3: [3, -2], s4: [2, -2], s5: [1, -2], den_s: [1, -3]
} };
function wmLayout(floor) {
  if (WM_LAYOUT[floor]) return WM_LAYOUT[floor];
  const ids = Object.keys(MAPS).filter(id => mapFloor(id) === floor);
  const inF = new Set(ids), adj = {};
  for (const id of ids) adj[id] = [];
  for (const [a, sa, b, sb] of LINKS) if (inF.has(a) && inF.has(b)) { adj[a].push([b, sideVec(sa)]); adj[b].push([a, sideVec(sb)]); }
  const pos = {}, used = new Set(), key = (x, y) => x + ',' + y;
  const fixed = WM_FIXED[floor] || {};
  for (const id of ids) if (fixed[id]) { pos[id] = fixed[id].slice(); used.add(key(...fixed[id])); }
  const place = (id, x, y, d) => {
    // the spot the link points at; if taken, step sideways into the next row (keeps branches next to their parent)
    const p1 = [-d[1], d[0]], p2 = [d[1], -d[0]];
    for (let r = 0; r < 12; r++) for (const [tx, ty] of r ? [[p2[0] * r, p2[1] * r], [p1[0] * r, p1[1] * r], [d[0] * r, d[1] * r]] : [[0, 0]]) {
      const px = x + tx, py = y + ty; if (!used.has(key(px, py))) { pos[id] = [px, py]; used.add(key(px, py)); return; }
    }
    for (let r = 1; ; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (!used.has(key(x + dx, y + dy))) { pos[id] = [x + dx, y + dy]; used.add(key(x + dx, y + dy)); return; }
  };

  for (const start of ids) {
    if (pos[start]) continue;
    const base = Object.keys(pos).length ? [Math.max(...Object.values(pos).map(p => p[0])) + 2, 0] : [0, 0];
    place(start, base[0], base[1], [1, 0]);
    const q = [start];
    while (q.length) { const a = q.shift(); for (const [b, d] of adj[a]) if (!pos[b]) { place(b, pos[a][0] + d[0], pos[a][1] + d[1], d); q.push(b); } }
  }
  const xs = Object.values(pos).map(p => p[0]), ys = Object.values(pos).map(p => p[1]);
  const lay = { pos, ids, minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys), edges: LINKS.filter(([a, , b]) => inF.has(a) && inF.has(b)) };
  WM_LAYOUT[floor] = lay; return lay;
}
const mapMonsters = id => (MAPS[id].mobs || []).map(([t]) => t).filter(t => MON[t]);
const mapMinis = id => [MAPS[id].rare, MAPS[id].fieldBoss].filter(t => t && MON[t]);
const mapBoss = id => MAPS[id].boss && MON[MAPS[id].boss] ? MAPS[id].boss : null;
const mapSeen = id => !!(S.visited && S.visited[id]) || id === S.map;
function mapLevels(id) { const l = mapMonsters(id).map(t => MON[t].lvl); return l.length ? [Math.min(...l), Math.max(...l)] : null; }
const shortName = n => n.replace(/^The /, '').length > 13 ? n.replace(/^The /, '').slice(0, 12) + '.' : n.replace(/^The /, '');
PANELS.worldmap = o => {
  o = o || {}; S.visited = S.visited || {};
  const floors = [...new Set(Object.keys(MAPS).map(mapFloor))].sort().filter(f => f === mapFloor(S.map) || Object.keys(S.visited).some(id => MAPS[id] && mapFloor(id) === f));
  const fl = +(o.floor || mapFloor(S.map)), lay = wmLayout(fl), sel = o.mon, pick = o.map;
  const shown = lay.ids.filter(id => !MAPS[id].secret || mapSeen(id));
  const CW = 62, CH = 26, NW = 56, NH = 18, pad = 8;
  const X = id => pad + (lay.pos[id][0] - lay.minX) * CW, Y = id => pad + (lay.pos[id][1] - lay.minY) * CH;
  const W = pad * 2 + (lay.maxX - lay.minX) * CW + NW, Ht = pad * 2 + (lay.maxY - lay.minY) * CH + NH;
  let svg = '';
  for (const [a, , b] of lay.edges) if (shown.includes(a) && shown.includes(b)) svg += `<line x1="${X(a) + NW / 2}" y1="${Y(a) + NH / 2}" x2="${X(b) + NW / 2}" y2="${Y(b) + NH / 2}" stroke="#566c86" stroke-width="1.5"/>`;
  for (const id of shown) {
    const m = MAPS[id], seen = mapSeen(id), here = id === S.map, hit = sel && (mapMonsters(id).includes(sel) || mapMinis(id).includes(sel) || mapBoss(id) === sel);
    const fill = hit ? '#5d275d' : m.kind === 'town' ? '#5a4524' : m.kind === 'boss' ? '#4a1a2a' : '#1d2b45';
    const stroke = here ? '#fff6c9' : hit ? '#ff77a8' : id === pick ? '#73eff7' : m.kind === 'town' ? '#ffcd75' : m.kind === 'boss' ? '#e43b44' : '#41a6f6';
    svg += `<g data-act="wmmap|${id}" style="cursor:pointer" opacity="${seen ? 1 : 0.45}"><rect x="${X(id)}" y="${Y(id)}" width="${NW}" height="${NH}" rx="3" fill="${fill}" stroke="${stroke}" stroke-width="${here || hit ? 2 : 1}"/>`;
    svg += `<text x="${X(id) + NW / 2}" y="${Y(id) + 12}" text-anchor="middle" font-size="7.5" font-family="ui-monospace,monospace" fill="${seen ? '#f4f4f4' : '#94b0c2'}">${esc(seen ? shortName(m.name) : '???')}</text>`;
    if (mapMinis(id).length) svg += `<text x="${X(id) + NW - 2}" y="${Y(id) + 6}" text-anchor="end" font-size="8" fill="#ff77a8">★</text>`;
    const tp = mapTemplate(id); if (tp && seen) svg += `<text x="${X(id) + 2}" y="${Y(id) + NH - 2}" font-size="6" font-weight="bold" font-family="ui-monospace,monospace" fill="${tp.col}">${tp.letter}</text>`;
    if (here) svg += `<circle cx="${X(id) + 4}" cy="${Y(id) + 4}" r="2.5" fill="#fff6c9"/>`;
    svg += '</g>';
  }
  let body = floors.length > 1 ? tabs(floors.map(f => [String(f), 'Floor ' + f]), String(fl), 'wmfloor') : '';
  const zm = 1.15, focus = pick && lay.pos[pick] ? pick : lay.pos[S.map] ? S.map : null;
  body += h('div', 'id="wmbox" style="overflow:auto;max-height:52vh;border:1px solid #333c57;border-radius:6px;background:#12101e"', `<svg width="${W * zm}" height="${Ht * zm}" viewBox="0 0 ${W} ${Ht}" style="display:block">${svg}</svg>`);
  // open centred on where you are (or the map you tapped)
  if (focus) setTimeout(() => { const el = document.getElementById('wmbox'); if (el) { el.scrollLeft = (X(focus) + NW / 2) * zm - el.clientWidth / 2; el.scrollTop = (Y(focus) + NH / 2) * zm - el.clientHeight / 2; } }, 0);
  body += h('p', 'class="note"', esc('You are at the bright square. ★ = mini-boss. T = training ground (dense, for area skills), H = hunting ground (tough, for single-target skills), P = path, C = climb, D = den. Faded maps are ones you haven\'t visited. Tap a map for details, or a monster below to find it.'));
  if (pick && MAPS[pick]) {
    const m = MAPS[pick], lv = mapLevels(pick), seen = mapSeen(pick);
    let info = h('b', '', esc(seen ? m.name : 'Unexplored')) + (m.area ? ' <small>' + esc(m.area) + '</small>' : '');
    if (mapTemplate(pick)) info += '<br>' + esc(mapTemplate(pick).name + ': ' + mapTemplate(pick).blurb);
    if (lv) info += '<br>' + esc('Monsters level ' + (lv[0] === lv[1] ? lv[0] : lv[0] + '-' + lv[1]) + ': ' + mapMonsters(pick).map(t => MON[t].name).join(', '));
    if (mapMinis(pick).length) info += '<br>' + esc('Mini-boss: ' + mapMinis(pick).map(t => MON[t].name + ' (level ' + MON[t].lvl + ')').join(', '));
    if (mapBoss(pick)) info += '<br>' + esc('Boss: ' + MON[mapBoss(pick)].name);
    if (m.kind === 'town') info += '<br>' + esc('Town' + (m.npcs ? ': ' + m.npcs.map(([n]) => NPCS[n] && NPCS[n].name).filter(Boolean).join(', ') : ''));
    body += h('div', 'class="say"', info);
  }
  // the finder: every monster on this floor, mini-bosses first
  const mons = new Set(), minis = new Set();
  for (const id of shown) { mapMonsters(id).forEach(t => mons.add(t)); mapMinis(id).forEach(t => minis.add(t)); if (mapBoss(id)) minis.add(mapBoss(id)); }
  const mbtn = t => btn((MON[t].boss ? '♛ ' : minis.has(t) ? '★ ' : '') + MON[t].name + ' ' + MON[t].lvl, 'wmmon|' + t, t === sel ? 'go' : '');
  body += h('p', 'class="note"', esc('Mini-bosses and bosses:')) + h('div', 'class="row" style="flex-wrap:wrap"', [...minis].sort((a, b) => MON[a].lvl - MON[b].lvl).map(mbtn).join(''));
  body += h('p', 'class="note"', esc('Monsters:')) + h('div', 'class="row" style="flex-wrap:wrap"', [...mons].sort((a, b) => MON[a].lvl - MON[b].lvl).map(mbtn).join(''));
  if (sel) { const where = shown.filter(id => mapMonsters(id).includes(sel) || mapMinis(id).includes(sel) || mapBoss(id) === sel); body += h('div', 'class="say"', esc(MON[sel].name + ' lives in: ' + where.map(id => mapSeen(id) ? MAPS[id].name : 'an unexplored map').join(', ') + '.')); }
  return { title: 'World map', body };
};
ACTIONS.wmfloor = f => { panelOpts = { floor: f }; rerender(); };
ACTIONS.wmmap = id => { panelOpts = Object.assign({}, panelOpts, { map: id }); rerender(); };
ACTIONS.wmmon = t => { panelOpts = Object.assign({}, panelOpts, { mon: panelOpts && panelOpts.mon === t ? null : t }); rerender(); };

// saves from before the world map: count earlier floors as visited, and any map here whose monsters you've fought
function migrateVisited() {
  if (S.visited) return;
  S.visited = {}; const here = mapFloor(S.map), k = S.kills || {};
  for (const id in MAPS) { if (MAPS[id].secret) continue; const f = mapFloor(id);
    if (f < here || (f === here && (mapMonsters(id).some(t => k[t]) || MAPS[id].kind === 'town'))) S.visited[id] = 1; }
  S.visited[S.map] = 1;
}
