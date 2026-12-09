import { describe, it, expect } from 'vitest';
import { makeRead, aiPitchDist, sample, familyOf } from '../src/engine/ai';
import { PLAYERS } from '../src/content/players';
import { Rng } from '../src/engine/rng';
const mix = { fastball: .5, breaking: .3, offspeed: .2 };
describe('ai & reads', () => {
  it('reads never lie', () => {
    const r = new Rng(1);
    for (let i = 0; i < 2000; i++) { const p = r.pick(['fastball', 'breaking', 'offspeed'] as const); const rd = makeRead(p, mix, .7, r);
      if (rd.level === 'exact') expect(rd.pitch).toBe(p); if (rd.level === 'vague') expect(rd.family).toBe(familyOf(p)); }
  });
  it('better skill gives more exact reads', () => {
    const count = (s: number) => { const r = new Rng(2); let n = 0; for (let i = 0; i < 2000; i++) if (makeRead('fastball', mix, s, r).level === 'exact') n++; return n; };
    expect(count(.8)).toBeGreaterThan(count(.3));
  });
  it('pitch choices follow the pitcher mix', () => {
    const p = PLAYERS.carl_curveman, s = { outs: 0, risp: false, runnerOn1: false, basesEmpty: true, lead: 0, inning: 1 };
    const d = aiPitchDist(p, s); expect(d.reduce((a, x) => a + x.w, 0)).toBeCloseTo(1, 9);
    const r = new Rng(3), n: Record<string, number> = { fastball: 0, breaking: 0, offspeed: 0 };
    for (let i = 0; i < 5000; i++) n[sample(d, r).pitch]++;
    for (const k of Object.keys(n)) expect(Math.abs(n[k] / 5000 - p.mix![k as 'fastball'])).toBeLessThan(.03);
  });
});
