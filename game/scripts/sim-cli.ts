import { simulate } from './sim';
type Policy = 'safe' | 'risky' | 'mixed';
{
  const n = +(process.argv.find(a => /^\d+$/.test(a)) ?? 300);
  for (const tier of [0, 3, 6, 9]) for (const p of ['safe', 'risky', 'mixed'] as Policy[]) {
    const r = simulate(n, p, 7, tier);
    console.log(`tier ${tier} ${p.padEnd(6)} win ${(r.winRate * 100).toFixed(1)}%  runs ${r.avgRuns.toFixed(2)} ±${r.runsStdev.toFixed(2)}  decisions ${r.avgDecisions.toFixed(1)}`);
  }
}
