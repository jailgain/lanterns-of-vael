// =====================================================================
//  how your character looks: skin, hair, eyes, plus whatever you wear.
//  Tops, trousers, boots, gloves and hats each tint their part of the
//  sprite in the item's colour; hats swap the hair for your class's headgear.
// =====================================================================
const LOOK_OPTS = {
  skin: [['Fair', '#f2c39b', '#d08f6b'], ['Warm', '#e0a878', '#b87850'], ['Tan', '#b0784a', '#8a5530'], ['Deep', '#7a4a2a', '#5a321c'], ['Pale', '#ffe0c8', '#e0b090']],
  hair: ['Tousled', 'Long', 'Spiky', 'Shaved'],
  hairCol: [['Chestnut', '#8a4b2a'], ['Black', '#1a1c2c'], ['Gold', '#ffcd75'], ['Red', '#e43b44'], ['Ash', '#94b0c2'], ['White', '#f4f4f4'], ['Violet', '#5f3c8a'], ['Moss', '#38b764']],
  eyes: [['Dark', '#1a1c2c'], ['Blue', '#41a6f6'], ['Green', '#38b764'], ['Amber', '#ef7d57'], ['Grey', '#94b0c2']]
};
function shade(hex, f) { const n = parseInt(hex.slice(1), 16); const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * f)))); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); }
const setCh = (r, i, ch) => r.slice(0, i) + ch + r.slice(i + 1);
function lookSpec(s) {
  s = s || S;
  const L = s.look || {}, base = LOOKS[s.cls] || LOOKS.castaway, worn = s.worn || {};
  const col = sl => worn[sl] && !(sl === 'hat' && L.hideHat) ? (EQUIP[worn[sl].id].col || null) : null;
  const sk = LOOK_OPTS.skin[L.skin || 0], hc = LOOK_OPTS.hairCol[L.hairCol || 0][1], ey = LOOK_OPTS.eyes[L.eyes || 0][1];
  const p = Object.assign({}, base.pal, { s: sk[1], S: sk[2], h: hc, q: ey });
  const top = col('top'), bot = col('bottom'), shoe = col('shoes'), glove = col('gloves'), hat = col('hat');
  if (top) { p.b = top; p.B = shade(top, 0.6); }
  if (bot) p.p = shade(bot, 0.75);
  if (shoe) { p.n = shade(shoe, 0.7); }
  p.x = glove || sk[1];
  let gear = null;
  if (hat) {
    gear = base.helmet ? 'helmet' : base.hat ? 'hat' : base.hood ? 'hood' : base.mask ? 'mask' : 'cap';
    if (gear === 'helmet') { p.a = hat; p.h = shade(hat, 0.8); }
    else if (gear === 'hat') { p.m = hat; p.M = shade(hat, 0.6); }
    else if (gear === 'hood' || gear === 'mask') p.h = hat;
    else { p.m = hat; }
  }
  return { pal: p, robe: base.robe, gear, hair: L.hair || 0, key: [s.cls, L.skin, L.hair, L.hairCol, L.eyes, top, bot, shoe, glove, hat, gear].join('|') };
}
function lookRows(spec, legKey) {
  let head = HEAD.slice();
  head[5] = setCh(head[5], 8, 'q');
  if (!spec.gear) {
    if (spec.hair === 1) for (let i = 6; i <= 12; i++) { head[i] = setCh(setCh(head[i], 3, 'h'), 2, 'k'); }
    if (spec.hair === 2) { head[0] = '...k.kk.kk......'; head[1] = '..khkhhkhhkk....'; }
    if (spec.hair === 3) for (let i = 1; i <= 4; i++) head[i] = head[i].replace(/h/g, 'S');
  } else if (spec.gear === 'helmet') head = head.map((r, i) => i === 5 ? setCh('..khsssskssk....'.replace(/h/g, 'a'), 8, 'q') : r);
  else if (spec.gear === 'hat') head = ['......kk........', '.....kmmk.......', '....kmmmmk......', '..kkmmmmmmkk....'].concat(head.slice(3));
  else if (spec.gear === 'mask') head = head.map((r, i) => (i === 7 || i === 8) ? r.replace(/[sS]/g, 'h') : r);
  else if (spec.gear === 'cap') { head[0] = '....kkkkkk......'; head[1] = '...kmmmmmmkk....'; head[2] = '..kmmmmmmmmmkk..'; }
  // gloves: the hand pixels
  head[12] = head[12].replace(/s(?=k)/, 'x'); head[13] = head[13].replace(/s(?=k)/, 'x');
  return head.concat((spec.robe ? ROBE : LEGS)[legKey]);
}
const LOOK_TX = {};
function playerTex(s) {
  const spec = lookSpec(s);
  if (!LOOK_TX[spec.key]) {
    const p = pal(spec.pal), out = {};
    for (const k of ['idle', 'walk', 'jump']) { const c = sprite(lookRows(spec, k), p); out[k] = [TEX(c), TEX(flip(c))]; }
    LOOK_TX[spec.key] = out;
  }
  return LOOK_TX[spec.key];
}
function lookPreviewURL(s) {
  const spec = lookSpec(s), c = sprite(lookRows(spec, 'idle'), pal(spec.pal));
  const b = mkCanvas(c.width * 5, c.height * 5), x = b.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(c, 0, 0, b.width, b.height);
  return b.toDataURL();
}
