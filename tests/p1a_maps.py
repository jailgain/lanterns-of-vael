import asyncio, json, sys
from playwright.async_api import async_playwright
ARGS=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
URL='file:///home/claude/vael-app/www/index.html'
fails = []
def check(name, ok, info=''):
    print(('PASS ' if ok else 'FAIL ') + name + (('  ' + json.dumps(info)[:900]) if info != '' else ''))
    if not ok: fails.append(name)

# a bot that runs each map the way a player would, with monsters cleared so nothing knocks it about
BOT = r"""(id) => {
  S.lvl = 30; recalc(); loadMap(id, { side: 'l' }); mobs = []; spawners = []; rareMob = null; rareT = 1e9; P.invuln = 1e9;
  const step = () => { update(STEP); mobs = []; rareT = 1e9; };
  const T = MAPS[id].tpl, segs = M.segs, out = { tpl: T };
  const tierOf = () => P.onGround && P.ground ? (P.ground.floor ? 0 : P.ground.tier || (P.ground.slope ? 'ramp' : P.ground.top ? 'top' : P.ground.step ? 's' + P.ground.step : '?')) : 'air';
  if (T === 'train' || T === 'hunt') {
    // the loop: floor -> hop up at the left -> tier 1 right -> ramp -> tier 2 left -> ramp -> tier 3 right -> fall to the floor
    const seen = []; let dir = 1, t = 0, loops = 0, tStart = null;
    P.x = 200; P.y = segs[0].y; land(segs[0]);
    for (let i = 0; i < 120 * 400 && loops < 2; i++) {
      const g = tierOf(); if (seen[seen.length - 1] !== g && g !== 'air' && g !== 'ramp') seen.push(g);
      const hr = segs.find(s => s.slope && s.wood && Math.abs(s.y1 - (segs[0].y - 8)) < 1);
      if (g === 1) dir = 1; else if (g === 2) dir = -1; else if (g === 3) dir = 1;
      else if (g === 0) { if (P.x > hr.x1 + 10 && dir !== 1.5) dir = -1; if (P.x < hr.x1 - 16) dir = 1.5; if (dir === 1.5 && P.x >= hr.x1 - 8) press.jump = true; }
      kHeld.right = dir > 0; kHeld.left = dir < 0;
      step(); t += STEP;
      if (g === 3 && tStart === null) tStart = t;
      if (seen.length > 4 && seen.slice(-4).join() === '1,2,3,0' && g === 0) { loops++; if (loops === 1) out.loopTime = +(t).toFixed(1); seen.length = 0; seen.push(0); }
    }
    kHeld.right = kHeld.left = false;
    out.loops = loops;
    const tiers = segs.filter(s => s.tier).map(s => ({ t: s.tier, pct: Math.round((s.x2 - s.x1) / M.w * 100), y: segs[0].y - s.y }));
    out.tiers = tiers;
  } else if (T === 'path') {
    P.x = 90; P.y = segs[0].y; land(segs[0]); let t = 0;
    kHeld.right = true; while (P.x < M.w - 70 && t < 60) { step(); t += STEP; } kHeld.right = false;
    out.crossed = P.x >= M.w - 70; out.time = +t.toFixed(1); out.onTier = false;
    // and the tier is reachable from the floor ramp
    const r = segs.find(s => s.slope && s.x1 < M.w / 2); P.x = r.x1 - 20; P.y = segs[0].y; land(segs[0]); kHeld.right = true; for (let i = 0; i < 240; i++) { if (Math.abs(P.x - r.x1) < 4) press.jump = true; step(); if (tierOf() === 1) { out.onTier = true; break; } } kHeld.right = false;
  } else if (T === 'climb') {
    // stand under the overlap and jump up, step by step, to the top
    P.x = M.w / 2; P.y = segs[0].y; land(segs[0]); let t = 0, best = 0;
    const steps = segs.filter(s => s.step).length;
    for (let i = 0; i < 120 * 120; i++) {
      const g = tierOf(), mid = M.w / 2;
      kHeld.right = P.x < mid - 6; kHeld.left = P.x > mid + 6;
      if (P.onGround && Math.abs(P.x - mid) < 8) press.jump = true;
      step(); t += STEP;
      if (typeof g === 'string' && g[0] === 's') best = Math.max(best, +g.slice(1));
      if (g === 'top') { out.top = true; break; }
    }
    kHeld.right = kHeld.left = false;
    out.steps = steps; out.reached = best; out.time = +t.toFixed(1);
    const exit = portals.find(p => p.side === 'tr'); out.exit = exit ? exit.to : null;
  } else if (T === 'den') {
    loadMap(id, { side: 'l' }); for (let i = 0; i < 240; i++) update(STEP);
    out.boss = mobs.some(m => m.d.rare && !m.dead); out.adds = mobs.filter(m => !m.d.rare).length;
  }
  return out;
}"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]
        pg.on('console', lambda m: errs.append(m.type+': '+m.text[:300]) if m.type in ('error','warning') and 'GL Driver' not in m.text else None)
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)[:500]))
        R = lambda js, *a: pg.evaluate(js, *a)
        await pg.goto(URL); await pg.wait_for_timeout(1500)
        await R("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(2500)
        await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300); await R("closePanel()")

        ids = await R("Object.keys(MAP_TEMPLATES)")
        check('every floor 1 field and road has a template', len(ids) >= 40, {'n': len(ids)})
        bad = {}
        for id in ids:
            r = await R(BOT, id)
            t = r['tpl']
            if t in ('train', 'hunt'):
                ok = r['loops'] >= 2 and all(x['pct'] >= 75 for x in r['tiers']) and sorted(x['y'] for x in r['tiers']) == [34, 68, 102]
            elif t == 'path': ok = r['crossed'] and r['onTier']
            elif t == 'climb': ok = r.get('top') and r['exit']
            else: ok = r['boss'] and r['adds'] >= 3
            if not ok: bad[id] = r
            print('  ', id, json.dumps(r)[:200])
        check('every map passes its template check (loops run, paths cross, climbs reach the top, dens hold their mini-boss)', not bad, bad)

        # spawns: on flat ground, away from portals, density by template
        r = await R("""() => { const out = {}; for (const id in MAP_TEMPLATES) { const M = layoutMap(id); const P0 = portalsOf(id).filter(p => Math.abs(p.y - M.segs[0].y) < 2);
            const near = M.spawnPlan.filter(s => s.seg && s.seg.floor && P0.some(p => Math.abs(p.x - s.x) < 70)).length;
            const onSlope = M.spawnPlan.filter(s => s.seg && s.seg.slope).length;
            out[id] = { tpl: M.tpl, n: M.spawnPlan.length, near, onSlope }; } return out; }""")
        check('no monster spawns on a ramp or beside a portal', all(v['near'] == 0 and v['onSlope'] == 0 for v in r.values()), {k: v for k, v in r.items() if v['near'] or v['onSlope']})
        tr = [v['n'] for v in r.values() if v['tpl'] == 'train']; hu = [v['n'] for v in r.values() if v['tpl'] == 'hunt']
        check('training grounds are dense, hunting grounds sparse', min(tr) >= 25 and max(hu) <= 14 and min(tr) > 2 * max(hu), {'train': tr, 'hunt': hu})

        # hunting grounds: triple HP; the den mini-boss comes back
        r = await R("""() => { loadMap('c4', {side:'l'}); const m = mobs.find(m => !m.d.rare); const base = Math.round(mobHP(m.d.lvl) * m.d.hpMult);
            loadMap('den_c', {side:'l'}); for (let i = 0; i < 240; i++) update(STEP); const boss = mobs.find(m => m.d.rare); boss.hp = 1; P.invuln = 1e9; hitMob(boss, 5); for (let i = 0; i < 120 * 92; i++) update(STEP);
            return { hunt: m.hp / base, huntFlag: !!m.hunt, back: mobs.some(m => m.d.rare && !m.dead) }; }""")
        check('hunting-ground monsters have triple HP', abs(r['hunt'] - 3) < 0.01 and r['huntFlag'], r)
        check("a den's mini-boss returns after about 90 s", r['back'], r)

        # quest set pieces still sit on reachable flat ground
        r = await R("""() => { const out = {}; S.quests.m9 = { state: 'active', prog: [] };
            for (const id of ['h4','c4','l4','s4']) { loadMap(id, {side:'l'}); const s = M.dyn.snuff; out[id] = !!s && !!segAt(s.x, s.y) && !segAt(s.x, s.y).slope; }
            loadMap('r3', {side:'l'}); out.puzzle = M.dyn.puzzle.length === 3 && M.dyn.puzzle.every(l => segAt(l.x, l.y) && !segAt(l.x, l.y).slope);
            delete S.quests.m9; return out; }""")
        check('snuffed lanterns and the lamp-heart puzzle sit on platforms', all(r.values()), r)
        r = await R("""() => { const w = PANELS.worldmap({}); return { letters: (w.body.match(/>[THPCD]<\\/text>/g) || []).length, dens: ['den_d','den_o','den_h','den_c','den_l','den_s'].every(id => LINKS.some(l => l[2] === id)) }; }""")
        check('dens are linked in every region', r['dens'], r)

        bad = [e for e in errs if 'favicon' not in e]
        check('no console errors', not bad, bad[:10])
        await b.close()
    print('\n%d failed' % len(fails) if fails else '\nALL PASS')
    sys.exit(1 if fails else 0)
asyncio.run(main())
