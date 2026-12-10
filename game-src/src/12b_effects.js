// =====================================================================
//  the four effects that carry combos
//  Marked: takes 20% more damage for 20 s.
//  Stunned: can't act for 1.5 to 2 s. Bosses: 0.5 s, then they resist stuns for 6 s.
//  Burning: damage over 5 s, ticking twice a second.
//  Airborne: knocked up for 0.8 s and can't act. Bosses stagger instead (still counts as Airborne).
//  Skills apply and cash these in from phase 2; for now the engine and the rules are here.
// =====================================================================
const FX = { markT: 20, markPct: 0.2, stunBoss: 0.5, stunResist: 6, burnT: 5, burnTick: 0.5, airT: 0.8, airH: 22 };
const hasEffect = (m, k) => !m.dead && (k === 'mark' ? !!m.mark : k === 'stun' ? m.stun > 0 : k === 'burn' ? !!m.burn : k === 'air' ? m.air > 0 : false);
const effectsOn = m => ['mark', 'stun', 'burn', 'air'].filter(k => hasEffect(m, k));
const fxY = m => (m.d.ai === 'float' ? m.y - m.h / 2 : m.y - m.h) - 14;
// mult: for Burning, the total damage over the burn as a multiple of your hit; t: seconds (defaults above)
function applyEffect(m, kind, o = {}) {
  if (!m || m.dead || m.d.crystal) return false;
  if (kind === 'mark') { m.mark = { t: o.t || FX.markT, pct: o.pct || FX.markPct }; num(m.x, fxY(m), 'MARKED', 'mark'); return true; }
  if (kind === 'stun') {
    if (m.boss) {
      if (m.stunResist > 0) { num(m.x, fxY(m) - 20, 'RESISTED', 'miss'); return false; }
      m.stun = Math.max(m.stun || 0, FX.stunBoss); m.stunResist = FX.stunResist;
    } else m.stun = Math.max(m.stun || 0, o.t || 1.75);
    num(m.x, fxY(m) - (m.boss ? 20 : 0), 'STUNNED', 'mark'); return true;
  }
  if (kind === 'burn') {
    const total = ST.maxHit * (o.mult || 1) * 0.9, t = o.t || FX.burnT;
    m.burn = { t, left: total, per: total / (t / FX.burnTick), tick: FX.burnTick };
    num(m.x, fxY(m), 'BURNING', 'crit'); return true;
  }
  if (kind === 'air') {
    m.air = FX.airT; m.airMax = FX.airT;
    if (m.boss) { m.stagger = FX.airT; shake = Math.max(shake, 2); num(m.x, fxY(m) - 20, 'STAGGERED', 'mark'); }
    else num(m.x, fxY(m), 'AIRBORNE', 'mark');
    return true;
  }
  return false;
}
// height of a knock-up arc, for drawing
const airLift = m => m.air > 0 && !m.boss ? Math.sin(Math.PI * (1 - m.air / (m.airMax || FX.airT))) * FX.airH : 0;
function tickEffects(m, dt) {
  if (m.stunResist > 0) m.stunResist -= dt;
  if (m.air > 0) { m.air -= dt; if (m.air <= 0) { m.air = 0; m.stagger = 0; } }
  if (m.burn) {
    const b = m.burn; b.t -= dt; b.tick -= dt;
    if (b.tick <= 0) {
      b.tick += FX.burnTick;
      const d = Math.max(1, Math.round(Math.min(b.left, b.per) * (m.takeMult !== undefined ? m.takeMult : 1) * (m.mark ? 1 + m.mark.pct : 1)));
      if (!m.immune) {
        b.left -= d; m.hp -= d; m.flash = 0.05;
        num(m.x + rnd(-3, 3), fxY(m) + 6, d, 'crit');
        for (let i = 0; i < 3; i++) parts.push({ x: m.x + rnd(-m.w / 3, m.w / 3), y: fxY(m) + 14 + rnd(0, m.h / 2), vx: rnd(-10, 10), vy: rnd(-50, -20), t: 0, life: 0.5, col: pick(['#ef7d57', '#ffcd75', '#e43b44']), g: 0 });
        if (m.hp <= 0) { killMob(m); return; }
      }
    }
    if (b.t <= 0 || b.left <= 0) m.burn = null;
  }
}
// cashing in: what a finisher reads; true when the target carries the effect
function consumeEffect(m, kind) {
  if (!hasEffect(m, kind)) return false;
  if (kind === 'burn') { const left = m.burn.left; m.burn = null; if (left > 0) { m.hp -= Math.round(left); num(m.x, fxY(m), Math.round(left), 'crit'); if (m.hp <= 0) killMob(m); } }
  return true;
}
