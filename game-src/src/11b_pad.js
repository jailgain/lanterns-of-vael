// =====================================================================
//  game controller (standard layout: Xbox, PlayStation, most Bluetooth pads)
//  Play: stick or D-pad moves (up climbs or talks, down drops), A jumps, X attacks,
//        Y / B / LB / RB / LT are the five skill shortcuts, RT / L3 / R3 the hotbar,
//        Start opens the menu, Select the bag.
//  Menus: stick or D-pad moves between buttons, A presses, B or Start closes.
// =====================================================================
const gHeld = {};
const PAD_PLAY = { 0: 'jump', 2: 'atk', 3: 'sk1', 1: 'sk2', 4: 'sk3', 5: 'sk4', 6: 'sk5', 7: 'it1', 10: 'it2', 11: 'it3' };
let padOn = false, padPrev = [], padDirPrev = {}, padFocus = 0, padRepeat = 0, padPanel = null;
function padButtons() { return [...UIROOT.querySelectorAll('button')].filter(b => b.getClientRects().length > 0); }
function padShowFocus(list) {
  list.forEach((b, i) => b.classList.toggle('padfocus', i === padFocus));
  if (list[padFocus]) list[padFocus].scrollIntoView({ block: 'nearest' });
}
function pollPad(dt) {
  const pads = navigator.getGamepads ? [...navigator.getGamepads()] : [];
  const g = pads.find(p => p && p.connected && p.buttons.length >= 12);
  if (!g) {
    if (padOn) { padOn = false; document.body.classList.remove('pad'); for (const k in gHeld) gHeld[k] = false; }
    return;
  }
  if (!padOn) { padOn = true; document.body.classList.add('pad'); if (screen === 'play') toast('CONTROLLER CONNECTED', '#73eff7'); }
  const now = g.buttons.map(b => b.pressed || b.value > 0.5);
  const down = i => now[i] && !padPrev[i];
  const ax = g.axes[0] || 0, ay = g.axes[1] || 0;
  const dir = { left: ax < -0.4 || now[14], right: ax > 0.4 || now[15], up: ay < -0.55 || now[12], down: ay > 0.55 || now[13] };
  if (now.some(Boolean)) audioInit();

  if (screen === 'start') { if (now.some((v, i) => v && !padPrev[i])) startGame(); padPrev = now; return; }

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
    if (down(0) && list[padFocus]) { list[padFocus].click(); setTimeout(() => padShowFocus(padButtons()), 0); }
    if (down(1) || down(9)) closePanel();
    padPrev = now; padDirPrev = dir; return;
  }
  padPanel = null;

  for (const d of ['left', 'right', 'up', 'down']) {
    gHeld[d] = dir[d];
    if (dir[d] && !padDirPrev[d]) press[d] = true;
  }
  for (const i in PAD_PLAY) {
    const k = PAD_PLAY[i]; gHeld[k] = !!now[i];
    if (down(+i)) press[k] = true;
  }
  if (down(9)) openPanel('menu');
  if (down(8)) openPanel('inventory');
  padPrev = now; padDirPrev = dir;
}
addEventListener('gamepadconnected', () => audioInit());
