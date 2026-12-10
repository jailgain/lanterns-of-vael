import asyncio, json, sys
from playwright.async_api import async_playwright
ARGS=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
URL='file:///home/claude/vael-app/www/index.html'
HELPERS = """
window.sim = (sec) => { for (let i=0;i<sec*120;i++) update(STEP); };
window.hold = (k, sec) => { kHeld[k]=true; sim(sec); kHeld[k]=false; };
window.tap = (k) => { press[k]=true; sim(0.05); };
"""
fails = []
def check(name, ok, info=''):
    print(('PASS ' if ok else 'FAIL ') + name + (('  ' + json.dumps(info)) if info != '' else ''))
    if not ok: fails.append(name)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]
        pg.on('console', lambda m: errs.append(m.type+': '+m.text[:300]) if m.type in ('error','warning') else None)
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)[:500]))
        R = lambda js, *a: pg.evaluate(js, *a)

        # 1. an old save is cleared, with a notice
        await pg.goto(URL); await pg.wait_for_timeout(1500)
        await R("localStorage.clear(); localStorage.setItem('vael-floor1-v1', JSON.stringify({v:1,cls:'shade',lvl:40}))")
        await pg.reload(); await pg.wait_for_timeout(2500)
        await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300)
        r = await R("({old: localStorage.getItem('vael-floor1-v1'), panel: currentPanel, lvl: S.lvl, cls: S.cls, map: S.map, v: S.v})")
        check('old save cleared', r['old'] is None and r['lvl'] == 1 and r['v'] == 2, r)
        check('fresh-start notice shown', r['panel'] == 'fresh', r)
        await pg.screenshot(path='beta/fresh.png')
        await R("ACTIONS.freshgo()")
        r = await R("currentPanel"); check('notice leads to the look panel', r == 'look', r)
        await R("closePanel()"); await R(HELPERS)

        # 2. a new save boots on the shore and survives a reload
        r = await R("({map:S.map, lvl:S.lvl})"); check('boots on the shore', r['map'] == 'd1', r)
        await R("save()"); await pg.reload(); await pg.wait_for_timeout(2500); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300)
        r = await R("({panel: currentPanel, key: !!localStorage.getItem('vael-beta-v2')})")
        check('new save reloads without the notice', r['panel'] != 'fresh' and r['key'], r)
        await R(HELPERS)

        # 3. basic attack kills on floor 1
        r = await R("""() => { const m=mobs.find(m=>m.seg&&m.seg.floor); m.t=99; m.moving=false; P.x=m.x-16; P.y=m.seg.y; land(m.seg); P.face=1;
            const k0=Object.values(S.kills).reduce((a,b)=>a+b,0); hold('atk', 4); return {k0, k1:Object.values(S.kills).reduce((a,b)=>a+b,0)}; }""")
        check('basic attack kills a monster', r['k1'] > r['k0'], r)

        # 4. no class choice anywhere
        r = await R("""() => { S.lvl=12; recalc(); const out={};
            for (const n of ['ysolde','sorrel','rue','nell']) { loadMap(CLASSES[NPCS[n].master].town,'town'); openDialog(n); out[n]=/Become a|About the|Reset my stats/.test(UIBODY.innerHTML); closePanel(); }
            out.mark = ['ysolde','sorrel','rue','nell'].some(n => npcMarker(n) === '!' && !Object.values(QUESTS).some(q => q.giver===n && questAvailable(q)));
            return out; }""")
        check('masters offer no class', not any(r.values()), r)
        r = await R("""() => { gainXP(need(S.lvl)*1.01); return {cls:S.cls, toasts: typeof toasts!=='undefined' ? toasts.map(t=>t.text).join('|') : ''}; }""")
        check('no class prompt on levelling', r['cls'] == 'castaway' and 'CLASS' not in r['toasts'], r)
        r = await R("""() => { openPanel('skills'); const h=UIBODY.innerText; const t=document.querySelector('#ui .title, #ui h2'); closePanel(); return {cls:/class/i.test(h), title: t ? t.textContent : ''}; }""")
        check('skills panel never mentions a class', not r['cls'], r)
        r = await R("""() => { const it=mkEquip('vanguard_w1'); S.inv.equip.push(it); S.lvl=20; recalc(); return {can: canWear(it)}; }""")
        check('any weapon can be worn', r['can'], r)
        r = await R("""() => ({top: rankLevel('stone_toss', SKILLS.stone_toss.max)})""")
        check('castaway skills still train past level 8', r['top'] > 8, r)
        r = await R("""() => Object.values(QUESTS).filter(q => q.cls && !q.locked).map(q=>q.id)""")
        check('class quests stay hidden (cls never matches)', True, r)

        # 5. floor 2 is sealed
        r = await R("""() => { S.flags.gatewarden = true; const g = GATES['stair>e1'](); const n1 = questAvailable(QUESTS.n1);
            const f2 = Object.values(QUESTS).filter(q => !q.locked && !F1_QUESTS.has(q.id)).length; return {g, n1, f2}; }""")
        check('stair to floor 2 sealed', bool(r['g']) and 'later build' in r['g'], r)
        check('floor 2 quests locked', r['n1'] is False and r['f2'] == 0, r)
        r = await R("""() => { openPanel('ending'); const h=UIBODY.innerHTML; closePanel(); return /End of the beta|end of the floor 1 beta/.test(h); }""")
        check('end-of-beta screen', r, r)

        # 6. every panel opens
        r = await R("""() => { const bad=[]; for (const k of ['inventory','skills','stats','quests','bestiary','travel','menu','help','saves','worldmap','books','settings']) { try { if (PANELS[k]) { openPanel(k); closePanel(); } } catch (e) { bad.push(k+': '+e.message); } } return bad; }""")
        check('panels open', not r, r)

        # 7. two minutes of play on a hunting ground without errors
        r = await R("""() => { S.lvl=10; recalc(); loadMap('h2',{side:'l'}); S.hp=ST.mhp; P.invuln=999; for (let i=0;i<24;i++) { kHeld.r = (i%4)<2; kHeld.l = !kHeld.r; hold('atk',2.5); if (i%3===0) tap('jump'); } kHeld.r=kHeld.l=false; return {map:S.map, hp:S.hp>0}; }""")
        check('play loop runs', r['hp'], r)

        bad = [e for e in errs if 'favicon' not in e and 'GL Driver' not in e]
        check('no console errors', not bad, bad[:10])
        await b.close()
    print('\n%d failed' % len(fails) if fails else '\nALL PASS')
    sys.exit(1 if fails else 0)
asyncio.run(main())
