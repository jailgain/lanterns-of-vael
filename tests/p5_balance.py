import asyncio, json, sys
from playwright.async_api import async_playwright
ARGS=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
URL='file:///home/claude/vael-app/www/index.html'
fails = []
def check(name, ok, info=''):
    print(('PASS ' if ok else 'FAIL ') + name + (('  ' + json.dumps(info)[:1500]) if info != '' else ''))
    if not ok: fails.append(name)

# A fighting bot: plays a training ground for a few minutes of game time with a main skill and its weapon's basic
# attack, walking the floor and its own level, and drinking a potion below 40% HP. It measures what a real loop
# earns: kills, EXP and glim a minute, potions drunk and deaths.
BOT = r"""([mapId, L, weapon, main, area, rank, secs]) => {
  closePanel(); S.lvl = L; S.ap = autoStats('', L); S.sp = {}; S.sp[main] = rank; if (area) S.sp[area] = rank;
  const tier = [20, 15, 10, 5, 1].find(l => l <= L); S.worn.weapon = mkEquip(weapon + '_' + tier); for (const sl of ['hat', 'top', 'bottom', 'shoes']) { const t = clamp(Math.floor(L / 5), 0, 4); if (EQUIP[sl + '_' + t]) S.worn[sl] = mkEquip(sl + '_' + t); }
  recalc(); S.hp = ST.mhp; S.mp = ST.mmp; loadMap(mapId, { side: 'l' }); rareT = 1e9; P.invuln = 0;
  const xp0 = S.xp, lvl0 = S.lvl; let xpGot = 0, glim = 0, kills = 0, pots = 0, mpots = 0, deaths = 0, casts = 0;
  const k0 = Object.values(S.kills).reduce((a, b) => a + b, 0);
  const _gx = gainXP; window.gainXP = n => { xpGot += n; };
  let dir = 1;
  for (let i = 0; i < secs * 120; i++) {
    for (const k in kHeld) kHeld[k] = false;
    if (S.hp < ST.mhp * 0.4 && P.ko <= 0) { S.hp = ST.mhp; pots++; }
    if (S.mp < ST.mmp * 0.2) { S.mp = ST.mmp; mpots++; }
    if (P.ko > 0) { deaths++; P.ko = 0; respawn(); loadMap(mapId, { side: 'l' }); rareT = 1e9; S.hp = ST.mhp; }
    for (const it of items) { if (it.id === 'glim') glim += it.val; it.gone = true; }
    const mine = mobs.filter(m => !m.dead && m.appear <= 0 && !m.d.rare && Math.abs((m.d.ai === 'float' ? m.y + 14 : m.y) - P.y) < 26);
    const t = mine.sort((a, b) => Math.abs(a.x - P.x) - Math.abs(b.x - P.x))[0];
    if (t) {
      const dx = t.x - P.x, reach = (basicKind() === 'melee' ? basicReach() : 60) - 6;
      P.face = dx > 0 ? 1 : -1;
      if (Math.abs(dx) > reach) kHeld[dx > 0 ? 'right' : 'left'] = true;
      else if (P.atkT <= 0) {
        const pack = mine.filter(m => Math.abs(m.x - P.x) < 70).length;
        const id = area && pack >= 3 ? area : main;
        if (S.mp >= SKILLS[id].mp(rank)) { castSkill(id); casts++; } else kHeld.atk = true;
      }
    } else { kHeld[dir > 0 ? 'right' : 'left'] = true; if (P.x > M.w - 90) dir = -1; if (P.x < 90) dir = 1; }
    update(STEP);
  }
  for (const k in kHeld) kHeld[k] = false;
  window.gainXP = _gx;
  const kills1 = Object.values(S.kills).reduce((a, b) => a + b, 0) - k0, min = secs / 60;
  return { map: mapId, L, kpm: +(kills1 / min).toFixed(1), xpm: Math.round(xpGot / min), gpm: Math.round(glim / min), potsPerMin: +(pots / min).toFixed(2), mpPerMin: +(mpots / min).toFixed(2), deaths, castsPerKill: +(casts / Math.max(1, kills1)).toFixed(2), needL: need(L), minsPerLevel: +(need(L) / Math.max(1, xpGot / min)).toFixed(1) };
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


        # chargers (boars, crabs, brutes) leap up or down one level to reach you, and land on your platform
        lp = await R("""() => { closePanel(); S.lvl = 14; recalc(); const res = [];
          for (const id of Object.keys(MAPS).filter(k => !k.startsWith('f2') && MAPS[k].area && (MAPS[k].mobs || []).some(([t]) => MON[t] && MON[t].ai === 'charge'))) {
            loadMap(id, { side: 'l' }); rareT = 1e9; for (let i = 0; i < 120; i++) update(STEP);
            const ch = mobs.filter(m => !m.dead && m.d.ai === 'charge' && m.seg);
            for (const m of ch) {
              const ups = M.segs.filter(s => s !== m.seg && !s.slope && !s.bridge && s.x2 - s.x1 > m.w + 30 && m.y - s.y > 30 && m.y - s.y < 75 && s.x1 < m.x + 120 && s.x2 > m.x - 120);
              if (!ups.length) continue;
              const pg = ups[0]; for (const o of mobs) if (o !== m) o.dead = true;
              P.x = clamp(m.x, pg.x1 + 10, pg.x2 - 10); P.y = sy(pg, P.x); land(pg); P.invuln = 99; m.aggro = 5; m.cool = 0; S.hp = 1e9;
              let leapt = false, landed = false, out = false;
              for (let i = 0; i < 600; i++) { for (const k in kHeld) kHeld[k] = false; P.x = clamp(P.x, pg.x1 + 10, pg.x2 - 10); update(STEP); if (m.leap) leapt = true; if (leapt && !m.leap && m.seg === pg) { landed = true; } if (!m.leap && m.seg && (m.x < m.seg.x1 - 1 || m.x > m.seg.x2 + 1)) out = true; if (landed && i > 400) break; }
              res.push({ map: id, mob: m.d.id || m.type, leapt, landed, out }); break;
            }
          }
          return res; }""")
        check('chargers leap up to your platform and land on it, never off its edge', len(lp) >= 5 and all(x['leapt'] and x['landed'] and not x['out'] for x in lp), lp)
        runs = [('d2', 4, 'sword', 'sw_cleave', None, 1), ('d5', 7, 'sword', 'sw_cleave', 'sw_slam', 2),
                ('h2', 10, 'bow', 'bw_twin', 'bw_rain', 3), ('s2', 12, 'daggers', 'dg_fang', 'dg_smoke', 3),
                ('c2', 14, 'greatsword', 'gs_swing', 'gs_sweep', 4), ('l5', 17, 'staff', 'st_orb', 'st_fireball', 4),
                ('p3', 19, 'stars', 'sr_volley', 'sr_fall', 5)]
        out = []
        for r_ in runs:
            out.append(await R(BOT, list(r_) + [180]))
            print('  ', json.dumps(out[-1]))
        # how long floor 1 takes, levelling on the maps above
        mins = await R("""(rows) => { let t = 0; for (let L = 1; L < 20; L++) { const row = rows.reduce((a, b) => Math.abs(b.L - L) < Math.abs(a.L - L) ? b : a); t += need(L) / Math.max(1, row.xpm); } return Math.round(t); }""", out)
        print('   floor 1 (levels 1 to 20) by grinding alone:', mins, 'minutes')
        check('every weapon kills steadily on its training ground (8+ kills a minute)', all(o['kpm'] >= 8 for o in out), [(o['map'], o['kpm']) for o in out])
        check('nobody dies at the intended level, and HP potions are occasional (under 1.5 a minute)', all(o['deaths'] == 0 and o['potsPerMin'] < 1.5 for o in out), [(o['map'], o['deaths'], o['potsPerMin']) for o in out])
        check('floor 1 takes 3 to 8 hours of grinding (quests add more)', 180 <= mins <= 480, mins)

        bad = [e for e in errs if 'favicon' not in e]
        check('no console errors', not bad, bad[:10])
        await b.close()
    print('\n%d failed' % len(fails) if fails else '\nALL PASS')
    sys.exit(1 if fails else 0)
asyncio.run(main())
