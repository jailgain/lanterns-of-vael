import asyncio, json, sys, time
from playwright.async_api import async_playwright
ARGS=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
URL='file:///home/claude/vael-app/www/index.html'
fails = []
def check(name, ok, info=''):
    print(('PASS ' if ok else 'FAIL ') + name + (('  ' + json.dumps(info)[:1500]) if info != '' else ''))
    if not ok: fails.append(name)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        errs=[]
        # ---- phone: touch layout, landscape and portrait-ish small screens
        for vw, vh in [(844, 390), (740, 360)]:
            ctx = await b.new_context(viewport={'width': vw, 'height': vh}, has_touch=True, is_mobile=True, device_scale_factor=2)
            pg = await ctx.new_page()
            pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)[:400]))
            await pg.goto(URL); await pg.wait_for_timeout(2000)
            await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(2500)
            await pg.evaluate("document.body.classList.add('touch')")
            await pg.touchscreen.tap(vw // 2, vh // 2); await pg.wait_for_timeout(400)
            await pg.evaluate("closePanel()")
            boxes = await pg.evaluate("""() => [...document.querySelectorAll('#touch .btn')].filter(e => getComputedStyle(e).display !== 'none').map(e => { const r = e.getBoundingClientRect(); return { id: e.id, x: r.x, y: r.y, w: r.width, h: r.height }; })""")
            over = []
            for i, a in enumerate(boxes):
                for c in boxes[i+1:]:
                    if a['x'] < c['x'] + c['w'] - 1 and c['x'] < a['x'] + a['w'] - 1 and a['y'] < c['y'] + c['h'] - 1 and c['y'] < a['y'] + a['h'] - 1: over.append((a['id'], c['id']))
            offscreen = [a['id'] for a in boxes if a['x'] < 0 or a['y'] < 0 or a['x'] + a['w'] > vw or a['y'] + a['h'] > vh]
            small = [a['id'] for a in boxes if min(a['w'], a['h']) < 36]
            ids = [a['id'] for a in boxes]
            check(f'touch buttons at {vw}x{vh}: swap and 5 skills shown, none overlapping, off-screen or under 36px', 'b-swap' in ids and all(f'b-sk{i}' in ids for i in range(1, 6)) and not over and not offscreen and not small, {'over': over, 'off': offscreen, 'small': small, 'n': len(ids)})
            await pg.screenshot(path=f'/home/claude/test/out/phone_{vw}x{vh}.png')
            await ctx.close()

        pg = await b.new_page(viewport={'width': 1280, 'height': 720})
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)[:400]))
        pg.on('console', lambda m: errs.append(m.type+': '+m.text[:300]) if m.type == 'error' else None)
        R = lambda js, *a: pg.evaluate(js, *a)
        await pg.goto(URL); await pg.wait_for_timeout(1500)
        await R("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(2500)
        await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300); await R("closePanel()")

        # ---- every floor 1 map loads, draws and runs for a second; every panel opens on each town
        res = await R("""() => { S.lvl = 20; recalc(); const bad = [], done = [];
          const f1 = Object.keys(MAPS).filter(k => MAPS[k].floor !== 2);
          for (const id of f1) { try { loadMap(id, { side: 'l' }); for (let i = 0; i < 120; i++) update(STEP); renderScene(); drawWorldText(); drawHUD(); done.push(id); } catch (e) { bad.push(id + ': ' + e.message); } }
          return { n: done.length, bad, ids: done.length }; }""")
        check('every map loads and runs a second without errors', not res['bad'] and res['n'] > 20, res)
        pan = await R("""() => { loadMap(Object.keys(MAPS).find(k => MAPS[k].kind === 'town' && MAPS[k].floor !== 2), 'town'); const bad = [];
          for (const name of ['menu', 'inventory', 'skills', 'quests', 'keys', 'worldmap', 'spec', 'travel', 'craft', 'shop', 'look']) {
            try { openPanel(name, name === 'craft' ? { station: Object.keys(STATIONS)[0] } : name === 'shop' ? { npc: Object.keys(NPCS).find(n => NPCS[n].shop) || Object.keys(NPCS)[0], tab: 'buy' } : {}); drawHUD(); for (let i = 0; i < 10; i++) update(STEP); closePanel(); } catch (e) { bad.push(name + ': ' + e.message); closePanel(); } }
          try { const npc = Object.keys(NPCS)[0]; openDialog(npc); closePanel(); } catch (e) { bad.push('dialog: ' + e.message); }
          return bad; }""")
        check('every panel opens and closes without errors', not pan, pan)

        # ---- frame cost on a full training map at level 19 with the overlay drawn
        perf = await R("""() => { closePanel(); S.lvl = 19; recalc(); loadMap('p3', { side: 'l' }); rareT = 1e9;
          for (let i = 0; i < 600; i++) update(STEP);
          const t0 = performance.now(); for (let i = 0; i < 600; i++) update(STEP); const upd = (performance.now() - t0) / 600;
          const t1 = performance.now(); for (let i = 0; i < 60; i++) { renderScene(); ctx.clearRect(0, 0, HW, HH); drawWorldText(); drawHUD(); } const rnd = (performance.now() - t1) / 60;
          return { mobs: mobs.length, updateMs: +upd.toFixed(3), renderMs: +rnd.toFixed(2) }; }""")
        print('  ', perf)
        check('simulation step under 1 ms on a full map (two steps a frame at 60 fps)', perf['updateMs'] < 1, perf)

        # ---- save and reload keeps the weapon slots, shortcuts, pages and ranks
        await R("""() => { closePanel(); S.lvl = 12; S.spare = mkEquip('bow_10'); S.wbinds = S.wbinds || {}; S.wbinds.bow = ['bw_twin', null, null, null, null];
          S.pages = Object.assign(S.pages || {}, { sw_cleave: 3 }); S.sp = Object.assign(S.sp || {}, { sw_cleave: 4 }); S.slot2 = true; recalc(); save(); }""")
        before = await R("JSON.stringify({ spare: S.spare && S.spare.id, wb: S.wbinds, pages: S.pages, sp: S.sp, lvl: S.lvl })")
        await pg.reload(); await pg.wait_for_timeout(2500); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(400)
        after = await R("JSON.stringify({ spare: S.spare && S.spare.id, wb: S.wbinds, pages: S.pages, sp: S.sp, lvl: S.lvl })")
        check('save and reload keeps spare weapon, per-weapon shortcuts, pages, ranks and level', before == after, {'before': before[:300], 'after': after[:300]})

        bad = [e for e in errs if 'favicon' not in e]
        check('no page errors', not bad, bad[:10])
        await b.close()
    print('\n%d failed' % len(fails) if fails else '\nALL PASS')
    sys.exit(1 if fails else 0)
asyncio.run(main())
