// =====================================================================
//  rendering: 2D-HD scene with PixiJS (layers, light map, glow, fog)
// =====================================================================
// ---------------------------------------------------------------- painted layers
function blurred(src, px, edge) {
  const c = mkCanvas(src.width, src.height), x = c.getContext('2d');
  x.imageSmoothingEnabled = true;
  x.filter = 'blur(' + px + 'px)'; x.drawImage(src, 0, 0); x.filter = 'none';
  if (edge) { x.clearRect(0, 0, c.width, 3); x.clearRect(0, c.height - 3, c.width, 3); }
  return c;
}
function radialCanvas(size, stops) {
  const c = mkCanvas(size, size), x = c.getContext('2d');
  const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, a] of stops) g.addColorStop(o, 'rgba(255,255,255,' + a + ')');
  x.fillStyle = g; x.fillRect(0, 0, size, size); return c;
}
function paintSky(th) {
  const c = mkCanvas(256, 256), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 256);
  th.sky.forEach(([o, col]) => g.addColorStop(o, col));
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  if (th.stars) for (let i = 0; i < 70; i++) { x.fillStyle = 'rgba(255,240,230,' + rnd(0.2, 0.8) * (1 - i / 90) + ')'; x.fillRect(Math.floor(rnd(0, 256)), Math.floor(rnd(0, 90) * (0.4 + i / 120)), 1, 1); }
  return c;
}
function paintIslands(w, h, opt, list) {
  const c = mkCanvas(w, h), x = c.getContext('2d');
  const isl = (cx, cy, iw) => {
    for (const ox of [0, -w, w]) {
      const X = cx + ox, depth = iw * 0.55;
      x.fillStyle = opt.body;
      x.beginPath(); x.moveTo(X - iw / 2, cy);
      for (let i = 1; i <= 9; i++) { const t = i / 9; x.lineTo(X - iw / 2 + iw * t, cy + Math.sin(t * Math.PI) * depth * (0.75 + Math.random() * 0.4) + (i === 5 ? depth * 0.25 : 0)); }
      x.lineTo(X + iw / 2, cy); x.closePath(); x.fill();
      x.fillStyle = opt.cap;
      for (let t = 0; t <= iw; t += iw / 9) { x.beginPath(); x.ellipse(X - iw / 2 + t, cy, iw * 0.07, iw * 0.04, 0, 0, Math.PI * 2); x.fill(); }
      x.fillRect(X - iw / 2, cy - 1, iw, iw * 0.04);
      x.strokeStyle = opt.rim; x.lineWidth = Math.max(1, iw * 0.012);
      x.beginPath(); x.moveTo(X + iw * 0.05, cy - iw * 0.035); x.lineTo(X + iw / 2, cy - iw * 0.02); x.stroke();
      const nt = opt.trees ? iw / 18 : iw / 40;
      for (let t = 0; t < nt; t++) {
        const tx = X - iw / 2 + iw * (0.1 + 0.8 * Math.random()), th = iw * rnd(0.08, opt.trees ? 0.26 : 0.16);
        x.fillStyle = opt.cap; x.fillRect(tx - 1, cy - th, Math.max(2, iw * 0.012), th);
        x.beginPath(); x.ellipse(tx, cy - th, th * 0.45, th * 0.35, 0, 0, Math.PI * 2); x.fill();
      }
    }
  };
  for (const [fx, fy, fw] of list) isl(fx * w, fy * h, fw * h);
  if (opt.haze) { const g = x.createLinearGradient(0, h * 0.4, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, opt.haze); x.globalCompositeOperation = 'source-atop'; x.fillStyle = g; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over'; }
  return c;
}
function paintCave(w, h, opt, dense) {
  const c = mkCanvas(w, h), x = c.getContext('2d');
  for (const ox of [0, -w, w]) {
    x.fillStyle = opt.body;
    for (let i = 0; i < 14 * dense; i++) {   // stalactites and columns
      const cx = Math.random() * w + ox, cw = h * rnd(0.04, 0.12), ch = h * rnd(0.15, 0.5);
      x.beginPath(); x.moveTo(cx - cw, 0); x.lineTo(cx + cw, 0); x.lineTo(cx + rnd(-cw * 0.3, cw * 0.3), ch); x.closePath(); x.fill();
      if (Math.random() < 0.5) { const bh = h * rnd(0.15, 0.45); x.beginPath(); x.moveTo(cx - cw * 1.4, h); x.lineTo(cx + cw * 1.4, h); x.lineTo(cx + rnd(-cw * 0.3, cw * 0.3), h - bh); x.closePath(); x.fill(); }
    }
    x.strokeStyle = opt.rim; x.lineWidth = Math.max(1, h * 0.004);
    for (let i = 0; i < 20 * dense; i++) { const vx = Math.random() * w + ox; x.beginPath(); x.moveTo(vx, 0); x.quadraticCurveTo(vx + rnd(-20, 20), h * 0.2, vx + rnd(-10, 10), h * rnd(0.2, 0.45)); x.stroke(); }
  }
  return c;
}
function paintClouds(w, h, th) {
  const c = mkCanvas(w, h), x = c.getContext('2d');
  for (let i = 0; i < 16; i++) {
    const cy = h * rnd(0.12, 0.56), cw = w * rnd(0.12, 0.3), ch = cw * rnd(0.06, 0.12), cx = rnd(0, w), warm = cy / h;
    for (const ox of [0, -w, w]) {
      const g = x.createLinearGradient(0, cy - ch, 0, cy + ch);
      g.addColorStop(0, 'rgba(' + th.cloud[0] + ',' + (0.55 - warm * 0.3) + ')');
      g.addColorStop(1, 'rgba(' + th.cloud[1] + ',' + (0.25 + warm * 0.6) + ')');
      x.fillStyle = g; x.beginPath(); x.ellipse(cx + ox, cy, cw / 2, ch, 0, 0, Math.PI * 2); x.fill();
    }
  }
  return c;
}
function paintTower(h) {
  const w = Math.round(h * 0.5), c = mkCanvas(w, h), x = c.getContext('2d'), cx = w / 2;
  const half = y => w * (0.1 + 0.2 * (y / h));
  const g = x.createLinearGradient(cx - w * 0.3, 0, cx + w * 0.3, 0);
  g.addColorStop(0, '#231a3f'); g.addColorStop(0.7, '#3a2b5e'); g.addColorStop(0.97, '#a7607e'); g.addColorStop(1, '#f0a07a');
  x.fillStyle = g;
  x.beginPath(); x.moveTo(cx - half(0), 0); x.lineTo(cx + half(0), 0); x.lineTo(cx + half(h), h); x.lineTo(cx - half(h), h); x.closePath(); x.fill();
  for (let y = h * 0.06; y < h; y += h * 0.085) {
    const hw = half(y) * 1.18;
    x.fillStyle = '#2b2149'; x.fillRect(cx - hw, y, hw * 2, h * 0.012);
    x.fillStyle = 'rgba(240,160,122,0.7)'; x.fillRect(cx + hw * 0.7, y, hw * 0.3, Math.max(1, h * 0.004));
    for (let k = 0; k < 6; k++) if (Math.random() < 0.55) { x.fillStyle = Math.random() < 0.7 ? '#ffcf8a' : '#ffe9b8'; x.fillRect(cx - half(y) * 0.8 + Math.random() * half(y) * 1.6, y + h * 0.03, Math.max(1, h * 0.006), Math.max(2, h * 0.012)); }
  }
  const hz = x.createLinearGradient(0, 0, 0, h);
  hz.addColorStop(0, 'rgba(70,50,110,0.85)'); hz.addColorStop(0.25, 'rgba(70,50,110,0)'); hz.addColorStop(0.6, 'rgba(200,110,130,0)'); hz.addColorStop(1, 'rgba(240,150,120,0.8)');
  x.globalCompositeOperation = 'source-atop'; x.fillStyle = hz; x.fillRect(0, 0, w, h);
  return c;
}
function paintForeground(w, h, col) {
  const c = mkCanvas(w, h), x = c.getContext('2d'), base = h * 0.97;
  for (const ox of [0, -w, w]) {
    for (let i = 0; i < 9; i++) { const bx = (i / 9) * w + rnd(-20, 20) + ox, br = h * rnd(0.05, 0.1); x.fillStyle = col; x.beginPath(); x.ellipse(bx, base, br * 1.6, br, 0, 0, Math.PI * 2); x.fill(); }
    x.strokeStyle = col;
    for (let i = 0; i < w / 5; i++) {
      const gx = Math.random() * w + ox, gh = h * (Math.random() < 0.08 ? rnd(0.18, 0.32) : rnd(0.05, 0.12)), lean = rnd(-0.3, 0.3) * gh;
      x.lineWidth = Math.max(1.5, h * 0.006); x.beginPath(); x.moveTo(gx, h); x.quadraticCurveTo(gx + lean * 0.3, h - gh * 0.6, gx + lean, h - gh); x.stroke();
    }
    for (let i = 0; i < 3; i++) { const lx = (i / 3 + 0.12) * w + ox, ly = h * rnd(0.72, 0.85), lw = h * rnd(0.12, 0.2); x.fillStyle = col; x.save(); x.translate(lx, ly); x.rotate(rnd(-0.9, -0.3)); x.beginPath(); x.ellipse(0, 0, lw, lw * 0.32, 0, 0, Math.PI * 2); x.fill(); x.restore(); }
  }
  x.fillStyle = col; x.fillRect(0, base, w, h - base);
  return c;
}

// the ground, platforms, ropes and decoration of one map, at pixel scale
function paintLevel(M) {
  const th = THEMES[M.theme], so = th.soil;
  const c = mkCanvas(M.w, M.h), lx = c.getContext('2d');
  const id = lx.createImageData(M.w, M.h), D = id.data;
  seed = seedFrom(M.id + 'paint');
  const px = (x, y, h) => { if (x < 0 || y < 0 || x >= M.w || y >= M.h) return; const cc = hex(h), o = (y * M.w + x) * 4; D[o] = cc[0]; D[o + 1] = cc[1]; D[o + 2] = cc[2]; D[o + 3] = 255; };
  const soil = rel => {
    if (rel === 0) return srand() < 0.7 ? so.top : so.grass;
    if (rel < 3) return so.grass;
    if (rel === 3) return srand() < 0.55 ? so.grass : so.edge;
    if (rel === 4 && srand() < 0.35) return so.edge;
    const r = srand();
    if (r < 0.08) return so.speck; if (r < 0.095) return so.stone;
    return rel > 30 ? so.deep : so.dirt;
  };
  const plank = (s, rows) => { for (let x = s.x1; x <= s.x2; x++) for (let r = 0; r < rows; r++) { let cc = r === 0 ? '#c28569' : r === rows - 1 ? '#5d3a26' : ((x - s.x1) % 10 === 0 ? '#5d3a26' : '#8f563b'); if (x === s.x1 || x === s.x2) cc = '#5d3a26'; px(x, s.y + r, cc); } };
  for (const s of M.segs) {
    if (s.temp) continue;
    if (s.bridge) {
      plank(s, 4);
      for (let x = 0; x < M.w; x += 3) { const sag = Math.sin(x / M.w * Math.PI) * 3; px(x, Math.round(s.y - 16 + sag), '#c28569'); }
      for (let x = 0; x < M.w; x += 40) for (let y = s.y - 16; y < s.y; y++) px(x, y, '#8f563b');
      continue;
    }
    if (s.slope) {
      for (let x = s.x1; x <= s.x2; x++) {
        const y0 = Math.round(sy(s, x)), rows = s.wood ? 5 : 10;
        for (let r = 0; r < rows; r++) {
          let cc = s.wood ? (r === 0 ? '#c28569' : r === rows - 1 ? '#5d3a26' : ((x - s.x1) % 10 === 0 ? '#5d3a26' : '#8f563b')) : soil(r);
          if (!s.wood && r === rows - 1) cc = so.speck;
          px(x, y0 + r, cc);
        }
      }
      continue;
    }
    if (s.floor) {
      if (th.wood) { for (let x = 0; x < M.w; x++) for (let y = s.y; y < M.h; y++) { const rel = y - s.y; px(x, y, rel === 0 ? '#a0a7b8' : rel < 3 ? '#6b7182' : ((x + (Math.floor(rel / 8) % 2) * 8) % 16 === 0 || rel % 8 === 0) ? '#2a2f42' : srand() < 0.05 ? '#566c86' : '#4a4f5e'); } for (let x = 30; x < M.w; x += 120) for (let y = s.y + 6; y < M.h; y++) px(x, y, '#3a2a20'); }
      else for (let x = 0; x < M.w; x++) for (let y = s.y; y < M.h; y++) px(x, y, soil(y - s.y));
    } else if (s.wood) plank(s, 5);
    else {
      for (let x = s.x1; x <= s.x2; x++) {
        for (let r = 0; r < 14; r++) {
          const inset = r > 8 ? (r - 8) * 2 : 0;
          if (x < s.x1 + inset || x > s.x2 - inset) continue;
          let cc = soil(r);
          if (r >= 4 && (r === 13 || x <= s.x1 + inset || x >= s.x2 - inset)) cc = so.speck;
          px(x, s.y + r, cc);
        }
        if (x > s.x1 + 12 && x < s.x2 - 12 && srand() < 0.06) { const len = 2 + Math.floor(srand() * 5), vine = srand() < 0.3; for (let k = 0; k < len; k++) px(x, s.y + 14 + k, vine ? so.edge : so.speck); }
      }
    }
  }
  lx.putImageData(id, 0, 0);
  const F = M.segs[0];
  const r = (a, b, w, h, col) => { lx.fillStyle = col; lx.fillRect(Math.round(a), Math.round(b), w, h); };
  // decoration behind the action
  const deco = th.decor;
  if (!M.bridge) {
    if (deco === 'palm') for (let x = 150 + srand() * 200; x < M.w - 60; x += 300 + srand() * 300) palmTree(lx, x, F.y, 50 + srand() * 14);
    if (deco === 'trees' || deco === 'meadow') for (let x = 100 + srand() * 200; x < M.w - 60; x += (deco === 'trees' ? 180 : 380) + srand() * 200) roundTree(lx, x, F.y, deco === 'trees' ? 60 + srand() * 40 : 44 + srand() * 20, deco === 'trees' ? ['#257179', '#38b764', '#1d4f4a'] : ['#38b764', '#a7f070', '#257179']);
    if (deco === 'rocks') for (let x = 80 + srand() * 100; x < M.w - 40; x += 160 + srand() * 200) lx.drawImage(SPR.rock, Math.round(x), F.y - 5);
    if (deco === 'crystals') for (let x = 80 + srand() * 100; x < M.w - 40; x += 120 + srand() * 160) { lx.drawImage(SPR.crystal, Math.round(x), F.y - 6); }
    if (deco === 'docks') for (let x = 80 + srand() * 100; x < M.w - 40; x += 140 + srand() * 180) lx.drawImage(srand() < 0.5 ? SPR.crate : SPR.barrel, Math.round(x), F.y - (srand() < 0.5 ? 9 : 8));
    if (deco === 'thorns') for (let x = 60 + srand() * 80; x < M.w - 40; x += 70 + srand() * 90) { const h = 6 + srand() * 10; for (let k = 0; k < h; k++) r(x + Math.sin(k) * 2, F.y - k, 1, 1, '#3a2a1e'); r(x - 2, F.y - h, 1, 1, '#b13e53'); }
    if (deco === 'roots') for (let x = 40 + srand() * 60; x < M.w - 20; x += 50 + srand() * 70) { let yy = 0, xx = x; for (let k = 0; k < 40 + srand() * 60; k++) { xx += Math.sin(k * 0.3 + x) * 0.8; r(xx, yy, 3, 1, k % 9 === 0 ? '#3b2a20' : '#5d3a26'); yy++; } }
    if (deco === 'glowshrooms') for (let x = 40 + srand() * 60; x < M.w - 20; x += 60 + srand() * 80) { const h = 18 + srand() * 40; r(x, F.y - h, 2, h, '#1d4f4a'); r(x - 5, F.y - h - 3, 12, 4, '#257179'); }
  }
  // grass tufts and flowers
  for (const s of M.segs) {
    if (s.wood || s.bridge || s.slope || th.wood && s.floor) continue;
    for (let x = s.x1 + 3; x < s.x2 - 3; x++) {
      const q = srand();
      if (q < 0.12) { const h = 1 + Math.floor(srand() * 3); lx.fillStyle = srand() < 0.5 ? so.grass : so.top; lx.fillRect(x, s.y - h, 1, h); }
      else if (q < 0.135 && !th.cave) { lx.fillStyle = so.edge; lx.fillRect(x, s.y - 2, 1, 2); lx.fillStyle = ['#ffcd75', '#f4f4f4', '#ef7d57', '#ff77a8'][Math.floor(srand() * 4)]; lx.fillRect(x - 1, s.y - 3, 1, 1); lx.fillRect(x + 1, s.y - 3, 1, 1); lx.fillRect(x, s.y - 4, 1, 1); }
    }
  }
  // ropes
  for (const rp of M.ropes) {
    r(rp.x - 2, rp.top - 5, 4, 2, '#5d3a26');
    for (let y = rp.top - 3; y < rp.bottom - 2; y++) { lx.fillStyle = (y % 6 === 0) ? '#8f563b' : '#c28569'; lx.fillRect(rp.x - 1, y, 2, 1); }
  }
  // signposts at doors
  for (const p of portalsOf(M.id)) if (p.door) { r(p.x - 1, F.y - 16, 2, 16, '#5d3a26'); }
  return c;
}
function palmTree(lx, bx, fy, h) {
  for (let i = 0; i < h; i++) { const ox = Math.round(Math.sin(i / h * 1.6) * 7); lx.fillStyle = i % 5 === 0 ? '#5d3a26' : '#8f563b'; lx.fillRect(bx + ox - 1, fy - i, 3, 1); }
  const tx = bx + Math.round(Math.sin(1.6) * 7), ty = fy - h;
  for (const [dx, dy] of [[1, 0.1], [-1, 0.1], [0.75, -0.35], [-0.75, -0.35], [0.4, 0.5], [-0.4, 0.5]])
    for (let t = 0; t < 18; t++) { lx.fillStyle = t % 3 === 0 ? '#257179' : '#38b764'; lx.fillRect(Math.round(tx + dx * t), Math.round(ty + dy * t + t * t * 0.03), 2, 2); }
}
function roundTree(lx, bx, fy, h, cols) {
  bx = Math.round(bx); const top = Math.round(fy - h * 0.62), r0 = Math.round(h * 0.2);
  // trunk with a dark edge
  lx.fillStyle = '#3b2a20'; lx.fillRect(bx - 3, top, 7, fy - top);
  lx.fillStyle = '#6b4a32'; lx.fillRect(bx - 2, top, 5, fy - top);
  lx.fillStyle = '#8f563b'; lx.fillRect(bx - 1, top, 1, fy - top);
  const clumps = [[0, -r0 * 0.9, r0 + 2], [-r0 * 0.9, 0, r0], [r0 * 0.9, 0, r0], [-r0 * 0.4, -r0 * 1.6, r0 - 1], [r0 * 0.5, -r0 * 1.5, r0 - 2]];
  for (const [dx, dy, r] of clumps) blob(lx, bx + dx, top + dy, r + 1, '#1a1c2c');
  for (const [dx, dy, r] of clumps) blob(lx, bx + dx, top + dy, r, cols[2]);
  for (const [dx, dy, r] of clumps) blob(lx, bx + dx - 1, top + dy - 1, Math.max(1, r - 2), cols[0]);
  for (const [dx, dy, r] of clumps) blob(lx, bx + dx - Math.round(r * 0.35), top + dy - Math.round(r * 0.35), Math.max(1, Math.round(r * 0.35)), cols[1]);
}

// ---------------------------------------------------------------- Pixi set-up
let app = null, PS = 3, W = 0, H = 0;
const TX = {}, L = {}, BG_CACHE = {};
let owned = [];
const pools = { light: [], glow: [], mob: [], item: [], fog: [], npc: [], prop: [] };
const TEX = (c, smooth) => { const t = PIXI.Texture.from(c); t.source.scaleMode = smooth ? 'linear' : 'nearest'; return t; };
const LIGHT_FRAG = `in vec2 vTextureCoord;
out vec4 finalColor;
uniform sampler2D uTexture;
uniform sampler2D uLight;
uniform highp vec4 uInputSize;
uniform highp vec4 uOutputFrame;
uniform highp vec2 uScreen;
uniform float uGain;
void main() {
  vec4 c = texture(uTexture, vTextureCoord);
  highp vec2 sp = vTextureCoord * uInputSize.xy + uOutputFrame.xy;
  vec3 l = texture(uLight, sp / uScreen).rgb * uGain;
  finalColor = vec4(min(c.rgb * l, vec3(c.a)), c.a);
}`;
function texturesInit() {
  for (const c in LOOKS) { const s = SPR['pc_' + c]; TX['pc_' + c] = { idle: s.idle.map(x => TEX(x)), walk: s.walk.map(x => TEX(x)), jump: s.jump.map(x => TEX(x)) }; }
  for (const k in NPC_LOOKS) TX['npc_' + k] = SPR['npc_' + k].map(x => TEX(x));
  for (const k in monTex) TX['m_' + k] = { frames: monTex[k].frames.map(x => TEX(x)), white: TEX(monTex[k].white) };
  for (const k of ['lanternOff', 'lanternOn', 'chest', 'coin', 'lamp', 'shroom', 'shroomPink', 'sign', 'crystal', 'arch']) TX[k] = TEX(SPR[k]);
  TX.moss = TEX(drawMossback(false, false)); TX.mossMouth = TEX(drawMossback(false, true)); TX.mossShell = TEX(drawMossback(true));
  TX.mossW = TEX(silhouette(drawMossback(false, false))); TX.mossShellW = TEX(silhouette(drawMossback(true)));
  TX.warden = [0, 1, 2, 3].map(p => TEX(drawGatewarden(p))); TX.wardenW = TEX(silhouette(drawGatewarden(0)));
  f2bTextures();
  TX.light = TEX(radialCanvas(128, [[0, 1], [0.2, 0.78], [0.5, 0.32], [0.75, 0.09], [1, 0]]), true);
  TX.glow = TEX(radialCanvas(128, [[0, 1], [0.1, 0.75], [0.3, 0.22], [0.6, 0.04], [1, 0]]), true);
  TX.fog = TEX(radialCanvas(128, [[0, 0.9], [0.4, 0.5], [0.75, 0.14], [1, 0]]), true);
  const ray = mkCanvas(64, 512), rx = ray.getContext('2d');
  const gH = rx.createLinearGradient(0, 0, 64, 0); gH.addColorStop(0, 'rgba(255,255,255,0)'); gH.addColorStop(0.5, 'rgba(255,255,255,1)'); gH.addColorStop(1, 'rgba(255,255,255,0)');
  rx.fillStyle = gH; rx.fillRect(0, 0, 64, 512); rx.globalCompositeOperation = 'destination-in';
  const gV = rx.createLinearGradient(0, 0, 0, 512); gV.addColorStop(0, 'rgba(0,0,0,1)'); gV.addColorStop(1, 'rgba(0,0,0,0)'); rx.fillStyle = gV; rx.fillRect(0, 0, 64, 512);
  TX.ray = TEX(ray, true);
  const vig = mkCanvas(256, 256), vx = vig.getContext('2d'), gv = vx.createRadialGradient(128, 128, 60, 128, 128, 182);
  gv.addColorStop(0, 'rgba(12,6,28,0)'); gv.addColorStop(1, 'rgba(12,6,28,0.62)'); vx.fillStyle = gv; vx.fillRect(0, 0, 256, 256);
  TX.vignette = TEX(vig, true);
  const vg = mkCanvas(4, 64), vgx = vg.getContext('2d'), gg = vgx.createLinearGradient(0, 0, 0, 64);
  gg.addColorStop(0, 'rgba(255,255,255,1)'); gg.addColorStop(1, 'rgba(255,255,255,0)'); vgx.fillStyle = gg; vgx.fillRect(0, 0, 4, 64);
  TX.vgrad = TEX(vg, true);
}
function sizeHud() {
  const asp = innerWidth / Math.max(1, innerHeight);
  VH = Math.round(243 / ZOOM); VW = Math.max(250, Math.round(VH * asp));
  HH = 260; HW = Math.max(280, Math.round(HH * asp));
  cv.width = HW; cv.height = HH; ctx.imageSmoothingEnabled = false;
}
const ctx = cv.getContext('2d');
sizeHud();

// background layers depend on the theme and the screen height, so they're cached by both
function bgFor(themeKey) {
  const key = themeKey + '|' + H + '|' + W;
  if (BG_CACHE[key]) return BG_CACHE[key];
  const th = THEMES[themeKey], tw = Math.round(W * 1.6), out = {};
  out.sky = TEX(paintSky(th), true);
  if (th.cave) {
    out.far = TEX(blurred(paintCave(tw, H, th.far, 1), H * 0.008, true), true);
    out.mid = TEX(blurred(paintCave(tw, H, th.mid, 0.6), H * 0.004, true), true);
  } else {
    out.clouds = TEX(blurred(paintClouds(tw, H, th), H * 0.012, true), true);
    out.far = TEX(blurred(paintIslands(tw, H, th.far, [[0.08, 0.55, 0.22], [0.3, 0.42, 0.12], [0.52, 0.6, 0.3], [0.75, 0.47, 0.16], [0.92, 0.62, 0.2]]), H * 0.008, true), true);
    out.mid = TEX(blurred(paintIslands(tw, H, th.mid, [[0.18, 0.66, 0.38], [0.62, 0.74, 0.5], [0.9, 0.56, 0.22]]), H * 0.004, true), true);
    if (th.tower) out.tower = TEX(blurred(paintTower(Math.round(H * 1.25)), H * 0.004), true);
  }
  const fgc = blurred(paintForeground(tw, Math.round(H * 0.45), th.fg), H * 0.01, true);
  out.fg = TEX(fgc, true); out.fgH = fgc.height;
  const keys = Object.keys(BG_CACHE);
  if (keys.length > 4) { const old = BG_CACHE[keys[0]]; for (const k in old) if (old[k] && old[k].destroy) old[k].destroy(true); delete BG_CACHE[keys[0]]; }
  return (BG_CACHE[key] = out);
}
function buildScene() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = Math.max(320, Math.round(innerWidth * dpr)); H = Math.max(180, Math.round(innerHeight * dpr));
  sizeHud();
  PS = H / VH;
  app.renderer.resize(W, H);
  for (const t of owned) t.destroy(true);
  owned = [];
  if (L.worldRT) { L.worldRT.destroy(true); L.lightRT.destroy(true); }
  L.worldRT = PIXI.RenderTexture.create({ width: W, height: H });
  L.lightRT = PIXI.RenderTexture.create({ width: Math.ceil(W / 2), height: Math.ceil(H / 2) });
  if (M) sceneSetMap();
}
function sceneSetMap() {
  const th = THEMES[M.theme], bg = bgFor(M.theme), st = app.stage;
  st.removeChildren();
  for (const k in pools) pools[k] = [];
  if (L.levelTex) L.levelTex.destroy(true);
  L.levelTex = TEX(paintLevel(M));
  L.sky = new PIXI.Sprite(bg.sky); L.sky.width = W; L.sky.height = H; st.addChild(L.sky);
  L.sun = L.sunHalo = L.tower = L.clouds = null;
  if (th.sun) {
    L.sunHalo = new PIXI.Sprite(TX.glow); L.sunHalo.anchor.set(0.5); L.sunHalo.blendMode = 'add'; L.sunHalo.tint = th.sun.halo; L.sunHalo.alpha = th.sun.moon ? 0.4 : 0.75; L.sunHalo.width = L.sunHalo.height = H * (th.sun.moon ? 0.8 : 1.5); st.addChild(L.sunHalo);
    L.sun = new PIXI.Sprite(TX.glow); L.sun.anchor.set(0.5); L.sun.blendMode = 'add'; L.sun.tint = th.sun.core; L.sun.width = L.sun.height = H * (th.sun.moon ? 0.16 : 0.32); st.addChild(L.sun);
  }
  if (bg.tower) { L.tower = new PIXI.Sprite(bg.tower); L.tower.anchor.set(0.5, 1); st.addChild(L.tower); }
  const tile = t => { const s = new PIXI.TilingSprite({ texture: t, width: W, height: H }); st.addChild(s); return s; };
  if (bg.clouds) L.clouds = tile(bg.clouds);
  L.far = tile(bg.far); L.mid = tile(bg.mid);
  // world
  L.world = new PIXI.Container(); L.world.scale.set(PS);
  L.level = new PIXI.Sprite(L.levelTex); L.world.addChild(L.level);
  L.props = new PIXI.Container(); L.world.addChild(L.props);
  for (const lp of M.lamps) { const s = new PIXI.Sprite(TX.lamp); s.anchor.set(0.5, 1); s.position.set(lp.x, lp.y); L.props.addChild(s); lp.spr = s; }
  for (const m of M.shrooms) { const s = new PIXI.Sprite(m.pink ? TX.shroomPink : TX.shroom); s.anchor.set(0.5, 1); s.position.set(m.x, m.y); L.props.addChild(s); }
  L.dynProps = new PIXI.Container(); L.world.addChild(L.dynProps);
  L.npcs = new PIXI.Container(); L.world.addChild(L.npcs);
  L.items = new PIXI.Container(); L.world.addChild(L.items);
  L.mobs = new PIXI.Container(); L.world.addChild(L.mobs);
  L.fxBack = new PIXI.Graphics(); L.world.addChild(L.fxBack);
  L.comps = new PIXI.Container(); L.world.addChild(L.comps); pools.comp = [];
  L.player = new PIXI.Sprite(TX.pc_castaway.idle[0]); L.player.anchor.set(0.5, 1); L.world.addChild(L.player);
  L.relic = new PIXI.Sprite(TX.coin); L.relic.anchor.set(0.5, 1); L.relic.visible = false; L.world.addChild(L.relic);
  L.fx = new PIXI.Graphics(); L.world.addChild(L.fx);
  L.boss = new PIXI.Sprite(TX.moss); L.boss.anchor.set(0.5, 1); L.boss.visible = false; L.mobs.addChild(L.boss);
  L.bossSword = new PIXI.Graphics(); L.mobs.addChild(L.bossSword);
  // lighting
  L.lightRoot = new PIXI.Container();
  L.ambient = new PIXI.Graphics(); L.lightRoot.addChild(L.ambient);
  L.ambGrad = new PIXI.Sprite(TX.vgrad); L.lightRoot.addChild(L.ambGrad);
  L.lightW = new PIXI.Container(); L.lightW.scale.set(PS / 2); L.lightRoot.addChild(L.lightW);
  L.worldSprite = new PIXI.Sprite(L.worldRT); st.addChild(L.worldSprite);
  L.worldSprite.filters = [new PIXI.Filter({
    glProgram: PIXI.GlProgram.from({ vertex: PIXI.defaultFilterVert, fragment: LIGHT_FRAG, name: 'vael-light' }),
    resources: { uLight: L.lightRT.source, lightUniforms: new PIXI.UniformGroup({ uScreen: { value: new Float32Array([W, H]), type: 'vec2<f32>' }, uGain: { value: 1.45, type: 'f32' } }) }
  })];
  L.glowW = new PIXI.Container(); L.glowW.scale.set(PS); L.glowW.blendMode = 'add'; st.addChild(L.glowW);
  L.glowFx = new PIXI.Graphics(); L.glowW.addChild(L.glowFx);
  L.fogW = new PIXI.Container(); L.fogW.scale.set(PS); st.addChild(L.fogW);
  L.hushVeil = new PIXI.Graphics(); st.addChild(L.hushVeil);
  L.hushGrad = new PIXI.Sprite(TX.vgrad); L.hushGrad.tint = 0x9c98b2; st.addChild(L.hushGrad);
  L.fg = new PIXI.TilingSprite({ texture: bg.fg, width: W, height: bg.fgH }); st.addChild(L.fg);
  L.rays = [];
  if (th.rays) for (let i = 0; i < 4; i++) { const r = new PIXI.Sprite(TX.ray); r.anchor.set(0.5, 0); r.blendMode = 'add'; r.tint = th.rays; r.rotation = 0.5; r.width = W * rnd(0.06, 0.14); r.height = H * 1.6; r.ph = rnd(0, 6); r.fx = 0.55 + i * 0.16 + rnd(-0.04, 0.04); st.addChild(r); L.rays.push(r); }
  L.vig = new PIXI.Sprite(TX.vignette); L.vig.width = W; L.vig.height = H; st.addChild(L.vig);
  L.fadeG = new PIXI.Graphics(); st.addChild(L.fadeG);
}
function poolSprite(pool, parent, i, tex) {
  let s = pool[i];
  if (!s) { s = new PIXI.Sprite(tex); parent.addChild(s); pool.push(s); }
  s.visible = true; return s;
}
function hidePool(pool, from) { for (let i = from; i < pool.length; i++) pool[i].visible = false; }
const lights = [], glows = [];
const inView = (x, y, m) => x > cam.x - m && x < cam.x + VW + m && y > cam.y - m && y < cam.y + VH + m;
function light(x, y, r, c, a) { if (inView(x, y, r)) lights.push(x, y, r, c, a); }
function glow(x, y, r, c, a) { if (inView(x, y, r)) glows.push(x, y, r, c, a); }
function flushLights(list, pool, parent, tex, blend) {
  let n = 0;
  for (let i = 0; i < list.length; i += 5) {
    const s = poolSprite(pool, parent, n++, tex);
    s.texture = tex; s.anchor.set(0.5); s.blendMode = blend; s.rotation = 0;
    s.position.set(list[i], list[i + 1]); s.scale.set(list[i + 2] * 2 / 128); s.tint = list[i + 3]; s.alpha = list[i + 4];
  }
  hidePool(pool, n);
}
const colNum = c => typeof c === 'number' ? c : hexNum(c);

function renderScene() {
  if (!L.world) return;
  const th = THEMES[M.theme];
  const sx = shake > 0 ? rnd(-shake, shake) * PS : 0, sy = shake > 0 ? rnd(-shake, shake) * PS : 0;
  const ox = -Math.round(cam.x * PS) + Math.round(sx), oy = -Math.round(cam.y * PS) + Math.round(sy);
  const camLow = Math.max(0, M.h - VH) - cam.y;
  if (L.sun) { L.sun.position.set(W * th.sun.x - cam.x * PS * 0.01, H * th.sun.y + camLow * PS * 0.03); L.sunHalo.position.copyFrom(L.sun.position); }
  if (L.tower) L.tower.position.set(W * 0.3 - cam.x * PS * 0.03, H * 1.08 + camLow * PS * 0.04);
  if (L.clouds) { L.clouds.tilePosition.x = -(cam.x * PS * 0.06 + T * PS * 1.5); L.clouds.y = camLow * PS * 0.05; }
  L.far.tilePosition.x = -cam.x * PS * 0.14; L.far.y = th.cave ? 0 : camLow * PS * 0.09;
  L.mid.tilePosition.x = -cam.x * PS * 0.32; L.mid.y = th.cave ? 0 : camLow * PS * 0.2;
  if (th.cave) { L.far.tilePosition.y = -cam.y * PS * 0.1; L.mid.tilePosition.y = -cam.y * PS * 0.25; }
  L.fg.tilePosition.x = -cam.x * PS * 1.35; L.fg.y = H - L.fg.height * 0.9 + camLow * PS * 0.9;
  for (const r of L.rays) { r.position.set(W * r.fx, -H * 0.1); r.alpha = 0.06 + 0.04 * Math.sin(T * 0.6 + r.ph); }
  for (const c of [L.world, L.glowW, L.fogW]) c.position.set(ox, oy);
  L.lightW.position.set(ox / 2, oy / 2);
  L.fxBack.clear(); L.glowFx.clear(); L.fx.clear(); L.bossSword.clear();

  // set pieces
  let n = 0;
  const prop = (tex, x, y, sc = 1, alpha = 1) => { const s = poolSprite(pools.prop, L.dynProps, n++, tex); s.texture = tex; s.anchor.set(0.5, 1); s.scale.set(sc); s.position.set(Math.round(x), Math.round(y)); s.alpha = alpha; return s; };
  const lantern = (x, y, lit, sc = 2) => { prop(lit ? TX.lanternOn : TX.lanternOff, x, y, sc); if (lit) { light(x, y - 15 * sc, 120 * sc / 2, 0xffc070, 1); glow(x, y - 15 * sc, 22 * sc, 0xffa850, 0.8); glow(x, y - 15 * sc, 7 * sc, 0xfff4d0, 1); } else glow(x, y - 15 * sc, 14, 0x94b0c2, 0.25); };
  if (M.bluffLantern) { lantern(M.bluffLantern.x, M.bluffLantern.y, S.flags.bluffLit); if (S.flags.bluffLit && Math.random() < 0.15) parts.push({ x: M.bluffLantern.x + rnd(-6, 6), y: M.bluffLantern.y - 30, vx: rnd(-6, 6), vy: rnd(-20, -8), t: 0, life: 1.4, col: '#ffcd75', g: 0 }); }
  if (M.chestAt && !S.flags['chest_' + M.id]) prop(TX.chest, M.chestAt.x, M.chestAt.y);
  if (M.chest && !S.flags['chest_' + M.id]) prop(TX.chest, M.chest, M.segs[0].y);
  if (M.travel) lantern(M.travel, M.segs[0].y, true, 1.5);
  if (M.dyn.snuff) lantern(M.dyn.snuff.x, M.dyn.snuff.y, !!S.flags[M.dyn.snuff.flag]);
  if (M.dyn.puzzle) for (const l of M.dyn.puzzle) lantern(l.x, l.y, l.lit || S.flags.lampHeart);
  if (M.dyn.post) lantern(M.dyn.post.x, M.dyn.post.y, !!S.flags[F2_POSTS[M.id]]);
  if (trial) {
    for (const l of trial.lanterns) lantern(l.x, l.y, l.lit || trial.stage > 2, 1.5);
    if (trial.stage <= 3) { lantern(M.w / 2, M.segs[0].y, true, 3); light(M.w / 2, M.segs[0].y - 45, 160 * Math.max(0.3, trial.flameHP / 100), 0xffc070, 1); }
    if (trial.warden && !trial.warden.dead) { const w = trial.warden; glow(w.x, w.y - w.h + 4, trial.headLit ? 18 : 6, trial.headLit ? 0xfff6c9 : 0x566c86, trial.headLit ? 0.9 : 0.4); }
  }
  const boss = mobs.find(m => m.boss && !m.remove);
  if (boss && boss.pillars) for (const p of boss.pillars) lantern(p.x, p.y, p.lit);
  // portals: a column of soft light, or a signposted door
  for (const p of portals) {
    if (portalHidden(p)) continue;
    const gate = GATES[p.key] && GATES[p.key]();
    const col = gate ? 0x94b0c2 : p.door ? 0xffd27a : 0x9fe8ff;
    // a stone arch with a swirl of light inside, a beam above it and a pool of light below
    const pulse = 0.75 + 0.25 * Math.sin(T * 3 + p.x);
    prop(TX.arch, p.x, p.y, 1);
    glow(p.x, p.y - 16, 14, col, 0.7 * pulse); glow(p.x, p.y - 16, 30, col, 0.35 * pulse); light(p.x, p.y - 16, 70, col, 0.9);
    glow(p.x, p.y - 1, 18, col, 0.35);
    for (let k = 0; k < 6; k++) { const a = T * 2.4 + k * 1.05; L.glowFx.rect(Math.round(p.x + Math.cos(a) * 6), Math.round(p.y - 16 + Math.sin(a) * 10), 2, 2).fill({ color: col, alpha: 0.9 }); }
    if (!gate) for (let k = 0; k < 4; k++) { const ph = (T * 0.6 + k / 4) % 1; L.glowFx.rect(Math.round(p.x - 6 + k * 4), Math.round(p.y - 8 - ph * 60), 1, 3).fill({ color: col, alpha: (1 - ph) * 0.7 }); }
  }
  hidePool(pools.prop, n);
  // NPCs
  n = 0;
  for (const nn of npcsHere) {
    const look = NPCS[nn.id].look;
    const s = poolSprite(pools.npc, L.npcs, n++, TX['npc_' + look][0]);
    const face = P.x < nn.x ? 1 : 0;
    s.texture = TX['npc_' + look][face]; s.anchor.set(0.5, 1); s.position.set(nn.x, nn.y + (Math.floor(T * 1.5 + nn.x) % 2 ? 0 : -1));
    light(nn.x, nn.y - 14, 40, 0xffe8c0, 0.35);
  }
  hidePool(pools.npc, n);
  // loot
  n = 0;
  for (const it of items) {
    if (it.t > 80 && Math.floor(it.t * 8) % 2) continue;
    const bobY = it.settled ? Math.round(Math.sin(it.t * 4 + it.x)) : 0;
    const tex = it.id === 'glim' ? TX.coin : iconTex(it.id);
    const s = poolSprite(pools.item, L.items, n++, tex);
    s.texture = tex; s.anchor.set(0.5, 1); s.position.set(Math.round(it.x), Math.round(it.y + bobY - 1));
    if (it.id === 'glim') { s.scale.set(Math.max(0.2, Math.abs(Math.cos(it.t * 6 + it.x))), 1); glow(it.x, it.y - 3, 7, 0xffd27a, 0.55); }
    else { s.scale.set(1); const rare = it.grade === 'rare' || (EQUIP[it.id] && EQUIP[it.id].rare); glow(it.x, it.y - 5, rare ? 14 : 9, rare ? 0xff77a8 : 0xfff2c8, rare ? 0.7 : 0.35); }
  }
  hidePool(pools.item, n);
  // monsters
  n = 0; L.boss.visible = false;
  for (const m of mobs) {
    const d = m.d;
    if (m.boss) { drawBoss(m); continue; }
    if (d.crystal) {
      const s = poolSprite(pools.mob, L.mobs, n++, TX.crystal); s.texture = m.flash > 0 ? TX.crystal : TX.crystal; s.anchor.set(0.5, 1); s.scale.set(2); s.position.set(Math.round(m.x), Math.round(m.y)); s.alpha = m.dead > 0 ? m.dead / 0.5 : 1; s.tint = m.flash > 0 ? 0xffffff : 0xc0c8ff;
      if (!m.dead) { light(m.x, m.y - 8, 40, 0x94b0c2, 0.8); glow(m.x, m.y - 8, 14, 0xb8c0ff, 0.6); }
      continue;
    }
    const tx = TX['m_' + m.type], sc = d.scale || 1;
    const s = poolSprite(pools.mob, L.mobs, n++, tx.frames[0]);
    s.tint = 0xffffff;
    s.texture = m.flash > 0 ? tx.white : tx.frames[(m.moving || m.state === 'charge' || d.ai === 'float' || m.hop > 0) && tx.frames.length > 1 ? Math.floor(m.anim * (m.state === 'charge' ? 14 : 6)) % tx.frames.length : 0];
    let kx = sc, ky = sc;
    if (d.base === 'slime') { const sq = Math.sin(m.anim * (m.moving ? 9 : 4)) * 0.08; ky *= 1 + sq; kx *= 1 - sq; }
    const facing = d.base === 'person' ? (m.dir > 0 ? 1 : -1) : d.base === 'sprout' || d.base === 'boar' || d.base === 'rat' || d.base === 'beetle' ? (m.dir > 0 ? -1 : 1) * (d.base === 'boar' || d.base === 'rat' || d.base === 'beetle' ? -1 : 1) : 1;
    kx *= facing;
    s.scale.set(kx, ky);
    const lift = (m.hop > 0 ? Math.sin((0.5 - m.hop) / 0.5 * Math.PI) * 14 : 0) + airLift(m), sway = m.stagger > 0 ? Math.sin(T * 50) * 2 : 0;
    if (d.ai === 'float') { s.anchor.set(0.5, 0.5); s.position.set(Math.round(m.x + sway), Math.round(m.y - airLift(m) + Math.sin(T * 4 + m.anim) * 2)); }
    else { s.anchor.set(0.5, 1); s.position.set(Math.round(m.x + sway + (m.state === 'tell' ? Math.sin(T * 60) * 1.2 : 0)), Math.round(m.y - lift)); }
    const vis = mobVisibility(m);
    s.alpha = (m.dead > 0 ? m.dead / 0.5 : m.appear > 0 ? 1 - m.appear / 0.4 : 1) * Math.max(0.04, vis);
    s.tint = m.stun > 0 ? 0xb8c0ff : m.burn ? 0xffb08a : 0xffffff;
    if (vis < 0.5 && !m.dead) { const ey = (d.ai === 'float' ? m.y : m.y - m.h * 0.65); glow(m.x - 2, ey, 3, d.ai === 'lurk' ? 0xe43b44 : 0xfff2a0, 0.9); glow(m.x + 2, ey, 3, d.ai === 'lurk' ? 0xe43b44 : 0xfff2a0, 0.9); }
    if (!m.dead && d.glow) { const gy = d.ai === 'float' ? m.y : m.y - m.h / 2; light(m.x, gy, 30 * sc, d.glow, 0.5); glow(m.x, gy, 10 * sc, d.glow, 0.25); }
    if (m.mark && !m.dead) glow(m.x, (d.ai === 'float' ? m.y : m.y - m.h / 2), 16, 0xe43b44, 0.4);
    if (m.burn && !m.dead) { const by = (d.ai === 'float' ? m.y : m.y - m.h / 2); glow(m.x, by, 14, 0xef7d57, 0.35 + 0.1 * Math.sin(T * 12)); light(m.x, by, 28, 0xef7d57, 0.4); }
    if (m.stun > 0 && !m.dead) { const sy0 = (d.ai === 'float' ? m.y - m.h / 2 : m.y - m.h) - 4 - airLift(m); for (let i = 0; i < 3; i++) { const a = T * 5 + i * 2.1; glow(m.x + Math.cos(a) * 7, sy0 + Math.sin(a) * 2, 2.5, 0xffcd75, 0.9); } }
  }
  hidePool(pools.mob, n);
  drawPlayerPixi();
  // projectiles
  for (const b of projs) {
    if (b.owner === 'p') {
      const col = { arrow: 0xc28569, knife: 0xc9ccd6, bolt: 0x73eff7, ember: 0xffa040, chain: 0x9fd8ff, star: 0xe8ecf8 }[b.kind];
      if (b.kind === 'star') { const sp = T * 20; for (let i = 0; i < 4; i++) L.fx.rect(Math.round(b.x + Math.cos(sp + i * 1.57) * 2), Math.round(b.y + Math.sin(sp + i * 1.57) * 2), 1, 1).fill(col); L.fx.rect(Math.round(b.x), Math.round(b.y), 1, 1).fill(0xffffff); if (b.ghost) glow(b.x, b.y, 6, 0x566c86, 0.6); continue; }
      const a = Math.atan2(b.vy, b.vx), len = b.kind === 'arrow' ? 8 : b.kind === 'knife' ? 5 : 3;
      for (let i = 0; i < len; i++) L.fx.rect(Math.round(b.x - Math.cos(a) * i), Math.round(b.y - Math.sin(a) * i), b.kind === 'arrow' || b.kind === 'knife' ? 1 : 2, b.kind === 'arrow' || b.kind === 'knife' ? 1 : 2).fill(col);
      if (b.kind === 'bolt' || b.kind === 'ember' || b.kind === 'chain') { glow(b.x, b.y, 10, col, 0.8); light(b.x, b.y, 30, col, 0.7); }
    } else {
      if (b.ground) { L.fx.rect(Math.round(b.x - 6), Math.round(b.y), 12, 5).fill(0x8a7a55); glow(b.x, b.y + 2, 10, 0xc28569, 0.3); }
      else { L.fx.rect(Math.round(b.x - 2), Math.round(b.y - 2), 4, 4).fill(b.col); glow(b.x, b.y, 8, b.col, 0.6); }
    }
  }
  // particles
  for (const q of parts) { const a = 1 - q.t / q.life; if (q.streak) L.glowFx.rect(Math.round(q.x), Math.round(q.y), 1, 6).fill({ color: colNum(q.col), alpha: a }); else L.glowFx.rect(Math.round(q.x), Math.round(q.y), 2, 2).fill({ color: colNum(q.col), alpha: a * 0.9 }); }
  // fireflies, lamps, mushrooms
  for (const f of M.flies) {
    const fx = f.x + Math.sin(T * f.sp + f.ph) * 30, fy = f.y + Math.sin(T * f.sp * 1.7 + f.ph * 2) * 14, pulse = 0.5 + 0.5 * Math.sin(T * 2.4 + f.ph * 3);
    if (!inView(fx, fy, 20)) continue;
    L.glowFx.rect(Math.round(fx), Math.round(fy), 1, 1).fill({ color: 0xf2ffb0, alpha: 0.5 + pulse * 0.5 });
    glow(fx, fy, 6, 0xd8ff7a, 0.55 * pulse); light(fx, fy, 18, 0xc8ff6a, 0.45 * pulse);
  }
  if (isDark()) { const r = lightRadius(); light(P.x, P.y - 14, r * 1.25, flameTint(0xffd8a0), 1); light(P.x, P.y - 14, r * 0.6, flameTint(0xfff0d0), 0.7); if (S.worn.lantern) { glow(P.x + P.face * 7, P.y - 10, S.oil > 0 ? 10 : 4, flameTint(0xffc060), S.oil > 0 ? 0.9 : 0.4); } }
  else light(P.x, P.y - 12, 75, 0xffe0b0, 0.5);
  // traps and burning ground
  for (const tp of traps) { L.fx.rect(Math.round(tp.x - 5), Math.round(tp.y - 2), 10, 2).fill(tp.kind === 'blast' ? 0xef7d57 : 0xa0a7b8); glow(tp.x, tp.y - 2, 6, tp.kind === 'blast' ? 0xef7d57 : 0xc9ccd6, 0.5); }
  f2bDraw();
  for (const z of zones) { glow((z.x1 + z.x2) / 2, z.y - 6, (z.x2 - z.x1) / 2, 0xef7d57, 0.35 * Math.min(1, z.t)); light((z.x1 + z.x2) / 2, z.y - 10, (z.x2 - z.x1) * 0.7, 0xff9040, 0.8 * Math.min(1, z.t)); }
  // companions
  let cn = 0;
  for (const c of comps) {
    if (M.kind === 'town' || M.kind === 'jobtrial') break;
    const look = TX['pc_' + c.cls], s = poolSprite(pools.comp, L.comps, cn++, look.idle[0]);
    const fr = c.moving ? (Math.floor(c.anim * 9) % 2 ? 'walk' : 'idle') : 'idle';
    s.texture = look[fr][c.face > 0 ? 0 : 1]; s.anchor.set(0.5, 1); s.position.set(Math.round(c.x), Math.round(c.y)); s.alpha = 0.92;
    light(c.x, c.y - 12, isDark() ? 50 : 30, 0xffe0b0, 0.5);
  }
  hidePool(pools.comp, cn);
  for (const lp of M.lamps) { if (lp.spr) lp.spr.tint = lp.out ? 0x404858 : 0xffffff; if (lp.out) continue; const fl = (lp.dim > 0 && lp.dim < 12 ? 0.35 + 0.65 * lp.dim / 12 : 1) * 0.93 + 0.07 * Math.sin(T * 9 + lp.ph) * Math.sin(T * 3.3 + lp.ph); light(lp.x, lp.y - 18, 100, 0xffb35c, 0.95 * fl); glow(lp.x, lp.y - 18, 32, 0xffa040, 0.8 * fl); glow(lp.x, lp.y - 18, 7, 0xfff2c8, 0.9); }
  for (const m of M.shrooms) { const pl = 0.8 + 0.2 * Math.sin(T * 1.5 + m.ph); const c = m.pink ? 0xff77a8 : 0x55e6ff; light(m.x, m.y - 3, 30, c, 0.7 * pl); glow(m.x, m.y - 3, 9, c, 0.5 * pl); }
  if (P.atkT > 0 && SKILLS[P.atkKind] && (P.atkKind === 'power_swing' || P.atkKind === 'chain_spark')) { light(P.x + P.face * 20, P.y - 12, 70, 0x73eff7, 0.8); glow(P.x + P.face * 20, P.y - 12, 26, 0x73eff7, 0.35); }
  if (P.buffs.iron_skin || P.buffs.mana_ward || P.buffs.steady_aim || P.buffs.smoke_step) glow(P.x, P.y - 12, 18, P.buffs.mana_ward ? 0x73eff7 : P.buffs.iron_skin ? 0xc9ccd6 : P.buffs.steady_aim ? 0xa7f070 : 0x94b0c2, 0.25);
  flushLights(lights, pools.light, L.lightW, TX.light, 'add');
  flushLights(glows, pools.glow, L.glowW, TX.glow, 'add');
  lights.length = 0; glows.length = 0;
  // fog and the Hush
  const fogList = [];
  for (const m of M.mists) { const x = ((m.x + T * m.sp) % (M.w + 200)) - 100; fogList.push(x, m.y, m.r, th.mist, 0.12); }
  const hush = hushLevel();
  if (hush.a > 0) for (let i = 0; i < 16; i++) { const x = ((i * 105 + T * (4 + i % 4 * 2)) % (M.w + 200)) - 100, y = hush.top !== null ? hush.top - 20 - (i * 37) % 100 : 40 + (i * 61) % (M.h - 80); fogList.push(x, y, 55 + (i % 4) * 12, 0xb9b4cc, 0.5 * hush.a); }
  flushLights(fogList, pools.fog, L.fogW, TX.fog, 'normal');
  // ambient light
  const lw = Math.ceil(W / 2), lh = Math.ceil(H / 2);
  let amb = th.ambient;
  if (boss && boss.boss === 'gatewarden' && boss.phase === 2) amb = 0x3a3446;
  L.ambient.clear().rect(0, 0, lw, lh).fill(amb); L.ambGrad.visible = false;
  L.hushVeil.clear(); L.hushGrad.visible = false;
  if (hush.a > 0) {
    if (hush.top !== null) {
      const hy = hush.top * PS + oy, band = 70 * PS;
      if (hy > 0) {
        L.ambient.rect(0, 0, lw, Math.max(0, (hy - band) / 2)).fill({ color: 0x5c5a70, alpha: hush.a });
        L.ambGrad.visible = true; L.ambGrad.tint = 0x5c5a70; L.ambGrad.position.set(0, (hy - band) / 2); L.ambGrad.width = lw; L.ambGrad.height = band / 2; L.ambGrad.alpha = hush.a;
        L.hushVeil.rect(0, 0, W, Math.max(0, hy - band)).fill({ color: 0x9c98b2, alpha: 0.42 * hush.a });
        L.hushGrad.visible = true; L.hushGrad.position.set(0, hy - band); L.hushGrad.width = W; L.hushGrad.height = band; L.hushGrad.alpha = 0.42 * hush.a;
      }
    } else L.hushVeil.rect(0, 0, W, H).fill({ color: 0x9c98b2, alpha: 0.18 * hush.a });
  }
  L.fadeG.clear(); if (fade > 0) L.fadeG.rect(0, 0, W, H).fill({ color: 0x08060f, alpha: Math.min(1, fade * 2) });
  const R = app.renderer;
  R.render({ container: L.lightRoot, target: L.lightRT, clear: true });
  R.render({ container: L.world, target: L.worldRT, clear: true, clearColor: [0, 0, 0, 0] });
  R.render({ container: app.stage });
}
let hushFade = {};
function hushLevel() {
  let a = 0, top = null;
  if (M.bluffLantern) { top = M.hushTop; a = S.flags.bluffLit ? 0 : 1; }
  else if (M.puzzle) a = S.flags.lampHeart ? 0.25 : 0.8;
  else if (THEMES[M.theme].hush) a = 0.25;
  const k = M.id; hushFade[k] = hushFade[k] === undefined ? a : hushFade[k] + (a - hushFade[k]) * 0.02;
  return { a: hushFade[k], top };
}
const ICON_TEX = {};
function iconTex(id) { if (!ICON_TEX[id]) ICON_TEX[id] = TEX(itemIcon(idef(id))); return ICON_TEX[id]; }
function drawBoss(m) {
  const s = L.boss; s.visible = true; s.alpha = m.dead > 0 ? m.dead / 1.5 : 1;
  if (BOSS_DRAW[m.boss]) { s.anchor.set(0.5, 1); return BOSS_DRAW[m.boss](m, s); }
  if (m.boss === 'mossback') {
    s.texture = m.flash > 0 ? (m.phase === 2 ? TX.mossShellW : TX.mossW) : m.phase === 2 ? TX.mossShell : (m.atk ? TX.mossMouth : TX.moss);
    s.anchor.set(0.5, 1); s.scale.set(m.dir > 0 ? 1 : -1, 1);
    s.position.set(Math.round(m.x + (m.atk === 'stomp' ? Math.sin(T * 50) * 1.5 : 0)), Math.round(m.y + (m.phase === 2 ? 0 : -1)));
    s.tint = m.phase === 3 ? 0xffc0b0 : 0xffffff;
    if (!m.dead) { light(m.x, m.y - 40, 90, m.phase === 3 ? 0xff8060 : 0x80ffc0, 0.6); }
  } else {
    s.texture = m.flash > 0 ? TX.wardenW : TX.warden[m.phase === 3 ? 3 : (m.pose || 0)];
    s.anchor.set(0.5, 1); s.scale.set(m.dir > 0 ? 1 : -1, 1); s.position.set(Math.round(m.x), Math.round(m.y));
    s.tint = m.immune ? 0x8888aa : 0xffffff;
    if (!m.dead) { light(m.x, m.y - 30, 60, 0xffcd75, m.immune ? 0.3 : 0.8); glow(m.x + 0 * m.dir, m.y - 31, 10, 0xffe0a0, 0.6); glow(m.x + 0, m.y - 50, 8, 0x73eff7, 0.5); }
    // the sword
    const g = L.bossSword, sx = m.x + m.dir * 18, sy = m.y - 34;
    const ang = m.pose === 1 ? -1.3 : m.pose === 2 ? 0.25 : 0.9;
    for (let i = 0; i < 30; i++) g.rect(Math.round(sx + Math.cos(ang) * i * m.dir), Math.round(sy + Math.sin(ang) * i), 3, 3).fill(i < 4 ? 0xc79a4a : 0xc9ccd6);
    if (m.atk === 'sweep' && m.pose === 1) glow(sx, sy - 20, 16, 0xffffff, 0.5);
  }
}
const WEAPON_COL = { castaway: [0x8f563b, 0xc28569], vanguard: [0xa0a7b8, 0xf4f4f4], arcanist: [0x8f563b, 0x73eff7], ranger: [0x8f563b, 0xc28569], shade: [0xa0a7b8, 0xf4f4f4] };
function drawPlayerPixi() {
  const p = P, s = L.player, g = L.fx, look = playerTex();
  if (p.ko > 0) { s.visible = true; s.texture = look.idle[p.face > 0 ? 0 : 1]; s.alpha = Math.min(1, p.ko); s.anchor.set(0.5, 0.5); s.position.set(Math.round(p.x), Math.round(p.y - 8)); s.rotation = -Math.PI / 2 * p.face; return; }
  s.rotation = 0; s.alpha = 1; s.anchor.set(0.5, 1);
  s.visible = !(p.invuln > 0 && Math.floor(p.invuln * 14) % 2 === 0);
  let key = 'idle', bob = 0, f = p.face > 0 ? 0 : 1;
  if (p.state === 'climb') { key = Math.floor(p.climbAnim * 6) % 2 ? 'jump' : 'idle'; f = Math.floor(p.climbAnim * 3) % 2; }
  else if (!p.onGround) key = 'jump';
  else if (Math.abs(p.vx) > 5) { const fr = Math.floor(p.anim * 9) % 4; key = fr % 2 === 0 ? 'walk' : 'idle'; bob = fr % 2 === 0 ? 0 : -1; }
  s.texture = look[key][f];
  s.position.set(Math.round(p.x), Math.round(p.y + bob));
  // a relic rides on the character's head
  const rel = S.worn.relic, rs = L.relic;
  rs.visible = !!rel && s.visible;
  if (rel) {
    const mid = rel.id.slice(6), tx = TX['m_' + mid], f0 = monTex[mid].frames[0];
    const k = Math.min(0.6, 12 / f0.width, 11 / f0.height), hop = Math.abs(Math.sin(T * 3)) * 1.5;
    rs.texture = tx.frames[Math.floor(T * 3) % tx.frames.length];
    rs.scale.set(k * (p.face > 0 ? -1 : 1) * (['boar', 'rat', 'beetle'].includes(MON[mid].base) ? -1 : 1), k);
    rs.position.set(Math.round(p.x - p.face * 1), Math.round(p.y + bob - 23 - hop));
    glow(p.x, p.y - 28, 10, 0xff77a8, 0.25 + 0.1 * Math.sin(T * 4));
  }
  if (!s.visible || p.state === 'climb') return;
  const hx = p.x + 3 * p.face, hy = p.y - 11 + bob, wt = curW(), [cA, cB0] = WTYPES[wt].col.map(c => parseInt(c.slice(1), 16)), wc = S.worn.weapon && EQUIP[S.worn.weapon.id].col, cB = wc ? parseInt(wc.slice(1), 16) : cB0, basic = WTYPES[wt].basic;
  const line = (ang, len, colA, colB, target, w = 2) => { for (let i = 0; i <= len; i++) target.rect(Math.round(hx + Math.cos(ang) * i * p.face), Math.round(hy + Math.sin(ang) * i), w, w).fill(i > len - 3 ? colB : colA); };
  const meleeKind = p.atkKind === 'basic' ? basic === 'melee' : ['power_swing', 'cleave', 'ground_slam'].includes(p.atkKind);
  if (p.atkT > 0 && meleeKind) {
    const q = 1 - p.atkT / p.atkDur, e = q < 0.3 ? q / 0.3 * 0.25 : 0.25 + (q - 0.3) / 0.7 * 0.75;
    const a = -2.2 + 2.8 * Math.min(1, e * 1.3), power = p.atkKind !== 'basic';
    const col = p.atkKind === 'power_swing' ? 0x73eff7 : p.atkKind === 'cleave' ? 0xff8060 : p.atkKind === 'ground_slam' ? 0xffcd75 : 0xfff2dc;
    const wlen = wt === 'greatsword' ? 18 : wt === 'daggers' ? 8 : 13;
    line(a, power ? Math.max(15, wlen) : wlen, cA, power ? col : cB, g, wt === 'greatsword' ? 3 : 2);
    if (wt === 'daggers') line(a + 0.9, 7, cA, cB, g);
    if (q > 0.25 && q < 0.85) { const rad = power ? 24 : 18; for (let t = -1.6; t < a; t += 0.06) L.glowFx.rect(Math.round(hx + Math.cos(t) * rad * p.face), Math.round(hy + Math.sin(t) * rad), 2, 2).fill({ color: col, alpha: (1 - q) * 0.9 }); }
  } else if (basic === 'arrow') {
    // bow held out in front
    const bx = p.x + p.face * 7, draw = p.atkT > 0 ? 3 : 0;
    for (let i = -7; i <= 7; i++) g.rect(Math.round(bx + p.face * (Math.cos(i / 7 * 1.2) * 3 - 3)), Math.round(hy + i - 1), 1, 1).fill(0x8f563b);
    g.rect(Math.round(bx - p.face * (3 + draw)), hy - 8, 1, 15).fill(0xf4f4f4);
  } else if (basic === 'bolt') {
    const a = p.atkT > 0 ? -1.1 : -1.4;
    line(a, 14, 0x8f563b, 0x8f563b, L.fxBack, 1);
    const tx = hx + Math.cos(a) * 14 * p.face, ty = hy + Math.sin(a) * 14;
    L.glowFx.rect(Math.round(tx - 1), Math.round(ty - 1), 3, 3).fill({ color: 0x73eff7, alpha: 1 }); glow(tx, ty, p.atkT > 0 ? 12 : 6, 0x73eff7, 0.8); light(tx, ty, 30, 0x73eff7, 0.5);
  } else if (basic === 'knife' || basic === 'star') {
    if (p.atkT <= 0 && basic === 'knife') for (let i = 0; i < 4; i++) L.fxBack.rect(Math.round(hx + p.face * i), Math.round(hy + 2 + i), 1, 1).fill(0xc9ccd6);
    if (p.atkT <= 0 && basic === 'star') { const sx = Math.round(hx + p.face * 2), sy = Math.round(hy + 2); L.fxBack.rect(sx - 1, sy, 3, 1).fill(cB); L.fxBack.rect(sx, sy - 1, 1, 3).fill(cB); }
  } else if (wt === 'greatsword') {
    // carried over the shoulder
    for (let i = 0; i <= 16; i++) g.rect(Math.round(hx + p.face * (2 + i * 0.3)), Math.round(hy + 2 - i), 2, 1).fill(i > 12 ? cB : cA);
    g.rect(Math.round(hx + p.face * 2 - 2), Math.round(hy), 5, 1).fill(0xc79a4a);
  } else if (wt === 'daggers') {
    for (let i = 0; i <= 6; i++) { g.rect(Math.round(hx + p.face + Math.cos(0.5) * i * p.face), Math.round(hy + 1 + Math.sin(0.5) * i), 1, 1).fill(i > 3 ? cB : cA); L.fxBack.rect(Math.round(hx - p.face * 5 + Math.cos(0.5) * i * p.face), Math.round(hy + 2 + Math.sin(0.5) * i), 1, 1).fill(i > 3 ? cB : cA); }
  } else {
    for (let i = 0; i <= 11; i++) L.fxBack.rect(Math.round(hx - p.face + Math.cos(1.15) * i * p.face), Math.round(hy + Math.sin(1.15) * i), 2, 2).fill(i > 8 ? cB : cA);
  }
  // sword and shield: the shield rides on the front arm
  if (wt === 'sword') { const shx = Math.round(p.x + p.face * 5 - 1), shy = Math.round(hy - 4); g.rect(shx, shy, 3, 7).fill(cA); g.rect(shx + (p.face > 0 ? 1 : 0), shy + 1, 2, 5).fill(cB); }
}
