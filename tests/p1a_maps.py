import asyncio, json, sys
from playwright.async_api import async_playwright
ARGS=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
URL='file:///home/claude/vael-app/www/index.html'
fails = []
def check(name, ok, info=''):
    print(('PASS ' if ok else 'FAIL ') + name + (('  ' + json.dumps(info)[:900]) if info != '' else ''))
    if not ok: fails.append(name)

# a bot that runs each map the way a player would, with monsters cleared so nothing knocks it about
ROPES = r"""(id) => {
  // every rope can be climbed from its foot to the platform at its top
  S.lvl = 30; recalc(); loadMap(id, { side: 'l' }); P.invuln = 1e9;
  const out = { n: M.ropes.length, bad: [] };
  for (const r of M.ropes) {
    mobs = []; spawners = []; rareT = 1e9;
    const foot = segAt(r.x, r.foot) || M.segs[0]; P.x = r.x; P.y = r.foot; P.vx = P.vy = 0; P.state = 'normal'; land(foot);
    kHeld.up = true; press.jump = true;
    for (let i = 0; i < 120 * 6; i++) { if (i === 10) press.jump = false; update(STEP); mobs = []; if (P.onGround && Math.abs(P.y - r.top) < 2) break; }
    kHeld.up = false;
    if (!(P.onGround && Math.abs(P.y - r.top) < 2)) out.bad.push([r.x, r.top, Math.round(P.x), Math.round(P.y), P.state]);
  }
  // every raised platform has a rope up to it, or is a step you can jump onto
  const raised = M.segs.filter(s => !s.floor && !s.slope && !s.hill);
  out.noWay = raised.filter(s => !M.ropes.some(r => r.top === s.y && r.x >= s.x1 && r.x <= s.x2) && !(M.segs.some(o => o !== s && o.y > s.y && o.y - s.y <= 36 && o.x1 < s.x2 && o.x2 > s.x1))).map(s => s.x1 + '-' + s.x2 + '@' + s.y);
  out.short = raised.filter(s => s.x2 - s.x1 < 100 && !s.step).map(s => s.x1 + '-' + s.x2);
  out.inHill = (M.spawnPlan || []).filter(p => p.seg && p.seg.floor && (M.hills || []).some(([a, b]) => p.x > a - 4 && p.x < b + 4)).length;
  out.style = M.mstyle; out.mobs = (M.spawnPlan || []).length;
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
        check('every floor 1 field and road has a template', len(ids) >= 34, {'n': len(ids)})
        bad = {}
        for id in ids:
            r = await R(ROPES, id)
            ok = not r['bad'] and not r['noWay'] and not r['short'] and r['inHill'] == 0
            if not ok: bad[id] = r
            print('  ', id, json.dumps(r)[:160])
        check('every rope climbs to its platform, every platform has a way up, no monster inside a hill', not bad, bad)
        # spawns: on flat ground, away from portals, density by template
        r = await R("""() => { const out = {}; for (const id in MAP_TEMPLATES) { const M = layoutMap(id); const P0 = portalsOf(id).filter(p => Math.abs(p.y - M.segs[0].y) < 2);
            const near = M.spawnPlan.filter(s => s.seg && s.seg.floor && P0.some(p => Math.abs(p.x - s.x) < 70)).length;
            const onSlope = M.spawnPlan.filter(s => s.seg && s.seg.slope).length;
            out[id] = { tpl: M.tpl, n: M.spawnPlan.length, near, onSlope }; } return out; }""")
        check('no monster spawns on a ramp or beside a portal', all(v['near'] == 0 and v['onSlope'] == 0 for v in r.values()), {k: v for k, v in r.items() if v['near'] or v['onSlope']})
        tr = [v['n'] for v in r.values() if v['tpl'] == 'train']; hu = [v['n'] for v in r.values() if v['tpl'] == 'hunt']
        check('training grounds are dense, hunting grounds sparse', min(tr) >= 25 and max(hu) <= 14 and min(tr) >= 2 * max(hu), {'train': tr, 'hunt': hu})

        # hunting grounds: triple HP; mini-bosses on open maps on a timer
        r = await R("""() => { loadMap('c4', {side:'l'}); const m = mobs.find(m => !m.d.rare); const base = Math.round(mobHP(m.d.lvl) * m.d.hpMult);
            const first = rareT; P.invuln = 1e9; for (let i = 0; i < 120 * 125 && !rareMob; i++) update(STEP);
            const spawned = !!rareMob, onFlat = rareMob && !rareMob.seg.slope; rareMob.hp = 1; hitMob(rareMob, 5); for (let i = 0; i < 120; i++) update(STEP);
            return { hunt: m.hp / base, huntFlag: !!m.hunt, first: Math.round(first), spawned, onFlat, again: Math.round(rareT), rares: Object.keys(RARE_ON).length }; }""")
        check('hunting-ground monsters have triple HP', abs(r['hunt'] - 3) < 0.01 and r['huntFlag'], r)
        check('mini-bosses roam an open map: first in 1-2 min, back 5 min after a kill', 60 <= r['first'] <= 120 and r['spawned'] and r['onFlat'] and 295 <= r['again'] <= 300 and r['rares'] == 6, r)
        # quest set pieces still sit on reachable flat ground
        r = await R("""() => { const out = {}; S.quests.m9 = { state: 'active', prog: [] };
            for (const id of ['h4','c4','l4','s4']) { loadMap(id, {side:'l'}); const s = M.dyn.snuff; out[id] = !!s && !!segAt(s.x, s.y) && !segAt(s.x, s.y).slope; }
            loadMap('r3', {side:'l'}); out.puzzle = M.dyn.puzzle.length === 3 && M.dyn.puzzle.every(l => segAt(l.x, l.y) && !segAt(l.x, l.y).slope);
            delete S.quests.m9; return out; }""")
        check('snuffed lanterns and the lamp-heart puzzle sit on platforms', all(r.values()), r)
        bad = [e for e in errs if 'favicon' not in e]
        check('no console errors', not bad, bad[:10])
        await b.close()
    print('\n%d failed' % len(fails) if fails else '\nALL PASS')
    sys.exit(1 if fails else 0)
asyncio.run(main())
