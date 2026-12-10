import asyncio, json, sys
from playwright.async_api import async_playwright
ARGS=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
URL='file:///home/claude/vael-app/www/index.html'
HELPERS = """
window.sim = (sec) => { for (let i=0;i<Math.round(sec*120);i++) update(STEP); };
window.hold = (k, sec) => { kHeld[k]=true; sim(sec); kHeld[k]=false; };
window.give = (id) => { addItem(id,1,true); return S.inv.equip[S.inv.equip.length-1]; };
window.dummy = (hp) => { const m=mobs.find(m=>m.seg&&m.seg.floor&&!m.dead&&!m.boss); mobs.forEach(o=>{ if(o!==m){ o.dead=0.01; } }); m.hp=m.mhp=hp; m.t=99; m.moving=false; m.d=Object.assign({},m.d,{speed:0,def:0}); m.x=Math.min(Math.max(m.x,120),M.w-120); P.x=m.x-18; P.y=m.seg.y; land(m.seg); P.face=1; P.invuln=1e9; return m; };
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
        pg.on('console', lambda m: errs.append(m.type+': '+m.text[:300]) if m.type in ('error','warning') and 'GL Driver' not in m.text else None)
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)[:500]))
        R = lambda js, *a: pg.evaluate(js, *a)
        await pg.goto(URL); await pg.wait_for_timeout(1500)
        await R("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(2500)
        await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300)
        await R("closePanel()"); await R(HELPERS)

        r = await R("({w: curW(), ap: Object.keys(S.ap).join(','), slots: S.wslots, maxHit: Math.round(ST.maxHit), basic: basicHitAt(1).toFixed(1)})")
        check('starts with sword and shield, four stats', r['w'] == 'sword' and r['ap'] == 'mig,vig,foc,fin' and r['slots'] == 1, r)

        # every weapon type: basic attack works and damage per second is roughly level
        r = await R("""() => { S.lvl = 10; S.ap = autoStats('', 10); recalc(); loadMap('h2',{side:'l'}); sim(0.3); const out = {};
            for (const t of WTYPE_ORDER) { const it = give(t + '_10'); wear(it.uid); recalc(); S.hp = ST.mhp;
              const m = dummy(1e7); const crit = ST.crit; ST.crit = 0; ST.acc = 999; P.chain = null;
              const h0 = m.hp; kHeld.atk = true; for (let i = 0; i < 60; i++) { m.x = P.x + 18; m.kb = 0; sim(0.1); } kHeld.atk = false; const dps = (h0 - m.hp) / 6 / ST.maxHit; ST.crit = crit;
              out[t] = { kind: basicKind(), dur: P.atkDur, dpsPerHit: +dps.toFixed(2) }; loadMap('h2',{side:'l'}); sim(0.2); }
            return out; }""")
        dps = [v['dpsPerHit'] for v in r.values()]
        check('all six weapons deal damage', all(d > 0.5 for d in dps), r)
        check('damage per second within 25% across weapons (one target)', max(dps) / min(dps) < 1.25, {'min': min(dps), 'max': max(dps)})

        # kills with the basic attack
        r = await R("""() => { loadMap('h2',{side:'l'}); sim(0.3); const it = give('daggers_10'); wear(it.uid); recalc(); const m = mobs.find(m=>m.seg&&m.seg.floor&&!m.dead); m.t=99; P.x=m.x-14; P.y=m.seg.y; land(m.seg); P.face=1; P.invuln=99; const k0=S.kills[m.type]||0; hold('atk',5); return {k0, k1:S.kills[m.type]||0}; }""")
        check('daggers kill a monster', r['k1'] > r['k0'], r)

        # slot 2 from a weapon master, swap, draw strike, chain
        r = await R("""() => { const before = S.wslots; openDialog('rue'); const say = UIBODY.innerText.slice(0,80); closePanel(); return {before, after: S.wslots, say}; }""")
        check('meeting a weapon master gives slot 2', r['before'] == 1 and r['after'] == 2, r)
        r = await R("""() => { const sw = give('sword_10'); wear(sw.uid); const st = give('staff_10'); wearSpare(st.uid); recalc();
            const m = dummy(1e7); ST.acc = 999; sim(1.2);
            const h0 = m.hp; const ok = swapWeapon(); const w1 = curW(); sim(0.6); const draw = h0 - m.hp;
            const c1 = P.chain && P.chain.n; sim(0.2); swapWeapon(); const w2 = curW(); const c2 = P.chain && P.chain.n;
            sim(3.2); P.chain = null; for (let i = 0; i < 5; i++) { sim(1.05); swapWeapon(); } const c3 = P.chain && P.chain.n; const bonus = chainBonus();
            sim(3.5); const c4 = P.chain ? P.chain.n : null;
            return {ok, w1, w2, draw: Math.round(draw), hit: Math.round(ST.maxHit), c1, c2, c3, bonus, c4, drawCd: P.drawCd}; }""")
        check('swap is instant and changes weapon', r['ok'] and r['w1'] == 'staff' and r['w2'] == 'sword', r)
        check('draw strike lands on swap', r['draw'] > 0, r)
        check('draw strike limited to once a second', r['c2'] == r['c1'] and r['w2'] == 'sword', r)
        check('chain grows on weapon changes and caps at 45%', r['c3'] == 3 and abs(r['bonus'] - 0.15 * r['c3']) < 1e-9, r)
        check('chain ends after 3 s', r['c4'] is None, r)

        # shortcuts belong to the weapon
        r = await R("""() => { S.sp.stone_toss = 1; S.binds.sk1 = 'sk:stone_toss'; S.binds.sk2 = null; sim(1.1); swapWeapon(); const s1 = S.binds.sk1; S.binds.sk1 = null; S.binds.sk2 = 'sk:stone_toss'; sim(1.1); swapWeapon(); const back = [S.binds.sk1, S.binds.sk2]; sim(1.1); swapWeapon(); const staff = [S.binds.sk1, S.binds.sk2]; return {s1, back, staff, w: curW()}; }""")
        check('each weapon keeps its own shortcuts', r['back'] == ['sk:stone_toss', None] and r['staff'] == [None, 'sk:stone_toss'], r)

        # effects on an ordinary monster
        r = await R("""() => { loadMap('h2',{side:'l'}); sim(0.3); const m = dummy(1e6); const x0 = m.x;
            const out = {};
            applyEffect(m,'mark'); out.mark = hasEffect(m,'mark'); sim(20.5); out.markGone = !hasEffect(m,'mark');
            applyEffect(m,'stun'); out.stun = hasEffect(m,'stun'); sim(2.1); out.stunGone = !hasEffect(m,'stun');
            const h0 = m.hp; applyEffect(m,'burn',{mult:2}); out.burn = hasEffect(m,'burn'); sim(2.5); out.burnDmgMid = Math.round(h0 - m.hp); sim(3); out.burnTotal = Math.round(h0 - m.hp); out.burnGone = !hasEffect(m,'burn'); out.expect = Math.round(ST.maxHit*2*0.9);
            applyEffect(m,'air'); sim(0.4); out.lift = +airLift(m).toFixed(1); out.air = hasEffect(m,'air'); sim(0.5); out.airGone = !hasEffect(m,'air');
            applyEffect(m,'burn',{mult:1}); sim(1); const before = m.hp; out.consumed = consumeEffect(m,'burn'); out.detonate = Math.round(before - m.hp);
            return out; }""")
        check('Marked applies and wears off', r['mark'] and r['markGone'], r)
        check('Stunned applies and wears off', r['stun'] and r['stunGone'], r)
        check('Burning ticks for 5 s, about its total', r['burn'] and r['burnGone'] and 0.8 * r['expect'] <= r['burnTotal'] <= 1.05 * r['expect'] and r['burnDmgMid'] < r['burnTotal'], r)
        check('Airborne lifts and lands', r['air'] and r['lift'] > 5 and r['airGone'], r)
        check('a finisher can cash in Burning', r['consumed'] and r['detonate'] > 0, r)

        # boss rules
        r = await R("""() => { S.lvl = 20; recalc(); loadMap('r7',{side:'l'}); sim(1.5); const m = mobs.find(m=>m.boss); P.invuln = 1e9; const out = {};
            out.s1 = applyEffect(m,'stun'); out.t1 = +m.stun.toFixed(2); out.s2 = applyEffect(m,'stun'); sim(6.2); out.s3 = applyEffect(m,'stun');
            out.air = applyEffect(m,'air'); out.stagger = m.stagger > 0; out.lift = airLift(m); out.counts = hasEffect(m,'air');
            return out; }""")
        check('boss stun is short, then resisted for 6 s', r['s1'] and r['t1'] <= 0.5 and r['s2'] is False and r['s3'], r)
        check('boss staggers instead of flying, still counts as Airborne', r['stagger'] and r['lift'] == 0 and r['counts'], r)

        # shops and crafting
        r = await R("""() => ({ garran: NPCS.garran.shop.filter(x => EQUIP[x] && EQUIP[x].wtype).length, crag: NPCS.crag_shop.shop.filter(x=>EQUIP[x]&&EQUIP[x].slot==='weapon'), recipes: RECIPES.filter(r => EQUIP[r.out] && EQUIP[r.out].wtype && /_(5|15)$/.test(r.out)).length, oldWeapons: Object.values(NPCS).some(n => (n.shop||[]).some(x => EQUIP[x] && EQUIP[x].slot==='weapon' && EQUIP[x].cls)) })""")
        check('Garran sells all six at levels 1, 10 and 20', r['garran'] == 18, r)
        check('levels 5 and 15 are crafted', r['recipes'] == 12, r)
        check('no class weapons on sale', not r['oldWeapons'], r)

        # controls: keyboard W swaps, the touch button exists, the pad lists the action
        r = await R("""() => { loadMap('h2',{side:'l'}); sim(1.2); return {w: curW(), pad: PAD_ACTIONS.some(a => a[0]==='swap'), padBtn: padCfg.map.swap, touch: !!document.getElementById('b-swap')}; }""")
        w0 = r['w']
        await pg.keyboard.press('KeyW'); await R("sim(0.1)")
        r2 = await R("curW()")
        check('W swaps weapons', r2 != w0, {'before': w0, 'after': r2})
        check('swap on pad and touch', r['pad'] and r['padBtn'] == 10 and r['touch'], r)

        # pictures: each weapon held, and the HUD during a chain
        await R("""() => { closePanel(); const m = dummy(1e7); }""")
        for t in ['sword','greatsword','staff','bow','daggers','stars']:
            await R(f"() => {{ const it = give('{t}_10'); wear(it.uid); recalc(); sim(0.3); kHeld.atk=true; sim(0.12); kHeld.atk=false; }}")
            await pg.wait_for_timeout(250)
            await pg.screenshot(path=f'beta/w_{t}.png', clip={'x':440,'y':200,'width':400,'height':300})
        await R("() => { sim(1.1); swapWeapon(); sim(0.5); sim(0.6); swapWeapon(); sim(0.1); }")
        await pg.wait_for_timeout(300)
        await pg.screenshot(path='beta/chain_hud.png')
        r = await R("() => { const m = mobs.find(m=>!m.dead); applyEffect(m,'stun'); applyEffect(m,'burn'); applyEffect(m,'mark'); sim(0.2); return true; }")
        await pg.wait_for_timeout(300)
        await pg.screenshot(path='beta/effects.png', clip={'x':340,'y':150,'width':600,'height':400})

        bad = [e for e in errs if 'favicon' not in e]
        check('no console errors', not bad, bad[:10])
        await b.close()
    print('\n%d failed' % len(fails) if fails else '\nALL PASS')
    sys.exit(1 if fails else 0)
asyncio.run(main())
