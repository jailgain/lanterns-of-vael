import asyncio, json, sys
from playwright.async_api import async_playwright
ARGS=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
URL='file:///home/claude/vael-app/www/index.html'
fails = []
def check(name, ok, info=''):
    print(('PASS ' if ok else 'FAIL ') + name + (('  ' + json.dumps(info)[:1200]) if info != '' else ''))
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
        await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300); await R("closePanel()")
        await R("""() => { window.sim = s => { for (let i = 0; i < Math.round(s * 120); i++) update(STEP); };
            // talk to an NPC the way a player does: open the dialogue and press the offered quest button
            window.takeQuest = id => { const q = QUESTS[id]; if (qs(id)) return true; if (!questAvailable(q)) return false; acceptQuest(id); return !!qs(id); };
            window.questReady = id => QUESTS[id].goal.every((g, i) => goalMet(QUESTS[id], g, i));
            window.killReal = (type, n) => { let k = 0; for (let i = 0; i < n; i++) { const m = mobs.find(m => m.type === type && !m.dead) || spawnMob(type, M.segs[0], 300, 0, true); killMob(m); k++; } return k; };
            return true; }""")

        r = await R("""() => { const w = S.worn.weapon.id; S.lvl = 2; recalc(); takeQuest('m1'); questTalk('brannoch'); turnIn('m1'); takeQuest('m2'); addItem('slime_gel', 6, true); turnIn('m2');
            return { weapon: w, type: curW(), cleave: countItem('book_sw_cleave') }; }""")
        check('the castaway starts with a driftwood club and gets Cleave from Brannoch', r['weapon'] == 'driftwood_stick' and r['type'] == 'sword' and r['cleave'] == 1, r)
        r = await R("""() => { useItem('book_sw_cleave'); return { lv: skRaw('sw_cleave'), bound: Object.values(S.binds).includes('sk:sw_cleave') }; }""")
        check('reading it puts Cleave on a shortcut', r['lv'] == 1 and r['bound'], r)

        r = await R("""() => ({ classQuests: Object.values(QUESTS).filter(q => /^(vanguard|arcanist|ranger|shade)_/.test(q.id) && questAvailable(q)).length, odileBooks: NPCS.odile.shop.filter(x => x.startsWith('book_')).length,
            masters: ['ysolde','sorrel','rue','nell'].map(n => QUESTS['w_' + n] && QUESTS['w_' + n].giver === n) })""")
        check("no class quests, Odile's lending shelf is gone, four masters have quests", r['classQuests'] == 0 and r['odileBooks'] == 0 and all(r['masters']), r)

        # the masters, in a different order than the story suggests
        out = {}
        for n, mon in (('nell', 'rat'), ('ysolde', 'beetle'), ('sorrel', 'wisp'), ('rue', 'cap')):
            out[n] = await R("""([n, mon]) => { S.lvl = 7; recalc(); const town = { ysolde: 'c1', sorrel: 'l1', rue: 'h1', nell: 's1' }[n]; loadMap(town, 'town');
                const before = S.wslots || 1; const ok = takeQuest('w_' + n); killReal(mon, 10); const done = questReady('w_' + n); turnIn('w_' + n); sim(1.5);
                const got = QUESTS['w_' + n].reward.items.map(([i]) => i).filter(i => countItem(i) || S.inv.equip.some(e => e.id === i));
                return { ok, done, before, after: S.wslots, got: got.length, want: QUESTS['w_' + n].reward.items.length }; }""", [n, mon])
        check("each master's quest can be taken at level 5+ and done in any order", all(v['ok'] and v['done'] for v in out.values()), out)
        check('each gives a starter weapon and the first two books for each of its weapons', all(v['got'] == v['want'] for v in out.values()) and out['ysolde']['want'] == 6 and out['sorrel']['want'] == 3, out)
        check("the first master's quest teaches the second weapon slot", out['nell']['before'] == 1 and out['nell']['after'] == 2, out)

        # the combo lesson, played: Shield Bash, swap to daggers, hit it
        r = await R("""() => { loadMap('k1', 'town'); const ok = takeQuest('w_combo');
            for (const id of ['book_sw_bash', 'book_dg_fang', 'book_dg_mark']) useItem(id);
            const sw = S.inv.equip.find(e => e.id === 'sword_1'), dg = S.inv.equip.find(e => e.id === 'daggers_1'); wear(sw.uid); wearSpare(dg.uid); recalc();
            loadMap('c2', {side:'l'}); rareT = 1e9; mobs = []; spawners = []; const s = M.segs[0]; const m = spawnMob('beetle', s, 400, 0, true); m.hp = m.mhp = 1e6; m.d = Object.assign({}, m.d, { speed: 0, dmgMult: 0 });
            P.x = 380; P.y = s.y; land(s); P.face = 1; P.invuln = 1e9; S.mp = 999; ST.acc = 999;
            P.atkT = 0; castSkill('sw_bash'); sim(0.6); const f1 = !!S.flags.tut_setup;
            sim(0.6); P.drawCd = 0; swapWeapon(); sim(0.6); const f2 = !!S.flags.tut_draw, f3 = !!S.flags.tut_payoff;
            const ready = questReady('w_combo'); turnIn('w_combo');
            return { ok, f1, f2, f3, ready, opp: countItem('book_opportunist'), pages: countItem('loose_page') }; }""")
        check('the combo lesson is taught by doing it: set up, draw strike, pay off', r['ok'] and r['f1'] and r['f2'] and r['f3'] and r['ready'], r)
        check('the lesson rewards Opportunist and five loose pages', r['opp'] == 1 and r['pages'] >= 5, r)

        r = await R("""() => ({ p4: songFor(MAPS.p4), r7: songFor(MAPS.r7), title: compose(SONGS.title).mel.length, hand: ['title', 'mossback', 'gatewarden'].every(k => SONGS[k].mel && SONGS[k].mel.length === 8) })""")
        check('hand-written title, Mossback and Gatewarden tracks are in place', r['p4'] == 'mossback' and r['r7'] == 'gatewarden' and r['title'] == 8 and r['hand'], r)

        bad = [e for e in errs if 'favicon' not in e]
        check('no console errors', not bad, bad[:10])
        await b.close()
    print('\n%d failed' % len(fails) if fails else '\nALL PASS')
    sys.exit(1 if fails else 0)
asyncio.run(main())
