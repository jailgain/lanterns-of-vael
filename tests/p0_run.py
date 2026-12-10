import asyncio, json
from playwright.async_api import async_playwright
ARGS=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
HELPERS = """
window.sim = (sec) => { for (let i=0;i<sec*120;i++) update(STEP); };
window.hold = (k, sec) => { kHeld[k]=true; sim(sec); kHeld[k]=false; };
window.tap = (k) => { press[k]=true; sim(0.05); };
"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]
        pg.on('console', lambda m: errs.append(m.type+': '+m.text[:300]) if m.type=='error' else None)
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)[:500]))
        await pg.goto('file:///home/claude/vael-app/www/index.html'); await pg.wait_for_timeout(2500)
        await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(2500)
        await pg.keyboard.press('Enter'); await pg.wait_for_timeout(200)
        await pg.evaluate(HELPERS)
        R = lambda js, *a: pg.evaluate(js, *a)
        # --- castaway basic combat on a slime
        print('start', await R("({map:S.map, lvl:S.lvl, hp:S.hp, x:P.x})"))
        print(await R("""() => { const m=mobs.find(m=>m.type==='slime'&&m.seg.floor); m.t=99; m.moving=false; P.x=m.x-16; P.y=m.seg.y; land(m.seg); P.face=1;
            hold('atk', 3); return {mhp:m.hp, dead:m.dead>0||m.remove, xp:S.xp, kills:S.kills.slime||0}; }"""))
        sim_ = await R("sim(1.5); ({glim:S.glim, items:items.length})"); print('loot', sim_)
        # --- quest m1: talk to marlo then brannoch
        print(await R("""() => { openDialog('marlo'); const html=UIBODY.innerHTML.slice(0,200); ACTIONS.qoffer('m1'); ACTIONS.accept('m1'); closePanel();
            loadMap('d3','town'); openDialog('brannoch'); const can=questComplete(QUESTS.m1); ACTIONS.qdone('m1'); ACTIONS.turnin('m1'); closePanel(); return {can, m1:S.quests.m1.state, lvl:S.lvl, pots:countItem('red_potion')}; }"""))
        # --- m2 collect gel (give items) and turn in
        print(await R("""() => { acceptQuest('m2'); addItem('slime_gel',6,true); const c=questComplete(QUESTS.m2); turnIn('m2'); return {c, top:countItem('top_0'), lvl:S.lvl}; }"""))
        # --- equip from bag
        print(await R("""() => { const it=S.inv.equip.find(e=>e.id==='top_0'); wear(it.uid); return {worn:S.worn.top&&S.worn.top.id, def:ST.def}; }"""))
        # --- level to 3, power swing
        print(await R("""() => { gainXP(need(1)+need(2)+5); sim(2); return {lvl:S.lvl, ps:S.sp.power_swing, slot:JSON.stringify(S.binds)}; }"""))
        print(await R("""() => { const m=mobs.find(m=>!m.dead&&m.seg&&m.seg.floor) ; if(!m) return 'nomob'; m.t=99; P.x=m.x-20; P.y=m.seg.y; land(m.seg); P.face=1; S.mp=20; tap('sk1'); sim(0.6); return {mp:S.mp, mhp:m.hp, mmax:m.mhp}; }"""))
        # --- bluff lantern + m3
        print(await R("""() => { acceptQuest('m3'); loadMap('d6',{side:'l'}); P.x=870; P.y=320; land(segAt(870,320)); sim(0.5); return {lit:S.flags.bluffLit, done:questComplete(QUESTS.m3)}; }"""))
        # --- m4, bridge, k1
        print(await R("""() => { turnIn('m3'); acceptQuest('m4'); loadMap('d7',{side:'l'}); const p=portals.find(p=>p.to==='k1'); usePortal(p); sim(2); const back=portals.find(p=>p.to==='d7'); const msg=GATES[back.key](); return {map:S.map, burnt:S.flags.bridgeBurnt, gate:!!msg, letter:countItem('q_letter'), m4:questComplete(QUESTS.m4)}; }"""))
        print(await R("""() => { turnIn('m4'); acceptQuest('m5'); for (const n of ['ysolde','sorrel','rue','nell']) questTalk(n); gainXP(200000); sim(3); return {lvl:S.lvl}; }"""))
        # --- inscription + shop
        print(await R("""() => { addItem('scroll_steady',2,true); addItem('scroll_reckless',3,true); const w=S.worn.weapon; const a0=w.att; applyScroll('scroll_steady', w.uid); const a1=w.att; for(let i=0;i<3;i++) applyScroll('scroll_reckless', w.uid); return {a0,a1,a2:w.att, slots:w.slots, used:w.used}; }"""))
        print(await R("""() => { S.glim=5000; loadMap('k1','town'); openPanel('shop',{npc:'garran',tab:'buy'}); ACTIONS.buy('hat_4'); ACTIONS.shoptab('sell'); const html=UIBODY.innerHTML.length; ACTIONS.sellall('slime_gel'); openPanel('shop',{npc:'vex',tab:'buy'}); ACTIONS.bbuy('0'); closePanel(); return {glim:S.glim, hats:countItem('hat_4'), html}; }"""))
        # --- Mossback fight (scripted damage)
        print(await R("""() => { acceptQuest('m7'); addItem('spore_sac',8,true); turnIn('m7'); acceptQuest('m8'); loadMap('p4',{side:'l'}); sim(1); const m=mobs.find(m=>m.boss); const r={hp:m.hp, phase:m.phase};
            S.hp=ST.mhp; P.invuln=999;
            m.hp=Math.round(m.mhp*0.49); sim(0.2); r.p2=m.phase; r.immune=m.immune; r.crystals=m.crystals.length; r.shell=M.segs.some(s=>s.temp);
            for (const c of m.crystals) { hitMob(c, 99); } sim(0.5); r.p3=m.phase; r.shellGone=!M.segs.some(s=>s.temp);
            sim(5); r.adds=mobs.filter(x=>x.add).length; r.ground=projs.filter(b=>b.ground).length;
            m.hp=1; m.stun=0; m.immune=false; hitMob(m,5); sim(2); r.dead=!mobs.includes(m)||m.dead>0; r.flag=S.flags.mossback; sim(1); r.shard=countItem('q_mossback_shard'); r.m8=questComplete(QUESTS.m8); return r; }"""))
        # --- snuffed lanterns
        print(await R("""() => { turnIn('m8'); acceptQuest('m9'); const out={}; for (const id of ['h4','c4','l4','s4']) { loadMap(id,{side:'l'}); const s=M.dyn.snuff; P.x=s.x; P.y=s.y; land(segAt(s.x,s.y)); sim(0.3); out[id]=S.flags[s.flag]; } out.done=questComplete(QUESTS.m9); return out; }"""))
        # --- labyrinth gate and puzzle
        print(await R("""() => { turnIn('m9'); const g1=GATES['o2>r1'](); acceptQuest('m10'); const g2=GATES['o2>r1'](); loadMap('r3',{side:'l'}); const gate=GATES['r3>r4']();
            for (const l of M.dyn.puzzle) { P.x=l.x; P.y=l.y; land(segAt(l.x,l.y)); sim(0.2); } return {g1:!!g1, g2:!!g2, gateBefore:!!gate, lamp:S.flags.lampHeart, gateAfter:!!GATES['r3>r4']()}; }"""))
        # --- Gatewarden
        print(await R("""() => { loadMap('r6',{side:'l'}); questTalk('root_keeper'); turnIn('m10'); acceptQuest('m11'); loadMap('r7',{side:'l'}); sim(1.2); const m=mobs.find(m=>m.boss); S.hp=ST.mhp; P.invuln=999; const r={hp:m.hp};
            m.hp=Math.round(m.mhp*0.59); sim(0.3); r.p2=m.phase; r.immune=m.immune; r.pillarsOut=m.pillars.filter(p=>!p.lit).length;
            for (const p of m.pillars) { P.x=p.x; P.y=p.y; land(segAt(p.x,p.y)); sim(0.2); m.stun=0; } r.after=m.phase; r.immune2=m.immune;
            m.hp=Math.round(m.mhp*0.29); hitMob(m,0.01); sim(0.3); r.p3=m.phase; sim(4);
            m.hp=1; hitMob(m,5); sim(2.5); r.flag=S.flags.gatewarden; r.gate=!!GATES['r7>stair'](); r.m11=questComplete(QUESTS.m11); return r; }"""))
        print(await R("""() => { loadMap('r6',{side:'r'}); turnIn('m11'); acceptQuest('m12'); loadMap('stair',{side:'l'}); questTalk('stair_odile'); const c=questComplete(QUESTS.m12); turnIn('m12'); return {c, done:questDone('m12'), weapon:S.inv.equip.filter(e=>e.id.endsWith('_w3')).length}; }"""))
        await pg.wait_for_timeout(2500)
        await pg.screenshot(path='end.png')
        # --- death and respawn
        print(await R("""() => { closePanel(); loadMap('o1',{side:'l'}); P.invuln=0; S.hp=1; hurt(999, P.x+10); sim(3); return {map:S.map, hp:Math.round(S.hp), deaths:S.deaths}; }"""))
        # --- save / load round trip
        print(await R("""() => { const code=exportSave(); const ok=importSave(code); return {len:code.length, ok}; }"""))
        print('ERRORS', errs[:20])
        await b.close()
asyncio.run(main())
