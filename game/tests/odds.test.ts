import { describe, it, expect } from 'vitest';
import { oddsFor, blend } from '../src/engine/odds';
import { card } from '../src/content/cards';
import type { HitterStats, PitcherStats } from '../src/engine/types';

const avgB: HitterStats = { contact: 5, power: 5, speed: 5, eye: 5, glove: 5 };
const avgP: PitcherStats = { stuff: 5, control: 5, stamina: 5 };
const ctx = { defGlove: 5 };
const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);
const O = (b = avgB, sw = 'swing', pc = 'fastball', fat = 0, extra: any = {}) => oddsFor(b, avgP, fat, card(sw), card(pc), card(pc).pitch!, { ...ctx, ...extra });

describe('oddsFor', () => {
  it('sums to 1', () => { expect(sum(O())).toBeCloseTo(1, 9); expect(sum(O(avgB, 'moonshot', 'gas', 1))).toBeCloseTo(1, 9); });
  it('power swing raises HR and K vs contact swing', () => {
    const p = O(avgB, 'power'), c = O(avgB, 'contact');
    expect(p.HR).toBeGreaterThan(c.HR); expect(p.K).toBeGreaterThan(c.K);
  });
  it('high contact lowers K', () => { expect(O({ ...avgB, contact: 9 }).K).toBeLessThan(O({ ...avgB, contact: 2 }).K); });
  it('high eye raises BB', () => { expect(O({ ...avgB, eye: 9 }).BB).toBeGreaterThan(O(avgB).BB); });
  it('owner bonus amplifies the swing card', () => { expect(O(avgB, 'moonshot', 'fastball', 0, { ownerBonus: true }).HR).toBeGreaterThan(O(avgB, 'moonshot').HR); });
  it('fatigue raises singles', () => { expect(O(avgB, 'swing', 'fastball', 1)['1B']).toBeGreaterThan(O(avgB, 'swing', 'fastball', 0)['1B']); });
  it('vs pitch: sit dead red better vs fastball than vs curve', () => {
    const fb = oddsFor(avgB, avgP, 0, card('sit_fastball'), card('fastball'), 'fastball', ctx);
    const cb = oddsFor(avgB, avgP, 0, card('sit_fastball'), card('curve'), 'breaking', ctx);
    expect(fb.HR).toBeGreaterThan(cb.HR);
  });
  it('great glove turns singles into grounders', () => { expect(O(avgB, 'swing', 'fastball', 0, { defGlove: 9 })['1B']).toBeLessThan(O()['1B']); });
  it('blend of equal weights is the average', () => {
    const a = O(avgB, 'power'), b = O(avgB, 'contact'), m = blend([{ w: 1, odds: a }, { w: 1, odds: b }]);
    expect(m.HR).toBeCloseTo((a.HR + b.HR) / 2, 9); expect(sum(m)).toBeCloseTo(1, 9);
  });
  it('risp doubles a clutch card', () => { expect(O(avgB, 'clutch_knock', 'fastball', 0, { risp: true })['1B']).toBeGreaterThan(O(avgB, 'clutch_knock')['1B']); });
});
