import asyncio, json, sys
from playwright.async_api import async_playwright
ARGS=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
JS = r"""() => {
 const out = {};
 for (const id in MAPS) {
  const Mp = layoutMap(id); prepRopes(Mp);
  const segs = Mp.segs.filter(s => !s.temp && !s.deco);
  const below = (x, y, skip) => { let b = null, by = 1e9; for (const s of segs) { if (s === skip || x < s.x1 - 1 || x > s.x2 + 1) continue; const yy = sy(s, x); if (yy > y + 0.5 && yy < by) { b = s; by = yy; } } return b; };
  const seen = new Set([segs[0]]), q = [segs[0]];
  while (q.length) {
   const A = q.shift(); const add = s => { if (s && !seen.has(s)) { seen.add(s); q.push(s); } };
   for (const ex of [A.x1 - 2, A.x2 + 2]) add(below(ex, sy(A, clamp(ex, A.x1, A.x2)), A));
   for (let x = A.x1; x <= A.x2; x += 6) {
     const y = sy(A, x);
     if (!A.floor) add(below(x, y, A));
     for (const B of segs) { if (B === A) continue; for (let dx = -30; dx <= 30; dx += 6) { const xx = x + dx; if (xx < B.x1 || xx > B.x2) continue; const yy = sy(B, xx); if (yy <= y + 5 && yy >= y - 22) { add(B); break; } } }
   }
   for (const r of Mp.ropes) {
     const onA = r.x >= A.x1 - 2 && r.x <= A.x2 + 2;
     if (onA && Math.abs(sy(A, r.x) - r.foot) < 2) { for (const B of segs) if (r.x >= B.x1 - 2 && r.x <= B.x2 + 2 && Math.abs(sy(B, r.x) - r.top) < 2) add(B); }
     if (onA && Math.abs(sy(A, r.x) - r.top) < 2) add(below(r.x, r.bottom, null));
   }
  }
  const bad = segs.filter(s => !seen.has(s) && s.x2 - s.x1 >= 40).map(s => (s.slope ? 'S' : '') + s.x1 + '-' + s.x2 + '@' + Math.round(s.y));
  const portalsBad = (typeof portalsOf === 'function' ? portalsOf(id) : []).filter(p => !segs.some(s => seen.has(s) && p.x >= s.x1 - 2 && p.x <= s.x2 + 2 && Math.abs(sy(s, p.x) - p.y) < 3)).map(p => p.label || p.to);
  if (bad.length || portalsBad.length) out[id] = { bad, portalsBad, style: Mp.style || Mp.fixed || '' };
 }
 return out;
}"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width':1280,'height':720}); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)[:400]))
        await pg.goto('file:///home/claude/vael-app/www/index.html'); await pg.wait_for_timeout(2500)
        await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300)
        r = await pg.evaluate(JS)
        for k,v in r.items(): print(k, json.dumps(v))
        print('errors', errs)
        await b.close()
asyncio.run(main())
