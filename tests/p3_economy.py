import asyncio, json, sys
from playwright.async_api import async_playwright
ARGS=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
URL='file:///home/claude/vael-app/www/index.html'
fails = []
def check(name, ok, info=''):
    print(('PASS ' if ok else 'FAIL ') + name + (('  ' + json.dumps(info)[:1500]) if info != '' else ''))
    if not ok: fails.append(name)

# a scripted grind: kill monsters on a map one after another and pick up everything they drop.
# Returns what n kills earn, so per-minute rates follow from the 15 kills a minute the costs assume.
GRIND = r"""([mapId, L, n]) => {
  closePanel(); S.lvl = L; S.ap = autoStats('', L); recalc(); loadMap(mapId, { side: 'l' }); rareT = 1e9; P.invuln = 1e9;
  const got = { glim: 0, mats: {}, pages: 0, kills: 0 };
  const take = () => { for (const it of items) { if (it.id === 'glim') got.glim += it.val; else if (it.id === 'loose_page') got.pages++; else got.mats[it.id] = (got.mats[it.id] || 0) + 1; } items = []; };
  while (got.kills < n) {
    const alive = mobs.filter(m => !m.dead && !m.d.rare && !m.d.boss && m.appear <= 0);
    if (!alive.length) { for (const sp of spawners) if (!sp.mob || sp.mob.remove || sp.mob.dead) sp.mob = spawnStretch(sp, true); for (let i = 0; i < 10; i++) update(STEP); continue; }
    const m = pick(alive); killMob(m); got.kills++; take();
    for (const sp of spawners) if (sp.mob === m) { sp.mob = spawnStretch(sp, true); sp.mob.appear = 0; }
  }
  return got;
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

        r = await R("""() => { const no = BOOKS.filter(id => !bookSources(id).length); const mons = Object.keys(MON_BOOKS).length;
            const two = Object.values(MON_BOOKS).every(v => v.length === 2 && v[0] && v[1]);
            const questBooks = Object.keys(QUEST_BOOKS).filter(q => QUESTS[q] && QUESTS[q].reward.items.some(([i]) => i.startsWith('book_'))).length;
            return { noSource: no, mons, two, questBooks, rares: Object.keys(RARE_BOOKS).length }; }""")
        check('every one of the 50 books has a source on floor 1', not r['noSource'], r)
        check('every ordinary floor 1 monster carries two books; 6 mini-bosses and 17 side quests give books', r['two'] and r['mons'] >= 20 and r['rares'] == 6 and r['questBooks'] == 17, r)

        # drop rates over many kills
        r = await R(GRIND, ['h2', 10, 3000])
        check('loose pages drop about 1 in 60', 30 <= r['pages'] <= 75, {'pages': r['pages'], 'kills': r['kills']})
        r = await R("""() => { window.BOOK_TEST = 50; let books = 0, right = 0; const _d = dropItem; window.dropItem = (id, x, y, v, g) => { if (id.startsWith('book_')) { books++; } return _d(id, x, y, v, g); };
            loadMap('h2', {side:'l'}); rareT = 1e9; for (let i = 0; i < 400; i++) { const a = mobs.filter(m => !m.dead && !m.d.rare); if (!a.length) loadMap('h2', {side:'l'}); else { const m = pick(a); const before = items.length; killMob(m); for (const it of items.slice(before)) if (it.id.startsWith('book_') && MON_BOOKS[m.type].includes(it.id.slice(5))) right++; } }
            window.BOOK_TEST = 1; items = []; return { right }; }""")
        check('monster books drop and are the books that monster carries (rate boosted 50x for the test)', 10 <= r['right'] <= 45, r)

        # the measured grind: minutes a rank really costs, at levels 5, 12 and 19
        out = {}
        for L, rank, sid in ((5, 2, 'sw_cleave'), (12, 3, 'bw_twin'), (14, 4, 'st_orb'), (19, 5, 'gs_swing')):
            info = await R("""([id, rank]) => { const c = trainCost(id, rank); const mat = c.mats[0][0];
                const maps = [matHome(mat).map];
                return { c, mat, map: maps[0] }; }""", [sid, rank])
            g = await R(GRIND, [info['map'], L, 15 * 150])
            kpm = await R('INCOME.kpm')
            per = {'glim': g['glim'] / g['kills'] * kpm, 'mat': g['mats'].get(info['mat'], 0) / g['kills'] * kpm, 'fine': g['mats'].get(info['mat'] + '_fine', 0) / g['kills'] * kpm, 'pages': g['pages'] / g['kills'] * kpm}
            c = info['c']
            need = {'glim': c['glim'] / per['glim'], 'mat': c['mats'][0][1] / max(per['mat'], 1e-9), 'pages': c['pages'] / max(per['pages'], 1e-9)}
            if len(c['mats']) > 1: need['fine'] = 1 / max(per['fine'], 1e-9)
            mins = max(need.values())
            out['L%d rank %d' % (L, rank)] = {'map': info['map'], 'target': c['minutes'], 'minutes': round(mins, 1), 'by': {k: round(v, 1) for k, v in need.items()}, 'cost': c}
        print('   grind:', json.dumps(out))
        check('a scripted grind pays for each rank in about its target time (within 35%)', all(abs(v['minutes'] / v['target'] - 1) <= 0.35 for v in out.values()), {k: (v['minutes'], v['target']) for k, v in out.items()})

        # paying with pages
        r = await R("""() => { S.sp.sw_cleave = 1; S.pages = { sw_cleave: 1 }; addItem('loose_page', 5, true); S.glim = 1e6; const c = trainCost('sw_cleave', 2); for (const [m, n] of c.mats) addItem(m, n, true);
            const ok = trainSkill('sw_cleave'); return { ok, own: S.pages.sw_cleave, loose: countItem('loose_page'), rank: skRaw('sw_cleave') }; }""")
        check('a rank uses the skill\'s own pages first, then loose pages', r['ok'] and r['own'] == 0 and r['loose'] == 5 and r['rank'] == 2, r)
        r = await R("""() => { let books = 0, weapons = 0, cls = 0; for (let i = 0; i < 200; i++) { S.bazaar = null; S.playTime = i * 3600; const st = bazaarStock(); if (st.some(e => e.id.startsWith('book_'))) books++; for (const e of st) { if (EQUIP[e.id] && EQUIP[e.id].wtype) weapons++; if (EQUIP[e.id] && EQUIP[e.id].cls) cls++; } } return { books, weapons, cls }; }""")
        check('a book turns up in the bazaar about one hour in four; no class weapons', 30 <= r['books'] <= 75 and r['cls'] == 0, r)
        r = await R("""() => { SESSION.t = 120; SESSION.glim = [[30, 200], [90, 100]]; SESSION.drops = [[40, 1], [60, 1]]; return { g: Math.round(rateOf(SESSION.glim)), d: rateOf(SESSION.drops) }; }""")
        check('the session overlay counts glim and drops per minute', r['g'] == 150 and r['d'] == 1, r)
        r = await R("""() => { try { openPanel('skills'); const t = UIBODY.innerText; closePanel(); return /min of grinding/.test(t) && /From its skillbook/.test(t); } catch (e) { return e.message; } }""")
        check('the skills panel shows minutes and where each book comes from', r is True, r)

        bad = [e for e in errs if 'favicon' not in e]
        check('no console errors', not bad, bad[:10])
        await b.close()
    print('\n%d failed' % len(fails) if fails else '\nALL PASS')
    sys.exit(1 if fails else 0)
asyncio.run(main())
