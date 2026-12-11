import asyncio, json, sys
from playwright.async_api import async_playwright
ARGS=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
URL='file:///home/claude/vael-app/www/index.html'
fails = []
def check(name, ok, info=''):
    print(('PASS ' if ok else 'FAIL ') + name + (('  ' + json.dumps(info)[:1200]) if info != '' else ''))
    if not ok: fails.append(name)

SETUP = r"""() => {
  closePanel();
  window.sim = (s) => { for (let i = 0; i < Math.round(s * 120); i++) update(STEP); };
  window.holdW = (t, L) => { const was = curW(); S.worn.weapon = mkEquip(t + '_20'); S.worn.weapon.att = weaponAtLevel(L); if (was !== t) { stashBinds(was); loadBinds(t); } recalc(); };
  // a still target with plenty of HP straight in front of you, everything else cleared
  window.dummy = (L) => { loadMap('c4', { side: 'l' }); spawners = []; rareT = 1e9; const s = M.segs[0]; mobs = []; const m = spawnMob('golem', s, 400, 0, true);
    m.hp = m.mhp = 1e9; m.lvl = L; m.d = Object.assign({}, m.d, { speed: 0, def: 0, dmgMult: 0 }); m.t = 1e9; m.kb = 0; P.x = 370; P.y = s.y; land(s); P.face = 1; P.invuln = 1e9; return m; };
  window.setLvl = (L) => { S.lvl = L; S.ap = autoStats('', L); S.sp = {}; P.buffs = {}; recalc(); };
  return true; }"""

# damage one cast does to one target, averaged, as casts-to-kill at the level the rank is meant for
CPK = r"""([id, r, affected]) => {
  const sk = SKILLS[id], L = Math.round(rankLvl(r));
  setLvl(L); holdW(sk.w, L); S.sp[id] = r; recalc(); ST.crit = sk.alwaysCrit ? 100 : 0; ST.acc = 999;
  // masteries and Opportunist off, so the template is measured alone
  let total = 0, n = 6;
  for (let i = 0; i < n; i++) {
    const m = dummy(L); m.hp = m.mhp = 1e9;
    if (affected) applyEffect(m, sk.cash, { mult: 1e-9 });
    if (affected && sk.cash === 'burn') m.burn.left = 1;
    S.mp = 1e6; P.atkT = 0; P.chain = null; P.drawCd = 9; ST.crit = sk.alwaysCrit ? 100 : 0; ST.acc = 999;
    const before = m.hp; castSkill(id); sim(1.4); m.kb = 0;
    total += before - m.hp;
  }
  const avg = total / n, hp = mobHP(L);
  return { L, avg: Math.round(avg), hp, casts: +(hp / avg).toFixed(2) };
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
        await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300)
        await R(SETUP)

        r = await R("""() => { const w = {}; for (const id of BOOKS) { const s = SKILLS[id]; if (s.w) (w[s.w] = w[s.w] || []).push(s.role); }
            return { n: BOOKS.length, uni: BOOKS.filter(id => SKILLS[id].universal).length, per: Object.fromEntries(Object.entries(w).map(([k, v]) => [k, v.sort().join(',')])) }; }""")
        roles = ','.join(sorted(['main','area','opener','finisher','movement','buff','mastery']))
        check('42 weapon books, seven roles on each of six weapons, 8 universal passives', r['n'] == 50 and r['uni'] == 8 and len(r['per']) == 6 and all(v == roles for v in r['per'].values()), r)

        # every book does its job without errors
        r = await R("""() => { const out = {}; for (const id of BOOKS) { const sk = SKILLS[id]; if (!sk.w || sk.kind === 'passive') continue;
              setLvl(10); holdW(sk.w, 10); S.sp[id] = 3; recalc(); const m = dummy(10); S.mp = 1e6; P.atkT = 0;
              const h0 = m.hp; let err = null; try { castSkill(id); sim(1.5); } catch (e) { err = e.message; }
              out[id] = { kind: sk.kind, dmg: Math.round(h0 - m.hp), buff: !!P.buffs[id], err }; } return out; }""")
        bad = {k: v for k, v in r.items() if v['err'] or (v['kind'] in ('attack', 'move') and v['dmg'] <= 0) or (v['kind'] == 'buff' and not v['buff'])}
        check('every attack and movement book deals damage, every buff applies, no errors', not bad, bad)

        # the role bands, measured: rank 1 at the tier's start and rank 10 at its end
        BAND = {'main': (2.0, 1.5), 'area': (3.0, 2.2), 'opener': (3.5, 2.6), 'finisher': (2.5, 1.8), 'movement': (4.0, 4.0)}
        ids = await R("BOOKS.filter(id => SKILLS[id].w && ['main','area','opener','finisher','movement'].includes(SKILLS[id].role)).map(id => [id, SKILLS[id].role, SKILLS[id].cash || null])")
        out, bad = {}, {}
        for id, role, cash in ids:
            for r_ in (1, 10):
                m = await R(CPK, [id, r_, False])
                want = BAND[role][0 if r_ == 1 else 1]
                ok = abs(m['casts'] / want - 1) <= 0.3
                out[id + '@' + str(r_)] = m['casts']
                if not ok: bad[id + '@' + str(r_)] = {'casts': m['casts'], 'want': want}
            if role == 'finisher':
                for r_, want in ((1, 1.0), (10, 0.7)):
                    m = await R(CPK, [id, r_, True])
                    out[id + '@' + str(r_) + ' affected'] = m['casts']
                    if abs(m['casts'] / want - 1) > 0.3: bad[id + '@' + str(r_) + ' affected'] = {'casts': m['casts'], 'want': want}
        print('   casts per kill:', json.dumps(out))
        check('every skill kills inside its role band (within 30%), finishers included', not bad, bad)

        # effects: each applied by two weapons and cashed by two others
        r = await R("""() => { const ap = {}, ca = {}; for (const id of BOOKS) { const s = SKILLS[id]; if (s.apply) (ap[s.apply] = ap[s.apply] || new Set()).add(s.w); if (s.cash) (ca[s.cash] = ca[s.cash] || new Set()).add(s.w); }
            const f = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, [...v]])); return { ap: f(ap), ca: f(ca) }; }""")
        check('every effect is applied by 2+ weapons and cashed in by 2+', all(len(r['ap'].get(e, [])) >= 2 and len(r['ca'].get(e, [])) >= 2 for e in ['mark', 'stun', 'burn', 'air']), r)
        r = await R("""() => { const out = {}; for (const [id, fx] of [['sw_bash','stun'],['gs_quake','air'],['st_ember','burn'],['bw_pierce','mark'],['dg_smoke','stun'],['dg_mark','mark'],['sr_trick','air'],['bw_rain','burn']]) {
              const sk = SKILLS[id]; setLvl(10); holdW(sk.w, 10); S.sp[id] = 1; recalc(); const m = dummy(10); S.mp = 1e6; P.atkT = 0; castSkill(id); sim(0.6); out[id] = hasEffect(m, fx); } return out; }""")
        check('every opener applies its effect in play', all(r.values()), r)

        # the combo from the design: Shield Bash, swap to the greatsword, Execution
        r = await R("""() => { setLvl(15); S.wslots = 2; S.sp.sw_bash = 1; S.sp.gs_exec = 1; holdW('greatsword', 15); const gs = S.worn.weapon; holdW('sword', 15); S.spare = gs; recalc();
            const m = dummy(15); ST.crit = 0; ST.acc = 999; S.mp = 1e6; P.drawCd = 0;
            const plain = (() => { const t = dummy(15); swapWeapon(); sim(1.2); P.atkT = 0; ST.crit = 0; ST.acc = 999; const h = t.hp; castSkill('gs_exec'); sim(1.2); swapWeapon(); sim(1.2); return h - t.hp; })();
            const m2 = dummy(15); P.atkT = 0; castSkill('sw_bash'); sim(0.5); const stunned = hasEffect(m2, 'stun'); P.drawCd = 0; swapWeapon(); sim(0.3); const draw = 1e9 - m2.hp; P.atkT = 0; ST.crit = 0; ST.acc = 999; const h1 = m2.hp; castSkill('gs_exec'); sim(1.0); const exec = h1 - m2.hp;
            return { stunned, draw: Math.round(draw), chain: chainBonus(), exec: Math.round(exec), plain: Math.round(plain), ratio: +(exec / plain).toFixed(2) }; }""")
        check('Bash, swap, Execution: the stunned target takes about 2.5x plus the chain bonus', r['stunned'] and r['draw'] > 0 and r['ratio'] > 2.3, r)

        # rules: weapon lock, one buff per kind, masteries only in hand, universal passives
        r = await R("""() => { setLvl(15); for (const id of ['gs_blood','bw_aim','sw_iron','st_ward','sr_partner','sw_cleave','gs_mast']) S.sp[id] = 1;
            holdW('staff', 15); const m = dummy(15); S.mp = 1e6; const h0 = m.hp; P.atkT = 0; castSkill('sw_cleave'); sim(0.6); const locked = m.hp === h0;
            holdW('greatsword', 15); S.mp = 1e6; castSkill('gs_blood'); holdW('bow', 15); castSkill('bw_aim'); const off = Object.keys(P.buffs);
            holdW('sword', 15); castSkill('sw_iron'); holdW('stars', 15); castSkill('sr_partner'); const all = Object.keys(P.buffs).sort();
            holdW('greatsword', 15); const withM = ST.dmgPct; holdW('bow', 15); const without = ST.dmgPct;
            return { locked, off, all, mastery: withM - without }; }""")
        check('a weapon skill only works with its weapon in hand', r['locked'], r)
        check('one buff of each kind: a second Offence buff replaces the first', r['off'] == ['bw_aim'] and r['all'] == ['bw_aim', 'sr_partner', 'sw_iron'], r)
        check('a mastery counts only while you hold its weapon', r['mastery'] >= 15, r)
        r = await R("""() => { setLvl(15); S.sp.swap_mastery = 10; S.sp.opportunist = 10; recalc(); return { win: chainWin(), step: +chainStep().toFixed(3), opp: ST.opportunist }; }""")
        check('Swap Mastery and Opportunist work', r['win'] == 4 and abs(r['step'] - 0.2) < 1e-9 and r['opp'] == 20, r)
        r = await R("""() => { setLvl(5); addItem('book_sw_bash', 2, true); useItem('book_sw_bash'); const learned = skRaw('sw_bash'); useItem('book_sw_bash'); return { learned, pages: (S.pages || {}).sw_bash, left: countItem('book_sw_bash'), shop: NPCS.odile.shop.filter(x => x.startsWith('book_')).length }; }""")
        check('reading a book teaches it; a second copy becomes 10 pages', r['learned'] == 1 and r['pages'] == 10 and r['left'] == 0, r)
        r = await R("""() => { try { for (const t of WTYPE_ORDER.concat(['uni'])) { openPanel('skills', { tab: t }); closePanel(); } return 'ok'; } catch (e) { return e.message; } }""")
        check('skills panel opens on every tab', r == 'ok', r)

        bad = [e for e in errs if 'favicon' not in e]
        check('no console errors', not bad, bad[:10])
        await b.close()
    print('\n%d failed' % len(fails) if fails else '\nALL PASS')
    sys.exit(1 if fails else 0)
asyncio.run(main())
