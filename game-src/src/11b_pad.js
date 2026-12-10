// =====================================================================
//  game controller
//  Buttons are named by position, so the defaults suit any pad that the browser reads as a standard layout:
//  bottom face jumps, right face attacks, top face talks to people, left face is a shortcut,
//  L1 / L2 are the left shortcuts, R1 / R2 the right ones, L3 (click the left stick) swaps weapons,
//  R3 and Select are the first two hotbar slots, Start the menu (the bag is in the menu). Stick or D-pad moves (up climbs, down + jump drops through).
//  Every action can be moved to another button in Menu, Controller. The setup is kept on this device.
//  Menus: stick or D-pad moves between buttons; the attack button presses, the jump button goes back.
// =====================================================================
const gHeld = {};
const PAD_ACTIONS = [
  ['jump', 'Jump'], ['atk', 'Attack button'], ['interact', 'Talk, doors, posts'],
  ['sk4', 'Left shortcut 1'], ['sk5', 'Left shortcut 2'], ['sk1', 'Right shortcut 1'], ['sk2', 'Right shortcut 2'], ['sk3', 'Right shortcut 3'],
  ['swap', 'Swap weapon'], ['it1', 'Hotbar 1'], ['it2', 'Hotbar 2'], ['it3', 'Hotbar 3'], ['menu', 'Menu'], ['bag', 'Bag']
];
// standard layout: 0 bottom, 1 right, 2 left, 3 top, 4 L1, 5 R1, 6 L2, 7 R2, 8 select, 9 start, 10 L3, 11 R3, 12-15 D-pad, 16 home
const PAD_DEFAULT = { jump: 0, atk: 1, interact: 3, sk3: 2, sk4: 4, sk5: 6, sk1: 5, sk2: 7, swap: 10, it1: 11, it2: 8, it3: -1, menu: 9, bag: -1 };
const PAD_NAMES = {
  nintendo: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+', 'L-stick', 'R-stick', 'Up', 'Down', 'Left', 'Right', 'Home', 'Capture'],
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'L-stick', 'R-stick', 'Up', 'Down', 'Left', 'Right', 'Guide', 'Share'],
  ps: ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Share', 'Options', 'L3', 'R3', 'Up', 'Down', 'Left', 'Right', 'PS', 'Pad']
};
const PAD_STYLE_NAME = { auto: 'Match my controller', nintendo: 'Nintendo (B A Y X, L ZL)', xbox: 'Xbox (A B X Y, LB LT)', ps: 'PlayStation (✕ ○ □ △, L1 L2)' };
let padCfg = (() => { try { const c = JSON.parse(localStorage.getItem('vael_pad') || 'null'); if (c && c.map) return { style: c.style || 'auto', map: 'swap' in c.map ? Object.assign({}, PAD_DEFAULT, c.map) : Object.assign({}, PAD_DEFAULT) }; } catch (e) {} return { style: 'auto', map: Object.assign({}, PAD_DEFAULT) }; })();
function padSave() { try { localStorage.setItem('vael_pad', JSON.stringify(padCfg)); } catch (e) {} }
let gpadName = '';
function padStyle() {
  if (padCfg.style !== 'auto') return padCfg.style;
  const id = gpadName.toLowerCase();
  if (/nintendo|pro controller|joy-con|057e/.test(id)) return 'nintendo';
  if (/playstation|dualsense|dualshock|054c|wireless controller/.test(id)) return 'ps';
  if (/xbox|xinput|045e/.test(id)) return 'xbox';
  return 'nintendo';
}
const padName = i => i < 0 ? '(none)' : (PAD_NAMES[padStyle()][i] || ('Button ' + i));
const padKeyOf = act => padCfg.map[act] >= 0 ? padName(padCfg.map[act]) : '';
let padOn = false, padPrev = [], padDirPrev = {}, padFocus = 0, padRepeat = 0, padPanel = null, padListen = null;
function padButtons() { return [...UIROOT.querySelectorAll('button')].filter(b => b.getClientRects().length > 0); }
function padShowFocus(list) {
  list.forEach((b, i) => b.classList.toggle('padfocus', i === padFocus));
  if (list[padFocus]) list[padFocus].scrollIntoView({ block: 'nearest' });
}
// move an action to a button; whatever was on that button swaps over to the action's old button
function padAssign(act, btnIdx) {
  const old = padCfg.map[act];
  for (const k in padCfg.map) if (k !== act && padCfg.map[k] === btnIdx) padCfg.map[k] = old;
  padCfg.map[act] = btnIdx; padSave();
}
function pollPad(dt) {
  const pads = navigator.getGamepads ? [...navigator.getGamepads()] : [];
  const g = pads.find(p => p && p.connected && p.buttons.length >= 12);
  if (!g) {
    if (padOn) { padOn = false; document.body.classList.remove('pad'); for (const k in gHeld) gHeld[k] = false; }
    return;
  }
  gpadName = g.id || '';
  if (!padOn) { padOn = true; document.body.classList.add('pad'); if (screen === 'play') toast('CONTROLLER CONNECTED', '#73eff7', 'CHANGE BUTTONS IN MENU, CONTROLLER'); }
  const now = g.buttons.map(b => b.pressed || b.value > 0.5);
  const down = i => i >= 0 && now[i] && !padPrev[i];
  const B = act => padCfg.map[act];
  const ax = g.axes[0] || 0, ay = g.axes[1] || 0;
  const dir = { left: ax < -0.4 || now[14], right: ax > 0.4 || now[15], up: ay < -0.55 || now[12], down: ay > 0.55 || now[13] };
  if (now.some(Boolean)) audioInit();

  if (screen === 'start') { if (now.some((v, i) => v && !padPrev[i])) startGame(); padPrev = now; return; }

  // waiting for a button to give to an action
  if (padListen && !(panelOpen() && currentPanel === 'pad')) padListen = null;
  if (padListen) {
    const i = now.findIndex((v, k) => v && !padPrev[k] && (k < 12 || k > 15));
    if (i >= 0) { padAssign(padListen, i); padListen = null; sfx.buff(); rerender(); }
    padPrev = now; padDirPrev = dir; return;
  }

  if (panelOpen()) {
    for (const k in gHeld) gHeld[k] = false;
    const list = padButtons();
    if (padPanel !== currentPanel) { padPanel = currentPanel; padFocus = list.findIndex(b => b.id !== 'ui-x'); if (padFocus < 0) padFocus = 0; }
    padFocus = clamp(padFocus, 0, Math.max(0, list.length - 1));
    const step = (dir.up || dir.left) ? -1 : (dir.down || dir.right) ? 1 : 0;
    const fresh = step && !(padDirPrev.up || padDirPrev.left || padDirPrev.down || padDirPrev.right);
    padRepeat -= dt;
    if (step && (fresh || padRepeat <= 0)) { padFocus = (padFocus + step + list.length) % Math.max(1, list.length); padRepeat = fresh ? 0.35 : 0.12; }
    padShowFocus(list);
    if ((down(B('atk')) || down(B('interact'))) && list[padFocus]) { list[padFocus].click(); setTimeout(() => padShowFocus(padButtons()), 0); }
    else if (down(B('jump')) || down(B('menu')) || down(B('bag'))) closePanel();
    padPrev = now; padDirPrev = dir; return;
  }
  padPanel = null;

  for (const d of ['left', 'right', 'up', 'down']) {
    gHeld[d] = dir[d];
    if (dir[d] && !padDirPrev[d]) press[d] = true;
  }
  for (const [act] of PAD_ACTIONS) {
    const i = B(act); if (i < 0 || act === 'menu' || act === 'bag') continue;
    gHeld[act] = !!now[i];
    if (down(i)) press[act] = true;
  }
  if (down(B('menu'))) openPanel('menu');
  if (down(B('bag'))) openPanel('inventory');
  padPrev = now; padDirPrev = dir;
}
addEventListener('gamepadconnected', () => audioInit());

