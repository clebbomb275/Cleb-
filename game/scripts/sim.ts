import { testGame } from '../tests/helpers';
import { pitchingChange, side, playCard, previewOdds, userBatting, isLowStakes, autoPlay, canPlay, stealChance, type GameState } from '../src/engine/game';
import { card } from '../src/content/cards';
import type { Odds } from '../src/engine/types';

const RV: Odds = { K: -.27, GB: -.25, FB: -.24, BB: .33, '1B': .47, '2B': .77, '3B': 1.04, HR: 1.4 };
export const runValue = (o: Odds) => (Object.keys(RV) as (keyof Odds)[]).reduce((a, k) => a + RV[k] * o[k], 0);
type Policy = 'safe' | 'risky' | 'mixed';
const RANK = { safe: 0, normal: 1, risky: 2 } as const;

function choose(g: GameState, policy: Policy): string {
  const ub = userBatting(g);
  const opts = [ub ? 'swing' : 'fastball', ...g.hand].filter(id => canPlay(g, id) && card(id).tactic !== 'ibb');
  if (policy === 'mixed') {
    const st = opts.find(id => card(id).tactic === 'steal');
    if (st && stealChance(g, st) > .72) return st;
    const scored = opts.filter(id => card(id).tactic !== 'steal').map(id => ({ id, v: runValue(previewOdds(g, id)) }));
    scored.sort((a, b) => (ub ? b.v - a.v : a.v - b.v));
    return scored[0].id;
  }
  const atBat = opts.filter(id => card(id).tactic !== 'steal');
  atBat.sort((a, b) => (policy === 'safe' ? 1 : -1) * (RANK[card(a).risk] - RANK[card(b).risk]));
  return atBat[0];
}

export function simulate(n: number, policy: Policy, seed: number, tier = 0) {
  let wins = 0, dec = 0; const runs: number[] = [];
  for (let i = 0; i < n; i++) {
    const g = testGame(seed * 10000 + i, i % 2 ? 'home' : 'away', tier);
    let guard = 0;
    while (!g.over && guard++ < 4000) {
      const me = side(g, 'user');
      if (!userBatting(g) && (me.fatigue[me.pitcher] ?? 0) >= .95 && me.bullpen.length) pitchingChange(g, me.bullpen[0]); if (isLowStakes(g)) autoPlay(g); else playCard(g, choose(g, policy)); }
    if (g.winner === g.userSide) wins++;
    dec += g.decisions; runs.push(g.score[g.userSide]);
  }
  const avg = runs.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(runs.reduce((a, b) => a + (b - avg) ** 2, 0) / n);
  return { winRate: wins / n, avgDecisions: dec / n, avgRuns: avg, runsStdev: sd };
}

