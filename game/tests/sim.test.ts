import { describe, it, expect } from 'vitest';
import { simulate } from '../scripts/sim';
describe('balance harness', () => {
  const mixed = simulate(300, 'mixed', 1), safe = simulate(300, 'safe', 2), risky = simulate(300, 'risky', 3);
  it('balanced team vs tier-1 is a fair fight with smart play', () => { expect(mixed.winRate).toBeGreaterThan(.4); expect(mixed.winRate).toBeLessThan(.68); });
  it('scoring is baseball-like', () => { expect(mixed.avgRuns).toBeGreaterThan(1.8); expect(mixed.avgRuns).toBeLessThan(3.6); });
  it('risky play has more variance than safe play', () => { expect(risky.runsStdev).toBeGreaterThan(safe.runsStdev); });
  it('decisions per game fit the time budget', () => { expect(mixed.avgDecisions).toBeGreaterThan(25); expect(mixed.avgDecisions).toBeLessThan(45); });
});
