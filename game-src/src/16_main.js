// =====================================================================
//  start-up and main loop
// =====================================================================
function startGame() {
  if (screen !== 'start') return;
  screen = 'play'; audioInit();
  for (const k in press) press[k] = false;
  if (OLD_SAVE_CLEARED) { OLD_SAVE_CLEARED = false; openPanel('fresh'); }
  else if (!S.look.chosen) { S.look.chosen = true; openPanel('look'); }
}
async function boot() {
  if (!window.PIXI) throw new Error('The graphics library did not load. Check your connection and reload.');
  if (!load()) newGame();
  // older saves may lack newer fields
  S.flags = S.flags || {}; S.kills = S.kills || {}; S.travel = S.travel || {}; migrateBinds(); migrateSkills(); migrateVisited(); if (S.flags.gatewarden && !S.flags.crown1) grantCrown(1); S.look = S.look || { skin: 0, hair: 0, hairCol: 0, eyes: 0 };
  recalc();
  app = new PIXI.Application();
  await app.init({ width: 320, height: 180, background: '#120e1f', antialias: false, resolution: 1, autoDensity: false, preference: 'webgl', powerPreference: 'high-performance' });
  app.ticker.stop();
  document.getElementById('wrap').insertBefore(app.canvas, cv);
  texturesInit();
  M = layoutMap(S.map); prepRopes(M);
  buildScene();
  loadMap(S.map, S.map === 'd1' && S.lvl === 1 && !S.quests.m1 ? { x: 80, y: 0 } : 'town');
  refreshTouchSkills();
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { buildScene(); miniFor = null; }, 150); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  let last = performance.now(), acc = 0, touchSync = 0;
  const frame = now => {
    let d = (now - last) / 1000; last = now; if (d > 0.1) d = 0.1;
    pollPad(d);
    if (screen === 'play' && !panelOpen()) { acc += d; while (acc >= STEP) { update(STEP); acc -= STEP; } }
    else { acc = 0; T += d * 0.5; for (const k in press) press[k] = false; }
    renderScene();
    ctx.clearRect(0, 0, HW, HH);
    if (screen === 'play') { drawWorldText(); drawHUD(); } else drawStart();
    if ((touchSync += d) > 0.5) { touchSync = 0; refreshTouchSkills(); }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
boot().catch(e => { const d = document.getElementById('err'); d.style.display = 'block'; d.textContent = 'Could not start: ' + (e && e.message || e); console.error(e); });
